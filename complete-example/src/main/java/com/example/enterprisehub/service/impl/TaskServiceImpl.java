package com.example.enterprisehub.service.impl;

import com.example.enterprisehub.dto.*;
import com.example.enterprisehub.entity.*;
import com.example.enterprisehub.exception.ResourceNotFoundException;
import com.example.enterprisehub.mapper.TaskMapper;
import com.example.enterprisehub.repository.*;
import com.example.enterprisehub.service.EmailService;
import com.example.enterprisehub.service.NotificationService;
import com.example.enterprisehub.service.TaskService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TaskServiceImpl implements TaskService {

    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final CommentRepository commentRepository;
    private final TaskMapper taskMapper;
    private final NotificationService notificationService;
    private final EmailService emailService;

    public TaskServiceImpl(TaskRepository taskRepository,
                           ProjectRepository projectRepository,
                           UserRepository userRepository,
                           CommentRepository commentRepository,
                           TaskMapper taskMapper,
                           NotificationService notificationService,
                           EmailService emailService) {
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.commentRepository = commentRepository;
        this.taskMapper = taskMapper;
        this.notificationService = notificationService;
        this.emailService = emailService;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDto<TaskResponseDto> getTasks(Long projectId, Long assignedUserId, Pageable pageable) {
        Page<Task> page;
        if (projectId != null) {
            page = taskRepository.findByProjectId(projectId, pageable);
        } else if (assignedUserId != null) {
            page = taskRepository.findByAssignedUserId(assignedUserId, pageable);
        } else {
            page = taskRepository.findAll(pageable);
        }
        return PageResponseDto.from(page.map(taskMapper::toDto));
    }

    @Override
    @Transactional(readOnly = true)
    public TaskResponseDto getTaskById(Long id) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task", "id", id));
        return taskMapper.toDto(task);
    }

    @Override
    @Transactional
    public TaskResponseDto createTask(CreateTaskRequest request) {
        Project project = projectRepository.findById(request.getProjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Project", "id", request.getProjectId()));

        User assignedUser = null;
        if (request.getAssignedUserId() != null) {
            assignedUser = userRepository.findById(request.getAssignedUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getAssignedUserId()));
        }

        Task task = Task.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .status(request.getStatus() != null ? request.getStatus() : TaskStatus.TODO)
                .priority(request.getPriority() != null ? request.getPriority() : TaskPriority.MEDIUM)
                .dueDate(request.getDueDate())
                .project(project)
                .assignedUser(assignedUser)
                .build();

        Task savedTask = taskRepository.save(task);

        if (assignedUser != null) {
            notificationService.createAndSendNotification(
                    assignedUser,
                    "New Task Assigned: " + savedTask.getTitle(),
                    "You have been assigned to task #" + savedTask.getId() + " in project '" + project.getName() + "'"
            );
            emailService.sendTaskAssignmentEmail(assignedUser.getEmail(), savedTask.getTitle(), project.getName());
        }

        return taskMapper.toDto(savedTask);
    }

    @Override
    @Transactional
    public TaskResponseDto updateTask(Long id, UpdateTaskRequest request) {
        Task task = taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task", "id", id));

        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        if (request.getStatus() != null) {
            task.setStatus(request.getStatus());
        }
        if (request.getPriority() != null) {
            task.setPriority(request.getPriority());
        }
        if (request.getDueDate() != null) {
            task.setDueDate(request.getDueDate());
        }

        if (request.getAssignedUserId() != null) {
            User assignedUser = userRepository.findById(request.getAssignedUserId())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getAssignedUserId()));
            task.setAssignedUser(assignedUser);
            notificationService.createAndSendNotification(
                    assignedUser,
                    "Task Assignment Updated: " + task.getTitle(),
                    "You are now assigned to task #" + task.getId()
            );
            emailService.sendTaskAssignmentEmail(assignedUser.getEmail(), task.getTitle(), task.getProject().getName());
        }

        Task updated = taskRepository.save(task);
        return taskMapper.toDto(updated);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CommentResponseDto> getTaskComments(Long taskId) {
        List<Comment> comments = commentRepository.findByTaskIdOrderByCreatedAtDesc(taskId);
        return comments.stream().map(c -> CommentResponseDto.builder()
                .id(c.getId())
                .content(c.getContent())
                .taskId(c.getTask().getId())
                .author(UserResponseDto.builder()
                        .id(c.getAuthor().getId())
                        .username(c.getAuthor().getUsername())
                        .firstName(c.getAuthor().getFirstName())
                        .lastName(c.getAuthor().getLastName())
                        .build())
                .createdAt(c.getCreatedAt())
                .build()).toList();
    }

    @Override
    @Transactional
    public CommentResponseDto addComment(Long taskId, CreateCommentRequest request) {
        Task task = taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task", "id", taskId));

        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));

        Comment comment = Comment.builder()
                .content(request.getContent())
                .task(task)
                .author(currentUser)
                .build();

        Comment saved = commentRepository.save(comment);

        return CommentResponseDto.builder()
                .id(saved.getId())
                .content(saved.getContent())
                .taskId(task.getId())
                .author(UserResponseDto.builder()
                        .id(currentUser.getId())
                        .username(currentUser.getUsername())
                        .firstName(currentUser.getFirstName())
                        .lastName(currentUser.getLastName())
                        .build())
                .createdAt(saved.getCreatedAt())
                .build();
    }
}
