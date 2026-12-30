import { GEMINI_VOICES } from '../services/tts_client';
/**
 * @file settings_screen.tsx
 * @description Settings, Hardware Diagnostics & Preferences Screen for CYPHER.
 * 
 * Rules:
 * - Controls voice, wake word, vision heuristics, accessibility, and audio parameters.
 * - Hardware diagnostic testing for Speakers, Microphone, Gemini API, and Camera.
 * - Note: No API key UI is rendered here. Keys are managed via configuration.
 */

import React, { useEffect, useState } from 'react';
import { AppSettings } from '../types';
import {
  Activity,
  Check,
  CheckCircle,
  Eye,
  Hand,
  Mic,
  Moon,
  RefreshCw,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  Zap,
  Key,
  Save,
  RotateCcw as ResetIcon,
  Cpu,
  AlertCircle,
  EyeOff,
  Palette,
  X,
} from 'lucide-react';
import { speechService } from '../services/speech_service';
import { voiceInputService } from '../services/voice_input_service';
import { cameraService } from '../services/camera_service';
import { geminiService } from '../services/gemini_service';
import { getActiveApiKey, setActiveApiKey, isConfiguredApiKey } from '../config/gemini_config';
import { OrbThemeKey, THEME_PALETTES } from './holographic_orb';
import { audioSynth } from '../utils/audioSynth';

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onClearHistory: () => void;
  orbTheme?: OrbThemeKey;
  onOrbThemeChange?: (theme: OrbThemeKey) => void;
  onClose?: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onClearHistory,
  orbTheme,
  onOrbThemeChange,
  onClose,
}) => {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakerTestState, setSpeakerTestState] = useState<'idle' | 'testing' | 'success'>('idle');
  const [micTestState, setMicTestState] = useState<'idle' | 'listening' | 'success'>('idle');
  const [geminiTestState, setGeminiTestState] = useState<'idle' | 'checking' | 'success' | 'offline'>('idle');
  const [geminiTestMsg, setGeminiTestMsg] = useState<string>('');

  // Mandatory Orb Colors defined: White, Cyan, Green(Neon cyber), Red, Orange
  const MANDATORY_ORB_COLORS: { key: OrbThemeKey; label: string; hex: string; desc: string; glow: string }[] = [
    { key: 'white', label: 'White', hex: '#ffffff', desc: 'Pure Holographic Spectrum', glow: 'rgba(255,255,255,0.45)' },
    { key: 'cyan', label: 'Cyan', hex: '#00f0ff', desc: 'Quantum Cyber Resonance', glow: 'rgba(0,240,255,0.45)' },
    { key: 'green', label: 'Green(Neon cyber)', hex: '#00ff88', desc: 'Overclocked Matrix Pulse', glow: 'rgba(0,255,136,0.45)' },
    { key: 'red', label: 'Red', hex: '#ef4444', desc: 'High-Alert Thermal Array', glow: 'rgba(239,68,68,0.45)' },
    { key: 'orange', label: 'Orange', hex: '#f97316', desc: 'Tactical Plasma Core', glow: 'rgba(249,115,22,0.45)' },
  ];

  const currentOrbTheme: OrbThemeKey = (orbTheme || (settings.orbTheme as OrbThemeKey) || 'white');
  const [localOrbTheme, setLocalOrbTheme] = useState<OrbThemeKey>(currentOrbTheme);
  const [orbFeedbackMsg, setOrbFeedbackMsg] = useState<string>('');
  const [customHexColor, setCustomHexColor] = useState<string>(() => {
    const found = MANDATORY_ORB_COLORS.find(c => c.key === currentOrbTheme);
    return found ? found.hex : '#ffffff';
  });

  useEffect(() => {
    if (orbTheme) {
      setLocalOrbTheme(orbTheme);
      const found = MANDATORY_ORB_COLORS.find(c => c.key === orbTheme);
      if (found) setCustomHexColor(found.hex);
    }
  }, [orbTheme]);

  const activeOrbTheme = localOrbTheme || currentOrbTheme;

  const handleSelectOrbColor = (newTheme: OrbThemeKey) => {
    audioSynth.playChime();
    setLocalOrbTheme(newTheme);
    const selectedObj = MANDATORY_ORB_COLORS.find(c => c.key === newTheme);
    if (selectedObj) {
      setCustomHexColor(selectedObj.hex);
    }
    if (onOrbThemeChange) {
      onOrbThemeChange(newTheme);
    }
    onUpdateSettings({ orbTheme: newTheme });
    window.dispatchEvent(
      new CustomEvent('cypher-orb-theme-change', {
        detail: newTheme,
      })
    );
    setOrbFeedbackMsg(`Orb Core tuned to ${selectedObj?.label || newTheme}`);
    setTimeout(() => setOrbFeedbackMsg(''), 3200);
  };

  const handleCustomHexChange = (hex: string) => {
    setCustomHexColor(hex);
    audioSynth.playClick();
    window.dispatchEvent(
      new CustomEvent('cypher-orb-theme-change', {
        detail: hex,
      })
    );
    setOrbFeedbackMsg(`Orb Core custom color set to ${hex.toUpperCase()}`);
    setTimeout(() => setOrbFeedbackMsg(''), 3200);
  };

  const handleTestPulse = () => {
    audioSynth.playChime();
    window.dispatchEvent(
      new CustomEvent('cypher-orb-manual-spin', {
        detail: { deltaX: 0.35, deltaY: 0.15 },
      })
    );
    setOrbFeedbackMsg('Pulse transmitted to 3D Holographic Core');
    setTimeout(() => setOrbFeedbackMsg(''), 3000);
  };

  // Gemini API Key Management State
  const [geminiKeyInput, setGeminiKeyInput] = useState<string>(() => {
    const active = getActiveApiKey();
    return isConfiguredApiKey(active) ? active : '';
  });
  const [showGeminiKey, setShowGeminiKey] = useState<boolean>(false);
  const [geminiKeySaveStatus, setGeminiKeySaveStatus] = useState<string>('');

  useEffect(() => {
    const loadVoices = () => {
      const available = speechService.getAvailableVoices();
      setVoices(available);
      if (available.length > 0 && !settings.voiceURI) {
        onUpdateSettings({ voiceURI: available[0].voiceURI });
      }
    };

    loadVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [settings.voiceURI, onUpdateSettings]);

  // Test Speakers
  const handleTestSpeakers = () => {
    setSpeakerTestState('testing');
    speechService.speak('Audio subsystem operational. Cypher synthesizer ready.', {
      voiceURI: settings.voiceURI,
      volume: settings.volume,
      rate: settings.rate,
      pitch: settings.pitch,
      callbacks: {
        onEnd: () => setSpeakerTestState('success'),
        onError: () => setSpeakerTestState('idle'),
      },
    });
  };

  // Test Microphone
  const handleTestMicrophone = () => {
    setMicTestState('listening');
    voiceInputService.startListening({
      onListeningStart: () => setMicTestState('listening'),
      onTranscript: (t) => {
        if (t.trim()) {
          setMicTestState('success');
          voiceInputService.stopListening();
        }
      },
      onListeningEnd: () => setMicTestState('idle'),
      onError: () => setMicTestState('idle'),
    });
  };

  // Test Gemini Connection
  const handleTestGemini = async () => {
    setGeminiTestState('checking');
    setGeminiTestMsg('Testing Gemini Intelligence connection...');
    try {
      const res = await geminiService.query('Ping test connection.');
      if (res.isLocalFallback) {
        setGeminiTestState('offline');
        setGeminiTestMsg('Local offline assistant engine operational.');
      } else {
        setGeminiTestState('success');
        setGeminiTestMsg('Gemini Intelligence API online and responding.');
      }
    } catch {
      setGeminiTestState('offline');
      setGeminiTestMsg('Local assistant engine operational.');
    }
  };

  // Test Camera
  const handleTestCamera = async () => {
    if (cameraService.getIsActive()) {
      cameraService.stopCamera('Settings Test');
    } else {
      await cameraService.startCamera();
    }
  };

  // Handle Save Gemini Key
  const handleSaveGeminiKey = () => {
    setActiveApiKey(geminiKeyInput.trim());
    setGeminiKeySaveStatus('Gemini API Key saved and active!');
    setTimeout(() => setGeminiKeySaveStatus(''), 3500);
    handleTestGemini();
  };

  // Handle Reset Gemini Key to Default
  const handleResetGeminiKey = () => {
    setActiveApiKey('');
    setGeminiKeyInput('');
    setGeminiKeySaveStatus('Custom key cleared. Default system configuration restored.');
    setTimeout(() => setGeminiKeySaveStatus(''), 3500);
    handleTestGemini();
  };

  return (
    <div id="settings-screen-root" className="flex-1 min-h-0 flex flex-col p-4 md:p-6 max-w-5xl mx-auto w-full space-y-6 overflow-y-auto">
      {/* Header */}
      <div className="bg-[#0A0A0A]/90 p-5 rounded-2xl border border-white/5 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)] flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-white" />
            <h2 className="text-sm font-mono font-medium uppercase tracking-widest text-white">
              Assistant Settings & Diagnostics
            </h2>
          </div>
          <p className="text-xs text-white/50 font-sans mt-1">
            Configure synthetic voice output, wake phrases, Google Gemini neural keys, accessibility, and run hardware diagnostics.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white text-white hover:text-black border border-white/20 font-mono text-xs font-bold transition flex items-center gap-1 cursor-pointer shrink-0"
            title="Close Settings & return to Orb"
          >
            <X className="w-3.5 h-3.5" />
            <span>CLOSE</span>
          </button>
        )}
      </div>

      {/* GOOGLE GEMINI NEURAL ENGINE & API KEY MANAGEMENT CARD */}
      <div className="p-5 rounded-2xl bg-[#0A0A0A]/90 border border-white/15 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)] space-y-4">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-white" />
            <h3 className="text-xs font-mono font-medium uppercase tracking-widest text-white/90">
              Google Gemini Neural Engine & API Key
            </h3>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono tracking-wider uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            Gemini Core Active
          </span>
        </div>

        <p className="text-xs text-white/60 font-sans leading-relaxed">
          CYPHER is powered by Google Gemini 3.8 Flash with cascaded models and autonomous local offline fallback. You can inspect, supply, or change your Gemini API key below anytime, or leave it blank to use the pre-configured server environment.
        </p>

        {/* API Key Input & Action Controls */}
        <div className="space-y-2">
          <label className="text-[10px] font-mono text-white/40 tracking-wider uppercase flex items-center justify-between">
            <span>Google Gemini API Key</span>
            <span className="text-white/60">Optional / Client Override</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type={showGeminiKey ? 'text' : 'password'}
                value={geminiKeyInput}
                onChange={(e) => setGeminiKeyInput(e.target.value)}
                placeholder="AIzaSy... (optional override)"
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-white pr-10"
              />
              <button
                type="button"
                onClick={() => setShowGeminiKey(!showGeminiKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
                title={showGeminiKey ? 'Hide Key' : 'Reveal Key'}
              >
                {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveGeminiKey}
                className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-200 text-black font-mono font-medium text-xs tracking-wider uppercase flex items-center gap-1.5 transition-all active:scale-95 shadow-[0_0_15px_rgba(255,255,255,0.2)]"
                title="Save changes to Gemini API key"
              >
                <Save className="w-3.5 h-3.5" />
                Save Key
              </button>

              <button
                type="button"
                onClick={handleTestGemini}
                disabled={geminiTestState === 'checking'}
                className="px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white font-mono text-xs tracking-wider uppercase flex items-center gap-1.5 transition-all active:scale-95"
                title="Ping and test Gemini neural connection"
              >
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                {geminiTestState === 'checking' ? 'Testing...' : 'Test Key'}
              </button>

              <button
                type="button"
                onClick={handleResetGeminiKey}
                className="px-3 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 text-white/60 hover:text-white text-xs font-mono transition-all active:scale-95"
                title="Reset to system default key"
              >
                <ResetIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Feedback & Diagnostic messages */}
          {geminiKeySaveStatus && (
            <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              {geminiKeySaveStatus}
            </div>
          )}

          {geminiTestMsg && (
            <div
              className={`p-2.5 rounded-xl text-xs font-mono flex items-center gap-2 ${
                geminiTestState === 'success'
                  ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-300'
                  : geminiTestState === 'offline'
                  ? 'bg-amber-950/40 border border-amber-500/30 text-amber-300'
                  : 'bg-white/[0.04] border border-white/10 text-white/70'
              }`}
            >
              {geminiTestState === 'success' ? (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
              ) : geminiTestState === 'offline' ? (
                <CheckCircle className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Zap className="w-3.5 h-3.5 text-amber-400 animate-spin" />
              )}
              {geminiTestMsg}
            </div>
          )}
        </div>
      </div>

      {/* HOLOGRAPHIC ORB CORE COLOUR SELECTOR CARD */}
      <div id="settings-orb-core-card" className="p-5 rounded-2xl bg-[#0A0A0A]/90 border border-white/10 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
          <div className="flex items-center gap-2.5">
            <Palette className="w-4 h-4 text-white" />
            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-white/95">
                Holographic Orb Core & Colour Engine
              </h3>
              <p className="text-[11px] text-white/50 font-sans">
                Real-time 3D kinetic orb spectrum tuning, core luminescence, and material synchronization.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="w-3 h-3 rounded-full animate-pulse transition-colors"
              style={{
                backgroundColor: customHexColor,
                boxShadow: `0 0 12px ${customHexColor}`,
              }}
            />
            <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase bg-white/[0.05] text-white/90 border border-white/15">
              Core: {MANDATORY_ORB_COLORS.find(c => c.key === activeOrbTheme)?.label || customHexColor}
            </span>
            <button
              type="button"
              id="btn-test-orb-pulse"
              onClick={handleTestPulse}
              className="px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white/90 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="Send kinetic spin and audio pulse to Orb"
            >
              <Sparkles className="w-3 h-3 text-white animate-pulse" />
              <span>Test Pulse</span>
            </button>
          </div>
        </div>

        {/* Live Orb Core Status + Quick Description */}
        <div className="flex flex-col sm:flex-row items-center gap-4 p-3.5 rounded-xl bg-black/50 border border-white/5">
          {/* Animated Interactive Miniature Orb Core Avatar */}
          <div
            className="relative w-16 h-16 shrink-0 flex items-center justify-center rounded-full cursor-pointer group"
            onClick={handleTestPulse}
            title="Click to trigger Orb Core kinetic spin"
          >
            <div
              className="absolute inset-0 rounded-full blur-md opacity-75 transition-all duration-300 group-hover:scale-125"
              style={{ backgroundColor: customHexColor }}
            />
            <div
              className="absolute inset-1 rounded-full border border-dashed border-white/40 animate-[spin_12s_linear_infinite]"
            />
            <div
              className="absolute inset-2.5 rounded-full border border-white/60 animate-[spin_8s_linear_infinite_reverse]"
              style={{ borderColor: customHexColor }}
            />
            <div
              className="relative w-5 h-5 rounded-full shadow-lg transition-transform duration-300 group-hover:scale-110 flex items-center justify-center"
              style={{
                backgroundColor: customHexColor,
                boxShadow: `0 0 16px ${customHexColor}`,
              }}
            >
              <div className="w-2 h-2 rounded-full bg-white animate-ping opacity-75" />
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1">
            <div className="text-xs font-mono font-bold text-white flex items-center justify-center sm:justify-start gap-2">
              <span>ORB CORE ACTIVE STATUS:</span>
              <span className="text-emerald-400 font-bold">ONLINE & SYNCED</span>
            </div>
            <p className="text-[11px] text-white/60 font-sans leading-relaxed">
              Tuning changes instantly permeate through the central inner core, outer geometric cages, equatorial harmonic audio equalizers, and particle starfield.
            </p>
          </div>

          {/* Quick Dropdown Fallback */}
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="orb-color-selector" className="text-[10px] font-mono text-white/50 uppercase tracking-wider">
              Selector:
            </label>
            <select
              id="orb-color-selector"
              value={activeOrbTheme}
              onChange={(e) => handleSelectOrbColor(e.target.value as OrbThemeKey)}
              className="bg-[#121212] border border-white/15 text-white text-xs font-mono rounded-xl px-3 py-1.5 focus:outline-none focus:border-white transition-colors cursor-pointer"
            >
              {MANDATORY_ORB_COLORS.map((opt) => (
                <option key={opt.key} value={opt.key} className="bg-[#121212] text-white">
                  {opt.label} ({opt.hex})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 5 Core Luminous Spectrum Preset Cards */}
        <div>
          <div className="text-[10px] font-mono text-white/50 uppercase tracking-wider mb-2">
            Primary Luminous Spectrum Profiles:
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {MANDATORY_ORB_COLORS.map((opt) => {
              const isSelected = activeOrbTheme === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  id={`orb-color-option-${opt.key}`}
                  onClick={() => handleSelectOrbColor(opt.key)}
                  className={`group relative p-3.5 rounded-xl border text-left flex flex-col items-start gap-2 transition-all active:scale-95 cursor-pointer ${
                    isSelected
                      ? 'bg-white/[0.09] border-white/40 shadow-lg ring-1 ring-white/30'
                      : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/5 hover:border-white/20'
                  }`}
                  style={{
                    boxShadow: isSelected ? `0 0 20px ${opt.glow}` : undefined,
                  }}
                >
                  <div className="flex items-center justify-between w-full">
                    <div
                      className="w-5 h-5 rounded-full border border-white/30 transition-transform group-hover:scale-110 shadow-sm"
                      style={{
                        backgroundColor: opt.hex,
                        boxShadow: `0 0 12px ${opt.hex}`,
                      }}
                    />
                    {isSelected ? (
                      <CheckCircle className="w-3.5 h-3.5 text-white" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-white/10 group-hover:bg-white/30" />
                    )}
                  </div>
                  <div>
                    <div className={`text-xs font-mono font-medium ${isSelected ? 'text-white font-bold' : 'text-white/80 group-hover:text-white'}`}>
                      {opt.label}
                    </div>
                    <div className="text-[10px] font-sans text-white/40 mt-0.5 line-clamp-1">
                      {opt.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Orb Core Color Picker & Hex Tuner */}
        <div className="pt-2 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-mono text-white/50 uppercase tracking-wider">
              Custom Orb Core Color:
            </span>
            <div className="flex items-center gap-2">
              <input
                id="orb-core-native-color-picker"
                type="color"
                value={customHexColor.startsWith('#') && customHexColor.length === 7 ? customHexColor : '#ffffff'}
                onChange={(e) => handleCustomHexChange(e.target.value)}
                className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border border-white/20 p-0.5"
                title="Choose custom Orb Core color"
              />
              <input
                id="orb-core-hex-input"
                type="text"
                value={customHexColor}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomHexColor(val);
                  if (/^#[0-9A-F]{6}$/i.test(val)) {
                    handleCustomHexChange(val);
                  }
                }}
                placeholder="#HEX..."
                maxLength={7}
                className="w-24 px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-white text-xs font-mono uppercase focus:outline-none focus:border-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              id="btn-orb-core-reset-default"
              onClick={() => handleSelectOrbColor('white')}
              className="px-3 py-1.5 rounded-lg text-[10px] font-mono text-white/60 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 transition-colors cursor-pointer"
            >
              Reset to Monochrome White
            </button>
          </div>
        </div>

        {orbFeedbackMsg && (
          <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs font-mono flex items-center gap-2 animate-in fade-in duration-200">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            {orbFeedbackMsg}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Voice & Speech Synthesizer */}
        <div className="p-5 rounded-2xl bg-[#0A0A0A]/90 border border-white/5 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)] space-y-4">
          <div className="flex items-center gap-2 border-b border-white/5 pb-3">
            <Volume2 className="w-4 h-4 text-white" />
            <h3 className="text-xs font-mono font-medium uppercase tracking-widest text-white/90">
              Voice Output Engine
            </h3>
          </div>

          {/* Voice Selector */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-mono text-white/40 tracking-wider uppercase">Synthesizer Voice</label>
            <select
              value={settings.voiceURI}
              onChange={(e) => onUpdateSettings({ voiceURI: e.target.value })}
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-white font-mono"
            >
              {voices.length === 0 ? (
                <option value="" className="bg-[#0A0A0A] text-white">Default System Voice</option>
              ) : (
                voices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI} className="bg-[#0A0A0A] text-white">
                    {v.name} ({v.lang})
                  </option>
                ))
              )}
              <optgroup label="Gemini neural voices (female)">
                {GEMINI_VOICES.map((g) => (
                  <option key={g.id} value={`gemini:${g.id}`} className="bg-[#0A0A0A] text-white">{g.label}</option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Volume Slider */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono text-white/50 uppercase tracking-wider">
              <span>Volume</span>
              <span>{Math.round(settings.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.volume}
              onChange={(e) => onUpdateSettings({ volume: parseFloat(e.target.value) })}
              className="w-full accent-white bg-white/10 h-1.5 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Speed / Rate Slider */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10px] font-mono text-white/50 uppercase tracking-wider">
              <span>Speech Rate</span>
              <span>{settings.rate}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={settings.rate}
              onChange={(e) => onUpdateSettings({ rate: parseFloat(e.target.value) })}
              className="w-full accent-white bg-white/10 h-1.5 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Auto-Speak Toggle */}
          <div className="flex items-center justify-between pt-2">
            <div>
              <div className="text-xs font-medium text-white/90">Auto-Speak Answers</div>
              <div className="text-[11px] text-white/40">Read responses aloud automatically</div>
            </div>
            <button
              onClick={() => onUpdateSettings({ autoSpeak: !settings.autoSpeak })}
              className={`w-11 h-6 rounded-full transition-colors relative ${
                settings.autoSpeak ? 'bg-white shadow-[0_0_10px_rgba(255,255,255,0.4)]' : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-black transition-transform ${
                  settings.autoSpeak ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Intelligence Card Toggle */}
          <div className="flex items-center justify-between border-t border-white/5 pt-3">
            <div>
              <div className="text-xs font-medium text-white/90">CYPHER Intelligence Card</div>
              <div className="text-[11px] text-white/40">Interactive floating smart cards (weather, timers, media)</div>
            </div>
            <button
              onClick={() => {
                const nextVal = !settings.intelligenceCardsEnabled;
                try {
                  localStorage.setItem('cypher_intelligence_cards_enabled', String(nextVal));
                  window.dispatchEvent(new CustomEvent('cypher-toggle-intelligence-card', { detail: { enabled: nextVal } }));
                } catch {}
                onUpdateSettings({ intelligenceCardsEnabled: nextVal });
              }}
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                settings.intelligenceCardsEnabled ? 'bg-cyan-500 shadow-[0_0_10px_rgba(34,211,238,0.4)]' : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  settings.intelligenceCardsEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Card 2: Vision & Wake Word */}
        <div className="p-5 rounded-2xl bg-[#0A0A0A]/90 border border-white/5 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)] space-y-4">
          <div className="flex items-center gap-2 border-b border-white/5 pb-3">
            <Mic className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-mono font-medium uppercase tracking-widest text-white/90">
              Voice & Vision Controls
            </h3>
          </div>

          {/* Wake Word Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-white/90">Wake Phrase (&quot;Cypher&quot;)</div>
              <div className="text-[11px] text-white/40">Triggers assistant upon hearing name</div>
            </div>
            <button
              onClick={() => onUpdateSettings({ wakeWordEnabled: !settings.wakeWordEnabled })}
              className={`w-11 h-6 rounded-full transition-colors relative ${
                settings.wakeWordEnabled ? 'bg-cyan-500 shadow-[0_0_10px_rgba(34,211,238,0.3)]' : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  settings.wakeWordEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Gesture Controls Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-white/90">Gesture Control Triggers</div>
              <div className="text-[11px] text-white/40">Palm to listen, Fist to STOP</div>
            </div>
            <button
              onClick={() => onUpdateSettings({ gestureControlEnabled: !settings.gestureControlEnabled })}
              className={`w-11 h-6 rounded-full transition-colors relative ${
                settings.gestureControlEnabled ? 'bg-cyan-500 shadow-[0_0_10px_rgba(34,211,238,0.3)]' : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  settings.gestureControlEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Object Recognition Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-white/90">Desktop Object Recognition</div>
              <div className="text-[11px] text-white/40">Identifies cups, bottles, hardware</div>
            </div>
            <button
              onClick={() => onUpdateSettings({ objectRecognitionEnabled: !settings.objectRecognitionEnabled })}
              className={`w-11 h-6 rounded-full transition-colors relative ${
                settings.objectRecognitionEnabled ? 'bg-cyan-500 shadow-[0_0_10px_rgba(34,211,238,0.3)]' : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  settings.objectRecognitionEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Accessibility: Reduced Motion & High Contrast */}
          <div className="flex items-center justify-between border-t border-white/5 pt-3">
            <div>
              <div className="text-xs font-medium text-white/90">Reduced Motion</div>
              <div className="text-[11px] text-white/40">Disables kinetic orb animations</div>
            </div>
            <button
              onClick={() => onUpdateSettings({ reducedMotion: !settings.reducedMotion })}
              className={`w-11 h-6 rounded-full transition-colors relative ${
                settings.reducedMotion ? 'bg-white shadow-[0_0_10px_rgba(255,255,255,0.4)]' : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-black transition-transform ${
                  settings.reducedMotion ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Card 3: Hardware Diagnostics Self-Tests */}
      <div className="p-5 rounded-2xl bg-[#0A0A0A]/90 border border-white/5 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)] space-y-4">
        <div className="flex items-center gap-2 border-b border-white/5 pb-3">
          <Zap className="w-4 h-4 text-white" />
          <h3 className="text-xs font-mono font-medium uppercase tracking-widest text-white/90">
            Hardware & Service Diagnostics
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Test Speakers */}
          <button
            onClick={handleTestSpeakers}
            className="p-3.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 flex flex-col items-start gap-1 text-left transition-all active:scale-95 group"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-mono text-white/80 group-hover:text-white">Speakers / TTS</span>
              {speakerTestState === 'success' && <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />}
            </div>
            <span className="text-[10px] font-mono text-white/40">
              {speakerTestState === 'testing' ? 'Speaking test phrase...' : 'Click to test audio'}
            </span>
          </button>

          {/* Test Microphone */}
          <button
            onClick={handleTestMicrophone}
            className="p-3.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 flex flex-col items-start gap-1 text-left transition-all active:scale-95 group"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-mono text-white/80 group-hover:text-white">Microphone</span>
              {micTestState === 'success' && <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />}
            </div>
            <span className="text-[10px] font-mono text-white/40">
              {micTestState === 'listening' ? 'Speak a word now...' : 'Click to test mic'}
            </span>
          </button>

          {/* Test Gemini */}
          <button
            onClick={handleTestGemini}
            className="p-3.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 flex flex-col items-start gap-1 text-left transition-all active:scale-95 group"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-mono text-white/80 group-hover:text-white">Gemini Intelligence</span>
              {geminiTestState === 'success' && <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />}
            </div>
            <span className="text-[10px] font-mono text-white/40">
              {geminiTestState === 'checking' ? 'Testing connection...' : 'Test Gemini endpoint'}
            </span>
          </button>

          {/* Test Camera */}
          <button
            onClick={handleTestCamera}
            className="p-3.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 flex flex-col items-start gap-1 text-left transition-all active:scale-95 group"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-mono text-white/80 group-hover:text-white">Camera Hardware</span>
            </div>
            <span className="text-[10px] font-mono text-white/40">Toggle camera test stream</span>
          </button>
        </div>

        {geminiTestMsg && (
          <div className={`p-3.5 rounded-xl text-xs font-mono ${geminiTestState === 'success' ? 'bg-emerald-950/40 border border-emerald-500/40 text-emerald-300' : 'bg-amber-950/40 border border-amber-500/40 text-amber-300'}`}>
            {geminiTestMsg}
          </div>
        )}
      </div>

      {/* Card 4: Data & Conversation Reset */}
      <div className="p-5 rounded-2xl bg-[#0A0A0A]/90 border border-white/5 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)] flex items-center justify-between">
        <div>
          <div className="text-xs font-medium text-white/90">Clear Conversation History</div>
          <div className="text-[11px] text-white/40">Clears user and assistant messages from the session view</div>
        </div>
        <button
          onClick={onClearHistory}
          className="px-4 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 border border-red-500/40 text-xs font-mono uppercase tracking-widest flex items-center gap-2 transition-all active:scale-95 shadow-[0_0_15px_rgba(239,68,68,0.2)]"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Chat
        </button>
      </div>
    </div>
  );
};
