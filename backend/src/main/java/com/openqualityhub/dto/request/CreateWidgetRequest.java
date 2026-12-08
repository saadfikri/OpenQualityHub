package com.openqualityhub.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateWidgetRequest {

    @NotBlank
    private String widgetType;

    private String widgetTitle;

    private UUID projectId;

    private Map<String, Object> config = new HashMap<>();

    private Integer gridX;
    private Integer gridY;
    private Integer gridWidth;
    private Integer gridHeight;
}
