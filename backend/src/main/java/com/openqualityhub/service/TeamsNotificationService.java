package com.openqualityhub.service;

import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.ReportExecution;
import com.openqualityhub.entity.User;

import java.math.BigDecimal;

public interface TeamsNotificationService {

    void sendTeamsMessage(String webhookUrl, String title, String message, String themeColor);

    void sendAlertToTeams(User user, AlertRule rule, BigDecimal actualValue);

    void sendReportNotificationToTeams(User user, ReportExecution execution);
}
