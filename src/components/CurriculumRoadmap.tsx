import React, { useState } from 'react';
import { CURRICULUM_PHASES, PhaseModule } from '../data/curriculum';
import { CheckCircle2, BookOpen, Search, Code, Check } from 'lucide-react';

export const CurriculumRoadmap: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Project Infrastructure', 'Architecture', 'Persistence', 'API & Validation', 'Security', 'Error Handling', 'Services & REST', 'Caching', 'Real-Time', 'Storage', 'Scheduling', 'Reporting & Queries', 'Integration', 'Documentation', 'Monitoring', 'Testing', 'DevOps & Docker'];

  const filteredPhases = CURRICULUM_PHASES.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.topics.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Header and Filters */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-semibold text-slate-100">Master Spring Boot 3 Curriculum (28 Phases)</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Complete step-by-step enterprise engineering blueprint implemented in <span className="font-mono text-indigo-300">/complete-example</span>.
          </p>
        </div>

        {/* Search */}
        <div className="w-full md:w-64 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search phases or topics..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 placeholder-slate-500"
          />
        </div>
      </div>

      {/* Categories scroll row */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              selectedCategory === cat
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid of Phases */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPhases.map((phase) => (
          <div key={phase.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between hover:border-slate-700 transition-all">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                  {phase.category}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              </div>

              <h3 className="font-semibold text-xs text-slate-100 mb-1.5 line-clamp-2">
                {phase.title}
              </h3>

              <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                {phase.description}
              </p>

              {/* Topics Pills */}
              <div className="flex flex-wrap gap-1 mb-3">
                {phase.topics.map((t, i) => (
                  <span key={i} className="text-[10px] bg-slate-950 text-slate-300 px-2 py-0.5 rounded font-mono border border-slate-800/80">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* Key Classes Footer */}
            <div className="pt-2 border-t border-slate-800/80 flex items-center gap-1 text-[10px] font-mono text-slate-500 truncate">
              <Code className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="truncate">{phase.keyClasses.join(', ')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
