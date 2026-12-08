package com.openqualityhub.controller;

import com.openqualityhub.dto.request.CreateWidgetRequest;
import com.openqualityhub.dto.request.UpdateWidgetRequest;
import com.openqualityhub.dto.request.WidgetLayoutUpdate;
import com.openqualityhub.dto.response.DashboardWidgetResponse;
import com.openqualityhub.security.UserPrincipal;
import com.openqualityhub.service.DashboardWidgetService;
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
@RequestMapping("/api/v1/dashboard/widgets")
@RequiredArgsConstructor
@Tag(name = "Dashboard Widgets", description = "Personalized dashboard widget management")
public class DashboardWidgetController {

    private final DashboardWidgetService widgetService;

    @GetMapping
    @PreAuthorize("hasAuthority('TEST_RUN_READ')")
    @Operation(summary = "List widgets for the current user")
    public ResponseEntity<List<DashboardWidgetResponse>> getWidgets(
            @RequestParam(required = false) UUID projectId,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.ok(widgetService.getWidgets(userId, projectId));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('TEST_RUN_WRITE')")
    @Operation(summary = "Create a new dashboard widget")
    public ResponseEntity<DashboardWidgetResponse> createWidget(
            @Valid @RequestBody CreateWidgetRequest request,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(widgetService.createWidget(userId, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('TEST_RUN_WRITE')")
    @Operation(summary = "Update widget config or title")
    public ResponseEntity<DashboardWidgetResponse> updateWidget(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateWidgetRequest request,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.ok(widgetService.updateWidget(id, userId, request));
    }

    @PutMapping("/layout")
    @PreAuthorize("hasAuthority('TEST_RUN_WRITE')")
    @Operation(summary = "Batch update widget positions (drag-and-drop layout save)")
    public ResponseEntity<Void> updateLayout(
            @Valid @RequestBody List<WidgetLayoutUpdate> updates,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        widgetService.updateLayout(userId, updates);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('TEST_RUN_WRITE')")
    @Operation(summary = "Soft-delete a dashboard widget")
    public ResponseEntity<Void> deleteWidget(
            @PathVariable UUID id,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        widgetService.deleteWidget(id, userId);
        return ResponseEntity.noContent().build();
    }
}
