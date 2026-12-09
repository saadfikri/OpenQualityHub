package com.openqualityhub.controller;

import com.openqualityhub.dto.request.CreateNotificationChannelRequest;
import com.openqualityhub.dto.request.UpdateNotificationChannelRequest;
import com.openqualityhub.dto.response.NotificationChannelResponse;
import com.openqualityhub.security.UserPrincipal;
import com.openqualityhub.service.NotificationChannelService;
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
@RequestMapping("/api/v1/notification-channels")
@RequiredArgsConstructor
@Tag(name = "Notification Channels", description = "Manage email, Slack, and Teams notification channels")
public class NotificationChannelController {

    private final NotificationChannelService channelService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List notification channels for the current user")
    public ResponseEntity<List<NotificationChannelResponse>> getChannels(Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.ok(channelService.getChannels(userId));
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Create a new notification channel")
    public ResponseEntity<NotificationChannelResponse> createChannel(
            @Valid @RequestBody CreateNotificationChannelRequest request,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(channelService.createChannel(userId, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Update a notification channel")
    public ResponseEntity<NotificationChannelResponse> updateChannel(
            @PathVariable UUID id,
            @RequestBody UpdateNotificationChannelRequest request,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.ok(channelService.updateChannel(id, userId, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Delete a notification channel")
    public ResponseEntity<Void> deleteChannel(
            @PathVariable UUID id,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        channelService.deleteChannel(id, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/test")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Send a test message to verify channel connectivity")
    public ResponseEntity<Void> testChannel(
            @PathVariable UUID id,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        channelService.testChannel(id, userId);
        return ResponseEntity.ok().build();
    }
}
