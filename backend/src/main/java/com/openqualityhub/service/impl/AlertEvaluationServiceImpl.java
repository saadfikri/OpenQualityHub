package com.openqualityhub.service.impl;

import com.openqualityhub.entity.AlertEvent;
import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.repository.AlertEventRepository;
import com.openqualityhub.repository.AlertRuleRepository;
import com.openqualityhub.repository.DefectRepository;
import com.openqualityhub.repository.TestDurationRegressionRepository;
import com.openqualityhub.repository.TestIdentityRepository;
import com.openqualityhub.repository.TestRunRepository;
import com.openqualityhub.service.AlertEvaluationService;
import com.openqualityhub.service.EmailNotificationService;
import com.openqualityhub.service.SlackNotificationService;
import com.openqualityhub.service.TeamsNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class AlertEvaluationServiceImpl implements AlertEvaluationService {

    private final AlertRuleRepository alertRuleRepository;
    private final AlertEventRepository alertEventRepository;
    private final TestRunRepository testRunRepository;
    private final TestIdentityRepository testIdentityRepository;
    private final DefectRepository defectRepository;
    private final TestDurationRegressionRepository regressionRepository;
    private final EmailNotificationService emailNotificationService;
    private final SlackNotificationService slackNotificationService;
    private final TeamsNotificationService teamsNotificationService;

    // Self-reference through the Spring proxy so @Transactional is honoured on evaluateRule().
    @Autowired @Lazy
    private AlertEvaluationServiceImpl self;

    @Override
    @Async("notificationExecutor")
    public void evaluateProjectAlerts(UUID projectId) {
        List<AlertRule> rules = alertRuleRepository.findByProjectIdAndEnabledTrueAndDeletedFalse(projectId);
        for (AlertRule rule : rules) {
            self.evaluateRule(rule);
        }
    }

    @Override
    @Scheduled(cron = "${app.notifications.alert-evaluation-cron:0 */15 * * * *}")
    public void evaluateAllProjects() {
        List<UUID> projectIds = alertRuleRepository.findDistinctProjectIdsWithEnabledRules();
        if (projectIds.isEmpty()) return;
        log.debug("Scheduled alert evaluation: checking {} project(s)", projectIds.size());
        for (UUID projectId : projectIds) {
            evaluateProjectAlerts(projectId);
        }
    }

    // -------------------------------------------------------------------------
    // Private
    // -------------------------------------------------------------------------

    @Transactional
    public void evaluateRule(AlertRule rule) {
        // Check cooldown
        if (rule.getLastTriggeredAt() != null) {
            Instant cooldownEnd = rule.getLastTriggeredAt().plus(rule.getCooldownMinutes(), ChronoUnit.MINUTES);
            if (Instant.now().isBefore(cooldownEnd)) {
                log.debug("Rule {} is in cooldown until {}", rule.getId(), cooldownEnd);
                return;
            }
        }

        BigDecimal actualValue = fetchMetricValue(rule.getMetricType(), rule.getProject().getId());
        if (actualValue == null) return;

        if (!shouldTrigger(rule.getOperator(), actualValue, rule.getThreshold())) return;

        String message = String.format(
                "Alert triggered for rule '%s' on project '%s': %s is %s (threshold %s %s)",
                rule.getRuleName(), rule.getProject().getName(),
                rule.getMetricType(), actualValue,
                rule.getOperator(), rule.getThreshold()
        );

        List<Map<String, String>> channelStatuses = new ArrayList<>();
        AlertEvent event = AlertEvent.builder()
                .rule(rule)
                .project(rule.getProject())
                .metricType(rule.getMetricType())
                .actualValue(actualValue)
                .threshold(rule.getThreshold())
                .message(message)
                .channelsNotified(channelStatuses)
                .build();
        alertEventRepository.save(event);

        for (String channelType : rule.getNotifyChannels()) {
            try {
                switch (channelType) {
                    case "EMAIL" -> {
                        emailNotificationService.sendAlertEmail(rule.getUser(), rule, actualValue);
                        channelStatuses.add(Map.of("channel", "EMAIL", "status", "QUEUED"));
                    }
                    case "SLACK" -> {
                        slackNotificationService.sendAlertToSlack(rule.getUser(), rule, actualValue);
                        channelStatuses.add(Map.of("channel", "SLACK", "status", "QUEUED"));
                    }
                    case "TEAMS" -> {
                        teamsNotificationService.sendAlertToTeams(rule.getUser(), rule, actualValue);
                        channelStatuses.add(Map.of("channel", "TEAMS", "status", "QUEUED"));
                    }
                    default -> log.warn("Unknown channel type: {}", channelType);
                }
            } catch (Exception e) {
                log.error("Failed to send alert via {}: {}", channelType, e.getMessage());
                channelStatuses.add(Map.of("channel", channelType, "status", "FAILED", "error",
                        e.getMessage() != null ? e.getMessage() : "unknown error"));
            }
        }

        event.setChannelsNotified(channelStatuses);
        alertEventRepository.save(event);

        alertRuleRepository.findById(rule.getId()).ifPresent(r -> {
            r.setLastTriggeredAt(Instant.now());
            alertRuleRepository.save(r);
        });
    }

    private BigDecimal fetchMetricValue(String metricType, UUID projectId) {
        return switch (metricType) {
            case "PASS_RATE" -> {
                List<Object[]> trend = testRunRepository.findDailyPassRateTrendByProject(
                        Instant.now().minus(1, ChronoUnit.DAYS), projectId);
                if (trend.isEmpty()) yield null;
                Object val = trend.get(trend.size() - 1)[1];
                yield val == null ? null : BigDecimal.valueOf(((Number) val).doubleValue())
                        .setScale(2, RoundingMode.HALF_UP);
            }
            case "FLAKY_COUNT" ->
                    BigDecimal.valueOf(testIdentityRepository.countByProjectIdAndFlakyTrue(projectId));
            case "OPEN_REGRESSIONS" -> {
                Instant since = Instant.now().minus(30, ChronoUnit.DAYS);
                long count = regressionRepository.findByProjectIdAndStatusAndPeriod(
                        projectId, "OPEN", since, Pageable.ofSize(1)).getTotalElements();
                yield BigDecimal.valueOf(count);
            }
            case "OPEN_DEFECTS" ->
                    BigDecimal.valueOf(defectRepository.countOpenByProjectId(projectId));
            default -> null;
        };
    }

    private boolean shouldTrigger(String operator, BigDecimal actual, BigDecimal threshold) {
        return switch (operator) {
            case "LT"  -> actual.compareTo(threshold) < 0;
            case "GT"  -> actual.compareTo(threshold) > 0;
            case "LTE" -> actual.compareTo(threshold) <= 0;
            case "GTE" -> actual.compareTo(threshold) >= 0;
            default    -> false;
        };
    }
}
