package com.openqualityhub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateAlertRuleRequest {

    @NotNull
    UUID projectId;

    @NotBlank
    String ruleName;

    @NotBlank
    String metricType; // PASS_RATE, FLAKY_COUNT, OPEN_REGRESSIONS, OPEN_DEFECTS

    @NotBlank
    String operator; // LT, GT, LTE, GTE

    @NotNull
    BigDecimal threshold;

    List<String> notifyChannels; // default ['EMAIL']

    Integer cooldownMinutes; // default 60
}
