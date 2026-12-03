/**
 * @file left_sidebar.tsx
 * @description Collapsible Left Navigation & Voice Telemetry HUD for CYPHER (JARVIS Architecture).
 */

import React, { useEffect, useState } from 'react';
import { AssistantState, ScreenTab } from '../types';
import {
  Brain,
  Camera,
  ChevronLeft,
  ChevronRight,
  Code2,
  Cpu,
  Crosshair,
  Database,
  Globe,
  Home,
  MessageSquare,
  Palette,
  Radio,
  Settings,
  Sparkles,
  Terminal,
} from 'lucide-react';

interface LeftSidebarProps {
  activeTab: ScreenTab;
  onTabChange: (tab: ScreenTab) => void;
  assistantState: AssistantState;
  audioVolume: number;
  isSpeaking: boolean;
  isOpen: boolean;
  onToggleOpen: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeTab,
  onTabChange,
  assistantState,
  audioVolume,
  isSpeaking,
  isOpen,
  onToggleOpen,
}) => {
  // Generate dynamic waveform bars
  const [waveBars, setWaveBars] = useState<number[]>([12, 24, 18, 30, 45, 20, 15, 38, 25, 14]);

  useEffect(() => {
    const isLive = assistantState === 'listening' || assistantState === 'speaking' || audioVolume > 0.02;
    if (!isLive) {
      setWaveBars([6, 8, 5, 10, 6, 8, 12, 6, 8, 5]);
      return;
    }

    const interval = setInterval(() => {
      setWaveBars(
        Array.from({ length: 16 }, () =>
          Math.max(4, Math.floor(Math.random() * (audioVolume * 40 + (isSpeaking ? 32 : 20))))
        )
      );
    }, 90);

    return () => clearInterval(interval);
  }, [assistantState, audioVolume, isSpeaking]);

  const navButtons: Array<{
    id: ScreenTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'home',
      label: "GOD'S EYE RECON",
      icon: <Globe className="w-3.5 h-3.5" />,
    },
    {
      id: 'tracker',
      label: 'FIND MY / ID TRACKER',
      icon: <Crosshair className="w-3.5 h-3.5" />,
    },
    {
      id: 'designs',
      label: 'DESIGN STUDIO',
      icon: <Palette className="w-3.5 h-3.5" />,
    },
    {
      id: 'chat',
      label: 'CHAT LOGS',
      icon: <MessageSquare className="w-3.5 h-3.5" />,
    },
    {
      id: 'commands',
      label: 'COMMANDS',
      icon: <Terminal className="w-3.5 h-3.5" />,
    },
    {
      id: 'memory',
      label: 'MEMORY',
      icon: <Brain className="w-3.5 h-3.5" />,
    },
    {
      id: 'builder',
      label: 'APP BUILDER',
      icon: <Code2 className="w-3.5 h-3.5" />,
    },
    {
      id: 'powershell',
      label: 'POWERSHELL',
      icon: <Terminal className="w-3.5 h-3.5" />,
    },
    {
      id: 'system',
      label: 'SYSTEM HUD',
      icon: <Cpu className="w-3.5 h-3.5" />,
    },
    {
      id: 'settings',
      label: 'SETTINGS',
      icon: <Settings className="w-3.5 h-3.5" />,
    },
  ];

  if (!isOpen) {
    return (
      <aside
        id="cypher-left-sidebar-collapsed"
        className="w-12 shrink-0 flex flex-col justify-between items-center py-3 bg-[#040404] border-r border-[#FF6321]/20 select-none z-30 transition-all"
      >
        <div className="flex flex-col items-center space-y-4">
          {/* Toggle Expand Button */}
          <button
            onClick={onToggleOpen}
            className="w-8 h-8 rounded-lg bg-[#0A0A0A] hover:bg-[#FF6321] text-[#FF6321] hover:text-black border border-[#FF6321]/30 flex items-center justify-center transition-all shadow-[0_0_10px_rgba(255,99,33,0.1)]"
            title="Open Navigation Panel"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Mini Monogram */}
          <div className="w-7 h-7 rounded-full border border-[#FF6321] bg-black flex items-center justify-center shadow-[0_0_8px_rgba(255,99,33,0.4)]">
            <span className="font-mono font-bold text-xs text-[#FF6321]">C</span>
          </div>

          {/* Icon Only Navigation */}
          <nav className="space-y-2 pt-2">
            {navButtons.map((item) => {
              const isActive =
                activeTab === item.id ||
                (item.id === 'system' && activeTab === 'activity') ||
                (item.id === 'memory' && (activeTab === 'tests' || activeTab === 'memory'));

              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                    isActive
                      ? 'bg-[#FF6321] text-black shadow-[0_0_10px_#FF6321]'
                      : 'text-white/40 hover:text-white hover:bg-white/5'
                  }`}
                  title={item.label}
                >
                  {item.icon}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Live Mini Voice Dot */}
        <div className="flex flex-col items-center gap-1">
          <div
            className={`w-2 h-2 rounded-full ${
              assistantState === 'listening' || assistantState === 'speaking'
                ? 'bg-[#FF6321] shadow-[0_0_8px_#FF6321] animate-pulse'
                : 'bg-white/20'
            }`}
          />
        </div>
      </aside>
    );
  }

  return (
    <aside
      id="cypher-left-sidebar"
      className="w-52 lg:w-56 shrink-0 flex flex-col justify-between p-3 bg-[#040404] border-r border-[#FF6321]/20 select-none overflow-y-auto space-y-3 z-30 transition-all"
    >
      {/* Top: Monogram & Brand Header with Close Toggle */}
      <div className="space-y-3">
        <div className="flex items-center justify-between p-2 rounded-xl bg-[#0A0A0A] border border-[#FF6321]/25 shadow-[0_0_15px_rgba(255,99,33,0.06)]">
          <div className="flex items-center gap-2">
            {/* Glowing Red/Orange 'C' Circle Monogram */}
            <div className="w-8 h-8 rounded-full border border-[#FF6321] bg-[#000000] flex items-center justify-center shadow-[0_0_10px_rgba(255,99,33,0.4)] shrink-0">
              <span className="font-mono font-bold text-sm text-[#FF6321] tracking-tighter">
                C
              </span>
            </div>
            <div className="flex items-center">
              <h1 className="font-sans font-bold text-sm tracking-wider text-white">
                Cypher
              </h1>
            </div>
          </div>

          {/* Collapse Button */}
          <button
            onClick={onToggleOpen}
            className="p-1 rounded-lg hover:bg-[#FF6321]/20 text-white/40 hover:text-[#FF6321] transition-all"
            title="Collapse Sidebar"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1">
          {navButtons.map((item) => {
            const isActive =
              activeTab === item.id ||
              (item.id === 'system' && activeTab === 'activity') ||
              (item.id === 'memory' && (activeTab === 'tests' || activeTab === 'memory'));

            return (
              <button
                key={item.id}
                id={`nav-left-${item.id}`}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg font-mono text-[11px] tracking-wider uppercase transition-all text-left ${
                  isActive
                    ? 'bg-[#FF6321]/15 text-[#FF6321] border border-[#FF6321]/50 shadow-[0_0_10px_rgba(255,99,33,0.15)] font-semibold'
                    : 'text-white/40 hover:text-white hover:bg-white/[0.03] border border-transparent'
                }`}
              >
                <span
                  className={`${
                    isActive ? 'text-[#FF6321]' : 'text-white/40'
                  }`}
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Telemetry Panels */}
      <div className="space-y-2 pt-1">
        {/* VOICE STATUS Card */}
        <div className="p-2.5 rounded-xl bg-[#0A0A0A] border border-[#FF6321]/20 space-y-2">
          <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-widest text-white/50">
            <span className="flex items-center gap-1">
              <Radio className="w-2.5 h-2.5 text-[#FF6321]" />
              VOICE TELEMETRY
            </span>
            <span
              className={`px-1.5 py-0.2 rounded text-[8px] font-mono uppercase font-semibold ${
                assistantState === 'listening' || assistantState === 'speaking'
                  ? 'bg-[#FF6321]/20 text-[#FF6321] border border-[#FF6321]/40'
                  : 'bg-white/5 text-white/40'
              }`}
            >
              {assistantState === 'listening'
                ? 'LISTENING'
                : assistantState === 'speaking'
                ? 'SPEAKING'
                : 'STANDBY'}
            </span>
          </div>

          {/* Equalizer Waveform Visualization */}
          <div className="h-6 flex items-center justify-between gap-0.5 px-1 bg-[#000000] rounded-lg border border-[#FF6321]/10 overflow-hidden">
            {waveBars.slice(0, 12).map((val, idx) => (
              <div
                key={idx}
                className="w-1 bg-[#FF6321] rounded-full transition-all duration-75"
                style={{
                  height: `${Math.max(10, Math.min(100, val * 2.5))}%`,
                  opacity:
                    assistantState === 'listening' || assistantState === 'speaking'
                      ? 0.9
                      : 0.25,
                }}
              />
            ))}
          </div>
        </div>

        {/* NEURAL CORE Footer */}
        <div className="p-2 rounded-xl bg-[#0A0A0A] border border-[#FF6321]/15 flex items-center justify-between font-mono text-[9px]">
          <div>
            <div className="text-white/70 font-semibold">CYPHER ARCHIVES</div>
            <div className="text-[#FF6321] text-[8px]">NEURAL CORE</div>
          </div>
          <div className="text-[#FF6321] text-[8px] text-right font-bold">
            ONLINE
          </div>
        </div>
      </div>
    </aside>
  );
};

