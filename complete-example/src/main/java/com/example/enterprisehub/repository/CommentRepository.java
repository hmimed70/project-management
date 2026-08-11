package com.example.enterprisehub.repository;

import com.example.enterprisehub.entity.Comment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CommentRepository extends JpaRepository<Comment, Long> {
    List<Comment> findByTaskIdOrderByCreatedAtDesc(Long taskId);
    Page<Comment> findByTaskId(Long taskId, Pageable pageable);
    void deleteAllByAuthorId(Long authorId);
}
