package com.openqualityhub.repository;

import com.openqualityhub.entity.TestDurationRegression;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TestDurationRegressionRepository extends JpaRepository<TestDurationRegression, UUID> {

    @EntityGraph(attributePaths = {"testIdentity", "project"})
    Page<TestDurationRegression> findByProjectIdAndDeletedFalseOrderByDetectedAtDesc(UUID projectId, Pageable pageable);

    @EntityGraph(attributePaths = {"testIdentity", "project"})
    Page<TestDurationRegression> findByProjectIdAndStatusAndDeletedFalseOrderByDetectedAtDesc(
            UUID projectId, String status, Pageable pageable);

    @Query("SELECT r FROM TestDurationRegression r " +
           "WHERE r.testIdentity.id = :testIdentityId AND r.deleted = false " +
           "ORDER BY r.detectedAt DESC")
    List<TestDurationRegression> findByTestIdentityIdAndDeletedFalse(UUID testIdentityId, Pageable pageable);

    Optional<TestDurationRegression> findByTestIdentityIdAndStatusAndDeletedFalse(UUID testIdentityId, String status);

    @EntityGraph(attributePaths = {"testIdentity", "project"})
    @Query("SELECT r FROM TestDurationRegression r " +
           "WHERE r.project.id = :projectId AND r.detectedAt >= :since AND r.deleted = false " +
           "ORDER BY r.detectedAt DESC")
    Page<TestDurationRegression> findByProjectIdAndPeriod(UUID projectId, Instant since, Pageable pageable);

    @EntityGraph(attributePaths = {"testIdentity", "project"})
    @Query("SELECT r FROM TestDurationRegression r " +
           "WHERE r.project.id = :projectId AND r.status = :status " +
           "AND r.detectedAt >= :since AND r.deleted = false " +
           "ORDER BY r.detectedAt DESC")
    Page<TestDurationRegression> findByProjectIdAndStatusAndPeriod(
            UUID projectId, String status, Instant since, Pageable pageable);
}
