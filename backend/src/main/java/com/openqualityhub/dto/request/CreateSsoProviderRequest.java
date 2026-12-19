package com.openqualityhub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateSsoProviderRequest {

    @NotBlank
    @Size(max = 200)
    private String name;

    @NotNull
    private String protocol; // OIDC or SAML

    @NotNull
    private String providerType; // GOOGLE, AZURE_AD, OKTA, KEYCLOAK, ONELOGIN, GENERIC

    @NotBlank
    @Size(max = 100)
    private String registrationId;

    // OIDC fields
    @Size(max = 500)
    private String clientId;
    @Size(max = 2000)
    private String clientSecret;
    @Size(max = 1000)
    private String issuerUri;
    @Size(max = 1000)
    private String authorizationUri;
    @Size(max = 1000)
    private String tokenUri;
    @Size(max = 1000)
    private String jwkSetUri;
    @Size(max = 1000)
    private String userInfoUri;
    @Size(max = 500)
    private String scopes;

    // SAML fields
    @Size(max = 1000)
    private String entityId;
    @Size(max = 1000)
    private String ssoUrl;
    private String certificate;
    @Size(max = 1000)
    private String metadataUrl;
    private Boolean signRequests;
    private Boolean wantAssertionsSigned;

    // SP keys for SAML
    private String spPrivateKey;
    private String spCertificate;

    // Attribute mapping
    private Map<String, String> attributeMapping;

    // Provisioning
    @Size(max = 100)
    private String defaultRoleName;
    private Boolean autoProvision;
}
