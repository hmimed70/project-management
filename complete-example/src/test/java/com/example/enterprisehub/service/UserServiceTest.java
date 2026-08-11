package com.example.enterprisehub.service;

import com.example.enterprisehub.dto.UserResponseDto;
import com.example.enterprisehub.entity.User;
import com.example.enterprisehub.exception.ResourceNotFoundException;
import com.example.enterprisehub.mapper.UserMapper;
import com.example.enterprisehub.repository.UserRepository;
import com.example.enterprisehub.service.impl.UserServiceImpl;
import com.example.enterprisehub.storage.LocalFileStorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserMapper userMapper;

    @Mock
    private LocalFileStorageService storageService;

    @InjectMocks
    private UserServiceImpl userService;

    private User sampleUser;
    private UserResponseDto sampleUserDto;

    @BeforeEach
    void setUp() {
        sampleUser = User.builder()
                .id(1L)
                .username("john_doe")
                .email("john@example.com")
                .firstName("John")
                .lastName("Doe")
                .enabled(true)
                .build();

        sampleUserDto = UserResponseDto.builder()
                .id(1L)
                .username("john_doe")
                .email("john@example.com")
                .firstName("John")
                .lastName("Doe")
                .enabled(true)
                .roles(Set.of("ROLE_USER"))
                .build();
    }

    @Test
    @DisplayName("Should return UserResponseDto when user exists")
    void getUserById_Success() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(sampleUser));
        when(userMapper.toDto(sampleUser)).thenReturn(sampleUserDto);

        UserResponseDto result = userService.getUserById(1L);

        assertNotNull(result);
        assertEquals("john_doe", result.getUsername());
        verify(userRepository, times(1)).findById(1L);
    }

    @Test
    @DisplayName("Should throw ResourceNotFoundException when user does not exist")
    void getUserById_NotFound() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> userService.getUserById(99L));
        verify(userRepository, times(1)).findById(99L);
    }
}
