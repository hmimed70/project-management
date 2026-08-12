/// <reference types="vite/client" />

import { DocumentFile, Project, Task, TaskComment, TeamMember, User } from '../types/app';

export interface AuthUser extends User {
  enabled?: boolean;
  createdAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInMs: number;
  user: AuthUser;
}

export interface CreateProjectPayload {
  name: string;
  description?: string;
  status?: Project['status'];
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  priority?: Task['priority'];
  status?: Task['status'];
  assignedUserId?: number | null;
  projectId: number;
}

export interface UpdateTaskPayload {
  title: string;
  description?: string;
  status?: Task['status'];
  priority?: Task['priority'];
  assignedUserId?: number | null;
}

export interface CreateUserPayload {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  roles: string[];
}

export interface UpdateUserPayload {
  email: string;
  firstName: string;
  lastName: string;
  enabled: boolean;
  roles: string[];
}

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  read: boolean;
  createdAt?: string;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

// --- Spring Boot DTO shapes (snake/camel as returned by the backend) ---

interface PageResponse<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

interface UserDto {
  id: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  enabled?: boolean;
  avatarPath?: string;
  roles?: string[];
  createdAt?: string;
  updatedAt?: string;
}

interface ProjectDto {
  id: number;
  name: string;
  description: string;
  status: Project['status'];
  owner?: UserDto | null;
  taskCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

interface TaskDto {
  id: number;
  title: string;
  description: string;
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'BLOCKED';
  priority: Task['priority'];
  dueDate?: string | null;
  projectId: number;
  projectName?: string;
  assignedUser?: UserDto | null;
  createdAt?: string;
  updatedAt?: string;
}

interface CommentDto {
  id: number;
  content: string;
  taskId?: number;
  author?: UserDto;
  createdAt?: string;
}

interface DocumentDto {
  id: number;
  filename: string;
  originalFilename: string;
  contentType: string;
  size: number;
  uploadedBy?: UserDto;
  createdAt?: string;
}

const TOKEN_KEY = 'enterprisehub_access_token';
const REFRESH_KEY = 'enterprisehub_refresh_token';
const USER_KEY = 'enterprisehub_current_user';

export const authStore = {
  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  setToken(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  get refreshToken(): string | null {
    return localStorage.getItem(REFRESH_KEY);
  },
  setRefreshToken(token: string) {
    localStorage.setItem(REFRESH_KEY, token);
  },
  get user(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  },
  setUser(user: AuthUser) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

const API_BASE: string = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1';

async function request<T>(path: string, options: RequestInit = {}, isMultipart = false): Promise<T> {
  const headers: Record<string, string> = {};
  if (!isMultipart) headers['Content-Type'] = 'application/json';
  const token = authStore.token;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(0, 'Network error: could not reach the API server. Is Spring Boot running on port 8080?');
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const body = data as { message?: unknown; error?: unknown };
    const message =
      typeof body?.message === 'string' ? body.message :
      typeof body?.error === 'string' ? body.error :
      `Request failed (${res.status})`;
    throw new ApiError(res.status, message);
  }

  return data as T;
}

async function fetchPage<T>(path: string): Promise<T[]> {
  const page = await request<PageResponse<T>>(`${path}?page=0&size=100`);
  return page.content ?? [];
}

// --- DTO -> UI type mappers ---

const toUser = (u: UserDto): AuthUser => ({
  id: u.id,
  username: u.username,
  email: u.email,
  roles: u.roles ?? [],
  firstName: u.firstName,
  lastName: u.lastName,
  enabled: u.enabled,
  avatarPath: u.avatarPath,
  createdAt: u.createdAt,
  updatedAt: u.updatedAt,
});

const toProject = (p: ProjectDto): Project => ({
  id: p.id,
  name: p.name,
  description: p.description ?? '',
  status: p.status,
  taskCount: p.taskCount ?? 0,
  createdAt: p.createdAt ?? '',
  owner: p.owner ? toUser(p.owner) : null,
});

const toTask = (t: TaskDto): Task => ({
  id: t.id,
  title: t.title,
  description: t.description ?? '',
  status: t.status === 'DONE' ? 'COMPLETED' : t.status,
  priority: t.priority,
  assignedTo: t.assignedUser?.username ?? 'Unassigned',
  assignedUserId: t.assignedUser?.id ?? null,
  assignedUser: t.assignedUser ? { id: t.assignedUser.id, username: t.assignedUser.username } : null,
  projectId: t.projectId,
  commentCount: 0,
});

// UI statuses -> Spring TaskStatus (COMPLETED maps to DONE; the rest match)
const toApiStatus = (s: Task['status']): TaskDto['status'] =>
  s === 'COMPLETED' ? 'DONE' : s;

const toComment = (c: CommentDto): TaskComment => ({
  id: c.id,
  author: c.author?.username ?? 'Unknown',
  content: c.content,
  createdAt: c.createdAt ?? '',
});

const toDocument = (d: DocumentDto): DocumentFile => ({
  id: d.id,
  filename: d.originalFilename || d.filename,
  contentType: d.contentType,
  sizeBytes: d.size,
  uploadedBy: d.uploadedBy?.username ?? 'Unknown',
  uploadedAt: d.createdAt ?? '',
});

const toTeamMember = (u: UserDto): TeamMember => ({
  id: u.id,
  name: [u.firstName, u.lastName].filter(Boolean).join(' ') || u.username,
  username: u.username,
  email: u.email,
  role: (u.roles?.[0] as TeamMember['role']) ?? 'ROLE_USER',
  avatar: u.avatarPath || undefined,
});

export const api = {
  async login(username: string, password: string): Promise<AuthResponse> {
    const res = await request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    const user = toUser(res.user);
    authStore.setToken(res.accessToken);
    authStore.setRefreshToken(res.refreshToken);
    authStore.setUser(user);
    return { ...res, user };
  },

  async register(payload: {
    username: string;
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  }): Promise<AuthUser> {
    const res = await request<UserDto>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return toUser(res);
  },

  async refresh(): Promise<AuthResponse> {
    const res = await request<AuthResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: authStore.refreshToken }),
    });
    authStore.setToken(res.accessToken);
    if (res.refreshToken) authStore.setRefreshToken(res.refreshToken);
    if (res.user) authStore.setUser(toUser(res.user));
    return res;
  },

  async me(): Promise<AuthUser> {
    const res = await request<UserDto>('/auth/me');
    const user = toUser(res);
    authStore.setUser(user);
    return user;
  },

  logout() {
    authStore.clear();
  },

  getProjects(): Promise<Project[]> {
    return fetchPage<ProjectDto>('/projects').then((list) => list.map(toProject));
  },

  createProject(payload: CreateProjectPayload): Promise<Project> {
    return request<ProjectDto>('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then(toProject);
  },

  deleteProject(id: number): Promise<void> {
    return request<void>(`/projects/${id}`, { method: 'DELETE' });
  },

  getTasks(): Promise<Task[]> {
    return fetchPage<TaskDto>('/tasks').then((list) => list.map(toTask));
  },

  createTask(payload: CreateTaskPayload): Promise<Task> {
    return request<TaskDto>('/tasks', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        status: payload.status ? toApiStatus(payload.status) : undefined,
      }),
    }).then(toTask);
  },

  updateTask(id: number, patch: UpdateTaskPayload): Promise<Task> {
    return request<TaskDto>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        ...patch,
        status: patch.status ? toApiStatus(patch.status) : undefined,
      }),
    }).then(toTask);
  },

  getTaskComments(taskId: number): Promise<TaskComment[]> {
    return request<CommentDto[]>(`/tasks/${taskId}/comments`).then((list) =>
      list.map(toComment)
    );
  },

  addComment(taskId: number, content: string): Promise<TaskComment> {
    return request<CommentDto>(`/tasks/${taskId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }).then(toComment);
  },

  getDocuments(): Promise<DocumentFile[]> {
    return fetchPage<DocumentDto>('/documents').then((list) => list.map(toDocument));
  },

  uploadDocument(file: File): Promise<DocumentFile> {
    const form = new FormData();
    form.append('file', file);
    return request<DocumentDto>('/documents/upload', { method: 'POST', body: form }, true).then(
      toDocument
    );
  },

  deleteDocument(id: number): Promise<void> {
    return request<void>(`/documents/${id}`, { method: 'DELETE' });
  },

  getTeamMembers(): Promise<TeamMember[]> {
    return fetchPage<UserDto>('/users').then((list) => list.map(toTeamMember));
  },

  getUsers(): Promise<AuthUser[]> {
    return fetchPage<UserDto>('/users').then((list) => list.map(toUser));
  },

  createUser(payload: CreateUserPayload): Promise<AuthUser> {
    return request<UserDto>('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).then(toUser);
  },

  updateUser(id: number, payload: UpdateUserPayload): Promise<AuthUser> {
    return request<UserDto>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }).then(toUser);
  },

  deleteUser(id: number): Promise<void> {
    return request<void>(`/users/${id}`, { method: 'DELETE' });
  },

  getNotifications(): Promise<AppNotification[]> {
    return fetchPage<AppNotification>('/notifications').then((list) =>
      list.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        read: Boolean(n.read),
        createdAt: n.createdAt,
      }))
    );
  },

  markNotificationRead(id: number): Promise<void> {
    return request<void>(`/notifications/${id}/read`, { method: 'PUT' });
  },
};

export default api;
