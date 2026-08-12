-- Seed data for EnterpriseHub initial startup
-- Passwords encoded with BCrypt (password: Password123!) -> $2b$10$ODCEM5GI.qgK5.iMzo03wOjvIg.wQJjKrQkqAbuHlh7hn6UDELS6S

INSERT INTO users (username, email, password, first_name, last_name, enabled, created_at, updated_at)
VALUES 
('admin', 'admin@enterprisehub.com', '$2b$10$ODCEM5GI.qgK5.iMzo03wOjvIg.wQJjKrQkqAbuHlh7hn6UDELS6S', 'System', 'Administrator', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('manager1', 'manager@enterprisehub.com', '$2b$10$ODCEM5GI.qgK5.iMzo03wOjvIg.wQJjKrQkqAbuHlh7hn6UDELS6S', 'Sarah', 'Connor', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('john_doe', 'john@enterprisehub.com', '$2b$10$ODCEM5GI.qgK5.iMzo03wOjvIg.wQJjKrQkqAbuHlh7hn6UDELS6S', 'John', 'Doe', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (username) DO NOTHING;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r WHERE u.username = 'admin' AND r.name = 'ROLE_ADMIN'
ON CONFLICT DO NOTHING;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r WHERE u.username = 'manager1' AND r.name = 'ROLE_MANAGER'
ON CONFLICT DO NOTHING;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u, roles r WHERE u.username = 'john_doe' AND r.name = 'ROLE_USER'
ON CONFLICT DO NOTHING;

INSERT INTO projects (name, description, status, owner_id, created_at, updated_at)
SELECT 'Cloud Migration 2026', 'Migrating core monolith to Kubernetes on GCP', 'IN_PROGRESS', u.id, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM users u WHERE u.username = 'manager1'
ON CONFLICT DO NOTHING;

INSERT INTO tasks (title, description, status, priority, due_date, project_id, assigned_user_id, version, created_at, updated_at)
SELECT 'Setup Helm Charts', 'Create Helm templates for Spring Boot microservices', 'IN_PROGRESS', 'HIGH', CURRENT_TIMESTAMP + INTERVAL '7 DAY', p.id, u.id, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM projects p, users u WHERE p.name = 'Cloud Migration 2026' AND u.username = 'john_doe'
ON CONFLICT DO NOTHING;
