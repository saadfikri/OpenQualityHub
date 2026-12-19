package com.openqualityhub.security;

import com.openqualityhub.dto.response.AuthResponse;
import com.openqualityhub.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class AuthResponseBuilder {

    private final JwtService jwtService;

    public AuthResponse buildAuthResponse(User user) {
        Set<String> permissions = user.getRoles().stream()
            .flatMap(role -> role.getPermissions().stream())
            .map(p -> p.getName())
            .collect(Collectors.toSet());

        String accessToken = jwtService.generateAccessToken(
            user.getId(), user.getEmail(), user.getOrganization().getId().toString(), permissions
        );
        String refreshToken = jwtService.generateRefreshToken(user.getId());

        return AuthResponse.builder()
            .accessToken(accessToken)
            .refreshToken(refreshToken)
            .tokenType("Bearer")
            .userId(user.getId())
            .email(user.getEmail())
            .displayName(user.getDisplayName())
            .organizationId(user.getOrganization().getId())
            .permissions(permissions)
            .build();
    }
}
