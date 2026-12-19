package com.openqualityhub.security.sso;

import com.openqualityhub.dto.response.AuthResponse;
import com.openqualityhub.service.SsoAuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.saml2.provider.service.authentication.DefaultSaml2AuthenticatedPrincipal;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.*;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.mockito.Mockito.RETURNS_DEEP_STUBS;

@ExtendWith(MockitoExtension.class)
class SsoHandlersTest {

    @Mock private SsoAuthService ssoAuthService;
    @Mock private HttpServletRequest request;
    @Mock private HttpServletResponse response;
    @Mock private HttpSession session;

    // --- OIDC Success Handler ---

    @InjectMocks private OidcAuthenticationSuccessHandler oidcHandler;

    @Test
    void oidcHandler_shouldRedirectWithTokens() throws Exception {
        ReflectionTestUtils.setField(oidcHandler, "frontendUrl", "http://localhost:5173");

        OAuth2AuthenticationToken auth = mock(OAuth2AuthenticationToken.class, RETURNS_DEEP_STUBS);
        AuthResponse authResponse = AuthResponse.builder()
            .accessToken("access-jwt").refreshToken("refresh-jwt").build();

        when(ssoAuthService.processOidcAuthentication(auth)).thenReturn(authResponse);
        when(request.getSession(false)).thenReturn(session);

        oidcHandler.onAuthenticationSuccess(request, response, auth);

        verify(response).sendRedirect(contains("accessToken=access-jwt"));
        verify(response).sendRedirect(contains("refreshToken=refresh-jwt"));
        verify(session).invalidate();
    }

    @Test
    void oidcHandler_shouldRedirectToErrorWithGenericMessage() throws Exception {
        ReflectionTestUtils.setField(oidcHandler, "frontendUrl", "http://localhost:5173");

        OAuth2AuthenticationToken auth = mock(OAuth2AuthenticationToken.class);
        when(auth.getAuthorizedClientRegistrationId()).thenReturn("test-oidc");
        when(ssoAuthService.processOidcAuthentication(auth))
            .thenThrow(new RuntimeException("Internal DB error at 10.0.0.5:5432"));
        when(request.getSession(false)).thenReturn(session);

        oidcHandler.onAuthenticationSuccess(request, response, auth);

        // Verify generic message, NOT the internal error
        verify(response).sendRedirect(contains("sso_error="));
        verify(response).sendRedirect(argThat(url -> !url.contains("10.0.0.5")));
        verify(response).sendRedirect(contains("Authentication+failed"));
        verify(session).invalidate();
    }

    @Test
    void oidcHandler_shouldHandleNullSession() throws Exception {
        ReflectionTestUtils.setField(oidcHandler, "frontendUrl", "http://localhost:5173");

        OAuth2AuthenticationToken auth = mock(OAuth2AuthenticationToken.class, RETURNS_DEEP_STUBS);
        AuthResponse authResponse = AuthResponse.builder()
            .accessToken("at").refreshToken("rt").build();

        when(ssoAuthService.processOidcAuthentication(auth)).thenReturn(authResponse);
        when(request.getSession(false)).thenReturn(null);

        oidcHandler.onAuthenticationSuccess(request, response, auth);

        verify(response).sendRedirect(contains("accessToken=at"));
    }

    // --- SAML Success Handler ---

    @InjectMocks private SamlAuthenticationSuccessHandler samlHandler;

    @Test
    void samlHandler_shouldRedirectWithTokens() throws Exception {
        ReflectionTestUtils.setField(samlHandler, "frontendUrl", "http://localhost:5173");

        DefaultSaml2AuthenticatedPrincipal principal = new DefaultSaml2AuthenticatedPrincipal(
            "saml-subject", Map.of("email", List.of("user@test.com")));
        principal.setRelyingPartyRegistrationId("okta-saml");

        Authentication auth = mock(Authentication.class);
        when(auth.getPrincipal()).thenReturn(principal);

        AuthResponse authResponse = AuthResponse.builder()
            .accessToken("saml-access").refreshToken("saml-refresh").build();
        when(ssoAuthService.processSamlAuthentication(eq(principal), eq("okta-saml"))).thenReturn(authResponse);
        when(request.getSession(false)).thenReturn(session);

        samlHandler.onAuthenticationSuccess(request, response, auth);

        verify(response).sendRedirect(contains("accessToken=saml-access"));
        verify(session).invalidate();
    }

    @Test
    void samlHandler_shouldRejectNonDefaultPrincipal() throws Exception {
        ReflectionTestUtils.setField(samlHandler, "frontendUrl", "http://localhost:5173");

        // A non-DefaultSaml2AuthenticatedPrincipal should be rejected
        Authentication auth = mock(Authentication.class);
        when(auth.getPrincipal()).thenReturn("not-a-saml-principal");
        when(request.getSession(false)).thenReturn(session);

        samlHandler.onAuthenticationSuccess(request, response, auth);

        // Should redirect to error, not succeed
        verify(response).sendRedirect(contains("sso_error="));
        verify(session).invalidate();
    }

    @Test
    void samlHandler_shouldRejectNullRegistrationId() throws Exception {
        ReflectionTestUtils.setField(samlHandler, "frontendUrl", "http://localhost:5173");

        DefaultSaml2AuthenticatedPrincipal principal = new DefaultSaml2AuthenticatedPrincipal(
            "saml-subject", Map.of());
        // registrationId not set → null

        Authentication auth = mock(Authentication.class);
        when(auth.getPrincipal()).thenReturn(principal);
        when(request.getSession(false)).thenReturn(session);

        samlHandler.onAuthenticationSuccess(request, response, auth);

        verify(response).sendRedirect(contains("sso_error="));
        verify(session).invalidate();
    }

    @Test
    void samlHandler_shouldReturnGenericErrorMessage() throws Exception {
        ReflectionTestUtils.setField(samlHandler, "frontendUrl", "http://localhost:5173");

        DefaultSaml2AuthenticatedPrincipal principal = new DefaultSaml2AuthenticatedPrincipal(
            "saml-subject", Map.of("email", List.of("user@test.com")));
        principal.setRelyingPartyRegistrationId("okta-saml");

        Authentication auth = mock(Authentication.class);
        when(auth.getPrincipal()).thenReturn(principal);
        when(ssoAuthService.processSamlAuthentication(any(), any()))
            .thenThrow(new RuntimeException("DB connection refused at 192.168.1.100"));
        when(request.getSession(false)).thenReturn(session);

        samlHandler.onAuthenticationSuccess(request, response, auth);

        verify(response).sendRedirect(argThat(url -> !url.contains("192.168.1.100")));
        verify(response).sendRedirect(contains("Authentication+failed"));
    }

    // --- Failure Handler ---

    @InjectMocks private SsoAuthenticationFailureHandler failureHandler;

    @Test
    void failureHandler_shouldRedirectToLoginWithGenericError() throws Exception {
        ReflectionTestUtils.setField(failureHandler, "frontendUrl", "http://localhost:5173");

        BadCredentialsException ex = new BadCredentialsException("Internal detail: LDAP server at 10.0.0.1");

        failureHandler.onAuthenticationFailure(request, response, ex);

        verify(response).sendRedirect(contains("/login?sso_error="));
        // Must NOT contain the internal detail
        verify(response).sendRedirect(argThat(url -> !url.contains("10.0.0.1")));
    }
}
