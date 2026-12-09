package com.openqualityhub.service.impl;

import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.NotificationChannel;
import com.openqualityhub.entity.ReportExecution;
import com.openqualityhub.entity.User;
import com.openqualityhub.repository.NotificationChannelRepository;
import com.openqualityhub.service.TeamsNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class TeamsNotificationServiceImpl implements TeamsNotificationService {

    private final RestTemplate restTemplate;
    private final NotificationChannelRepository channelRepository;

    // SSRF protection: only allow Teams webhook URLs
    private static final String TEAMS_WEBHOOK_PREFIX_1 = "https://outlook.webhook.office.com/";
    private static final String TEAMS_WEBHOOK_PREFIX_2 = "https://prod-";

    @Override
    @Async("notificationExecutor")
    @Retryable(maxAttempts = 3, backoff = @Backoff(delay = 2000, multiplier = 2.0))
    public void sendTeamsMessage(String webhookUrl, String title, String message, String themeColor) {
        // SSRF guard
        if (webhookUrl == null ||
                (!webhookUrl.startsWith(TEAMS_WEBHOOK_PREFIX_1) && !webhookUrl.startsWith(TEAMS_WEBHOOK_PREFIX_2))) {
            log.warn("Refused Teams webhook URL that does not match allowed prefixes");
            return;
        }

        // MessageCard format
        Map<String, Object> section = new LinkedHashMap<>();
        section.put("activityTitle", title);
        section.put("activitySubtitle", "Open Quality Hub");
        section.put("text", message);

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("@type", "MessageCard");
        payload.put("@context", "https://schema.org/extensions");
        payload.put("themeColor", themeColor != null ? themeColor.replace("#", "") : "3B82F6");
        payload.put("summary", title);
        payload.put("sections", List.of(section));

        try {
            restTemplate.postForObject(webhookUrl, payload, String.class);
        } catch (Exception e) {
            log.error("Failed to send Teams message: {}", e.getMessage());
            throw new RuntimeException("Teams webhook failed", e);
        }
    }

    @Override
    @Async("notificationExecutor")
    public void sendAlertToTeams(User user, AlertRule rule, BigDecimal actualValue) {
        List<NotificationChannel> channels = channelRepository
                .findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "TEAMS");

        for (NotificationChannel channel : channels) {
            if (channel.getTeamsWebhookUrl() == null) continue;
            String title = "Alert: " + rule.getRuleName();
            String msg = String.format("**Project:** %s  \n**Metric:** %s  \n**Threshold:** %s %s  \n**Actual:** %s",
                    rule.getProject().getName(), rule.getMetricType(),
                    rule.getOperator(), rule.getThreshold(), actualValue);
            sendTeamsMessage(channel.getTeamsWebhookUrl(), title, msg, "#EF4444");
        }
    }

    @Override
    @Async("notificationExecutor")
    public void sendReportNotificationToTeams(User user, ReportExecution execution) {
        List<NotificationChannel> channels = channelRepository
                .findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "TEAMS");

        for (NotificationChannel channel : channels) {
            if (channel.getTeamsWebhookUrl() == null) continue;
            String title = "Report Ready: " + execution.getReportType();
            String msg = String.format("Your %s report (%s) is ready. Download it from Open Quality Hub.",
                    execution.getReportType(), execution.getFormat());
            sendTeamsMessage(channel.getTeamsWebhookUrl(), title, msg, "#10B981");
        }
    }
}
