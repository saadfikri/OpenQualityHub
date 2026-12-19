package com.openqualityhub.security.sso;

import com.openqualityhub.dto.response.AuthResponse;
import com.openqualityhub.service.SsoAuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Slf4j
@Component
@RequiredArgsConstructor
public class OidcAuthenticationSuccessHandler implements AuthenticationSuccessHandler {

    private final SsoAuthService ssoAuthService;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        try {
            OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;
            AuthResponse authResponse = ssoAuthService.processOidcAuthentication(oauthToken);

            String redirectUrl = frontendUrl + "/auth/sso/callback#accessToken=" +
                URLEncoder.encode(authResponse.getAccessToken(), StandardCharsets.UTF_8) +
                "&refreshToken=" + URLEncoder.encode(authResponse.getRefreshToken(), StandardCharsets.UTF_8);

            invalidateSession(request);
            response.sendRedirect(redirectUrl);
        } catch (Exception e) {
            log.error("OIDC authentication failed for registration: {}",
                ((OAuth2AuthenticationToken) authentication).getAuthorizedClientRegistrationId(), e);
            invalidateSession(request);
            String errorUrl = frontendUrl + "/login?sso_error=" +
                URLEncoder.encode("Authentication failed. Please try again or contact your administrator.",
                    StandardCharsets.UTF_8);
            response.sendRedirect(errorUrl);
        }
    }

    private void invalidateSession(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
    }
}
