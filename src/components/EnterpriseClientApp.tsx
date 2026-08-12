import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, FolderKanban, CheckSquare, Users, FileText, BarChart3,
  Search, Bell, Plus, LogOut, Eye, EyeOff, Check, AlertCircle, Sparkles,
  ChevronRight, Calendar, Clock, ArrowUpRight, Filter, Download, Upload,
  MoreVertical, Shield, User as UserIcon, Trash2, Edit3, MessageSquare,
  CheckCircle2, Building, Mail, Lock, X, Loader2
} from 'lucide-react';
import { User, Project, Task, TaskComment, DocumentFile, TeamMember } from '../types/app';
import { api, ApiError, authStore, AuthUser, AppNotification } from '../api/client';
import { stompClient } from '../api/stompClient';

const apiLoginTokenExists = () => Boolean(authStore.token);
const storedUser = (): User | null => authStore.user;

export const EnterpriseClientApp: React.FC = () => {
  // Auth state
  const [authState, setAuthState] = useState<'login' | 'register' | 'authenticated'>(() =>
    apiLoginTokenExists() ? 'authenticated' : 'login'
  );

  // Current authenticated user state
  const [currentUser, setCurrentUser] = useState<User>(() => storedUser() ?? {
    id: 1,
    username: 'admin',
    email: 'admin@enterprisehub.com',
    roles: ['ROLE_ADMIN'],
    department: 'Platform Engineering'
  });

  // Data loading flag
  const [loadingData, setLoadingData] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('admin');
  const [loginPassword, setLoginPassword] = useState('Password123!');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Register form state
  const [regFullName, setRegFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDepartment, setRegDepartment] = useState('Engineering');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  // Active view in Dashboard
  const [activeNav, setActiveNav] = useState<'overview' | 'projects' | 'tasks' | 'team' | 'documents' | 'analytics'>('overview');

  // Mobile sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Notifications state (real REST API + STOMP push)
  const [showNotificationsMenu, setShowNotificationsMenu] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const timeAgo = (iso?: string): string => {
    if (!iso) return 'just now';
    const diff = Date.now() - new Date(iso).getTime();
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return new Date(iso).toLocaleDateString();
  };

  // Data State - loaded from the REST API
  const [projects, setProjects] = useState<Project[]>([]);

  const [tasks, setTasks] = useState<Task[]>([]);

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  const [users, setUsers] = useState<AuthUser[]>([]);

  const [documents, setDocuments] = useState<DocumentFile[]>([]);

  // Modals & UI Controls
  const [showCreateProjectModal, setShowCreateProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectStatus, setNewProjectStatus] = useState<Project['status']>('PLANNED');

  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<Task['priority']>('MEDIUM');
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState<number | null>(null);
  const [newTaskProjectId, setNewTaskProjectId] = useState<number>(1);

  const [selectedTaskComments, setSelectedTaskComments] = useState<Task | null>(null);
  const [commentList, setCommentList] = useState<TaskComment[]>([]);
  const [newCommentText, setNewCommentText] = useState('');

  // Admin user management (CRUD) state
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserFirstName, setNewUserFirstName] = useState('');
  const [newUserLastName, setNewUserLastName] = useState('');
  const [newUserRoles, setNewUserRoles] = useState<string[]>(['ROLE_USER']);

  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editEmail, setEditEmail] = useState('');
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEnabled, setEditEnabled] = useState(true);
  const [editRoles, setEditRoles] = useState<string[]>([]);

  const [projectSearchQuery, setProjectSearchQuery] = useState('');
  const [projectStatusFilter, setProjectStatusFilter] = useState<string>('ALL');
  const [globalSearch, setGlobalSearch] = useState('');

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const showError = (err: unknown, fallback: string) => {
    triggerToast(err instanceof ApiError ? err.message : fallback);
  };

  // Role-based access helpers (mirrors @PreAuthorize rules on the server)
  const currentRoles = currentUser.roles || [];
  const hasRole = (...allowed: string[]) => currentRoles.some(r => allowed.includes(r));
  const canCreateProject = hasRole('ROLE_ADMIN', 'ROLE_MANAGER');
  const canDeleteProject = hasRole('ROLE_ADMIN');
  const canViewTeam = hasRole('ROLE_ADMIN');
  const canManageDocuments = hasRole('ROLE_ADMIN', 'ROLE_MANAGER');
  const roleLabel = (role: string) => role.replace('ROLE_', '').toLowerCase();

  // Load workspace data from the REST API after authentication
  useEffect(() => {
    if (authState !== 'authenticated') return;
    let cancelled = false;

    (async () => {
      setLoadingData(true);
      try {
        const [proj, tsk, docs, notifs] = await Promise.all([
          api.getProjects(),
          api.getTasks(),
          api.getDocuments(),
          api.getNotifications(),
        ]);
        if (cancelled) return;
        setProjects(proj);
        setTasks(tsk);
        setDocuments(docs);
        setNotifications(notifs);

        // User directory is ADMIN-only on the backend
        if (canViewTeam) {
          try {
            const [team, allUsers] = await Promise.all([api.getTeamMembers(), api.getUsers()]);
            if (!cancelled) {
              setTeamMembers(team);
              setUsers(allUsers);
            }
          } catch (err) {
            if (!cancelled) showError(err, 'Failed to load team members.');
          }
        } else {
          setTeamMembers([]);
          setUsers([]);
        }
      } catch (err) {
        if (!cancelled) showError(err, 'Failed to load workspace data from the API.');
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authState]);

  // Live notification push over STOMP WebSocket (JWT-authenticated handshake)
  useEffect(() => {
    if (authState !== 'authenticated') return;
    const token = authStore.token;
    if (!token) return;

    stompClient.onNotification = (n) => {
      setNotifications(prev => [n, ...prev]);
      triggerToast(n.title);
    };

    stompClient.connect(token);

    return () => {
      stompClient.onNotification = null;
      stompClient.disconnect();
    };
  }, [authState]);

  // Auth Handlers
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!loginEmail) return;

    // The server treats the input as a username; strip an email domain if present
    const username = loginEmail.includes('@') ? loginEmail.split('@')[0] : loginEmail;

    try {
      const res = await api.login(username, loginPassword);
      setCurrentUser(res.user);
      setAuthState('authenticated');
      const formattedName = username.charAt(0).toUpperCase() + username.slice(1);
      triggerToast(`Welcome back, ${formattedName}! (${roleLabel(res.user.roles[0] ?? 'ROLE_USER')})`);
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Login failed. Please try again.');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regFullName || !regEmail || !regPassword) {
      setRegError('Please fill out all required fields.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }

    if (!acceptedTerms) {
      setRegError('Please accept the Terms of Service to continue.');
      return;
    }

    const username = regEmail.split('@')[0];
    const nameParts = regFullName.trim().split(/\s+/);
    const firstName = nameParts[0] ?? '';
    const lastName = nameParts.slice(1).join(' ') || firstName;

    try {
      await api.register({ username, email: regEmail, password: regPassword, firstName, lastName });
      const res = await api.login(username, regPassword);
      setCurrentUser(res.user);
      setAuthState('authenticated');
      triggerToast(`Account created successfully! Welcome to EnterpriseHub, ${regFullName}.`);
    } catch (err) {
      setRegError(err instanceof ApiError ? err.message : 'Account creation failed. Please try again.');
    }
  };

  const handleRoleDemo = async (username: string, role: string) => {
    setAuthError(null);
    try {
      const res = await api.login(username, 'Password123!');
      setCurrentUser(res.user);
      setAuthState('authenticated');
      triggerToast(`Signed in as ${res.user.username} (${role})`);
    } catch (err) {
      setAuthError(err instanceof ApiError ? err.message : 'Demo login failed.');
    }
  };

  const handleLogout = () => {
    api.logout();
    setProjects([]);
    setTasks([]);
    setDocuments([]);
    setTeamMembers([]);
    setUsers([]);
    setNotifications([]);
    setAuthState('login');
    triggerToast('Signed out safely.');
  };

  const handleMarkNotificationRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(notifications.map(n => (n.id === id ? { ...n, read: true } : n)));
    } catch (err) {
      showError(err, 'Failed to mark notification as read.');
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const unread = notifications.filter(n => !n.read);
    if (unread.length === 0) return;
    try {
      await Promise.all(unread.map(n => api.markNotificationRead(n.id)));
      setNotifications(notifications.map(n => ({ ...n, read: true })));
      triggerToast('All notifications marked as read.');
    } catch (err) {
      showError(err, 'Failed to update notifications.');
    }
  };

  // Project creation handler
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    if (!canCreateProject) {
      triggerToast('Access Denied: your role cannot create projects.');
      return;
    }

    try {
      const newProj = await api.createProject({
        name: newProjectName.trim(),
        description: newProjectDesc.trim(),
        status: newProjectStatus,
      });
      setProjects([newProj, ...projects]);
      setShowCreateProjectModal(false);
      setNewProjectName('');
      setNewProjectDesc('');
      setNewProjectStatus('PLANNED');
      triggerToast(`Project "${newProj.name}" created successfully!`);
    } catch (err) {
      showError(err, 'Failed to create project.');
    }
  };

  const handleDeleteProject = async (id: number) => {
    if (!canDeleteProject) {
      triggerToast('Access Denied: only administrators can delete projects.');
      return;
    }

    try {
      await api.deleteProject(id);
      setProjects(projects.filter(p => p.id !== id));
      setTasks(tasks.filter(t => t.projectId !== id));
      triggerToast('Project removed.');
    } catch (err) {
      showError(err, 'Failed to delete project.');
    }
  };

  // Task creation handler
  const assigneeOptions: TeamMember[] =
    teamMembers.length > 0
      ? teamMembers
      : [{
          id: currentUser.id,
          name: `@${currentUser.username}`,
          username: currentUser.username,
          email: currentUser.email,
          role: (currentUser.roles[0] ?? 'ROLE_USER') as TeamMember['role'],
        }];

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    try {
      const newTask = await api.createTask({
        title: newTaskTitle.trim(),
        description: newTaskDesc.trim(),
        priority: newTaskPriority,
        assignedUserId: newTaskAssigneeId,
        projectId: newTaskProjectId,
      });

      setTasks([newTask, ...tasks]);

      // Update project task count
      setProjects(projects.map(p => p.id === newTaskProjectId ? { ...p, taskCount: p.taskCount + 1 } : p));

      setShowCreateTaskModal(false);
      setNewTaskTitle('');
      setNewTaskDesc('');
      triggerToast(`Task "${newTask.title}" added!`);
    } catch (err) {
      showError(err, 'Failed to create task.');
    }
  };

  const handleTaskStatusChange = async (task: Task, newStatus: Task['status']) => {
    try {
      const updated = await api.updateTask(task.id, {
        title: task.title,
        description: task.description,
        status: newStatus,
        priority: task.priority,
        assignedUserId: task.assignedUserId,
      });
      setTasks(tasks.map(t => t.id === task.id ? updated : t));
      triggerToast(`Task status updated to ${newStatus.replace('_', ' ')}`);
    } catch (err) {
      showError(err, 'Failed to update task status.');
    }
  };

  const handleOpenComments = async (task: Task) => {
    setSelectedTaskComments(task);
    setCommentList([]);
    try {
      const comments = await api.getTaskComments(task.id);
      setCommentList(comments);
    } catch (err) {
      showError(err, 'Failed to load comments.');
    }
  };

  const handleCloseComments = () => {
    setSelectedTaskComments(null);
    setCommentList([]);
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskComments || !newCommentText.trim()) return;

    try {
      const comment = await api.addComment(selectedTaskComments.id, newCommentText.trim());
      setCommentList([comment, ...commentList]);
      setTasks(tasks.map(t =>
        t.id === selectedTaskComments.id ? { ...t, commentCount: (t.commentCount ?? 0) + 1 } : t
      ));
      setNewCommentText('');
      triggerToast('Comment posted.');
    } catch (err) {
      showError(err, 'Failed to post comment.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];

    try {
      const newDoc = await api.uploadDocument(file);
      setDocuments([newDoc, ...documents]);
      triggerToast(`Uploaded "${file.name}"!`);
    } catch (err) {
      showError(err, 'Upload failed.');
    }
    e.target.value = '';
  };

  const handleDeleteDocument = async (id: number) => {
    try {
      await api.deleteDocument(id);
      setDocuments(documents.filter(d => d.id !== id));
      triggerToast('Document removed.');
    } catch (err) {
      showError(err, 'Failed to delete document.');
    }
  };

  // --- Admin User CRUD handlers ---
  const ROLE_OPTIONS = ['ROLE_USER', 'ROLE_MANAGER', 'ROLE_ADMIN'];

  const toggleRole = (current: string[], role: string): string[] => {
    if (current.includes(role)) return current.filter(r => r !== role);
    return [...current, role];
  };

  const openCreateUserModal = () => {
    setNewUserName('');
    setNewUserEmail('');
    setNewUserPassword('');
    setNewUserFirstName('');
    setNewUserLastName('');
    setNewUserRoles(['ROLE_USER']);
    setShowCreateUserModal(true);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim() || !newUserPassword.trim()) return;
    if (newUserRoles.length === 0) {
      triggerToast('Select at least one role.');
      return;
    }

    try {
      const created = await api.createUser({
        username: newUserName.trim(),
        email: newUserEmail.trim(),
        password: newUserPassword,
        firstName: newUserFirstName.trim() || newUserName.trim(),
        lastName: newUserLastName.trim() || newUserName.trim(),
        roles: newUserRoles,
      });
      setUsers([created, ...users]);
      setShowCreateUserModal(false);
      triggerToast(`User "${created.username}" created (${created.roles.join(', ')}).`);
    } catch (err) {
      showError(err, 'Failed to create user.');
    }
  };

  const openEditUserModal = (u: AuthUser) => {
    setEditingUser(u);
    setEditEmail(u.email);
    setEditFirstName(u.firstName ?? '');
    setEditLastName(u.lastName ?? '');
    setEditEnabled(u.enabled !== false);
    setEditRoles([...(u.roles ?? [])]);
    setShowEditUserModal(true);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (editRoles.length === 0) {
      triggerToast('Select at least one role.');
      return;
    }

    try {
      const updated = await api.updateUser(editingUser.id, {
        email: editEmail.trim(),
        firstName: editFirstName.trim() || editingUser.username,
        lastName: editLastName.trim() || editingUser.username,
        enabled: editEnabled,
        roles: editRoles,
      });
      setUsers(users.map(u => (u.id === updated.id ? { ...u, ...updated } : u)));
      if (updated.id === currentUser.id) setCurrentUser({ ...currentUser, ...updated });
      setShowEditUserModal(false);
      setEditingUser(null);
      triggerToast(`User "@${updated.username}" updated.`);
    } catch (err) {
      showError(err, 'Failed to update user.');
    }
  };

  const handleDeleteUser = async (id: number) => {
    const target = users.find(u => u.id === id);
    if (!target) return;
    if (!window.confirm(`Delete user "@${target.username}"? Their projects are reassigned to you, their comments and notifications are removed. This cannot be undone.`)) return;

    try {
      await api.deleteUser(id);
      setUsers(users.filter(u => u.id !== id));
      setTeamMembers(teamMembers.filter(m => m.id !== id));
      triggerToast(`User "@${target.username}" deleted.`);
    } catch (err) {
      showError(err, 'Failed to delete user.');
    }
  };

  // Filtered projects
  const filteredProjects = projects.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(projectSearchQuery.toLowerCase()) ||
                          p.description.toLowerCase().includes(projectSearchQuery.toLowerCase());
    const matchesStatus = projectStatusFilter === 'ALL' || p.status === projectStatusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calculate stats
  const totalProjects = projects.length;
  const completedProjects = projects.filter(p => p.status === 'COMPLETED').length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Render Auth View if not authenticated
  if (authState !== 'authenticated') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        {/* Toast */}
        {toastMessage && (
          <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2 text-xs font-medium">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>{toastMessage}</span>
          </div>
        )}

        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-3">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-indigo-600 text-white shadow-xl shadow-indigo-600/20">
            <Building className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">EnterpriseHub</h1>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            Integrated client workspace for enterprise projects, tasks, team collaboration, and document tracking.
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 shadow-xl shadow-slate-200/50 rounded-2xl border border-slate-200 sm:px-10">
            {/* Toggle tabs */}
            <div className="flex rounded-xl bg-slate-100 p-1 mb-6">
              <button
                type="button"
                onClick={() => setAuthState('login')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                  authState === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthState('register')}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                  authState === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
            </div>

            {/* LOGIN FORM */}
            {authState === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {authError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email or Username</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="sarah.jenkins@enterprisehub.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type={showLoginPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-10 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="text-slate-600">Remember me</span>
                  </label>
                  <a href="#forgot" onClick={(e) => { e.preventDefault(); triggerToast('Password reset link sent to your email.'); }} className="text-indigo-600 hover:text-indigo-700 font-medium">Forgot password?</a>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-xl shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
                >
                  <span>Sign In to Workspace</span>
                  <ChevronRight className="w-4 h-4" />
                </button>

                <div className="pt-2 border-t border-slate-100 text-center">
                  <p className="text-[11px] text-slate-400 mb-2">Or jump in as a role to test RBAC:</p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleRoleDemo('admin', 'ROLE_ADMIN')}
                      className="py-2 bg-slate-100 hover:bg-indigo-50 text-slate-700 text-[11px] font-semibold rounded-xl transition-colors flex flex-col items-center gap-0.5"
                    >
                      <Shield className="w-3.5 h-3.5 text-red-500" />
                      <span>Admin</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRoleDemo('manager1', 'ROLE_MANAGER')}
                      className="py-2 bg-slate-100 hover:bg-indigo-50 text-slate-700 text-[11px] font-semibold rounded-xl transition-colors flex flex-col items-center gap-0.5"
                    >
                      <Shield className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Manager</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRoleDemo('john_doe', 'ROLE_USER')}
                      className="py-2 bg-slate-100 hover:bg-indigo-50 text-slate-700 text-[11px] font-semibold rounded-xl transition-colors flex flex-col items-center gap-0.5"
                    >
                      <Shield className="w-3.5 h-3.5 text-slate-400" />
                      <span>User</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* REGISTER FORM */}
            {authState === 'register' && (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                {regError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{regError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    placeholder="Sarah Jenkins"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Work Email *</label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="sarah@company.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <select
                    value={regDepartment}
                    onChange={(e) => setRegDepartment(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Product Strategy">Product Strategy</option>
                    <option value="Design">Design</option>
                    <option value="Operations">Operations</option>
                    <option value="Data Platform">Data Platform</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Password *</label>
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Confirm *</label>
                    <input
                      type={showRegPassword ? 'text' : 'password'}
                      required
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    id="terms"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="terms" className="text-slate-600">
                    I agree to the <span className="text-indigo-600 font-medium">Terms of Service</span> & Privacy Policy.
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-xl shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2"
                >
                  <span>Create Enterprise Account</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // AUTHENTICATED CLIENT DASHBOARD VIEW
  return (
    <div className="min-h-screen bg-slate-50 flex text-slate-900">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-fade-in text-xs font-medium">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* LEFT SIDEBAR NAVIGATION */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        {/* Logo Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-900 tracking-tight">EnterpriseHub</h2>
              <p className="text-[10px] text-slate-400 font-medium">Workspace Client v3.2</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <button
            onClick={() => { setActiveNav('overview'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
              activeNav === 'overview'
                ? 'bg-indigo-50 text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard Overview</span>
          </button>

          <button
            onClick={() => { setActiveNav('projects'); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
              activeNav === 'projects'
                ? 'bg-indigo-50 text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-3">
              <FolderKanban className="w-4 h-4" />
              <span>Projects</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
              {projects.length}
            </span>
          </button>

          <button
            onClick={() => { setActiveNav('tasks'); setSidebarOpen(false); }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
              activeNav === 'tasks'
                ? 'bg-indigo-50 text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-3">
              <CheckSquare className="w-4 h-4" />
              <span>Tasks & Board</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
              {tasks.length}
            </span>
          </button>

          {canViewTeam && (
            <button
              onClick={() => { setActiveNav('team'); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeNav === 'team'
                  ? 'bg-indigo-50 text-indigo-600 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Team Members</span>
            </button>
          )}

          <button
            onClick={() => { setActiveNav('documents'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
              activeNav === 'documents'
                ? 'bg-indigo-50 text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Documents</span>
          </button>

          <button
            onClick={() => { setActiveNav('analytics'); setSidebarOpen(false); }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
              activeNav === 'analytics'
                ? 'bg-indigo-50 text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Analytics</span>
          </button>
        </nav>

        {/* User Card at Bottom */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-semibold flex items-center justify-center text-xs shadow-sm">
                {currentUser.username.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">@{currentUser.username}</p>
                <p className="text-[10px] text-slate-500 truncate">{currentUser.email}</p>
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 mt-1 rounded-md text-[9px] font-bold uppercase tracking-wide ${
                  hasRole('ROLE_ADMIN') ? 'bg-red-50 text-red-600' :
                  hasRole('ROLE_MANAGER') ? 'bg-indigo-50 text-indigo-600' :
                  'bg-slate-100 text-slate-500'
                }`}>
                  <Shield className="w-2.5 h-2.5" />
                  {currentRoles[0] || 'ROLE_USER'}
                </span>
              </div>
            </div>
          <button
            onClick={handleLogout}
            className="w-full py-2 px-3 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-medium transition-colors flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Bar Header */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-xl"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {/* Global Search */}
            <div className="relative hidden sm:block w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search projects, tasks, files..."
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="w-full bg-slate-100 border border-slate-200 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick Actions */}
            {canCreateProject && (
              <button
                onClick={() => setShowCreateProjectModal(true)}
                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium shadow-sm flex items-center gap-2 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">New Project</span>
              </button>
            )}

            {/* Notification Bell Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotificationsMenu(!showNotificationsMenu)}
                className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl relative transition-colors"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotificationsMenu && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-bold text-slate-900">Notifications</span>
                    <button
                      onClick={handleMarkAllNotificationsRead}
                      disabled={unreadCount === 0}
                      className="text-[10px] text-indigo-600 hover:underline font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {notifications.length === 0 && (
                      <p className="text-xs text-slate-400 italic text-center py-4">No notifications yet.</p>
                    )}
                    {notifications.map(n => (
                      <button
                        key={n.id}
                        onClick={() => { if (!n.read) handleMarkNotificationRead(n.id); }}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs space-y-1 transition-colors cursor-pointer ${
                          n.read ? 'bg-slate-50 border-slate-100' : 'bg-indigo-50/60 border-indigo-100 hover:bg-indigo-50'
                        }`}
                      >
                        <div className="flex justify-between items-center gap-2">
                          <span className="font-semibold text-slate-900">{n.title}</span>
                          <span className="text-[10px] text-slate-400 shrink-0">{timeAgo(n.createdAt)}</span>
                        </div>
                        <p className="text-slate-600 text-[11px]">{n.message}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* MAIN BODY PAGES */}
        <main className="p-6 space-y-6 max-w-7xl mx-auto w-full relative">
          {loadingData && (
            <div className="absolute inset-0 z-20 bg-slate-50/85 backdrop-blur-sm flex flex-col items-center justify-center gap-3 rounded-2xl">
              <Loader2 className="w-7 h-7 text-indigo-600 animate-spin" />
              <p className="text-xs text-slate-500 font-medium">Loading workspace data from the API...</p>
            </div>
          )}

          {/* VIEW 1: OVERVIEW DASHBOARD */}
          {activeNav === 'overview' && (
            <div className="space-y-6">
              {/* Welcome Banner */}
              <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                    Enterprise WorkSpace Active
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/30 text-amber-200 border border-amber-400/30 inline-flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    {currentRoles[0] || 'ROLE_USER'}
                    {canCreateProject ? ' · can create projects' : ' · read only'}
                  </span>
                  <h1 className="text-xl font-bold tracking-tight">Welcome back, @{currentUser.username}! 👋</h1>
                  <p className="text-xs text-indigo-200 max-w-xl">
                    You have {projects.filter(p => p.status === 'IN_PROGRESS').length} projects in progress and {tasks.filter(t => t.status === 'TODO').length} pending tasks requiring team attention today.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveNav('projects')}
                    className="px-4 py-2 bg-white text-indigo-900 hover:bg-indigo-50 rounded-xl text-xs font-semibold shadow-md transition-colors"
                  >
                    View Projects
                  </button>
                  <button
                    onClick={() => setActiveNav('tasks')}
                    className="px-4 py-2 bg-indigo-700/60 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold border border-indigo-500/50 transition-colors"
                  >
                    My Tasks
                  </button>
                </div>
              </div>

              {/* Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">Active Projects</span>
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                      <FolderKanban className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-slate-900">{totalProjects}</span>
                    <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-0.5">
                      <ArrowUpRight className="w-3 h-3" /> +1 this month
                    </span>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">Task Completion</span>
                    <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-slate-900">{taskCompletionRate}%</span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {completedTasks}/{totalTasks} tasks done
                    </span>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">Team Directory</span>
                    <div className="p-2 bg-sky-50 text-sky-600 rounded-xl">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-slate-900">{teamMembers.length}</span>
                    <span className="text-[11px] font-medium text-emerald-600">
                      4 active now
                    </span>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">Documents Repository</span>
                    <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                      <FileText className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-slate-900">{documents.length}</span>
                    <span className="text-[11px] font-medium text-slate-500">
                      3.7 MB total
                    </span>
                  </div>
                </div>
              </div>

              {/* Main Workspace Summary Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Active Projects List */}
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Active Workspace Projects</h3>
                      <p className="text-xs text-slate-500">Current initiatives and overall status</p>
                    </div>
                    <button
                      onClick={() => setActiveNav('projects')}
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1"
                    >
                      <span>View All</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {projects.map((p) => (
                      <div key={p.id} className="p-4 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 space-y-2 transition-all">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-xs text-slate-900">{p.name}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            p.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' :
                            p.status === 'IN_PROGRESS' ? 'bg-indigo-100 text-indigo-700' :
                            'bg-slate-200 text-slate-700'
                          }`}>
                            {p.status.replace('_', ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-1">{p.description}</p>

                        {/* Progress Bar */}
                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between text-[10px] text-slate-500">
                            <span>Progress</span>
                            <span>{p.status === 'COMPLETED' ? '100%' : p.status === 'IN_PROGRESS' ? '65%' : '15%'}</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                p.status === 'COMPLETED' ? 'bg-emerald-500' : p.status === 'IN_PROGRESS' ? 'bg-indigo-600' : 'bg-slate-400'
                              }`}
                              style={{ width: p.status === 'COMPLETED' ? '100%' : p.status === 'IN_PROGRESS' ? '65%' : '15%' }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Team Activity Feed */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Recent Activity</h3>
                    <p className="text-xs text-slate-500">Team workflow updates</p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex gap-3 text-xs">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0">
                        AC
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-slate-900"><strong className="font-semibold">Alex Chen</strong> uploaded <code className="text-indigo-600">architecture_v3.pdf</code></p>
                        <p className="text-[10px] text-slate-400">10 minutes ago</p>
                      </div>
                    </div>

                    <div className="flex gap-3 text-xs">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center shrink-0">
                        SJ
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-slate-900"><strong className="font-semibold">Sarah Jenkins</strong> completed <span className="text-slate-700 font-medium font-mono text-[11px]">JWT Auth Filter</span> task</p>
                        <p className="text-[10px] text-slate-400">1 hour ago</p>
                      </div>
                    </div>

                    <div className="flex gap-3 text-xs">
                      <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 font-bold flex items-center justify-center shrink-0">
                        MV
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-slate-900"><strong className="font-semibold">Marcus Vance</strong> moved task to <span className="font-semibold text-amber-700">IN PROGRESS</span></p>
                        <p className="text-[10px] text-slate-400">3 hours ago</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: PROJECTS MANAGEMENT */}
          {activeNav === 'projects' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h1 className="text-lg font-bold text-slate-900">Projects Directory</h1>
                  <p className="text-xs text-slate-500">Manage organizational initiatives, timelines, and status</p>
                </div>
                {canCreateProject ? (
                  <button
                    onClick={() => setShowCreateProjectModal(true)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/20 flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Project</span>
                  </button>
                ) : (
                  <span className="px-4 py-2 bg-slate-100 text-slate-400 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-not-allowed" title="Requires Manager or Admin role">
                    <Lock className="w-4 h-4" />
                    <span>Create Project</span>
                  </span>
                )}
              </div>

              {/* Search & Filter */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search projects by name or description..."
                    value={projectSearchQuery}
                    onChange={(e) => setProjectSearchQuery(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <select
                  value={projectStatusFilter}
                  onChange={(e) => setProjectStatusFilter(e.target.value)}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-indigo-600"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="PLANNED">Planned</option>
                </select>
              </div>

              {/* Projects Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProjects.map((project) => (
                  <div key={project.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm hover:border-slate-300 transition-all flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900">{project.name}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          project.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' :
                          project.status === 'IN_PROGRESS' ? 'bg-indigo-100 text-indigo-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {project.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{project.description}</p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Created {project.createdAt}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-700">{project.taskCount} tasks</span>
                        {canDeleteProject && (
                          <button
                            onClick={() => handleDeleteProject(project.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Project (Admin only)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 3: TASKS & KANBAN */}
          {activeNav === 'tasks' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h1 className="text-lg font-bold text-slate-900">Task Board</h1>
                  <p className="text-xs text-slate-500">Track and manage task execution across all projects</p>
                </div>
                <button
                  onClick={() => setShowCreateTaskModal(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/20 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Task</span>
                </button>
              </div>

              {/* Kanban Columns */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED', 'BLOCKED'] as const).map((columnStatus) => {
                  const colTasks = tasks.filter(t => t.status === columnStatus);
                  const columnTitle = columnStatus === 'TODO' ? 'To Do' :
                                      columnStatus === 'IN_PROGRESS' ? 'In Progress' :
                                      columnStatus === 'IN_REVIEW' ? 'Under Review' :
                                      columnStatus === 'BLOCKED' ? 'Blocked' : 'Completed';

                  return (
                    <div key={columnStatus} className="bg-slate-100/70 p-3.5 rounded-2xl space-y-3 border border-slate-200/60 min-h-[450px]">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-bold text-slate-700">{columnTitle}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-600 shadow-sm">
                          {colTasks.length}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {colTasks.map((task) => (
                          <div key={task.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-2 hover:border-indigo-300 transition-all">
                            <div className="flex items-center justify-between">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono ${
                                task.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                                task.priority === 'HIGH' ? 'bg-amber-100 text-amber-700' :
                                'bg-slate-100 text-slate-600'
                              }`}>
                                {task.priority}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">#{task.id}</span>
                            </div>

                            <h4 className="text-xs font-semibold text-slate-900">{task.title}</h4>
                            <p className="text-[11px] text-slate-600 line-clamp-2">{task.description}</p>

                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                              <span className="text-[10px] text-slate-500">@{task.assignedTo}</span>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleOpenComments(task)}
                                  className="p-1 text-slate-400 hover:text-indigo-600 text-[10px] flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>{task.commentCount ?? 0}</span>
                                </button>

                                <select
                                  value={task.status}
                                  onChange={(e) => handleTaskStatusChange(task, e.target.value as Task['status'])}
                                  className="text-[10px] bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-slate-700 focus:outline-none"
                                >
                                  <option value="TODO">To Do</option>
                                  <option value="IN_PROGRESS">In Progress</option>
                                  <option value="IN_REVIEW">In Review</option>
                                  <option value="COMPLETED">Completed</option>
                                  <option value="BLOCKED">Blocked</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        ))}

                        {colTasks.length === 0 && (
                          <div className="p-6 text-center text-slate-400 text-xs italic">
                            No tasks
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW 4: TEAM MEMBERS */}
          {activeNav === 'team' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h1 className="text-lg font-bold text-slate-900">User Management</h1>
                  <p className="text-xs text-slate-500">Create accounts, assign roles, enable or remove organization members (ADMIN)</p>
                </div>
                <button
                  onClick={openCreateUserModal}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/20 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add User</span>
                </button>
              </div>

              {/* User stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[11px] font-medium text-slate-500">Total Accounts</p>
                  <p className="text-2xl font-bold text-slate-900">{users.length}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[11px] font-medium text-slate-500">Active</p>
                  <p className="text-2xl font-bold text-emerald-600">{users.filter(u => u.enabled !== false).length}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[11px] font-medium text-slate-500">Admins</p>
                  <p className="text-2xl font-bold text-red-600">{users.filter(u => u.roles.includes('ROLE_ADMIN')).length}</p>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[11px] font-medium text-slate-500">Managers</p>
                  <p className="text-2xl font-bold text-indigo-600">{users.filter(u => u.roles.includes('ROLE_MANAGER')).length}</p>
                </div>
              </div>

              {/* Users table */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-4">User</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Roles</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Created</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs ring-2 ring-indigo-50 shrink-0">
                              {(u.firstName || u.username).charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">
                                @{u.username}
                                {u.id === currentUser.id && <span className="ml-1 text-[9px] font-bold text-indigo-500 uppercase">you</span>}
                              </p>
                              <p className="text-[10px] text-slate-400 truncate">{[u.firstName, u.lastName].filter(Boolean).join(' ') || '—'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-slate-500">{u.email}</td>
                        <td className="p-4">
                          <div className="flex flex-wrap gap-1">
                            {(u.roles ?? []).map((r) => (
                              <span
                                key={r}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${
                                  r === 'ROLE_ADMIN' ? 'bg-red-50 text-red-600' :
                                  r === 'ROLE_MANAGER' ? 'bg-indigo-50 text-indigo-600' :
                                  'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {r.replace('ROLE_', '')}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            u.enabled === false ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${u.enabled === false ? 'bg-red-500' : 'bg-emerald-500'}`} />
                            {u.enabled === false ? 'Disabled' : 'Active'}
                          </span>
                        </td>
                        <td className="p-4 text-slate-400">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEditUserModal(u)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Edit user"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              disabled={u.id === currentUser.id}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              title={u.id === currentUser.id ? 'You cannot delete your own account' : 'Delete user'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">No users found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 5: DOCUMENTS */}
          {activeNav === 'documents' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h1 className="text-lg font-bold text-slate-900">Document Repository</h1>
                  <p className="text-xs text-slate-500">Central file storage for project specifications and architectural documents</p>
                </div>
                <div>
                  <input
                    type="file"
                    id="doc-upload"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <label
                    htmlFor="doc-upload"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-600/20 flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Document</span>
                  </label>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-4">Filename</th>
                      <th className="p-4">Type</th>
                      <th className="p-4">Size</th>
                      <th className="p-4">Uploaded By</th>
                      <th className="p-4">Date</th>
                      {canManageDocuments && <th className="p-4">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {documents.map((doc) => (
                      <tr key={doc.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 font-semibold text-slate-900 flex items-center gap-2">
                          <FileText className="w-4 h-4 text-indigo-600" />
                          <span>{doc.filename}</span>
                        </td>
                        <td className="p-4 text-slate-500">{doc.contentType}</td>
                        <td className="p-4 text-slate-500">{(doc.sizeBytes / 1024 / 1024).toFixed(2)} MB</td>
                        <td className="p-4 text-slate-700 font-medium">@{doc.uploadedBy}</td>
                        <td className="p-4 text-slate-400">{doc.uploadedAt}</td>
                        {canManageDocuments && (
                          <td className="p-4">
                            <button
                              onClick={() => handleDeleteDocument(doc.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Delete Document"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VIEW 6: ANALYTICS */}
          {activeNav === 'analytics' && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h1 className="text-lg font-bold text-slate-900">Workspace Analytics</h1>
                <p className="text-xs text-slate-500">Team velocity, task throughput, and progress breakdown</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-900">Task Completion Velocity</h3>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs text-slate-600 mb-1">
                        <span>Completed Tasks ({completedTasks})</span>
                        <span>{taskCompletionRate}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${taskCompletionRate}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-900">Project Status Distribution</h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between p-2.5 rounded-xl bg-slate-50">
                      <span className="text-slate-600">In Progress</span>
                      <span className="font-bold text-indigo-600">{projects.filter(p => p.status === 'IN_PROGRESS').length}</span>
                    </div>
                    <div className="flex justify-between p-2.5 rounded-xl bg-slate-50">
                      <span className="text-slate-600">Completed</span>
                      <span className="font-bold text-emerald-600">{projects.filter(p => p.status === 'COMPLETED').length}</span>
                    </div>
                    <div className="flex justify-between p-2.5 rounded-xl bg-slate-50">
                      <span className="text-slate-600">Planned</span>
                      <span className="font-bold text-slate-600">{projects.filter(p => p.status === 'PLANNED').length}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* CREATE PROJECT MODAL */}
      {showCreateProjectModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200 animate-scale-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Create New Project</h3>
              <button onClick={() => setShowCreateProjectModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Project Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Next-Gen Mobile App API"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  placeholder="Initiative goals and key deliverables..."
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 h-20 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Status</label>
                <select
                  value={newProjectStatus}
                  onChange={(e) => setNewProjectStatus(e.target.value as Project['status'])}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                >
                  <option value="PLANNED">Planned</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateProjectModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-indigo-600/20"
                >
                  Create Initiative
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE TASK MODAL */}
      {showCreateTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Add Task</h3>
              <button onClick={() => setShowCreateTaskModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Implement JwtAuthenticationFilter"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Project</label>
                <select
                  value={newTaskProjectId}
                  onChange={(e) => setNewTaskProjectId(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assign To</label>
                <select
                  value={newTaskAssigneeId ?? ''}
                  onChange={(e) => setNewTaskAssigneeId(e.target.value ? Number(e.target.value) : null)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                >
                  <option value="">Unassigned</option>
                  {assigneeOptions.map(m => (
                    <option key={m.id} value={m.id}>{m.name} (@{m.username})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as Task['priority'])}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600 font-mono"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateTaskModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-indigo-600/20"
                >
                  Add Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TASK COMMENTS MODAL / DRAWER */}
      {selectedTaskComments && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{selectedTaskComments.title}</h3>
                <p className="text-[11px] text-slate-500">Comments & Activity</p>
              </div>
              <button onClick={handleCloseComments} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-60 overflow-y-auto">
              {commentList.length > 0 ? (
                commentList.map((c) => (
                  <div key={c.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
                    <div className="flex justify-between items-center text-[10px] text-slate-400">
                      <span className="font-semibold text-indigo-600">@{c.author}</span>
                      <span>{c.createdAt}</span>
                    </div>
                    <p className="text-slate-700">{c.content}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 italic text-center py-4">No comments yet. Be the first to leave a update!</p>
              )}
            </div>

            <form onSubmit={handleAddComment} className="flex gap-2 pt-2 border-t border-slate-100">
              <input
                type="text"
                placeholder="Write a comment..."
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
              />
              <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl">
                Post
              </button>
            </form>
          </div>
        </div>
      )}
      {/* CREATE USER MODAL */}
      {showCreateUserModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Add New User</h3>
              <button onClick={() => setShowCreateUserModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. sarah.jenkins"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="name@enterprisehub.com"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
                <input
                  type="password"
                  required
                  placeholder="At least 8 chars, upper/lowercase, number & symbol"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">First Name</label>
                  <input
                    type="text"
                    placeholder="Sarah"
                    value={newUserFirstName}
                    onChange={(e) => setNewUserFirstName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
                  <input
                    type="text"
                    placeholder="Jenkins"
                    value={newUserLastName}
                    onChange={(e) => setNewUserLastName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Roles *</label>
                <div className="flex flex-wrap gap-2">
                  {ROLE_OPTIONS.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setNewUserRoles(toggleRole(newUserRoles, role))}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wide border transition-colors ${
                        newUserRoles.includes(role)
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-indigo-300'
                      }`}
                    >
                      {role.replace('ROLE_', '')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-indigo-600/20"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT USER MODAL */}
      {showEditUserModal && editingUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Edit @{editingUser.username}</h3>
                <p className="text-[11px] text-slate-500">Update profile, roles, or account status</p>
              </div>
              <button onClick={() => setShowEditUserModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">First Name</label>
                  <input
                    type="text"
                    value={editFirstName}
                    onChange={(e) => setEditFirstName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
                  <input
                    type="text"
                    value={editLastName}
                    onChange={(e) => setEditLastName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Roles</label>
                <div className="flex flex-wrap gap-2">
                  {ROLE_OPTIONS.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setEditRoles(toggleRole(editRoles, role))}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wide border transition-colors ${
                        editRoles.includes(role)
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-indigo-300'
                      }`}
                    >
                      {role.replace('ROLE_', '')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Status</label>
                <label className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editEnabled}
                    onChange={(e) => setEditEnabled(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-slate-900">Account enabled</span>
                    <span className="block text-[10px] text-slate-500">Disabled users cannot sign in</span>
                  </div>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditUserModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md shadow-indigo-600/20"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
