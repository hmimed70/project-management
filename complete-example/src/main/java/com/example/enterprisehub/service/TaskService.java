package com.example.enterprisehub.service;

import com.example.enterprisehub.dto.*;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface TaskService {
    PageResponseDto<TaskResponseDto> getTasks(Long projectId, Long assignedUserId, Pageable pageable);
    TaskResponseDto getTaskById(Long id);
    TaskResponseDto createTask(CreateTaskRequest request);
    TaskResponseDto updateTask(Long id, UpdateTaskRequest request);
    List<CommentResponseDto> getTaskComments(Long taskId);
    CommentResponseDto addComment(Long taskId, CreateCommentRequest request);
}
