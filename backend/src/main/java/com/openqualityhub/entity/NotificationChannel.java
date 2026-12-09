package com.openqualityhub.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "notification_channels")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class NotificationChannel extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "channel_type", nullable = false, length = 20)
    private String channelType;

    @Column(name = "email_address", length = 255)
    private String emailAddress;

    @Column(name = "slack_webhook_url", length = 500)
    private String slackWebhookUrl;

    @Column(name = "teams_webhook_url", length = 500)
    private String teamsWebhookUrl;

    @Column(columnDefinition = "jsonb")
    @JdbcTypeCode(SqlTypes.JSON)
    @Builder.Default
    private List<String> eventTypes = new ArrayList<>();

    @Column(name = "enabled", nullable = false)
    @Builder.Default
    private boolean enabled = true;
}
