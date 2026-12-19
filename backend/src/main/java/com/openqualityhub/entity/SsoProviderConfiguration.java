package com.openqualityhub.entity;

import com.openqualityhub.security.EncryptedStringConverter;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

@Entity
@Table(name = "sso_provider_configurations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SsoProviderConfiguration extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id", nullable = false)
    private Organization organization;

    @Column(nullable = false, length = 200)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private SsoProtocol protocol;

    @Enumerated(EnumType.STRING)
    @Column(name = "provider_type", nullable = false, length = 50)
    private SsoProviderType providerType;

    @Column(name = "registration_id", nullable = false, unique = true, length = 100)
    private String registrationId;

    @Column(nullable = false)
    @Builder.Default
    private boolean enabled = false;

    // --- OIDC fields ---

    @Column(name = "client_id", length = 500)
    private String clientId;

    @Convert(converter = EncryptedStringConverter.class)
    @Column(name = "client_secret", length = 2000)
    private String clientSecret;

    @Column(name = "issuer_uri", length = 1000)
    private String issuerUri;

    @Column(name = "authorization_uri", length = 1000)
    private String authorizationUri;

    @Column(name = "token_uri", length = 1000)
    private String tokenUri;

    @Column(name = "jwk_set_uri", length = 1000)
    private String jwkSetUri;

    @Column(name = "user_info_uri", length = 1000)
    private String userInfoUri;

    @Column(length = 500)
    @Builder.Default
    private String scopes = "openid,profile,email";

    // --- SAML fields ---

    @Column(name = "entity_id", length = 1000)
    private String entityId;

    @Column(name = "sso_url", length = 1000)
    private String ssoUrl;

    @Convert(converter = EncryptedStringConverter.class)
    @Column(columnDefinition = "TEXT")
    private String certificate;

    @Column(name = "metadata_url", length = 1000)
    private String metadataUrl;

    @Column(name = "sign_requests")
    @Builder.Default
    private boolean signRequests = true;

    @Column(name = "want_assertions_signed")
    @Builder.Default
    private boolean wantAssertionsSigned = true;

    // --- Attribute mapping ---

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "attribute_mapping", columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, String> attributeMapping = Map.of(
        "email", "email",
        "firstName", "given_name",
        "lastName", "family_name"
    );

    // --- Provisioning ---

    @Column(name = "default_role_name", length = 100)
    @Builder.Default
    private String defaultRoleName = "QA_ENGINEER";

    @Column(name = "auto_provision")
    @Builder.Default
    private boolean autoProvision = true;

    // --- SP keys for SAML ---

    @Convert(converter = EncryptedStringConverter.class)
    @Column(name = "sp_private_key", columnDefinition = "TEXT")
    private String spPrivateKey;

    @Column(name = "sp_certificate", columnDefinition = "TEXT")
    private String spCertificate;

    public enum SsoProtocol { OIDC, SAML }

    public enum SsoProviderType { GOOGLE, AZURE_AD, OKTA, KEYCLOAK, ONELOGIN, GENERIC }
}
