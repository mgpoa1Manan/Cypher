/**
 * @file tactical_surface_radar.tsx
 * @description Layer 3: Crust / Ground-Level Tactical Radar, Live CCTV Cameras,
 * ADS-B Flight Radar, and AIS Maritime Vessel Radar.
 * Displays a 360° sweeping phosphor radar scope with live aircraft, ships, and CCTV cameras.
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Camera,
  Plane,
  Anchor,
  Radio,
  Crosshair,
  Eye,
  Shield,
  Zap,
  Maximize2,
  Minimize2,
  ExternalLink,
  ChevronRight,
  Layers,
  MapPin,
  Compass,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  BANGALORE_CAMERAS,
  GLOBAL_CAMERAS,
  PublicCameraFeed,
  OsintFlight,
  OsintShip,
  osintMovementService,
} from '../services/osint_movement_service';
import { BangaloreCamModal } from './bangalore_cam_modal';

export interface TacticalSurfaceRadarProps {
  isVisible: boolean;
  opacity: number; // 0 to 1
  onOpenCamModal?: (cityName: string, camId?: string) => void;
  initialCity?: string;
  onAscendToGlobe?: () => void;
  onAscendToOrb?: () => void;
}

type RadarFilter = 'all' | 'cams' | 'flights' | 'ships';

export const TacticalSurfaceRadar: React.FC<TacticalSurfaceRadarProps> = ({
  isVisible,
  opacity,
  onOpenCamModal,
  initialCity = 'Bangalore',
  onAscendToGlobe,
  onAscendToOrb,
}) => {
  const [selectedCity, setSelectedCity] = useState<string>(initialCity);
  const [activeFilter, setActiveFilter] = useState<RadarFilter>('all');
  const [selectedCam, setSelectedCam] = useState<PublicCameraFeed | null>(null);
  const [selectedFlight, setSelectedFlight] = useState<OsintFlight | null>(null);
  const [selectedShip, setSelectedShip] = useState<OsintShip | null>(null);
  const [isCamModalOpen, setIsCamModalOpen] = useState<boolean>(false);
  const [activeCamId, setActiveCamId] = useState<string | undefined>(undefined);
  const [showEarth3DUnderlay, setShowEarth3DUnderlay] = useState<boolean>(false);

  // Dynamic flights & ships subscription
  const [flights, setFlights] = useState<OsintFlight[]>([]);
  const [ships, setShips] = useState<OsintShip[]>([]);
  const [radarSweepAngle, setRadarSweepAngle] = useState<number>(0);

  useEffect(() => {
    setFlights(osintMovementService.getFlights().slice(0, 8));
    setShips(osintMovementService.getShips().slice(0, 6));

    const unsubFlights = osintMovementService.subscribeFlights((f) => {
      setFlights(f.slice(0, 8));
    });
    const unsubShips = osintMovementService.subscribeShips((s) => {
      setShips(s.slice(0, 6));
    });

    return () => {
      unsubFlights();
      unsubShips();
    };
  }, []);

  // Radar beam animation
  useEffect(() => {
    if (!isVisible) return;
    const interval = setInterval(() => {
      setRadarSweepAngle((prev) => (prev + 3) % 360);
    }, 40);
    return () => clearInterval(interval);
  }, [isVisible]);

  // City preset configurations
  const SECTORS = [
    { name: 'Bangalore', lat: 12.9716, lng: 77.5946, cams: BANGALORE_CAMERAS, desc: 'BTP Traffic Grid & Tech Corridor' },
    { name: 'Tokyo', lat: 35.6762, lng: 139.6503, cams: GLOBAL_CAMERAS.filter((c) => c?.city?.includes('Tokyo')), desc: 'Shibuya & Metropolitan Cams' },
    { name: 'New York', lat: 40.7128, lng: -74.0060, cams: GLOBAL_CAMERAS.filter((c) => c?.city?.includes('New York')), desc: 'Manhattan & JFK Air Corridor' },
    { name: 'London', lat: 51.5074, lng: -0.1278, cams: GLOBAL_CAMERAS.filter((c) => c?.city?.includes('London')), desc: 'Heathrow & Thames Maritime' },
    { name: 'Dubai', lat: 25.2048, lng: 55.2708, cams: GLOBAL_CAMERAS.filter((c) => c?.city?.includes('Dubai')), desc: 'Burj Khalifa & Persian Gulf' },
  ];

  const currentSector = SECTORS.find((s) => s.name.toLowerCase() === selectedCity.toLowerCase()) || SECTORS[0];

  const handleLaunchCam = (cam: PublicCameraFeed) => {
    setSelectedCam(cam);
    setActiveCamId(cam.id);
    if (onOpenCamModal) {
      onOpenCamModal(currentSector.name, cam.id);
    } else {
      setIsCamModalOpen(true);
    }
  };

  if (!isVisible || opacity <= 0.02) return null;

  // Google Maps Hybrid Embed URL for optional underlay
  const embedMapUrl = `https://maps.google.com/maps?q=${currentSector.lat},${currentSector.lng}&t=h&z=15&ie=UTF8&iwloc=&output=embed`;

  return (
    <div
      className="absolute inset-0 w-full h-full font-mono select-none overflow-hidden transition-opacity duration-300 bg-[#02050b]"
      style={{
        opacity,
        pointerEvents: opacity > 0.3 ? 'auto' : 'none',
      }}
    >
      {/* 1. Optional Real Google Maps/Earth 3D Hybrid Satellite Underlay */}
      {showEarth3DUnderlay && (
        <div className="absolute inset-0 w-full h-full z-0 pointer-events-auto filter saturate-[1.2] brightness-[0.85]">
          <iframe
            src={embedMapUrl}
            title="Google Earth Surface Roads & Buildings"
            className="w-full h-full border-0"
            loading="eager"
          />
        </div>
      )}

      {/* 2. 360° Tactical Radar Screen & Phosphor Sweep Scope */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
        {/* Radar Range Rings */}
        <div className="relative flex items-center justify-center w-[85vmin] h-[85vmin]">
          {/* Outer Ring 50 NM */}
          <div className="absolute inset-0 rounded-full border border-emerald-500/30 border-dashed animate-[spin_180s_linear_infinite]" />
          {/* 35 NM */}
          <div className="absolute w-[70%] h-[70%] rounded-full border border-[#00f0ff]/25" />
          {/* 20 NM */}
          <div className="absolute w-[46%] h-[46%] rounded-full border border-emerald-500/35" />
          {/* 10 NM */}
          <div className="absolute w-[24%] h-[24%] rounded-full border border-[#00f0ff]/40" />
          {/* Bullseye Core */}
          <div className="absolute w-3 h-3 rounded-full bg-[#00f0ff] shadow-[0_0_15px_#00f0ff]" />

          {/* Crosshair Cardinal Lines */}
          <div className="absolute w-full h-[1px] bg-gradient-to-r from-transparent via-[#00f0ff]/40 to-transparent" />
          <div className="absolute h-full w-[1px] bg-gradient-to-b from-transparent via-[#00f0ff]/40 to-transparent" />

          {/* Continuous Sweeping Radar Beam (Conic Gradient) */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              transform: `rotate(${radarSweepAngle}deg)`,
              background: `conic-gradient(from 0deg, rgba(0, 240, 255, 0.28) 0deg, rgba(16, 185, 129, 0.12) 30deg, transparent 65deg)`,
            }}
          />

          {/* Sweeping Line Leading Edge */}
          <div
            className="absolute top-1/2 left-1/2 w-1/2 h-[2px] bg-gradient-to-r from-[#00f0ff] to-transparent origin-left pointer-events-none shadow-[0_0_10px_#00f0ff]"
            style={{
              transform: `rotate(${radarSweepAngle - 90}deg)`,
            }}
          />
        </div>
      </div>

      {/* 3. TOP STRATUM & SECTOR STATUS BAR */}
      <div className="absolute top-4 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Left: Layer 3 Status Badge */}
        <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[#060b14]/90 border border-emerald-500/40 backdrop-blur-xl shadow-2xl pointer-events-auto">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shadow-[0_0_10px_#10b981]" />
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white tracking-wider">
              <Crosshair className="w-3.5 h-3.5 text-emerald-400" />
              <span>LAYER 3: CRUST // SURFACE RADAR & LIVE CAMS</span>
            </div>
            <span className="text-[10px] text-white/60">
              SECTOR: <span className="text-[#00f0ff] font-bold">{currentSector.name.toUpperCase()}</span> · ALT: 150 M · RANGE: 50 NM
            </span>
          </div>
        </div>

        {/* Center: Tactical Filter Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#060b14]/90 border border-white/15 backdrop-blur-xl shadow-xl pointer-events-auto text-xs">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
              activeFilter === 'all'
                ? 'bg-emerald-500 text-black shadow-[0_0_10px_#10b981]'
                : 'text-white/70 hover:text-white'
            }`}
          >
            ALL MATRIX
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('cams')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              activeFilter === 'cams'
                ? 'bg-emerald-500 text-black shadow-[0_0_10px_#10b981]'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Camera className="w-3 h-3" />
            <span>CAMS ({currentSector.cams.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('flights')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              activeFilter === 'flights'
                ? 'bg-[#00f0ff] text-black shadow-[0_0_10px_#00f0ff]'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Plane className="w-3 h-3" />
            <span>FLIGHTS ({flights.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('ships')}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              activeFilter === 'ships'
                ? 'bg-purple-500 text-black shadow-[0_0_10px_#a855f7]'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Anchor className="w-3 h-3" />
            <span>SHIPS ({ships.length})</span>
          </button>
        </div>

        {/* Right: Sector Selector & 3D Underlay Toggle */}
        <div className="flex items-center gap-1.5 pointer-events-auto bg-[#060b14]/90 border border-white/15 p-1 rounded-2xl backdrop-blur-xl shadow-xl text-xs">
          {SECTORS.map((s) => (
            <button
              key={s.name}
              type="button"
              onClick={() => setSelectedCity(s.name)}
              className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
                selectedCity === s.name
                  ? 'bg-[#00f0ff] text-black shadow-[0_0_10px_#00f0ff]'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              {s.name}
            </button>
          ))}

          <div className="w-[1px] h-4 bg-white/20 mx-0.5" />

          <button
            type="button"
            onClick={() => setShowEarth3DUnderlay(!showEarth3DUnderlay)}
            className={`px-2 py-1 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
              showEarth3DUnderlay
                ? 'bg-orange-500 text-black shadow-[0_0_10px_#f97316]'
                : 'text-white/60 hover:text-white bg-white/5'
            }`}
            title="Toggle Google Earth 3D road and satellite layer underlay"
          >
            <span>{showEarth3DUnderlay ? 'MAP ON' : 'MAP OFF'}</span>
          </button>
        </div>
      </div>

      {/* 4. RADAR PLOTTED ITEMS (CAMS, FLIGHTS, SHIPS) */}
      <div className="absolute inset-0 z-20 pointer-events-none">
        {/* A. LIVE CCTV SURVEILLANCE & TRAFFIC CAMERAS */}
        {(activeFilter === 'all' || activeFilter === 'cams') &&
          currentSector.cams.map((cam, idx) => {
            // Distribute on radar scope
            const angle = (idx * (360 / Math.max(1, currentSector.cams.length)) * Math.PI) / 180;
            const dist = 18 + (idx % 3) * 12; // percentage from center
            const x = 50 + dist * Math.cos(angle);
            const y = 50 + dist * Math.sin(angle);

            return (
              <div
                key={cam.id}
                onClick={() => handleLaunchCam(cam)}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 pointer-events-auto cursor-pointer group z-25"
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                {/* Cam Pin */}
                <div className="relative flex items-center justify-center">
                  <span className="absolute w-7 h-7 rounded-full bg-emerald-400/30 animate-ping" />
                  <div className="w-6 h-6 rounded-lg bg-black border border-emerald-400 text-emerald-400 flex items-center justify-center shadow-[0_0_12px_#10b981] group-hover:scale-130 transition-transform">
                    <Camera className="w-3.5 h-3.5" />
                  </div>
                </div>

                {/* Cam Label Pill */}
                <div className="mt-1 bg-black/90 border border-emerald-500/50 px-2 py-0.5 rounded text-[9px] text-emerald-300 shadow-xl whitespace-nowrap group-hover:border-emerald-300 group-hover:bg-emerald-950 transition-colors flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  <span className="font-bold">{cam.locationName.split('/')[0]}</span>
                </div>
              </div>
            );
          })}

        {/* B. REAL-TIME ADS-B FLIGHT RADAR TARGETS */}
        {(activeFilter === 'all' || activeFilter === 'flights') &&
          flights.map((flight, idx) => {
            const angle = ((flight.headingDeg - 90) * Math.PI) / 180;
            const dist = 22 + (idx % 4) * 9;
            const x = 50 + dist * Math.cos(angle);
            const y = 50 + dist * Math.sin(angle);

            return (
              <div
                key={flight.id}
                onClick={() => {
                  setSelectedFlight(flight);
                  setSelectedCam(null);
                  setSelectedShip(null);
                }}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 pointer-events-auto cursor-pointer group z-25"
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                <div className="relative flex items-center justify-center">
                  <div
                    className="w-5 h-5 rounded-full bg-black/80 border border-[#00f0ff] text-[#00f0ff] flex items-center justify-center shadow-[0_0_12px_#00f0ff] group-hover:scale-130 transition-transform"
                    style={{ transform: `rotate(${flight.headingDeg}deg)` }}
                  >
                    <Plane className="w-3 h-3" />
                  </div>
                </div>

                <div className="mt-1 bg-black/90 border border-[#00f0ff]/50 px-1.5 py-0.5 rounded text-[8px] text-[#00f0ff] shadow-xl whitespace-nowrap group-hover:border-[#00f0ff] transition-colors">
                  <span className="font-bold">{flight.callsign}</span>
                  <span className="text-white/60 ml-1">FL{Math.round(flight.altitudeFt / 100)}</span>
                </div>
              </div>
            );
          })}

        {/* C. REAL-TIME AIS MARITIME VESSEL TARGETS */}
        {(activeFilter === 'all' || activeFilter === 'ships') &&
          ships.map((ship, idx) => {
            const angle = ((ship.headingDeg + 45) * Math.PI) / 180;
            const dist = 32 + (idx % 3) * 8;
            const x = 50 + dist * Math.cos(angle);
            const y = 50 + dist * Math.sin(angle);

            return (
              <div
                key={ship.id}
                onClick={() => {
                  setSelectedShip(ship);
                  setSelectedCam(null);
                  setSelectedFlight(null);
                }}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 pointer-events-auto cursor-pointer group z-25"
                style={{ left: `${x}%`, top: `${y}%` }}
              >
                <div className="relative flex items-center justify-center">
                  <div className="w-5 h-5 rounded-full bg-black/80 border border-purple-400 text-purple-300 flex items-center justify-center shadow-[0_0_12px_#a855f7] group-hover:scale-130 transition-transform">
                    <Anchor className="w-3 h-3" />
                  </div>
                </div>

                <div className="mt-1 bg-black/90 border border-purple-400/50 px-1.5 py-0.5 rounded text-[8px] text-purple-200 shadow-xl whitespace-nowrap group-hover:border-purple-300 transition-colors">
                  <span className="font-bold">{ship.name.split(' ')[0]}</span>
                  <span className="text-white/60 ml-1">{ship.speedKnots}kts</span>
                </div>
              </div>
            );
          })}
      </div>

      {/* 5. LIVE CAM MULTI-FEED PREVIEW STRIP (Bottom Center) */}
      <div className="absolute bottom-20 left-4 right-4 z-30 flex items-center justify-between gap-3 pointer-events-none">
        {/* Cam Quick Monitor Thumbnails */}
        <div className="flex items-center gap-2 overflow-x-auto p-2 bg-[#060b14]/95 border border-emerald-500/40 rounded-2xl backdrop-blur-xl shadow-2xl pointer-events-auto max-w-2xl">
          <div className="flex items-center gap-1.5 px-2 text-[10px] text-emerald-400 font-bold shrink-0">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span>LIVE CAMS:</span>
          </div>

          {currentSector.cams.slice(0, 4).map((cam) => (
            <div
              key={cam.id}
              onClick={() => handleLaunchCam(cam)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-black/70 hover:bg-emerald-950/80 border border-white/10 hover:border-emerald-400 transition-all cursor-pointer shrink-0 group"
            >
              <Camera className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition-transform" />
              <div className="flex flex-col text-[9px]">
                <span className="text-white font-bold max-w-[130px] truncate">{cam.locationName.split('/')[0]}</span>
                <span className="text-emerald-400/80">{cam.fps} FPS · {cam.resolution}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Telemetry Detail Dossier for Selected Flight or Ship */}
        {selectedFlight && (
          <div className="bg-[#060b14]/95 border border-[#00f0ff]/50 rounded-2xl p-3 backdrop-blur-2xl shadow-2xl pointer-events-auto max-w-xs text-xs">
            <div className="flex items-center justify-between pb-1 mb-1 border-b border-white/10">
              <div className="flex items-center gap-1.5 text-[#00f0ff] font-bold">
                <Plane className="w-3.5 h-3.5" />
                <span>ADS-B FLIGHT RADAR</span>
              </div>
              <button type="button" onClick={() => setSelectedFlight(null)} className="text-white/40 hover:text-white">✕</button>
            </div>
            <div className="text-white font-bold">{selectedFlight.callsign} ({selectedFlight.aircraftType})</div>
            <div className="text-[10px] text-white/60">{selectedFlight.originIata} → {selectedFlight.destIata} · {selectedFlight.airline}</div>
            <div className="grid grid-cols-2 gap-1 pt-1 text-[10px] text-white/70">
              <div>ALT: <span className="text-white font-bold">{selectedFlight.altitudeFt} FT</span></div>
              <div>SPEED: <span className="text-white font-bold">{selectedFlight.speedKts} KTS</span></div>
              <div>HEADING: <span className="text-white font-bold">{selectedFlight.headingDeg}°</span></div>
              <div>SQUAWK: <span className="text-emerald-400 font-bold">{selectedFlight.squawk}</span></div>
            </div>
          </div>
        )}

        {selectedShip && (
          <div className="bg-[#060b14]/95 border border-purple-400/50 rounded-2xl p-3 backdrop-blur-2xl shadow-2xl pointer-events-auto max-w-xs text-xs">
            <div className="flex items-center justify-between pb-1 mb-1 border-b border-white/10">
              <div className="flex items-center gap-1.5 text-purple-300 font-bold">
                <Anchor className="w-3.5 h-3.5" />
                <span>AIS MARITIME RADAR</span>
              </div>
              <button type="button" onClick={() => setSelectedShip(null)} className="text-white/40 hover:text-white">✕</button>
            </div>
            <div className="text-white font-bold">{selectedShip.name} [{selectedShip.flag}]</div>
            <div className="text-[10px] text-white/60">{selectedShip.originPort} → {selectedShip.destPort} · {selectedShip.type}</div>
            <div className="grid grid-cols-2 gap-1 pt-1 text-[10px] text-white/70">
              <div>SPEED: <span className="text-white font-bold">{selectedShip.speedKnots} KTS</span></div>
              <div>DRAUGHT: <span className="text-white font-bold">{selectedShip.draughtM} M</span></div>
              <div>STATUS: <span className="text-emerald-400 font-bold">{selectedShip.status}</span></div>
              <div>MMSI: <span className="text-white font-bold">{selectedShip.mmsi}</span></div>
            </div>
          </div>
        )}
      </div>

      {/* 6. REAL LIVE CAMERA VIDEO MODAL */}
      <BangaloreCamModal
        isOpen={isCamModalOpen}
        onClose={() => setIsCamModalOpen(false)}
        initialCamId={activeCamId}
        initialCity={currentSector.name}
      />
    </div>
  );
};
