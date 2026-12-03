/**
 * @file orbital_osint_pins.tsx
 * @description Layer 1: Orbital Exosphere Reconnaissance Layer.
 * Renders floating 3D orbital OSINT threat pins, military satellites in low Earth orbit,
 * global intelligence hubs, and radar telemetry beacons.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Satellite,
  Radio,
  Shield,
  Crosshair,
  Zap,
  Globe,
  Eye,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Layers,
  MapPin,
} from 'lucide-react';
import { WORLD_HUBS, WorldCityHub } from '../services/globe_geo_data';

export interface OrbitalOsintPinsProps {
  isVisible: boolean;
  opacity: number; // 0 to 1
  onSelectPin?: (hub: WorldCityHub) => void;
  onDescendToGlobe?: () => void;
  onDescendToRadar?: (cityName?: string) => void;
}

interface ReconSatellite {
  id: string;
  name: string;
  code: string;
  orbitAltKm: number;
  velocityKms: number;
  inclinationDeg: number;
  purpose: string;
  sensorType: string;
  country: string;
  status: 'OPTIMAL' | 'RECON_SWEEP' | 'ACTIVE_UPLINK';
  xPos: number; // percentage in view
  yPos: number;
}

const ORBITAL_SATELLITES: ReconSatellite[] = [
  {
    id: 'sat-01',
    name: 'MilSat-9 Cyber Tactical',
    code: 'DEF-SAT-992',
    orbitAltKm: 420,
    velocityKms: 7.68,
    inclinationDeg: 51.6,
    purpose: 'Military Tactical Comms & Encrypted Mesh',
    sensorType: 'K-Band Phased Array & Laser Crosslink',
    country: 'Allied Tactical Defense',
    status: 'ACTIVE_UPLINK',
    xPos: 28,
    yPos: 26,
  },
  {
    id: 'sat-02',
    name: 'Recon-Optic-4 High-Res',
    code: 'OPT-RECON-4',
    orbitAltKm: 380,
    velocityKms: 7.72,
    inclinationDeg: 97.4,
    purpose: 'Optical 0.25m Ground Sampling & Thermal IR',
    sensorType: 'Hyperspectral Imaging Camera',
    country: 'Global Earth Observation',
    status: 'RECON_SWEEP',
    xPos: 72,
    yPos: 34,
  },
  {
    id: 'sat-03',
    name: 'Starlink-Alpha Recon Relay',
    code: 'SL-RECON-81',
    orbitAltKm: 550,
    velocityKms: 7.59,
    inclinationDeg: 53.2,
    purpose: 'Low-Latency Inter-Satellite Orbital Mesh',
    sensorType: 'Direct-to-Cell Space Router',
    country: 'Commercial / Defense Hybrid',
    status: 'OPTIMAL',
    xPos: 42,
    yPos: 68,
  },
  {
    id: 'sat-04',
    name: 'Cyber-SAR Radar Satellite',
    code: 'SAR-DEF-12',
    orbitAltKm: 480,
    velocityKms: 7.64,
    inclinationDeg: 42.1,
    purpose: 'Synthetic Aperture Radar Cloud Penetration',
    sensorType: 'X-Band Radar Antenna',
    country: 'ISRO / Global SAR Space Ops',
    status: 'OPTIMAL',
    xPos: 84,
    yPos: 62,
  },
];

export const OrbitalOsintPins: React.FC<OrbitalOsintPinsProps> = ({
  isVisible,
  opacity,
  onSelectPin,
  onDescendToGlobe,
  onDescendToRadar,
}) => {
  const [selectedHub, setSelectedHub] = useState<WorldCityHub | null>(null);
  const [selectedSatellite, setSelectedSatellite] = useState<ReconSatellite | null>(null);
  const [satelliteAnimOffset, setSatelliteAnimOffset] = useState<number>(0);

  // Orbit rotation loop
  useEffect(() => {
    if (!isVisible) return;
    const interval = setInterval(() => {
      setSatelliteAnimOffset((prev) => (prev + 0.5) % 360);
    }, 50);
    return () => clearInterval(interval);
  }, [isVisible]);

  if (!isVisible || opacity <= 0.02) return null;

  return (
    <div
      className="absolute inset-0 w-full h-full pointer-events-none z-15 font-mono select-none overflow-hidden transition-opacity duration-300"
      style={{
        opacity,
        pointerEvents: opacity > 0.3 ? 'auto' : 'none',
      }}
    >
      {/* 1. Deep Space Orbital Vector Starfield & Coordinate Crosshairs */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,240,255,0.08)_0%,transparent_75%)] pointer-events-none" />

      {/* Orbit Rings Projection */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="w-[85vmin] h-[85vmin] rounded-full border border-white/15 border-dashed animate-[spin_120s_linear_infinite]" />
        <div className="absolute w-[68vmin] h-[68vmin] rounded-full border border-white/20" />
        <div className="absolute w-[52vmin] h-[52vmin] rounded-full border border-white/25 border-dotted animate-[spin_80s_linear_infinite_reverse]" />
        <div className="absolute w-[36vmin] h-[36vmin] rounded-full border border-emerald-500/20" />
      </div>

      {/* 2. TOP STRATUM STATUS BANNER */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#060b14]/90 border border-[#00f0ff]/40 backdrop-blur-xl shadow-[0_0_20px_rgba(0,240,255,0.15)] pointer-events-auto">
        <div className="w-2.5 h-2.5 rounded-full bg-[#00f0ff] animate-pulse shadow-[0_0_10px_#00f0ff]" />
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white tracking-wider">
            <Radio className="w-3.5 h-3.5 text-[#00f0ff]" />
            <span>LAYER 1: STRATOSPHERE // ORBITAL GOD'S EYE PINS</span>
          </div>
          <span className="text-[10px] text-white/50">
            ALT: 850 KM · 48 SENSORS ONLINE · RECON TELEMETRY ACTIVE
          </span>
        </div>
      </div>

      {/* 3. FLOATING ORBITAL SATELLITES */}
      {ORBITAL_SATELLITES.map((sat, idx) => {
        const rad = ((satelliteAnimOffset + idx * 90) * Math.PI) / 180;
        const currentX = 50 + 36 * Math.cos(rad);
        const currentY = 50 + 26 * Math.sin(rad);

        return (
          <div
            key={sat.id}
            onClick={() => {
              setSelectedSatellite(sat);
              setSelectedHub(null);
            }}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer pointer-events-auto group z-20"
            style={{
              left: `${currentX}%`,
              top: `${currentY}%`,
            }}
          >
            {/* Satellite Beacon */}
            <div className="relative flex items-center justify-center">
              <span className="absolute w-8 h-8 rounded-full bg-[#00f0ff]/20 animate-ping" />
              <div className="w-6 h-6 rounded-lg bg-[#071322] border border-[#00f0ff] flex items-center justify-center text-[#00f0ff] shadow-[0_0_12px_#00f0ff] group-hover:scale-125 transition-transform">
                <Satellite className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Satellite Tag */}
            <div className="mt-1 bg-black/85 border border-[#00f0ff]/40 px-2 py-0.5 rounded text-[9px] text-[#00f0ff] shadow-lg whitespace-nowrap group-hover:border-[#00f0ff] group-hover:bg-[#00f0ff]/20 transition-colors">
              <span className="font-bold">{sat.code}</span>
              <span className="text-white/60 ml-1">· {sat.orbitAltKm}km</span>
            </div>
          </div>
        );
      })}

      {/* 4. GLOBAL OSINT THREAT HUBS & GROUND TARGET PINS */}
      {WORLD_HUBS.slice(0, 10).map((hub) => {
        // Project onto 2D exosphere plane
        const xPercent = ((hub.lng + 180) / 360) * 78 + 11;
        const yPercent = ((90 - hub.lat) / 180) * 70 + 15;
        const isBangalore = hub.id === 'blr';

        return (
          <div
            key={hub.id}
            onClick={() => {
              setSelectedHub(hub);
              setSelectedSatellite(null);
              if (onSelectPin) onSelectPin(hub);
            }}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer pointer-events-auto group z-20"
            style={{
              left: `${xPercent}%`,
              top: `${yPercent}%`,
            }}
          >
            {/* Pulsing Pin Marker */}
            <div className="relative flex items-center justify-center">
              <span
                className={`absolute w-7 h-7 rounded-full animate-ping ${
                  isBangalore ? 'bg-white/30' : 'bg-emerald-500/20'
                }`}
              />
              <div
                className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                  isBangalore
                    ? 'bg-black border-white text-white shadow-[0_0_12px_rgba(255,255,255,0.6)] scale-110'
                    : 'bg-[#071322] border-emerald-400 text-emerald-300 shadow-[0_0_10px_#10b981]'
                } group-hover:scale-130`}
              >
                {isBangalore ? (
                  <Zap className="w-3 h-3 text-white animate-pulse" />
                ) : (
                  <Shield className="w-2.5 h-2.5 text-emerald-400" />
                )}
              </div>
            </div>

            {/* Hub Label Pill */}
            <div
              className={`mt-1 px-2 py-0.5 rounded text-[9px] font-mono border backdrop-blur-md shadow-lg whitespace-nowrap transition-all ${
                isBangalore
                  ? 'bg-black/90 border-white/80 text-white shadow-[0_0_15px_rgba(255,255,255,0.3)]'
                  : 'bg-black/85 border-white/20 text-white/90 group-hover:border-emerald-400 group-hover:text-emerald-300'
              }`}
            >
              <div className="flex items-center gap-1 font-bold">
                <span>{hub.name.split(' ')[0]}</span>
                <span className="text-[8px] text-white/50">{hub.typicalPingMs}ms</span>
              </div>
            </div>
          </div>
        );
      })}

      {/* 5. SELECTED PIN / SATELLITE TELEMETRY DOSSIER (Bottom-Left / Center Card) */}
      {(selectedHub || selectedSatellite) && (
        <div className="absolute bottom-20 left-4 max-w-sm w-full bg-[#060b14]/95 border border-white/40 rounded-2xl p-4 backdrop-blur-2xl shadow-[0_0_30px_rgba(255,255,255,0.15)] z-40 pointer-events-auto">
          <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              {selectedSatellite ? (
                <>
                  <Satellite className="w-4 h-4 text-[#00f0ff] animate-pulse" />
                  <span>ORBITAL RECON SATELLITE</span>
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4 text-white animate-pulse" />
                  <span>GOD'S EYE INTELLIGENCE HUB</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedHub(null);
                setSelectedSatellite(null);
              }}
              className="text-white/40 hover:text-white text-xs p-1"
            >
              ✕
            </button>
          </div>

          {selectedSatellite && (
            <div className="space-y-1.5 text-xs">
              <div className="text-white font-bold text-sm text-[#00f0ff]">{selectedSatellite.name}</div>
              <div className="text-white/70 text-[11px]">{selectedSatellite.purpose}</div>
              <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[10px] text-white/60">
                <div>ALTITUDE: <span className="text-white font-bold">{selectedSatellite.orbitAltKm} KM</span></div>
                <div>VELOCITY: <span className="text-white font-bold">{selectedSatellite.velocityKms} KM/S</span></div>
                <div>SENSOR: <span className="text-white font-bold">{selectedSatellite.sensorType}</span></div>
                <div>STATUS: <span className="text-emerald-400 font-bold">{selectedSatellite.status}</span></div>
              </div>
              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (onDescendToGlobe) onDescendToGlobe();
                  }}
                  className="flex-1 py-1.5 rounded-xl bg-[#00f0ff] hover:bg-white text-black font-bold text-[11px] flex items-center justify-center gap-1 transition-all shadow-md cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>DESCEND TO 3D GLOBE</span>
                </button>
              </div>
            </div>
          )}

          {selectedHub && (
            <div className="space-y-1.5 text-xs">
              <div className="text-white font-bold text-sm text-white">{selectedHub.name}</div>
              <div className="text-white/70 text-[11px]">{selectedHub.tier} • {selectedHub.country}</div>
              <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[10px] text-white/60">
                <div>IXP: <span className="text-white font-bold">{selectedHub.ixpName}</span></div>
                <div>LATENCY: <span className="text-emerald-400 font-bold">{selectedHub.typicalPingMs} ms</span></div>
                <div>COORDS: <span className="text-white font-bold">{selectedHub.lat.toFixed(2)}°, {selectedHub.lng.toFixed(2)}°</span></div>
                <div>STATUS: <span className="text-white font-bold">{selectedHub.status}</span></div>
              </div>
              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (onDescendToRadar) onDescendToRadar(selectedHub.name);
                  }}
                  className="flex-1 py-1.5 rounded-xl bg-emerald-500 hover:bg-white text-black font-bold text-[11px] flex items-center justify-center gap-1 transition-all shadow-md cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>SURFACE RADAR & CAMS</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onDescendToGlobe) onDescendToGlobe();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>GLOBE</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
