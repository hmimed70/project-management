package com.example.enterprisehub.websocket;

import com.example.enterprisehub.dto.NotificationResponseDto;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
public class NotificationWebSocketService {

    private final SimpMessagingTemplate messagingTemplate;

    public NotificationWebSocketService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void sendToUser(String username, NotificationResponseDto notification) {
        messagingTemplate.convertAndSendToUser(username, "/queue/notifications", notification);
    }

    public void broadcastNotification(NotificationResponseDto notification) {
        messagingTemplate.convertAndSend("/topic/notifications", notification);
    }
}
