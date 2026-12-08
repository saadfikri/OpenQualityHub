package com.openqualityhub.service.impl;

import com.openqualityhub.dto.response.EnvironmentComparisonResponse;
import com.openqualityhub.dto.response.FlakyTrendResponse;
import com.openqualityhub.dto.response.PassRateTrendPoint;
import com.openqualityhub.dto.response.RegressionResponse;
import com.openqualityhub.dto.response.TestExecutionTimelineItem;
import com.openqualityhub.entity.TestDurationRegression;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.TestDurationRegressionRepository;
import com.openqualityhub.repository.TestExecutionRepository;
import com.openqualityhub.repository.TestIdentityRepository;
import com.openqualityhub.repository.TestRunRepository;
import com.openqualityhub.service.TestAnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TestAnalyticsServiceImpl implements TestAnalyticsService {

    private final TestExecutionRepository testExecutionRepository;
    private final TestIdentityRepository testIdentityRepository;
    private final TestRunRepository testRunRepository;
    private final TestDurationRegressionRepository regressionRepository;

    @Override
    @Cacheable(value = "analytics-timeline", key = "#testIdentityId + '-' + #days + '-' + #pageable.pageNumber")
    public Page<TestExecutionTimelineItem> getTimeline(UUID testIdentityId, int days, Pageable pageable) {
        if (!testIdentityRepository.existsById(testIdentityId)) {
            throw new ResourceNotFoundException("TestIdentity", testIdentityId);
        }
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
        return testExecutionRepository
                .findByTestIdentityIdAndExecutedAtAfterOrderByExecutedAtDesc(testIdentityId, since, pageable)
                .map(te -> TestExecutionTimelineItem.builder()
                        .id(te.getId())
                        .status(te.getStatus())
                        .durationMs(te.getDurationMs())
                        .environment(te.getEnvironment())
                        .branch(te.getBranch())
                        .commitSha(te.getCommitSha())
                        .errorMessage(te.getErrorMessage())
                        .retryCount(te.getRetryCount())
                        .executedAt(te.getExecutedAt())
                        .testRunId(te.getTestRun() != null ? te.getTestRun().getId() : null)
                        .testRunName(te.getTestRun() != null ? te.getTestRun().getName() : null)
                        .build());
    }

    @Override
    @Cacheable(value = "analytics-flaky-trends", key = "#projectId + '-' + #days + '-' + #granularity")
    public FlakyTrendResponse getFlakyTrend(UUID projectId, int days, String granularity) {
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);

        List<Object[]> rows = testIdentityRepository.findDailyFlakyCountByProject(since, projectId);
        long totalFlakyTests = testIdentityRepository.countByProjectIdAndFlakyTrue(projectId);

        List<FlakyTrendResponse.FlakyTrendDataPoint> dataPoints = rows.stream()
                .map(row -> FlakyTrendResponse.FlakyTrendDataPoint.builder()
                        .date(row[0].toString())
                        .flakyCount(((Number) row[1]).longValue())
                        .build())
                .collect(Collectors.toList());

        return FlakyTrendResponse.builder()
                .projectId(projectId)
                .granularity(granularity != null ? granularity : "DAILY")
                .days(days)
                .totalFlakyTests(totalFlakyTests)
                .dataPoints(dataPoints)
                .build();
    }

    @Override
    public List<PassRateTrendPoint> getPassRateTrend(UUID projectId, int days) {
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
        List<Object[]> rows = testRunRepository.findDailyPassRateTrendByProject(since, projectId);

        return rows.stream()
                .map(row -> PassRateTrendPoint.builder()
                        .date(row[0].toString())
                        .avgPassRate(toBigDecimal(row[1]))
                        .totalTests(toLong(row[2]))
                        .passed(0L)
                        .failed(0L)
                        .build())
                .collect(Collectors.toList());
    }

    @Override
    @Cacheable(value = "analytics-env-comparison", key = "#projectId + '-' + #days")
    public EnvironmentComparisonResponse getEnvComparison(UUID projectId, int days) {
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
        List<Object[]> rows = testExecutionRepository.findPassRateByEnvironment(projectId, since);

        List<EnvironmentComparisonResponse.EnvironmentMetrics> environments = rows.stream()
                .map(row -> EnvironmentComparisonResponse.EnvironmentMetrics.builder()
                        .environment(row[0] != null ? row[0].toString() : "unknown")
                        .totalRuns(toLong(row[1]))
                        .passedRuns(toLong(row[2]))
                        .passRate(toBigDecimal(row[3]))
                        .build())
                .collect(Collectors.toList());

        return EnvironmentComparisonResponse.builder()
                .projectId(projectId)
                .days(days)
                .environments(environments)
                .build();
    }

    @Override
    public Page<RegressionResponse> getRegressions(UUID projectId, int days, String status, Pageable pageable) {
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);

        if (status != null && !status.isBlank()) {
            return regressionRepository
                    .findByProjectIdAndStatusAndPeriod(projectId, status.toUpperCase(), since, pageable)
                    .map(this::toRegressionResponse);
        }
        return regressionRepository
                .findByProjectIdAndPeriod(projectId, since, pageable)
                .map(this::toRegressionResponse);
    }

    @Override
    @Transactional
    @CacheEvict(value = "analytics-duration-regressions", allEntries = true)
    public RegressionResponse updateRegressionStatus(UUID regressionId, String status) {
        TestDurationRegression regression = regressionRepository.findById(regressionId)
                .orElseThrow(() -> new ResourceNotFoundException("TestDurationRegression", regressionId));

        String newStatus = status.toUpperCase();
        validateStatusTransition(regression.getStatus(), newStatus);

        regression.setStatus(newStatus);
        if ("RESOLVED".equals(newStatus)) {
            regression.setResolvedAt(Instant.now());
        }

        return toRegressionResponse(regressionRepository.save(regression));
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private void validateStatusTransition(String current, String next) {
        boolean valid = switch (current) {
            case "OPEN" -> "ACKNOWLEDGED".equals(next) || "RESOLVED".equals(next);
            case "ACKNOWLEDGED" -> "RESOLVED".equals(next);
            default -> false;
        };
        if (!valid) {
            throw new IllegalArgumentException(
                    "Invalid status transition from " + current + " to " + next);
        }
    }

    private RegressionResponse toRegressionResponse(TestDurationRegression r) {
        return RegressionResponse.builder()
                .id(r.getId())
                .testIdentityId(r.getTestIdentity() != null ? r.getTestIdentity().getId() : null)
                .testName(r.getTestIdentity() != null ? r.getTestIdentity().getTestName() : null)
                .className(r.getTestIdentity() != null ? r.getTestIdentity().getClassName() : null)
                .projectId(r.getProject() != null ? r.getProject().getId() : null)
                .regressionType(r.getRegressionType())
                .baselineMs(r.getBaselineMs())
                .currentMs(r.getCurrentMs())
                .deviationPercent(r.getDeviationPercent())
                .consecutiveSlowRuns(r.getConsecutiveSlowRuns())
                .status(r.getStatus())
                .detectedAt(r.getDetectedAt())
                .resolvedAt(r.getResolvedAt())
                .build();
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) return BigDecimal.ZERO;
        if (value instanceof BigDecimal bd) return bd.setScale(2, RoundingMode.HALF_UP);
        return BigDecimal.valueOf(((Number) value).doubleValue()).setScale(2, RoundingMode.HALF_UP);
    }

    private long toLong(Object value) {
        if (value == null) return 0L;
        return ((Number) value).longValue();
    }
}
