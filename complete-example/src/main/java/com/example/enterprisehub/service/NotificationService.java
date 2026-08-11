package com.example.enterprisehub.service;

import com.example.enterprisehub.dto.NotificationResponseDto;
import com.example.enterprisehub.dto.PageResponseDto;
import com.example.enterprisehub.entity.User;
import org.springframework.data.domain.Pageable;

public interface NotificationService {
    NotificationResponseDto createAndSendNotification(User user, String title, String message);
    PageResponseDto<NotificationResponseDto> getCurrentUserNotifications(Pageable pageable);
    void markAsRead(Long notificationId);
}
