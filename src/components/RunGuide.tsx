import React, { useState } from 'react';
import { Terminal, Copy, Check, Server, Box, Database, Mail } from 'lucide-react';

export const RunGuide: React.FC = () => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const commands = [
    {
      title: 'Option 1: Maven & Embedded H2 Database (Quick Local Launch)',
      desc: 'Build and launch Spring Boot using embedded H2 in-memory DB and dev profile.',
      code: `cd complete-example
mvn clean package
mvn spring-boot:run`,
      icon: <Terminal className="w-4 h-4 text-emerald-400" />
    },
    {
      title: 'Option 2: Docker Compose (Full Stack with PostgreSQL 16 & MailHog)',
      desc: 'Orchestrates Spring Boot, PostgreSQL 16 database container, and MailHog web mail UI.',
      code: `cd complete-example
docker-compose up -d --build
docker-compose logs -f app`,
      icon: <Box className="w-4 h-4 text-sky-400" />
    },
    {
      title: 'Option 3: Run JUnit 5 & Mockito Unit Tests',
      desc: 'Execute repository slice tests (@DataJpaTest), service mocks, and web controller tests.',
      code: `cd complete-example
mvn test`,
      icon: <Check className="w-4 h-4 text-indigo-400" />
    }
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
      <div>
        <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
          <Terminal className="w-5 h-5 text-indigo-400" />
          Execution Commands & Local Endpoints Guide
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Follow these shell commands to build, test, and run the complete backend stack on your environment.
        </p>
      </div>

      {/* Commands List */}
      <div className="space-y-4">
        {commands.map((cmd, idx) => (
          <div key={idx} className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {cmd.icon}
                <span className="font-semibold text-xs text-slate-200">{cmd.title}</span>
              </div>
              <button
                onClick={() => copyToClipboard(cmd.code, idx)}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded text-xs transition-colors"
              >
                {copiedIndex === idx ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-[11px] text-slate-400">{cmd.desc}</p>
            <div className="bg-slate-900 border border-slate-800/80 rounded p-2.5 font-mono text-xs text-emerald-400 overflow-x-auto">
              <pre>{cmd.code}</pre>
            </div>
          </div>
        ))}
      </div>

      {/* Services Endpoint Summary Table */}
      <div className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-3">
        <h3 className="text-xs font-semibold text-slate-200">Local Infrastructure Access Endpoints</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-slate-900 rounded border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono uppercase block">Swagger UI</span>
            <a href="http://localhost:8080/swagger-ui.html" target="_blank" rel="noreferrer" className="font-mono text-indigo-400 hover:underline">
              http://localhost:8080/swagger-ui.html
            </a>
          </div>

          <div className="p-3 bg-slate-900 rounded border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono uppercase block">H2 Console</span>
            <span className="font-mono text-slate-200">http://localhost:8080/h2-console</span>
            <p className="text-[10px] text-slate-500 mt-0.5">JDBC: jdbc:h2:mem:enterprisehubdb</p>
          </div>

          <div className="p-3 bg-slate-900 rounded border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono uppercase block">MailHog Web UI</span>
            <span className="font-mono text-sky-400">http://localhost:8025</span>
            <p className="text-[10px] text-slate-500 mt-0.5">SMTP Capture Port: 1025</p>
          </div>

          <div className="p-3 bg-slate-900 rounded border border-slate-800">
            <span className="text-[10px] text-slate-500 font-mono uppercase block">Actuator Health</span>
            <span className="font-mono text-emerald-400">http://localhost:8080/actuator/health</span>
          </div>
        </div>
      </div>
    </div>
  );
};
