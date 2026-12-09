package com.openqualityhub.dto.response;

import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportExecutionResponse {

    UUID id;
    UUID scheduledReportId;
    String reportType;
    String format;
    String fileName;
    Long fileSize;
    String status;
    String errorMessage;
    Instant generatedAt;
    Instant createdAt;
    // NOTE: reportData is excluded — download is a separate streaming endpoint
}
