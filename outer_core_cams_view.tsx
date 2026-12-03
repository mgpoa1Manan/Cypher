/**
 * @file outer_core_cams_view.tsx
 * @description Layer 3 (Outer Core): Tactical Surveillance & Optical Matrix.
 * 
 * Features:
 * - Believable mock surveillance system with Bangalore traffic and global CCTV feeds
 * - Crowd simulation: dynamic crowd density counter, flow rate, pedestrian tracking bounding boxes
 * - Realistic vehicle registration shuffling with live speed readings and vehicle classification
 * - BMTC Bus tracking with authentic routes (500D, 335E, 365, G-2, V-500D, KIA-8, etc.)
 * - Optical HUD controls: PTZ Pan/Tilt, Zoom slider (1x, 2x, 4x, 8x), FLIR Thermal, Night Vision, ANPR toggle, Shutter Snapshot
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Camera,
  Eye,
  ZoomIn,
  ZoomOut,
  Crosshair,
  Shield,
  Activity,
  Users,
  Car,
  Bus,
  Maximize2,
  RefreshCw,
  Sliders,
  Radio,
  Volume2,
  VolumeX,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Disc,
} from 'lucide-react';
import {
  osintMovementService,
  PublicCameraFeed,
  BmtcBusFeed,
  REALISTIC_VEHICLE_NUMBERS,
} from '../services/osint_movement_service';
import { audioSynth } from '../utils/audioSynth';
import { audioEarcons } from '../services/audio_earcons';

export interface OuterCoreCamsViewProps {
  onAscendToMantle?: () => void;
  onDescendToInnerCore?: () => void;
  onOpenCamModal?: (cityName: string, camId?: string) => void;
}

export const OuterCoreCamsView: React.FC<OuterCoreCamsViewProps> = ({
  onAscendToMantle,
  onDescendToInnerCore,
  onOpenCamModal,
}) => {
  const cameras = osintMovementService.getBangaloreCameras();
  const [selectedCam, setSelectedCam] = useState<PublicCameraFeed>(cameras[0]);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [visionMode, setVisionMode] = useState<'normal' | 'thermal' | 'night_vision' | 'anpr'>('normal');
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Believable Crowd Simulation Metrics
  const [crowdCount, setCrowdCount] = useState<number>(342);
  const [crowdFlowRate, setCrowdFlowRate] = useState<number>(3.4);

  // Shuffling Realistic Vehicles
  const [observedVehicles, setObservedVehicles] = useState(REALISTIC_VEHICLE_NUMBERS.slice(0, 5));
  const [activeVehicleIndex, setActiveVehicleIndex] = useState<number>(0);

  // BMTC Bus Tracking
  const [bmtcBuses, setBmtcBuses] = useState<BmtcBusFeed[]>(osintMovementService.getBmtcBuses());
  const [activeBusIndex, setActiveBusIndex] = useState<number>(0);

  // Optical Feed Live Telemetry Clock
  const [feedTimestamp, setFeedTimestamp] = useState<string>('');
  const [isRecording, setIsRecording] = useState<boolean>(true);
  const [snapshotAlert, setSnapshotAlert] = useState<string | null>(null);

  // Dynamic Telemetry Clock & Shuffling
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setFeedTimestamp(now.toISOString().replace('T', ' ').substring(0, 19) + ' IST');

      // Modulate crowd density realistically
      setCrowdCount((prev) => {
        const delta = Math.floor(Math.random() * 7) - 3;
        return Math.max(120, Math.min(650, prev + delta));
      });
      setCrowdFlowRate((prev) => {
        const flow = 2.5 + Math.random() * 2.2;
        return parseFloat(flow.toFixed(1));
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Shuffle Observed Vehicles every 3.5 seconds
  useEffect(() => {
    const vehicleTimer = setInterval(() => {
      setActiveVehicleIndex((prev) => (prev + 1) % REALISTIC_VEHICLE_NUMBERS.length);
      // Shuffle observed list
      const shuffled = [...REALISTIC_VEHICLE_NUMBERS].sort(() => Math.random() - 0.5).slice(0, 5);
      setObservedVehicles(shuffled);
    }, 3500);

    return () => clearInterval(vehicleTimer);
  }, []);

  // Rotate BMTC Bus Feed every 6 seconds
  useEffect(() => {
    const busTimer = setInterval(() => {
      setActiveBusIndex((prev) => (prev + 1) % bmtcBuses.length);
    }, 6000);

    return () => clearInterval(busTimer);
  }, [bmtcBuses.length]);

  const currentBus = bmtcBuses[activeBusIndex] || bmtcBuses[0];
  const currentVehicle = REALISTIC_VEHICLE_NUMBERS[activeVehicleIndex] || REALISTIC_VEHICLE_NUMBERS[0];

  const handlePan = (dx: number, dy: number) => {
    audioSynth.playClick();
    setPanOffset((prev) => ({
      x: Math.max(-40, Math.min(40, prev.x + dx)),
      y: Math.max(-40, Math.min(40, prev.y + dy)),
    }));
  };

  const handleSnapshot = () => {
    audioEarcons.playConfirmationChime();
    setSnapshotAlert(`SNAPSHOT ARCHIVED: ${selectedCam.id.toUpperCase()}_${Date.now()}.RAW`);
    setTimeout(() => setSnapshotAlert(null), 3000);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-[#03060a] text-white select-none overflow-hidden font-mono">
      {/* Outer Core Top Navigation & Strata Breadcrumb */}
      <div className="h-12 border-b border-[#f59e0b]/30 bg-[#070b14]/90 px-4 flex items-center justify-between z-20 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b] shadow-[0_0_10px_#f59e0b] animate-pulse" />
            <span className="text-xs font-bold text-[#f59e0b] tracking-wider">
              STRATA 03 // OUTER CORE: SURVEILLANCE OPTICAL GRID
            </span>
          </div>
          <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded bg-yellow-500/10 border border-yellow-500/30 text-yellow-300">
            {(selectedCam?.city || 'BANGALORE').toUpperCase()} SECTOR · {selectedCam?.resolution || '1080p'} · {selectedCam?.fps || 30} FPS
          </span>
        </div>

        {/* Stratum Navigation Buttons */}
        <div className="flex items-center gap-2 text-xs">
          {onAscendToMantle && (
            <button
              type="button"
              onClick={onAscendToMantle}
              className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500 hover:text-black text-amber-300 border border-amber-500/40 text-[10px] font-bold transition flex items-center gap-1"
            >
              <ArrowUp className="w-3 h-3" />
              <span>ASCEND TO MANTLE (GLOBE)</span>
            </button>
          )}
          {onDescendToInnerCore && (
            <button
              type="button"
              onClick={onDescendToInnerCore}
              className="px-2.5 py-1 rounded bg-orange-500/20 hover:bg-orange-500 hover:text-black text-orange-200 border border-orange-500/40 text-[10px] font-bold transition flex items-center gap-1"
            >
              <ArrowDown className="w-3 h-3" />
              <span>DESCEND TO INNER CORE (RECON)</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Viewport: Left Feed List + Center Screen + Right Intel Radar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Camera Channel Selector */}
        <div className="w-64 border-r border-white/10 bg-[#060a12]/95 flex flex-col z-10">
          <div className="p-2.5 border-b border-white/10 text-[11px] font-bold text-[#f59e0b] flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" />
              OPTICAL CHANNELS ({cameras.length})
            </span>
            <span className="text-[9px] text-emerald-400 font-mono">LIVE FEED</span>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {cameras.map((cam) => {
              const isSelected = selectedCam.id === cam.id;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => {
                    audioSynth.playClick();
                    setSelectedCam(cam);
                    setPanOffset({ x: 0, y: 0 });
                  }}
                  className={`w-full text-left p-2 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-[#f59e0b]/20 border-[#f59e0b] text-white shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                      : 'bg-black/40 border-white/10 hover:border-white/20 text-white/70 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="truncate">{cam.locationName}</span>
                    <span className="text-[9px] font-mono text-emerald-400">● LIVE</span>
                  </div>
                  <div className="text-[9px] text-white/50 truncate mt-0.5">{cam.area}</div>
                  <div className="flex items-center justify-between text-[8px] text-white/40 mt-1">
                    <span>{cam.source}</span>
                    <span>{cam.fps} FPS</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick External Modal Launcher */}
          {onOpenCamModal && (
            <div className="p-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => onOpenCamModal('Bangalore', selectedCam.id)}
                className="w-full py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/15 text-[10px] font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Maximize2 className="w-3 h-3 text-[#f59e0b]" />
                EXPAND DETACHED VISOR
              </button>
            </div>
          )}
        </div>

        {/* Center: Live Camera Feed with Believable Overlays */}
        <div className="flex-1 relative flex flex-col bg-black overflow-hidden">
          {/* Main Video View Container */}
          <div className="relative flex-1 w-full h-full flex items-center justify-center overflow-hidden">
            {/* The Simulated Camera Video Feed */}
            <div
              className={`relative w-full h-full transition-transform duration-300 ${
                visionMode === 'thermal'
                  ? 'filter hue-rotate-180 invert contrast-200'
                  : visionMode === 'night_vision'
                  ? 'filter sepia contrast-150 brightness-125 hue-rotate-90'
                  : ''
              }`}
              style={{
                transform: `scale(${zoomLevel}) translate(${panOffset.x}px, ${panOffset.y}px)`,
              }}
            >
              {/* Background Street Canvas Simulator */}
              <div className="absolute inset-0 bg-gradient-to-b from-[#0e1626] via-[#080d18] to-[#04060a]">
                {/* Traffic Grid Lines & Road Surface */}
                <div
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
                    backgroundSize: '32px 32px',
                  }}
                />

                {/* Horizon glow */}
                <div className="absolute top-1/4 inset-x-0 h-48 bg-gradient-to-t from-transparent via-[#f59e0b]/10 to-transparent blur-2xl" />

                {/* Dynamic Traffic Roadway Simulation */}
                <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#020305] to-transparent">
                  {/* Asphalt divider stripes */}
                  <div className="absolute inset-x-0 top-1/2 h-1 border-t-2 border-dashed border-amber-400/40" />

                  {/* Simulated Moving Traffic Vehicles */}
                  <div className="absolute inset-0 pointer-events-none">
                    {/* Vehicle 1 */}
                    <div
                      className="absolute bottom-16 left-1/4 px-2 py-1 rounded bg-black/80 border border-emerald-400 text-emerald-300 text-[10px] font-mono flex items-center gap-1.5 shadow-[0_0_10px_rgba(52,211,153,0.3)] animate-pulse"
                      style={{ transform: 'translateX(20px)' }}
                    >
                      <Car className="w-3 h-3 text-emerald-400" />
                      <span>{currentVehicle.plate}</span>
                      <span className="text-[9px] text-white/60">· {currentVehicle.speed} KM/H</span>
                    </div>

                    {/* Vehicle 2 (Second lane) */}
                    <div className="absolute bottom-28 right-1/3 px-2 py-1 rounded bg-black/80 border border-[#00f0ff] text-[#00f0ff] text-[10px] font-mono flex items-center gap-1.5 shadow-[0_0_10px_rgba(0,240,255,0.3)]">
                      <Car className="w-3 h-3 text-[#00f0ff]" />
                      <span>KA-04-EX-3019</span>
                      <span className="text-[9px] text-white/60">· 48 KM/H</span>
                    </div>

                    {/* BMTC Bus On Camera Overlay */}
                    <div className="absolute bottom-40 left-1/3 p-2 rounded-xl bg-black/90 border border-amber-400 text-amber-300 text-[10px] font-mono shadow-[0_0_20px_rgba(251,191,36,0.4)] flex items-center gap-2 max-w-sm">
                      <div className="p-1 rounded bg-amber-500/20 text-amber-400">
                        <Bus className="w-4 h-4 animate-bounce" />
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white tracking-wider">
                            BMTC ROUTE {currentBus.routeNo}
                          </span>
                          <span className="text-[8.5px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                            {currentBus.vehicleNo}
                          </span>
                        </div>
                        <span className="text-[9px] text-white/70 truncate">
                          {currentBus.routeName}
                        </span>
                        <div className="flex items-center gap-2 text-[8px] text-white/50 mt-0.5">
                          <span>NEXT: {currentBus.nextStop}</span>
                          <span>· LOAD: {currentBus.occupancyPercent}%</span>
                          <span>· {currentBus.speedKmH} KM/H</span>
                        </div>
                      </div>
                    </div>

                    {/* Pedestrian Group 1 (Crowd Simulation) */}
                    <div className="absolute top-1/2 left-16 p-1.5 rounded bg-black/80 border border-purple-400/80 text-purple-300 text-[9px] font-mono flex items-center gap-1">
                      <Users className="w-3 h-3 text-purple-400" />
                      <span>PEDESTRIAN CLUSTER · 8 COMMUTERS</span>
                    </div>

                    {/* Pedestrian Crossing 2 */}
                    <div className="absolute top-2/3 right-20 p-1.5 rounded bg-black/80 border border-blue-400/80 text-blue-300 text-[9px] font-mono flex items-center gap-1">
                      <Users className="w-3 h-3 text-blue-400" />
                      <span>CROSSWALK FLOW · 14 PAX</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Scanline CRT overlay */}
              <div
                className="absolute inset-0 pointer-events-none opacity-20"
                style={{
                  backgroundImage: 'repeating-linear-gradient(0deg, #000, #000 1px, transparent 1px, transparent 2px)',
                  backgroundSize: '100% 2px',
                }}
              />
            </div>

            {/* Tactical Camera HUD Overlay (Crosshairs, Telemetry, ANPR) */}
            <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between z-10">
              {/* Top HUD bar */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 bg-black/70 px-3 py-1.5 rounded-lg border border-white/10 backdrop-blur-md">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                  <span className="text-[11px] font-bold text-rose-400">REC</span>
                  <span className="text-[10px] text-white/80">{feedTimestamp}</span>
                  <span className="text-[10px] text-[#f59e0b]">• CAM ID: {selectedCam.id}</span>
                </div>

                {/* Crowd Density HUD */}
                <div className="flex items-center gap-3 bg-black/70 px-3 py-1.5 rounded-lg border border-white/10 backdrop-blur-md">
                  <div className="flex items-center gap-1.5 text-xs text-purple-300">
                    <Users className="w-3.5 h-3.5 text-purple-400" />
                    <span>CROWD DENSITY: <span className="font-bold text-white">{crowdCount} PAX</span></span>
                  </div>
                  <span className="text-[10px] text-emerald-400 font-bold">
                    FLOW: {crowdFlowRate} / SEC
                  </span>
                </div>
              </div>

              {/* Center Crosshair Marker */}
              <div className="self-center flex flex-col items-center justify-center opacity-40">
                <Crosshair className="w-12 h-12 text-[#f59e0b] animate-spin" style={{ animationDuration: '24s' }} />
                <span className="text-[8px] text-[#f59e0b] mt-1 font-mono tracking-widest">
                  PTZ TARGET LOCK [ {panOffset.x}° , {panOffset.y}° ]
                </span>
              </div>

              {/* Bottom HUD: Active BMTC and Vehicle Stream */}
              <div className="flex items-end justify-between">
                {/* Active BMTC Transit Route Banner */}
                <div className="bg-black/85 p-2.5 rounded-xl border border-amber-500/40 backdrop-blur-md max-w-md pointer-events-auto">
                  <div className="flex items-center justify-between text-[10px] border-b border-white/10 pb-1 mb-1.5">
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <Bus className="w-3.5 h-3.5" />
                      BMTC PUBLIC TRANSIT DETECTED
                    </span>
                    <span className="text-[9px] text-white/50">{currentBus.depot}</span>
                  </div>
                  <div className="text-xs font-bold text-white">{currentBus.routeName}</div>
                  <div className="flex items-center gap-3 text-[9px] text-white/60 mt-1 font-mono">
                    <span>BUS: <span className="text-amber-300 font-bold">{currentBus.vehicleNo}</span></span>
                    <span>ROUTE: <span className="text-amber-300 font-bold">{currentBus.routeNo}</span></span>
                    <span>OCCUPANCY: <span className="text-emerald-400">{currentBus.occupancyPercent}%</span></span>
                    <span>DRIVER: {currentBus.driverBadge}</span>
                  </div>
                </div>

                {/* Shuffled ANPR Vehicle Observation Readout */}
                <div className="bg-black/85 p-2.5 rounded-xl border border-white/10 backdrop-blur-md min-w-[240px] pointer-events-auto">
                  <div className="flex items-center justify-between text-[10px] border-b border-white/10 pb-1 mb-1">
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <Car className="w-3 h-3" />
                      ANPR OCR RECOGNITION
                    </span>
                    <span className="text-[9px] text-white/40">SHUFFLING</span>
                  </div>
                  <div className="text-sm font-bold text-white tracking-wider flex items-center justify-between">
                    <span>{currentVehicle.plate}</span>
                    <span className="text-[10px] font-normal text-emerald-300">{currentVehicle.confidence}% CONF</span>
                  </div>
                  <div className="text-[9px] text-white/60 truncate mt-0.5">{currentVehicle.type}</div>
                  <div className="text-[9px] text-white/40 mt-0.5">VELOCITY: {currentVehicle.speed} KM/H</div>
                </div>
              </div>
            </div>

            {/* Snapshot Captured Banner */}
            {snapshotAlert && (
              <div className="absolute top-16 inset-x-0 mx-auto max-w-sm p-2 rounded-xl bg-emerald-500/90 text-black font-bold text-xs text-center shadow-2xl animate-bounce z-30">
                {snapshotAlert}
              </div>
            )}
          </div>

          {/* Bottom Optical Control Bar (Zoom, PTZ, Vision Modes, Snapshot) */}
          <div className="h-14 border-t border-white/10 bg-[#070b14]/95 px-4 flex items-center justify-between z-20">
            {/* Vision Mode Buttons */}
            <div className="flex items-center gap-1 text-xs">
              {(['normal', 'thermal', 'night_vision', 'anpr'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    audioSynth.playClick();
                    setVisionMode(mode);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition ${
                    visionMode === mode
                      ? 'bg-[#f59e0b] text-black shadow-[0_0_8px_#f59e0b]'
                      : 'bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10'
                  }`}
                >
                  {mode.replace('_', ' ')}
                </button>
              ))}
            </div>

            {/* PTZ Pan & Tilt Controls */}
            <div className="flex items-center gap-1">
              <span className="text-[9px] text-white/40 mr-1">PTZ:</span>
              <button
                type="button"
                onClick={() => handlePan(-10, 0)}
                className="p-1 rounded bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10"
                title="Pan Left"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePan(0, -10)}
                className="p-1 rounded bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10"
                title="Tilt Up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePan(0, 10)}
                className="p-1 rounded bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10"
                title="Tilt Down"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePan(10, 0)}
                className="p-1 rounded bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10"
                title="Pan Right"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPanOffset({ x: 0, y: 0 })}
                className="px-1.5 py-1 rounded bg-white/5 hover:bg-white/10 text-white/50 text-[9px] border border-white/10 ml-1"
                title="Center PTZ"
              >
                CENTER
              </button>
            </div>

            {/* Zoom Slider & Snapshot */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <ZoomOut className="w-3.5 h-3.5 text-white/40" />
                {[1, 2, 4, 8].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => {
                      audioSynth.playClick();
                      setZoomLevel(z);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      zoomLevel === z
                        ? 'bg-yellow-400 text-black shadow-[0_0_8px_#facc15]'
                        : 'bg-white/5 text-white/60 hover:text-white border border-white/10'
                    }`}
                  >
                    {z}X
                  </button>
                ))}
                <ZoomIn className="w-3.5 h-3.5 text-white/40" />
              </div>

              <button
                type="button"
                onClick={handleSnapshot}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_0_12px_rgba(225,29,72,0.4)] transition"
              >
                <Disc className="w-3.5 h-3.5 animate-spin" />
                <span>SNAPSHOT</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Observed Vehicle Pool & Live BMTC Schedule */}
        <div className="w-72 border-l border-white/10 bg-[#060a12]/95 flex flex-col z-10 text-xs">
          {/* Header */}
          <div className="p-2.5 border-b border-white/10 font-bold text-[#f59e0b] flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" />
              BMTC BUS SCHEDULE ({bmtcBuses.length})
            </span>
            <span className="text-[9px] text-amber-300">REAL-TIME</span>
          </div>

          {/* BMTC Bus Fleet List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {bmtcBuses.map((bus, idx) => {
              const isActive = idx === activeBusIndex;
              return (
                <div
                  key={bus.id}
                  className={`p-2 rounded-xl border transition-all ${
                    isActive
                      ? 'bg-amber-500/20 border-amber-400 text-white shadow-[0_0_10px_rgba(251,191,36,0.2)]'
                      : 'bg-black/40 border-white/10 text-white/70'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-amber-400">ROUTE {bus.routeNo}</span>
                    <span className="text-[9px] text-emerald-400 font-mono">{bus.speedKmH} KM/H</span>
                  </div>
                  <div className="text-[9px] text-white/80 font-medium truncate mt-0.5">{bus.routeName}</div>
                  <div className="flex items-center justify-between text-[8px] text-white/50 mt-1">
                    <span>{bus.vehicleNo}</span>
                    <span>OCCUPANCY: {bus.occupancyPercent}%</span>
                  </div>
                </div>
              );
            })}

            {/* Shuffling Vehicle Observation Registry */}
            <div className="pt-2 border-t border-white/10">
              <div className="text-[10px] font-bold text-white/50 mb-1 flex items-center justify-between">
                <span>RECENT TRAFFIC DETECTIONS</span>
                <span className="text-emerald-400">ACTIVE SHUFFLE</span>
              </div>
              <div className="space-y-1">
                {observedVehicles.map((v, i) => (
                  <div key={i} className="p-1.5 rounded bg-black/50 border border-white/10 flex items-center justify-between text-[9px]">
                    <div>
                      <div className="font-bold text-emerald-300">{v.plate}</div>
                      <div className="text-[8px] text-white/40 truncate w-36">{v.type}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-white font-mono">{v.speed} KM/H</div>
                      <div className="text-[8px] text-white/40">{v.confidence}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
