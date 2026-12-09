package com.openqualityhub.dto.request;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateScheduledReportRequest {

    String reportName;
    String frequency;
    String reportType;
    String format;
    Boolean sendEmail;
    Boolean sendSlack;
    Boolean enabled;
}
