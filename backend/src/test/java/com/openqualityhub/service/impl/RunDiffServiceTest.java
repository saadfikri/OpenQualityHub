package com.openqualityhub.service.impl;

import com.openqualityhub.dto.response.RunDiffResponse;
import com.openqualityhub.entity.*;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.TestExecutionRepository;
import com.openqualityhub.repository.TestRunRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RunDiffServiceTest {

    @Mock
    private TestRunRepository testRunRepository;

    @Mock
    private TestExecutionRepository testExecutionRepository;

    @InjectMocks
    private RunDiffService runDiffService;

    private UUID projectId;
    private UUID currentRunId;
    private UUID baseRunId;
    private Project project;
    private TestRun currentRun;
    private TestRun baseRun;

    @BeforeEach
    void setUp() {
        projectId = UUID.randomUUID();
        currentRunId = UUID.randomUUID();
        baseRunId = UUID.randomUUID();

        project = Project.builder().name("Test Project").build();
        project.setId(projectId);

        currentRun = TestRun.builder().name("Current Run").project(project)
            .executedAt(Instant.parse("2025-11-29T10:00:00Z")).build();
        currentRun.setId(currentRunId);
        baseRun = TestRun.builder().name("Base Run").project(project)
            .executedAt(Instant.parse("2025-11-28T10:00:00Z")).build();
        baseRun.setId(baseRunId);
    }

    @Test
    void getDiff_detectsNewFailures() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));

        TestIdentity identity = buildIdentity("LoginTest", "login_suite", "com.app.LoginTest");
        TestExecution baseExec = buildExecution(identity, baseRun, "PASSED", 100L);
        TestExecution currentExec = buildExecution(identity, currentRun, "FAILED", 150L);
        currentExec.setErrorMessage("NullPointerException");

        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of(currentExec));
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of(baseExec));

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, baseRunId);

        assertEquals(1, diff.getSummary().getNewFailures());
        assertEquals(0, diff.getSummary().getRecovered());
        assertEquals("LoginTest", diff.getNewFailures().get(0).getTestName());
        assertEquals("PASSED", diff.getNewFailures().get(0).getPreviousStatus());
        assertEquals("FAILED", diff.getNewFailures().get(0).getCurrentStatus());
        assertEquals("NullPointerException", diff.getNewFailures().get(0).getErrorMessage());
    }

    @Test
    void getDiff_detectsRecovered() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));

        TestIdentity identity = buildIdentity("CheckoutTest", "checkout_suite", "com.app.CheckoutTest");
        TestExecution baseExec = buildExecution(identity, baseRun, "FAILED", 200L);
        TestExecution currentExec = buildExecution(identity, currentRun, "PASSED", 180L);

        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of(currentExec));
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of(baseExec));

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, baseRunId);

        assertEquals(1, diff.getSummary().getRecovered());
        assertEquals(0, diff.getSummary().getNewFailures());
        assertEquals("CheckoutTest", diff.getRecovered().get(0).getTestName());
    }

    @Test
    void getDiff_detectsStillFailing() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));

        TestIdentity identity = buildIdentity("PaymentTest", "pay_suite", "com.app.PaymentTest");
        TestExecution baseExec = buildExecution(identity, baseRun, "ERROR", 300L);
        TestExecution currentExec = buildExecution(identity, currentRun, "FAILED", 310L);

        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of(currentExec));
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of(baseExec));

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, baseRunId);

        assertEquals(1, diff.getSummary().getStillFailing());
        assertEquals("ERROR", diff.getStillFailing().get(0).getPreviousStatus());
        assertEquals("FAILED", diff.getStillFailing().get(0).getCurrentStatus());
    }

    @Test
    void getDiff_detectsFlakyRetries() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));

        TestIdentity identity = buildIdentity("FlakyTest", "flaky_suite", "com.app.FlakyTest");
        TestExecution baseExec = buildExecution(identity, baseRun, "PASSED", 100L);
        TestExecution currentExec = buildExecution(identity, currentRun, "PASSED", 120L);
        currentExec.setRetryCount(2);

        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of(currentExec));
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of(baseExec));

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, baseRunId);

        assertEquals(1, diff.getSummary().getFlakyRetries());
        assertEquals(0, diff.getSummary().getRecovered());
        assertEquals(2, diff.getFlakyRetries().get(0).getRetryCount());
    }

    @Test
    void getDiff_flakyRetryIsMutuallyExclusive() {
        // A test that was FAILED in base and PASSED with retryCount>0 in current
        // should appear in flakyRetries ONLY, not also in recovered
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));

        TestIdentity identity = buildIdentity("RecoveredFlaky", "suite", "com.app.RecoveredFlaky");
        TestExecution baseExec = buildExecution(identity, baseRun, "FAILED", 200L);
        TestExecution currentExec = buildExecution(identity, currentRun, "PASSED", 180L);
        currentExec.setRetryCount(1);

        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of(currentExec));
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of(baseExec));

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, baseRunId);

        assertEquals(1, diff.getSummary().getFlakyRetries());
        assertEquals(0, diff.getSummary().getRecovered());
        assertEquals(1, diff.getSummary().getTotalChanged());
    }

    @Test
    void getDiff_detectsNewTests() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));

        TestIdentity identity = buildIdentity("NewFeatureTest", "new_suite", "com.app.NewFeatureTest");
        TestExecution currentExec = buildExecution(identity, currentRun, "PASSED", 50L);

        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of(currentExec));
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of());

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, baseRunId);

        assertEquals(1, diff.getSummary().getNewTests());
        assertEquals("NewFeatureTest", diff.getNewTests().get(0).getTestName());
        assertNull(diff.getNewTests().get(0).getPreviousStatus());
    }

    @Test
    void getDiff_detectsRemovedTests() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));

        TestIdentity identity = buildIdentity("OldTest", "old_suite", "com.app.OldTest");
        TestExecution baseExec = buildExecution(identity, baseRun, "PASSED", 90L);

        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of());
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of(baseExec));

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, baseRunId);

        assertEquals(1, diff.getSummary().getRemovedTests());
        assertEquals("OldTest", diff.getRemovedTests().get(0).getTestName());
        assertNull(diff.getRemovedTests().get(0).getCurrentStatus());
    }

    @Test
    void getDiff_autoDetectsBaseRun() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findFirstByProjectIdAndDeletedFalseAndExecutedAtBeforeOrderByExecutedAtDesc(
                eq(projectId), eq(currentRun.getExecutedAt())))
            .thenReturn(Optional.of(baseRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));
        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of());
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of());

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, null);

        assertEquals(baseRunId.toString(), diff.getBaseRunId());
        assertEquals("Base Run", diff.getBaseRunName());
    }

    @Test
    void getDiff_throwsWhenNoPreviousRun() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findFirstByProjectIdAndDeletedFalseAndExecutedAtBeforeOrderByExecutedAtDesc(
                eq(projectId), any(Instant.class)))
            .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> runDiffService.getDiff(currentRunId, null));
    }

    @Test
    void getDiff_throwsWhenCurrentRunNotFound() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> runDiffService.getDiff(currentRunId, baseRunId));
    }

    @Test
    void getDiff_throwsWhenBaseRunNotFound() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> runDiffService.getDiff(currentRunId, baseRunId));
    }

    @Test
    void getDiff_throwsWhenCrossProjectComparison() {
        Project otherProject = Project.builder().name("Other Project").build();
        otherProject.setId(UUID.randomUUID());
        TestRun otherRun = TestRun.builder().name("Other Run").project(otherProject).build();
        otherRun.setId(baseRunId);

        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(otherRun));

        assertThrows(IllegalArgumentException.class, () -> runDiffService.getDiff(currentRunId, baseRunId));
    }

    @Test
    void getDiff_mixedScenario() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));

        TestIdentity id1 = buildIdentity("Test1", "suite", "com.Class1");
        TestIdentity id2 = buildIdentity("Test2", "suite", "com.Class2");
        TestIdentity id3 = buildIdentity("Test3", "suite", "com.Class3");
        TestIdentity id4 = buildIdentity("Test4", "suite", "com.Class4");

        TestExecution base1 = buildExecution(id1, baseRun, "PASSED", 100L);
        TestExecution curr1 = buildExecution(id1, currentRun, "FAILED", 110L);
        TestExecution base2 = buildExecution(id2, baseRun, "FAILED", 200L);
        TestExecution curr2 = buildExecution(id2, currentRun, "PASSED", 190L);
        TestExecution base3 = buildExecution(id3, baseRun, "PASSED", 50L);
        TestExecution curr4 = buildExecution(id4, currentRun, "PASSED", 60L);

        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of(curr1, curr2, curr4));
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of(base1, base2, base3));

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, baseRunId);

        assertEquals(1, diff.getSummary().getNewFailures());
        assertEquals(1, diff.getSummary().getRecovered());
        assertEquals(1, diff.getSummary().getNewTests());
        assertEquals(1, diff.getSummary().getRemovedTests());
        assertEquals(0, diff.getSummary().getStillFailing());
        assertEquals(0, diff.getSummary().getFlakyRetries());
        assertEquals(4, diff.getSummary().getTotalChanged());
    }

    @Test
    void getDiff_emptyRunsProduceEmptyDiff() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));
        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of());
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of());

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, baseRunId);

        assertEquals(0, diff.getSummary().getTotalChanged());
        assertTrue(diff.getNewFailures().isEmpty());
        assertTrue(diff.getRecovered().isEmpty());
        assertTrue(diff.getStillFailing().isEmpty());
        assertTrue(diff.getFlakyRetries().isEmpty());
        assertTrue(diff.getNewTests().isEmpty());
        assertTrue(diff.getRemovedTests().isEmpty());
    }

    @Test
    void getDiff_populatesFlakyScoreAndFailureCategory() {
        when(testRunRepository.findByIdAndDeletedFalse(currentRunId)).thenReturn(Optional.of(currentRun));
        when(testRunRepository.findByIdAndDeletedFalse(baseRunId)).thenReturn(Optional.of(baseRun));

        TestIdentity identity = buildIdentity("FlakyTest", "suite", "com.app.FlakyTest");
        identity.setFlakyScore(new BigDecimal("42.50"));
        identity.setFailureClassification(TestIdentity.FailureClassification.TEST_INSTABILITY);

        TestExecution baseExec = buildExecution(identity, baseRun, "PASSED", 100L);
        TestExecution currentExec = buildExecution(identity, currentRun, "FAILED", 120L);

        when(testExecutionRepository.findByTestRunId(currentRunId)).thenReturn(List.of(currentExec));
        when(testExecutionRepository.findByTestRunId(baseRunId)).thenReturn(List.of(baseExec));

        RunDiffResponse diff = runDiffService.getDiff(currentRunId, baseRunId);

        assertEquals(new BigDecimal("42.50"), diff.getNewFailures().get(0).getFlakyScore());
        assertEquals("TEST_INSTABILITY", diff.getNewFailures().get(0).getFailureCategory());
    }

    private TestIdentity buildIdentity(String testName, String suiteName, String className) {
        return TestIdentity.builder()
            .id(UUID.randomUUID())
            .project(project)
            .fingerprint(TestIdentityService.computeFingerprint(className, testName, suiteName))
            .testName(testName)
            .suiteName(suiteName)
            .className(className)
            .flakyScore(BigDecimal.ZERO)
            .failureClassification(TestIdentity.FailureClassification.UNKNOWN)
            .build();
    }

    private TestExecution buildExecution(TestIdentity identity, TestRun run, String status, Long durationMs) {
        return TestExecution.builder()
            .id(UUID.randomUUID())
            .testIdentity(identity)
            .testRun(run)
            .status(status)
            .durationMs(durationMs)
            .retryCount(0)
            .build();
    }
}
