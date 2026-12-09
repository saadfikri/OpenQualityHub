package com.openqualityhub.service.impl;

import com.openqualityhub.dto.request.CreateNotificationChannelRequest;
import com.openqualityhub.dto.request.UpdateNotificationChannelRequest;
import com.openqualityhub.dto.response.NotificationChannelResponse;
import com.openqualityhub.entity.NotificationChannel;
import com.openqualityhub.entity.User;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.NotificationChannelRepository;
import com.openqualityhub.repository.UserRepository;
import com.openqualityhub.service.NotificationChannelService;
import com.openqualityhub.service.SlackNotificationService;
import com.openqualityhub.service.TeamsNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class NotificationChannelServiceImpl implements NotificationChannelService {

    private final NotificationChannelRepository channelRepository;
    private final UserRepository userRepository;
    private final SlackNotificationService slackNotificationService;
    private final TeamsNotificationService teamsNotificationService;

    @Override
    public List<NotificationChannelResponse> getChannels(UUID userId) {
        return channelRepository.findByUserIdAndDeletedFalseOrderByCreatedAtAsc(userId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public NotificationChannelResponse createChannel(UUID userId, CreateNotificationChannelRequest request) {
        User user = userRepository.findByIdAndDeletedFalse(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));

        validateWebhookUrl(request.getChannelType(), request.getSlackWebhookUrl());
        validateWebhookUrl(request.getChannelType(), request.getTeamsWebhookUrl());

        NotificationChannel channel = NotificationChannel.builder()
                .user(user)
                .channelType(request.getChannelType().toUpperCase())
                .emailAddress(request.getEmailAddress())
                .slackWebhookUrl(request.getSlackWebhookUrl())
                .teamsWebhookUrl(request.getTeamsWebhookUrl())
                .eventTypes(request.getEventTypes())
                .enabled(true)
                .build();

        return toResponse(channelRepository.save(channel));
    }

    @Override
    @Transactional
    public NotificationChannelResponse updateChannel(UUID channelId, UUID userId, UpdateNotificationChannelRequest request) {
        NotificationChannel channel = channelRepository.findByIdAndUserIdAndDeletedFalse(channelId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("NotificationChannel", channelId));

        if (request.getEnabled() != null) {
            channel.setEnabled(request.getEnabled());
        }
        if (request.getEventTypes() != null) {
            channel.setEventTypes(request.getEventTypes());
        }
        if (request.getEmailAddress() != null) {
            channel.setEmailAddress(request.getEmailAddress());
        }
        if (request.getSlackWebhookUrl() != null) {
            validateWebhookUrl(channel.getChannelType(), request.getSlackWebhookUrl());
            channel.setSlackWebhookUrl(request.getSlackWebhookUrl());
        }
        if (request.getTeamsWebhookUrl() != null) {
            validateWebhookUrl(channel.getChannelType(), request.getTeamsWebhookUrl());
            channel.setTeamsWebhookUrl(request.getTeamsWebhookUrl());
        }

        return toResponse(channelRepository.save(channel));
    }

    @Override
    @Transactional
    public void deleteChannel(UUID channelId, UUID userId) {
        NotificationChannel channel = channelRepository.findByIdAndUserIdAndDeletedFalse(channelId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("NotificationChannel", channelId));
        channel.setDeleted(true);
        channelRepository.save(channel);
    }

    @Override
    @Transactional
    public void testChannel(UUID channelId, UUID userId) {
        NotificationChannel channel = channelRepository.findByIdAndUserIdAndDeletedFalse(channelId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("NotificationChannel", channelId));

        switch (channel.getChannelType()) {
            case "SLACK" -> {
                if (channel.getSlackWebhookUrl() != null) {
                    slackNotificationService.sendSlackMessage(
                            channel.getSlackWebhookUrl(),
                            "Test Notification",
                            "This is a test notification from Open Quality Hub.",
                            "#3B82F6"
                    );
                }
            }
            case "TEAMS" -> {
                if (channel.getTeamsWebhookUrl() != null) {
                    teamsNotificationService.sendTeamsMessage(
                            channel.getTeamsWebhookUrl(),
                            "Test Notification",
                            "This is a test notification from Open Quality Hub.",
                            "#3B82F6"
                    );
                }
            }
            case "EMAIL" ->
                log.info("Email test channel requested for user {} — sending is handled by email service", userId);
            default ->
                log.warn("Unknown channel type for test: {}", channel.getChannelType());
        }
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private void validateWebhookUrl(String channelType, String url) {
        if (url == null || url.isBlank()) return;
        boolean valid = switch (channelType.toUpperCase()) {
            case "SLACK" -> url.startsWith("https://hooks.slack.com/");
            case "TEAMS" -> url.startsWith("https://outlook.webhook.office.com/") || url.startsWith("https://prod-");
            default -> true;
        };
        if (!valid) {
            throw new IllegalArgumentException("Invalid webhook URL for channel type " + channelType);
        }
    }

    private NotificationChannelResponse toResponse(NotificationChannel channel) {
        return NotificationChannelResponse.builder()
                .id(channel.getId())
                .channelType(channel.getChannelType())
                .emailAddress(channel.getEmailAddress())
                .slackWebhookUrl(maskUrl(channel.getSlackWebhookUrl()))
                .teamsWebhookUrl(maskUrl(channel.getTeamsWebhookUrl()))
                .eventTypes(channel.getEventTypes())
                .enabled(channel.isEnabled())
                .createdAt(channel.getCreatedAt())
                .build();
    }

    /**
     * Mask a webhook URL for security — show only the last 8 characters.
     * Example: "https://hooks.slack.com/services/ABC/DEF/GHIJKLMN" -> "...GHIJKLMN"
     */
    private String maskUrl(String url) {
        if (url == null || url.length() <= 8) return url;
        return "..." + url.substring(url.length() - 8);
    }
}
