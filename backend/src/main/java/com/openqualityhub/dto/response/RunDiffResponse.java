package com.openqualityhub.dto.response;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
public class RunDiffResponse {
    private String currentRunId;
    private String currentRunName;
    private String baseRunId;
    private String baseRunName;
    private DiffSummary summary;
    private List<TestDiff> newFailures;
    private List<TestDiff> recovered;
    private List<TestDiff> stillFailing;
    private List<TestDiff> flakyRetries;
    private List<TestDiff> newTests;
    private List<TestDiff> removedTests;

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class DiffSummary {
        private int newFailures;
        private int recovered;
        private int stillFailing;
        private int flakyRetries;
        private int newTests;
        private int removedTests;
        private int totalChanged;
    }

    @Data @Builder @NoArgsConstructor @AllArgsConstructor
    public static class TestDiff {
        private String testName;
        private String suiteName;
        private String className;
        private String fingerprint;
        private String previousStatus;
        private String currentStatus;
        private Long previousDurationMs;
        private Long currentDurationMs;
        private String errorMessage;
        private int retryCount;
        private BigDecimal flakyScore;
        private String failureCategory;
    }
}
