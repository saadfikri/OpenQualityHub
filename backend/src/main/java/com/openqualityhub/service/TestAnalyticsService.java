package com.openqualityhub.service;

import com.openqualityhub.dto.response.EnvironmentComparisonResponse;
import com.openqualityhub.dto.response.FlakyTrendResponse;
import com.openqualityhub.dto.response.PassRateTrendPoint;
import com.openqualityhub.dto.response.RegressionResponse;
import com.openqualityhub.dto.response.TestExecutionTimelineItem;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface TestAnalyticsService {

    Page<TestExecutionTimelineItem> getTimeline(UUID testIdentityId, int days, Pageable pageable);

    FlakyTrendResponse getFlakyTrend(UUID projectId, int days, String granularity);

    List<PassRateTrendPoint> getPassRateTrend(UUID projectId, int days);

    EnvironmentComparisonResponse getEnvComparison(UUID projectId, int days);

    Page<RegressionResponse> getRegressions(UUID projectId, int days, String status, Pageable pageable);

    RegressionResponse updateRegressionStatus(UUID regressionId, String status);
}
