package com.openqualityhub.dto.request;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateWidgetRequest {
    private String widgetTitle;
    private Map<String, Object> config;
    private Boolean visible;
}
