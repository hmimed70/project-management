package com.example.enterprisehub.service.impl;

import com.example.enterprisehub.dto.CreateProjectRequest;
import com.example.enterprisehub.dto.PageResponseDto;
import com.example.enterprisehub.dto.ProjectResponseDto;
import com.example.enterprisehub.dto.UpdateProjectRequest;
import com.example.enterprisehub.entity.Project;
import com.example.enterprisehub.entity.ProjectStatus;
import com.example.enterprisehub.entity.User;
import com.example.enterprisehub.exception.ResourceNotFoundException;
import com.example.enterprisehub.mapper.ProjectMapper;
import com.example.enterprisehub.repository.ProjectRepository;
import com.example.enterprisehub.repository.UserRepository;
import com.example.enterprisehub.service.ProjectService;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProjectServiceImpl implements ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final ProjectMapper projectMapper;

    public ProjectServiceImpl(ProjectRepository projectRepository, UserRepository userRepository, ProjectMapper projectMapper) {
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.projectMapper = projectMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDto<ProjectResponseDto> getProjects(String status, Pageable pageable) {
        Page<Project> page;
        if (status != null && !status.isBlank()) {
            ProjectStatus projStatus = ProjectStatus.valueOf(status.toUpperCase());
            page = projectRepository.findAll((root, query, cb) -> cb.equal(root.get("status"), projStatus), pageable);
        } else {
            page = projectRepository.findAll(pageable);
        }
        return PageResponseDto.from(page.map(projectMapper::toDto));
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "projects", key = "#id")
    public ProjectResponseDto getProjectById(Long id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", "id", id));
        return projectMapper.toDto(project);
    }

    @Override
    @Transactional
    public ProjectResponseDto createProject(CreateProjectRequest request) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", username));

        Project project = Project.builder()
                .name(request.getName())
                .description(request.getDescription())
                .status(request.getStatus() != null ? request.getStatus() : ProjectStatus.PLANNED)
                .owner(currentUser)
                .build();

        Project saved = projectRepository.save(project);
        return projectMapper.toDto(saved);
    }

    @Override
    @Transactional
    @CacheEvict(value = "projects", key = "#id")
    public ProjectResponseDto updateProject(Long id, UpdateProjectRequest request) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project", "id", id));

        project.setName(request.getName());
        project.setDescription(request.getDescription());
        if (request.getStatus() != null) {
            project.setStatus(request.getStatus());
        }

        Project updated = projectRepository.save(project);
        return projectMapper.toDto(updated);
    }

    @Override
    @Transactional
    @CacheEvict(value = "projects", key = "#id")
    public void deleteProject(Long id) {
        if (!projectRepository.existsById(id)) {
            throw new ResourceNotFoundException("Project", "id", id);
        }
        projectRepository.deleteById(id);
    }
}
