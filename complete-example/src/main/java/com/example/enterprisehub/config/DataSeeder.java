package com.example.enterprisehub.config;

import com.example.enterprisehub.entity.Project;
import com.example.enterprisehub.entity.ProjectStatus;
import com.example.enterprisehub.entity.Role;
import com.example.enterprisehub.entity.RoleName;
import com.example.enterprisehub.entity.Task;
import com.example.enterprisehub.entity.TaskPriority;
import com.example.enterprisehub.entity.TaskStatus;
import com.example.enterprisehub.entity.User;
import com.example.enterprisehub.repository.ProjectRepository;
import com.example.enterprisehub.repository.RoleRepository;
import com.example.enterprisehub.repository.TaskRepository;
import com.example.enterprisehub.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.Set;

/**
 * Seeds demo roles, users and sample workspace data so the app is immediately
 * usable with the password "Password123!". Also repairs any legacy users that
 * were created with an invalid BCrypt hash in data.sql.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private static final String DEMO_PASSWORD = "Password123!";

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository,
                      RoleRepository roleRepository,
                      ProjectRepository projectRepository,
                      TaskRepository taskRepository,
                      PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedRoles();
        seedUsers();
        seedProjectsAndTasks();
    }

    private Role ensureRole(RoleName name) {
        return roleRepository.findByName(name)
                .orElseGet(() -> roleRepository.save(Role.builder().name(name).build()));
    }

    private void seedRoles() {
        ensureRole(RoleName.ROLE_USER);
        ensureRole(RoleName.ROLE_MANAGER);
        ensureRole(RoleName.ROLE_ADMIN);
    }

    private User seedUser(String username, String email, String firstName, String lastName, RoleName roleName) {
        Optional<User> existing = userRepository.findByUsername(username);
        if (existing.isPresent()) {
            User user = existing.get();
            // Repair legacy users that stored an invalid BCrypt hash
            user.setPassword(passwordEncoder.encode(DEMO_PASSWORD));
            user.setFirstName(firstName);
            user.setLastName(lastName);
            user.setEnabled(true);
            user.getRoles().add(ensureRole(roleName));
            return userRepository.save(user);
        }

        User user = User.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(DEMO_PASSWORD))
                .firstName(firstName)
                .lastName(lastName)
                .enabled(true)
                .roles(Set.of(ensureRole(roleName)))
                .build();
        return userRepository.save(user);
    }

    private void seedUsers() {
        seedUser("admin", "admin@enterprisehub.com", "System", "Administrator", RoleName.ROLE_ADMIN);
        seedUser("manager1", "manager@enterprisehub.com", "Sarah", "Connor", RoleName.ROLE_MANAGER);
        seedUser("john_doe", "john@enterprisehub.com", "John", "Doe", RoleName.ROLE_USER);
        log.info("EnterpriseHub demo users ready (password: {})", DEMO_PASSWORD);
    }

    private void seedProjectsAndTasks() {
        if (projectRepository.count() > 0) {
            return; // keep existing data
        }

        User manager = userRepository.findByUsername("manager1")
                .orElseThrow(() -> new IllegalStateException("manager1 user not seeded"));
        User developer = userRepository.findByUsername("john_doe")
                .orElseThrow(() -> new IllegalStateException("john_doe user not seeded"));

        Project cloud = projectRepository.save(Project.builder()
                .name("Cloud Migration 2026")
                .description("Migrating core monolith to Kubernetes on GCP")
                .status(ProjectStatus.IN_PROGRESS)
                .owner(manager)
                .build());

        Project security = projectRepository.save(Project.builder()
                .name("Spring Boot 3 Security Audit")
                .description("Comprehensive RBAC security overhaul with JWT validation and OAuth2 flow")
                .status(ProjectStatus.COMPLETED)
                .owner(manager)
                .build());

        Project mobileApi = projectRepository.save(Project.builder()
                .name("Mobile App API Integration")
                .description("Design RESTful endpoints and WebSocket push notification payloads for iOS/Android")
                .status(ProjectStatus.PLANNED)
                .owner(manager)
                .build());

        taskRepository.save(Task.builder()
                .title("Setup Helm Charts")
                .description("Create Helm templates for Spring Boot microservices")
                .status(TaskStatus.IN_PROGRESS)
                .priority(TaskPriority.HIGH)
                .dueDate(OffsetDateTime.now().plusDays(7))
                .project(cloud)
                .assignedUser(developer)
                .build());

        taskRepository.save(Task.builder()
                .title("Configure JWT Authentication Filter")
                .description("Implement Bearer token interceptor and expired token refresh flow")
                .status(TaskStatus.DONE)
                .priority(TaskPriority.HIGH)
                .dueDate(OffsetDateTime.now().plusDays(3))
                .project(security)
                .assignedUser(manager)
                .build());

        taskRepository.save(Task.builder()
                .title("Design RESTful Endpoint Contracts")
                .description("Finalize OpenAPI 3 specification and client integration guides")
                .status(TaskStatus.TODO)
                .priority(TaskPriority.MEDIUM)
                .dueDate(OffsetDateTime.now().plusDays(14))
                .project(mobileApi)
                .assignedUser(developer)
                .build());

        log.info("EnterpriseHub sample projects and tasks seeded");
    }
}
