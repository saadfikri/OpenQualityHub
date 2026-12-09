package com.openqualityhub.service.impl;

import com.openqualityhub.dto.request.CreateNotificationChannelRequest;
import com.openqualityhub.dto.request.UpdateNotificationChannelRequest;
import com.openqualityhub.dto.response.NotificationChannelResponse;
import com.openqualityhub.entity.NotificationChannel;
import com.openqualityhub.entity.User;
import com.openqualityhub.exception.ResourceNotFoundException;
import com.openqualityhub.repository.NotificationChannelRepository;
import com.openqualityhub.repository.UserRepository;
import com.openqualityhub.service.SlackNotificationService;
import com.openqualityhub.service.TeamsNotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationChannelServiceImplTest {

    @Mock private NotificationChannelRepository channelRepository;
    @Mock private UserRepository userRepository;
    @Mock private SlackNotificationService slackNotificationService;
    @Mock private TeamsNotificationService teamsNotificationService;

    @InjectMocks
    private NotificationChannelServiceImpl service;

    private UUID userId;
    private UUID channelId;
    private User user;
    private NotificationChannel emailChannel;

    @BeforeEach
    void setUp() {
        userId    = UUID.randomUUID();
        channelId = UUID.randomUUID();

        user = User.builder().email("test@test.com").build();
        user.setId(userId);

        emailChannel = NotificationChannel.builder()
                .user(user)
                .channelType("EMAIL")
                .emailAddress("alerts@test.com")
                .enabled(true)
                .build();
        emailChannel.setId(channelId);
    }

    @Test
    void getChannels_returnsAll() {
        when(channelRepository.findByUserIdAndDeletedFalseOrderByCreatedAtAsc(userId))
                .thenReturn(List.of(emailChannel));

        List<NotificationChannelResponse> result = service.getChannels(userId);

        assertEquals(1, result.size());
        assertEquals("EMAIL", result.get(0).getChannelType());
    }

    @Test
    void createChannel_emailType_savesChannel() {
        CreateNotificationChannelRequest request = new CreateNotificationChannelRequest();
        request.setChannelType("EMAIL");
        request.setEmailAddress("new@test.com");

        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.of(user));
        when(channelRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        NotificationChannelResponse response = service.createChannel(userId, request);

        assertEquals("EMAIL", response.getChannelType());
        verify(channelRepository).save(any(NotificationChannel.class));
    }

    @Test
    void createChannel_slackValidUrl_saves() {
        CreateNotificationChannelRequest request = new CreateNotificationChannelRequest();
        request.setChannelType("SLACK");
        request.setSlackWebhookUrl("https://hooks.slack.com/services/ABC/DEF/GHIJKLMNOP");

        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.of(user));
        when(channelRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        NotificationChannelResponse response = service.createChannel(userId, request);

        assertEquals("SLACK", response.getChannelType());
    }

    @Test
    void createChannel_slackInvalidUrl_throws() {
        CreateNotificationChannelRequest request = new CreateNotificationChannelRequest();
        request.setChannelType("SLACK");
        request.setSlackWebhookUrl("https://evil.com/hook");

        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.of(user));

        assertThrows(IllegalArgumentException.class, () -> service.createChannel(userId, request));
    }

    @Test
    void createChannel_teamsValidUrl_saves() {
        CreateNotificationChannelRequest request = new CreateNotificationChannelRequest();
        request.setChannelType("TEAMS");
        request.setTeamsWebhookUrl("https://outlook.webhook.office.com/webhookb2/abc");

        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.of(user));
        when(channelRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        assertDoesNotThrow(() -> service.createChannel(userId, request));
    }

    @Test
    void createChannel_teamsInvalidUrl_throws() {
        CreateNotificationChannelRequest request = new CreateNotificationChannelRequest();
        request.setChannelType("TEAMS");
        request.setTeamsWebhookUrl("https://evil.com/hook");

        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.of(user));

        assertThrows(IllegalArgumentException.class, () -> service.createChannel(userId, request));
    }

    @Test
    void createChannel_throwsWhenUserNotFound() {
        when(userRepository.findByIdAndDeletedFalse(userId)).thenReturn(Optional.empty());

        CreateNotificationChannelRequest request = new CreateNotificationChannelRequest();
        request.setChannelType("EMAIL");

        assertThrows(ResourceNotFoundException.class, () -> service.createChannel(userId, request));
    }

    @Test
    void updateChannel_togglesEnabled() {
        UpdateNotificationChannelRequest request = new UpdateNotificationChannelRequest();
        request.setEnabled(false);

        when(channelRepository.findByIdAndUserIdAndDeletedFalse(channelId, userId))
                .thenReturn(Optional.of(emailChannel));
        when(channelRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        NotificationChannelResponse response = service.updateChannel(channelId, userId, request);

        assertFalse(response.isEnabled());
    }

    @Test
    void updateChannel_throwsWhenNotFound() {
        when(channelRepository.findByIdAndUserIdAndDeletedFalse(channelId, userId))
                .thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class,
                () -> service.updateChannel(channelId, userId, new UpdateNotificationChannelRequest()));
    }

    @Test
    void deleteChannel_softDeletes() {
        when(channelRepository.findByIdAndUserIdAndDeletedFalse(channelId, userId))
                .thenReturn(Optional.of(emailChannel));

        service.deleteChannel(channelId, userId);

        assertTrue(emailChannel.isDeleted());
        verify(channelRepository).save(emailChannel);
    }

    @Test
    void deleteChannel_throwsWhenNotFound() {
        when(channelRepository.findByIdAndUserIdAndDeletedFalse(channelId, userId))
                .thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.deleteChannel(channelId, userId));
    }

    @Test
    void testChannel_slack_callsService() {
        NotificationChannel slackChannel = NotificationChannel.builder()
                .user(user)
                .channelType("SLACK")
                .slackWebhookUrl("https://hooks.slack.com/services/X")
                .enabled(true)
                .build();
        slackChannel.setId(channelId);

        when(channelRepository.findByIdAndUserIdAndDeletedFalse(channelId, userId))
                .thenReturn(Optional.of(slackChannel));

        service.testChannel(channelId, userId);

        verify(slackNotificationService).sendSlackMessage(
                eq("https://hooks.slack.com/services/X"),
                anyString(), anyString(), anyString());
    }

    @Test
    void testChannel_teams_callsService() {
        NotificationChannel teamsChannel = NotificationChannel.builder()
                .user(user)
                .channelType("TEAMS")
                .teamsWebhookUrl("https://outlook.webhook.office.com/webhookb2/X")
                .enabled(true)
                .build();
        teamsChannel.setId(channelId);

        when(channelRepository.findByIdAndUserIdAndDeletedFalse(channelId, userId))
                .thenReturn(Optional.of(teamsChannel));

        service.testChannel(channelId, userId);

        verify(teamsNotificationService).sendTeamsMessage(
                eq("https://outlook.webhook.office.com/webhookb2/X"),
                anyString(), anyString(), anyString());
    }

    @Test
    void testChannel_throwsWhenNotFound() {
        when(channelRepository.findByIdAndUserIdAndDeletedFalse(channelId, userId))
                .thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> service.testChannel(channelId, userId));
    }
}
