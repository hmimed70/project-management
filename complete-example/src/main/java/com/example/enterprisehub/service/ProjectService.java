package com.example.enterprisehub.service;

import com.example.enterprisehub.dto.CreateProjectRequest;
import com.example.enterprisehub.dto.PageResponseDto;
import com.example.enterprisehub.dto.ProjectResponseDto;
import com.example.enterprisehub.dto.UpdateProjectRequest;
import org.springframework.data.domain.Pageable;

public interface ProjectService {
    PageResponseDto<ProjectResponseDto> getProjects(String status, Pageable pageable);
    ProjectResponseDto getProjectById(Long id);
    ProjectResponseDto createProject(CreateProjectRequest request);
    ProjectResponseDto updateProject(Long id, UpdateProjectRequest request);
    void deleteProject(Long id);
}
