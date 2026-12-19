package com.openqualityhub.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
public class SsoProviderResponse {
    private UUID id;
    private String name;
    private String protocol;
    private String providerType;
    private String registrationId;
    private boolean enabled;

    // OIDC fields (clientSecret masked)
    private String clientId;
    private boolean hasClientSecret;
    private String issuerUri;
    private String authorizationUri;
    private String tokenUri;
    private String jwkSetUri;
    private String userInfoUri;
    private String scopes;

    // SAML fields (certificate/keys masked)
    private String entityId;
    private String ssoUrl;
    private boolean hasCertificate;
    private String metadataUrl;
    private boolean signRequests;
    private boolean wantAssertionsSigned;
    private boolean hasSpPrivateKey;
    private boolean hasSpCertificate;

    // Attribute mapping
    private Map<String, String> attributeMapping;

    // Provisioning
    private String defaultRoleName;
    private boolean autoProvision;

    // Audit
    private Instant createdAt;
    private Instant updatedAt;
}
