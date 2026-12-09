package com.openqualityhub.service.impl;

import com.openqualityhub.dto.response.ReportExecutionResponse;
import com.openqualityhub.entity.Project;
import com.openqualityhub.entity.ReportExecution;
import com.openqualityhub.entity.ScheduledReport;
import com.openqualityhub.entity.User;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.ReportExecutionRepository;
import com.openqualityhub.repository.ScheduledReportRepository;
import com.openqualityhub.repository.UserRepository;
import com.openqualityhub.service.EmailNotificationService;
import com.openqualityhub.service.ReportGenerationService;
import com.openqualityhub.service.SlackNotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReportSchedulerServiceImplTest {

    @Mock private ScheduledReportRepository scheduledReportRepository;
    @Mock private ReportExecutionRepository executionRepository;
    @Mock private ReportGenerationService reportGenerationService;
    @Mock private EmailNotificationService emailNotificationService;
    @Mock private SlackNotificationService slackNotificationService;
    @Mock private UserRepository userRepository;

    @InjectMocks
    private ReportSchedulerServiceImpl service;

    private UUID userId;
    private UUID reportId;
    private User user;
    private Project project;
    private ScheduledReport scheduledReport;

    @BeforeEach
    void setUp() {
        userId   = UUID.randomUUID();
        reportId = UUID.randomUUID();

        user = User.builder().email("user@test.com").build();
        user.setId(userId);

        project = Project.builder().name("Demo").build();
        project.setId(UUID.randomUUID());

        scheduledReport = ScheduledReport.builder()
                .user(user)
                .project(project)
                .reportName("Weekly Quality")
                .frequency("WEEKLY")
                .reportType("QUALITY_SUMMARY")
                .format("PDF")
                .sendEmail(false)
                .sendSlack(false)
                .nextRunAt(Instant.now().minusSeconds(60))
                .enabled(true)
                .build();
        scheduledReport.setId(reportId);
    }

    @Test
    void runScheduledReports_noDue_doesNothing() {
        when(scheduledReportRepository.findByNextRunAtBeforeAndEnabledTrueAndDeletedFalse(any()))
                .thenReturn(List.of());

        service.runScheduledReports();

        verifyNoInteractions(executionRepository, reportGenerationService);
    }

    @Test
    void runScheduledReports_withDue_runsReport() throws Exception {
        when(scheduledReportRepository.findByNextRunAtBeforeAndEnabledTrueAndDeletedFalse(any()))
                .thenReturn(List.of(scheduledReport));

        ReportExecution savedExecution = ReportExecution.builder()
                .user(user).project(project)
                .reportType("QUALITY_SUMMARY").format("PDF")
                .status("RUNNING").build();
        savedExecution.setId(UUID.randomUUID());

        when(executionRepository.save(any())).thenAnswer(inv -> {
            ReportExecution e = inv.getArgument(0);
            if (e.getId() == null) e.setId(UUID.randomUUID());
            return e;
        });
        when(reportGenerationService.generateQualitySummaryPdf(any(), anyInt()))
                .thenReturn("PDF".getBytes());
        when(scheduledReportRepository.save(any())).thenReturn(scheduledReport);

        service.runScheduledReports();

        verify(reportGenerationService).generateQualitySummaryPdf(eq(project.getId()), anyInt());
        verify(scheduledReportRepository).save(any(ScheduledReport.class));
    }

    @Test
    void runScheduledReports_sendEmail_callsEmailService() throws Exception {
        scheduledReport.setSendEmail(true);

        when(scheduledReportRepository.findByNextRunAtBeforeAndEnabledTrueAndDeletedFalse(any()))
                .thenReturn(List.of(scheduledReport));
        when(executionRepository.save(any())).thenAnswer(inv -> {
            ReportExecution e = inv.getArgument(0);
            if (e.getId() == null) e.setId(UUID.randomUUID());
            return e;
        });
        when(reportGenerationService.generateQualitySummaryPdf(any(), anyInt()))
                .thenReturn("PDF".getBytes());
        when(scheduledReportRepository.save(any())).thenReturn(scheduledReport);

        service.runScheduledReports();

        verify(emailNotificationService).sendReportEmail(eq(user), any(ReportExecution.class));
    }

    @Test
    void runScheduledReports_sendSlack_callsSlackService() throws Exception {
        scheduledReport.setSendSlack(true);

        when(scheduledReportRepository.findByNextRunAtBeforeAndEnabledTrueAndDeletedFalse(any()))
                .thenReturn(List.of(scheduledReport));
        when(executionRepository.save(any())).thenAnswer(inv -> {
            ReportExecution e = inv.getArgument(0);
            if (e.getId() == null) e.setId(UUID.randomUUID());
            return e;
        });
        when(reportGenerationService.generateQualitySummaryPdf(any(), anyInt()))
                .thenReturn("data".getBytes());
        when(scheduledReportRepository.save(any())).thenReturn(scheduledReport);

        service.runScheduledReports();

        verify(slackNotificationService).sendReportNotificationToSlack(eq(user), any(ReportExecution.class));
    }

    @Test
    void runScheduledReports_reportGenerationFails_setsStatusFailed() throws Exception {
        when(scheduledReportRepository.findByNextRunAtBeforeAndEnabledTrueAndDeletedFalse(any()))
                .thenReturn(List.of(scheduledReport));
        when(executionRepository.save(any())).thenAnswer(inv -> {
            ReportExecution e = inv.getArgument(0);
            if (e.getId() == null) e.setId(UUID.randomUUID());
            return e;
        });
        when(reportGenerationService.generateQualitySummaryPdf(any(), anyInt()))
                .thenThrow(new RuntimeException("PDF generation failed"));
        when(scheduledReportRepository.save(any())).thenReturn(scheduledReport);

        // Should not propagate the exception
        assertDoesNotThrow(() -> service.runScheduledReports());

        // The execution save with FAILED status should be called
        verify(executionRepository, atLeast(2)).save(any(ReportExecution.class));
    }

    @Test
    void runReportNow_notFound_throws() {
        when(scheduledReportRepository.findByIdAndUserIdAndDeletedFalse(reportId, userId))
                .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> service.runReportNow(reportId, userId));
    }

    @Test
    void runReportNow_success_returnsResponse() throws Exception {
        when(scheduledReportRepository.findByIdAndUserIdAndDeletedFalse(reportId, userId))
                .thenReturn(Optional.of(scheduledReport));
        when(executionRepository.save(any())).thenAnswer(inv -> {
            ReportExecution e = inv.getArgument(0);
            if (e.getId() == null) e.setId(UUID.randomUUID());
            return e;
        });
        when(reportGenerationService.generateQualitySummaryPdf(any(), anyInt()))
                .thenReturn("PDF".getBytes());
        when(scheduledReportRepository.save(any())).thenReturn(scheduledReport);

        ReportExecutionResponse response = service.runReportNow(reportId, userId);

        assertNotNull(response);
        assertEquals("COMPLETED", response.getStatus());
    }

    @Test
    void runScheduledReports_noProject_skipsGeneration() {
        scheduledReport.setProject(null);

        when(scheduledReportRepository.findByNextRunAtBeforeAndEnabledTrueAndDeletedFalse(any()))
                .thenReturn(List.of(scheduledReport));
        when(executionRepository.save(any())).thenAnswer(inv -> {
            ReportExecution e = inv.getArgument(0);
            if (e.getId() == null) e.setId(UUID.randomUUID());
            return e;
        });
        when(scheduledReportRepository.save(any())).thenReturn(scheduledReport);

        service.runScheduledReports();

        verifyNoInteractions(reportGenerationService);
    }
}
