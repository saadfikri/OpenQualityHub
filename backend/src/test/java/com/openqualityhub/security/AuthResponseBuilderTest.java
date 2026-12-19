package com.openqualityhub.security;

import com.openqualityhub.dto.response.AuthResponse;
import com.openqualityhub.entity.Organization;
import com.openqualityhub.entity.Permission;
import com.openqualityhub.entity.Role;
import com.openqualityhub.entity.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthResponseBuilderTest {

    @Mock private JwtService jwtService;
    @InjectMocks private AuthResponseBuilder authResponseBuilder;

    @Test
    void buildAuthResponse_shouldReturnCompleteResponse() {
        User user = buildTestUser();

        when(jwtService.generateAccessToken(any(), any(), any(), any())).thenReturn("access-token");
        when(jwtService.generateRefreshToken(any())).thenReturn("refresh-token");

        AuthResponse response = authResponseBuilder.buildAuthResponse(user);

        assertNotNull(response);
        assertEquals("access-token", response.getAccessToken());
        assertEquals("refresh-token", response.getRefreshToken());
        assertEquals("Bearer", response.getTokenType());
        assertEquals(user.getId(), response.getUserId());
        assertEquals("test@example.com", response.getEmail());
        assertEquals("Test User", response.getDisplayName());
        assertEquals(user.getOrganization().getId(), response.getOrganizationId());
        assertTrue(response.getPermissions().contains("TEST_READ"));
    }

    @Test
    void buildAuthResponse_shouldCollectPermissionsFromMultipleRoles() {
        Organization org = Organization.builder().name("Org").build();
        org.setId(UUID.randomUUID());

        Permission p1 = Permission.builder().name("TEST_READ").build();
        Permission p2 = Permission.builder().name("TEST_WRITE").build();
        Permission p3 = Permission.builder().name("ADMIN_READ").build();

        Role role1 = Role.builder().name("QA").organization(org).permissions(Set.of(p1, p2)).build();
        Role role2 = Role.builder().name("ADMIN").organization(org).permissions(Set.of(p3)).build();

        User user = User.builder()
            .organization(org).email("multi@test.com").firstName("Multi").lastName("Role")
            .displayName("Multi Role").roles(Set.of(role1, role2)).build();
        user.setId(UUID.randomUUID());

        when(jwtService.generateAccessToken(any(), any(), any(), any())).thenReturn("at");
        when(jwtService.generateRefreshToken(any())).thenReturn("rt");

        AuthResponse response = authResponseBuilder.buildAuthResponse(user);

        assertEquals(3, response.getPermissions().size());
        assertTrue(response.getPermissions().containsAll(Set.of("TEST_READ", "TEST_WRITE", "ADMIN_READ")));
    }

    @Test
    void buildAuthResponse_shouldHandleUserWithNoRoles() {
        Organization org = Organization.builder().name("Org").build();
        org.setId(UUID.randomUUID());

        User user = User.builder()
            .organization(org).email("norole@test.com").firstName("No").lastName("Role")
            .displayName("No Role").roles(new HashSet<>()).build();
        user.setId(UUID.randomUUID());

        when(jwtService.generateAccessToken(any(), any(), any(), any())).thenReturn("at");
        when(jwtService.generateRefreshToken(any())).thenReturn("rt");

        AuthResponse response = authResponseBuilder.buildAuthResponse(user);

        assertTrue(response.getPermissions().isEmpty());
    }

    @Test
    void buildAuthResponse_shouldPassCorrectArgsToJwtService() {
        User user = buildTestUser();

        when(jwtService.generateAccessToken(any(), any(), any(), any())).thenReturn("at");
        when(jwtService.generateRefreshToken(any())).thenReturn("rt");

        authResponseBuilder.buildAuthResponse(user);

        verify(jwtService).generateAccessToken(
            eq(user.getId()), eq("test@example.com"),
            eq(user.getOrganization().getId().toString()), anySet()
        );
        verify(jwtService).generateRefreshToken(user.getId());
    }

    private User buildTestUser() {
        Organization org = Organization.builder().name("Test Org").build();
        org.setId(UUID.randomUUID());

        Permission perm = Permission.builder().name("TEST_READ").build();
        Role role = Role.builder().name("QA_ENGINEER").organization(org).permissions(Set.of(perm)).build();

        User user = User.builder()
            .organization(org).email("test@example.com").firstName("Test").lastName("User")
            .displayName("Test User").roles(Set.of(role)).build();
        user.setId(UUID.randomUUID());
        return user;
    }
}
