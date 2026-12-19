package com.openqualityhub.service.impl;

import com.openqualityhub.dto.request.CreateSsoProviderRequest;
import com.openqualityhub.dto.request.UpdateSsoProviderRequest;
import com.openqualityhub.dto.response.SsoLoginOptionResponse;
import com.openqualityhub.dto.response.SsoProviderResponse;
import com.openqualityhub.entity.Organization;
import com.openqualityhub.entity.SsoProviderConfiguration;
import com.openqualityhub.entity.SsoProviderConfiguration.SsoProtocol;
import com.openqualityhub.entity.SsoProviderConfiguration.SsoProviderType;
import com.openqualityhub.event.SsoConfigurationChangedEvent;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.mapper.SsoProviderMapper;
import com.openqualityhub.repository.OrganizationRepository;
import com.openqualityhub.repository.SsoProviderConfigurationRepository;
import com.openqualityhub.service.SsoConfigurationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.InetAddress;
import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class SsoConfigurationServiceImpl implements SsoConfigurationService {

    private static final Set<String> ALLOWED_MAPPING_KEYS = Set.of("email", "firstName", "lastName");
    private static final Set<String> ALLOWED_URL_SCHEMES = Set.of("https", "http");

    private final SsoProviderConfigurationRepository ssoRepository;
    private final OrganizationRepository organizationRepository;
    private final SsoProviderMapper ssoProviderMapper;
    private final ApplicationEventPublisher eventPublisher;

    @Override
    @Transactional
    public SsoProviderResponse create(UUID organizationId, CreateSsoProviderRequest request) {
        Organization org = organizationRepository.findById(organizationId)
            .orElseThrow(() -> new ResourceNotFoundException("Organization", organizationId));

        if (ssoRepository.existsByRegistrationIdAndDeletedFalse(request.getRegistrationId())) {
            throw new IllegalArgumentException("Registration ID already exists: " + request.getRegistrationId());
        }

        SsoProtocol protocol = SsoProtocol.valueOf(request.getProtocol());
        validateProtocolFields(protocol, request.getClientId(), request.getIssuerUri(),
            request.getEntityId(), request.getSsoUrl(), request.getCertificate());
        validateUrls(request.getIssuerUri(), request.getAuthorizationUri(), request.getTokenUri(),
            request.getJwkSetUri(), request.getUserInfoUri(), request.getSsoUrl(), request.getMetadataUrl());
        validateAttributeMapping(request.getAttributeMapping());

        SsoProviderConfiguration config = SsoProviderConfiguration.builder()
            .organization(org)
            .name(request.getName())
            .protocol(protocol)
            .providerType(SsoProviderType.valueOf(request.getProviderType()))
            .registrationId(request.getRegistrationId())
            .clientId(request.getClientId())
            .clientSecret(request.getClientSecret())
            .issuerUri(request.getIssuerUri())
            .authorizationUri(request.getAuthorizationUri())
            .tokenUri(request.getTokenUri())
            .jwkSetUri(request.getJwkSetUri())
            .userInfoUri(request.getUserInfoUri())
            .scopes(request.getScopes() != null ? request.getScopes() : "openid,profile,email")
            .entityId(request.getEntityId())
            .ssoUrl(request.getSsoUrl())
            .certificate(request.getCertificate())
            .metadataUrl(request.getMetadataUrl())
            .signRequests(request.getSignRequests() != null ? request.getSignRequests() : true)
            .wantAssertionsSigned(request.getWantAssertionsSigned() != null ? request.getWantAssertionsSigned() : true)
            .spPrivateKey(request.getSpPrivateKey())
            .spCertificate(request.getSpCertificate())
            .attributeMapping(request.getAttributeMapping() != null ? request.getAttributeMapping() :
                Map.of("email", "email", "firstName", "given_name", "lastName", "family_name"))
            .defaultRoleName(request.getDefaultRoleName() != null ? request.getDefaultRoleName() : "QA_ENGINEER")
            .autoProvision(request.getAutoProvision() != null ? request.getAutoProvision() : true)
            .build();

        config = ssoRepository.save(config);
        log.info("SSO_CONFIG_CREATED name={} registrationId={} orgId={}", config.getName(), config.getRegistrationId(), organizationId);

        eventPublisher.publishEvent(new SsoConfigurationChangedEvent(this, config.getRegistrationId()));
        return ssoProviderMapper.toResponse(config);
    }

    @Override
    @Transactional
    public SsoProviderResponse update(UUID organizationId, UUID providerId, UpdateSsoProviderRequest request) {
        SsoProviderConfiguration config = findByIdAndOrg(organizationId, providerId);

        validateUrls(request.getIssuerUri(), request.getAuthorizationUri(), request.getTokenUri(),
            request.getJwkSetUri(), request.getUserInfoUri(), request.getSsoUrl(), request.getMetadataUrl());
        validateAttributeMapping(request.getAttributeMapping());

        if (request.getName() != null) config.setName(request.getName());
        if (request.getProviderType() != null) config.setProviderType(SsoProviderType.valueOf(request.getProviderType()));
        if (request.getClientId() != null) config.setClientId(request.getClientId());
        if (request.getClientSecret() != null) config.setClientSecret(request.getClientSecret());
        if (request.getIssuerUri() != null) config.setIssuerUri(request.getIssuerUri());
        if (request.getAuthorizationUri() != null) config.setAuthorizationUri(request.getAuthorizationUri());
        if (request.getTokenUri() != null) config.setTokenUri(request.getTokenUri());
        if (request.getJwkSetUri() != null) config.setJwkSetUri(request.getJwkSetUri());
        if (request.getUserInfoUri() != null) config.setUserInfoUri(request.getUserInfoUri());
        if (request.getScopes() != null) config.setScopes(request.getScopes());
        if (request.getEntityId() != null) config.setEntityId(request.getEntityId());
        if (request.getSsoUrl() != null) config.setSsoUrl(request.getSsoUrl());
        if (request.getCertificate() != null) config.setCertificate(request.getCertificate());
        if (request.getMetadataUrl() != null) config.setMetadataUrl(request.getMetadataUrl());
        if (request.getSignRequests() != null) config.setSignRequests(request.getSignRequests());
        if (request.getWantAssertionsSigned() != null) config.setWantAssertionsSigned(request.getWantAssertionsSigned());
        if (request.getSpPrivateKey() != null) config.setSpPrivateKey(request.getSpPrivateKey());
        if (request.getSpCertificate() != null) config.setSpCertificate(request.getSpCertificate());
        if (request.getAttributeMapping() != null) config.setAttributeMapping(request.getAttributeMapping());
        if (request.getDefaultRoleName() != null) config.setDefaultRoleName(request.getDefaultRoleName());
        if (request.getAutoProvision() != null) config.setAutoProvision(request.getAutoProvision());

        config = ssoRepository.save(config);
        log.info("SSO_CONFIG_UPDATED name={} registrationId={}", config.getName(), config.getRegistrationId());

        eventPublisher.publishEvent(new SsoConfigurationChangedEvent(this, config.getRegistrationId()));
        return ssoProviderMapper.toResponse(config);
    }

    @Override
    @Transactional
    public void delete(UUID organizationId, UUID providerId) {
        SsoProviderConfiguration config = findByIdAndOrg(organizationId, providerId);
        config.setDeleted(true);
        config.setEnabled(false);
        ssoRepository.save(config);
        log.info("SSO_CONFIG_DELETED name={} registrationId={}", config.getName(), config.getRegistrationId());

        eventPublisher.publishEvent(new SsoConfigurationChangedEvent(this, config.getRegistrationId()));
    }

    @Override
    public SsoProviderResponse getById(UUID organizationId, UUID providerId) {
        return ssoProviderMapper.toResponse(findByIdAndOrg(organizationId, providerId));
    }

    @Override
    public List<SsoProviderResponse> getByOrganization(UUID organizationId) {
        return ssoRepository.findByOrganizationIdAndDeletedFalse(organizationId).stream()
            .map(ssoProviderMapper::toResponse)
            .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public SsoProviderResponse toggleEnabled(UUID organizationId, UUID providerId, boolean enabled) {
        SsoProviderConfiguration config = findByIdAndOrg(organizationId, providerId);

        if (enabled) {
            validateProtocolFields(config.getProtocol(), config.getClientId(), config.getIssuerUri(),
                config.getEntityId(), config.getSsoUrl(), config.getCertificate());
        }

        config.setEnabled(enabled);
        config = ssoRepository.save(config);
        log.info("SSO_CONFIG_TOGGLED name={} registrationId={} enabled={}", config.getName(), config.getRegistrationId(), enabled);

        eventPublisher.publishEvent(new SsoConfigurationChangedEvent(this, config.getRegistrationId()));
        return ssoProviderMapper.toResponse(config);
    }

    @Override
    public List<SsoLoginOptionResponse> getAllEnabledLoginOptions() {
        return ssoRepository.findByEnabledTrueAndDeletedFalse().stream()
            .map(config -> SsoLoginOptionResponse.builder()
                .registrationId(config.getRegistrationId())
                .name(config.getName())
                .protocol(config.getProtocol().name())
                .providerType(config.getProviderType().name())
                .loginUrl(buildLoginUrl(config))
                .build())
            .collect(Collectors.toList());
    }

    private SsoProviderConfiguration findByIdAndOrg(UUID organizationId, UUID providerId) {
        return ssoRepository.findByIdAndOrganizationIdAndDeletedFalse(providerId, organizationId)
            .orElseThrow(() -> new ResourceNotFoundException("SsoProviderConfiguration", providerId));
    }

    private void validateProtocolFields(SsoProtocol protocol, String clientId, String issuerUri,
                                        String entityId, String ssoUrl, String certificate) {
        if (protocol == SsoProtocol.OIDC) {
            if (clientId == null || clientId.isBlank()) {
                throw new IllegalArgumentException("OIDC provider requires clientId");
            }
            if (issuerUri == null || issuerUri.isBlank()) {
                throw new IllegalArgumentException("OIDC provider requires issuerUri");
            }
        } else if (protocol == SsoProtocol.SAML) {
            if (entityId == null || entityId.isBlank()) {
                throw new IllegalArgumentException("SAML provider requires entityId");
            }
            if (ssoUrl == null || ssoUrl.isBlank()) {
                throw new IllegalArgumentException("SAML provider requires ssoUrl");
            }
            if (certificate == null || certificate.isBlank()) {
                throw new IllegalArgumentException("SAML provider requires certificate");
            }
        }
    }

    private void validateUrls(String... urls) {
        for (String url : urls) {
            if (url != null && !url.isBlank()) {
                validateSsoUrl(url);
            }
        }
    }

    private void validateSsoUrl(String url) {
        try {
            URI uri = new URI(url);
            String scheme = uri.getScheme();
            if (scheme == null || !ALLOWED_URL_SCHEMES.contains(scheme.toLowerCase())) {
                throw new IllegalArgumentException("URL must use HTTP or HTTPS scheme: " + url);
            }
            String host = uri.getHost();
            if (host == null || host.isBlank()) {
                throw new IllegalArgumentException("URL must have a valid host: " + url);
            }
            // Block private/loopback/link-local addresses
            InetAddress addr = InetAddress.getByName(host);
            if (addr.isLoopbackAddress() || addr.isLinkLocalAddress() || addr.isMulticastAddress()) {
                throw new IllegalArgumentException("URL must not reference loopback or link-local addresses: " + url);
            }
            // Block cloud metadata endpoints
            if (host.equals("169.254.169.254") || host.startsWith("metadata.")) {
                throw new IllegalArgumentException("URL must not reference cloud metadata endpoints: " + url);
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid URL: " + url);
        }
    }

    private void validateAttributeMapping(Map<String, String> mapping) {
        if (mapping == null) return;
        for (Map.Entry<String, String> entry : mapping.entrySet()) {
            if (!ALLOWED_MAPPING_KEYS.contains(entry.getKey())) {
                throw new IllegalArgumentException("Unsupported attribute mapping key: " + entry.getKey());
            }
            if (entry.getValue() == null || entry.getValue().isBlank()) {
                throw new IllegalArgumentException("Attribute mapping value must not be empty for key: " + entry.getKey());
            }
            // Validate mapping values are simple alphanumeric claim names
            if (!entry.getValue().matches("^[a-zA-Z0-9_\\-.]+$")) {
                throw new IllegalArgumentException("Invalid attribute mapping value: " + entry.getValue());
            }
        }
    }

    private String buildLoginUrl(SsoProviderConfiguration config) {
        if (config.getProtocol() == SsoProtocol.OIDC) {
            return "/oauth2/authorization/" + config.getRegistrationId();
        } else {
            return "/saml2/authenticate/" + config.getRegistrationId();
        }
    }
}
