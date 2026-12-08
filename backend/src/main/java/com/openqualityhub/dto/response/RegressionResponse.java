package com.openqualityhub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RegressionResponse {
    private UUID id;
    private UUID testIdentityId;
    private String testName;
    private String className;
    private UUID projectId;
    private String regressionType;
    private Long baselineMs;
    private Long currentMs;
    private BigDecimal deviationPercent;
    private int consecutiveSlowRuns;
    private String status;
    private Instant detectedAt;
    private Instant resolvedAt;
}
