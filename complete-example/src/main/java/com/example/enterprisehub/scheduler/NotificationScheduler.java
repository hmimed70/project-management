package com.example.enterprisehub.scheduler;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class NotificationScheduler {

    private static final Logger log = LoggerFactory.getLogger(NotificationScheduler.class);

    // Runs every minute to simulate processing pending asynchronous notifications
    @Scheduled(fixedRate = 60000)
    public void processPendingNotifications() {
        log.debug("[Scheduler] Heartbeat: Processing pending notifications queue...");
    }
}
