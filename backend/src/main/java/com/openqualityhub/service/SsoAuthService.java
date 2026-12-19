package com.openqualityhub.service;

import com.openqualityhub.dto.response.AuthResponse;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.saml2.provider.service.authentication.Saml2AuthenticatedPrincipal;

public interface SsoAuthService {

    AuthResponse processOidcAuthentication(OAuth2AuthenticationToken token);

    AuthResponse processSamlAuthentication(Saml2AuthenticatedPrincipal principal, String registrationId);
}
