# EnterpriseHub — Complete Spring Boot 3 Enterprise Master Project

**EnterpriseHub** is a production-grade, clean-architecture Spring Boot 3 enterprise application built with Java 17, Spring Security (JWT), Spring Data JPA, Hibernate, JDBC Template, H2 / PostgreSQL, Spring Cache (Ehcache 3), WebSockets (STOMP), Mail, Actuator, Flyway Migrations, JUnit 5, Mockito, and Docker.

---

## 🚀 How to Run EnterpriseHub

You can run EnterpriseHub using any of the following methods:

### Option 1: Running with Maven & Embedded H2 Database (Easiest for Local Dev)

#### Requirements
* **Java 17** or higher (`java -version`)
* **Maven 3.8+** (`mvn -version`)

#### Commands
```bash
# 1. Navigate to the complete-example directory
cd complete-example

# 2. Build the project & run unit tests
mvn clean package

# 3. Start the Spring Boot Application with dev profile (uses embedded H2 DB)
mvn spring-boot:run
```

Once started, the server will run on `http://localhost:8080`.

* **Swagger UI (Interactive API Docs)**: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
* **H2 Console**: [http://localhost:8080/h2-console](http://localhost:8080/h2-console)
  * **JDBC URL**: `jdbc:h2:mem:enterprisehubdb`
  * **User**: `sa`
  * **Password**: `password`
* **Actuator Health Endpoint**: [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health)

---

### Option 2: Running with Docker Compose (Full Enterprise Stack with PostgreSQL & MailHog)

Docker Compose provisions the Spring Boot app, PostgreSQL 16 database, and MailHog SMTP Web UI automatically.

#### Requirements
* **Docker** & **Docker Compose**

#### Commands
```bash
cd complete-example

# Build and launch all services in detached mode
docker-compose up -d --build

# View real-time application logs
docker-compose logs -f app
```

#### Stack Endpoints
* **EnterpriseHub API**: `http://localhost:8080`
* **MailHog Web UI (Captured Emails)**: `http://localhost:8025`
* **PostgreSQL Database**: `localhost:5432` (User: `postgres`, Password: `postgres`, DB: `enterprisehub`)

To stop the services:
```bash
docker-compose down
```

---

### Option 3: Running Tests

Execute unit, repository slice, and controller tests with Maven:
```bash
mvn test
```

---

## 🔑 Default Seed Users & Passwords

The system automatically initializes default roles and seed accounts on startup (via `V2__create_roles.sql` and `data.sql`):

| Username | Default Password | Granted Roles | Email |
| :--- | :--- | :--- | :--- |
| `admin` | `Password123!` | `ROLE_ADMIN`, `ROLE_USER` | `admin@enterprisehub.com` |
| `manager1` | `Password123!` | `ROLE_MANAGER`, `ROLE_USER` | `manager@enterprisehub.com` |
| `john_doe` | `Password123!` | `ROLE_USER` | `john@enterprisehub.com` |

---

## 📡 Essential REST API Endpoints Overview

### 1. Authentication
* `POST /api/v1/auth/login` — Authenticate and receive JWT Access Token & Refresh Token
* `POST /api/v1/auth/register` — Register a new user
* `POST /api/v1/auth/refresh` — Refresh access token
* `GET /api/v1/auth/me` — Current user context

### 2. Projects Management
* `GET /api/v1/projects` — Paginated projects (`?status=IN_PROGRESS&page=0&size=10`)
* `POST /api/v1/projects` — Create project (`ROLE_MANAGER` or `ROLE_ADMIN`)
* `GET /api/v1/projects/{id}` — Project details (Ehcache cached)
* `PUT /api/v1/projects/{id}` — Update project
* `DELETE /api/v1/projects/{id}` — Delete project (`ROLE_ADMIN`)

### 3. Task Management & Real-time WebSockets
* `GET /api/v1/tasks` — Paginated tasks (`?projectId=1&assignedUserId=2`)
* `POST /api/v1/tasks` — Create task & send STOMP WebSocket notification to assigned user
* `POST /api/v1/tasks/{taskId}/comments` — Add comment to task

### 4. Document & Image Storage
* `POST /api/v1/documents/upload` — Upload document (Multipart)
* `GET /api/v1/documents/{id}` — Download document
* `POST /api/v1/users/{id}/avatar` — Upload profile avatar image

### 5. Notifications & System Statistics
* `GET /api/v1/notifications` — Retrieve notifications
* `GET /actuator/health` — System health check & metrics

---

## 🛠 Project Architecture

```
complete-example/src/main/java/com/example/enterprisehub/
├── config/             # Security, OpenAPI, Cache (Ehcache), WebSockets, JPA, Mail
├── controller/         # REST Controllers with @RestController, Swagger & @PreAuthorize
├── dto/                # Request / Response DTOs with Bean Validation annotations
├── entity/             # JPA Entities (@Entity, @ManyToOne, Auditing, Versioning)
├── exception/          # Custom exceptions & @RestControllerAdvice GlobalExceptionHandler
├── jdbc/               # JdbcTemplate & NamedParameterJdbcTemplate for reporting
├── mapper/             # MapStruct / Spring component DTO Mappers
├── repository/         # Spring Data JPA Repositories (Derived queries, JPQL, Specifications)
├── scheduler/          # @Scheduled Cron tasks for overdue tasks & notifications
├── security/           # JWT Filter, CustomUserDetailsService, BCrypt, SecurityContext
├── service/            # Business Logic interfaces & @Transactional implementations
├── storage/            # File & Image Storage Service
└── websocket/          # STOMP / WebSocket Notification Messaging Service
```
