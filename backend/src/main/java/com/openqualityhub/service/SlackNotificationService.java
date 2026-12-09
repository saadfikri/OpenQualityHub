package com.openqualityhub.service;

import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.ReportExecution;
import com.openqualityhub.entity.User;

import java.math.BigDecimal;

public interface SlackNotificationService {

    void sendSlackMessage(String webhookUrl, String title, String message, String color);

    void sendAlertToSlack(User user, AlertRule rule, BigDecimal actualValue);

    void sendReportNotificationToSlack(User user, ReportExecution execution);
}
