package com.openqualityhub.service;

import com.openqualityhub.dto.request.CreateWidgetRequest;
import com.openqualityhub.dto.request.UpdateWidgetRequest;
import com.openqualityhub.dto.request.WidgetLayoutUpdate;
import com.openqualityhub.dto.response.DashboardWidgetResponse;

import java.util.List;
import java.util.UUID;

public interface DashboardWidgetService {

    List<DashboardWidgetResponse> getWidgets(UUID userId, UUID projectId);

    DashboardWidgetResponse createWidget(UUID userId, CreateWidgetRequest request);

    DashboardWidgetResponse updateWidget(UUID widgetId, UUID userId, UpdateWidgetRequest request);

    void updateLayout(UUID userId, List<WidgetLayoutUpdate> updates);

    void deleteWidget(UUID widgetId, UUID userId);
}
