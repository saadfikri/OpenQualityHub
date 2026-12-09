package com.openqualityhub.repository;

import com.openqualityhub.entity.AlertEvent;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.UUID;

public interface AlertEventRepository extends JpaRepository<AlertEvent, UUID> {

    @EntityGraph(attributePaths = {"rule", "project"})
    Page<AlertEvent> findByRuleIdAndDeletedFalseOrderByTriggeredAtDesc(UUID ruleId, Pageable pageable);

    @EntityGraph(attributePaths = {"rule", "project"})
    Page<AlertEvent> findByProjectIdAndDeletedFalseOrderByTriggeredAtDesc(UUID projectId, Pageable pageable);

    long countByProjectIdAndTriggeredAtAfterAndDeletedFalse(UUID projectId, Instant since);
}
