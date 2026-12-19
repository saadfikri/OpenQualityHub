package com.openqualityhub.service.impl;

import com.openqualityhub.dto.response.AuthResponse;
import com.openqualityhub.entity.AuthMethod;
import com.openqualityhub.entity.Role;
import com.openqualityhub.entity.SsoProviderConfiguration;
import com.openqualityhub.entity.User;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.RoleRepository;
import com.openqualityhub.repository.SsoProviderConfigurationRepository;
import com.openqualityhub.repository.UserRepository;
import com.openqualityhub.security.AuthResponseBuilder;
import com.openqualityhub.service.SsoAuthService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.saml2.provider.service.authentication.Saml2AuthenticatedPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.dao.DataIntegrityViolationException;

import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class SsoAuthServiceImpl implements SsoAuthService {

    private static final Set<String> ALLOWED_MAPPING_KEYS = Set.of("email", "firstName", "lastName");
    private static final Map<String, String> DEFAULT_ATTRIBUTE_MAPPING = Map.of(
        "email", "email", "firstName", "given_name", "lastName", "family_name"
    );

    private final UserRepository userRepository;
    private final SsoProviderConfigurationRepository ssoRepository;
    private final RoleRepository roleRepository;
    private final AuthResponseBuilder authResponseBuilder;

    @Override
    @Transactional
    public AuthResponse processOidcAuthentication(OAuth2AuthenticationToken token) {
        String registrationId = token.getAuthorizedClientRegistrationId();
        OAuth2User oAuth2User = token.getPrincipal();

        SsoProviderConfiguration config = ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse(registrationId)
            .orElseThrow(() -> new ResourceNotFoundException("SsoProviderConfiguration", registrationId));

        Map<String, String> mapping = resolveAttributeMapping(config);
        String subjectId = oAuth2User.getName();
        String email = extractAttribute(oAuth2User.getAttributes(), mapping.getOrDefault("email", "email"));
        String firstName = extractAttribute(oAuth2User.getAttributes(), mapping.getOrDefault("firstName", "given_name"));
        String lastName = extractAttribute(oAuth2User.getAttributes(), mapping.getOrDefault("lastName", "family_name"));

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("SSO provider did not return an email address");
        }

        User user = resolveUser(config, subjectId, email, firstName, lastName, AuthMethod.OIDC);
        log.info("SSO_LOGIN_SUCCESS provider={} registrationId={} user={} method=OIDC",
            config.getName(), registrationId, user.getEmail());

        return authResponseBuilder.buildAuthResponse(user);
    }

    @Override
    @Transactional
    public AuthResponse processSamlAuthentication(Saml2AuthenticatedPrincipal principal, String registrationId) {
        SsoProviderConfiguration config = ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse(registrationId)
            .orElseThrow(() -> new ResourceNotFoundException("SsoProviderConfiguration", registrationId));

        Map<String, String> mapping = resolveAttributeMapping(config);
        String subjectId = principal.getName();
        String email = getFirstAttribute(principal, mapping.getOrDefault("email", "email"));
        String firstName = getFirstAttribute(principal, mapping.getOrDefault("firstName", "given_name"));
        String lastName = getFirstAttribute(principal, mapping.getOrDefault("lastName", "family_name"));

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("SSO provider did not return an email address");
        }

        User user = resolveUser(config, subjectId, email, firstName, lastName, AuthMethod.SAML);
        log.info("SSO_LOGIN_SUCCESS provider={} registrationId={} user={} method=SAML",
            config.getName(), registrationId, user.getEmail());

        return authResponseBuilder.buildAuthResponse(user);
    }

    private Map<String, String> resolveAttributeMapping(SsoProviderConfiguration config) {
        Map<String, String> mapping = config.getAttributeMapping();
        if (mapping == null || mapping.isEmpty()) {
            return DEFAULT_ATTRIBUTE_MAPPING;
        }
        // Validate keys are from allowed set
        for (String key : mapping.keySet()) {
            if (!ALLOWED_MAPPING_KEYS.contains(key)) {
                log.warn("SSO_CONFIG_INVALID_MAPPING registrationId={} invalidKey={}",
                    config.getRegistrationId(), key);
                throw new IllegalArgumentException("Unsupported attribute mapping key: " + key);
            }
        }
        return mapping;
    }

    private User resolveUser(SsoProviderConfiguration config, String subjectId, String email,
                             String firstName, String lastName, AuthMethod authMethod) {
        UUID orgId = config.getOrganization().getId();

        // 1. Lookup by SSO provider + subject
        return userRepository.findBySsoProviderIdAndSsoSubjectIdAndDeletedFalse(config.getRegistrationId(), subjectId)
            .map(this::updateLastLogin)
            .orElseGet(() -> {
                // 2. Lookup by email within same organization (account linking)
                return userRepository.findByEmailAndOrganizationIdAndDeletedFalse(email, orgId)
                    .map(user -> linkSsoAccount(user, config.getRegistrationId(), subjectId, authMethod))
                    .orElseGet(() -> {
                        // 3. JIT provision
                        if (!config.isAutoProvision()) {
                            throw new IllegalArgumentException("User not found and auto-provisioning is disabled for this SSO provider");
                        }
                        try {
                            return jitProvision(config, subjectId, email, firstName, lastName, authMethod);
                        } catch (DataIntegrityViolationException e) {
                            // Concurrent login created the user — retry lookup within same org
                            log.warn("SSO_CONCURRENT_LOGIN_DETECTED user={} registrationId={}",
                                email, config.getRegistrationId());
                            return userRepository.findByEmailAndOrganizationIdAndDeletedFalse(email, orgId)
                                .map(user -> linkSsoAccount(user, config.getRegistrationId(), subjectId, authMethod))
                                .orElseThrow(() -> new IllegalArgumentException("Failed to provision SSO user"));
                        }
                    });
            });
    }

    private User updateLastLogin(User user) {
        user.setLastLoginAt(Instant.now());
        return userRepository.save(user);
    }

    private User linkSsoAccount(User user, String ssoProviderId, String ssoSubjectId, AuthMethod authMethod) {
        user.setSsoProviderId(ssoProviderId);
        user.setSsoSubjectId(ssoSubjectId);
        user.setAuthMethod(authMethod);
        user.setLastLoginAt(Instant.now());
        log.info("SSO_ACCOUNT_LINKED user={} provider={}", user.getEmail(), ssoProviderId);
        return userRepository.save(user);
    }

    private User jitProvision(SsoProviderConfiguration config, String subjectId, String email,
                              String firstName, String lastName, AuthMethod authMethod) {
        Role defaultRole = roleRepository.findByNameAndOrganizationId(
                config.getDefaultRoleName(), config.getOrganization().getId())
            .orElseThrow(() -> new ResourceNotFoundException("Role", config.getDefaultRoleName()));

        User user = User.builder()
            .organization(config.getOrganization())
            .email(email)
            .firstName(firstName != null ? firstName : "")
            .lastName(lastName != null ? lastName : "")
            .displayName(buildDisplayName(firstName, lastName, email))
            .authMethod(authMethod)
            .ssoProviderId(config.getRegistrationId())
            .ssoSubjectId(subjectId)
            .roles(Set.of(defaultRole))
            .lastLoginAt(Instant.now())
            .build();

        user = userRepository.save(user);
        log.info("SSO_USER_PROVISIONED user={} provider={} registrationId={}",
            email, config.getName(), config.getRegistrationId());
        return user;
    }

    private String extractAttribute(Map<String, Object> attributes, String key) {
        Object value = attributes.get(key);
        return value != null ? value.toString() : null;
    }

    private String getFirstAttribute(Saml2AuthenticatedPrincipal principal, String attributeName) {
        var values = principal.getAttribute(attributeName);
        if (values != null && !values.isEmpty()) {
            return values.get(0).toString();
        }
        return null;
    }

    private String buildDisplayName(String firstName, String lastName, String email) {
        if (firstName != null && !firstName.isBlank() && lastName != null && !lastName.isBlank()) {
            return firstName + " " + lastName;
        }
        if (firstName != null && !firstName.isBlank()) return firstName;
        if (lastName != null && !lastName.isBlank()) return lastName;
        return email;
    }
}
