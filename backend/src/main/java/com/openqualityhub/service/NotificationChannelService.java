package com.openqualityhub.service;

import com.openqualityhub.dto.request.CreateNotificationChannelRequest;
import com.openqualityhub.dto.request.UpdateNotificationChannelRequest;
import com.openqualityhub.dto.response.NotificationChannelResponse;

import java.util.List;
import java.util.UUID;

public interface NotificationChannelService {

    List<NotificationChannelResponse> getChannels(UUID userId);

    NotificationChannelResponse createChannel(UUID userId, CreateNotificationChannelRequest request);

    NotificationChannelResponse updateChannel(UUID channelId, UUID userId, UpdateNotificationChannelRequest request);

    void deleteChannel(UUID channelId, UUID userId);

    void testChannel(UUID channelId, UUID userId);
}
