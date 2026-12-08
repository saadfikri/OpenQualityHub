package com.openqualityhub.repository;

import com.openqualityhub.entity.DashboardWidget;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DashboardWidgetRepository extends JpaRepository<DashboardWidget, UUID> {

    @EntityGraph(attributePaths = {"project"})
    List<DashboardWidget> findByUserIdAndDeletedFalseOrderByDisplayOrderAsc(UUID userId);

    @EntityGraph(attributePaths = {"project"})
    List<DashboardWidget> findByUserIdAndProjectIdAndDeletedFalseOrderByDisplayOrderAsc(UUID userId, UUID projectId);

    Optional<DashboardWidget> findByIdAndUserIdAndDeletedFalse(UUID id, UUID userId);

    int countByUserIdAndDeletedFalse(UUID userId);
}
