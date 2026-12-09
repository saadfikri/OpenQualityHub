package com.openqualityhub.service.impl;

import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.NotificationChannel;
import com.openqualityhub.entity.Project;
import com.openqualityhub.entity.User;
import com.openqualityhub.repository.NotificationChannelRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.javamail.JavaMailSender;
import org.thymeleaf.TemplateEngine;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmailNotificationServiceImplTest {

    @Mock private TemplateEngine templateEngine;
    @Mock private NotificationChannelRepository channelRepository;
    // mailSender intentionally NOT injected — tests null-check path

    @InjectMocks
    private EmailNotificationServiceImpl service;

    private User user;
    private AlertRule rule;
    private Project project;

    @BeforeEach
    void setUp() {
        user = User.builder().email("user@test.com").firstName("Alice").build();
        user.setId(UUID.randomUUID());

        project = Project.builder().name("Demo").build();
        project.setId(UUID.randomUUID());

        rule = AlertRule.builder()
                .user(user)
                .project(project)
                .ruleName("Pass rate alert")
                .metricType("PASS_RATE")
                .operator("LT")
                .threshold(BigDecimal.valueOf(80))
                .build();
        rule.setId(UUID.randomUUID());
    }

    @Test
    void sendAlertEmail_nullMailSender_logsAndReturns() {
        // mailSender is null (not injected) — service must gracefully skip
        service.sendAlertEmail(user, rule, BigDecimal.valueOf(70));

        // Should not query channels when SMTP is not configured
        verifyNoInteractions(channelRepository);
    }

    @Test
    void sendAlertEmail_noChannels_returnsEarly() throws Exception {
        // Inject a real mailSender mock via reflection to test channel-lookup path
        JavaMailSender mailSender = mock(JavaMailSender.class);
        java.lang.reflect.Field f = EmailNotificationServiceImpl.class.getDeclaredField("mailSender");
        f.setAccessible(true);
        f.set(service, mailSender);

        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "EMAIL"))
                .thenReturn(List.of());

        service.sendAlertEmail(user, rule, BigDecimal.valueOf(70));

        verify(channelRepository).findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "EMAIL");
        verifyNoInteractions(mailSender);
    }

    @Test
    void sendReportEmail_nullMailSender_logsAndReturns() {
        // mailSender is null — should skip without touching channelRepository
        com.openqualityhub.entity.ReportExecution execution =
                com.openqualityhub.entity.ReportExecution.builder()
                        .reportType("QUALITY_SUMMARY")
                        .format("PDF")
                        .build();
        execution.setId(UUID.randomUUID());

        service.sendReportEmail(user, execution);

        verifyNoInteractions(channelRepository);
    }

    @Test
    void sendTestRunSummaryEmail_nullMailSender_logsAndReturns() {
        service.sendTestRunSummaryEmail(user, "Demo", 10, 2, 1, "Run #1");

        verifyNoInteractions(channelRepository);
    }

    @Test
    void sendTestRunSummaryEmail_noChannels_doesNotSend() throws Exception {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        java.lang.reflect.Field f = EmailNotificationServiceImpl.class.getDeclaredField("mailSender");
        f.setAccessible(true);
        f.set(service, mailSender);

        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "EMAIL"))
                .thenReturn(List.of());

        service.sendTestRunSummaryEmail(user, "Demo", 10, 2, 1, "Run #1");

        verifyNoInteractions(mailSender);
    }

    @Test
    void sendAlertEmail_channelWithNullAddress_skips() throws Exception {
        JavaMailSender mailSender = mock(JavaMailSender.class);
        java.lang.reflect.Field f = EmailNotificationServiceImpl.class.getDeclaredField("mailSender");
        f.setAccessible(true);
        f.set(service, mailSender);

        NotificationChannel ch = NotificationChannel.builder()
                .channelType("EMAIL")
                .emailAddress(null)
                .enabled(true)
                .build();

        when(channelRepository.findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "EMAIL"))
                .thenReturn(List.of(ch));

        service.sendAlertEmail(user, rule, BigDecimal.valueOf(70));

        verifyNoInteractions(mailSender);
    }
}
