package com.openqualityhub.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "dashboard_layouts")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DashboardLayout extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id")
    private Project project;

    @Column(name = "layout_name", nullable = false, length = 255)
    private String layoutName;

    @Column(name = "layout_config", columnDefinition = "jsonb")
    @JdbcTypeCode(SqlTypes.JSON)
    @Builder.Default
    private List<Map<String, Object>> layoutConfig = new java.util.ArrayList<>();

    @Column(name = "is_default", nullable = false)
    @Builder.Default
    private boolean isDefault = false;
}
