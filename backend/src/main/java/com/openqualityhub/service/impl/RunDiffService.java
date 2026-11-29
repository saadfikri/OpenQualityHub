package com.openqualityhub.service.impl;

import com.openqualityhub.dto.response.RunDiffResponse;
import com.openqualityhub.dto.response.RunDiffResponse.DiffSummary;
import com.openqualityhub.dto.response.RunDiffResponse.TestDiff;
import com.openqualityhub.entity.TestExecution;
import com.openqualityhub.entity.TestIdentity;
import com.openqualityhub.entity.TestRun;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.TestExecutionRepository;
import com.openqualityhub.repository.TestRunRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RunDiffService {

    private static final Set<String> FAILURE_STATUSES = Set.of("FAILED", "ERROR");

    private final TestRunRepository testRunRepository;
    private final TestExecutionRepository testExecutionRepository;

    public RunDiffResponse getDiff(UUID currentRunId, UUID baseRunId) {
        TestRun currentRun = testRunRepository.findByIdAndDeletedFalse(currentRunId)
                .orElseThrow(() -> new ResourceNotFoundException("TestRun", currentRunId));

        if (baseRunId == null) {
            TestRun previousRun = testRunRepository
                    .findFirstByProjectIdAndDeletedFalseAndExecutedAtBeforeOrderByExecutedAtDesc(
                            currentRun.getProject().getId(), currentRun.getExecutedAt())
                    .orElseThrow(() -> new IllegalArgumentException("No previous run found for comparison"));
            baseRunId = previousRun.getId();
        }

        final UUID resolvedBaseRunId = baseRunId;
        TestRun baseRun = testRunRepository.findByIdAndDeletedFalse(resolvedBaseRunId)
                .orElseThrow(() -> new ResourceNotFoundException("TestRun", resolvedBaseRunId));

        if (!currentRun.getProject().getId().equals(baseRun.getProject().getId())) {
            throw new IllegalArgumentException("Cannot compare runs from different projects");
        }

        List<TestExecution> currentExecutions = testExecutionRepository.findByTestRunId(currentRunId);
        List<TestExecution> baseExecutions = testExecutionRepository.findByTestRunId(resolvedBaseRunId);

        Map<String, TestExecution> currentMap = new LinkedHashMap<>();
        for (TestExecution te : currentExecutions) {
            String key = te.getTestIdentity().getId().toString();
            currentMap.merge(key, te, (existing, incoming) ->
                    incoming.getExecutedAt().isAfter(existing.getExecutedAt()) ? incoming : existing);
        }

        Map<String, TestExecution> baseMap = new LinkedHashMap<>();
        for (TestExecution te : baseExecutions) {
            String key = te.getTestIdentity().getId().toString();
            baseMap.merge(key, te, (existing, incoming) ->
                    incoming.getExecutedAt().isAfter(existing.getExecutedAt()) ? incoming : existing);
        }

        List<TestDiff> newFailures = new ArrayList<>();
        List<TestDiff> recovered = new ArrayList<>();
        List<TestDiff> stillFailing = new ArrayList<>();
        List<TestDiff> flakyRetries = new ArrayList<>();
        List<TestDiff> newTests = new ArrayList<>();
        List<TestDiff> removedTests = new ArrayList<>();

        for (Map.Entry<String, TestExecution> entry : currentMap.entrySet()) {
            String identityId = entry.getKey();
            TestExecution current = entry.getValue();
            String currentStatus = current.getStatus();
            TestIdentity identity = current.getTestIdentity();

            // Flaky retries: failed then passed on retry within same run (mutually exclusive)
            if (current.getRetryCount() > 0 && "PASSED".equals(currentStatus)) {
                flakyRetries.add(buildDiff(identity, baseMap.get(identityId), current));
            } else if (baseMap.containsKey(identityId)) {
                TestExecution base = baseMap.get(identityId);
                String baseStatus = base.getStatus();

                if (!FAILURE_STATUSES.contains(baseStatus) && FAILURE_STATUSES.contains(currentStatus)) {
                    newFailures.add(buildDiff(identity, base, current));
                } else if (FAILURE_STATUSES.contains(baseStatus) && "PASSED".equals(currentStatus)) {
                    recovered.add(buildDiff(identity, base, current));
                } else if (FAILURE_STATUSES.contains(baseStatus) && FAILURE_STATUSES.contains(currentStatus)) {
                    stillFailing.add(buildDiff(identity, base, current));
                }
            } else {
                newTests.add(buildDiff(identity, null, current));
            }
        }

        for (Map.Entry<String, TestExecution> entry : baseMap.entrySet()) {
            if (!currentMap.containsKey(entry.getKey())) {
                TestExecution base = entry.getValue();
                removedTests.add(buildDiff(base.getTestIdentity(), base, null));
            }
        }

        int totalChanged = newFailures.size() + recovered.size() + stillFailing.size()
                + flakyRetries.size() + newTests.size() + removedTests.size();

        DiffSummary summary = DiffSummary.builder()
                .newFailures(newFailures.size())
                .recovered(recovered.size())
                .stillFailing(stillFailing.size())
                .flakyRetries(flakyRetries.size())
                .newTests(newTests.size())
                .removedTests(removedTests.size())
                .totalChanged(totalChanged)
                .build();

        log.debug("Run diff computed: currentRun={}, baseRun={}, totalChanged={}",
                currentRunId, resolvedBaseRunId, totalChanged);

        return RunDiffResponse.builder()
                .currentRunId(currentRunId.toString())
                .currentRunName(currentRun.getName())
                .baseRunId(resolvedBaseRunId.toString())
                .baseRunName(baseRun.getName())
                .summary(summary)
                .newFailures(newFailures)
                .recovered(recovered)
                .stillFailing(stillFailing)
                .flakyRetries(flakyRetries)
                .newTests(newTests)
                .removedTests(removedTests)
                .build();
    }

    private TestDiff buildDiff(TestIdentity identity, TestExecution base, TestExecution current) {
        return TestDiff.builder()
                .testName(identity.getTestName())
                .suiteName(identity.getSuiteName())
                .className(identity.getClassName())
                .fingerprint(identity.getFingerprint())
                .previousStatus(base != null ? base.getStatus() : null)
                .currentStatus(current != null ? current.getStatus() : null)
                .previousDurationMs(base != null ? base.getDurationMs() : null)
                .currentDurationMs(current != null ? current.getDurationMs() : null)
                .errorMessage(current != null ? current.getErrorMessage() : null)
                .retryCount(current != null ? current.getRetryCount() : 0)
                .flakyScore(identity.getFlakyScore())
                .failureCategory(identity.getFailureClassification() != null
                        ? identity.getFailureClassification().name() : null)
                .build();
    }
}
