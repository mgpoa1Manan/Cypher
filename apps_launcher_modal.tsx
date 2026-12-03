/**
 * @file apps_launcher_modal.tsx
 * @description High-Tech Futuristic Apps Launcher Drawer / Grid for CYPHER.
 * 
 * Activated when the user clicks the [ ⊞ APPS ] button on the bottom search bar.
 * Provides instant launch access to all built-in CYPHER subsystems, tool views,
 * sidebar toggles, and direct Earth 3D reconnaissance jump.
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Globe,
  Mic,
  MessageSquare,
  Eye,
  Sparkles,
  Palette,
  Cpu,
  Terminal,
  Settings,
  X,
  PanelLeft,
  PanelRight,
  ExternalLink,
  Rotate3d,
  Layers,
  Search,
  Brain,
  Code2,
  Crosshair,
} from 'lucide-react';
import { ScreenTab } from '../types';
import { audioSynth } from '../utils/audioSynth';

export interface AppLauncherItem {
  id: ScreenTab | 'left_sidebar' | 'right_sidebar' | 'earth_3d';
  name: string;
  category: string;
  description: string;
  icon: React.ReactNode;
  accent: string;
  badge?: string;
}

interface AppsLauncherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: ScreenTab) => void;
  onToggleLeftSidebar: () => void;
  onToggleRightSidebar: () => void;
  onZoomToEarth3D: () => void;
  isLeftSidebarOpen: boolean;
  isRightSidebarOpen: boolean;
}

export const AppsLauncherModal: React.FC<AppsLauncherModalProps> = ({
  isOpen,
  onClose,
  onSelectTab,
  onToggleLeftSidebar,
  onToggleRightSidebar,
  onZoomToEarth3D,
  isLeftSidebarOpen,
  isRightSidebarOpen,
}) => {
  const apps: AppLauncherItem[] = [
    {
      id: 'home',
      name: "Google Earth 3D GOD'S EYE",
      category: 'RECONNAISSANCE',
      description: 'Real-life 3D roads, terrain elevation, 3D buildings, live traffic CCTV cameras, ADS-B flights & AIS ships.',
      icon: <Globe className="w-5 h-5" />,
      accent: 'from-orange-500 to-amber-600',
      badge: '3D EARTH',
    },
    {
      id: 'tracker',
      name: 'Find My & Person ID Tracker',
      category: 'RECONNAISSANCE',
      description: 'Tactical persona locator, internet handles, Find My Device radar beacon & dark web breach audit.',
      icon: <Crosshair className="w-5 h-5" />,
      accent: 'from-orange-600 to-red-600',
      badge: 'FIND MY / ID',
    },
    {
      id: 'voice',
      name: 'Cypher Voice Intelligence',
      category: 'AUDIO & SKILLS',
      description: 'Voice skills, flash briefings, ambient cosmic sounds, timers, smart home and conversational AI.',
      icon: <Mic className="w-5 h-5" />,
      accent: 'from-amber-500 to-orange-600',
      badge: 'CYPHER CORE',
    },
    {
      id: 'chat',
      name: 'Tactical AI Chat Console',
      category: 'INTELLIGENCE',
      description: 'Full conversation history with server-side Gemini 2.5 flash models, code synthesis and intelligence analysis.',
      icon: <MessageSquare className="w-5 h-5" />,
      accent: 'from-orange-500 to-amber-600',
    },
    {
      id: 'vision',
      name: 'Computer Vision & AR',
      category: 'SENSORS',
      description: 'Optical gesture tracking, facial detection, neural object classification and night vision overlays.',
      icon: <Eye className="w-5 h-5" />,
      accent: 'from-amber-600 to-orange-700',
    },
    {
      id: 'memory',
      name: 'Memory (Routines & Alarms)',
      category: 'MEMORY',
      description: 'Instill custom routines, alarms, timers, teachable action rules, and neural memory directives.',
      icon: <Brain className="w-5 h-5" />,
      accent: 'from-orange-600 to-rose-600',
    },
    {
      id: 'builder',
      name: 'App & Website Studio',
      category: 'CREATOR',
      description: 'Autonomous AI synthesizer for web applications, websites, games, and tools on your command.',
      icon: <Code2 className="w-5 h-5" />,
      accent: 'from-amber-600 to-orange-500',
    },
    {
      id: 'powershell',
      name: 'Windows PowerShell',
      category: 'SYSTEM',
      description: 'Execute simple PowerShell commands, launch applications, and open files via Invoke-Item.',
      icon: <Terminal className="w-5 h-5" />,
      accent: 'from-blue-600 to-indigo-700',
    },
    {
      id: 'designs',
      name: 'Visual Design Studio',
      category: 'INTERFACE',
      description: 'Switch visual presets, accent hues, kinetic 3D Holographic Orb geometries and audio soundscapes.',
      icon: <Palette className="w-5 h-5" />,
      accent: 'from-amber-500 to-yellow-600',
    },
    {
      id: 'system',
      name: 'System Telemetry HUD',
      category: 'DIAGNOSTICS',
      description: 'Real-time CPU/GPU load telemetry, memory allocation, process monitor and network latency graph.',
      icon: <Cpu className="w-5 h-5" />,
      accent: 'from-orange-500 to-amber-500',
    },
    {
      id: 'commands',
      name: 'Command Shortcuts Matrix',
      category: 'SYSTEM',
      description: 'Comprehensive registry of voice intents, keyboard shortcuts, math solvers and terminal directives.',
      icon: <Terminal className="w-5 h-5" />,
      accent: 'from-amber-500 to-orange-600',
    },
    {
      id: 'settings',
      name: 'Settings & Hardware',
      category: 'CONFIG',
      description: 'Speech synthesis voice options, microphone sensitivity, camera permissions and high-contrast styling.',
      icon: <Settings className="w-5 h-5" />,
      accent: 'from-stone-500 to-zinc-600',
    },
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl select-none">
        {/* Backdrop click to dismiss */}
        <div className="absolute inset-0" onClick={onClose} />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 16 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative w-full max-w-4xl max-h-[85vh] overflow-hidden rounded-3xl bg-[#080503]/95 border border-[#f97316]/40 shadow-[0_0_60px_rgba(249,115,22,0.18)] flex flex-col font-mono"
        >
          {/* Top Decorative Warm Cyber Line */}
          <div className="h-1 w-full bg-gradient-to-r from-orange-600 via-[#f97316] to-amber-500" />

          {/* Header */}
          <div className="p-5 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#f97316]/10 border border-[#f97316]/40 flex items-center justify-center text-[#f97316]">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-wider flex items-center gap-2">
                  <span>CYPHER SUBSYSTEMS MATRIX</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#f97316]/20 text-[#f97316] border border-[#f97316]/40">
                    CLICK TO DEPLOY TO SIDE
                  </span>
                </h2>
                <p className="text-xs text-white/50">
                  Select a subsystem to deploy into the tactical side panel. The 3D Holographic Orb remains active at all times.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                audioSynth.playClick();
                onClose();
              }}
              className="p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/10 border border-white/10 transition-all cursor-pointer"
              title="Close Subsystems Drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Subheader: Sidebar Quick Toggles & Earth 3D Jump */}
          <div className="px-5 py-2.5 bg-black/40 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-white/60 font-semibold text-[11px] text-amber-500">QUICK WORKSPACE CONTROLS:</span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  audioSynth.playClick();
                  onZoomToEarth3D();
                  onClose();
                }}
                className="px-3 py-1.5 rounded-xl bg-[#f97316]/20 hover:bg-[#f97316] text-[#f97316] hover:text-black border border-[#f97316]/50 font-bold flex items-center gap-1.5 transition-all text-xs"
              >
                <Rotate3d className="w-3.5 h-3.5" />
                <span>ZOOM INTO 3D EARTH</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioSynth.playClick();
                  onToggleLeftSidebar();
                }}
                className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 transition-all text-xs ${
                  isLeftSidebarOpen
                    ? 'bg-orange-500/20 text-orange-400 border-orange-500/40'
                    : 'bg-white/5 text-white/60 hover:text-white border-white/10'
                }`}
              >
                <PanelLeft className="w-3.5 h-3.5" />
                <span>LEFT TOOLS {isLeftSidebarOpen ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioSynth.playClick();
                  onToggleRightSidebar();
                }}
                className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 transition-all text-xs ${
                  isRightSidebarOpen
                    ? 'bg-orange-500/20 text-orange-400 border-orange-500/40'
                    : 'bg-white/5 text-white/60 hover:text-white border-white/10'
                }`}
              >
                <PanelRight className="w-3.5 h-3.5" />
                <span>RIGHT WIDGETS {isRightSidebarOpen ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </div>

          {/* Apps Grid */}
          <div className="p-5 overflow-y-auto max-h-[calc(85vh-160px)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 scrollbar-thin scrollbar-thumb-[#f97316]/20">
            {apps.map((app) => (
              <div
                key={app.id}
                onClick={() => {
                  audioSynth.playClick();
                  if (app.id === 'home') {
                    onZoomToEarth3D();
                  } else {
                    onSelectTab(app.id as ScreenTab);
                  }
                  onClose();
                }}
                className="group relative p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 hover:border-[#f97316]/50 transition-all cursor-pointer flex flex-col justify-between shadow-lg hover:shadow-[0_0_20px_rgba(249,115,22,0.15)] active:scale-[0.98]"
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${app.accent} flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform`}
                    >
                      {app.icon}
                    </div>

                    {app.badge && (
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-[#f97316]/20 text-[#f97316] border border-[#f97316]/40 font-bold tracking-wider">
                        {app.badge}
                      </span>
                    )}
                  </div>

                  <div className="text-[10px] text-white/40 uppercase tracking-wider font-semibold">
                    {app.category}
                  </div>
                  <div className="text-sm font-bold text-white group-hover:text-[#f97316] transition-colors mt-0.5">
                    {app.name}
                  </div>
                  <p className="text-xs text-white/60 mt-1 line-clamp-2 leading-relaxed">
                    {app.description}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-[11px] text-[#f97316] font-bold">
                  <span>DEPLOY SUBSYSTEM</span>
                  <span className="text-white/40 group-hover:text-[#f97316] group-hover:translate-x-1 transition-all">
                    →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
