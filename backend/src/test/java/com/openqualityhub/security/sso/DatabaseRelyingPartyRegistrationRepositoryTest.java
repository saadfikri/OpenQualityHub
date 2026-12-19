package com.openqualityhub.security.sso;

import com.openqualityhub.entity.SsoProviderConfiguration;
import com.openqualityhub.entity.SsoProviderConfiguration.SsoProtocol;
import com.openqualityhub.entity.SsoProviderConfiguration.SsoProviderType;
import com.openqualityhub.event.SsoConfigurationChangedEvent;
import com.openqualityhub.repository.SsoProviderConfigurationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DatabaseRelyingPartyRegistrationRepositoryTest {

    @Test
    void findByRegistrationId_shouldReturnNullForMissing() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseRelyingPartyRegistrationRepository repo = new DatabaseRelyingPartyRegistrationRepository(ssoRepo);

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("missing"))
            .thenReturn(Optional.empty());

        assertNull(repo.findByRegistrationId("missing"));
    }

    @Test
    void findByRegistrationId_shouldReturnNullForOidcConfig() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseRelyingPartyRegistrationRepository repo = new DatabaseRelyingPartyRegistrationRepository(ssoRepo);

        SsoProviderConfiguration oidcConfig = SsoProviderConfiguration.builder()
            .registrationId("oidc-only").protocol(SsoProtocol.OIDC)
            .providerType(SsoProviderType.GOOGLE).build();

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("oidc-only"))
            .thenReturn(Optional.of(oidcConfig));

        assertNull(repo.findByRegistrationId("oidc-only"));
    }

    @Test
    void findByRegistrationId_shouldReturnNullForSamlWithoutCertificate() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseRelyingPartyRegistrationRepository repo = new DatabaseRelyingPartyRegistrationRepository(ssoRepo);

        SsoProviderConfiguration samlConfig = SsoProviderConfiguration.builder()
            .registrationId("no-cert").protocol(SsoProtocol.SAML)
            .providerType(SsoProviderType.GENERIC)
            .entityId("eid").ssoUrl("https://sso")
            .certificate(null)
            .build();

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("no-cert"))
            .thenReturn(Optional.of(samlConfig));

        assertNull(repo.findByRegistrationId("no-cert"));
    }

    @Test
    void findByRegistrationId_shouldNotCacheNullResults() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseRelyingPartyRegistrationRepository repo = new DatabaseRelyingPartyRegistrationRepository(ssoRepo);

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("cached"))
            .thenReturn(Optional.empty());

        repo.findByRegistrationId("cached");
        repo.findByRegistrationId("cached");

        // Caffeine does not cache null values, so each call hits the DB
        verify(ssoRepo, times(2)).findByRegistrationIdAndEnabledTrueAndDeletedFalse("cached");
    }

    @Test
    void onSsoConfigurationChanged_shouldInvalidateCache() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseRelyingPartyRegistrationRepository repo = new DatabaseRelyingPartyRegistrationRepository(ssoRepo);

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("inv"))
            .thenReturn(Optional.empty());

        repo.findByRegistrationId("inv");
        repo.onSsoConfigurationChanged(new SsoConfigurationChangedEvent(this, "inv"));
        repo.findByRegistrationId("inv");

        verify(ssoRepo, times(2)).findByRegistrationIdAndEnabledTrueAndDeletedFalse("inv");
    }
}
