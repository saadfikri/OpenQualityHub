package com.openqualityhub.controller;

import com.openqualityhub.dto.request.CreateScheduledReportRequest;
import com.openqualityhub.dto.request.UpdateScheduledReportRequest;
import com.openqualityhub.dto.response.ReportExecutionResponse;
import com.openqualityhub.dto.response.ScheduledReportResponse;
import com.openqualityhub.security.UserPrincipal;
import com.openqualityhub.service.ScheduledReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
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
@RequestMapping("/api/v1/scheduled-reports")
@RequiredArgsConstructor
@Tag(name = "Scheduled Reports", description = "Schedule, manage and download quality reports")
public class ScheduledReportController {

    private final ScheduledReportService scheduledReportService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List scheduled reports for the current user")
    public ResponseEntity<Page<ScheduledReportResponse>> getReports(
            @PageableDefault(size = 20) Pageable pageable,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.ok(scheduledReportService.getReports(userId, pageable));
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Create a new scheduled report")
    public ResponseEntity<ScheduledReportResponse> createReport(
            @Valid @RequestBody CreateScheduledReportRequest request,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(scheduledReportService.createReport(userId, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Update a scheduled report")
    public ResponseEntity<ScheduledReportResponse> updateReport(
            @PathVariable UUID id,
            @RequestBody UpdateScheduledReportRequest request,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.ok(scheduledReportService.updateReport(id, userId, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Delete a scheduled report")
    public ResponseEntity<Void> deleteReport(
            @PathVariable UUID id,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        scheduledReportService.deleteReport(id, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/run-now")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Trigger an immediate report execution")
    public ResponseEntity<ReportExecutionResponse> runNow(
            @PathVariable UUID id,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(scheduledReportService.runNow(id, userId));
    }

    @GetMapping("/executions")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List past report executions for the current user")
    public ResponseEntity<Page<ReportExecutionResponse>> getExecutions(
            @PageableDefault(size = 20) Pageable pageable,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return ResponseEntity.ok(scheduledReportService.getExecutions(userId, pageable));
    }

    @GetMapping("/executions/{id}/download")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Download a generated report as PDF or CSV")
    public ResponseEntity<Resource> downloadReport(
            @PathVariable UUID id,
            Authentication authentication) {
        UUID userId = ((UserPrincipal) authentication.getPrincipal()).getId();
        return scheduledReportService.downloadReport(id, userId);
    }
}
