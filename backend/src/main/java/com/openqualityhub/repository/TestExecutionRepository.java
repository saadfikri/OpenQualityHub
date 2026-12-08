package com.openqualityhub.repository;

import com.openqualityhub.entity.TestExecution;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface TestExecutionRepository extends JpaRepository<TestExecution, UUID> {

    Page<TestExecution> findByTestIdentityIdOrderByExecutedAtDesc(UUID testIdentityId, Pageable pageable);

    Page<TestExecution> findByTestIdentityIdAndExecutedAtAfterOrderByExecutedAtDesc(
        UUID testIdentityId, Instant since, Pageable pageable);

    List<TestExecution> findByTestIdentityIdAndExecutedAtAfterOrderByExecutedAtDesc(
        UUID testIdentityId, Instant since);

    long countByTestRunId(UUID testRunId);

    @EntityGraph(attributePaths = {"testIdentity"})
    List<TestExecution> findByTestRunId(UUID testRunId);

    @Query("SELECT te.status, COUNT(te) FROM TestExecution te " +
           "WHERE te.testIdentity.id = :testIdentityId AND te.executedAt >= :since " +
           "GROUP BY te.status")
    List<Object[]> countByStatusSince(UUID testIdentityId, Instant since);

    @Query(value = "SELECT te.environment, COUNT(*) as total_runs, " +
           "SUM(CASE WHEN te.status = 'PASSED' THEN 1 ELSE 0 END) as passed_runs, " +
           "ROUND(100.0 * SUM(CASE WHEN te.status = 'PASSED' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 2) as pass_rate " +
           "FROM test_executions te " +
           "JOIN test_runs tr ON te.test_run_id = tr.id " +
           "WHERE tr.project_id = :projectId " +
           "AND te.executed_at >= :since " +
           "AND te.environment IS NOT NULL " +
           "GROUP BY te.environment ORDER BY pass_rate DESC", nativeQuery = true)
    List<Object[]> findPassRateByEnvironment(UUID projectId, Instant since);
}
