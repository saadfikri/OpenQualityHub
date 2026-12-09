package com.openqualityhub.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "scheduled_reports")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ScheduledReport extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;

    @Column(name = "report_name", nullable = false, length = 255)
    private String reportName;

    @Column(name = "frequency", nullable = false, length = 20)
    private String frequency;

    @Column(name = "cron_expression", nullable = false, length = 100)
    private String cronExpression;

    @Column(name = "report_type", nullable = false, length = 50)
    private String reportType;

    @Column(name = "format", nullable = false, length = 10)
    @Builder.Default
    private String format = "PDF";

    @Column(name = "send_email", nullable = false)
    @Builder.Default
    private boolean sendEmail = true;

    @Column(name = "send_slack", nullable = false)
    @Builder.Default
    private boolean sendSlack = false;

    @Column(name = "next_run_at")
    private Instant nextRunAt;

    @Column(name = "last_run_at")
    private Instant lastRunAt;

    @Column(name = "enabled", nullable = false)
    @Builder.Default
    private boolean enabled = true;
}
