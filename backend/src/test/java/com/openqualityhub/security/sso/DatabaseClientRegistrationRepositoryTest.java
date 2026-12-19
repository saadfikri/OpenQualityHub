package com.openqualityhub.security.sso;

import com.openqualityhub.entity.SsoProviderConfiguration;
import com.openqualityhub.entity.SsoProviderConfiguration.SsoProtocol;
import com.openqualityhub.entity.SsoProviderConfiguration.SsoProviderType;
import com.openqualityhub.event.SsoConfigurationChangedEvent;
import com.openqualityhub.repository.SsoProviderConfigurationRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.client.registration.ClientRegistration;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DatabaseClientRegistrationRepositoryTest {

    @Test
    void findByRegistrationId_shouldBuildClientRegistration() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseClientRegistrationRepository repo = new DatabaseClientRegistrationRepository(ssoRepo);

        SsoProviderConfiguration config = SsoProviderConfiguration.builder()
            .registrationId("test-oidc").name("Test OIDC")
            .protocol(SsoProtocol.OIDC).providerType(SsoProviderType.GOOGLE)
            .clientId("my-client-id").clientSecret("my-secret")
            .issuerUri("https://accounts.google.com")
            .authorizationUri("https://accounts.google.com/o/oauth2/v2/auth")
            .tokenUri("https://oauth2.googleapis.com/token")
            .jwkSetUri("https://www.googleapis.com/oauth2/v3/certs")
            .scopes("openid,profile,email")
            .build();

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("test-oidc"))
            .thenReturn(Optional.of(config));

        ClientRegistration result = repo.findByRegistrationId("test-oidc");

        assertNotNull(result);
        assertEquals("test-oidc", result.getRegistrationId());
        assertEquals("my-client-id", result.getClientId());
        assertEquals("my-secret", result.getClientSecret());
        assertTrue(result.getScopes().contains("openid"));
    }

    @Test
    void findByRegistrationId_shouldReturnNullForMissing() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseClientRegistrationRepository repo = new DatabaseClientRegistrationRepository(ssoRepo);

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("missing"))
            .thenReturn(Optional.empty());

        assertNull(repo.findByRegistrationId("missing"));
    }

    @Test
    void findByRegistrationId_shouldReturnNullForSamlConfig() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseClientRegistrationRepository repo = new DatabaseClientRegistrationRepository(ssoRepo);

        SsoProviderConfiguration samlConfig = SsoProviderConfiguration.builder()
            .registrationId("saml-only").protocol(SsoProtocol.SAML)
            .providerType(SsoProviderType.OKTA).build();

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("saml-only"))
            .thenReturn(Optional.of(samlConfig));

        assertNull(repo.findByRegistrationId("saml-only"));
    }

    @Test
    void findByRegistrationId_shouldCacheResults() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseClientRegistrationRepository repo = new DatabaseClientRegistrationRepository(ssoRepo);

        SsoProviderConfiguration config = SsoProviderConfiguration.builder()
            .registrationId("cached").name("Cached").protocol(SsoProtocol.OIDC)
            .providerType(SsoProviderType.GENERIC)
            .clientId("cid").clientSecret("cs")
            .authorizationUri("https://auth").tokenUri("https://token")
            .jwkSetUri("https://jwks")
            .build();

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("cached"))
            .thenReturn(Optional.of(config));

        repo.findByRegistrationId("cached");
        repo.findByRegistrationId("cached");

        verify(ssoRepo, times(1)).findByRegistrationIdAndEnabledTrueAndDeletedFalse("cached");
    }

    @Test
    void onSsoConfigurationChanged_shouldInvalidateCache() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseClientRegistrationRepository repo = new DatabaseClientRegistrationRepository(ssoRepo);

        SsoProviderConfiguration config = SsoProviderConfiguration.builder()
            .registrationId("invalidate-me").name("Inv").protocol(SsoProtocol.OIDC)
            .providerType(SsoProviderType.GENERIC)
            .clientId("cid").clientSecret("cs")
            .authorizationUri("https://auth").tokenUri("https://token")
            .jwkSetUri("https://jwks")
            .build();

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("invalidate-me"))
            .thenReturn(Optional.of(config));

        repo.findByRegistrationId("invalidate-me");
        repo.onSsoConfigurationChanged(new SsoConfigurationChangedEvent(this, "invalidate-me"));
        repo.findByRegistrationId("invalidate-me");

        verify(ssoRepo, times(2)).findByRegistrationIdAndEnabledTrueAndDeletedFalse("invalidate-me");
    }

    @Test
    void findByRegistrationId_shouldParseDefaultScopes() {
        SsoProviderConfigurationRepository ssoRepo = mock(SsoProviderConfigurationRepository.class);
        DatabaseClientRegistrationRepository repo = new DatabaseClientRegistrationRepository(ssoRepo);

        SsoProviderConfiguration config = SsoProviderConfiguration.builder()
            .registrationId("no-scopes").name("NS").protocol(SsoProtocol.OIDC)
            .providerType(SsoProviderType.GENERIC)
            .clientId("cid").clientSecret("cs")
            .authorizationUri("https://auth").tokenUri("https://token")
            .jwkSetUri("https://jwks")
            .scopes(null)
            .build();

        when(ssoRepo.findByRegistrationIdAndEnabledTrueAndDeletedFalse("no-scopes"))
            .thenReturn(Optional.of(config));

        ClientRegistration result = repo.findByRegistrationId("no-scopes");

        assertNotNull(result);
        assertTrue(result.getScopes().contains("openid"));
        assertTrue(result.getScopes().contains("profile"));
        assertTrue(result.getScopes().contains("email"));
    }
}
