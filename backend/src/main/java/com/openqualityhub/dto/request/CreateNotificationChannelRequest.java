package com.openqualityhub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateNotificationChannelRequest {

    @NotBlank
    String channelType; // EMAIL, SLACK, TEAMS

    String emailAddress;

    @Size(max = 500)
    String slackWebhookUrl;

    @Size(max = 500)
    String teamsWebhookUrl;

    List<String> eventTypes; // TEST_RUN_COMPLETED, ALERT_TRIGGERED, RELEASE_GATE_FAILED, SLA_BREACH, REPORT_READY
}
