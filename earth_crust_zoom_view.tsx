/**
 * @file earth_crust_zoom_view.tsx
 * @description Multi-Layer Planetary Strata Navigator for Cypher Everywhere:
 * - STAGE 1: CRUST (Surface Lithosphere) -> Tactical Radar with sweeping beam & threat pins
 * - STAGE 2: MANTLE (Asthenosphere & Mesosphere) -> Working functional usable Google Earth 3D
 * - STAGE 3: OUTER CORE (Geodynamo) -> Surveillance Cam System (Crowd simulation, BMTC buses, PTZ)
 * - STAGE 4: INNER CORE (Crystalline Singularity) -> Side-by-Side God's Eye & Recon intelligence matrix
 * 
 * Every transition features the authentic macOS tab change animation (slide, scale, and spring physics).
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Globe,
  Radio,
  Crosshair,
  Camera,
  RotateCcw,
  Sparkles,
  Layers,
  Activity,
  ArrowUp,
  ArrowDown,
  Shield,
  Eye,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  MapPin,
  Compass,
} from 'lucide-react';
import { TacticalSurfaceRadar } from './tactical_surface_radar';
import { OrbitalOsintPins } from './orbital_osint_pins';
import { GoogleEarth3DView } from './google_earth_3d_view';
import { EarthGlobe3DSphere } from './earth_globe_3d_sphere';
import { OuterCoreCamsView } from './outer_core_cams_view';
import { InnerCoreReconPanel } from './inner_core_recon_panel';
import { GodsEyeView } from './gods_eye_view';
import { WORLD_HUBS, WorldCityHub } from '../services/globe_geo_data';
import { audioSynth } from '../utils/audioSynth';

export type EarthStratum = 'gods_eye' | 'inner_core' | 'crust' | 'mantle' | 'outer_core';

export interface EarthCrustZoomViewProps {
  isVisible: boolean;
  activeStratum: EarthStratum;
  onStratumChange: (stratum: EarthStratum) => void;
  onReturnToOrb: () => void;
  onOpenCamModal?: (cityName: string, camId?: string) => void;
}

const STRATA_ORDER: EarthStratum[] = ['gods_eye', 'inner_core'];

interface StratumMeta {
  id: EarthStratum;
  step: number;
  name: string;
  shortName: string;
  tag: string;
  depth: string;
  role: string;
  accentColor: string;
  nextLabel?: string;
  prevLabel?: string;
}

const STRATA_CONFIG: Record<string, StratumMeta> = {
  gods_eye: {
    id: 'gods_eye',
    step: 1,
    name: "GOD'S EYE",
    shortName: "GOD'S EYE VIEW",
    tag: 'SPY SATELLITE SIMULATOR · LIVE SPATIAL INTELLIGENCE',
    depth: 'ORBITAL NADIR',
    role: 'REAL-TIME SATELLITES, FLIGHTS, SHIPS, USGS EARTHQUAKES & GLSL SHADERS',
    accentColor: '#00ff41', // Phosphor Green (Bilawal Sidhu GEV)
    nextLabel: 'ENTER RECON OPERATIONS MATRIX (INNER CORE)',
    prevLabel: 'ASCEND TO ULTRON ORB',
  },
  inner_core: {
    id: 'inner_core',
    step: 2,
    name: 'RECON MATRIX',
    shortName: 'RECON MATRIX',
    tag: 'CYBER INTELLIGENCE ENCLAVE',
    depth: '5,150 - 6,371 KM',
    role: "GOD'S EYE CYBER & OSINT OPERATIONS MATRIX",
    accentColor: '#ec4899', // Pink
    prevLabel: "ASCEND TO GOD'S EYE VIEW",
  },
  // Fallbacks for legacy references
  crust: {
    id: 'gods_eye',
    step: 1,
    name: "GOD'S EYE",
    shortName: "GOD'S EYE VIEW",
    tag: 'SPY SATELLITE SIMULATOR · LIVE SPATIAL INTELLIGENCE',
    depth: 'ORBITAL NADIR',
    role: 'REAL-TIME SATELLITES, FLIGHTS, SHIPS, USGS EARTHQUAKES & GLSL SHADERS',
    accentColor: '#00ff41',
    prevLabel: 'ASCEND TO ULTRON ORB',
  },
  mantle: {
    id: 'gods_eye',
    step: 1,
    name: "GOD'S EYE",
    shortName: "GOD'S EYE VIEW",
    tag: 'SPY SATELLITE SIMULATOR · LIVE SPATIAL INTELLIGENCE',
    depth: 'ORBITAL NADIR',
    role: 'REAL-TIME SATELLITES, FLIGHTS, SHIPS, USGS EARTHQUAKES & GLSL SHADERS',
    accentColor: '#00ff41',
  },
  outer_core: {
    id: 'gods_eye',
    step: 1,
    name: "GOD'S EYE",
    shortName: "GOD'S EYE VIEW",
    tag: 'SPY SATELLITE SIMULATOR · LIVE SPATIAL INTELLIGENCE',
    depth: 'ORBITAL NADIR',
    role: 'REAL-TIME SATELLITES, FLIGHTS, SHIPS, USGS EARTHQUAKES & GLSL SHADERS',
    accentColor: '#00ff41',
  },
};

// Authentic macOS Tab / Space Change Animation Variants
const macOsTabVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 80 : -80,
    opacity: 0,
    scale: 0.96,
    filter: 'blur(3px)',
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    filter: 'blur(0px)',
    transition: {
      x: { type: 'spring', stiffness: 320, damping: 30 },
      opacity: { duration: 0.28 },
      scale: { duration: 0.35, ease: [0.16, 1, 0.3, 1] },
      filter: { duration: 0.22 },
    },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -80 : 80,
    opacity: 0,
    scale: 1.04,
    filter: 'blur(3px)',
    transition: {
      x: { type: 'spring', stiffness: 320, damping: 30 },
      opacity: { duration: 0.2 },
      scale: { duration: 0.25, ease: [0.16, 1, 0.3, 1] },
      filter: { duration: 0.2 },
    },
  }),
};

export const EarthCrustZoomView: React.FC<EarthCrustZoomViewProps> = ({
  isVisible,
  activeStratum,
  onStratumChange,
  onReturnToOrb,
  onOpenCamModal,
}) => {
  // Navigation direction for directional macOS tab slide animation: +1 for descent/forward, -1 for ascent/backward
  const [transitionDirection, setTransitionDirection] = useState<number>(1);
  const prevStratumRef = useRef<EarthStratum>(activeStratum);

  // Sub-view toggles
  // In Crust: 'radar' (Tactical Surface Radar with pins) vs 'orbital_pins' (Orbital OSINT pins)
  const [crustViewMode, setCrustViewMode] = useState<'radar' | 'orbital_pins'>('radar');

  // In Mantle: 'google_earth' (Live interactive Google Earth 3D map) vs 'globe_sphere' (3D Rotating Spherical Globe)
  const [mantleViewMode, setMantleViewMode] = useState<'google_earth' | 'globe_sphere'>('google_earth');

  const [selectedTargetCity, setSelectedTargetCity] = useState<WorldCityHub>(WORLD_HUBS[0]);

  // Track previous stratum to compute direction
  useEffect(() => {
    const prevIdx = STRATA_ORDER.indexOf(prevStratumRef.current);
    const currIdx = STRATA_ORDER.indexOf(activeStratum);
    if (currIdx !== prevIdx) {
      setTransitionDirection(currIdx >= prevIdx ? 1 : -1);
      prevStratumRef.current = activeStratum;
    }
  }, [activeStratum]);

  const currentMeta = STRATA_CONFIG[activeStratum] || STRATA_CONFIG.crust;
  const currentIdx = STRATA_ORDER.indexOf(activeStratum);

  const handleSwitchStratum = (target: EarthStratum) => {
    if (target === activeStratum) return;
    audioSynth.playClick();
    const targetIdx = STRATA_ORDER.indexOf(target);
    setTransitionDirection(targetIdx >= currentIdx ? 1 : -1);
    onStratumChange(target);
  };

  const handleDescend = () => {
    if (currentIdx < STRATA_ORDER.length - 1) {
      audioSynth.playSuccess();
      setTransitionDirection(1);
      onStratumChange(STRATA_ORDER[currentIdx + 1]);
    }
  };

  const handleAscend = () => {
    if (currentIdx > 0) {
      audioSynth.playClick();
      setTransitionDirection(-1);
      onStratumChange(STRATA_ORDER[currentIdx - 1]);
    } else {
      audioSynth.playClick();
      onReturnToOrb();
    }
  };

  const wheelAccumulatorRef = useRef<number>(0);
  const lastWheelTimeRef = useRef<number>(0);

  const handleWheel = (e: React.WheelEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('input') || target.closest('textarea')) {
      return;
    }

    const now = Date.now();
    if (now - lastWheelTimeRef.current < 350) {
      return;
    }

    wheelAccumulatorRef.current += e.deltaY;

    if (wheelAccumulatorRef.current < -35) {
      // Zoom in deeper: Crust -> Mantle (Google Earth) -> Outer Core -> Inner Core
      wheelAccumulatorRef.current = 0;
      lastWheelTimeRef.current = now;
      handleDescend();
    } else if (wheelAccumulatorRef.current > 35) {
      // Zoom out: Inner Core -> Outer Core -> Mantle -> Crust -> Orb
      wheelAccumulatorRef.current = 0;
      lastWheelTimeRef.current = now;
      handleAscend();
    }
  };

  if (!isVisible) return null;

  return (
    <div
      id="cypher-strata-viewport"
      onWheel={handleWheel}
      className="absolute inset-0 w-full h-full select-none overflow-hidden z-12 font-sans bg-black"
    >
      {/* ========================================================================= */}
      {/* TOP: MACOS FROSTED-GLASS STRATA TAB DOCK (Clean, minimalist tab bar)     */}
      {/* ========================================================================= */}
      <header className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center gap-1 pointer-events-auto max-w-[96vw]">
        <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#070b14]/85 border border-white/20 backdrop-blur-2xl shadow-[0_10px_35px_rgba(0,0,0,0.85)]">
          {/* ORB TAB (Home/Escape) */}
          <button
            type="button"
            id="strata-tab-orb"
            onClick={() => {
              audioSynth.playClick();
              onReturnToOrb();
            }}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold tracking-wider transition-all flex items-center gap-1.5 text-stone-300 hover:text-white hover:bg-white/10 cursor-pointer"
            title="Ascend fully back to 3D Ultron Orb"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#f97316]" />
            <span className="font-orbitron">ULTRON ORB</span>
          </button>

          <div className="w-[1px] h-4 bg-white/20 mx-0.5" />

          {/* DYNAMIC STRATA TABS (MacOS Tab Selector with animated sliding pill) */}
          <nav aria-label="Planetary Strata Navigation" className="flex items-center gap-1 relative">
            {STRATA_ORDER.map((stratumKey) => {
              const meta = STRATA_CONFIG[stratumKey];
              const isActive = activeStratum === stratumKey;

              return (
                <button
                  key={stratumKey}
                  type="button"
                  id={`strata-tab-${stratumKey}`}
                  onClick={() => handleSwitchStratum(stratumKey)}
                  className={`relative px-3 py-1.5 rounded-xl text-[11px] font-bold tracking-wide transition-colors cursor-pointer flex items-center gap-1.5 z-10 ${
                    isActive ? 'text-black' : 'text-stone-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {/* Sliding MacOS Active Tab Pill */}
                  {isActive && (
                    <motion.div
                      layoutId="macos-strata-pill"
                      className="absolute inset-0 rounded-xl shadow-lg z-[-1]"
                      style={{
                        backgroundColor: meta.accentColor,
                        boxShadow: `0 0 18px ${meta.accentColor}80`,
                      }}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}

                  <span className="font-orbitron">{meta.name}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* MAIN VIEWPORT: MACOS TAB TRANSITION WITH ANIMATEPRESENCE                   */}
      {/* ========================================================================= */}
      <div className="relative w-full h-full overflow-hidden">
        <AnimatePresence mode="wait" custom={transitionDirection}>
          {/* ===================================================================== */}
          {/* 1. BILAWAL SIDHU GOD'S EYE VIEW (Replaces Crust, Mantle & Outer Core)   */}
          {/* ===================================================================== */}
          {(activeStratum === 'gods_eye' ||
            activeStratum === 'crust' ||
            activeStratum === 'mantle' ||
            activeStratum === 'outer_core') && (
            <motion.div
              key="stratum-gods-eye"
              custom={transitionDirection}
              variants={macOsTabVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="absolute inset-0 w-full h-full overflow-hidden"
            >
              <GodsEyeView
                onReturnToOrb={onReturnToOrb}
                onOpenCamModal={onOpenCamModal}
                initialLat={selectedTargetCity.lat}
                initialLng={selectedTargetCity.lng}
                initialCity={selectedTargetCity.name}
              />
            </motion.div>
          )}

          {/* ===================================================================== */}
          {/* 2. INNER CORE STRATUM: Side-by-Side God's Eye & Recon Intelligence   */}
          {/* ===================================================================== */}
          {activeStratum === 'inner_core' && (
            <motion.div
              key="stratum-inner-core"
              custom={transitionDirection}
              variants={macOsTabVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="absolute inset-0 w-full h-full overflow-hidden"
            >
              <div className="relative w-full h-full">
                <InnerCoreReconPanel
                  onAscendToOuterCore={handleAscend}
                  onAscendToCrust={() => handleSwitchStratum('gods_eye')}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
