import React, { useState } from 'react';
import { ENTERPRISE_FILES, CodeFile } from '../data/codeFiles';
import { FileCode, FolderTree, Copy, Check, Search, Code, ShieldCheck, Database, Server, Settings, Box } from 'lucide-react';

export const SourceCodeViewer: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<CodeFile>(ENTERPRISE_FILES[0]);
  const [copied, setCopied] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const categories = [
    { id: 'all', label: 'All Files' },
    { id: 'config', label: 'Config' },
    { id: 'security', label: 'Security' },
    { id: 'controller', label: 'Controllers' },
    { id: 'service', label: 'Services' },
    { id: 'other', label: 'Docker & POM' },
  ];

  const filteredFiles = ENTERPRISE_FILES.filter(file => {
    const matchesSearch = file.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          file.path.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeCategory === 'all' || file.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'security': return <ShieldCheck className="w-4 h-4 text-emerald-600" />;
      case 'controller': return <Server className="w-4 h-4 text-sky-600" />;
      case 'service': return <Code className="w-4 h-4 text-amber-600" />;
      case 'config': return <Settings className="w-4 h-4 text-purple-600" />;
      case 'repository':
      case 'entity': return <Database className="w-4 h-4 text-indigo-600" />;
      default: return <Box className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl flex flex-col lg:flex-row min-h-[600px]">
      {/* File Tree Sidebar */}
      <div className="w-full lg:w-80 bg-slate-950 border-r border-slate-800 flex flex-col">
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center gap-2 mb-3">
            <FolderTree className="w-5 h-5 text-indigo-400" />
            <h3 className="font-semibold text-slate-200 text-sm">Enterprise Code Explorer</h3>
          </div>
          
          {/* Search Box */}
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search file name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 placeholder-slate-500"
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* File List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 max-h-[450px]">
          {filteredFiles.map((file) => (
            <button
              key={file.path}
              onClick={() => setSelectedFile(file)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between group transition-all text-xs ${
                selectedFile.path === file.path
                  ? 'bg-indigo-950/80 border border-indigo-500/50 text-indigo-200'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                {getCategoryIcon(file.category)}
                <span className="truncate font-mono">{file.name}</span>
              </div>
              <span className="text-[10px] text-slate-600 group-hover:text-slate-500 uppercase font-mono">
                {file.language}
              </span>
            </button>
          ))}
          {filteredFiles.length === 0 && (
            <div className="p-4 text-center text-xs text-slate-500">
              No files found matching filters.
            </div>
          )}
        </div>
      </div>

      {/* Code Editor Preview Window */}
      <div className="flex-1 flex flex-col bg-slate-900">
        {/* Editor Top Bar */}
        <div className="px-4 py-3 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCode className="w-4 h-4 text-indigo-400" />
            <span className="font-mono text-xs text-slate-300">{selectedFile.path}</span>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy Code</span>
              </>
            )}
          </button>
        </div>

        {/* Code Content */}
        <div className="flex-1 p-4 overflow-x-auto overflow-y-auto max-h-[550px] font-mono text-xs text-slate-300 bg-slate-950/40">
          <pre className="leading-relaxed whitespace-pre">
            {selectedFile.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
