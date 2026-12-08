package com.openqualityhub.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "test_duration_regressions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TestDurationRegression extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_identity_id", nullable = false)
    private TestIdentity testIdentity;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @Column(name = "regression_type", nullable = false, length = 50)
    private String regressionType; // P50_REGRESSION, P95_REGRESSION, OUTLIER

    @Column(name = "baseline_ms", nullable = false)
    private Long baselineMs;

    @Column(name = "current_ms", nullable = false)
    private Long currentMs;

    @Column(name = "deviation_percent", nullable = false, precision = 6, scale = 2)
    private BigDecimal deviationPercent;

    @Column(name = "threshold_percent", nullable = false, precision = 6, scale = 2)
    private BigDecimal thresholdPercent;

    @Column(name = "consecutive_slow_runs", nullable = false)
    @Builder.Default
    private int consecutiveSlowRuns = 1;

    @Column(name = "status", nullable = false, length = 50)
    @Builder.Default
    private String status = "OPEN";

    @Column(name = "detected_at", nullable = false)
    @Builder.Default
    private Instant detectedAt = Instant.now();

    @Column(name = "resolved_at")
    private Instant resolvedAt;
}
