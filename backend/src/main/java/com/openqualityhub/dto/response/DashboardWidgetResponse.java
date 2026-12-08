package com.openqualityhub.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardWidgetResponse {
    private UUID id;
    private String widgetType;
    private String widgetTitle;
    private UUID projectId;
    private String projectName;
    private Map<String, Object> config;
    private int gridX;
    private int gridY;
    private int gridWidth;
    private int gridHeight;
    private boolean visible;
    private int displayOrder;
    private int refreshIntervalSec;
    private Instant createdAt;
}
