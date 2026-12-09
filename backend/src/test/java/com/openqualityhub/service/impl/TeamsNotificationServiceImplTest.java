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
class TeamsNotificationServiceImplTest {

    @Mock private RestTemplate restTemplate;
    @Mock private NotificationChannelRepository channelRepository;

    @InjectMocks
    private TeamsNotificationServiceImpl service;

    private static final String VALID_URL = "https://outlook.webhook.office.com/webhookb2/T/B/XXXX";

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
                .ruleName("Regression alert")
                .metricType("OPEN_REGRESSIONS")
                .operator("GT")
                .threshold(BigDecimal.valueOf(5))
                .build();
        rule.setId(UUID.randomUUID());
    }

    @Test
    void sendTeamsMessage_validUrl_postsToRestTemplate() {
        when(restTemplate.postForObject(eq(VALID_URL), any(), eq(String.class))).thenReturn("ok");

        service.sendTeamsMessage(VALID_URL, "Title", "Message", "#3B82F6");

        verify(restTemplate).postForObject(eq(VALID_URL), any(), eq(String.class));
    }

    @Test
    void sendTeamsMessage_invalidUrl_doesNotCallRestTemplate() {
        service.sendTeamsMessage("https://evil.com/webhook", "T", "M", "#000");

        verifyNoInteractions(restTemplate);
    }

    @Test
    void sendTeamsMessage_nullUrl_doesNotCallRestTemplate() {
        service.sendTeamsMessage(null, "T", "M", "#000");

        verifyNoInteractions(restTemplate);
    }

    @Test
    void sendTeamsMessage_oldProdPrefixRefused() {
        // The old broad "https://prod-" prefix must be rejected — SSRF fix
        service.sendTeamsMessage("https://prod-evil.example.com/hook", "T", "M", "#000");

        verifyNoInteractions(restTemplate);
    }

    @Test
    void sendAlertToTeams_noChannels_doesNotPost() {
        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "TEAMS"))
                .thenReturn(List.of());

        service.sendAlertToTeams(user, rule, BigDecimal.valueOf(10));

        verifyNoInteractions(restTemplate);
    }

    @Test
    void sendAlertToTeams_withChannel_posts() {
        NotificationChannel ch = NotificationChannel.builder()
                .channelType("TEAMS")
                .teamsWebhookUrl(VALID_URL)
                .enabled(true)
                .build();

        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "TEAMS"))
                .thenReturn(List.of(ch));
        when(restTemplate.postForObject(eq(VALID_URL), any(), eq(String.class))).thenReturn("ok");

        service.sendAlertToTeams(user, rule, BigDecimal.valueOf(10));

        verify(restTemplate).postForObject(eq(VALID_URL), any(), eq(String.class));
    }

    @Test
    void sendAlertToTeams_channelWithNullUrl_doesNotPost() {
        NotificationChannel ch = NotificationChannel.builder()
                .channelType("TEAMS").teamsWebhookUrl(null).enabled(true).build();

        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "TEAMS"))
                .thenReturn(List.of(ch));

        service.sendAlertToTeams(user, rule, BigDecimal.valueOf(10));

        verifyNoInteractions(restTemplate);
    }

    @Test
    void sendReportNotificationToTeams_postsWhenChannelPresent() {
        NotificationChannel ch = NotificationChannel.builder()
                .channelType("TEAMS")
                .teamsWebhookUrl(VALID_URL)
                .enabled(true)
                .build();

        ReportExecution execution = ReportExecution.builder()
                .reportType("QUALITY_SUMMARY")
                .format("PDF")
                .build();
        execution.setId(UUID.randomUUID());

        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "TEAMS"))
                .thenReturn(List.of(ch));
        when(restTemplate.postForObject(eq(VALID_URL), any(), eq(String.class))).thenReturn("ok");

        service.sendReportNotificationToTeams(user, execution);

        verify(restTemplate).postForObject(eq(VALID_URL), any(), eq(String.class));
    }
}
