package com.openqualityhub.dto.response;

import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlertRuleResponse {

    UUID id;
    UUID projectId;
    String projectName;
    String ruleName;
    String metricType;
    String operator;
    BigDecimal threshold;
    List<String> notifyChannels;
    int cooldownMinutes;
    Instant lastTriggeredAt;
    boolean enabled;
    Instant createdAt;
}
