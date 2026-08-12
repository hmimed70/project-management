package com.example.enterprisehub.controller;

import com.example.enterprisehub.dto.NotificationResponseDto;
import com.example.enterprisehub.dto.PageResponseDto;
import com.example.enterprisehub.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/notifications")
@Tag(name = "Notifications API", description = "User system notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('USER', 'MANAGER', 'ADMIN')")
    @Operation(summary = "Get user notifications")
    public ResponseEntity<PageResponseDto<NotificationResponseDto>> getUserNotifications(@PageableDefault(size = 15) Pageable pageable) {
        return ResponseEntity.ok(notificationService.getCurrentUserNotifications(pageable));
    }

    @PutMapping("/{id}/read")
    @PreAuthorize("hasAnyRole('USER', 'MANAGER', 'ADMIN')")
    @Operation(summary = "Mark notification as read")
    public ResponseEntity<Void> markAsRead(@PathVariable Long id) {
        notificationService.markAsRead(id);
        return ResponseEntity.ok().build();
    }
}
