package com.openqualityhub.service;

import com.openqualityhub.entity.AlertRule;
import com.openqualityhub.entity.ReportExecution;
import com.openqualityhub.entity.User;

import java.math.BigDecimal;

public interface EmailNotificationService {

    void sendAlertEmail(User user, AlertRule rule, BigDecimal actualValue);

    void sendReportEmail(User user, ReportExecution execution);

    void sendTestRunSummaryEmail(User user, String projectName, int passed, int failed, int skipped, String testRunName);
}
