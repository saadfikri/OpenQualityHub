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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ScheduledReportServiceImplTest {

    @Mock private ScheduledReportRepository scheduledReportRepository;
    @Mock private ReportExecutionRepository executionRepository;
    @Mock private UserRepository userRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private ReportSchedulerService reportSchedulerService;

    @InjectMocks
    private ScheduledReportServiceImpl service;

    private UUID userId;
    private UUID reportId;
    private UUID executionId;
    private User user;
    private Project project;
    private ScheduledReport scheduledReport;

    @BeforeEach
    void setUp() {
        userId      = UUID.randomUUID();
        reportId    = UUID.randomUUID();
        executionId = UUID.randomUUID();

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
                .enabled(true)
                .build();
        scheduledReport.setId(reportId);
    }

    @Test
    void getReports_returnsMappedPage() {
        when(scheduledReportRepository.findByUserIdAndDeletedFalseOrderByCreatedAtDesc(eq(userId), any()))
                .thenReturn(new PageImpl<>(List.of(scheduledReport)));

        Page<ScheduledReportResponse> result = service.getReports(userId, PageRequest.of(0, 10));

        assertEquals(1, result.getTotalElements());
        assertEquals("Weekly Quality", result.getContent().get(0).getReportName());
    }

    @Test
    void createReport_withProject_saves() {
        CreateScheduledReportRequest req = new CreateScheduledReportRequest();
        req.setReportName("Monthly Trends");
        req.setProjectId(project.getId());
        req.setFrequency("MONTHLY");
        req.setReportType("TEST_TRENDS");
        req.setFormat("PDF");
        req.setSendEmail(true);
        req.setSendSlack(false);

        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.of(user));
        when(projectRepository.findByIdAndDeletedFalse(project.getId())).thenReturn(Optional.of(project));
        when(scheduledReportRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ScheduledReportResponse response = service.createReport(userId, req);

        assertEquals("Monthly Trends", response.getReportName());
        assertEquals("MONTHLY", response.getFrequency());
        assertEquals("PDF", response.getFormat());
        verify(scheduledReportRepository).save(any(ScheduledReport.class));
    }

    @Test
    void createReport_withoutProject_saves() {
        CreateScheduledReportRequest req = new CreateScheduledReportRequest();
        req.setReportName("No-project report");
        req.setProjectId(null);
        req.setFrequency("DAILY");
        req.setReportType("QUALITY_SUMMARY");

        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.of(user));
        when(scheduledReportRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ScheduledReportResponse response = service.createReport(userId, req);

        assertNull(response.getProjectId());
        verify(projectRepository, never()).findByIdAndDeletedFalse(any());
    }

    @Test
    void createReport_throwsWhenUserNotFound() {
        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.empty());

        CreateScheduledReportRequest req = new CreateScheduledReportRequest();
        req.setFrequency("DAILY");

        assertThrows(ResourceNotFoundException.class, () -> service.createReport(userId, req));
    }

    @Test
    void updateReport_appliesPartialUpdate() {
        UpdateScheduledReportRequest req = new UpdateScheduledReportRequest();
        req.setReportName("Updated Name");
        req.setEnabled(false);

        when(scheduledReportRepository.findByIdAndUserIdAndDeletedFalse(reportId, userId))
                .thenReturn(Optional.of(scheduledReport));
        when(scheduledReportRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        ScheduledReportResponse response = service.updateReport(reportId, userId, req);

        assertEquals("Updated Name", response.getReportName());
        assertFalse(response.isEnabled());
    }

    @Test
    void updateReport_throwsWhenNotFound() {
        when(scheduledReportRepository.findByIdAndUserIdAndDeletedFalse(reportId, userId))
                .thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class,
                () -> service.updateReport(reportId, userId, new UpdateScheduledReportRequest()));
    }

    @Test
    void deleteReport_softDeletes() {
        when(scheduledReportRepository.findByIdAndUserIdAndDeletedFalse(reportId, userId))
                .thenReturn(Optional.of(scheduledReport));

        service.deleteReport(reportId, userId);

        assertTrue(scheduledReport.isDeleted());
        verify(scheduledReportRepository).save(scheduledReport);
    }

    @Test
    void deleteReport_throwsWhenNotFound() {
        when(scheduledReportRepository.findByIdAndUserIdAndDeletedFalse(reportId, userId))
                .thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.deleteReport(reportId, userId));
    }

    @Test
    void runNow_delegatesToScheduler() {
        ReportExecutionResponse execResponse = ReportExecutionResponse.builder()
                .id(executionId).reportType("QUALITY_SUMMARY").status("COMPLETED").build();
        when(reportSchedulerService.runReportNow(reportId, userId)).thenReturn(execResponse);

        ReportExecutionResponse result = service.runNow(reportId, userId);

        assertEquals("COMPLETED", result.getStatus());
        verify(reportSchedulerService).runReportNow(reportId, userId);
    }

    @Test
    void downloadReport_withNullData_returns204() {
        ReportExecution execution = ReportExecution.builder()
                .reportType("QUALITY_SUMMARY").format("PDF").reportData(null).build();
        execution.setId(executionId);

        when(executionRepository.findByIdAndUserIdAndDeletedFalse(executionId, userId))
                .thenReturn(Optional.of(execution));

        ResponseEntity<?> response = service.downloadReport(executionId, userId);

        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
    }

    @Test
    void downloadReport_withData_returns200WithBlob() {
        byte[] data = "PDF content".getBytes();
        ReportExecution execution = ReportExecution.builder()
                .reportType("QUALITY_SUMMARY")
                .format("PDF")
                .reportData(data)
                .fileName("report.pdf")
                .build();
        execution.setId(executionId);

        when(executionRepository.findByIdAndUserIdAndDeletedFalse(executionId, userId))
                .thenReturn(Optional.of(execution));

        ResponseEntity<?> response = service.downloadReport(executionId, userId);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertTrue(response.getHeaders().containsKey("Content-Disposition"));
    }

    @Test
    void downloadReport_throwsWhenNotFound() {
        when(executionRepository.findByIdAndUserIdAndDeletedFalse(executionId, userId))
                .thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.downloadReport(executionId, userId));
    }
}
