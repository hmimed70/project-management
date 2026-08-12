package com.example.enterprisehub.repository;

import com.example.enterprisehub.entity.Task;
import com.example.enterprisehub.entity.TaskPriority;
import com.example.enterprisehub.entity.TaskStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;

@Repository
public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {

    Page<Task> findByProjectId(Long projectId, Pageable pageable);

    Page<Task> findByAssignedUserId(Long userId, Pageable pageable);

    List<Task> findByStatus(TaskStatus status);

    long countByStatus(TaskStatus status);

    long countByProjectId(Long projectId);

    @Query("SELECT t FROM Task t WHERE t.dueDate < :now AND t.status != 'DONE'")
    List<Task> findOverdueTasks(@Param("now") OffsetDateTime now);

    @Query("SELECT t FROM Task t WHERE LOWER(t.title) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(t.description) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<Task> searchTasks(@Param("keyword") String keyword);

    @Modifying
    @Query("UPDATE Task t SET t.assignedUser = null WHERE t.assignedUser.id = :userId")
    void unassignUser(@Param("userId") Long userId);
}
