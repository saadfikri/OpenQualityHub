package com.openqualityhub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EnvironmentComparisonResponse {
    private UUID projectId;
    private int days;
    private List<EnvironmentMetrics> environments;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class EnvironmentMetrics {
        private String environment;
        private long totalRuns;
        private long passedRuns;
        private BigDecimal passRate;
    }
}
