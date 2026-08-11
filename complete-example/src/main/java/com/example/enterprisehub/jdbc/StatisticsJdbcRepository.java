package com.example.enterprisehub.jdbc;

import com.example.enterprisehub.dto.ProjectStatsDto;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.HashMap;
import java.util.Map;

@Repository
public class StatisticsJdbcRepository {

    private final JdbcTemplate jdbcTemplate;
    private final NamedParameterJdbcTemplate namedParameterJdbcTemplate;

    public StatisticsJdbcRepository(JdbcTemplate jdbcTemplate, NamedParameterJdbcTemplate namedParameterJdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
        this.namedParameterJdbcTemplate = namedParameterJdbcTemplate;
    }

    public ProjectStatsDto getGlobalStatistics() {
        Long totalProjects = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM projects", Long.class);
        Long totalTasks = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM tasks", Long.class);
        Long totalUsers = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM users", Long.class);

        Map<String, Long> tasksByStatus = new HashMap<>();
        jdbcTemplate.query("SELECT status, COUNT(*) AS cnt FROM tasks GROUP BY status", (rs, rowNum) -> {
            tasksByStatus.put(rs.getString("status"), rs.getLong("cnt"));
            return null;
        });

        Map<String, Long> projectsByStatus = new HashMap<>();
        jdbcTemplate.query("SELECT status, COUNT(*) AS cnt FROM projects GROUP BY status", (rs, rowNum) -> {
            projectsByStatus.put(rs.getString("status"), rs.getLong("cnt"));
            return null;
        });

        long doneTasks = tasksByStatus.getOrDefault("DONE", 0L);
        double completionRate = (totalTasks != null && totalTasks > 0)
                ? ((double) doneTasks / totalTasks) * 100.0
                : 0.0;

        return ProjectStatsDto.builder()
                .totalProjects(totalProjects != null ? totalProjects : 0)
                .totalTasks(totalTasks != null ? totalTasks : 0)
                .totalUsers(totalUsers != null ? totalUsers : 0)
                .tasksByStatus(tasksByStatus)
                .projectsByStatus(projectsByStatus)
                .taskCompletionRatePercentage(Math.round(completionRate * 100.0) / 100.0)
                .build();
    }

    public long countTasksForUserAndStatus(Long userId, String status) {
        String sql = "SELECT COUNT(*) FROM tasks WHERE assigned_user_id = :userId AND status = :status";
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("userId", userId)
                .addValue("status", status);
        Long count = namedParameterJdbcTemplate.queryForObject(sql, params, Long.class);
        return count != null ? count : 0;
    }
}
