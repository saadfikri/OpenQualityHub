package com.openqualityhub.service.impl;

import com.openqualityhub.dto.request.CreateAlertRuleRequest;
import com.openqualityhub.dto.request.UpdateAlertRuleRequest;
import com.openqualityhub.dto.response.AlertRuleResponse;
import com.openqualityhub.entity.AlertEvent;
import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.Project;
import com.openqualityhub.entity.User;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.AlertEventRepository;
import com.openqualityhub.repository.AlertRuleRepository;
import com.openqualityhub.repository.ProjectRepository;
import com.openqualityhub.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AlertRuleServiceImplTest {

    @Mock private AlertRuleRepository alertRuleRepository;
    @Mock private AlertEventRepository alertEventRepository;
    @Mock private UserRepository userRepository;
    @Mock private ProjectRepository projectRepository;

    @InjectMocks
    private AlertRuleServiceImpl service;

    private UUID userId;
    private UUID projectId;
    private UUID ruleId;
    private User user;
    private Project project;
    private AlertRule rule;

    @BeforeEach
    void setUp() {
        userId    = UUID.randomUUID();
        projectId = UUID.randomUUID();
        ruleId    = UUID.randomUUID();

        user = User.builder().email("user@test.com").build();
        user.setId(userId);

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
                .build();
        rule.setId(ruleId);
    }

    @Test
    void getRules_returnsMappedPage() {
        Pageable pageable = PageRequest.of(0, 10);
        when(alertRuleRepository.findByUserIdAndDeletedFalseOrderByCreatedAtDesc(userId, pageable))
                .thenReturn(new PageImpl<>(List.of(rule)));

        Page<AlertRuleResponse> result = service.getRules(userId, pageable);

        assertEquals(1, result.getTotalElements());
        assertEquals("Low pass rate", result.getContent().get(0).getRuleName());
    }

    @Test
    void createRule_savesAndReturnsResponse() {
        CreateAlertRuleRequest request = new CreateAlertRuleRequest();
        request.setProjectId(projectId);
        request.setRuleName("New Rule");
        request.setMetricType("FLAKY_COUNT");
        request.setOperator("GT");
        request.setThreshold(BigDecimal.TEN);
        request.setNotifyChannels(List.of("SLACK"));
        request.setCooldownMinutes(30);

        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.of(user));
        when(projectRepository.findByIdAndDeletedFalse(projectId)).thenReturn(Optional.of(project));
        when(alertRuleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AlertRuleResponse response = service.createRule(userId, request);

        assertEquals("New Rule", response.getRuleName());
        assertEquals("FLAKY_COUNT", response.getMetricType());
        verify(alertRuleRepository).save(any(AlertRule.class));
    }

    @Test
    void createRule_defaultsToEmailWhenNoChannels() {
        CreateAlertRuleRequest request = new CreateAlertRuleRequest();
        request.setProjectId(projectId);
        request.setRuleName("R");
        request.setMetricType("PASS_RATE");
        request.setOperator("LT");
        request.setThreshold(BigDecimal.valueOf(50));
        request.setNotifyChannels(null);
        request.setCooldownMinutes(null);

        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.of(user));
        when(projectRepository.findByIdAndDeletedFalse(projectId)).thenReturn(Optional.of(project));
        when(alertRuleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AlertRuleResponse response = service.createRule(userId, request);

        assertEquals(List.of("EMAIL"), response.getNotifyChannels());
        assertEquals(60, response.getCooldownMinutes());
    }

    @Test
    void createRule_throwsWhenUserNotFound() {
        CreateAlertRuleRequest request = new CreateAlertRuleRequest();
        request.setProjectId(projectId);
        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> service.createRule(userId, request));
    }

    @Test
    void createRule_throwsWhenProjectNotFound() {
        CreateAlertRuleRequest request = new CreateAlertRuleRequest();
        request.setProjectId(projectId);
        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.of(user));
        when(projectRepository.findByIdAndDeletedFalse(projectId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> service.createRule(userId, request));
    }

    @Test
    void updateRule_appliesPartialUpdate() {
        UpdateAlertRuleRequest request = new UpdateAlertRuleRequest();
        request.setRuleName("Updated");
        request.setEnabled(false);

        when(alertRuleRepository.findByIdAndUserIdAndDeletedFalse(ruleId, userId))
                .thenReturn(Optional.of(rule));
        when(alertRuleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AlertRuleResponse response = service.updateRule(ruleId, userId, request);

        assertEquals("Updated", response.getRuleName());
        assertFalse(response.isEnabled());
    }

    @Test
    void updateRule_throwsWhenNotFound() {
        when(alertRuleRepository.findByIdAndUserIdAndDeletedFalse(ruleId, userId))
                .thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class,
                () -> service.updateRule(ruleId, userId, new UpdateAlertRuleRequest()));
    }

    @Test
    void deleteRule_softDeletes() {
        when(alertRuleRepository.findByIdAndUserIdAndDeletedFalse(ruleId, userId))
                .thenReturn(Optional.of(rule));

        service.deleteRule(ruleId, userId);

        assertTrue(rule.isDeleted());
        verify(alertRuleRepository).save(rule);
    }

    @Test
    void deleteRule_throwsWhenNotFound() {
        when(alertRuleRepository.findByIdAndUserIdAndDeletedFalse(ruleId, userId))
                .thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.deleteRule(ruleId, userId));
    }

    @Test
    void getRuleEvents_throwsWhenRuleNotFound() {
        when(alertRuleRepository.findByIdAndUserIdAndDeletedFalse(ruleId, userId))
                .thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class,
                () -> service.getRuleEvents(ruleId, userId, Pageable.unpaged()));
    }

    @Test
    void getRuleEvents_returnsEvents() {
        AlertEvent event = AlertEvent.builder()
                .rule(rule)
                .project(project)
                .metricType("PASS_RATE")
                .actualValue(BigDecimal.valueOf(70))
                .threshold(BigDecimal.valueOf(80))
                .message("Alert!")
                .build();
        event.setId(UUID.randomUUID());

        when(alertRuleRepository.findByIdAndUserIdAndDeletedFalse(ruleId, userId))
                .thenReturn(Optional.of(rule));
        when(alertEventRepository.findByRuleIdAndDeletedFalseOrderByTriggeredAtDesc(eq(ruleId), any()))
                .thenReturn(new PageImpl<>(List.of(event)));

        Page<?> result = service.getRuleEvents(ruleId, userId, Pageable.unpaged());

        assertEquals(1, result.getTotalElements());
    }
}
