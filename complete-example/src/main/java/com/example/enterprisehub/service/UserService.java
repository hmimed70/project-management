package com.example.enterprisehub.service;

import com.example.enterprisehub.dto.CreateUserRequest;
import com.example.enterprisehub.dto.PageResponseDto;
import com.example.enterprisehub.dto.UpdateUserRequest;
import com.example.enterprisehub.dto.UserResponseDto;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.web.multipart.MultipartFile;

public interface UserService {
    PageResponseDto<UserResponseDto> getAllUsers(Pageable pageable);
    UserResponseDto getUserById(Long id);
    UserResponseDto createUser(CreateUserRequest request);
    UserResponseDto updateUser(Long id, UpdateUserRequest request);
    void deleteUser(Long id);
    UserResponseDto uploadAvatar(Long userId, MultipartFile file);
    Resource getAvatarResource(Long userId);
}
