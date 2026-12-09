package com.openqualityhub.service;

import com.openqualityhub.dto.response.ReportExecutionResponse;

import java.util.UUID;

public interface ReportSchedulerService {

    void runScheduledReports();

    ReportExecutionResponse runReportNow(UUID scheduledReportId, UUID userId);
}
