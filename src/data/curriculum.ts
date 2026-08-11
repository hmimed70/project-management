export interface PhaseModule {
  id: number;
  title: string;
  category: string;
  description: string;
  topics: string[];
  keyClasses: string[];
  status: 'completed' | 'in_progress' | 'planned';
}

export const CURRICULUM_PHASES: PhaseModule[] = [
  {
    id: 1,
    title: 'Phase 1: Maven Build Setup & Dependencies',
    category: 'Project Infrastructure',
    description: 'SpringBoot 3.2.3 parent, Java 17, Web, Security, Data JPA, Validation, Cache, Actuator, Flyway, and JWT dependencies.',
    topics: ['pom.xml configuration', 'Java 17 baseline', 'Spring Boot 3 starters', 'JJWT 0.12.5'],
    keyClasses: ['pom.xml', 'EnterpriseHubApplication.java'],
    status: 'completed'
  },
  {
    id: 2,
    title: 'Phase 2: Project Structure & Clean Architecture',
    category: 'Architecture',
    description: 'Layered architecture separating controllers, services, repositories, entities, DTOs, security, and mappers.',
    topics: ['Package structure', 'Separation of concerns', 'Interface-driven service design', 'DTO pattern'],
    keyClasses: ['com.example.enterprisehub.*'],
    status: 'completed'
  },
  {
    id: 3,
    title: 'Phase 3: Database Migration Scripts (Flyway / Schema)',
    category: 'Persistence',
    description: 'PostgreSQL & H2 table creation for users, roles, user_roles, projects, tasks, comments, documents, and notifications.',
    topics: ['DDL scripts', 'Foreign keys & indexes', 'Versioned migrations', 'Flyway integration'],
    keyClasses: ['schema.sql', 'V1__init_schema.sql', 'V2__create_roles.sql'],
    status: 'completed'
  },
  {
    id: 4,
    title: 'Phase 4: Database Seeding & Default Records',
    category: 'Persistence',
    description: 'Seeding mandatory default roles (ROLE_ADMIN, ROLE_MANAGER, ROLE_USER) and initial seed users with BCrypt passwords.',
    topics: ['data.sql', 'Initial seed data', 'BCrypt password hashes', 'Database bootstrapping'],
    keyClasses: ['data.sql', 'RoleName.java'],
    status: 'completed'
  },
  {
    id: 5,
    title: 'Phase 5: Domain Entities & JPA Mappings',
    category: 'Persistence',
    description: 'BaseAuditEntity with @MappedSuperclass, @Entity mappings, @ManyToOne, @ManyToMany, and @Version for optimistic locking.',
    topics: ['JPA Annotations', 'Audit timestamps', 'Optimistic locking (@Version)', 'FetchType.LAZY'],
    keyClasses: ['User.java', 'Role.java', 'Project.java', 'Task.java', 'Comment.java', 'Document.java'],
    status: 'completed'
  },
  {
    id: 6,
    title: 'Phase 6: Spring Data JPA Repositories',
    category: 'Persistence',
    description: 'Derived query methods, custom JPQL queries with fetch joins, and Spring Data JPA Specifications.',
    topics: ['JpaRepository', 'Derived query methods', 'JPQL @Query', 'Fetch joins to eliminate N+1'],
    keyClasses: ['UserRepository.java', 'ProjectRepository.java', 'TaskRepository.java', 'CommentRepository.java'],
    status: 'completed'
  },
  {
    id: 7,
    title: 'Phase 7: DTOs & Validation Constraints',
    category: 'API & Validation',
    description: 'Strict request and response DTOs with Jakarta validation annotations (@NotBlank, @Email, @Size, @NotNull).',
    topics: ['Encapsulation', 'Jakarta Bean Validation', 'Custom error messages', 'Payload formatting'],
    keyClasses: ['LoginRequest.java', 'RegisterRequest.java', 'CreateProjectRequest.java', 'CreateTaskRequest.java'],
    status: 'completed'
  },
  {
    id: 8,
    title: 'Phase 8: DTO Mappers (Spring Components)',
    category: 'API & Validation',
    description: 'Mapping between JPA entity classes and API DTOs without leaking internal domain models or circular references.',
    topics: ['Mapper pattern', 'Entity-to-DTO conversion', 'Avoiding circular references', 'Role extraction'],
    keyClasses: ['UserMapper.java', 'ProjectMapper.java', 'TaskMapper.java'],
    status: 'completed'
  },
  {
    id: 9,
    title: 'Phase 9: Custom Exception Hierarchy',
    category: 'Error Handling',
    description: 'Custom domain exceptions for ResourceNotFound, BadRequest, DuplicateResource, and Unauthorized.',
    topics: ['Custom runtime exceptions', 'Domain exception design', 'Clean exception contracts'],
    keyClasses: ['ResourceNotFoundException.java', 'BadRequestException.java', 'DuplicateResourceException.java'],
    status: 'completed'
  },
  {
    id: 10,
    title: 'Phase 10: Global Exception Handler (@RestControllerAdvice)',
    category: 'Error Handling',
    description: 'Centralized error responses with HTTP status codes, timestamp, traceId, field errors, and request path.',
    topics: ['@RestControllerAdvice', '@ExceptionHandler', 'Standardized ErrorResponse', 'Bean Validation errors'],
    keyClasses: ['GlobalExceptionHandler.java', 'ErrorResponse.java'],
    status: 'completed'
  },
  {
    id: 11,
    title: 'Phase 11: JWT Utility Service',
    category: 'Security',
    description: 'HMAC-SHA256 signing with JJWT 0.12.5, access token & refresh token generation, claim extraction, and expiration validation.',
    topics: ['JJWT 0.12.5 API', 'HMAC SHA-256 keys', 'Token claims parsing', 'Expiration checks'],
    keyClasses: ['JwtService.java'],
    status: 'completed'
  },
  {
    id: 12,
    title: 'Phase 12: Custom UserDetailsService',
    category: 'Security',
    description: 'Loading user details from Database by username or email with granted authorities mapping from User roles.',
    topics: ['UserDetailsService', 'SimpleGrantedAuthority', 'Spring Security UserDetails'],
    keyClasses: ['CustomUserDetailsService.java'],
    status: 'completed'
  },
  {
    id: 13,
    title: 'Phase 13: JwtAuthenticationFilter',
    category: 'Security',
    description: 'OncePerRequestFilter intercepting Authorization Bearer headers, validating JWT, and populating SecurityContextHolder.',
    topics: ['OncePerRequestFilter', 'Bearer token extraction', 'SecurityContextHolder', 'WebAuthenticationDetailsSource'],
    keyClasses: ['JwtAuthenticationFilter.java'],
    status: 'completed'
  },
  {
    id: 14,
    title: 'Phase 14: SecurityConfig & RBAC',
    category: 'Security',
    description: 'Spring Security 6 SecurityFilterChain configuration, stateless sessions, BCryptPasswordEncoder, CORS, and endpoint rules.',
    topics: ['SecurityFilterChain', 'SessionCreationPolicy.STATELESS', 'BCryptPasswordEncoder', 'Method Security (@PreAuthorize)'],
    keyClasses: ['SecurityConfig.java'],
    status: 'completed'
  },
  {
    id: 15,
    title: 'Phase 15: JPA Auditing Integration',
    category: 'Persistence',
    description: 'Automatic population of createdAt, updatedAt, createdBy, and lastModifiedBy via @EnableJpaAuditing and AuditorAware.',
    topics: ['@EnableJpaAuditing', 'AuditorAware<String>', 'SecurityContext auditor extraction'],
    keyClasses: ['JpaConfig.java', 'AuditorAwareImpl.java', 'BaseAuditEntity.java'],
    status: 'completed'
  },
  {
    id: 16,
    title: 'Phase 16: Authentication Controller & Service',
    category: 'Services & REST',
    description: 'Login, Register, Refresh Token, and Self Identity (/api/v1/auth/me) endpoints.',
    topics: ['AuthenticationManager', 'Token refresh logic', 'BCrypt hashing on register', 'Security context identity'],
    keyClasses: ['AuthController.java', 'AuthService.java', 'AuthServiceImpl.java'],
    status: 'completed'
  },
  {
    id: 17,
    title: 'Phase 17: Projects Controller & Service',
    category: 'Services & REST',
    description: 'Paginated project catalog, creation, update, deletion, and status filtering with RBAC checks.',
    topics: ['@PreAuthorize("hasRole(\"ADMIN\")")', 'Paginated queries', 'Cache evictions on update'],
    keyClasses: ['ProjectController.java', 'ProjectService.java', 'ProjectServiceImpl.java'],
    status: 'completed'
  },
  {
    id: 18,
    title: 'Phase 18: Tasks & Comments Controller & Service',
    category: 'Services & REST',
    description: 'Task assignment, status transitions, optimistic locking, and nested comment threads.',
    topics: ['Task assignment notifications', 'Comments thread', 'Optimistic lock handling'],
    keyClasses: ['TaskController.java', 'TaskService.java', 'TaskServiceImpl.java'],
    status: 'completed'
  },
  {
    id: 19,
    title: 'Phase 19: Spring Cache & Ehcache 3 Configuration',
    category: 'Caching',
    description: '@EnableCaching with Ehcache 3 XML configuration for caching frequent read queries and evicting on mutative operations.',
    topics: ['@Cacheable', '@CacheEvict', 'Ehcache 3 xml config', 'Cache manager setup'],
    keyClasses: ['CacheConfig.java', 'ehcache.xml'],
    status: 'completed'
  },
  {
    id: 20,
    title: 'Phase 20: WebSocket & STOMP Real-Time Messaging',
    category: 'Real-Time',
    description: 'WebSocket endpoint /ws with SockJS fallback and STOMP message broker for real-time task notifications.',
    topics: ['@EnableWebSocketMessageBroker', 'StompEndpointRegistry', 'SimpMessagingTemplate', 'User destination queues'],
    keyClasses: ['WebSocketConfig.java', 'NotificationWebSocketService.java'],
    status: 'completed'
  },
  {
    id: 21,
    title: 'Phase 21: File Storage & Avatar Service',
    category: 'Storage',
    description: 'Local file system storage service with UUID filename generation, subdirectories, resource downloading, and MIME verification.',
    topics: ['MultipartFile handling', 'Path traversal protection', 'UrlResource download', 'MIME type verification'],
    keyClasses: ['LocalFileStorageService.java', 'DocumentController.java', 'DocumentServiceImpl.java'],
    status: 'completed'
  },
  {
    id: 22,
    title: 'Phase 22: Scheduled Background Tasks (@Scheduled)',
    category: 'Scheduling',
    description: 'Cron scheduling for checking overdue tasks, heartbeats, and nightly file storage maintenance.',
    topics: ['@EnableScheduling', '@Scheduled(cron=...)', 'Cron expressions', 'Automated email alerts'],
    keyClasses: ['TaskReminderScheduler.java', 'CleanupScheduler.java'],
    status: 'completed'
  },
  {
    id: 23,
    title: 'Phase 23: JdbcTemplate Reporting Service',
    category: 'Reporting & Queries',
    description: 'Direct SQL execution using NamedParameterJdbcTemplate for high-performance aggregate stats and custom dashboard reports.',
    topics: ['NamedParameterJdbcTemplate', 'Custom DTO mapping', 'Aggregate SQL queries'],
    keyClasses: ['ReportJdbcRepository.java'],
    status: 'completed'
  },
  {
    id: 24,
    title: 'Phase 24: External WebClient Integration',
    category: 'Integration',
    description: 'Spring WebClient calls for external HTTP services with non-blocking reactive calls, timeouts, and fallback resilience.',
    topics: ['WebClient', 'Timeout handling', 'Fallback resilience', 'Error handling'],
    keyClasses: ['ExternalApiClient.java'],
    status: 'completed'
  },
  {
    id: 25,
    title: 'Phase 25: OpenApi / Swagger Specification',
    category: 'Documentation',
    description: 'OpenAPI 3.0 specs with SpringDoc, custom Bearer Authentication scheme, and Swagger UI at /swagger-ui.html.',
    topics: ['SpringDoc OpenAPI 3', 'Swagger UI', 'Bearer JWT SecurityScheme', 'API Metadata'],
    keyClasses: ['OpenApiConfig.java'],
    status: 'completed'
  },
  {
    id: 26,
    title: 'Phase 26: Spring Boot Actuator & Health',
    category: 'Monitoring',
    description: 'Actuator management endpoints (/actuator/health, /actuator/info, /actuator/metrics) exposed for monitoring.',
    topics: ['Spring Boot Actuator', 'Health indicators', 'Metrics collection'],
    keyClasses: ['application.yml'],
    status: 'completed'
  },
  {
    id: 27,
    title: 'Phase 27: Unit, Repository & Controller Testing',
    category: 'Testing',
    description: 'JUnit 5, Mockito, @DataJpaTest, and @WebMvcTest for full test coverage across layers.',
    topics: ['JUnit 5 & Mockito', '@DataJpaTest slice testing', '@WebMvcTest controller testing', 'Spring Security Test'],
    keyClasses: ['UserServiceTest.java', 'ProjectControllerTest.java', 'UserRepositoryTest.java'],
    status: 'completed'
  },
  {
    id: 28,
    title: 'Phase 28: Docker & Multi-Stage Deployment',
    category: 'DevOps & Docker',
    description: 'Multi-stage Dockerfile (Maven builder + Temurin Alpine JRE) and Docker Compose with PostgreSQL 16 & MailHog.',
    topics: ['Multi-stage Dockerfile', 'Docker Compose orchestrator', 'PostgreSQL 16 container', 'MailHog SMTP capture'],
    keyClasses: ['Dockerfile', 'docker-compose.yml'],
    status: 'completed'
  }
];
