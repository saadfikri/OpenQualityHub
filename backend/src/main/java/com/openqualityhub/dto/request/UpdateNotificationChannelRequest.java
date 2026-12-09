package com.openqualityhub.dto.request;

import lombok.*;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateNotificationChannelRequest {

    Boolean enabled;
    List<String> eventTypes;
    String emailAddress;
    String slackWebhookUrl;
    String teamsWebhookUrl;
}
