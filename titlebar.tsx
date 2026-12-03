/**
 * @file titlebar.tsx
 * @description Master Top Frame Bar matching the CYPHER reference UI.
 * 
 * Features:
 * - Brand: CYPHER AI ASSISTANT v3.7 PRO
 * - Center telemetry: SYSTEM STATUS: ONLINE & Digital Real-time Clock
 * - Right Controls: Minimize, Maximize, Emergency Stop / Close
 */

import React, { useEffect, useState } from 'react';
import { Minus, Palette, Square, X } from 'lucide-react';
import { stopManager } from '../services/stop_manager';
import { designThemeService, DesignPreset } from '../services/design_theme_service';
import { ScreenTab } from '../types';

interface TitleBarProps {
  onMinimize?: () => void;
  onMaximize?: () => void;
  onNavigateTab?: (tab: ScreenTab) => void;
  onClose?: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  onMinimize,
  onMaximize,
  onNavigateTab,
  onClose,
}) => {
  const [timeString, setTimeString] = useState('');
  const [activeTheme, setActiveTheme] = useState<DesignPreset>(() => designThemeService.getActivePreset());

  useEffect(() => {
    const unsub = designThemeService.subscribe((theme) => {
      setActiveTheme(theme);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleEmergencyStop = () => {
    stopManager.triggerStop('Window Close / STOP Button');
  };

  const handleMinimize = () => {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.minimize) {
      (window as any).electronAPI.minimize();
    } else if (onMinimize) {
      onMinimize();
    }
  };

  const handleMaximize = () => {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.maximize) {
      (window as any).electronAPI.maximize();
    } else if (onMaximize) {
      onMaximize();
    } else {
      // Browser fullscreen toggle fallback
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    }
  };

  const handleClose = () => {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.close) {
      (window as any).electronAPI.close();
    } else if (onClose) {
      onClose();
    } else {
      handleEmergencyStop();
    }
  };

  return (
    <header
      id="cypher-master-titlebar"
      className="w-full bg-[#000000] border-b border-white/20 px-6 py-2.5 flex items-center justify-between select-none z-50 shrink-0 font-mono"
    >
      {/* Left: Brand Identity & Version */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-orbitron font-bold tracking-[0.2em] text-white uppercase">
          CYPHER EVERYWHERE
        </span>
        <span className="text-[10px] text-white/70 tracking-widest font-mono">
          v3.8 PRO
        </span>
      </div>

      {/* Center: System Status & Real-time Clock & Design Studio Badge */}
      <div className="flex items-center gap-4 md:gap-6">
        {/* Active Theme Instance Quick Switcher Badge */}
        {onNavigateTab && (
          <button
            onClick={() => onNavigateTab('designs')}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0A0A0A] hover:bg-white/10 border border-white/20 hover:border-white transition-all text-left"
            title="Current Design Instance • Click to open Design Studio"
          >
            <Palette className="w-3 h-3 text-white" />
            <span className="text-[10px] text-white/50 uppercase font-mono">DESIGN:</span>
            <span
              className="w-2 h-2 rounded-full inline-block"
              style={{ backgroundColor: activeTheme.accentColor }}
            />
            <span className="text-[10px] text-white font-bold tracking-wider uppercase font-mono">
              {activeTheme.name}
            </span>
          </button>
        )}

        <div className="hidden lg:flex items-center gap-2 text-xs tracking-widest">
          <span className="text-white/50 text-[11px] font-mono">NEURAL CORE:</span>
          <div className="flex items-center gap-1.5 text-white font-semibold text-[11px] font-mono">
            <span className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] animate-pulse" />
            <span>ONLINE</span>
          </div>
        </div>

        <div className="text-xs text-white tabular-nums tracking-widest font-semibold px-2.5 py-0.5 rounded bg-[#0A0A0A] border border-white/20 font-mono">
          {timeString || '15:42:31'}
        </div>
      </div>

      {/* Right: Window Controls */}
      <div className="flex items-center gap-1.5">
        <button
          id="btn-window-minimize"
          onClick={handleMinimize}
          className="w-7 h-7 rounded border border-white/20 hover:border-white bg-[#0A0A0A] text-white/60 hover:text-white flex items-center justify-center transition-all cursor-pointer"
          title="Minimize window"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <button
          id="btn-window-maximize"
          onClick={handleMaximize}
          className="w-7 h-7 rounded border border-white/20 hover:border-white bg-[#0A0A0A] text-white/60 hover:text-white flex items-center justify-center transition-all cursor-pointer"
          title="Maximize / Toggle Fullscreen"
        >
          <Square className="w-3 h-3" />
        </button>

        <button
          id="btn-window-close-stop"
          onClick={handleClose}
          className="w-7 h-7 rounded border border-white/20 hover:border-red-500 bg-[#0A0A0A] hover:bg-red-950 text-white hover:text-red-400 flex items-center justify-center transition-all active:scale-95 shadow-[0_0_10px_rgba(255,255,255,0.15)] cursor-pointer"
          title={onClose ? "Hide TitleBar" : "Emergency Stop / Close"}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
