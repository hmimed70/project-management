package com.example.enterprisehub.repository;

import com.example.enterprisehub.entity.Project;
import com.example.enterprisehub.entity.ProjectStatus;
import com.example.enterprisehub.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long>, JpaSpecificationExecutor<Project> {

    Page<Project> findByOwnerId(Long ownerId, Pageable pageable);

    List<Project> findByStatus(ProjectStatus status);

    long countByStatus(ProjectStatus status);

    @Query("SELECT p FROM Project p WHERE LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%')) OR LOWER(p.description) LIKE LOWER(CONCAT('%', :keyword, '%'))")
    List<Project> searchByKeyword(@Param("keyword") String keyword);

    @Modifying
    @Query("UPDATE Project p SET p.owner = :newOwner WHERE p.owner.id = :oldOwnerId")
    void reassignOwner(@Param("oldOwnerId") Long oldOwnerId, @Param("newOwner") User newOwner);
}
