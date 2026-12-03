/**
 * @file subsystems_left_panel.tsx
 * @description Sleek, High-Tech Left Subsystem Drawer / Panel for CYPHER.
 * 
 * Slid in directly from the left edge when the user clicks the side Subsystems button.
 * Keeps the 3D Holographic Orb and Earth visible in the background, allowing
 * instantaneous launch of any subsystem, utility, or hardware diagnostic.
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Globe,
  Mic,
  MessageSquare,
  Eye,
  Sparkles,
  Palette,
  Cpu,
  Terminal,
  Settings,
  Layers,
  Search,
  Flame,
  Zap,
  Activity,
  ChevronRight,
  Shield,
  Laptop,
  Brain,
  Code2,
  Crosshair,
  EyeOff,
  Monitor,
} from 'lucide-react';
import { ScreenTab } from '../types';
import { audioSynth } from '../utils/audioSynth';

export interface SubsystemsLeftPanelProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: ScreenTab;
  onSelectTab: (tab: ScreenTab) => void;
  onSelectEarthStratum: (depthZoom: number) => void;
  onOpenAppWindow: (appId: string) => void;
  isInputBarVisible?: boolean;
  onToggleInputBar?: (visible: boolean) => void;
  onOpenLivelyModal?: () => void;
}

export const SubsystemsLeftPanel: React.FC<SubsystemsLeftPanelProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  onSelectEarthStratum,
  onOpenAppWindow,
  isInputBarVisible = true,
  onToggleInputBar,
  onOpenLivelyModal,
}) => {
  const subsystems: Array<{
    id: ScreenTab;
    name: string;
    category: string;
    description: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: 'home',
      name: 'Earth Planetary Strata',
      category: 'RECONNAISSANCE',
      description: "Crust GOD'S EYE radar, Mantle convection, Outer Core dynamo & Inner Core.",
      icon: <Globe className="w-4 h-4 text-white" />,
      badge: '4 STRATA',
    },
    {
      id: 'tracker',
      name: 'Find My & Person ID Tracker',
      category: 'RECONNAISSANCE',
      description: 'Triangulate internet handles, emails, Find My Device radar beacon & dark web audit.',
      icon: <Crosshair className="w-4 h-4 text-white/90" />,
      badge: 'FIND MY / ID',
    },
    {
      id: 'chat',
      name: 'Tactical AI Chat Console',
      category: 'INTELLIGENCE',
      description: 'Direct conversational pipeline with Gemini 2.5 Flash neural models.',
      icon: <MessageSquare className="w-4 h-4 text-white" />,
      badge: 'GEMINI 2.5',
    },
    {
      id: 'voice',
      name: 'Cypher Voice Studio',
      category: 'AUDIO & SKILLS',
      description: 'Acoustic skills, flash briefings, space synthesizers, timers & alerts.',
      icon: <Mic className="w-4 h-4 text-white/80" />,
      badge: 'VOICE CORE',
    },
    {
      id: 'vision',
      name: 'Computer Vision & AR',
      category: 'SENSORS',
      description: 'Hand tracking heuristics, air gesture engine & object recognition.',
      icon: <Eye className="w-4 h-4 text-white/90" />,
    },
    {
      id: 'memory',
      name: 'Memory (Routines & Alarms)',
      category: 'MEMORY',
      description: 'Instill custom routines, alarms, timers, teachable action rules, and neural directives.',
      icon: <Brain className="w-4 h-4 text-white/90" />,
      badge: 'MEMORY CORE',
    },
    {
      id: 'builder',
      name: 'App & Website Studio',
      category: 'STUDIO',
      description: 'Autonomous AI synthesizer for web applications, websites, utilities, and live sandboxed tools.',
      icon: <Code2 className="w-4 h-4 text-white/90" />,
      badge: 'AI BUILDER',
    },
    {
      id: 'powershell',
      name: 'Windows PowerShell Terminal',
      category: 'SHELL',
      description: 'Execute PowerShell cmdlets, Start-Process apps, and Invoke-Item files directly.',
      icon: <Terminal className="w-4 h-4 text-blue-400" />,
      badge: 'POWERSHELL',
    },
    {
      id: 'designs',
      name: 'Design Theme Studio',
      category: 'INTERFACE',
      description: 'Switch visual presets, accent hues, kinetic 3D Orb styles & light rings.',
      icon: <Palette className="w-4 h-4 text-white/90" />,
    },
    {
      id: 'system',
      name: 'System Telemetry HUD',
      category: 'DIAGNOSTICS',
      description: 'Live CPU/GPU load telemetry, memory allocation, process monitor & latency.',
      icon: <Cpu className="w-4 h-4 text-white" />,
    },
    {
      id: 'commands',
      name: 'Command Shortcuts Matrix',
      category: 'SYSTEM',
      description: 'Voice intents, keyboard shortcuts, fast arithmetic & direct actions.',
      icon: <Terminal className="w-4 h-4 text-white/80" />,
    },
    {
      id: 'settings',
      name: 'Hardware & Audio Config',
      category: 'CONFIGURATION',
      description: 'Voice synthesizer selector, mic sensitivity, camera permissions & contrast.',
      icon: <Settings className="w-4 h-4 text-stone-400" />,
    },
  ];

  const quickApps = [
    { id: 'calc', name: 'Calculator', icon: '🔢' },
    { id: 'notepad', name: 'Notepad', icon: '📝' },
    { id: 'spotify', name: 'Spotify', icon: '🎵' },
    { id: 'terminal', name: 'Terminal', icon: '💻' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop overlay (subtle so 3D Orb remains prominent behind) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] cursor-pointer"
          />

          {/* Sleek Left Drawer */}
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 280 }}
            className="fixed top-0 left-0 bottom-0 z-50 w-80 sm:w-96 bg-[#080808]/95 border-r border-white/20 backdrop-blur-2xl shadow-[10px_0_40px_rgba(0,0,0,0.85)] flex flex-col font-mono text-white select-none"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0e0e0e]">
              <div className="flex items-center gap-2.5">
                <div className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)] animate-pulse" />
                <div>
                  <h2 className="text-xs font-bold text-white tracking-widest uppercase">
                    CYPHER // SUBSYSTEMS
                  </h2>
                  <p className="text-[10px] text-white/60">PRIMARY ARCHITECTURE</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  audioSynth.playClick();
                  onClose();
                }}
                className="p-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition cursor-pointer"
                title="Close Subsystems Panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Applications Launcher Bar */}
            <div className="px-5 py-3 border-b border-white/10 bg-black/40">
              <div className="text-[10px] text-white/40 uppercase font-bold tracking-wider mb-2 flex items-center justify-between">
                <span>QUICK WINDOW EMULATORS</span>
                <span className="text-white font-semibold">ORB PERSISTENT</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {quickApps.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      audioSynth.playChime();
                      onOpenAppWindow(q.id);
                      onClose();
                    }}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 hover:border-white/40 text-center transition cursor-pointer group"
                  >
                    <div className="text-base group-hover:scale-110 transition-transform">{q.icon}</div>
                    <div className="text-[9px] text-white/80 font-bold mt-1 truncate">{q.name}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Earth Planetary Strata Quick Jumper */}
            <div className="px-5 py-3 border-b border-white/10 bg-white/[0.02]">
              <div className="text-[10px] text-white uppercase font-bold tracking-wider mb-2 flex items-center gap-1.5">
                <Layers className="w-3 h-3" />
                <span>SPATIAL INTELLIGENCE STRATA</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playClick();
                    onSelectTab('home');
                    onSelectEarthStratum(0.85);
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 hover:text-black border border-emerald-400/40 font-bold transition cursor-pointer text-left flex items-center justify-between text-emerald-300 hover:text-black"
                >
                  <span>1. GOD'S EYE VIEW</span>
                  <span>↗</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playClick();
                    onSelectTab('home');
                    onSelectEarthStratum(0.12);
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-pink-500/20 hover:bg-pink-500 hover:text-black border border-pink-400/40 font-bold transition cursor-pointer text-left flex items-center justify-between text-pink-300 hover:text-black"
                >
                  <span>2. RECON MATRIX</span>
                  <span>↗</span>
                </button>
              </div>
            </div>

            {/* Desktop & Wallpaper Quick Controls */}
            <div className="p-3 border-b border-white/10 bg-black/40 space-y-1.5">
              <div className="text-[10px] text-white/50 uppercase font-bold tracking-wider px-1">
                DESKTOP & WALLPAPER
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                {onToggleInputBar && (
                  <button
                    type="button"
                    onClick={() => {
                      audioSynth.playClick();
                      onToggleInputBar(!isInputBarVisible);
                    }}
                    className="px-2.5 py-2 rounded-lg bg-white/5 hover:bg-white hover:text-black border border-white/10 hover:border-white font-bold transition cursor-pointer text-left flex items-center justify-between"
                    title="Toggle Input Command Bar (Ctrl+I or H)"
                  >
                    <span className="flex items-center gap-1.5">
                      {isInputBarVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>INPUT: {isInputBarVisible ? 'ON' : 'OFF'}</span>
                    </span>
                  </button>
                )}
                {onOpenLivelyModal && (
                  <button
                    type="button"
                    onClick={() => {
                      audioSynth.playClick();
                      onOpenLivelyModal();
                      onClose();
                    }}
                    className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white hover:text-black border border-white/20 hover:border-white font-bold transition cursor-pointer text-left flex items-center justify-between"
                    title="Configure Windows Lively Wallpaper"
                  >
                    <span className="flex items-center gap-1.5">
                      <Monitor className="w-3.5 h-3.5" />
                      <span>LIVELY SETUP</span>
                    </span>
                    <span>↗</span>
                  </button>
                )}
              </div>
            </div>

            {/* Primary Subsystem List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
              <div className="text-[10px] text-white/40 uppercase font-bold tracking-wider px-2 py-1">
                ALL CYPHER SUBSYSTEMS
              </div>
              {subsystems.map((sub) => {
                const isActive = activeTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      audioSynth.playClick();
                      onSelectTab(sub.id);
                      onClose();
                    }}
                    className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-3 group ${
                      isActive
                        ? 'bg-white/15 border-white text-white shadow-[0_0_20px_rgba(255,255,255,0.15)]'
                        : 'bg-black/40 border-white/5 hover:border-white/30 hover:bg-white/5 text-white/80'
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-black/60 border border-white/10 group-hover:border-white/40 transition-colors shrink-0 mt-0.5">
                      {sub.icon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white group-hover:text-white transition-colors truncate">
                          {sub.name}
                        </span>
                        {sub.badge && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/15 text-white border border-white/30 font-bold">
                            {sub.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-white/50 leading-relaxed line-clamp-2 mt-0.5">
                        {sub.description}
                      </p>
                    </div>

                    <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0 mt-2" />
                  </button>
                );
              })}
            </div>

            {/* Footer Telemetry */}
            <div className="p-4 border-t border-white/10 bg-[#0c0c0c] text-[10px] text-white/50 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>ORB RUNNING ON PORT 3000</span>
              </span>
              <span className="text-white font-bold">CYPHER V4.9</span>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
