/**
 * @file alexa_response_card.tsx
 * @description Authentic Amazon Echo Show / Echo Spot Interactive Response Card.
 * 
 * Floats gracefully above the search bar only when Alexa responds to commands:
 * - Weather Forecast with high/low, humidity, conditions
 * - Interactive Live Timer with progress circle, ticking seconds, pause/cancel
 * - Smart Home Controller with live toggle switches (lights, locks, thermostat)
 * - Space Ambient Audio Player with real generative synthesizer
 * - Flash Briefing & Intelligence summary
 * - Fun utilities (Joke, Coin Flip, Dice Roll)
 * - Knowledge / Q&A text card with dismiss button
 */

import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CloudSun,
  Sun,
  CloudRain,
  CloudLightning,
  Clock,
  Volume2,
  VolumeX,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  X,
  Lightbulb,
  Lock,
  Unlock,
  Thermometer,
  Radio,
  Sparkles,
  Smile,
  Dices,
  CircleDot,
  Flame,
} from 'lucide-react';
import { audioSynth } from '../utils/audioSynth';
import { audioEarcons } from '../services/audio_earcons';

export type AlexaCardType =
  | 'weather'
  | 'timer'
  | 'smart_home'
  | 'ambient_sound'
  | 'flash_briefing'
  | 'joke'
  | 'coin_flip'
  | 'dice_roll'
  | 'general';

export interface AlexaCardData {
  id: string;
  type: AlexaCardType;
  title: string;
  subtitle?: string;
  text?: string;
  data?: any;
}

interface AlexaResponseCardProps {
  card: AlexaCardData | null;
  onClose: () => void;
  onAction?: (actionName: string, payload?: any) => void;
  className?: string;
}

