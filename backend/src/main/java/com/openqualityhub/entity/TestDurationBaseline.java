package com.openqualityhub.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity
@Table(name = "test_duration_baselines")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TestDurationBaseline extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_identity_id", nullable = false)
    private TestIdentity testIdentity;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @Column(name = "baseline_p50_ms", nullable = false)
    private Long baselineP50Ms;

    @Column(name = "baseline_p95_ms", nullable = false)
    private Long baselineP95Ms;

    @Column(name = "baseline_p99_ms")
    private Long baselineP99Ms;

    @Column(name = "baseline_stddev_ms")
    private Long baselineStddevMs;

    @Column(name = "calculated_from_executions")
    @Builder.Default
    private int calculatedFromExecutions = 0;

    @Column(name = "calculated_at", nullable = false)
    @Builder.Default
    private Instant calculatedAt = Instant.now();
}
