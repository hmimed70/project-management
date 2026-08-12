package com.example.enterprisehub.scheduler;

import com.example.enterprisehub.entity.Task;
import com.example.enterprisehub.repository.TaskRepository;
import com.example.enterprisehub.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;

@Component
public class TaskReminderScheduler {

    private static final Logger log = LoggerFactory.getLogger(TaskReminderScheduler.class);

    private final TaskRepository taskRepository;
    private final NotificationService notificationService;

    public TaskReminderScheduler(TaskRepository taskRepository, NotificationService notificationService) {
        this.taskRepository = taskRepository;
        this.notificationService = notificationService;
    }

    // Runs every hour to check for overdue tasks
    @Scheduled(cron = "0 0 * * * *")
    @Transactional
    public void checkOverdueTasks() {
        log.info("[Scheduler] Checking for overdue tasks...");
        List<Task> overdueTasks = taskRepository.findOverdueTasks(OffsetDateTime.now());
        for (Task task : overdueTasks) {
            if (task.getAssignedUser() != null) {
                notificationService.createAndSendNotification(
                        task.getAssignedUser(),
                        "Overdue Task Warning: " + task.getTitle(),
                        "Task #" + task.getId() + " was due on " + task.getDueDate()
                );
            }
        }
        log.info("[Scheduler] Overdue check finished. Processed {} overdue tasks.", overdueTasks.size());
    }
}
