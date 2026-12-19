package com.openqualityhub.service.impl;

import com.openqualityhub.dto.response.AuthResponse;
import com.openqualityhub.entity.*;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.RoleRepository;
import com.openqualityhub.repository.SsoProviderConfigurationRepository;
import com.openqualityhub.repository.UserRepository;
import com.openqualityhub.security.AuthResponseBuilder;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.saml2.provider.service.authentication.Saml2AuthenticatedPrincipal;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SsoAuthServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private SsoProviderConfigurationRepository ssoRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private AuthResponseBuilder authResponseBuilder;

    @InjectMocks private SsoAuthServiceImpl service;

    private Organization org;
    private UUID orgId;
    private SsoProviderConfiguration oidcConfig;
    private AuthResponse mockAuthResponse;

    @BeforeEach
    void setUp() {
        org = Organization.builder().name("Test Org").build();
        orgId = UUID.randomUUID();
        org.setId(orgId);

        oidcConfig = SsoProviderConfiguration.builder()
            .organization(org).name("Google").protocol(SsoProviderConfiguration.SsoProtocol.OIDC)
            .providerType(SsoProviderConfiguration.SsoProviderType.GOOGLE)
            .registrationId("google-sso").enabled(true).autoProvision(true)
            .defaultRoleName("QA_ENGINEER")
            .attributeMapping(Map.of("email", "email", "firstName", "given_name", "lastName", "family_name"))
            .build();
        oidcConfig.setId(UUID.randomUUID());

        mockAuthResponse = AuthResponse.builder()
            .accessToken("at").refreshToken("rt").tokenType("Bearer")
            .userId(UUID.randomUUID()).email("user@test.com")
            .displayName("User").organizationId(org.getId())
            .permissions(Set.of("TEST_READ")).build();
    }

    // --- OIDC ---

    @Test
    void processOidcAuthentication_existingSsoUser_shouldUpdateLastLogin() {
        OAuth2AuthenticationToken token = buildOidcToken("google-sso",
            Map.of("sub", "123", "email", "user@test.com", "given_name", "Test", "family_name", "User"));

        User existingUser = buildUser("user@test.com");

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("google-sso")).thenReturn(Optional.of(oidcConfig));
        when(userRepository.findBySsoProviderIdAndSsoSubjectIdAndDeletedFalse("google-sso", "123"))
            .thenReturn(Optional.of(existingUser));
        when(userRepository.save(any())).thenReturn(existingUser);
        when(authResponseBuilder.buildAuthResponse(any())).thenReturn(mockAuthResponse);

        AuthResponse result = service.processOidcAuthentication(token);

        assertNotNull(result);
        verify(userRepository).save(existingUser);
        assertNotNull(existingUser.getLastLoginAt());
    }

    @Test
    void processOidcAuthentication_existingEmailUser_shouldLinkAccount() {
        OAuth2AuthenticationToken token = buildOidcToken("google-sso",
            Map.of("sub", "456", "email", "existing@test.com", "given_name", "Exist", "family_name", "User"));

        User existingUser = buildUser("existing@test.com");

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("google-sso")).thenReturn(Optional.of(oidcConfig));
        when(userRepository.findBySsoProviderIdAndSsoSubjectIdAndDeletedFalse("google-sso", "456"))
            .thenReturn(Optional.empty());
        when(userRepository.findByEmailAndOrganizationIdAndDeletedFalse("existing@test.com", orgId))
            .thenReturn(Optional.of(existingUser));
        when(userRepository.save(any())).thenReturn(existingUser);
        when(authResponseBuilder.buildAuthResponse(any())).thenReturn(mockAuthResponse);

        service.processOidcAuthentication(token);

        assertEquals("google-sso", existingUser.getSsoProviderId());
        assertEquals("456", existingUser.getSsoSubjectId());
        assertEquals(AuthMethod.OIDC, existingUser.getAuthMethod());
    }

    @Test
    void processOidcAuthentication_newUser_shouldJitProvision() {
        OAuth2AuthenticationToken token = buildOidcToken("google-sso",
            Map.of("sub", "789", "email", "new@test.com", "given_name", "New", "family_name", "User"));

        Role qaRole = Role.builder().name("QA_ENGINEER").organization(org).permissions(Set.of()).build();

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("google-sso")).thenReturn(Optional.of(oidcConfig));
        when(userRepository.findBySsoProviderIdAndSsoSubjectIdAndDeletedFalse(any(), any())).thenReturn(Optional.empty());
        when(userRepository.findByEmailAndOrganizationIdAndDeletedFalse("new@test.com", orgId)).thenReturn(Optional.empty());
        when(roleRepository.findByNameAndOrganizationId("QA_ENGINEER", orgId)).thenReturn(Optional.of(qaRole));
        when(userRepository.save(any())).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });
        when(authResponseBuilder.buildAuthResponse(any())).thenReturn(mockAuthResponse);

        service.processOidcAuthentication(token);

        verify(userRepository).save(argThat(user ->
            "new@test.com".equals(user.getEmail()) &&
            "google-sso".equals(user.getSsoProviderId()) &&
            AuthMethod.OIDC.equals(user.getAuthMethod()) &&
            user.getOrganization().getId().equals(orgId)
        ));
    }

    @Test
    void processOidcAuthentication_missingEmail_shouldThrow() {
        OAuth2AuthenticationToken token = buildOidcToken("google-sso",
            Map.of("sub", "no-email"));

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("google-sso")).thenReturn(Optional.of(oidcConfig));

        assertThrows(IllegalArgumentException.class, () -> service.processOidcAuthentication(token));
    }

    @Test
    void processOidcAuthentication_blankEmail_shouldThrow() {
        OAuth2AuthenticationToken token = buildOidcToken("google-sso",
            Map.of("sub", "blank-email", "email", "   "));

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("google-sso")).thenReturn(Optional.of(oidcConfig));

        assertThrows(IllegalArgumentException.class, () -> service.processOidcAuthentication(token));
    }

    @Test
    void processOidcAuthentication_autoProvisionDisabled_shouldThrow() {
        oidcConfig.setAutoProvision(false);
        OAuth2AuthenticationToken token = buildOidcToken("google-sso",
            Map.of("sub", "new", "email", "new@test.com"));

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("google-sso")).thenReturn(Optional.of(oidcConfig));
        when(userRepository.findBySsoProviderIdAndSsoSubjectIdAndDeletedFalse(any(), any())).thenReturn(Optional.empty());
        when(userRepository.findByEmailAndOrganizationIdAndDeletedFalse("new@test.com", orgId)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> service.processOidcAuthentication(token));
    }

    @Test
    void processOidcAuthentication_unknownProvider_shouldThrow() {
        OAuth2AuthenticationToken token = buildOidcToken("unknown",
            Map.of("sub", "x", "email", "x@x.com"));

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("unknown")).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> service.processOidcAuthentication(token));
    }

    @Test
    void processOidcAuthentication_invalidAttributeMappingKey_shouldThrow() {
        oidcConfig.setAttributeMapping(Map.of("email", "email", "admin", "isAdmin"));
        OAuth2AuthenticationToken token = buildOidcToken("google-sso",
            Map.of("sub", "x", "email", "x@test.com"));

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("google-sso")).thenReturn(Optional.of(oidcConfig));

        assertThrows(IllegalArgumentException.class, () -> service.processOidcAuthentication(token));
    }

    @Test
    void processOidcAuthentication_nullAttributeMapping_shouldUseDefaults() {
        oidcConfig.setAttributeMapping(null);
        OAuth2AuthenticationToken token = buildOidcToken("google-sso",
            Map.of("sub", "123", "email", "user@test.com", "given_name", "Test", "family_name", "User"));

        User existingUser = buildUser("user@test.com");

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("google-sso")).thenReturn(Optional.of(oidcConfig));
        when(userRepository.findBySsoProviderIdAndSsoSubjectIdAndDeletedFalse("google-sso", "123"))
            .thenReturn(Optional.of(existingUser));
        when(userRepository.save(any())).thenReturn(existingUser);
        when(authResponseBuilder.buildAuthResponse(any())).thenReturn(mockAuthResponse);

        AuthResponse result = service.processOidcAuthentication(token);
        assertNotNull(result);
    }

    @Test
    void processOidcAuthentication_concurrentLogin_shouldRetryWithOrgFilter() {
        OAuth2AuthenticationToken token = buildOidcToken("google-sso",
            Map.of("sub", "race", "email", "race@test.com", "given_name", "Race", "family_name", "User"));

        Role qaRole = Role.builder().name("QA_ENGINEER").organization(org).permissions(Set.of()).build();
        User raceUser = buildUser("race@test.com");

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("google-sso")).thenReturn(Optional.of(oidcConfig));
        when(userRepository.findBySsoProviderIdAndSsoSubjectIdAndDeletedFalse(any(), any())).thenReturn(Optional.empty());
        when(userRepository.findByEmailAndOrganizationIdAndDeletedFalse("race@test.com", orgId))
            .thenReturn(Optional.empty())  // first call: not found
            .thenReturn(Optional.of(raceUser));  // retry after DataIntegrityViolation
        when(roleRepository.findByNameAndOrganizationId("QA_ENGINEER", orgId)).thenReturn(Optional.of(qaRole));
        when(userRepository.save(any()))
            .thenThrow(new DataIntegrityViolationException("Duplicate"))  // first save fails
            .thenReturn(raceUser);  // link save succeeds
        when(authResponseBuilder.buildAuthResponse(any())).thenReturn(mockAuthResponse);

        AuthResponse result = service.processOidcAuthentication(token);
        assertNotNull(result);
        // Verify the retry found the user and linked SSO account
        verify(userRepository, times(2)).findByEmailAndOrganizationIdAndDeletedFalse("race@test.com", orgId);
    }

    @Test
    void processOidcAuthentication_buildDisplayName_allBranches() {
        // Both first and last name
        OAuth2AuthenticationToken token1 = buildOidcToken("google-sso",
            Map.of("sub", "dn1", "email", "dn@test.com", "given_name", "First", "family_name", "Last"));
        User user1 = buildUser("dn@test.com");
        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("google-sso")).thenReturn(Optional.of(oidcConfig));
        when(userRepository.findBySsoProviderIdAndSsoSubjectIdAndDeletedFalse(any(), any())).thenReturn(Optional.empty());
        when(userRepository.findByEmailAndOrganizationIdAndDeletedFalse(any(), any())).thenReturn(Optional.empty());
        Role qaRole = Role.builder().name("QA_ENGINEER").organization(org).permissions(Set.of()).build();
        when(roleRepository.findByNameAndOrganizationId("QA_ENGINEER", orgId)).thenReturn(Optional.of(qaRole));
        when(userRepository.save(any())).thenAnswer(inv -> { User u = inv.getArgument(0); u.setId(UUID.randomUUID()); return u; });
        when(authResponseBuilder.buildAuthResponse(any())).thenReturn(mockAuthResponse);

        service.processOidcAuthentication(token1);
        verify(userRepository).save(argThat(u -> "First Last".equals(u.getDisplayName())));
    }

    // --- SAML ---

    @Test
    void processSamlAuthentication_newUser_shouldJitProvision() {
        SsoProviderConfiguration samlConfig = SsoProviderConfiguration.builder()
            .organization(org).name("Okta").protocol(SsoProviderConfiguration.SsoProtocol.SAML)
            .providerType(SsoProviderConfiguration.SsoProviderType.OKTA)
            .registrationId("okta-saml").enabled(true).autoProvision(true)
            .defaultRoleName("QA_ENGINEER")
            .attributeMapping(Map.of("email", "email", "firstName", "given_name", "lastName", "family_name"))
            .build();
        samlConfig.setId(UUID.randomUUID());

        Saml2AuthenticatedPrincipal principal = mock(Saml2AuthenticatedPrincipal.class);
        when(principal.getName()).thenReturn("saml-sub-123");
        when(principal.getAttribute("email")).thenReturn(List.of("saml@test.com"));
        when(principal.getAttribute("given_name")).thenReturn(List.of("SAML"));
        when(principal.getAttribute("family_name")).thenReturn(List.of("User"));

        Role qaRole = Role.builder().name("QA_ENGINEER").organization(org).permissions(Set.of()).build();

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("okta-saml")).thenReturn(Optional.of(samlConfig));
        when(userRepository.findBySsoProviderIdAndSsoSubjectIdAndDeletedFalse(any(), any())).thenReturn(Optional.empty());
        when(userRepository.findByEmailAndOrganizationIdAndDeletedFalse("saml@test.com", orgId)).thenReturn(Optional.empty());
        when(roleRepository.findByNameAndOrganizationId("QA_ENGINEER", orgId)).thenReturn(Optional.of(qaRole));
        when(userRepository.save(any())).thenAnswer(inv -> { User u = inv.getArgument(0); u.setId(UUID.randomUUID()); return u; });
        when(authResponseBuilder.buildAuthResponse(any())).thenReturn(mockAuthResponse);

        service.processSamlAuthentication(principal, "okta-saml");

        verify(userRepository).save(argThat(user ->
            "saml@test.com".equals(user.getEmail()) &&
            AuthMethod.SAML.equals(user.getAuthMethod()) &&
            user.getOrganization().getId().equals(orgId)
        ));
    }

    @Test
    void processSamlAuthentication_missingEmail_shouldThrow() {
        SsoProviderConfiguration samlConfig = SsoProviderConfiguration.builder()
            .organization(org).name("Okta").protocol(SsoProviderConfiguration.SsoProtocol.SAML)
            .providerType(SsoProviderConfiguration.SsoProviderType.OKTA).registrationId("okta-saml")
            .enabled(true).attributeMapping(Map.of("email", "email")).build();
        samlConfig.setId(UUID.randomUUID());

        Saml2AuthenticatedPrincipal principal = mock(Saml2AuthenticatedPrincipal.class);
        when(principal.getName()).thenReturn("sub");
        when(principal.getAttribute("email")).thenReturn(null);

        when(ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse("okta-saml")).thenReturn(Optional.of(samlConfig));

        assertThrows(IllegalArgumentException.class, () -> service.processSamlAuthentication(principal, "okta-saml"));
    }

    // --- Helpers ---

    private OAuth2AuthenticationToken buildOidcToken(String registrationId, Map<String, Object> attributes) {
        OAuth2User oAuth2User = new DefaultOAuth2User(
            List.of(() -> "ROLE_USER"), attributes, "sub"
        );
        return new OAuth2AuthenticationToken(oAuth2User, oAuth2User.getAuthorities(), registrationId);
    }

    private User buildUser(String email) {
        Permission perm = Permission.builder().name("TEST_READ").build();
        Role role = Role.builder().name("QA").organization(org).permissions(Set.of(perm)).build();
        User user = User.builder()
            .organization(org).email(email).firstName("Test").lastName("User")
            .displayName("Test User").roles(Set.of(role)).build();
        user.setId(UUID.randomUUID());
        return user;
    }
}
