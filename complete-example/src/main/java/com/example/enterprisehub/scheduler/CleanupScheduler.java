package com.example.enterprisehub.scheduler;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class CleanupScheduler {

    private static final Logger log = LoggerFactory.getLogger(CleanupScheduler.class);

    // Runs every night at 2:00 AM to clean temp storage
    @Scheduled(cron = "0 0 2 * * *")
    public void cleanTemporaryFiles() {
        log.info("[Scheduler] Nightly maintenance: Cleaning up temporary storage files...");
    }
}
