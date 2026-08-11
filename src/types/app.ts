export interface User {
  id: number;
  username: string;
  email: string;
  roles: string[];
  firstName?: string;
  lastName?: string;
  department?: string;
  avatarUrl?: string;
  avatarPath?: string;
  enabled?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  status: 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';
  taskCount: number;
  createdAt: string;
  owner?: User | null;
}

export interface TaskComment {
  id: number;
  author: string;
  content: string;
  createdAt: string;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'COMPLETED' | 'BLOCKED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  assignedTo: string;
  assignedUserId: number | null;
  assignedUser?: { id: number; username: string } | null;
  projectId: number;
  commentCount: number;
}

export interface DocumentFile {
  id: number;
  filename: string;
  contentType: string;
  sizeBytes: number;
  uploadedBy: string;
  uploadedAt: string;
}

export interface TeamMember {
  id: number;
  name: string;
  username: string;
  email: string;
  role: 'ROLE_ADMIN' | 'ROLE_MANAGER' | 'ROLE_USER';
  title?: string;
  department?: string;
  avatar?: string;
  status?: 'active' | 'away' | 'offline';
}
