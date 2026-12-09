package com.openqualityhub.dto.response;

import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ScheduledReportResponse {

    UUID id;
    String reportName;
    UUID projectId;
    String projectName;
    String frequency;
    String cronExpression;
    String reportType;
    String format;
    boolean sendEmail;
    boolean sendSlack;
    boolean enabled;
    Instant nextRunAt;
    Instant lastRunAt;
    Instant createdAt;
}
