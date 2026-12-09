package com.openqualityhub.dto.response;

import lombok.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationChannelResponse {

    UUID id;
    String channelType;
    String emailAddress;
    String slackWebhookUrl;   // masked: only last 8 chars shown
    String teamsWebhookUrl;   // masked: only last 8 chars shown
    List<String> eventTypes;
    boolean enabled;
    Instant createdAt;
}
