package com.openqualityhub.dto.response;

import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AlertEventResponse {

    UUID id;
    UUID ruleId;
    String ruleName;
    UUID projectId;
    String projectName;
    String metricType;
    BigDecimal actualValue;
    BigDecimal threshold;
    String message;
    List<Map<String, String>> channelsNotified;
    Instant triggeredAt;
}
