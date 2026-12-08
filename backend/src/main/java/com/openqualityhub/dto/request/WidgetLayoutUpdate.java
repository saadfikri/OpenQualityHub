package com.openqualityhub.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WidgetLayoutUpdate {

    @NotNull
    private UUID widgetId;

    private int gridX;
    private int gridY;
    private int gridWidth;
    private int gridHeight;
    private boolean visible;
}
