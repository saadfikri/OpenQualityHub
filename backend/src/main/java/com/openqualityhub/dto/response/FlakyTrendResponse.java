package com.openqualityhub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FlakyTrendResponse {
    private UUID projectId;
    private String granularity;
    private int days;
    private long totalFlakyTests;
    private List<FlakyTrendDataPoint> dataPoints;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FlakyTrendDataPoint {
        private String date;
        private long flakyCount;
    }
}
