package com.openqualityhub.repository;

import com.openqualityhub.entity.ReportExecution;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface ReportExecutionRepository extends JpaRepository<ReportExecution, UUID> {

    @EntityGraph(attributePaths = {"user", "project"})
    Page<ReportExecution> findByUserIdAndDeletedFalseOrderByCreatedAtDesc(UUID userId, Pageable pageable);

    Optional<ReportExecution> findByIdAndUserIdAndDeletedFalse(UUID id, UUID userId);

    @EntityGraph(attributePaths = {"user", "project"})
    Page<ReportExecution> findByScheduledReportIdAndDeletedFalseOrderByCreatedAtDesc(UUID scheduledReportId, Pageable pageable);
}
