package com.openqualityhub.controller;

import com.openqualityhub.dto.request.CreateAlertRuleRequest;
import com.openqualityhub.dto.request.UpdateAlertRuleRequest;
import com.openqualityhub.dto.response.AlertEventResponse;
import com.openqualityhub.dto.response.AlertRuleResponse;
import com.openqualityhub.security.UserPrincipal;
import com.openqualityhub.service.AlertRuleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/alert-rules")
@RequiredArgsConstructor
@Tag(name = "Alert Rules", description = "Metric-based alert rules with multi-channel notification dispatch")
public class AlertRuleController {

    private final AlertRuleService alertRuleService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List alert rules for the current user")
    public ResponseEntity<Page<AlertRuleResponse>> getRules(
            @PageableDefault(size = 20) Pageable pageable,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.ok(alertRuleService.getRules(userId, pageable));
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Create a new alert rule")
    public ResponseEntity<AlertRuleResponse> createRule(
            @Valid @RequestBody CreateAlertRuleRequest request,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(alertRuleService.createRule(userId, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Update an alert rule")
    public ResponseEntity<AlertRuleResponse> updateRule(
            @PathVariable UUID id,
            @RequestBody UpdateAlertRuleRequest request,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.ok(alertRuleService.updateRule(id, userId, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Delete an alert rule")
    public ResponseEntity<Void> deleteRule(
            @PathVariable UUID id,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        alertRuleService.deleteRule(id, userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/events")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List alert events fired by a rule")
    public ResponseEntity<Page<AlertEventResponse>> getRuleEvents(
            @PathVariable UUID id,
            @PageableDefault(size = 20) Pageable pageable,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.ok(alertRuleService.getRuleEvents(id, userId, pageable));
    }
}
