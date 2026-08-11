import React from 'react';
import { ArrowRight, ShieldCheck, Server, Database, Zap, Bell, Layers, Lock, Cpu } from 'lucide-react';

export const ArchitectureDiagram: React.FC = () => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <h2 className="text-lg font-semibold text-slate-100">EnterpriseHub Spring Boot 3 System Flow Architecture</h2>
        <p className="text-xs text-slate-400">
          Visual representation of an incoming HTTP request passing through JWT Security Filters, Controllers, Business Services, Ehcache L2 Cache, JPA Repositories, and WebSocket Push Notifications.
        </p>
      </div>

      {/* Interactive Diagram Grid */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-center text-center">
        {/* Step 1: Client */}
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
          <div className="p-2.5 mx-auto w-fit rounded-lg bg-indigo-950 text-indigo-400 border border-indigo-800">
            <Server className="w-5 h-5" />
          </div>
          <h4 className="text-xs font-semibold text-slate-200">REST / WS Client</h4>
          <p className="text-[10px] text-slate-500 font-mono">Bearer JWT Header</p>
        </div>

        <div className="hidden md:flex justify-center text-slate-600">
          <ArrowRight className="w-5 h-5 animate-pulse text-indigo-500" />
        </div>

        {/* Step 2: JWT Security Filter */}
        <div className="bg-slate-950 border border-emerald-900/50 p-4 rounded-xl space-y-2">
          <div className="p-2.5 mx-auto w-fit rounded-lg bg-emerald-950 text-emerald-400 border border-emerald-800">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h4 className="text-xs font-semibold text-slate-200">Security Filter Chain</h4>
          <p className="text-[10px] text-slate-500 font-mono">JwtAuthenticationFilter</p>
        </div>

        <div className="hidden md:flex justify-center text-slate-600">
          <ArrowRight className="w-5 h-5 animate-pulse text-indigo-500" />
        </div>

        {/* Step 3: Controller */}
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
          <div className="p-2.5 mx-auto w-fit rounded-lg bg-sky-950 text-sky-400 border border-sky-800">
            <Layers className="w-5 h-5" />
          </div>
          <h4 className="text-xs font-semibold text-slate-200">REST Controller</h4>
          <p className="text-[10px] text-slate-500 font-mono">@PreAuthorize RBAC</p>
        </div>

        <div className="hidden md:flex justify-center text-slate-600">
          <ArrowRight className="w-5 h-5 animate-pulse text-indigo-500" />
        </div>
      </div>

      {/* Layer 2: Service & Integration Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-slate-800">
        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
            <Cpu className="w-4 h-4" />
            <span>Service Layer</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            @Transactional business logic enforcing validation and entity mappings.
          </p>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-purple-400 text-xs font-semibold">
            <Zap className="w-4 h-4" />
            <span>Ehcache 3 L2 Cache</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            @Cacheable on project lookups to reduce DB queries by up to 90%.
          </p>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold">
            <Database className="w-4 h-4" />
            <span>JPA Repositories</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Spring Data JPA & HikariCP database pool (H2 / PostgreSQL 16).
          </p>
        </div>

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
            <Bell className="w-4 h-4" />
            <span>STOMP WebSockets</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Real-time push notifications sent to user queues on task assignment.
          </p>
        </div>
      </div>
    </div>
  );
};
