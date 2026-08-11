import React, { useState } from 'react';
import { Play, Key, Server, Bell, Activity, CheckCircle2, ShieldCheck, RefreshCw, Send, Layers } from 'lucide-react';

interface Task {
  id: number;
  title: string;
  status: string;
  priority: string;
  assignedTo: string;
  projectId: number;
}

interface Notification {
  id: number;
  title: string;
  message: string;
  time: string;
}

export const InteractiveApiSandbox: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'auth' | 'projects' | 'tasks' | 'actuator'>('auth');
  const [jwtToken, setJwtToken] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string>('ROLE_ADMIN');
  const [usernameInput, setUsernameInput] = useState('admin');
  const [passwordInput, setPasswordInput] = useState('Password123!');
  const [loginResponse, setLoginResponse] = useState<any>(null);

  // Projects state
  const [projects, setProjects] = useState([
    { id: 1, name: 'Cloud Migration Core', description: 'Migrate on-prem services to AWS/Cloud Run', status: 'IN_PROGRESS', taskCount: 8 },
    { id: 2, name: 'Enterprise Hub Portal', description: 'Spring Boot 3 REST Backend Architecture', status: 'COMPLETED', taskCount: 14 },
    { id: 3, name: 'Security Audit & Compliance', description: 'OAuth2 & Role-Based Security Enhancements', status: 'PLANNED', taskCount: 3 }
  ]);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');

  // Tasks state
  const [tasks, setTasks] = useState<Task[]>([
    { id: 101, title: 'Implement JWT Filter and CustomUserDetailsService', status: 'COMPLETED', priority: 'HIGH', assignedTo: 'admin', projectId: 2 },
    { id: 102, title: 'Configure Ehcache 3 for Project Controller', status: 'IN_PROGRESS', priority: 'MEDIUM', assignedTo: 'manager1', projectId: 2 },
    { id: 103, title: 'Setup WebSocket STOMP Endpoint for Real-time Alerts', status: 'TODO', priority: 'HIGH', assignedTo: 'john_doe', projectId: 2 }
  ]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('john_doe');

  // Live WebSocket notifications
  const [notifications, setNotifications] = useState<Notification[]>([
    { id: 1, title: 'System Boot Success', message: 'Spring Boot 3.2.3 initialized with H2/PostgreSQL Profile [dev]', time: 'Just now' }
  ]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate JWT token generation
    const mockJwt = `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify({
      sub: usernameInput,
      roles: [userRole],
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 86400
    }))}.sig_sample_x98f`;

    const resp = {
      accessToken: mockJwt,
      refreshToken: 'ref_tok_' + Math.random().toString(36).substring(7),
      tokenType: 'Bearer',
      expiresInMs: 86400000,
      user: {
        id: 1,
        username: usernameInput,
        email: `${usernameInput}@enterprisehub.com`,
        roles: [userRole],
        enabled: true
      }
    };

    setJwtToken(mockJwt);
    setLoginResponse(resp);
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName) return;
    const newProj = {
      id: projects.length + 1,
      name: newProjectName,
      description: newProjectDesc || 'Enterprise project module',
      status: 'PLANNED',
      taskCount: 0
    };
    setProjects([newProj, ...projects]);
    setNewProjectName('');
    setNewProjectDesc('');

    // Trigger notification
    addWsNotification('Project Created', `Project "${newProj.name}" created by ${usernameInput}`);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle) return;
    const newTask: Task = {
      id: 100 + tasks.length + 1,
      title: newTaskTitle,
      status: 'TODO',
      priority: 'MEDIUM',
      assignedTo: taskAssignee,
      projectId: 2
    };
    setTasks([newTask, ...tasks]);
    setNewTaskTitle('');

    // Trigger real-time STOMP notification simulation
    addWsNotification(
      'STOMP WebSocket Alert',
      `New task #${newTask.id} "${newTask.title}" assigned to user @${taskAssignee}`
    );
  };

  const addWsNotification = (title: string, message: string) => {
    const newNotif: Notification = {
      id: Date.now(),
      title,
      message,
      time: new Date().toLocaleTimeString()
    };
    setNotifications([newNotif, ...notifications]);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & WebSocket STOMP Toast Stream */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-indigo-950 border border-indigo-500/30 text-indigo-400">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-200 text-sm">Spring Boot 3 API Server Status:</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-950 text-emerald-400 border border-emerald-800">
                ● UP (200 OK)
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Target Profile: <span className="font-mono text-slate-300">dev (H2 DB)</span> | Port: <span className="font-mono text-slate-300">8080</span>
            </p>
          </div>
        </div>

        {/* Live WebSocket Badge */}
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="font-mono text-[11px] text-slate-400">STOMP WebSocket Connected: /ws</span>
        </div>
      </div>

      {/* Main Sandbox Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: API Playground Controls */}
        <div className="lg:col-span-2 space-y-4">
          {/* Navigation Tabs */}
          <div className="flex gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab('auth')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                activeTab === 'auth'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              1. Auth & JWT (/login)
            </button>
            <button
              onClick={() => setActiveTab('projects')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                activeTab === 'projects'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              2. Projects API (/projects)
            </button>
            <button
              onClick={() => setActiveTab('tasks')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                activeTab === 'tasks'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              3. Tasks & WS (/tasks)
            </button>
            <button
              onClick={() => setActiveTab('actuator')}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                activeTab === 'actuator'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              4. Actuator Health
            </button>
          </div>

          {/* TAB 1: Authentication & JWT */}
          {activeTab === 'auth' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-900 text-emerald-300">POST</span>
                  <span className="font-mono text-xs text-slate-200">/api/v1/auth/login</span>
                </div>
                <span className="text-xs text-slate-500">Public Endpoint</span>
              </div>

              <form onSubmit={handleLogin} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Username / Email</label>
                    <input
                      type="text"
                      value={usernameInput}
                      onChange={(e) => setUsernameInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Password</label>
                    <input
                      type="password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Select Granted Security Role</label>
                  <select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                  >
                    <option value="ROLE_ADMIN">ROLE_ADMIN (Full Access)</option>
                    <option value="ROLE_MANAGER">ROLE_MANAGER (Projects & Tasks)</option>
                    <option value="ROLE_USER">ROLE_USER (Standard Access)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="flex items-center justify-center gap-2 w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-lg transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  Execute Login Request & Issue JWT
                </button>
              </form>

              {/* Login Response Output */}
              {loginResponse && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Response JSON:</span>
                    <span className="text-emerald-400 font-mono">200 OK (28ms)</span>
                  </div>
                  <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 font-mono text-[11px] text-emerald-400 overflow-x-auto max-h-48">
                    <pre>{JSON.stringify(loginResponse, null, 2)}</pre>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Projects API */}
          {activeTab === 'projects' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-sky-900 text-sky-300">GET</span>
                  <span className="font-mono text-xs text-slate-200">/api/v1/projects?page=0&size=10</span>
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  Authorization: Bearer {jwtToken ? 'TOKEN_PRESENT' : 'ANONYMOUS'}
                </span>
              </div>

              {/* Create Project Form */}
              <form onSubmit={handleCreateProject} className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-slate-300">Create New Project (@PreAuthorize hasRole('MANAGER'))</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Project Name..."
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Short Description..."
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-medium"
                >
                  + Add Project
                </button>
              </form>

              {/* Projects List */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-400">Current Database Projects:</span>
                {projects.map((p) => (
                  <div key={p.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold text-slate-200">#{p.id} {p.name}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-indigo-300 font-mono">
                          {p.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">{p.description}</p>
                    </div>
                    <span className="text-xs text-slate-500 font-mono">{p.taskCount} tasks</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: Tasks & WebSocket */}
          {activeTab === 'tasks' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-900 text-amber-300">POST</span>
                  <span className="font-mono text-xs text-slate-200">/api/v1/tasks</span>
                </div>
                <span className="text-xs text-emerald-400 font-mono">Triggers WebSocket Broadcast</span>
              </div>

              {/* Create Task Form */}
              <form onSubmit={handleCreateTask} className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                <span className="text-xs font-semibold text-slate-300">Create Task & Send STOMP WS Event</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Task title..."
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <select
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="john_doe">Assign to @john_doe</option>
                    <option value="manager1">Assign to @manager1</option>
                    <option value="admin">Assign to @admin</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-medium"
                >
                  Create Task & Dispatch WS Alert
                </button>
              </form>

              {/* Task list */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-400">Assigned Tasks:</span>
                {tasks.map((t) => (
                  <div key={t.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-semibold text-slate-200">#{t.id} {t.title}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-amber-300 font-mono">
                          {t.priority}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">Assigned to: <span className="text-indigo-400">@{t.assignedTo}</span></p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-400 border border-emerald-800 font-mono">
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: Actuator Health & Metrics */}
          {activeTab === 'actuator' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span className="font-mono text-xs text-slate-200">/actuator/health & metrics</span>
                </div>
                <span className="text-xs text-emerald-400 font-mono">Status: UP</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-mono">JVM Memory</span>
                  <div className="text-sm font-semibold text-slate-200 font-mono mt-1">128 MB / 512 MB</div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
                    <div className="bg-indigo-500 h-full w-[25%]"></div>
                  </div>
                </div>

                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-mono">H2 DB Connection</span>
                  <div className="text-sm font-semibold text-emerald-400 font-mono mt-1">Connected (10 Pool)</div>
                  <span className="text-[10px] text-slate-500">HikariCP Pool Active</span>
                </div>

                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Ehcache Hits</span>
                  <div className="text-sm font-semibold text-amber-400 font-mono mt-1">94.2% Hit Ratio</div>
                  <span className="text-[10px] text-slate-500">L2 Project Cache</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live WebSocket STOMP Stream Panel */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-400" />
                <h3 className="font-semibold text-slate-200 text-xs">Live STOMP Notifications</h3>
              </div>
              <span className="text-[10px] font-mono text-slate-500">/topic/notifications</span>
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto">
              {notifications.map((n) => (
                <div key={n.id} className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-indigo-300">{n.title}</span>
                    <span className="text-[10px] text-slate-500">{n.time}</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">{n.message}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-center">
            <p className="text-[11px] text-slate-500">
              WebSocket client listening on <span className="font-mono text-slate-400">/user/queue/notifications</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
