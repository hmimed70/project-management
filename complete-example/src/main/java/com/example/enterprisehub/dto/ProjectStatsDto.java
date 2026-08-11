package com.example.enterprisehub.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjectStatsDto {

    private long totalProjects;
    private long totalTasks;
    private long totalUsers;
    private Map<String, Long> tasksByStatus;
    private Map<String, Long> projectsByStatus;
    private double taskCompletionRatePercentage;
}
