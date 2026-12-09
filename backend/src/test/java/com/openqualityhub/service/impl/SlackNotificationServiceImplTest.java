package com.openqualityhub.service.impl;

import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.NotificationChannel;
import com.openqualityhub.entity.Project;
import com.openqualityhub.entity.ReportExecution;
import com.openqualityhub.entity.User;
import com.openqualityhub.repository.NotificationChannelRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SlackNotificationServiceImplTest {

    @Mock private RestTemplate restTemplate;
    @Mock private NotificationChannelRepository channelRepository;

    @InjectMocks
    private SlackNotificationServiceImpl service;

    private static final String VALID_URL = "https://hooks.slack.com/services/T/B/XXXX";

    private User user;
    private AlertRule rule;
    private Project project;

    @BeforeEach
    void setUp() {
        user = User.builder().email("user@test.com").build();
        user.setId(UUID.randomUUID());

        project = Project.builder().name("Demo").build();
        project.setId(UUID.randomUUID());

        rule = AlertRule.builder()
                .user(user)
                .project(project)
                .ruleName("Low pass rate")
                .metricType("PASS_RATE")
                .operator("LT")
                .threshold(BigDecimal.valueOf(80))
                .build();
        rule.setId(UUID.randomUUID());
    }

    @Test
    void sendSlackMessage_validUrl_postsToRestTemplate() {
        when(restTemplate.postForObject(eq(VALID_URL), any(), eq(String.class))).thenReturn("ok");

        service.sendSlackMessage(VALID_URL, "Title", "Message", "#FF0000");

        verify(restTemplate).postForObject(eq(VALID_URL), any(), eq(String.class));
    }

    @Test
    void sendSlackMessage_invalidUrl_doesNotCallRestTemplate() {
        service.sendSlackMessage("https://evil.com/webhook", "Title", "Msg", "#000");

        verifyNoInteractions(restTemplate);
    }

    @Test
    void sendSlackMessage_nullUrl_doesNotCallRestTemplate() {
        service.sendSlackMessage(null, "Title", "Msg", "#000");

        verifyNoInteractions(restTemplate);
    }

    @Test
    void sendAlertToSlack_noChannels_doesNotPost() {
        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "SLACK"))
                .thenReturn(List.of());

        service.sendAlertToSlack(user, rule, BigDecimal.valueOf(70));

        verifyNoInteractions(restTemplate);
    }

    @Test
    void sendAlertToSlack_withChannel_posts() {
        NotificationChannel ch = NotificationChannel.builder()
                .channelType("SLACK")
                .slackWebhookUrl(VALID_URL)
                .enabled(true)
                .build();

        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "SLACK"))
                .thenReturn(List.of(ch));
        when(restTemplate.postForObject(eq(VALID_URL), any(), eq(String.class))).thenReturn("ok");

        service.sendAlertToSlack(user, rule, BigDecimal.valueOf(70));

        verify(restTemplate).postForObject(eq(VALID_URL), any(), eq(String.class));
    }

    @Test
    void sendAlertToSlack_channelWithNullUrl_doesNotPost() {
        NotificationChannel ch = NotificationChannel.builder()
                .channelType("SLACK")
                .slackWebhookUrl(null)
                .enabled(true)
                .build();

        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "SLACK"))
                .thenReturn(List.of(ch));

        service.sendAlertToSlack(user, rule, BigDecimal.valueOf(70));

        verifyNoInteractions(restTemplate);
    }

    @Test
    void sendReportNotificationToSlack_postsWhenChannelPresent() {
        NotificationChannel ch = NotificationChannel.builder()
                .channelType("SLACK")
                .slackWebhookUrl(VALID_URL)
                .enabled(true)
                .build();

        ReportExecution execution = ReportExecution.builder()
                .reportType("QUALITY_SUMMARY")
                .format("PDF")
                .build();
        execution.setId(UUID.randomUUID());

        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "SLACK"))
                .thenReturn(List.of(ch));
        when(restTemplate.postForObject(eq(VALID_URL), any(), eq(String.class))).thenReturn("ok");

        service.sendReportNotificationToSlack(user, execution);

        verify(restTemplate).postForObject(eq(VALID_URL), any(), eq(String.class));
    }
}
