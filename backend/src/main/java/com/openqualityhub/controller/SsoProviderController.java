package com.openqualityhub.controller;

import com.openqualityhub.dto.request.CreateSsoProviderRequest;
import com.openqualityhub.dto.request.UpdateSsoProviderRequest;
import com.openqualityhub.dto.response.SsoProviderResponse;
import com.openqualityhub.security.UserPrincipal;
import com.openqualityhub.service.SsoConfigurationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/sso/providers")
@RequiredArgsConstructor
@Tag(name = "SSO Providers", description = "Manage OIDC and SAML SSO provider configurations")
public class SsoProviderController {

    private final SsoConfigurationService ssoConfigurationService;

    @GetMapping
    @PreAuthorize("hasAuthority('SSO_READ')")
    @Operation(summary = "List SSO providers for the organization")
    public ResponseEntity<List<SsoProviderResponse>> getProviders(Authentication authentication) {
        UUID orgId = ((UserPrincipal) authentication.getPrincipal()).getOrganizationId();
        return ResponseEntity.ok(ssoConfigurationService.getByOrganization(orgId));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('SSO_READ')")
    @Operation(summary = "Get SSO provider details")
    public ResponseEntity<SsoProviderResponse> getProvider(@PathVariable UUID id, Authentication authentication) {
        UUID orgId = ((UserPrincipal) authentication.getPrincipal()).getOrganizationId();
        return ResponseEntity.ok(ssoConfigurationService.getById(orgId, id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('SSO_WRITE')")
    @Operation(summary = "Create a new SSO provider")
    public ResponseEntity<SsoProviderResponse> createProvider(
            @Valid @RequestBody CreateSsoProviderRequest request,
            Authentication authentication) {
        UUID orgId = ((UserPrincipal) authentication.getPrincipal()).getOrganizationId();
        return ResponseEntity.status(HttpStatus.CREATED).body(ssoConfigurationService.create(orgId, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('SSO_WRITE')")
    @Operation(summary = "Update an SSO provider")
    public ResponseEntity<SsoProviderResponse> updateProvider(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateSsoProviderRequest request,
            Authentication authentication) {
        UUID orgId = ((UserPrincipal) authentication.getPrincipal()).getOrganizationId();
        return ResponseEntity.ok(ssoConfigurationService.update(orgId, id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('SSO_WRITE')")
    @Operation(summary = "Delete an SSO provider")
    public ResponseEntity<Void> deleteProvider(@PathVariable UUID id, Authentication authentication) {
        UUID orgId = ((UserPrincipal) authentication.getPrincipal()).getOrganizationId();
        ssoConfigurationService.delete(orgId, id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/toggle")
    @PreAuthorize("hasAuthority('SSO_WRITE')")
    @Operation(summary = "Enable or disable an SSO provider")
    public ResponseEntity<SsoProviderResponse> toggleProvider(
            @PathVariable UUID id,
            @RequestParam boolean enabled,
            Authentication authentication) {
        UUID orgId = ((UserPrincipal) authentication.getPrincipal()).getOrganizationId();
        return ResponseEntity.ok(ssoConfigurationService.toggleEnabled(orgId, id, enabled));
    }
}
