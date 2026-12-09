package com.openqualityhub.repository;

import com.openqualityhub.entity.ScheduledReport;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ScheduledReportRepository extends JpaRepository<ScheduledReport, UUID> {

    @EntityGraph(attributePaths = {"user", "project"})
    Page<ScheduledReport> findByUserIdAndDeletedFalseOrderByCreatedAtDesc(UUID userId, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "project"})
    Optional<ScheduledReport> findByIdAndUserIdAndDeletedFalse(UUID id, UUID userId);

    List<ScheduledReport> findByNextRunAtBeforeAndEnabledTrueAndDeletedFalse(Instant now);
}