export const AlexaResponseCard: React.FC<AlexaResponseCardProps> = ({
  card,
  onClose,
  onAction,
  className = '',
}) => {
  // Timer State
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(300);
  const [timerTotalSeconds, setTimerTotalSeconds] = useState<number>(300);
  const [timerRunning, setTimerRunning] = useState<boolean>(true);

  // Smart Home State
  const [smartLightsOn, setSmartLightsOn] = useState<boolean>(true);
  const [smartDoorsLocked, setSmartDoorsLocked] = useState<boolean>(true);
  const [smartTemperature, setSmartTemperature] = useState<number>(72);
  const [smartAmbientHue, setSmartAmbientHue] = useState<'cyan' | 'amber' | 'emerald'>('cyan');

  // Ambient Audio Player State
  const [isPlayingAmbient, setIsPlayingAmbient] = useState<boolean>(false);
  const ambientAudioCtxRef = useRef<AudioContext | null>(null);
  const ambientOscsRef = useRef<OscillatorNode[]>([]);
  const ambientGainRef = useRef<GainNode | null>(null);

  // Initialize card specific states
  useEffect(() => {
    if (!card) return;

    if (card.type === 'timer' && card.data?.durationSeconds) {
      setTimerTotalSeconds(card.data.durationSeconds);
      setTimerSecondsLeft(card.data.durationSeconds);
      setTimerRunning(true);
    }

    if (card.type === 'ambient_sound') {
      startAmbientAudio();
    }

    return () => {
      stopAmbientAudio();
    };
  }, [card]);

  // Timer Tick
  useEffect(() => {
    if (!card || card.type !== 'timer' || !timerRunning) return;

    const interval = setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          audioEarcons.playWakeChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [card, timerRunning]);

  // Ambient Audio Synthesizer (Space Ambient / Binaural relaxation tone)
  const startAmbientAudio = () => {
    try {
      if (ambientAudioCtxRef.current) return;
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      ambientAudioCtxRef.current = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.01, ctx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 1.5);
      masterGain.connect(ctx.destination);
      ambientGainRef.current = masterGain;

      // Create warm harmonic chord (A2 + E3 + C#4)
      const freqs = [110, 164.81, 277.18, 440];
      const oscs: OscillatorNode[] = [];

      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        // Slow subtle LFO detune
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(0.1 + i * 0.05, ctx.currentTime);
        lfoGain.gain.setValueAtTime(1.5, ctx.currentTime);
        lfo.connect(osc.frequency);
        lfo.start();

        osc.connect(masterGain);
        osc.start();
        oscs.push(osc);
      });

      ambientOscsRef.current = oscs;
      setIsPlayingAmbient(true);
    } catch (err) {
      console.warn('Ambient audio init:', err);
    }
  };

  const stopAmbientAudio = () => {
    try {
      if (ambientGainRef.current && ambientAudioCtxRef.current) {
        ambientGainRef.current.gain.exponentialRampToValueAtTime(
          0.0001,
          ambientAudioCtxRef.current.currentTime + 0.5
        );
      }
      setTimeout(() => {
        ambientOscsRef.current.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {}
        });
        ambientOscsRef.current = [];
        if (ambientAudioCtxRef.current) {
          ambientAudioCtxRef.current.close();
          ambientAudioCtxRef.current = null;
        }
        setIsPlayingAmbient(false);
      }, 600);
    } catch {
      setIsPlayingAmbient(false);
    }
  };

  const toggleAmbientSound = () => {
    audioSynth.playClick();
    if (isPlayingAmbient) {
      stopAmbientAudio();
    } else {
      startAmbientAudio();
    }
  };

  if (!card) return null;

  // Format seconds to mm:ss
  const formatTimerTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const s = sec % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const timerProgress = timerTotalSeconds > 0 ? (timerSecondsLeft / timerTotalSeconds) * 100 : 0;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.96 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className={`w-full max-w-2xl mx-auto z-30 select-none ${className}`}
      >
        <div className="relative overflow-hidden rounded-2xl bg-[#080808]/95 border border-white/20 shadow-[0_10px_40px_rgba(0,0,0,0.8)] backdrop-blur-2xl p-4 text-white font-mono">
          {/* Top Cypher Glow Beam */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-white/80 to-transparent shadow-[0_0_12px_rgba(255,255,255,0.6)]" />

          {/* Header Row */}
          <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)] animate-pulse" />
              <span className="text-[11px] font-bold text-white tracking-widest uppercase flex items-center gap-1.5">
                <span>CYPHER // INTELLIGENCE CARD</span>
                <span className="text-white/40 font-normal">• {((card?.type as string) || 'INTELLIGENCE').toUpperCase()}</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  audioSynth.playClick();
                  try {
                    localStorage.setItem('cypher_intelligence_cards_enabled', 'false');
                    window.dispatchEvent(new CustomEvent('cypher-toggle-intelligence-card', { detail: { enabled: false } }));
                  } catch {}
                  onClose();
                }}
                className="px-2 py-0.5 rounded text-[10px] font-mono text-white/50 hover:text-rose-300 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/40 transition-all cursor-pointer"
                title="Turn off all intelligence cards"
              >
                Turn Off
              </button>

              <button
                type="button"
                onClick={() => {
                  audioSynth.playClick();
                  onClose();
                }}
                className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-all"
                title="Dismiss Cypher Card"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* CARD BODY: Dynamic Views */}
          {/* 1. WEATHER CARD */}
          {card.type === 'weather' && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-1">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shadow-inner">
                  <CloudSun className="w-10 h-10 text-white animate-pulse" />
                </div>
                <div>
                  <div className="text-xs text-white/60 font-semibold">{card.title}</div>
                  <div className="text-3xl font-black text-white tracking-tight flex items-baseline gap-2">
                    <span>{card.data?.temp ?? 74}°F</span>
                    <span className="text-sm font-normal text-white/80">
                      {card.data?.condition ?? 'Partly Cloudy'}
                    </span>
                  </div>
                  <div className="text-[11px] text-white/50">
                    High: {card.data?.high ?? 78}° • Low: {card.data?.low ?? 62}° • Humidity: {card.data?.humidity ?? '48%'}
                  </div>
                </div>
              </div>

              {/* 3-Day Forecast Strip */}
              <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-xl p-2 text-center text-[10px]">
                <div className="px-2">
                  <div className="text-white/50">TODAY</div>
                  <Sun className="w-4 h-4 text-amber-400 mx-auto my-1" />
                  <div className="text-white font-bold">78°</div>
                </div>
                <div className="w-[1px] h-8 bg-white/10" />
                <div className="px-2">
                  <div className="text-white/50">TOMORROW</div>
                  <CloudSun className="w-4 h-4 text-[#00f0ff] mx-auto my-1" />
                  <div className="text-white font-bold">75°</div>
                </div>
                <div className="w-[1px] h-8 bg-white/10" />
                <div className="px-2">
                  <div className="text-white/50">FRI</div>
                  <CloudRain className="w-4 h-4 text-sky-400 mx-auto my-1" />
                  <div className="text-white font-bold">71°</div>
                </div>
              </div>
            </div>
          )}

          {/* 2. TIMER CARD */}
          {card.type === 'timer' && (
            <div className="flex items-center justify-between gap-4 py-2">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-white/10"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="text-white transition-all duration-1000 ease-linear"
                      strokeDasharray={`${timerProgress}, 100`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <Clock className="w-6 h-6 text-white absolute" />
                </div>

                <div>
                  <div className="text-xs text-white/60">{card.title}</div>
                  <div className="text-3xl font-black text-white tracking-widest font-mono">
                    {formatTimerTime(timerSecondsLeft)}
                  </div>
                  <div className="text-[11px] text-white/50">
                    {timerSecondsLeft === 0
                      ? '⚡ Timer finished!'
                      : timerRunning
                      ? 'Counting down in background...'
                      : 'Paused'}
                  </div>
                </div>
              </div>

              {/* Timer Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playClick();
                    setTimerRunning(!timerRunning);
                  }}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                    timerRunning
                      ? 'bg-white/10 text-white border border-white/20 hover:bg-white/20'
                      : 'bg-white text-black shadow-[0_0_12px_rgba(255,255,255,0.4)]'
                  }`}
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{timerRunning ? 'PAUSE' : 'RESUME'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playClick();
                    setTimerSecondsLeft(timerTotalSeconds);
                    setTimerRunning(true);
                  }}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10"
                  title="Reset Timer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* 3. SMART HOME CARD */}
          {card.type === 'smart_home' && (
            <div className="space-y-3 py-1">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-white/60">{card.title}</div>
                  <div className="text-sm font-bold text-white">4 Connected Devices Active</div>
                </div>
                <div className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                  ECO HUB ONLINE
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {/* Light Switch */}
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playClick();
                    setSmartLightsOn(!smartLightsOn);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between h-20 ${
                    smartLightsOn
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
                      : 'bg-black/40 border-white/10 text-white/50 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <Lightbulb className={`w-4 h-4 ${smartLightsOn ? 'text-amber-400' : 'text-white/40'}`} />
                    <span className="text-[9px] font-bold">{smartLightsOn ? 'ON' : 'OFF'}</span>
                  </div>
                  <div className="text-[11px] font-bold text-white leading-tight">Living Lights</div>
                </button>

                {/* Door Lock */}
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playClick();
                    setSmartDoorsLocked(!smartDoorsLocked);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between h-20 ${
                    smartDoorsLocked
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                      : 'bg-red-500/20 border-red-500/50 text-red-200'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    {smartDoorsLocked ? (
                      <Lock className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Unlock className="w-4 h-4 text-red-400" />
                    )}
                    <span className="text-[9px] font-bold">{smartDoorsLocked ? 'LOCKED' : 'UNLOCKED'}</span>
                  </div>
                  <div className="text-[11px] font-bold text-white leading-tight">Security Lock</div>
                </button>

                {/* Thermostat */}
                <div className="p-2 rounded-xl bg-black/40 border border-white/10 flex flex-col justify-between h-20">
                  <div className="flex items-center justify-between">
                    <Thermometer className="w-4 h-4 text-[#00f0ff]" />
                    <span className="text-xs font-bold text-white">{smartTemperature}°F</span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setSmartTemperature((t) => t - 1)}
                      className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white font-bold text-xs"
                    >
                      -
                    </button>
                    <span className="text-[9px] text-white/50">HVAC</span>
                    <button
                      type="button"
                      onClick={() => setSmartTemperature((t) => t + 1)}
                      className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white font-bold text-xs"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Ambient Glow Hue */}
                <button
                  type="button"
                  onClick={() => {
                    audioSynth.playClick();
                    setSmartAmbientHue((h) => (h === 'cyan' ? 'amber' : h === 'amber' ? 'emerald' : 'cyan'));
                  }}
                  className="p-2.5 rounded-xl border border-[#00f0ff]/30 bg-[#00f0ff]/10 text-left transition-all flex flex-col justify-between h-20"
                >
                  <div className="flex items-center justify-between">
                    <Sparkles className="w-4 h-4 text-[#00f0ff]" />
                    <span className="text-[9px] font-bold text-[#00f0ff] uppercase">{smartAmbientHue}</span>
                  </div>
                  <div className="text-[11px] font-bold text-white leading-tight">Glow Mood</div>
                </button>
              </div>
            </div>
          )}

          {/* 4. AMBIENT SOUND PLAYER CARD */}
          {card.type === 'ambient_sound' && (
            <div className="flex items-center justify-between gap-4 py-2">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
                  <Volume2 className="w-6 h-6 text-white animate-pulse" />
                </div>
                <div>
                  <div className="text-xs text-white/60">Cypher Ambient Soundscape</div>
                  <div className="text-sm font-bold text-white">Cosmic Drone // 432 Hz Harmonic</div>
                  <div className="text-[10px] text-emerald-400">
                    {isPlayingAmbient ? '• Synthesizing generative relaxing frequencies' : 'Sound paused'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAmbientSound}
                  className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                    isPlayingAmbient
                      ? 'bg-white text-black shadow-[0_0_12px_rgba(255,255,255,0.4)]'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {isPlayingAmbient ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isPlayingAmbient ? 'PAUSE SOUND' : 'PLAY'}</span>
                </button>
              </div>
            </div>
          )}

          {/* 5. FLASH BRIEFING CARD */}
          {card.type === 'flash_briefing' && (
            <div className="space-y-2 py-1">
              <div className="flex items-center justify-between">
                <div className="text-xs text-white/60">{card.title}</div>
                <div className="text-[10px] text-white font-bold">ALL SUBSYSTEMS NOMINAL</div>
              </div>
              <p className="text-xs text-white/90 leading-relaxed bg-black/40 p-2.5 rounded-xl border border-white/10">
                {card.text}
              </p>
            </div>
          )}

          {/* 6. JOKE & FUN CARD */}
          {(card.type === 'joke' || card.type === 'coin_flip' || card.type === 'dice_roll') && (
            <div className="space-y-2 py-1">
              <div className="flex items-center gap-2 text-xs text-amber-400 font-bold">
                {card.type === 'joke' && <Smile className="w-4 h-4" />}
                {card.type === 'coin_flip' && <CircleDot className="w-4 h-4" />}
                {card.type === 'dice_roll' && <Dices className="w-4 h-4" />}
                <span>{card.title}</span>
              </div>
              <p className="text-xs sm:text-sm text-white font-medium bg-black/40 p-3 rounded-xl border border-white/10 leading-relaxed">
                {card.text}
              </p>
            </div>
          )}

          {/* 7. GENERAL CARD (or any unhandled type) */}
          {(card.type === 'general' || !['weather', 'timer', 'smart_home', 'ambient_sound', 'flash_briefing', 'joke', 'coin_flip', 'dice_roll'].includes(card.type)) && (
            <div className="space-y-2 py-1">
              <div className="text-xs text-white/60 font-semibold">{card.title || 'Intelligence Brief'}</div>
              <p className="text-xs sm:text-sm text-white/90 bg-black/40 p-3 rounded-xl border border-white/10 leading-relaxed">
                {card.text || 'Processing intelligence query...'}
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export const CypherResponseCard = AlexaResponseCard;
