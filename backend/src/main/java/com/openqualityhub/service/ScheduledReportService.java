package com.openqualityhub.service;

import com.openqualityhub.dto.request.CreateScheduledReportRequest;
import com.openqualityhub.dto.request.UpdateScheduledReportRequest;
import com.openqualityhub.dto.response.ReportExecutionResponse;
import com.openqualityhub.dto.response.ScheduledReportResponse;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;

import java.util.UUID;

public interface ScheduledReportService {

    Page<ScheduledReportResponse> getReports(UUID userId, Pageable pageable);

    ScheduledReportResponse createReport(UUID userId, CreateScheduledReportRequest request);

    ScheduledReportResponse updateReport(UUID reportId, UUID userId, UpdateScheduledReportRequest request);

    void deleteReport(UUID reportId, UUID userId);

    ReportExecutionResponse runNow(UUID reportId, UUID userId);

    Page<ReportExecutionResponse> getExecutions(UUID userId, Pageable pageable);

    ResponseEntity<Resource> downloadReport(UUID executionId, UUID userId);
}
