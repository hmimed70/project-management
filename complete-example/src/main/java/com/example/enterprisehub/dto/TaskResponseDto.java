package com.example.enterprisehub.dto;

import com.example.enterprisehub.entity.TaskPriority;
import com.example.enterprisehub.entity.TaskStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskResponseDto {

    private Long id;
    private String title;
    private String description;
    private TaskStatus status;
    private TaskPriority priority;
    private OffsetDateTime dueDate;
    private Long projectId;
    private String projectName;
    private UserResponseDto assignedUser;
    private Long version;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
}
