package com.openqualityhub.security.sso;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.openqualityhub.entity.SsoProviderConfiguration;
import com.openqualityhub.event.SsoConfigurationChangedEvent;
import com.openqualityhub.repository.SsoProviderConfigurationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.util.Arrays;
import java.util.Set;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
public class DatabaseClientRegistrationRepository implements ClientRegistrationRepository {

    private static final Set<String> ALLOWED_URL_SCHEMES = Set.of("https", "http");

    private final SsoProviderConfigurationRepository ssoRepository;
    private final Cache<String, ClientRegistration> cache;

    public DatabaseClientRegistrationRepository(SsoProviderConfigurationRepository ssoRepository) {
        this.ssoRepository = ssoRepository;
        this.cache = Caffeine.newBuilder()
            .maximumSize(100)
            .expireAfterWrite(5, TimeUnit.MINUTES)
            .build();
    }

    @Override
    public ClientRegistration findByRegistrationId(String registrationId) {
        return cache.get(registrationId, this::loadClientRegistration);
    }

    @EventListener
    public void onSsoConfigurationChanged(SsoConfigurationChangedEvent event) {
        cache.invalidate(event.getRegistrationId());
        log.debug("Invalidated OIDC client registration cache for: {}", event.getRegistrationId());
    }

    private ClientRegistration loadClientRegistration(String registrationId) {
        return ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse(registrationId)
            .filter(config -> config.getProtocol() == SsoProviderConfiguration.SsoProtocol.OIDC)
            .map(this::buildClientRegistration)
            .orElse(null);
    }

    private ClientRegistration buildClientRegistration(SsoProviderConfiguration config) {
        ClientRegistration.Builder builder = ClientRegistration.withRegistrationId(config.getRegistrationId())
            .clientId(config.getClientId())
            .clientSecret(config.getClientSecret())
            .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_BASIC)
            .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
            .redirectUri("{baseUrl}/login/oauth2/code/{registrationId}")
            .scope(parseScopes(config.getScopes()))
            .clientName(config.getName());

        if (isValidUrl(config.getIssuerUri())) {
            builder.issuerUri(config.getIssuerUri());
        }
        if (isValidUrl(config.getAuthorizationUri())) {
            builder.authorizationUri(config.getAuthorizationUri());
        }
        if (isValidUrl(config.getTokenUri())) {
            builder.tokenUri(config.getTokenUri());
        }
        if (isValidUrl(config.getJwkSetUri())) {
            builder.jwkSetUri(config.getJwkSetUri());
        }
        if (isValidUrl(config.getUserInfoUri())) {
            builder.userInfoUri(config.getUserInfoUri());
        }

        log.debug("Built OIDC ClientRegistration for: {}", config.getRegistrationId());
        return builder.build();
    }

    private boolean isValidUrl(String url) {
        if (url == null || url.isBlank()) return false;
        try {
            URI uri = new URI(url);
            String scheme = uri.getScheme();
            if (scheme == null || !ALLOWED_URL_SCHEMES.contains(scheme.toLowerCase())) {
                log.warn("OIDC URL rejected — invalid scheme: {}", url);
                return false;
            }
            String host = uri.getHost();
            if (host == null || host.isBlank()) return false;
            // Block known dangerous patterns (SSRF validated on save, lightweight check here)
            if (host.equals("169.254.169.254") || host.equals("localhost") || host.equals("127.0.0.1")) {
                log.warn("OIDC URL rejected — blocked host: {}", url);
                return false;
            }
            return true;
        } catch (Exception e) {
            log.warn("OIDC URL rejected — invalid format: {}", url);
            return false;
        }
    }

    private String[] parseScopes(String scopes) {
        if (scopes == null || scopes.isBlank()) {
            return new String[]{"openid", "profile", "email"};
        }
        String[] parsed = Arrays.stream(scopes.split(","))
            .map(String::trim)
            .filter(s -> !s.isEmpty())
            .toArray(String[]::new);
        return parsed.length > 0 ? parsed : new String[]{"openid", "profile", "email"};
    }
}
