package com.openqualityhub.service.impl;

import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.NotificationChannel;
import com.openqualityhub.entity.ReportExecution;
import com.openqualityhub.entity.User;
import com.openqualityhub.repository.NotificationChannelRepository;
import com.openqualityhub.service.SlackNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class SlackNotificationServiceImpl implements SlackNotificationService {

    private final RestTemplate restTemplate;
    private final NotificationChannelRepository channelRepository;

    // SSRF protection: only allow official Slack webhook URLs
    private static final String SLACK_WEBHOOK_PREFIX = "https://hooks.slack.com/";

    @Override
    @Async("notificationExecutor")
    @Retryable(maxAttempts = 3, backoff = @Backoff(delay = 2000, multiplier = 2.0))
    public void sendSlackMessage(String webhookUrl, String title, String message, String color) {
        // SSRF guard
        if (webhookUrl == null || !webhookUrl.startsWith(SLACK_WEBHOOK_PREFIX)) {
            log.warn("Refused Slack webhook URL that does not start with {}", SLACK_WEBHOOK_PREFIX);
            return;
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("username", "Open Quality Hub");
        payload.put("icon_emoji", ":bar_chart:");

        Map<String, Object> attachment = new LinkedHashMap<>();
        attachment.put("color", color != null ? color : "#3B82F6");
        attachment.put("title", title);
        attachment.put("text", message);
        attachment.put("footer", "Open Quality Hub");
        attachment.put("ts", Instant.now().getEpochSecond());

        payload.put("attachments", List.of(attachment));

        try {
            restTemplate.postForObject(webhookUrl, payload, String.class);
        } catch (Exception e) {
            log.error("Failed to send Slack message: {}", e.getMessage());
            throw new RuntimeException("Slack webhook failed", e);
        }
    }

    @Override
    @Async("notificationExecutor")
    public void sendAlertToSlack(User user, AlertRule rule, BigDecimal actualValue) {
        List<NotificationChannel> channels = channelRepository
                .findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "SLACK");

        for (NotificationChannel channel : channels) {
            if (channel.getSlackWebhookUrl() == null) continue;
            String title = "Alert: " + rule.getRuleName();
            String msg = String.format("*Project:* %s%n*Metric:* %s%n*Threshold:* %s %s%n*Actual:* %s",
                    rule.getProject().getName(), rule.getMetricType(),
                    rule.getOperator(), rule.getThreshold(), actualValue);
            sendSlackMessage(channel.getSlackWebhookUrl(), title, msg, "#EF4444");
        }
    }

    @Override
    @Async("notificationExecutor")
    public void sendReportNotificationToSlack(User user, ReportExecution execution) {
        List<NotificationChannel> channels = channelRepository
                .findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "SLACK");

        for (NotificationChannel channel : channels) {
            if (channel.getSlackWebhookUrl() == null) continue;
            String title = "Report Ready: " + execution.getReportType();
            String msg = String.format("Your %s report (%s) is ready. Download it from Open Quality Hub.",
                    execution.getReportType(), execution.getFormat());
            sendSlackMessage(channel.getSlackWebhookUrl(), title, msg, "#10B981");
        }
    }
}
