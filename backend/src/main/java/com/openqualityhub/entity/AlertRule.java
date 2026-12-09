package com.openqualityhub.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "alert_rules")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AlertRule extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @Column(name = "rule_name", nullable = false, length = 255)
    private String ruleName;

    @Column(name = "metric_type", nullable = false, length = 50)
    private String metricType;

    @Column(name = "operator", nullable = false, length = 10)
    private String operator;

    @Column(name = "threshold", nullable = false, precision = 8, scale = 2)
    private BigDecimal threshold;

    @Column(columnDefinition = "jsonb")
    @JdbcTypeCode(SqlTypes.JSON)
    @Builder.Default
    private List<String> notifyChannels = new ArrayList<>();

    @Column(name = "cooldown_minutes", nullable = false)
    @Builder.Default
    private int cooldownMinutes = 60;

    @Column(name = "last_triggered_at")
    private Instant lastTriggeredAt;

    @Column(name = "enabled", nullable = false)
    @Builder.Default
    private boolean enabled = true;
}
