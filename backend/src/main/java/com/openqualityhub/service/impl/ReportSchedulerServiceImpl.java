package com.openqualityhub.service.impl;

import com.openqualityhub.dto.response.ReportExecutionResponse;
import com.openqualityhub.entity.ReportExecution;
import com.openqualityhub.entity.ScheduledReport;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.ReportExecutionRepository;
import com.openqualityhub.repository.ScheduledReportRepository;
import com.openqualityhub.repository.UserRepository;
import com.openqualityhub.service.EmailNotificationService;
import com.openqualityhub.service.ReportGenerationService;
import com.openqualityhub.service.ReportSchedulerService;
import com.openqualityhub.service.SlackNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class ReportSchedulerServiceImpl implements ReportSchedulerService {

    private final ScheduledReportRepository scheduledReportRepository;
    private final ReportExecutionRepository executionRepository;
    private final ReportGenerationService reportGenerationService;
    private final EmailNotificationService emailNotificationService;
    private final SlackNotificationService slackNotificationService;
    private final UserRepository userRepository;

    @Override
    @Scheduled(cron = "${app.notifications.report-scheduler-cron:0 0 * * * *}")
    @Transactional
    public void runScheduledReports() {
        List<ScheduledReport> due = scheduledReportRepository
                .findByNextRunAtBeforeAndEnabledTrueAndDeletedFalse(Instant.now());

        log.info("Running {} due scheduled reports", due.size());
        for (ScheduledReport sr : due) {
            runReport(sr);
        }
    }

    @Override
    @Transactional
    public ReportExecutionResponse runReportNow(UUID scheduledReportId, UUID userId) {
        ScheduledReport sr = scheduledReportRepository
                .findByIdAndUserIdAndDeletedFalse(scheduledReportId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("ScheduledReport", scheduledReportId));

        ReportExecution execution = runReport(sr);
        return toResponse(execution);
    }

    // -------------------------------------------------------------------------
    // Private
    // -------------------------------------------------------------------------

    @Async("reportExecutor")
    @Transactional
    protected ReportExecution runReport(ScheduledReport sr) {
        ReportExecution execution = ReportExecution.builder()
                .scheduledReport(sr)
                .user(sr.getUser())
                .project(sr.getProject())
                .reportType(sr.getReportType())
                .format(sr.getFormat() != null ? sr.getFormat() : "PDF")
                .status("RUNNING")
                .generatedAt(Instant.now())
                .build();
        execution = executionRepository.save(execution);

        try {
            UUID projectId = sr.getProject() != null ? sr.getProject().getId() : null;
            byte[] data = null;

            if (projectId != null) {
                data = switch (sr.getReportType()) {
                    case "QUALITY_SUMMARY" -> reportGenerationService.generateQualitySummaryPdf(projectId, 30);
                    case "TEST_TRENDS"     -> reportGenerationService.generateTestTrendsPdf(projectId, 30);
                    case "FLAKY_REPORT"    -> reportGenerationService.generateFlakyReportPdf(projectId, 30);
                    case "DEFECT_ANALYSIS" -> reportGenerationService.generateDefectAnalysisPdf(projectId, 30);
                    default                -> reportGenerationService.generateQualitySummaryPdf(projectId, 30);
                };
            }

            String format = sr.getFormat() != null ? sr.getFormat().toLowerCase() : "pdf";
            String fileName = sr.getReportType().toLowerCase().replace("_", "-") + "-" +
                    LocalDate.now() + "." + format;

            execution.setStatus("COMPLETED");
            execution.setReportData(data);
            execution.setFileName(fileName);
            execution.setFileSize(data != null ? (long) data.length : 0L);
            execution = executionRepository.save(execution);

            if (sr.isSendEmail()) {
                emailNotificationService.sendReportEmail(sr.getUser(), execution);
            }
            if (sr.isSendSlack()) {
                slackNotificationService.sendReportNotificationToSlack(sr.getUser(), execution);
            }

        } catch (Exception e) {
            log.error("Report execution failed for {}: {}", sr.getId(), e.getMessage(), e);
            execution.setStatus("FAILED");
            execution.setErrorMessage(e.getMessage());
            execution = executionRepository.save(execution);
        }

        sr.setLastRunAt(Instant.now());
        sr.setNextRunAt(computeNextRunAt(sr.getFrequency()));
        scheduledReportRepository.save(sr);

        return execution;
    }

    private Instant computeNextRunAt(String frequency) {
        return switch (frequency) {
            case "DAILY"   -> Instant.now().plus(1, ChronoUnit.DAYS);
            case "WEEKLY"  -> Instant.now().plus(7, ChronoUnit.DAYS);
            case "MONTHLY" -> Instant.now().plus(30, ChronoUnit.DAYS);
            default        -> Instant.now().plus(1, ChronoUnit.DAYS);
        };
    }

    private ReportExecutionResponse toResponse(ReportExecution e) {
        return ReportExecutionResponse.builder()
                .id(e.getId())
                .scheduledReportId(e.getScheduledReport() != null ? e.getScheduledReport().getId() : null)
                .reportType(e.getReportType())
                .format(e.getFormat())
                .fileName(e.getFileName())
                .fileSize(e.getFileSize())
                .status(e.getStatus())
                .errorMessage(e.getErrorMessage())
                .generatedAt(e.getGeneratedAt())
                .createdAt(e.getCreatedAt())
                .build();
    }
}
