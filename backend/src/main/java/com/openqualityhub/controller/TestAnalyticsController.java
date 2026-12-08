package com.openqualityhub.controller;

import com.openqualityhub.dto.request.UpdateRegressionStatusRequest;
import com.openqualityhub.dto.response.EnvironmentComparisonResponse;
import com.openqualityhub.dto.response.FlakyTrendResponse;
import com.openqualityhub.dto.response.PassRateTrendPoint;
import com.openqualityhub.dto.response.RegressionResponse;
import com.openqualityhub.dto.response.TestExecutionTimelineItem;
import com.openqualityhub.service.TestAnalyticsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/analytics")
@RequiredArgsConstructor
@Tag(name = "Test Analytics", description = "Test execution history, trends, and duration regression tracking")
public class TestAnalyticsController {

    private final TestAnalyticsService analyticsService;

    @GetMapping("/{testIdentityId}/timeline")
    @PreAuthorize("hasAuthority('TEST_RUN_READ')")
    @Operation(summary = "Get execution timeline for a test identity")
    public ResponseEntity<Page<TestExecutionTimelineItem>> getTimeline(
            @PathVariable UUID testIdentityId,
            @RequestParam(defaultValue = "30") int days,
            @PageableDefault(size = 50) Pageable pageable) {
        return ResponseEntity.ok(analyticsService.getTimeline(testIdentityId, days, pageable));
    }

    @GetMapping("/flaky-trends")
    @PreAuthorize("hasAuthority('TEST_RUN_READ')")
    @Operation(summary = "Get flaky test trend data for a project")
    public ResponseEntity<FlakyTrendResponse> getFlakyTrends(
            @RequestParam UUID projectId,
            @RequestParam(defaultValue = "30") int days,
            @RequestParam(defaultValue = "DAILY") String granularity) {
        return ResponseEntity.ok(analyticsService.getFlakyTrend(projectId, days, granularity));
    }

    @GetMapping("/pass-rate-trend")
    @PreAuthorize("hasAuthority('TEST_RUN_READ')")
    @Operation(summary = "Get daily pass rate trend for a project")
    public ResponseEntity<List<PassRateTrendPoint>> getPassRateTrend(
            @RequestParam UUID projectId,
            @RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(analyticsService.getPassRateTrend(projectId, days));
    }

    @GetMapping("/env-comparison")
    @PreAuthorize("hasAuthority('TEST_RUN_READ')")
    @Operation(summary = "Get pass rate comparison across environments for a project")
    public ResponseEntity<EnvironmentComparisonResponse> getEnvComparison(
            @RequestParam UUID projectId,
            @RequestParam(defaultValue = "30") int days) {
        return ResponseEntity.ok(analyticsService.getEnvComparison(projectId, days));
    }

    @GetMapping("/regressions")
    @PreAuthorize("hasAuthority('TEST_RUN_READ')")
    @Operation(summary = "List duration regressions for a project")
    public ResponseEntity<Page<RegressionResponse>> getRegressions(
            @RequestParam UUID projectId,
            @RequestParam(defaultValue = "30") int days,
            @RequestParam(required = false) String status,
            @PageableDefault(size = 20) Pageable pageable) {
        return ResponseEntity.ok(analyticsService.getRegressions(projectId, days, status, pageable));
    }

    @PatchMapping("/regressions/{id}")
    @PreAuthorize("hasAuthority('TEST_RUN_WRITE')")
    @Operation(summary = "Update the status of a duration regression")
    public ResponseEntity<RegressionResponse> updateRegressionStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateRegressionStatusRequest request) {
        return ResponseEntity.ok(analyticsService.updateRegressionStatus(id, request.getStatus()));
    }
}
