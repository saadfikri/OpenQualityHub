package com.openqualityhub.service.impl;

import com.openqualityhub.dto.request.CreateScheduledReportRequest;
import com.openqualityhub.dto.request.UpdateScheduledReportRequest;
import com.openqualityhub.dto.response.ReportExecutionResponse;
import com.openqualityhub.dto.response.ScheduledReportResponse;
import com.openqualityhub.entity.Project;
import com.openqualityhub.entity.ReportExecution;
import com.openqualityhub.entity.ScheduledReport;
import com.openqualityhub.entity.User;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.ProjectRepository;
import com.openqualityhub.repository.ReportExecutionRepository;
import com.openqualityhub.repository.ScheduledReportRepository;
import com.openqualityhub.repository.UserRepository;
import com.openqualityhub.service.ReportSchedulerService;
import com.openqualityhub.service.ScheduledReportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class ScheduledReportServiceImpl implements ScheduledReportService {

    private final ScheduledReportRepository scheduledReportRepository;
    private final ReportExecutionRepository executionRepository;
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final ReportSchedulerService reportSchedulerService;

    @Override
    public Page<ScheduledReportResponse> getReports(UUID userId, Pageable pageable) {
        return scheduledReportRepository.findByUserIdAndDeletedFalseOrderByCreatedAtDesc(userId, pageable)
                .map(this::toResponse);
    }

    @Override
    @Transactional
    public ScheduledReportResponse createReport(UUID userId, CreateScheduledReportRequest request) {
        User user = userRepository.findByIdAndDeletedFalse(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        Project project = null;
        if (request.getProjectId() != null) {
            project = projectRepository.findByIdAndDeletedFalse(request.getProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Project", request.getProjectId()));
        }

        String format = request.getFormat() != null ? request.getFormat().toUpperCase() : "PDF";
        String frequency = request.getFrequency().toUpperCase();
        String cronExpression = computeCronExpression(frequency);
        Instant nextRunAt = computeInitialNextRunAt(frequency);

        ScheduledReport report = ScheduledReport.builder()
                .user(user)
                .project(project)
                .reportName(request.getReportName())
                .frequency(frequency)
                .cronExpression(cronExpression)
                .reportType(request.getReportType().toUpperCase())
                .format(format)
                .sendEmail(Boolean.TRUE.equals(request.getSendEmail()))
                .sendSlack(Boolean.TRUE.equals(request.getSendSlack()))
                .nextRunAt(nextRunAt)
                .enabled(true)
                .build();

        return toResponse(scheduledReportRepository.save(report));
    }

    @Override
    @Transactional
    public ScheduledReportResponse updateReport(UUID reportId, UUID userId, UpdateScheduledReportRequest request) {
        ScheduledReport report = scheduledReportRepository.findByIdAndUserIdAndDeletedFalse(reportId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("ScheduledReport", reportId));

        if (request.getReportName() != null) {
            report.setReportName(request.getReportName());
        }
        if (request.getFrequency() != null) {
            String frequency = request.getFrequency().toUpperCase();
            report.setFrequency(frequency);
            report.setCronExpression(computeCronExpression(frequency));
            report.setNextRunAt(computeInitialNextRunAt(frequency));
        }
        if (request.getReportType() != null) {
            report.setReportType(request.getReportType().toUpperCase());
        }
        if (request.getFormat() != null) {
            report.setFormat(request.getFormat().toUpperCase());
        }
        if (request.getSendEmail() != null) {
            report.setSendEmail(request.getSendEmail());
        }
        if (request.getSendSlack() != null) {
            report.setSendSlack(request.getSendSlack());
        }
        if (request.getEnabled() != null) {
            report.setEnabled(request.getEnabled());
        }

        return toResponse(scheduledReportRepository.save(report));
    }

    @Override
    @Transactional
    public void deleteReport(UUID reportId, UUID userId) {
        ScheduledReport report = scheduledReportRepository.findByIdAndUserIdAndDeletedFalse(reportId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("ScheduledReport", reportId));
        report.setDeleted(true);
        scheduledReportRepository.save(report);
    }

    @Override
    @Transactional
    public ReportExecutionResponse runNow(UUID reportId, UUID userId) {
        return reportSchedulerService.runReportNow(reportId, userId);
    }

    @Override
    public Page<ReportExecutionResponse> getExecutions(UUID userId, Pageable pageable) {
        return executionRepository.findByUserIdAndDeletedFalseOrderByCreatedAtDesc(userId, pageable)
                .map(this::toExecutionResponse);
    }

    @Override
    public ResponseEntity<Resource> downloadReport(UUID executionId, UUID userId) {
        ReportExecution execution = executionRepository.findByIdAndUserIdAndDeletedFalse(executionId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("ReportExecution", executionId));

        if (execution.getReportData() == null) {
            return ResponseEntity.noContent().build();
        }

        String fileName = execution.getFileName() != null ? execution.getFileName() : "report.pdf";
        String contentType = "PDF".equalsIgnoreCase(execution.getFormat())
                ? "application/pdf" : "text/csv";

        ByteArrayResource resource = new ByteArrayResource(execution.getReportData());

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .contentType(MediaType.parseMediaType(contentType))
                .contentLength(execution.getReportData().length)
                .body(resource);
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private String computeCronExpression(String frequency) {
        return switch (frequency) {
            case "DAILY"   -> "0 0 6 * * *";
            case "WEEKLY"  -> "0 0 6 * * MON";
            case "MONTHLY" -> "0 0 6 1 * *";
            default        -> "0 0 6 * * *";
        };
    }

    /**
     * Compute the next UTC run time:
     * - DAILY  → next 06:00 UTC
     * - WEEKLY → next Monday 06:00 UTC
     * - MONTHLY → 1st of next month 06:00 UTC
     */
    private Instant computeInitialNextRunAt(String frequency) {
        ZonedDateTime now = ZonedDateTime.now(ZoneOffset.UTC);
        return switch (frequency) {
            case "DAILY" -> {
                ZonedDateTime next = now.withHour(6).withMinute(0).withSecond(0).withNano(0);
                if (!next.isAfter(now)) next = next.plusDays(1);
                yield next.toInstant();
            }
            case "WEEKLY" -> {
                ZonedDateTime next = now.with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY))
                        .withHour(6).withMinute(0).withSecond(0).withNano(0);
                if (!next.isAfter(now)) next = next.plusWeeks(1);
                yield next.toInstant();
            }
            case "MONTHLY" -> {
                ZonedDateTime next = now.with(TemporalAdjusters.firstDayOfNextMonth())
                        .withHour(6).withMinute(0).withSecond(0).withNano(0);
                yield next.toInstant();
            }
            default -> Instant.now().plus(1, ChronoUnit.DAYS);
        };
    }

    private ScheduledReportResponse toResponse(ScheduledReport r) {
        return ScheduledReportResponse.builder()
                .id(r.getId())
                .reportName(r.getReportName())
                .projectId(r.getProject() != null ? r.getProject().getId() : null)
                .projectName(r.getProject() != null ? r.getProject().getName() : null)
                .frequency(r.getFrequency())
                .cronExpression(r.getCronExpression())
                .reportType(r.getReportType())
                .format(r.getFormat())
                .sendEmail(r.isSendEmail())
                .sendSlack(r.isSendSlack())
                .enabled(r.isEnabled())
                .nextRunAt(r.getNextRunAt())
                .lastRunAt(r.getLastRunAt())
                .createdAt(r.getCreatedAt())
                .build();
    }

    private ReportExecutionResponse toExecutionResponse(ReportExecution e) {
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
