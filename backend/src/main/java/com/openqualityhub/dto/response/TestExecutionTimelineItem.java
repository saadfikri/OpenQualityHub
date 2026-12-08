package com.openqualityhub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TestExecutionTimelineItem {
    private UUID id;
    private String status;
    private Long durationMs;
    private String environment;
    private String branch;
    private String commitSha;
    private String errorMessage;
    private int retryCount;
    private Instant executedAt;
    private String testRunName;
    private UUID testRunId;
}
