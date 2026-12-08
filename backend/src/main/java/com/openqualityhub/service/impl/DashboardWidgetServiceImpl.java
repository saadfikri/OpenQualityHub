package com.openqualityhub.service.impl;

import com.openqualityhub.dto.request.CreateWidgetRequest;
import com.openqualityhub.dto.request.UpdateWidgetRequest;
import com.openqualityhub.dto.request.WidgetLayoutUpdate;
import com.openqualityhub.dto.response.DashboardWidgetResponse;
import com.openqualityhub.entity.DashboardWidget;
import com.openqualityhub.entity.Project;
import com.openqualityhub.entity.User;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.DashboardWidgetRepository;
import com.openqualityhub.repository.ProjectRepository;
import com.openqualityhub.repository.UserRepository;
import com.openqualityhub.service.DashboardWidgetService;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DashboardWidgetServiceImpl implements DashboardWidgetService {

    private final DashboardWidgetRepository widgetRepository;
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;

    @Override
    @Cacheable(value = "dashboard-widgets", key = "#userId + '-' + #projectId")
    public List<DashboardWidgetResponse> getWidgets(UUID userId, UUID projectId) {
        List<DashboardWidget> widgets = projectId != null
                ? widgetRepository.findByUserIdAndProjectIdAndDeletedFalseOrderByDisplayOrderAsc(userId, projectId)
                : widgetRepository.findByUserIdAndDeletedFalseOrderByDisplayOrderAsc(userId);

        return widgets.stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    @CacheEvict(value = "dashboard-widgets", allEntries = true)
    public DashboardWidgetResponse createWidget(UUID userId, CreateWidgetRequest request) {
        User user = userRepository.findByIdAndDeletedFalse(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        Project project = null;
        if (request.getProjectId() != null) {
            project = projectRepository.findByIdAndDeletedFalse(request.getProjectId())
                    .orElseThrow(() -> new ResourceNotFoundException("Project", request.getProjectId()));
        }

        int displayOrder = widgetRepository.countByUserIdAndDeletedFalse(userId);

        DashboardWidget widget = DashboardWidget.builder()
                .user(user)
                .project(project)
                .widgetType(request.getWidgetType())
                .widgetTitle(request.getWidgetTitle())
                .config(request.getConfig() != null ? request.getConfig() : new HashMap<>())
                .gridX(request.getGridX() != null ? request.getGridX() : 0)
                .gridY(request.getGridY() != null ? request.getGridY() : 0)
                .gridWidth(request.getGridWidth() != null ? request.getGridWidth() : 4)
                .gridHeight(request.getGridHeight() != null ? request.getGridHeight() : 3)
                .displayOrder(displayOrder)
                .build();

        return toResponse(widgetRepository.save(widget));
    }

    @Override
    @Transactional
    @CacheEvict(value = "dashboard-widgets", allEntries = true)
    public DashboardWidgetResponse updateWidget(UUID widgetId, UUID userId, UpdateWidgetRequest request) {
        DashboardWidget widget = widgetRepository.findByIdAndUserIdAndDeletedFalse(widgetId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("DashboardWidget", widgetId));

        if (request.getWidgetTitle() != null) {
            widget.setWidgetTitle(request.getWidgetTitle());
        }
        if (request.getConfig() != null) {
            widget.setConfig(request.getConfig());
        }
        if (request.getVisible() != null) {
            widget.setVisible(request.getVisible());
        }

        return toResponse(widgetRepository.save(widget));
    }

    @Override
    @Transactional
    @CacheEvict(value = "dashboard-widgets", allEntries = true)
    public void updateLayout(UUID userId, List<WidgetLayoutUpdate> updates) {
        for (WidgetLayoutUpdate update : updates) {
            widgetRepository.findByIdAndUserIdAndDeletedFalse(update.getWidgetId(), userId)
                    .ifPresent(widget -> {
                        widget.setGridX(update.getGridX());
                        widget.setGridY(update.getGridY());
                        widget.setGridWidth(update.getGridWidth());
                        widget.setGridHeight(update.getGridHeight());
                        widget.setVisible(update.isVisible());
                        widgetRepository.save(widget);
                    });
        }
    }

    @Override
    @Transactional
    @CacheEvict(value = "dashboard-widgets", allEntries = true)
    public void deleteWidget(UUID widgetId, UUID userId) {
        DashboardWidget widget = widgetRepository.findByIdAndUserIdAndDeletedFalse(widgetId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("DashboardWidget", widgetId));
        widget.setDeleted(true);
        widgetRepository.save(widget);
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private DashboardWidgetResponse toResponse(DashboardWidget widget) {
        return DashboardWidgetResponse.builder()
                .id(widget.getId())
                .widgetType(widget.getWidgetType())
                .widgetTitle(widget.getWidgetTitle())
                .projectId(widget.getProject() != null ? widget.getProject().getId() : null)
                .projectName(widget.getProject() != null ? widget.getProject().getName() : null)
                .config(widget.getConfig())
                .gridX(widget.getGridX())
                .gridY(widget.getGridY())
                .gridWidth(widget.getGridWidth())
                .gridHeight(widget.getGridHeight())
                .visible(widget.isVisible())
                .displayOrder(widget.getDisplayOrder())
                .refreshIntervalSec(widget.getRefreshIntervalSec())
                .createdAt(widget.getCreatedAt())
                .build();
    }
}
