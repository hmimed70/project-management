package com.example.enterprisehub.mapper;

import com.example.enterprisehub.dto.ProjectResponseDto;
import com.example.enterprisehub.entity.Project;
import org.springframework.stereotype.Component;

@Component
public class ProjectMapper {

    private final UserMapper userMapper;

    public ProjectMapper(UserMapper userMapper) {
        this.userMapper = userMapper;
    }

    public ProjectResponseDto toDto(Project project) {
        if (project == null) {
            return null;
        }

        return ProjectResponseDto.builder()
                .id(project.getId())
                .name(project.getName())
                .description(project.getDescription())
                .status(project.getStatus())
                .owner(userMapper.toDto(project.getOwner()))
                .taskCount(project.getTasks() != null ? (long) project.getTasks().size() : 0L)
                .createdAt(project.getCreatedAt())
                .updatedAt(project.getUpdatedAt())
                .build();
    }
}
