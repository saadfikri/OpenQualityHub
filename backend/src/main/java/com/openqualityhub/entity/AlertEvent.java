package com.openqualityhub.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "alert_events")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AlertEvent extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rule_id", nullable = false)
    private AlertRule rule;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @Column(name = "metric_type", nullable = false, length = 50)
    private String metricType;

    @Column(name = "actual_value", nullable = false, precision = 8, scale = 2)
    private BigDecimal actualValue;

    @Column(name = "threshold", nullable = false, precision = 8, scale = 2)
    private BigDecimal threshold;

    @Column(columnDefinition = "TEXT")
    private String message;

    @Column(name = "channels_notified", columnDefinition = "jsonb")
    @JdbcTypeCode(SqlTypes.JSON)
    @Builder.Default
    private List<Map<String, String>> channelsNotified = new ArrayList<>();

    @Column(name = "triggered_at", nullable = false)
    @Builder.Default
    private Instant triggeredAt = Instant.now();
}
