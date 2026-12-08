package com.openqualityhub.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.Map;

@Entity
@Table(name = "dashboard_widgets")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DashboardWidget extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;

    @Column(name = "widget_type", nullable = false, length = 100)
    private String widgetType;

    @Column(name = "widget_title", length = 255)
    private String widgetTitle;

    @Column(columnDefinition = "jsonb")
    @JdbcTypeCode(SqlTypes.JSON)
    @Builder.Default
    private Map<String, Object> config = new java.util.HashMap<>();

    @Column(name = "grid_x", nullable = false)
    @Builder.Default
    private int gridX = 0;

    @Column(name = "grid_y", nullable = false)
    @Builder.Default
    private int gridY = 0;

    @Column(name = "grid_width", nullable = false)
    @Builder.Default
    private int gridWidth = 4;

    @Column(name = "grid_height", nullable = false)
    @Builder.Default
    private int gridHeight = 3;

    @Column(name = "is_visible", nullable = false)
    @Builder.Default
    private boolean visible = true;

    @Column(name = "display_order", nullable = false)
    @Builder.Default
    private int displayOrder = 0;

    @Column(name = "refresh_interval_sec", nullable = false)
    @Builder.Default
    private int refreshIntervalSec = 300;
}
