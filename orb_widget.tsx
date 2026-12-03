/**
 * @file orb_widget.tsx
 * @description Central Animated Atomic Kinetic Reactor Widget for CYPHER.
 * 
 * Features:
 * - Iconic 3D-tilt elliptical atomic orbital rings with kinetic energy nodes.
 * - Central glowing fusion singularity with dynamic audio-reactive pulse.
 * - Concentric radar dials, precision degree notches, and orbital nodes.
 * - Pure Orange & Black Apple-style refined aesthetic (no clutter, no text overlay).
 * - Smooth 60fps rotational loop with reduced-motion accessibility support.
 */

import React, { useEffect, useState } from 'react';
import { AssistantState } from '../types';

interface OrbWidgetProps {
  state: AssistantState;
  audioVolume?: number; // 0.0 to 1.0
  isSpeaking?: boolean;
  reducedMotion?: boolean;
  highContrast?: boolean;
  size?: number; // default 380 or responsive
  onClick?: () => void;
}

export const OrbWidget: React.FC<OrbWidgetProps> = ({
  state,
  audioVolume = 0,
  isSpeaking = false,
  reducedMotion = false,
  highContrast = false,
  size = 380,
  onClick,
}) => {
  const [orbitAngle, setOrbitAngle] = useState(0);
  const [pulsePhase, setPulsePhase] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;

    let animId: number;
    let lastTime = performance.now();

    const animate = (time: number) => {
      const delta = (time - lastTime) / 1000;
      lastTime = time;

      let speed = 25; // degrees/sec
      if (state === 'thinking') speed = 80;
      else if (state === 'speaking') speed = 50;
      else if (state === 'listening') speed = 40;
      else if (state === 'camera_active') speed = 35;
      else if (state === 'stopped') speed = 4;

      setOrbitAngle((prev) => (prev + speed * delta) % 360);
      setPulsePhase((prev) => (prev + delta * 3) % (Math.PI * 2));

      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, [state, reducedMotion]);

  // Volume-reactive scaling
  const dynamicExpansion = isSpeaking
    ? 1 + audioVolume * 0.25
    : state === 'listening'
    ? 1 + audioVolume * 0.35
    : 1;

  const pulseScale = reducedMotion ? 1 : dynamicExpansion + Math.sin(pulsePhase) * 0.03;

  // Pure Orange & Black Palette
  const theme = {
    primary: '#FF6321',
    glow: 'rgba(255, 99, 33, 0.45)',
    deepGlow: 'rgba(255, 99, 33, 0.15)',
    core: '#FFF4E5',
    amber: '#FF8833',
    darkOrange: '#9E3203',
  };

  return (
    <div
      id="cypher-atomic-reactor"
      className="relative flex items-center justify-center cursor-pointer select-none transition-transform duration-300 group"
      style={{ width: size, height: size }}
      onClick={onClick}
      title="CYPHER Kinetic Atomic Reactor (Click to toggle voice listening)"
    >
      {/* Background Soft Core Radial Aura */}
      <div
        className="absolute rounded-full blur-3xl pointer-events-none transition-all duration-700"
        style={{
          width: size * 0.75,
          height: size * 0.75,
          backgroundColor: theme.glow,
          transform: `scale(${pulseScale * 1.1})`,
          opacity: state === 'stopped' ? 0.1 : 0.65,
        }}
      />

      {/* SVG Canvas for Atomic Orbits, Concentric Dials & Singularity */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 400 400"
        className="relative z-10 select-none pointer-events-none"
      >
        <defs>
          {/* Reactor Singularity Gradient */}
          <radialGradient id="reactorSingularity" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="25%" stopColor={theme.core} stopOpacity="0.95" />
            <stop offset="55%" stopColor={theme.primary} stopOpacity="0.8" />
            <stop offset="85%" stopColor={theme.darkOrange} stopOpacity="0.3" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>

          {/* Glow Filters */}
          <filter id="reactorGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>

          <filter id="intenseGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* 1. Outer Radar Dial with Precision Tick Marks */}
        <circle
          cx="200"
          cy="200"
          r="185"
          fill="none"
          stroke={theme.primary}
          strokeWidth="0.75"
          strokeOpacity="0.25"
        />
        <circle
          cx="200"
          cy="200"
          r="175"
          fill="none"
          stroke={theme.primary}
          strokeWidth="1.2"
          strokeDasharray="3 7"
          strokeOpacity="0.4"
        />

        {/* 2. Degree Calibrations & Degree Notches */}
        <g opacity="0.4">
          {Array.from({ length: 48 }).map((_, i) => {
            const angle = (i * 360) / 48;
            const rad = (angle * Math.PI) / 180;
            const isMajor = i % 4 === 0;
            const r1 = isMajor ? 168 : 172;
            const r2 = 175;
            const x1 = 200 + Math.cos(rad) * r1;
            const y1 = 200 + Math.sin(rad) * r1;
            const x2 = 200 + Math.cos(rad) * r2;
            const y2 = 200 + Math.sin(rad) * r2;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={theme.primary}
                strokeWidth={isMajor ? 1.5 : 0.75}
              />
            );
          })}
        </g>

        {/* 3. Orbiting Satellite Energy Spheres (at 3 compass positions) */}
        {[
          { angle: -90, r: 185, size: 14 },
          { angle: 30, r: 185, size: 12 },
          { angle: 150, r: 185, size: 12 },
        ].map((node, idx) => {
          const rad = (node.angle * Math.PI) / 180;
          const cx = 200 + Math.cos(rad) * node.r;
          const cy = 200 + Math.sin(rad) * node.r;
          return (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy}
                r={node.size + 4}
                fill="none"
                stroke={theme.primary}
                strokeWidth="1"
                strokeOpacity="0.4"
              />
              <circle
                cx={cx}
                cy={cy}
                r={node.size}
                fill="#000000"
                stroke={theme.primary}
                strokeWidth="1.5"
                filter="url(#reactorGlow)"
              />
              <circle
                cx={cx}
                cy={cy}
                r={node.size * 0.5}
                fill={theme.primary}
                opacity="0.85"
                filter="url(#reactorGlow)"
              />
              <circle cx={cx} cy={cy} r={node.size * 0.25} fill="#ffffff" />
            </g>
          );
        })}

        {/* 4. Three Elliptical Atomic Orbits (Angled 3D Kinetic Paths) */}
        {/* Orbit 1: Tilted -35 degrees */}
        <g transform={`rotate(-35, 200, 200)`}>
          <ellipse
            cx="200"
            cy="200"
            rx="160"
            ry="68"
            fill="none"
            stroke={theme.primary}
            strokeWidth="2.5"
            strokeOpacity="0.85"
            filter="url(#reactorGlow)"
          />
          <ellipse
            cx="200"
            cy="200"
            rx="160"
            ry="68"
            fill="none"
            stroke="#ffffff"
            strokeWidth="0.8"
            strokeOpacity="0.5"
          />
          {/* Orbiting Particle 1 */}
          <circle
            cx={200 + Math.cos(((orbitAngle * 1.2) * Math.PI) / 180) * 160}
            cy={200 + Math.sin(((orbitAngle * 1.2) * Math.PI) / 180) * 68}
            r="4.5"
            fill="#FFFFFF"
            filter="url(#intenseGlow)"
          />
        </g>

        {/* Orbit 2: Tilted +35 degrees */}
        <g transform={`rotate(35, 200, 200)`}>
          <ellipse
            cx="200"
            cy="200"
            rx="160"
            ry="68"
            fill="none"
            stroke={theme.primary}
            strokeWidth="2.5"
            strokeOpacity="0.85"
            filter="url(#reactorGlow)"
          />
          <ellipse
            cx="200"
            cy="200"
            rx="160"
            ry="68"
            fill="none"
            stroke="#ffffff"
            strokeWidth="0.8"
            strokeOpacity="0.5"
          />
          {/* Orbiting Particle 2 */}
          <circle
            cx={200 + Math.cos(((-orbitAngle * 1.5 + 90) * Math.PI) / 180) * 160}
            cy={200 + Math.sin(((-orbitAngle * 1.5 + 90) * Math.PI) / 180) * 68}
            r="4.5"
            fill="#FFFFFF"
            filter="url(#intenseGlow)"
          />
        </g>

        {/* Orbit 3: Tilted 90 degrees (vertical/steep tilt) */}
        <g transform={`rotate(95, 200, 200)`}>
          <ellipse
            cx="200"
            cy="200"
            rx="155"
            ry="64"
            fill="none"
            stroke={theme.primary}
            strokeWidth="2"
            strokeOpacity="0.75"
            filter="url(#reactorGlow)"
          />
          {/* Orbiting Particle 3 */}
          <circle
            cx={200 + Math.cos(((orbitAngle * 0.9 + 180) * Math.PI) / 180) * 155}
            cy={200 + Math.sin(((orbitAngle * 0.9 + 180) * Math.PI) / 180) * 64}
            r="4"
            fill="#FFFFFF"
            filter="url(#intenseGlow)"
          />
        </g>

        {/* 5. Central Concentric Kinetic Energy Rings */}
        <g transform={`rotate(${orbitAngle * 0.6}, 200, 200)`}>
          <circle
            cx="200"
            cy="200"
            r="105"
            fill="none"
            stroke={theme.primary}
            strokeWidth="1.5"
            strokeDasharray="12 12"
            strokeOpacity="0.5"
          />
          <circle
            cx="200"
            cy="200"
            r="82"
            fill="none"
            stroke={theme.primary}
            strokeWidth="1.5"
            strokeDasharray="4 8"
            strokeOpacity="0.6"
          />
        </g>

        {/* 6. Central Kinetic Singularity & Reactor Core */}
        <g transform={`scale(${pulseScale})`} transform-origin="200 200">
          {/* Outer Flare Core */}
          <circle
            cx="200"
            cy="200"
            r="60"
            fill="url(#reactorSingularity)"
            filter="url(#intenseGlow)"
          />

          {/* Precision Core Rim */}
          <circle
            cx="200"
            cy="200"
            r="38"
            fill="none"
            stroke={theme.primary}
            strokeWidth="2"
            filter="url(#reactorGlow)"
          />

          {/* Glowing Fusion Core */}
          <circle
            cx="200"
            cy="200"
            r="26"
            fill={theme.primary}
            filter="url(#intenseGlow)"
            opacity="0.95"
          />

          {/* White-Hot Center Spark */}
          <circle
            cx="200"
            cy="200"
            r="12"
            fill="#FFFFFF"
            filter="url(#reactorGlow)"
          />
        </g>
      </svg>
    </div>
  );
};
