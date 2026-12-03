/**
 * @file alexa_light_bar.tsx
 * @description Authentic Amazon Echo / Echo Show Dynamic Light Bar.
 * 
 * Features:
 * - Electric Cyan (#00F0FF) & Deep Azure (#0066FF) illumination states
 * - Listening: Expanding audio-reactive spotlight
 * - Thinking: Signature continuous sweeping cyan beam
 * - Speaking: Voice-synchronized cyan acoustic ripples
 * - Muted: Solid security amber/red indicator
 * - Ambient surface reflection matching Echo Show devices
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Volume2, Sparkles } from 'lucide-react';

export interface AlexaLightBarProps {
  state: 'idle' | 'listening' | 'thinking' | 'speaking' | 'muted' | 'error';
  audioLevel?: number; // 0.0 - 1.0
  interimTranscript?: string;
  onMicToggle?: () => void;
  className?: string;
}

export const AlexaLightBar: React.FC<AlexaLightBarProps> = ({
  state,
  audioLevel = 0,
  interimTranscript = '',
  onMicToggle,
  className = '',
}) => {
  const isListening = state === 'listening';
  const isThinking = state === 'thinking';
  const isSpeaking = state === 'speaking';
  const isMuted = state === 'muted';

  // Dynamic beam scale based on audio volume
  const dynamicScale = Math.min(1 + audioLevel * 1.5, 2.4);

  return (
    <div className={`relative w-full flex flex-col items-center select-none ${className}`}>
      {/* Transcript or Active Directive Subtitle */}
      <AnimatePresence>
        {(isListening || isThinking || interimTranscript) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="mb-2 max-w-xl px-4 py-1.5 rounded-full bg-black/80 border border-[#f97316]/40 backdrop-blur-md flex items-center gap-2 shadow-[0_0_20px_rgba(249,115,22,0.25)]"
          >
            <div className="w-2 h-2 rounded-full bg-[#f97316] animate-ping" />
            <span className="text-xs font-mono text-[#f97316] tracking-wide truncate">
              {interimTranscript || (isListening ? 'Listening for command...' : 'Thinking...')}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The Iconic Cypher Voice Light Bar */}
      <div className="relative w-full max-w-3xl h-2.5 rounded-full overflow-hidden bg-black/60 border border-white/10 shadow-2xl flex items-center justify-center">
        {/* State: Muted / Mic Off (Solid Amber/Red) */}
        {isMuted && (
          <div className="absolute inset-0 bg-gradient-to-r from-red-600 via-orange-500 to-red-600 shadow-[0_0_25px_rgba(239,68,68,0.8)]" />
        )}

        {/* State: Idle (Soft Ambient Orange Baseline) */}
        {state === 'idle' && (
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#f97316]/25 to-transparent" />
        )}

        {/* State: Listening (Electric Warm Orange + Deep Amber Spotlight) */}
        {isListening && (
          <div className="absolute inset-0 flex items-center justify-center">
            {/* Background deep amber bar */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#7c2d12] via-[#c2410c] to-[#7c2d12]" />
            {/* Pulsing Warm Orange Center Beam */}
            <div
              className="h-full rounded-full bg-gradient-to-r from-transparent via-[#ff6321] to-transparent shadow-[0_0_30px_#ff6321]"
              style={{
                width: `${Math.max(25, dynamicScale * 40)}%`,
                transition: 'width 80ms ease-out',
              }}
            />
            {/* Hot Center White/Amber Core */}
            <div
              className="h-full w-12 bg-amber-100 rounded-full blur-[2px] shadow-[0_0_15px_#fbbf24]"
              style={{
                transform: `scaleX(${dynamicScale})`,
                transition: 'transform 80ms ease-out',
              }}
            />
          </div>
        )}

        {/* State: Thinking (Continuous Sweeping Orange Beam) */}
        {isThinking && (
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute inset-0 bg-[#431407]" />
            <motion.div
              className="h-full w-1/3 bg-gradient-to-r from-transparent via-[#f97316] to-transparent shadow-[0_0_30px_#f97316]"
              animate={{
                x: ['-100%', '300%'],
              }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          </div>
        )}

        {/* State: Speaking (Dynamic Voice Ripple) */}
        {isSpeaking && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="absolute inset-0 bg-gradient-to-r from-[#451a03] via-[#ea580c] to-[#451a03]" />
            <div
              className="h-full bg-gradient-to-r from-transparent via-[#ff8c38] to-transparent shadow-[0_0_35px_#f97316]"
              style={{
                width: `${Math.max(35, 45 + audioLevel * 55)}%`,
                transition: 'width 60ms ease-out',
              }}
            />
          </div>
        )}
      </div>

      {/* Surface Radial Reflection under Light Bar */}
      <div
        className="w-full max-w-2xl h-6 pointer-events-none transition-all duration-300"
        style={{
          background: isMuted
            ? 'radial-gradient(ellipse at top, rgba(239, 68, 68, 0.4) 0%, transparent 70%)'
            : isListening || isSpeaking
            ? `radial-gradient(ellipse at top, rgba(249, 115, 22, ${Math.max(0.35, audioLevel * 0.9)}) 0%, transparent 70%)`
            : isThinking
            ? 'radial-gradient(ellipse at top, rgba(251, 146, 60, 0.45) 0%, transparent 70%)'
            : 'radial-gradient(ellipse at top, rgba(249, 115, 22, 0.15) 0%, transparent 70%)',
        }}
      />
    </div>
  );
};
