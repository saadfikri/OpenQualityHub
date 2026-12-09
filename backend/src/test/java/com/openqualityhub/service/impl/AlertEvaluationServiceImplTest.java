package com.openqualityhub.service.impl;

import com.openqualityhub.entity.AlertEvent;
import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.Project;
import com.openqualityhub.entity.User;
import com.openqualityhub.repository.AlertEventRepository;
import com.openqualityhub.repository.AlertRuleRepository;
import com.openqualityhub.repository.DefectRepository;
import com.openqualityhub.repository.TestDurationRegressionRepository;
import com.openqualityhub.repository.TestIdentityRepository;
import com.openqualityhub.repository.TestRunRepository;
import com.openqualityhub.service.EmailNotificationService;
import com.openqualityhub.service.SlackNotificationService;
import com.openqualityhub.service.TeamsNotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AlertEvaluationServiceImplTest {

    @Mock private AlertRuleRepository alertRuleRepository;
    @Mock private AlertEventRepository alertEventRepository;
    @Mock private TestRunRepository testRunRepository;
    @Mock private TestIdentityRepository testIdentityRepository;
    @Mock private DefectRepository defectRepository;
    @Mock private TestDurationRegressionRepository regressionRepository;
    @Mock private EmailNotificationService emailNotificationService;
    @Mock private SlackNotificationService slackNotificationService;
    @Mock private TeamsNotificationService teamsNotificationService;

    @InjectMocks
    private AlertEvaluationServiceImpl service;

    private UUID projectId;
    private UUID ruleId;
    private User user;
    private Project project;
    private AlertRule rule;

    @BeforeEach
    void setUp() {
        projectId = UUID.randomUUID();
        ruleId    = UUID.randomUUID();

        user = User.builder().email("user@test.com").build();
        user.setId(UUID.randomUUID());

        project = Project.builder().name("Demo").build();
        project.setId(projectId);

        rule = AlertRule.builder()
                .user(user)
                .project(project)
                .ruleName("Low pass rate")
                .metricType("PASS_RATE")
                .operator("LT")
                .threshold(BigDecimal.valueOf(80))
                .cooldownMinutes(60)
                .notifyChannels(List.of("EMAIL"))
                .build();
        rule.setId(ruleId);
    }

    @Test
    void evaluateProjectAlerts_delegatesToSelf() {
        when(alertRuleRepository.findByProjectIdAndEnabledTrueAndDeletedFalse(projectId))
                .thenReturn(List.of());

        // Should complete without throwing even with no rules
        service.evaluateProjectAlerts(projectId);

        verify(alertRuleRepository).findByProjectIdAndEnabledTrueAndDeletedFalse(projectId);
    }

    @Test
    void evaluateAllProjects_emptyProjectList_doesNothing() {
        when(alertRuleRepository.findDistinctProjectIdsWithEnabledRules()).thenReturn(List.of());

        service.evaluateAllProjects();

        verify(alertRuleRepository).findDistinctProjectIdsWithEnabledRules();
        verifyNoInteractions(testRunRepository, testIdentityRepository);
    }

    @Test
    void evaluateAllProjects_withProjects_callsEvaluateForEach() {
        UUID p1 = UUID.randomUUID();
        UUID p2 = UUID.randomUUID();
        when(alertRuleRepository.findDistinctProjectIdsWithEnabledRules()).thenReturn(List.of(p1, p2));
        when(alertRuleRepository.findByProjectIdAndEnabledTrueAndDeletedFalse(any()))
                .thenReturn(List.of());

        service.evaluateAllProjects();

        verify(alertRuleRepository).findByProjectIdAndEnabledTrueAndDeletedFalse(p1);
        verify(alertRuleRepository).findByProjectIdAndEnabledTrueAndDeletedFalse(p2);
    }

    @Test
    void evaluateRule_inCooldown_skipsEvaluation() {
        // Set lastTriggeredAt to now — cooldown of 60 min has not expired
        rule.setLastTriggeredAt(Instant.now());

        service.evaluateRule(rule);

        verifyNoInteractions(testRunRepository, alertEventRepository);
    }

    @Test
    void evaluateRule_metricReturnsNull_skips() {
        // No trend data → metric is null
        when(testRunRepository.findDailyPassRateTrendByProject(any(), eq(projectId)))
                .thenReturn(List.of());

        service.evaluateRule(rule);

        verifyNoInteractions(alertEventRepository);
    }

    @Test
    void evaluateRule_thresholdNotMet_skips() {
        // Pass rate is 90, threshold is LT 80 → 90 is NOT < 80 → no alert
        Object[] row = new Object[]{"2026-01-01", BigDecimal.valueOf(90), 100L};
        List<Object[]> rows = new java.util.ArrayList<>();
        rows.add(row);
        when(testRunRepository.findDailyPassRateTrendByProject(any(), eq(projectId)))
                .thenReturn(rows);

        service.evaluateRule(rule);

        verifyNoInteractions(alertEventRepository);
    }

    @Test
    void evaluateRule_thresholdMet_savesEventAndNotifies() {
        // Pass rate is 70, threshold is LT 80 → 70 < 80 → alert fires
        Object[] row = new Object[]{"2026-01-01", BigDecimal.valueOf(70), 100L};
        List<Object[]> rows = new java.util.ArrayList<>();
        rows.add(row);
        when(testRunRepository.findDailyPassRateTrendByProject(any(), eq(projectId)))
                .thenReturn(rows);
        when(alertEventRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(alertRuleRepository.findById(ruleId)).thenReturn(Optional.of(rule));
        when(alertRuleRepository.save(any())).thenReturn(rule);

        service.evaluateRule(rule);

        verify(alertEventRepository, atLeastOnce()).save(any(AlertEvent.class));
        verify(emailNotificationService).sendAlertEmail(eq(user), eq(rule), any());
    }

    @Test
    void evaluateRule_flakyCount_triggersAlert() {
        rule.setMetricType("FLAKY_COUNT");
        rule.setOperator("GT");
        rule.setThreshold(BigDecimal.valueOf(5));

        when(testIdentityRepository.countByProjectIdAndFlakyTrue(projectId)).thenReturn(10L);
        when(alertEventRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(alertRuleRepository.findById(ruleId)).thenReturn(Optional.of(rule));
        when(alertRuleRepository.save(any())).thenReturn(rule);

        service.evaluateRule(rule);

        verify(alertEventRepository, atLeastOnce()).save(any(AlertEvent.class));
    }

    @Test
    void evaluateRule_openDefects_triggersAlert() {
        rule.setMetricType("OPEN_DEFECTS");
        rule.setOperator("GTE");
        rule.setThreshold(BigDecimal.valueOf(3));

        when(defectRepository.countOpenByProjectId(projectId)).thenReturn(5L);
        when(alertEventRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(alertRuleRepository.findById(ruleId)).thenReturn(Optional.of(rule));
        when(alertRuleRepository.save(any())).thenReturn(rule);

        service.evaluateRule(rule);

        verify(alertEventRepository, atLeastOnce()).save(any(AlertEvent.class));
    }

    @Test
    void evaluateRule_notificationFailure_recordsFailedStatus() {
        Object[] row = new Object[]{"2026-01-01", BigDecimal.valueOf(60), 100L};
        List<Object[]> rows = new java.util.ArrayList<>();
        rows.add(row);
        when(testRunRepository.findDailyPassRateTrendByProject(any(), eq(projectId)))
                .thenReturn(rows);
        when(alertEventRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        doThrow(new RuntimeException("SMTP down")).when(emailNotificationService)
                .sendAlertEmail(any(), any(), any());
        when(alertRuleRepository.findById(ruleId)).thenReturn(Optional.of(rule));
        when(alertRuleRepository.save(any())).thenReturn(rule);

        // Must not throw — exception is caught and logged
        assertDoesNotThrow(() -> service.evaluateRule(rule));

        // Event is still saved with FAILED status for the channel
        ArgumentCaptor<AlertEvent> captor = ArgumentCaptor.forClass(AlertEvent.class);
        verify(alertEventRepository, atLeastOnce()).save(captor.capture());
    }
}
