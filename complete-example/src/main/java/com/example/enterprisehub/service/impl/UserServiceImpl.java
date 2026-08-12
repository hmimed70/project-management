package com.example.enterprisehub.service.impl;

import com.example.enterprisehub.dto.CreateUserRequest;
import com.example.enterprisehub.dto.PageResponseDto;
import com.example.enterprisehub.dto.UpdateUserRequest;
import com.example.enterprisehub.dto.UserResponseDto;
import com.example.enterprisehub.entity.Role;
import com.example.enterprisehub.entity.RoleName;
import com.example.enterprisehub.entity.User;
import com.example.enterprisehub.exception.BadRequestException;
import com.example.enterprisehub.exception.DuplicateResourceException;
import com.example.enterprisehub.exception.ResourceNotFoundException;
import com.example.enterprisehub.mapper.UserMapper;
import com.example.enterprisehub.repository.CommentRepository;
import com.example.enterprisehub.repository.NotificationRepository;
import com.example.enterprisehub.repository.ProjectRepository;
import com.example.enterprisehub.repository.RoleRepository;
import com.example.enterprisehub.repository.TaskRepository;
import com.example.enterprisehub.repository.UserRepository;
import com.example.enterprisehub.service.EmailService;
import com.example.enterprisehub.service.UserService;
import com.example.enterprisehub.storage.LocalFileStorageService;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Set;
import java.util.stream.Collectors;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;
    private final LocalFileStorageService storageService;
    private final EmailService emailService;
    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final CommentRepository commentRepository;
    private final NotificationRepository notificationRepository;

    public UserServiceImpl(UserRepository userRepository,
                           RoleRepository roleRepository,
                           PasswordEncoder passwordEncoder,
                           UserMapper userMapper,
                           LocalFileStorageService storageService,
                           EmailService emailService,
                           ProjectRepository projectRepository,
                           TaskRepository taskRepository,
                           CommentRepository commentRepository,
                           NotificationRepository notificationRepository) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.userMapper = userMapper;
        this.storageService = storageService;
        this.emailService = emailService;
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
        this.commentRepository = commentRepository;
        this.notificationRepository = notificationRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDto<UserResponseDto> getAllUsers(Pageable pageable) {
        Page<User> page = userRepository.findAll(pageable);
        return PageResponseDto.from(page.map(userMapper::toDto));
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "users", key = "#id")
    public UserResponseDto getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        return userMapper.toDto(user);
    }

    @Override
    @Transactional
    public UserResponseDto createUser(CreateUserRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new DuplicateResourceException("Username '" + request.getUsername() + "' is already taken!");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email '" + request.getEmail() + "' is already registered!");
        }

        Set<Role> roles = resolveRoles(request.getRoles());

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .firstName(request.getFirstName())
                .lastName(request.getLastName())
                .enabled(true)
                .roles(roles)
                .build();

        User saved = userRepository.save(user);

        emailService.sendRegistrationWelcomeEmail(saved.getEmail(), saved.getUsername());

        return userMapper.toDto(saved);
    }

    @Override
    @Transactional
    @CacheEvict(value = "users", key = "#id")
    public UserResponseDto updateUser(Long id, UpdateUserRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();

        if (!user.getEmail().equalsIgnoreCase(request.getEmail()) && userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("Email '" + request.getEmail() + "' is already registered!");
        }

        user.setEmail(request.getEmail());
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());

        if (request.getEnabled() != null) {
            if (user.getUsername().equals(currentUsername) && !request.getEnabled()) {
                throw new BadRequestException("You cannot disable your own account");
            }
            if (!request.getEnabled() && hasRole(user, RoleName.ROLE_ADMIN) && isLastEnabledAdmin()) {
                throw new BadRequestException("Cannot disable the last active administrator");
            }
            user.setEnabled(request.getEnabled());
        }

        if (request.getRoles() != null && !request.getRoles().isEmpty()) {
            Set<Role> newRoles = resolveRoles(request.getRoles());
            if (user.getUsername().equals(currentUsername)
                    && hasRole(user, RoleName.ROLE_ADMIN)
                    && !containsRole(newRoles, RoleName.ROLE_ADMIN)) {
                throw new BadRequestException("You cannot remove your own administrator role");
            }
            if (hasRole(user, RoleName.ROLE_ADMIN)
                    && !containsRole(newRoles, RoleName.ROLE_ADMIN)
                    && isLastEnabledAdmin()) {
                throw new BadRequestException("Cannot remove the last active administrator role");
            }
            user.setRoles(newRoles);
        }

        User saved = userRepository.save(user);
        return userMapper.toDto(saved);
    }

    @Override
    @Transactional
    @CacheEvict(value = "users", key = "#id")
    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        String currentUsername = SecurityContextHolder.getContext().getAuthentication().getName();
        if (user.getUsername().equals(currentUsername)) {
            throw new BadRequestException("You cannot delete your own account");
        }
        if (hasRole(user, RoleName.ROLE_ADMIN) && isLastEnabledAdmin()) {
            throw new BadRequestException("Cannot delete the last active administrator");
        }

        User currentAdmin = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new ResourceNotFoundException("User", "username", currentUsername));

        // Reassign owned projects to the current admin, then release references
        projectRepository.reassignOwner(id, currentAdmin);
        taskRepository.unassignUser(id);
        commentRepository.deleteAllByAuthorId(id);
        notificationRepository.deleteAllByUserId(id);

        userRepository.delete(user);
    }

    @Override
    @Transactional
    public UserResponseDto uploadAvatar(Long userId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Avatar image file cannot be empty");
        }

        String contentType = file.getContentType();
        if (contentType == null || (!contentType.equals("image/jpeg") && !contentType.equals("image/png") && !contentType.equals("image/webp"))) {
            throw new BadRequestException("Only JPEG, PNG, or WEBP image types are allowed for avatars");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        String relativePath = storageService.storeFile(file, "avatars");
        user.setAvatarPath(relativePath);

        User saved = userRepository.save(user);
        return userMapper.toDto(saved);
    }

    @Override
    public Resource getAvatarResource(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        if (user.getAvatarPath() == null) {
            throw new ResourceNotFoundException("User avatar not found for user ID: " + userId);
        }

        return storageService.loadFileAsResource(user.getAvatarPath());
    }

    private Set<Role> resolveRoles(Set<String> roleNames) {
        if (roleNames == null || roleNames.isEmpty()) {
            throw new BadRequestException("At least one role is required");
        }
        return roleNames.stream().map(roleName -> {
            RoleName name;
            try {
                name = RoleName.valueOf(roleName);
            } catch (IllegalArgumentException e) {
                throw new BadRequestException("Invalid role: " + roleName + ". Allowed values: ROLE_USER, ROLE_MANAGER, ROLE_ADMIN");
            }
            return roleRepository.findByName(name)
                    .orElseThrow(() -> new ResourceNotFoundException("Role", "name", roleName));
        }).collect(Collectors.toSet());
    }

    private boolean hasRole(User user, RoleName role) {
        return user.getRoles() != null && user.getRoles().stream().anyMatch(r -> r.getName() == role);
    }

    private boolean containsRole(Set<Role> roles, RoleName role) {
        return roles != null && roles.stream().anyMatch(r -> r.getName() == role);
    }

    private boolean isLastEnabledAdmin() {
        return userRepository.countEnabledByRoleName(RoleName.ROLE_ADMIN) <= 1;
    }
}
