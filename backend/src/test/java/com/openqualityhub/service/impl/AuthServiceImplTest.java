package com.openqualityhub.service.impl;

import com.openqualityhub.dto.request.LoginRequest;
import com.openqualityhub.dto.request.RegisterRequest;
import com.openqualityhub.dto.response.AuthResponse;
import com.openqualityhub.entity.Organization;
import com.openqualityhub.entity.Permission;
import com.openqualityhub.entity.Role;
import com.openqualityhub.entity.User;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.OrganizationRepository;
import com.openqualityhub.repository.RoleRepository;
import com.openqualityhub.repository.UserRepository;
import com.openqualityhub.security.AuthResponseBuilder;
import com.openqualityhub.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock private UserRepository userRepository;
    @Mock private OrganizationRepository organizationRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtService jwtService;
    @Mock private AuthResponseBuilder authResponseBuilder;
    @Mock private AuthenticationManager authenticationManager;

    @InjectMocks
    private AuthServiceImpl authService;

    private static final UUID DEFAULT_ORG_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");
    private Organization org;
    private Role role;
    private User user;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(authService, "registrationEnabled", true);

        org = Organization.builder().name("Demo Org").build();
        org.setId(DEFAULT_ORG_ID);

        Permission perm = Permission.builder().name("TEST_READ").build();
        role = Role.builder().name("QA_ENGINEER").organization(org).permissions(Set.of(perm)).build();

        UUID userId = UUID.randomUUID();
        user = User.builder()
            .organization(org)
            .email("test@example.com")
            .passwordHash("encoded")
            .firstName("Test")
            .lastName("User")
            .displayName("Test User")
            .roles(Set.of(role))
            .build();
        user.setId(userId);
    }

    // ---- Register ----

    @Test
    void register_shouldCreateUserAndReturnTokens() {
        RegisterRequest req = new RegisterRequest();
        req.setEmail("new@example.com");
        req.setPassword("Pass123!");
        req.setFirstName("New");
        req.setLastName("User");

        when(userRepository.existsByEmail("new@example.com")).thenReturn(false);
        when(organizationRepository.findById(DEFAULT_ORG_ID)).thenReturn(Optional.of(org));
        when(roleRepository.findByNameAndOrganizationId("QA_ENGINEER", DEFAULT_ORG_ID)).thenReturn(Optional.of(role));
        when(passwordEncoder.encode("Pass123!")).thenReturn("encoded");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });
        AuthResponse mockResponse = AuthResponse.builder()
            .accessToken("access-token").refreshToken("refresh-token").tokenType("Bearer")
            .userId(UUID.randomUUID()).email("new@example.com").displayName("New User")
            .organizationId(DEFAULT_ORG_ID).permissions(Set.of("TEST_READ")).build();
        when(authResponseBuilder.buildAuthResponse(any(User.class))).thenReturn(mockResponse);

        AuthResponse response = authService.register(req);

        assertEquals("access-token", response.getAccessToken());
        assertEquals("refresh-token", response.getRefreshToken());
        assertEquals("Bearer", response.getTokenType());
        verify(userRepository).save(any(User.class));
    }

    @Test
    void register_shouldThrowOnDuplicateEmail() {
        RegisterRequest req = new RegisterRequest();
        req.setEmail("existing@example.com");
        req.setPassword("Pass123!");
        req.setFirstName("Dup");
        req.setLastName("User");

        when(userRepository.existsByEmail("existing@example.com")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> authService.register(req));
        assertFalse(ex.getMessage().contains("existing@example.com"), "Error message should not leak the email");
        verify(userRepository, never()).save(any());
    }

    @Test
    void register_shouldThrowWhenRegistrationDisabled() {
        ReflectionTestUtils.setField(authService, "registrationEnabled", false);

        RegisterRequest req = new RegisterRequest();
        req.setEmail("new@example.com");
        req.setPassword("Pass123!");
        req.setFirstName("New");
        req.setLastName("User");

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> authService.register(req));
        assertTrue(ex.getMessage().contains("disabled"));
    }

    // ---- Login ----

    @Test
    void login_shouldAuthenticateAndReturnTokens() {
        LoginRequest req = new LoginRequest();
        req.setEmail("test@example.com");
        req.setPassword("Pass123!");

        when(userRepository.findByEmail("test@example.com")).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenReturn(user);
        AuthResponse mockResponse = AuthResponse.builder()
            .accessToken("access-token").refreshToken("refresh-token").tokenType("Bearer")
            .userId(user.getId()).email("test@example.com").displayName("Test User")
            .organizationId(DEFAULT_ORG_ID).permissions(Set.of("TEST_READ")).build();
        when(authResponseBuilder.buildAuthResponse(any(User.class))).thenReturn(mockResponse);

        AuthResponse response = authService.login(req);

        assertEquals("access-token", response.getAccessToken());
        assertNotNull(response.getUserId());
        verify(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));
    }

    @Test
    void login_shouldThrowOnBadCredentials() {
        LoginRequest req = new LoginRequest();
        req.setEmail("test@example.com");
        req.setPassword("wrong");

        when(authenticationManager.authenticate(any()))
            .thenThrow(new BadCredentialsException("Bad credentials"));

        assertThrows(BadCredentialsException.class, () -> authService.login(req));
    }

    // ---- Refresh ----

    @Test
    void refreshToken_shouldReturnNewTokensForValidRefreshToken() {
        when(jwtService.isTokenValid("valid-refresh")).thenReturn(true);
        when(jwtService.extractUserId("valid-refresh")).thenReturn(user.getId());
        when(userRepository.findByIdAndDeletedFalse(user.getId())).thenReturn(Optional.of(user));
        AuthResponse mockResponse = AuthResponse.builder()
            .accessToken("new-access").refreshToken("new-refresh").tokenType("Bearer")
            .userId(user.getId()).email("test@example.com").displayName("Test User")
            .organizationId(DEFAULT_ORG_ID).permissions(Set.of("TEST_READ")).build();
        when(authResponseBuilder.buildAuthResponse(any(User.class))).thenReturn(mockResponse);

        AuthResponse response = authService.refreshToken("valid-refresh");

        assertEquals("new-access", response.getAccessToken());
        assertEquals("new-refresh", response.getRefreshToken());
    }

    @Test
    void refreshToken_shouldThrowOnInvalidToken() {
        when(jwtService.isTokenValid("expired-token")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> authService.refreshToken("expired-token"));
    }

    @Test
    void refreshToken_shouldThrowForDeletedUser() {
        when(jwtService.isTokenValid("valid-refresh")).thenReturn(true);
        when(jwtService.extractUserId("valid-refresh")).thenReturn(user.getId());
        when(userRepository.findByIdAndDeletedFalse(user.getId())).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> authService.refreshToken("valid-refresh"));
    }
}
