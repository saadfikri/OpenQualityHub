package com.openqualityhub.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateScheduledReportRequest {

    @NotBlank
    String reportName;

    UUID projectId; // nullable = all projects

    @NotBlank
    String frequency; // DAILY, WEEKLY, MONTHLY

    @NotBlank
    String reportType; // QUALITY_SUMMARY, TEST_TRENDS, FLAKY_REPORT, DEFECT_ANALYSIS

    String format; // PDF or CSV, default PDF

    Boolean sendEmail;
    Boolean sendSlack;
}
