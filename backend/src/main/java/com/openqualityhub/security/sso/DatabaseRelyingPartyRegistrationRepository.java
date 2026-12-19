package com.openqualityhub.security.sso;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.openqualityhub.entity.SsoProviderConfiguration;
import com.openqualityhub.event.SsoConfigurationChangedEvent;
import com.openqualityhub.repository.SsoProviderConfigurationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.security.saml2.core.Saml2X509Credential;
import org.springframework.security.saml2.provider.service.registration.RelyingPartyRegistration;
import org.springframework.security.saml2.provider.service.registration.RelyingPartyRegistrationRepository;
import org.springframework.security.saml2.provider.service.registration.RelyingPartyRegistrations;
import org.springframework.security.saml2.provider.service.registration.Saml2MessageBinding;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.cert.CertificateExpiredException;
import java.security.cert.CertificateFactory;
import java.security.cert.CertificateNotYetValidException;
import java.security.cert.X509Certificate;
import java.security.interfaces.RSAPrivateKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Base64;
import java.util.concurrent.TimeUnit;

@Slf4j
@Component
public class DatabaseRelyingPartyRegistrationRepository implements RelyingPartyRegistrationRepository {

    private static final int MIN_RSA_KEY_BITS = 2048;

    private final SsoProviderConfigurationRepository ssoRepository;
    private final Cache<String, RelyingPartyRegistration> cache;

    public DatabaseRelyingPartyRegistrationRepository(SsoProviderConfigurationRepository ssoRepository) {
        this.ssoRepository = ssoRepository;
        this.cache = Caffeine.newBuilder()
            .maximumSize(100)
            .expireAfterWrite(5, TimeUnit.MINUTES)
            .build();
    }

    @Override
    public RelyingPartyRegistration findByRegistrationId(String registrationId) {
        return cache.get(registrationId, this::loadRelyingPartyRegistration);
    }

    @EventListener
    public void onSsoConfigurationChanged(SsoConfigurationChangedEvent event) {
        cache.invalidate(event.getRegistrationId());
        log.debug("Invalidated SAML relying party cache for: {}", event.getRegistrationId());
    }

    private RelyingPartyRegistration loadRelyingPartyRegistration(String registrationId) {
        return ssoRepository.findByRegistrationIdAndEnabledTrueAndDeletedFalse(registrationId)
            .filter(config -> config.getProtocol() == SsoProviderConfiguration.SsoProtocol.SAML)
            .map(this::buildRelyingPartyRegistration)
            .orElse(null);
    }

    private RelyingPartyRegistration buildRelyingPartyRegistration(SsoProviderConfiguration config) {
        // If metadata URL is available, use it for auto-configuration
        if (config.getMetadataUrl() != null && !config.getMetadataUrl().isBlank()) {
            try {
                RelyingPartyRegistration.Builder builder = RelyingPartyRegistrations
                    .fromMetadataLocation(config.getMetadataUrl())
                    .registrationId(config.getRegistrationId());

                addSpCredentials(builder, config);
                log.debug("Built SAML RelyingPartyRegistration from metadata for: {}", config.getRegistrationId());
                return builder.build();
            } catch (Exception e) {
                log.warn("Failed to load SAML metadata from {}, falling back to manual config",
                    config.getMetadataUrl());
            }
        }

        // Manual configuration
        if (config.getCertificate() == null || config.getCertificate().isBlank()) {
            log.error("SAML provider {} has no certificate configured", config.getRegistrationId());
            return null;
        }

        X509Certificate idpCert;
        try {
            idpCert = parseCertificate(config.getCertificate());
        } catch (IllegalArgumentException e) {
            log.error("SAML provider {} has invalid certificate: {}", config.getRegistrationId(), e.getMessage());
            return null;
        }
        Saml2X509Credential verificationCredential = Saml2X509Credential.verification(idpCert);

        RelyingPartyRegistration.Builder builder = RelyingPartyRegistration.withRegistrationId(config.getRegistrationId())
            .assertingPartyDetails(party -> party
                .entityId(config.getEntityId())
                .singleSignOnServiceLocation(config.getSsoUrl())
                .singleSignOnServiceBinding(Saml2MessageBinding.POST)
                .wantAuthnRequestsSigned(config.isSignRequests())
                .verificationX509Credentials(c -> c.add(verificationCredential))
            )
            .assertionConsumerServiceLocation("{baseUrl}/login/saml2/sso/{registrationId}");

        addSpCredentials(builder, config);
        log.debug("Built SAML RelyingPartyRegistration manually for: {}", config.getRegistrationId());
        return builder.build();
    }

    private void addSpCredentials(RelyingPartyRegistration.Builder builder, SsoProviderConfiguration config) {
        if (config.getSpPrivateKey() != null && !config.getSpPrivateKey().isBlank()
            && config.getSpCertificate() != null && !config.getSpCertificate().isBlank()) {
            PrivateKey privateKey = parsePrivateKey(config.getSpPrivateKey());
            X509Certificate spCert = parseCertificate(config.getSpCertificate());
            Saml2X509Credential signingCredential = Saml2X509Credential.signing(privateKey, spCert);
            builder.signingX509Credentials(c -> c.add(signingCredential));
        }
    }

    private X509Certificate parseCertificate(String pem) {
        try {
            String cleaned = pem
                .replace("-----BEGIN CERTIFICATE-----", "")
                .replace("-----END CERTIFICATE-----", "")
                .replaceAll("\\s", "");
            byte[] decoded = Base64.getDecoder().decode(cleaned);
            CertificateFactory cf = CertificateFactory.getInstance("X.509");
            X509Certificate cert = (X509Certificate) cf.generateCertificate(new ByteArrayInputStream(decoded));

            // Validate certificate is not expired
            try {
                cert.checkValidity();
            } catch (CertificateExpiredException e) {
                throw new IllegalArgumentException("Certificate has expired: " + cert.getNotAfter(), e);
            } catch (CertificateNotYetValidException e) {
                throw new IllegalArgumentException("Certificate is not yet valid: " + cert.getNotBefore(), e);
            }

            // Warn if expiring within 30 days
            long thirtyDays = 30L * 24 * 60 * 60 * 1000;
            if (cert.getNotAfter().getTime() - System.currentTimeMillis() < thirtyDays) {
                log.warn("SAML certificate expiring soon: {}", cert.getNotAfter());
            }

            return cert;
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid X.509 certificate format", e);
        }
    }

    private PrivateKey parsePrivateKey(String pem) {
        try {
            String cleaned = pem
                .replace("-----BEGIN PRIVATE KEY-----", "")
                .replace("-----END PRIVATE KEY-----", "")
                .replaceAll("\\s", "");
            byte[] decoded = Base64.getDecoder().decode(cleaned);
            PKCS8EncodedKeySpec spec = new PKCS8EncodedKeySpec(decoded);
            KeyFactory kf = KeyFactory.getInstance("RSA");
            PrivateKey key = kf.generatePrivate(spec);

            // Validate RSA key strength
            if (key instanceof RSAPrivateKey rsaKey) {
                int keyBits = rsaKey.getModulus().bitLength();
                if (keyBits < MIN_RSA_KEY_BITS) {
                    throw new IllegalArgumentException(
                        "RSA private key must be at least " + MIN_RSA_KEY_BITS + " bits (got " + keyBits + ")");
                }
            }

            return key;
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid PKCS8 private key format", e);
        }
    }
}
