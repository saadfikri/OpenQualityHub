package com.openqualityhub.repository;

import com.openqualityhub.entity.AlertRule;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AlertRuleRepository extends JpaRepository<AlertRule, UUID> {

    @EntityGraph(attributePaths = {"user", "project"})
    Page<AlertRule> findByUserIdAndDeletedFalseOrderByCreatedAtDesc(UUID userId, Pageable pageable);

    @EntityGraph(attributePaths = {"user", "project"})
    List<AlertRule> findByProjectIdAndEnabledTrueAndDeletedFalse(UUID projectId);

    @EntityGraph(attributePaths = {"user", "project"})
    Optional<AlertRule> findByIdAndUserIdAndDeletedFalse(UUID id, UUID userId);

    @Query("SELECT DISTINCT ar.project.id FROM AlertRule ar WHERE ar.enabled = true AND ar.deleted = false")
    List<UUID> findDistinctProjectIdsWithEnabledRules();
}
