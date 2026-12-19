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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SsoConfigurationServiceImplTest {

    @Mock private SsoProviderConfigurationRepository ssoRepository;
    @Mock private OrganizationRepository organizationRepository;
    @Mock private SsoProviderMapper ssoProviderMapper;
    @Mock private ApplicationEventPublisher eventPublisher;

    @InjectMocks private SsoConfigurationServiceImpl service;

    private static final UUID ORG_ID = UUID.randomUUID();
    private Organization org;

    @BeforeEach
    void setUp() {
        org = Organization.builder().name("Test Org").build();
        org.setId(ORG_ID);
    }

    // --- Create ---

    @Test
    void create_oidcProvider_shouldSucceed() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Google SSO").protocol("OIDC").providerType("GOOGLE")
            .registrationId("google-sso").clientId("client-123").issuerUri("https://accounts.google.com")
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("google-sso")).thenReturn(false);
        when(ssoRepository.save(any())).thenAnswer(inv -> {
            SsoProviderConfiguration c = inv.getArgument(0);
            c.setId(UUID.randomUUID());
            return c;
        });
        when(ssoProviderMapper.toResponse(any())).thenReturn(SsoProviderResponse.builder().name("Google SSO").build());

        SsoProviderResponse result = service.create(ORG_ID, request);

        assertNotNull(result);
        verify(ssoRepository).save(any());
        verify(eventPublisher).publishEvent(any(SsoConfigurationChangedEvent.class));
    }

    @Test
    void create_shouldThrowOnDuplicateRegistrationId() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Dup").protocol("OIDC").providerType("GENERIC")
            .registrationId("existing").clientId("c").issuerUri("https://iss")
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("existing")).thenReturn(true);

        assertThrows(IllegalArgumentException.class, () -> service.create(ORG_ID, request));
        verify(ssoRepository, never()).save(any());
    }

    @Test
    void create_oidcWithoutClientId_shouldThrow() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Bad OIDC").protocol("OIDC").providerType("GENERIC")
            .registrationId("bad").issuerUri("https://iss")
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("bad")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> service.create(ORG_ID, request));
    }

    @Test
    void create_oidcWithoutIssuerUri_shouldThrow() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Bad OIDC").protocol("OIDC").providerType("GENERIC")
            .registrationId("bad").clientId("c")
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("bad")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> service.create(ORG_ID, request));
    }

    @Test
    void create_samlWithoutEntityId_shouldThrow() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Bad SAML").protocol("SAML").providerType("GENERIC")
            .registrationId("bad").ssoUrl("https://sso").certificate("CERT")
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("bad")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> service.create(ORG_ID, request));
    }

    @Test
    void create_samlWithoutCertificate_shouldThrow() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Bad SAML").protocol("SAML").providerType("GENERIC")
            .registrationId("bad").entityId("eid").ssoUrl("https://sso")
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("bad")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> service.create(ORG_ID, request));
    }

    // --- Update ---

    @Test
    void update_shouldModifyFieldsAndPublishEvent() {
        UUID providerId = UUID.randomUUID();
        SsoProviderConfiguration existing = SsoProviderConfiguration.builder()
            .organization(org).name("Old").protocol(SsoProtocol.OIDC)
            .providerType(SsoProviderType.GENERIC).registrationId("reg").build();
        existing.setId(providerId);

        when(ssoRepository.findByIdAndOrganizationIdAndDeletedFalse(providerId, ORG_ID)).thenReturn(Optional.of(existing));
        when(ssoRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(ssoProviderMapper.toResponse(any())).thenReturn(SsoProviderResponse.builder().name("Updated").build());

        UpdateSsoProviderRequest request = UpdateSsoProviderRequest.builder().name("Updated").build();
        SsoProviderResponse result = service.update(ORG_ID, providerId, request);

        assertEquals("Updated", result.getName());
        verify(eventPublisher).publishEvent(any(SsoConfigurationChangedEvent.class));
    }

    // --- Delete ---

    @Test
    void delete_shouldSoftDeleteAndDisable() {
        UUID providerId = UUID.randomUUID();
        SsoProviderConfiguration config = SsoProviderConfiguration.builder()
            .organization(org).name("ToDelete").protocol(SsoProtocol.OIDC)
            .providerType(SsoProviderType.GENERIC).registrationId("del").enabled(true).build();
        config.setId(providerId);

        when(ssoRepository.findByIdAndOrganizationIdAndDeletedFalse(providerId, ORG_ID)).thenReturn(Optional.of(config));
        when(ssoRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        service.delete(ORG_ID, providerId);

        assertTrue(config.isDeleted());
        assertFalse(config.isEnabled());
        verify(eventPublisher).publishEvent(any(SsoConfigurationChangedEvent.class));
    }

    @Test
    void delete_shouldThrowForNonExistent() {
        UUID providerId = UUID.randomUUID();
        when(ssoRepository.findByIdAndOrganizationIdAndDeletedFalse(providerId, ORG_ID)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> service.delete(ORG_ID, providerId));
    }

    // --- Toggle ---

    @Test
    void toggleEnabled_shouldValidateBeforeEnabling() {
        UUID providerId = UUID.randomUUID();
        SsoProviderConfiguration config = SsoProviderConfiguration.builder()
            .organization(org).name("NoFields").protocol(SsoProtocol.OIDC)
            .providerType(SsoProviderType.GENERIC).registrationId("toggle").build();
        config.setId(providerId);

        when(ssoRepository.findByIdAndOrganizationIdAndDeletedFalse(providerId, ORG_ID)).thenReturn(Optional.of(config));

        assertThrows(IllegalArgumentException.class, () -> service.toggleEnabled(ORG_ID, providerId, true));
    }

    @Test
    void toggleEnabled_shouldDisableWithoutValidation() {
        UUID providerId = UUID.randomUUID();
        SsoProviderConfiguration config = SsoProviderConfiguration.builder()
            .organization(org).name("Active").protocol(SsoProtocol.OIDC)
            .providerType(SsoProviderType.GENERIC).registrationId("toggle")
            .enabled(true).build();
        config.setId(providerId);

        when(ssoRepository.findByIdAndOrganizationIdAndDeletedFalse(providerId, ORG_ID)).thenReturn(Optional.of(config));
        when(ssoRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(ssoProviderMapper.toResponse(any())).thenReturn(SsoProviderResponse.builder().enabled(false).build());

        SsoProviderResponse result = service.toggleEnabled(ORG_ID, providerId, false);

        assertFalse(result.isEnabled());
    }

    // --- Login Options ---

    @Test
    void getAllEnabledLoginOptions_shouldBuildCorrectUrls() {
        SsoProviderConfiguration oidc = SsoProviderConfiguration.builder()
            .name("Google").protocol(SsoProtocol.OIDC).providerType(SsoProviderType.GOOGLE)
            .registrationId("google").enabled(true).build();
        SsoProviderConfiguration saml = SsoProviderConfiguration.builder()
            .name("Okta").protocol(SsoProtocol.SAML).providerType(SsoProviderType.OKTA)
            .registrationId("okta").enabled(true).build();

        when(ssoRepository.findByEnabledTrueAndDeletedFalse()).thenReturn(List.of(oidc, saml));

        List<SsoLoginOptionResponse> options = service.getAllEnabledLoginOptions();

        assertEquals(2, options.size());
        assertEquals("/oauth2/authorization/google", options.get(0).getLoginUrl());
        assertEquals("/saml2/authenticate/okta", options.get(1).getLoginUrl());
        assertEquals("OIDC", options.get(0).getProtocol());
        assertEquals("SAML", options.get(1).getProtocol());
    }

    @Test
    void getAllEnabledLoginOptions_shouldReturnEmptyWhenNone() {
        when(ssoRepository.findByEnabledTrueAndDeletedFalse()).thenReturn(List.of());

        List<SsoLoginOptionResponse> options = service.getAllEnabledLoginOptions();

        assertTrue(options.isEmpty());
    }

    // --- URL Validation (SSRF) ---

    @Test
    void create_shouldRejectJavascriptUrl() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Bad").protocol("OIDC").providerType("GENERIC")
            .registrationId("bad-url").clientId("c").issuerUri("javascript:alert(1)")
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("bad-url")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> service.create(ORG_ID, request));
    }

    @Test
    void create_shouldRejectFileUrl() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Bad").protocol("OIDC").providerType("GENERIC")
            .registrationId("bad-url2").clientId("c").issuerUri("file:///etc/passwd")
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("bad-url2")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> service.create(ORG_ID, request));
    }

    @Test
    void create_shouldRejectCloudMetadataUrl() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Bad").protocol("OIDC").providerType("GENERIC")
            .registrationId("bad-url3").clientId("c").issuerUri("http://169.254.169.254/latest/meta-data")
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("bad-url3")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> service.create(ORG_ID, request));
    }

    // --- Attribute Mapping Validation ---

    @Test
    void create_shouldRejectInvalidAttributeMappingKey() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Bad Mapping").protocol("OIDC").providerType("GENERIC")
            .registrationId("bad-map").clientId("c").issuerUri("https://accounts.example.com")
            .attributeMapping(Map.of("email", "email", "admin", "isAdmin"))
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("bad-map")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> service.create(ORG_ID, request));
    }

    @Test
    void create_shouldRejectEmptyAttributeMappingValue() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Bad Mapping").protocol("OIDC").providerType("GENERIC")
            .registrationId("bad-map2").clientId("c").issuerUri("https://accounts.example.com")
            .attributeMapping(Map.of("email", ""))
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("bad-map2")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> service.create(ORG_ID, request));
    }

    @Test
    void update_shouldValidateUrls() {
        UUID providerId = UUID.randomUUID();
        SsoProviderConfiguration existing = SsoProviderConfiguration.builder()
            .organization(org).name("Old").protocol(SsoProtocol.OIDC)
            .providerType(SsoProviderType.GENERIC).registrationId("reg").build();
        existing.setId(providerId);

        when(ssoRepository.findByIdAndOrganizationIdAndDeletedFalse(providerId, ORG_ID)).thenReturn(Optional.of(existing));

        UpdateSsoProviderRequest request = UpdateSsoProviderRequest.builder()
            .issuerUri("ftp://bad-scheme.com")
            .build();

        assertThrows(IllegalArgumentException.class, () -> service.update(ORG_ID, providerId, request));
    }

    @Test
    void create_shouldAcceptValidHttpsUrl() {
        CreateSsoProviderRequest request = CreateSsoProviderRequest.builder()
            .name("Valid").protocol("OIDC").providerType("GOOGLE")
            .registrationId("valid-url").clientId("client-123").issuerUri("https://accounts.google.com")
            .build();

        when(organizationRepository.findById(ORG_ID)).thenReturn(Optional.of(org));
        when(ssoRepository.existsByRegistrationIdAndDeletedFalse("valid-url")).thenReturn(false);
        when(ssoRepository.save(any())).thenAnswer(inv -> {
            SsoProviderConfiguration c = inv.getArgument(0);
            c.setId(UUID.randomUUID());
            return c;
        });
        when(ssoProviderMapper.toResponse(any())).thenReturn(SsoProviderResponse.builder().name("Valid").build());

        SsoProviderResponse result = service.create(ORG_ID, request);
        assertNotNull(result);
    }
}
