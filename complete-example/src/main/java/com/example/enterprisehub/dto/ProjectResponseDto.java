package com.example.enterprisehub.dto;

import com.example.enterprisehub.entity.ProjectStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjectResponseDto {

    private Long id;
    private String name;
    private String description;
    private ProjectStatus status;
    private UserResponseDto owner;
    private Long taskCount;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
}
