package com.openqualityhub.repository;

import com.openqualityhub.entity.NotificationChannel;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotificationChannelRepository extends JpaRepository<NotificationChannel, UUID> {

    @EntityGraph(attributePaths = {"user"})
    List<NotificationChannel> findByUserIdAndDeletedFalseOrderByCreatedAtAsc(UUID userId);

    @EntityGraph(attributePaths = {"user"})
    Optional<NotificationChannel> findByIdAndUserIdAndDeletedFalse(UUID id, UUID userId);

    List<NotificationChannel> findByUserIdAndChannelTypeAndEnabledTrueAndDeletedFalse(UUID userId, String channelType);

    int countByUserIdAndDeletedFalse(UUID userId);
}
