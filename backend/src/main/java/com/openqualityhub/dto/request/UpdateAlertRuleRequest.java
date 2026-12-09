package com.openqualityhub.dto.request;

import lombok.*;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateAlertRuleRequest {

    String ruleName;
    BigDecimal threshold;
    List<String> notifyChannels;
    Integer cooldownMinutes;
    Boolean enabled;
}
