package com.openqualityhub.service.impl;

import com.openqualityhub.dto.request.CreateAlertRuleRequest;
import com.openqualityhub.dto.request.UpdateAlertRuleRequest;
import com.openqualityhub.dto.response.AlertEventResponse;
import com.openqualityhub.dto.response.AlertRuleResponse;
import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.Project;
import com.openqualityhub.entity.User;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.AlertEventRepository;
import com.openqualityhub.repository.AlertRuleRepository;
import com.openqualityhub.repository.ProjectRepository;
import com.openqualityhub.repository.UserRepository;
import com.openqualityhub.service.AlertRuleService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AlertRuleServiceImpl implements AlertRuleService {

    private final AlertRuleRepository alertRuleRepository;
    private final AlertEventRepository alertEventRepository;
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;

    @Override
    public Page<AlertRuleResponse> getRules(UUID userId, Pageable pageable) {
        return alertRuleRepository.findByUserIdAndDeletedFalseOrderByCreatedAtDesc(userId, pageable)
                .map(this::toResponse);
    }

    @Override
    @Transactional
    public AlertRuleResponse createRule(UUID userId, CreateAlertRuleRequest request) {
        User user = userRepository.findByIdAndDeletedFalse(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        Project project = projectRepository.findByIdAndDeletedFalse(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Project", request.getProjectId()));

        List<String> channels = request.getNotifyChannels() != null && !request.getNotifyChannels().isEmpty()
                ? request.getNotifyChannels() : List.of("EMAIL");

        int cooldown = request.getCooldownMinutes() != null ? request.getCooldownMinutes() : 60;

        AlertRule rule = AlertRule.builder()
                .user(user)
                .project(project)
                .ruleName(request.getRuleName())
                .metricType(request.getMetricType().toUpperCase())
                .operator(request.getOperator().toUpperCase())
                .threshold(request.getThreshold())
                .notifyChannels(channels)
                .cooldownMinutes(cooldown)
                .enabled(true)
                .build();

        return toResponse(alertRuleRepository.save(rule));
    }

    @Override
    @Transactional
    public AlertRuleResponse updateRule(UUID ruleId, UUID userId, UpdateAlertRuleRequest request) {
        AlertRule rule = alertRuleRepository.findByIdAndUserIdAndDeletedFalse(ruleId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("AlertRule", ruleId));

        if (request.getRuleName() != null) {
            rule.setRuleName(request.getRuleName());
        }
        if (request.getThreshold() != null) {
            rule.setThreshold(request.getThreshold());
        }
        if (request.getNotifyChannels() != null) {
            rule.setNotifyChannels(request.getNotifyChannels());
        }
        if (request.getCooldownMinutes() != null) {
            rule.setCooldownMinutes(request.getCooldownMinutes());
        }
        if (request.getEnabled() != null) {
            rule.setEnabled(request.getEnabled());
        }

        return toResponse(alertRuleRepository.save(rule));
    }

    @Override
    @Transactional
    public void deleteRule(UUID ruleId, UUID userId) {
        AlertRule rule = alertRuleRepository.findByIdAndUserIdAndDeletedFalse(ruleId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("AlertRule", ruleId));
        rule.setDeleted(true);
        alertRuleRepository.save(rule);
    }

    @Override
    public Page<AlertEventResponse> getRuleEvents(UUID ruleId, UUID userId, Pageable pageable) {
        // Verify ownership
        alertRuleRepository.findByIdAndUserIdAndDeletedFalse(ruleId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("AlertRule", ruleId));

        return alertEventRepository.findByRuleIdAndDeletedFalseOrderByTriggeredAtDesc(ruleId, pageable)
                .map(event -> AlertEventResponse.builder()
                        .id(event.getId())
                        .ruleId(event.getRule() != null ? event.getRule().getId() : null)
                        .ruleName(event.getRule() != null ? event.getRule().getRuleName() : null)
                        .projectId(event.getProject() != null ? event.getProject().getId() : null)
                        .projectName(event.getProject() != null ? event.getProject().getName() : null)
                        .metricType(event.getMetricType())
                        .actualValue(event.getActualValue())
                        .threshold(event.getThreshold())
                        .message(event.getMessage())
                        .channelsNotified(event.getChannelsNotified())
                        .triggeredAt(event.getTriggeredAt())
                        .build());
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private AlertRuleResponse toResponse(AlertRule rule) {
        return AlertRuleResponse.builder()
                .id(rule.getId())
                .projectId(rule.getProject() != null ? rule.getProject().getId() : null)
                .projectName(rule.getProject() != null ? rule.getProject().getName() : null)
                .ruleName(rule.getRuleName())
                .metricType(rule.getMetricType())
                .operator(rule.getOperator())
                .threshold(rule.getThreshold())
                .notifyChannels(rule.getNotifyChannels())
                .cooldownMinutes(rule.getCooldownMinutes())
                .lastTriggeredAt(rule.getLastTriggeredAt())
                .enabled(rule.isEnabled())
                .createdAt(rule.getCreatedAt())
                .build();
    }
}
