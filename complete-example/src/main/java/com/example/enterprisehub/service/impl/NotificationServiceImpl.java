package com.example.enterprisehub.service.impl;

import com.example.enterprisehub.dto.NotificationResponseDto;
import com.example.enterprisehub.dto.PageResponseDto;
import com.example.enterprisehub.entity.Notification;
import com.example.enterprisehub.entity.User;
import com.example.enterprisehub.exception.ResourceNotFoundException;
import com.example.enterprisehub.repository.NotificationRepository;
import com.example.enterprisehub.repository.UserRepository;
import com.example.enterprisehub.service.NotificationService;
import com.example.enterprisehub.websocket.NotificationWebSocketService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationWebSocketService webSocketService;

    public NotificationServiceImpl(NotificationRepository notificationRepository,
                                   UserRepository userRepository,
                                   NotificationWebSocketService webSocketService) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.webSocketService = webSocketService;
    }

    @Override
    @Transactional
    public NotificationResponseDto createAndSendNotification(User user, String title, String message) {
        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .read(false)
                .build();

        Notification saved = notificationRepository.save(notification);

        NotificationResponseDto dto = NotificationResponseDto.builder()
                .id(saved.getId())
                .title(saved.getTitle())
                .message(saved.getMessage())
                .read(saved.getRead())
                .createdAt(saved.getCreatedAt())
                .build();

        // Push real-time notification over STOMP WebSocket
        webSocketService.sendToUser(user.getUsername(), dto);

        return dto;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDto<NotificationResponseDto> getCurrentUserNotifications(Pageable pageable) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));

        Page<Notification> page = notificationRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId(), pageable);

        return PageResponseDto.from(page.map(n -> NotificationResponseDto.builder()
                .id(n.getId())
                .title(n.getTitle())
                .message(n.getMessage())
                .read(n.getRead())
                .createdAt(n.getCreatedAt())
                .build()));
    }

    @Override
    @Transactional
    public void markAsRead(Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification", "id", notificationId));
        notification.setRead(true);
        notificationRepository.save(notification);
    }
}
