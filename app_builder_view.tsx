/**
 * @file app_builder_view.tsx
 * @description Autonomous Website & App Creator Studio for CYPHER.
 * Creates, edits, previews, tests, and runs interactive single-page web applications.
 */

import React, { useState, useEffect, useRef } from 'react';
import { appBuilderService } from '../services/app_builder_service';
import { CreatedApp } from '../types';
import {
  Code2,
  Play,
  Download,
  Copy,
  Sparkles,
  Smartphone,
  Tablet,
  Monitor,
  RefreshCw,
  Plus,
  Trash2,
  Check,
  Globe,
  Layers,
  Terminal,
  ExternalLink,
  RotateCcw,
  Maximize2,
  Minimize2,
  Bug,
  Gamepad2,
  Zap,
} from 'lucide-react';

interface AppBuilderViewProps {
  onClose?: () => void;
  onExecuteCommand?: (cmd: string) => void;
}

interface ConsoleLogItem {
  id: string;
  type: 'log' | 'warn' | 'error' | 'info';
  message: string;
  time: string;
}

export const AppBuilderView: React.FC<AppBuilderViewProps> = ({ onClose, onExecuteCommand }) => {
  const [apps, setApps] = useState<CreatedApp[]>([]);
  const [activeApp, setActiveApp] = useState<CreatedApp | null>(null);
  const [promptInput, setPromptInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewMode, setViewMode] = useState<'preview' | 'code' | 'split'>('split');
  const [deviceViewport, setDeviceViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [editableCode, setEditableCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [selectedType, setSelectedType] = useState<'app' | 'website' | 'game' | 'utility'>('app');
  const [leftTab, setLeftTab] = useState<'apps' | 'blueprints'>('apps');
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleLogItem[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setApps(appBuilderService.getAllApps());
    const curr = appBuilderService.getActiveApp();
    setActiveApp(curr);
    if (curr) setEditableCode(curr.code);

    const unsub = appBuilderService.subscribe(() => {
      const all = appBuilderService.getAllApps();
      setApps(all);
      const updated = appBuilderService.getActiveApp();
      setActiveApp(updated);
      if (updated) setEditableCode(updated.code);
    });

    return unsub;
  }, []);

  // Listen to message logs from iframe
  useEffect(() => {
    const handleWindowMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'cypher_sandbox_log') {
        const item: ConsoleLogItem = {
          id: 'log_' + Date.now() + Math.random().toString(36).substring(2, 6),
          type: event.data.level || 'log',
          message: event.data.message || JSON.stringify(event.data.data),
          time: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        };
        setConsoleLogs((prev) => [item, ...prev].slice(0, 50));
      }
    };

    window.addEventListener('message', handleWindowMessage);
    return () => window.removeEventListener('message', handleWindowMessage);
  }, []);

  // Injects console bridge into code for runtime inspection
  const getInstrumentedCode = (rawCode: string) => {
    if (!rawCode) return '';
    const consoleBridge = `
      <script>
        (function() {
          const originalLog = console.log;
          const originalWarn = console.warn;
          const originalError = console.error;
          function post(level, args) {
            try {
              const msg = Array.from(args).map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
              window.parent.postMessage({ type: 'cypher_sandbox_log', level, message: msg }, '*');
            } catch(e){}
          }
          console.log = function() { post('log', arguments); originalLog.apply(console, arguments); };
          console.warn = function() { post('warn', arguments); originalWarn.apply(console, arguments); };
          console.error = function() { post('error', arguments); originalError.apply(console, arguments); };
          window.onerror = function(msg, url, line) {
            post('error', ['[Runtime Exception]: ' + msg + ' (Line ' + line + ')']);
          };
        })();
      </script>
    `;

    if (rawCode.includes('<head>')) {
      return rawCode.replace('<head>', '<head>' + consoleBridge);
    }
    return consoleBridge + rawCode;
  };

  const handleSelectApp = (app: CreatedApp) => {
    appBuilderService.setActiveApp(app.id);
    setActiveApp(app);
    setEditableCode(app.code);
    setConsoleLogs([]);
  };

  const handleGenerate = async (e?: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault();
    const query = (customPrompt || promptInput).trim();
    if (!query || isGenerating) return;

    setIsGenerating(true);
    try {
      if (
        activeApp &&
        (query.toLowerCase().startsWith('change') ||
          query.toLowerCase().startsWith('add') ||
          query.toLowerCase().startsWith('modify') ||
          query.toLowerCase().startsWith('make') ||
          query.toLowerCase().startsWith('update'))
      ) {
        // Refine existing app
        const updated = await appBuilderService.refineApp(activeApp.id, query);
        if (updated) {
          setActiveApp(updated);
          setEditableCode(updated.code);
        }
      } else {
        // Generate brand new app
        const created = await appBuilderService.generateApp(query, selectedType);
        setActiveApp(created);
        setEditableCode(created.code);
      }
      setPromptInput('');
    } catch (err) {
      console.error('Generation error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyCodeEdit = () => {
    if (!activeApp) return;
    appBuilderService.updateAppCode(activeApp.id, editableCode);
    if (iframeRef.current) {
      iframeRef.current.srcdoc = getInstrumentedCode(editableCode);
    }
  };

  const handleReload = () => {
    if (iframeRef.current && activeApp) {
      iframeRef.current.srcdoc = getInstrumentedCode(editableCode);
      setConsoleLogs((prev) => [
        {
          id: 'log_' + Date.now(),
          type: 'info',
          message: 'Sandbox reloaded at ' + new Date().toLocaleTimeString(),
          time: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        },
        ...prev,
      ]);
    }
  };

  const handleCopyCode = () => {
    if (!activeApp) return;
    navigator.clipboard.writeText(editableCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExport = () => {
    if (!activeApp) return;
    appBuilderService.exportAsHtml(activeApp);
  };

  const handleLaunchInWindow = () => {
    if (!activeApp) return;
    appBuilderService.launchInWindow(activeApp);
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this synthesized app?')) {
      appBuilderService.deleteApp(id);
    }
  };

  const viewportWidths = {
    desktop: 'w-full h-full',
    tablet: 'w-[768px] h-[95%] shadow-2xl border-4 border-neutral-800 rounded-3xl overflow-hidden',
    mobile: 'w-[375px] h-[92%] shadow-2xl border-4 border-neutral-800 rounded-3xl overflow-hidden',
  };

  const blueprintPresets = [
    {
      title: 'Star Defense 2088',
      type: 'game' as const,
      desc: '2D arcade space shooter with laser weapons and particles',
      prompt: 'Build a retro 2D arcade space shooter with laser sound effects, score, and particles',
    },
    {
      title: 'Neon Snake 2088',
      type: 'game' as const,
      desc: 'Grid-based snake game with neon trails and high score persistence',
      prompt: 'Build a neon cyberpunk snake arcade game with score saving',
    },
    {
      title: 'Tactical Kanban Board',
      type: 'app' as const,
      desc: '3-column Kanban board with task progress and filters',
      prompt: 'Create a dark cyberpunk task list app with status badges and filters',
    },
    {
      title: 'Deep Focus Pomodoro',
      type: 'utility' as const,
      desc: 'Circular timer with Web Audio soothing drone soundscape',
      prompt: 'Create a cyberpunk Pomodoro focus timer with ambient soundscape',
    },
    {
      title: 'Asset Radar Terminal',
      type: 'app' as const,
      desc: 'Live simulated crypto candlestick SVG chart and order book',
      prompt: 'Create a responsive crypto currency tracker dashboard with charts',
    },
    {
      title: 'Tech Agency Portfolio',
      type: 'website' as const,
      desc: 'Modern landing page with case studies and dynamic particles',
      prompt: 'Create a modern developer portfolio landing page with interactive showcase',
    },
  ];

  const quickRefinements = [
    'Add Web Audio laser & impact sound effects',
    'Add neon cyan/orange cyberpunk color theme',
    'Add localStorage persistence for all user input',
    'Add reset and high score leaderboard buttons',
    'Make fully responsive for mobile viewports',
    'Add search bar and category filter pills',
  ];

  return (
    <div className="flex flex-col h-full bg-[#08080c] text-white font-sans overflow-hidden">
      {/* Top Studio Navigation Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#0f0f18] border-b border-white/10 select-none shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-orange-500 font-bold tracking-wider text-sm font-mono">
            <Sparkles className="w-4 h-4 animate-pulse" />
            <span>CYPHER NEURAL STUDIO</span>
          </div>
          <span className="text-xs text-white/30 hidden sm:inline">|</span>
          <span className="text-xs text-white/80 truncate max-w-[200px] font-medium hidden md:inline">
            {activeApp ? activeApp.name : 'No App Selected'}
          </span>
          {activeApp && (
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 hidden sm:inline">
              {activeApp.category}
            </span>
          )}
        </div>

        {/* Viewport and View Toggles */}
        <div className="flex items-center gap-2">
          {/* Launch in Floating Window Button */}
          {activeApp && (
            <button
              onClick={handleLaunchInWindow}
              title="Launch as Floating Desktop Window"
              className="px-2.5 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-400 border border-cyan-500/40 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 transition shadow-sm"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Launch in Window</span>
            </button>
          )}

          {/* Device viewport switcher */}
          <div className="flex items-center bg-black/50 p-0.5 rounded-lg border border-white/10 text-white/60">
            <button
              onClick={() => setDeviceViewport('desktop')}
              title="Desktop View"
              className={`p-1.5 rounded transition ${deviceViewport === 'desktop' ? 'bg-orange-500/20 text-orange-400' : 'hover:text-white'}`}
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setDeviceViewport('tablet')}
              title="Tablet View"
              className={`p-1.5 rounded transition ${deviceViewport === 'tablet' ? 'bg-orange-500/20 text-orange-400' : 'hover:text-white'}`}
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setDeviceViewport('mobile')}
              title="Mobile View"
              className={`p-1.5 rounded transition ${deviceViewport === 'mobile' ? 'bg-orange-500/20 text-orange-400' : 'hover:text-white'}`}
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center bg-black/50 p-0.5 rounded-lg border border-white/10 text-white/60 text-xs font-mono">
            <button
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 rounded transition ${viewMode === 'preview' ? 'bg-orange-500 text-black font-bold' : 'hover:text-white'}`}
            >
              Preview
            </button>
            <button
              onClick={() => setViewMode('split')}
              className={`px-2.5 py-1 rounded hidden md:block transition ${viewMode === 'split' ? 'bg-orange-500 text-black font-bold' : 'hover:text-white'}`}
            >
              Split
            </button>
            <button
              onClick={() => setViewMode('code')}
              className={`px-2.5 py-1 rounded transition ${viewMode === 'code' ? 'bg-orange-500 text-black font-bold' : 'hover:text-white'}`}
            >
              Code
            </button>
          </div>

          {/* Reload Sandbox */}
          <button
            onClick={handleReload}
            title="Reload App State"
            className="p-1.5 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 rounded-lg text-xs transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
          </button>

          {/* Copy Code */}
          <button
            onClick={handleCopyCode}
            title="Copy Standalone HTML"
            className="p-1.5 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 rounded-lg text-xs flex items-center gap-1 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>

          {/* Export */}
          <button
            onClick={handleExport}
            title="Download .html file"
            className="p-1.5 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/30 rounded-lg text-xs flex items-center gap-1 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </div>

      {/* Main Studio Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar: App Library & Blueprint Gallery */}
        <div className="w-64 bg-[#0b0b12] border-r border-white/10 flex flex-col shrink-0 select-none hidden lg:flex">
          {/* Tabs */}
          <div className="grid grid-cols-2 p-1.5 bg-black/40 border-b border-white/10 text-xs font-mono">
            <button
              onClick={() => setLeftTab('apps')}
              className={`py-1.5 rounded-lg transition font-bold flex items-center justify-center gap-1.5 ${
                leftTab === 'apps' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'text-white/50 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Apps ({apps.length})</span>
            </button>
            <button
              onClick={() => setLeftTab('blueprints')}
              className={`py-1.5 rounded-lg transition font-bold flex items-center justify-center gap-1.5 ${
                leftTab === 'blueprints' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'text-white/50 hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Presets</span>
            </button>
          </div>

          {/* Tab 1: Synthesized Apps */}
          {leftTab === 'apps' && (
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {apps.map((app) => (
                <div
                  key={app.id}
                  onClick={() => handleSelectApp(app)}
                  className={`p-2.5 rounded-xl cursor-pointer transition flex items-start justify-between group ${
                    activeApp?.id === app.id
                      ? 'bg-orange-500/15 border border-orange-500/40 text-white shadow-[0_0_15px_rgba(249,115,22,0.1)]'
                      : 'bg-black/30 hover:bg-white/5 text-white/70 hover:text-white border border-transparent'
                  }`}
                >
                  <div className="flex-1 min-w-0 pr-1">
                    <div className="text-xs font-semibold truncate text-white">{app.name}</div>
                    <div className="text-[10px] text-white/40 font-mono mt-0.5 uppercase tracking-wide">
                      {app.category} · {new Date(app.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  {apps.length > 1 && (
                    <button
                      onClick={(e) => handleDelete(app.id, e)}
                      title="Delete app"
                      className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 rounded transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Tab 2: Blueprints Library */}
          {leftTab === 'blueprints' && (
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              <div className="text-[10px] font-mono text-white/40 uppercase tracking-wider px-1 py-1">Instant Blueprints</div>
              {blueprintPresets.map((bp, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    setSelectedType(bp.type);
                    handleGenerate(undefined, bp.prompt);
                  }}
                  className="p-2.5 rounded-xl bg-black/40 hover:bg-orange-500/15 border border-white/5 hover:border-orange-500/40 cursor-pointer transition group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white group-hover:text-orange-400 transition">{bp.title}</span>
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/5 text-white/50">{bp.type}</span>
                  </div>
                  <p className="text-[11px] text-white/50 leading-tight">{bp.desc}</p>
                </div>
              ))}
            </div>
          )}

          {/* Quick Stats Footer */}
          <div className="p-3 border-t border-white/10 bg-black/40 text-[10px] font-mono text-white/40 flex justify-between items-center">
            <span>NEURAL ARCHITECT</span>
            <span className="text-emerald-400">ONLINE</span>
          </div>
        </div>

        {/* Center/Right: Interactive Preview & Code Editor */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Live Viewport Area */}
          <div className="flex-1 flex overflow-hidden relative">
            {/* Live Sandbox Preview */}
            {(viewMode === 'preview' || viewMode === 'split') && (
              <div className="flex-1 flex flex-col items-center justify-center p-2 md:p-3 bg-[#050508] relative overflow-hidden">
                {activeApp ? (
                  <div className={`transition-all duration-300 flex-1 flex flex-col items-center justify-center ${viewportWidths[deviceViewport]}`}>
                    <iframe
                      ref={iframeRef}
                      srcDoc={getInstrumentedCode(editableCode)}
                      title={activeApp.name}
                      sandbox="allow-scripts allow-modals allow-same-origin"
                      className="w-full h-full bg-black rounded-xl border border-white/10 shadow-2xl"
                    />
                  </div>
                ) : (
                  <div className="text-center text-white/40 font-mono text-xs">
                    Select an application or enter a prompt below to synthesize one.
                  </div>
                )}

                {/* Console Log Drawer Bar */}
                <div className="w-full pt-2 flex flex-col shrink-0">
                  <div className="flex items-center justify-between px-3 py-1 bg-[#0c0c16] border border-white/10 rounded-t-lg select-none">
                    <button
                      onClick={() => setConsoleOpen(!consoleOpen)}
                      className="text-[11px] font-mono text-white/70 hover:text-white flex items-center gap-1.5"
                    >
                      <Bug className="w-3.5 h-3.5 text-orange-400" />
                      <span>Console Logs</span>
                      {consoleLogs.length > 0 && (
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-white/10 text-cyan-300">
                          {consoleLogs.length}
                        </span>
                      )}
                    </button>
                    {consoleOpen && (
                      <button
                        onClick={() => setConsoleLogs([])}
                        className="text-[10px] font-mono text-white/40 hover:text-white"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  {consoleOpen && (
                    <div className="h-32 bg-[#090910] border-x border-b border-white/10 p-2 overflow-y-auto font-mono text-[11px] space-y-1">
                      {consoleLogs.length === 0 ? (
                        <div className="text-white/30 italic">No console output received yet. Interact with the app above.</div>
                      ) : (
                        consoleLogs.map((log) => (
                          <div key={log.id} className="flex items-start gap-2">
                            <span className="text-white/30 text-[10px] shrink-0">{log.time}</span>
                            <span
                              className={`shrink-0 uppercase text-[9px] font-bold px-1 rounded ${
                                log.type === 'error'
                                  ? 'bg-rose-500/20 text-rose-400'
                                  : log.type === 'warn'
                                  ? 'bg-yellow-500/20 text-yellow-400'
                                  : log.type === 'info'
                                  ? 'bg-cyan-500/20 text-cyan-400'
                                  : 'bg-white/10 text-white/70'
                              }`}
                            >
                              {log.type}
                            </span>
                            <span className="text-white/80 break-all">{log.message}</span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Code Inspector & Live Editor */}
            {(viewMode === 'code' || viewMode === 'split') && (
              <div
                className={`${
                  viewMode === 'split' ? 'w-[45%] border-l border-white/10 hidden md:flex' : 'flex-1 flex'
                } flex-col bg-[#0b0b14] overflow-hidden`}
              >
                <div className="flex items-center justify-between px-3 py-2 bg-[#12121e] border-b border-white/10 select-none">
                  <span className="text-[11px] font-mono text-white/60 flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-orange-400" />
                    Source HTML/JS Editor
                  </span>
                  <button
                    onClick={handleApplyCodeEdit}
                    className="px-2.5 py-1 rounded bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 border border-orange-500/40 text-[11px] font-mono font-bold flex items-center gap-1 transition cursor-pointer"
                  >
                    <Play className="w-3 h-3" /> Apply Code
                  </button>
                </div>
                <textarea
                  value={editableCode}
                  onChange={(e) => setEditableCode(e.target.value)}
                  spellCheck={false}
                  className="flex-1 w-full bg-[#08080f] text-gray-200 font-mono text-xs p-3 focus:outline-none resize-none selection:bg-orange-500 selection:text-black leading-relaxed"
                />
              </div>
            )}
          </div>

          {/* Quick Contextual Refinement Chips */}
          <div className="px-3 pt-2 pb-1 bg-[#0b0b14] border-t border-white/10 flex items-center gap-1.5 overflow-x-auto select-none no-scrollbar">
            <span className="text-[10px] font-mono text-white/40 uppercase shrink-0">Quick Refine:</span>
            {quickRefinements.map((refine, idx) => (
              <button
                key={idx}
                onClick={() => handleGenerate(undefined, refine)}
                disabled={isGenerating}
                className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-orange-500/20 hover:border-orange-500/40 border border-white/10 text-[11px] font-mono text-white/70 hover:text-orange-300 shrink-0 transition"
              >
                + {refine}
              </button>
            ))}
          </div>

          {/* AI Command Generator Bar */}
          <div className="p-3 bg-[#0d0d16] border-t border-white/10">
            <form onSubmit={handleGenerate} className="flex gap-2 max-w-5xl mx-auto">
              {/* Type selector */}
              <select
                value={selectedType}
                onChange={(e: any) => setSelectedType(e.target.value)}
                className="bg-black/60 border border-white/15 rounded-xl px-2.5 py-2 text-xs font-mono text-white/80 focus:outline-none focus:border-orange-500 select-none shrink-0"
              >
                <option value="app">App</option>
                <option value="website">Website</option>
                <option value="game">Game</option>
                <option value="utility">Utility</option>
              </select>

              <div className="relative flex-1">
                <input
                  type="text"
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder={
                    activeApp
                      ? `Tell CYPHER what to create or how to modify "${activeApp.name}"...`
                      : 'Command CYPHER to synthesize an app (e.g. "Create a kanban task board with dark mode")...'
                  }
                  disabled={isGenerating}
                  className="w-full bg-black/60 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/30 focus:outline-none focus:border-orange-500 transition font-sans"
                />
                {isGenerating && (
                  <div className="absolute right-3 top-2.5 flex items-center gap-2 text-orange-400 font-mono text-xs">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Synthesizing...</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isGenerating || !promptInput.trim()}
                className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-black font-bold px-5 py-2.5 rounded-xl transition text-xs font-mono tracking-wider flex items-center gap-1.5 cursor-pointer shrink-0 shadow-lg shadow-orange-500/20"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isGenerating ? 'Synthesizing...' : 'Synthesize'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
