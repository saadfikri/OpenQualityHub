package com.openqualityhub.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "report_executions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ReportExecution extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "scheduled_report_id")
    private ScheduledReport scheduledReport;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;

    @Column(name = "report_type", nullable = false, length = 50)
    private String reportType;

    @Column(name = "format", nullable = false, length = 10)
    @Builder.Default
    private String format = "PDF";

    @Column(name = "file_name", length = 255)
    private String fileName;

    @Column(name = "file_size")
    private Long fileSize;

    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private String status = "PENDING";

    @Column(name = "error_message", columnDefinition = "TEXT")
    private String errorMessage;

    @Column(name = "report_data", columnDefinition = "bytea")
    private byte[] reportData;

    @Column(name = "generated_at")
    private Instant generatedAt;
}
