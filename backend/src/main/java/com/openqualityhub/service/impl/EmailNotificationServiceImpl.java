package com.openqualityhub.service.impl;

import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.NotificationChannel;
import com.openqualityhub.entity.ReportExecution;
import com.openqualityhub.entity.User;
import com.openqualityhub.repository.NotificationChannelRepository;
import com.openqualityhub.service.EmailNotificationService;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import jakarta.mail.util.ByteArrayDataSource;
import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailNotificationServiceImpl implements EmailNotificationService {

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;
    private final NotificationChannelRepository channelRepository;

    @Value("${app.notifications.from-email:noreply@openqualityhub.org}")
    private String fromEmail;

    @Value("${app.notifications.from-name:Open Quality Hub}")
    private String fromName;

    @Override
    @Async("notificationExecutor")
    @Retryable(maxAttempts = 3, backoff = @Backoff(delay = 2000, multiplier = 2.0))
    public void sendAlertEmail(User user, AlertRule rule, BigDecimal actualValue) {
        List<NotificationChannel> channels = channelRepository
                .findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "EMAIL");

        if (channels.isEmpty()) return;

        for (NotificationChannel channel : channels) {
            if (channel.getEmailAddress() == null) continue;
            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
                helper.setFrom(new InternetAddress(fromEmail, fromName));
                helper.setTo(channel.getEmailAddress());
                helper.setSubject("[OQH Alert] " + rule.getRuleName() + " \u2014 " + rule.getProject().getName());

                Context ctx = new Context();
                ctx.setVariable("userName", user.getFirstName() != null ? user.getFirstName() : user.getEmail());
                ctx.setVariable("ruleName", rule.getRuleName());
                ctx.setVariable("projectName", rule.getProject().getName());
                ctx.setVariable("metricType", rule.getMetricType());
                ctx.setVariable("operator", rule.getOperator());
                ctx.setVariable("threshold", rule.getThreshold());
                ctx.setVariable("actualValue", actualValue);

                String html = templateEngine.process("email/alert", ctx);
                helper.setText(html, true);
                mailSender.send(message);
            } catch (Exception e) {
                log.error("Failed to send alert email to {}: {}", channel.getEmailAddress(), e.getMessage());
                throw new RuntimeException("Email send failed", e);
            }
        }
    }

    @Override
    @Async("notificationExecutor")
    @Retryable(maxAttempts = 3, backoff = @Backoff(delay = 2000, multiplier = 2.0))
    public void sendReportEmail(User user, ReportExecution execution) {
        List<NotificationChannel> channels = channelRepository
                .findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "EMAIL");

        if (channels.isEmpty()) return;

        for (NotificationChannel channel : channels) {
            if (channel.getEmailAddress() == null) continue;
            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
                helper.setFrom(new InternetAddress(fromEmail, fromName));
                helper.setTo(channel.getEmailAddress());
                helper.setSubject("[OQH Report] " + execution.getReportType() + " \u2014 " +
                        (execution.getGeneratedAt() != null ? execution.getGeneratedAt().toString().substring(0, 10) : ""));

                Context ctx = new Context();
                ctx.setVariable("userName", user.getFirstName() != null ? user.getFirstName() : user.getEmail());
                ctx.setVariable("reportType", execution.getReportType());
                ctx.setVariable("format", execution.getFormat());
                ctx.setVariable("generatedAt", execution.getGeneratedAt());

                String html = templateEngine.process("email/report", ctx);
                helper.setText(html, true);

                if (execution.getReportData() != null && "PDF".equals(execution.getFormat())) {
                    helper.addAttachment(
                            execution.getFileName() != null ? execution.getFileName() : "report.pdf",
                            new ByteArrayDataSource(execution.getReportData(), "application/pdf")
                    );
                }
                mailSender.send(message);
            } catch (Exception e) {
                log.error("Failed to send report email: {}", e.getMessage());
                throw new RuntimeException("Email send failed", e);
            }
        }
    }

    @Override
    @Async("notificationExecutor")
    @Retryable(maxAttempts = 3, backoff = @Backoff(delay = 2000, multiplier = 2.0))
    public void sendTestRunSummaryEmail(User user, String projectName, int passed, int failed, int skipped, String testRunName) {
        List<NotificationChannel> channels = channelRepository
                .findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(user.getId(), "EMAIL");

        if (channels.isEmpty()) return;

        for (NotificationChannel channel : channels) {
            if (channel.getEmailAddress() == null) continue;
            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
                helper.setFrom(new InternetAddress(fromEmail, fromName));
                helper.setTo(channel.getEmailAddress());
                helper.setSubject("[OQH] Test run complete \u2014 " + testRunName);

                Context ctx = new Context();
                ctx.setVariable("userName", user.getFirstName() != null ? user.getFirstName() : user.getEmail());
                ctx.setVariable("testRunName", testRunName);
                ctx.setVariable("projectName", projectName);
                ctx.setVariable("passed", passed);
                ctx.setVariable("failed", failed);
                ctx.setVariable("skipped", skipped);
                ctx.setVariable("total", passed + failed + skipped);
                ctx.setVariable("passRate", (passed + failed + skipped) > 0
                        ? Math.round(100.0 * passed / (passed + failed + skipped)) : 0);

                String html = templateEngine.process("email/test-summary", ctx);
                helper.setText(html, true);
                mailSender.send(message);
            } catch (Exception e) {
                log.error("Failed to send test run summary email: {}", e.getMessage());
                throw new RuntimeException("Email send failed", e);
            }
        }
    }
}
