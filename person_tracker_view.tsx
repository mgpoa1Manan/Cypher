/**
 * @file person_tracker_view.tsx
 * @description Master Tactical "Find My" & Internet ID Persona Tracking Console.
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Crosshair,
  Search,
  MapPin,
  Compass,
  Radio,
  Shield,
  AlertTriangle,
  ExternalLink,
  Volume2,
  RefreshCw,
  Globe,
  Wifi,
  Smartphone,
  CheckCircle2,
  Lock,
  Battery,
  UserCheck,
  Send,
  Zap,
  X,
} from 'lucide-react';
import {
  personTrackerService,
  PersonTargetInfo,
} from '../services/person_tracker_service';
import { appLauncherService } from '../services/app_launcher_service';
import { audioSynth } from '../utils/audioSynth';

interface PersonTrackerViewProps {
  onNavigateTab?: (tab: any) => void;
  onTrackOnGlobe?: (lat: number, lng: number) => void;
  initialQuery?: string;
}

export const PersonTrackerView: React.FC<PersonTrackerViewProps> = ({
  onNavigateTab,
  onTrackOnGlobe,
  initialQuery = '@alex_dev',
}) => {
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [isLoading, setIsLoading] = useState(false);
  const [targetInfo, setTargetInfo] = useState<PersonTargetInfo | null>(null);
  const [radarPingActive, setRadarPingActive] = useState(false);
  const [beaconPlaying, setBeaconPlaying] = useState(false);
  const [copiedLink, setCopiedLink] = useState<string | null>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number | null>(null);

  // Perform tracking
  const handleSearch = async (targetQuery: string) => {
    if (!targetQuery.trim()) return;
    setIsLoading(true);
    audioSynth.playRadarPing();

    try {
      const result = await personTrackerService.trackPerson(targetQuery);
      setTargetInfo(result);
      audioSynth.playSuccess();
    } catch {
      // Catch errors gracefully
    } finally {
      setIsLoading(false);
    }
  };

  // Find My Device
  const handleFindMyDevice = async () => {
    setIsLoading(true);
    audioSynth.playFindMyBeacon();
    try {
      const dev = await personTrackerService.locateLocalDevice();
      setTargetInfo(dev);
      setQueryInput('Find My Device');
      audioSynth.playSuccess();
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger sound beacon
  const handlePlayBeacon = () => {
    setBeaconPlaying(true);
    audioSynth.playFindMyBeacon();
    setTimeout(() => {
      audioSynth.playFindMyBeacon();
      setBeaconPlaying(false);
    }, 900);
  };

  // Ping target
  const handlePingTarget = () => {
    setRadarPingActive(true);
    audioSynth.playRadarPing();
    setTimeout(() => setRadarPingActive(false), 800);
  };

  // Initial load
  useEffect(() => {
    handleSearch(initialQuery);
  }, []);

  // Tactical Radar Canvas Sweep Animation
  useEffect(() => {
    const canvas = radarCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let angle = 0;
    const renderRadar = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(cx, cy) - 8;

      ctx.clearRect(0, 0, w, h);

      // Radar background circles
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.2)';
      ctx.lineWidth = 1.2;
      [0.25, 0.5, 0.75, 1.0].forEach((ratio) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r * ratio, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Crosshairs
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx, cy + r);
      ctx.stroke();

      // Sweeping beam
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const gradient = ctx.createLinearGradient(0, 0, r, 0);
      gradient.addColorStop(0, 'rgba(249, 115, 22, 0)');
      gradient.addColorStop(1, 'rgba(249, 115, 22, 0.55)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, -0.3, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Target blip
      if (targetInfo) {
        const bearingRad = (targetInfo.bearingDeg - 90) * (Math.PI / 180);
        const distRatio = Math.min(0.9, Math.max(0.18, targetInfo.distanceKm / 10000));
        const bx = cx + Math.cos(bearingRad) * (r * distRatio);
        const by = cy + Math.sin(bearingRad) * (r * distRatio);

        // Blip glow
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(bx, by, radarPingActive ? 7 : 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Pulsing radar ring
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, 10 + (Math.sin(Date.now() * 0.008) + 1) * 3, 0, Math.PI * 2);
        ctx.stroke();

        // Blip label
        ctx.fillStyle = '#ffedd5';
        ctx.font = '10px monospace';
        ctx.fillText(targetInfo.handle, bx + 12, by + 3);
      }

      angle += 0.035;
      animRef.current = requestAnimationFrame(renderRadar);
    };

    renderRadar();
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [targetInfo, radarPingActive]);

  const PRESETS = [
    { label: '@elonmusk', q: '@elonmusk' },
    { label: '@alex_dev', q: '@alex_dev' },
    { label: 'satoshin@gmx.com', q: 'satoshin@gmx.com' },
    { label: '1.1.1.1 (DNS)', q: '1.1.1.1' },
    { label: '📍 Find My Device', q: 'find_my_device' },
  ];

  return (
    <div className="h-full min-h-0 flex-1 flex flex-col bg-[#050302]/95 text-stone-200 overflow-y-auto font-sans p-4 space-y-4">
      {/* Header & Quick Presets */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-orange-500/20 pb-3">
        <div className="flex items-center justify-between w-full md:w-auto">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-orange-500/10 border border-orange-500/40 text-orange-400 shadow-[0_0_15px_rgba(249,115,22,0.2)]">
              <Crosshair className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <h2 className="text-base font-bold font-mono tracking-wider text-orange-300 flex items-center gap-2">
                TACTICAL "FIND MY" & INTERNET ID TRACKER
              </h2>
              <p className="text-xs text-stone-400 font-mono">
                Triangulate digital personas, social footprints, autonomous systems & hardware telemetry
              </p>
            </div>
          </div>
          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('home')}
              className="md:hidden px-3 py-1.5 rounded-xl bg-red-950/80 hover:bg-orange-500 text-red-200 hover:text-black border border-red-500/40 text-xs font-mono font-bold transition flex items-center gap-1 cursor-pointer"
              title="Close Tracker"
            >
              <X className="w-3.5 h-3.5" />
              <span>CLOSE</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Quick presets pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <span className="text-[10px] font-mono text-stone-500 uppercase">Presets:</span>
            {PRESETS.map((p) => (
              <button
                key={p.q}
                onClick={() => {
                  setQueryInput(p.q);
                  handleSearch(p.q);
                }}
                className="px-2 py-1 rounded-lg text-[11px] font-mono bg-black/60 hover:bg-orange-500/20 border border-orange-500/20 hover:border-orange-500/50 text-orange-200 transition active:scale-95 whitespace-nowrap cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          {onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('home')}
              className="hidden md:flex px-3 py-1.5 rounded-xl bg-red-950/80 hover:bg-orange-500 text-red-200 hover:text-black border border-red-500/40 text-xs font-mono font-bold transition items-center gap-1 cursor-pointer shrink-0"
              title="Close Tracker & return to Orb"
            >
              <X className="w-3.5 h-3.5" />
              <span>CLOSE</span>
            </button>
          )}
        </div>
      </div>

      {/* Target Search Command Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSearch(queryInput);
        }}
        className="flex items-center gap-2"
      >
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-orange-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Enter Internet Handle (@user), Email, IP, Phone, or 'Find My Device'..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-black/70 border border-orange-500/30 focus:border-orange-400 focus:outline-none focus:ring-1 focus:ring-orange-400/40 text-sm font-mono text-white placeholder-stone-500 shadow-inner"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-black font-mono font-bold text-xs flex items-center gap-1.5 transition-all shadow-[0_0_15px_rgba(249,115,22,0.3)] active:scale-95 cursor-pointer"
        >
          {isLoading ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span>TRACK</span>
        </button>

        <button
          type="button"
          onClick={handleFindMyDevice}
          disabled={isLoading}
          className="px-3.5 py-2.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-600 text-emerald-200 hover:text-black border border-emerald-500/40 font-mono font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer whitespace-nowrap"
          title="Locate this active terminal hardware using GNSS & Web Geolocation"
        >
          <MapPin className="w-4 h-4 text-emerald-400" />
          <span className="hidden sm:inline">FIND MY DEVICE</span>
        </button>
      </form>

      {/* Main Tactical Grid */}
      {targetInfo && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Column: Tactical Radar Scope & Signal HUD (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col space-y-4">
            {/* 1. Radar Scope Card */}
            <div className="p-4 rounded-2xl bg-black/80 border border-orange-500/30 flex flex-col items-center justify-center relative overflow-hidden shadow-2xl">
              <div className="w-full flex items-center justify-between text-xs font-mono text-orange-400/80 mb-2">
                <span className="flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 animate-pulse text-orange-400" />
                  RADAR SWEEP ACTIVE
                </span>
                <span className="text-[10px] text-stone-400">RANGE: 10,000 KM</span>
              </div>

              {/* Canvas Radar */}
              <div className="relative">
                <canvas
                  ref={radarCanvasRef}
                  width={250}
                  height={250}
                  className="rounded-full bg-[#080402] border border-orange-500/30 shadow-[0_0_30px_rgba(249,115,22,0.15)]"
                />
                <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-mono text-orange-400/60 font-bold">N</div>
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[9px] font-mono text-orange-400/60 font-bold">S</div>
                <div className="absolute left-1 top-1/2 -translate-y-1/2 text-[9px] font-mono text-orange-400/60 font-bold">W</div>
                <div className="absolute right-1 top-1/2 -translate-y-1/2 text-[9px] font-mono text-orange-400/60 font-bold">E</div>
              </div>

              {/* Radar Actions Bar */}
              <div className="w-full mt-4 flex items-center justify-center gap-2">
                <button
                  onClick={handlePingTarget}
                  className="flex-1 py-1.5 px-3 rounded-lg bg-orange-500/10 hover:bg-orange-500/30 border border-orange-500/40 text-orange-200 font-mono text-xs flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-orange-400" />
                  <span>PING TARGET</span>
                </button>

                <button
                  onClick={handlePlayBeacon}
                  className={`flex-1 py-1.5 px-3 rounded-lg border font-mono text-xs flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer ${
                    beaconPlaying
                      ? 'bg-amber-500 text-black border-amber-400 animate-pulse'
                      : 'bg-stone-900 hover:bg-stone-800 text-stone-200 border-stone-700'
                  }`}
                  title="Emits loud Apple Find My locator sonar alert beacon"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{beaconPlaying ? 'SOUNDING...' : 'PLAY SOUND'}</span>
                </button>
              </div>
            </div>

            {/* 2. Geographic & Signal Metrics Card */}
            <div className="p-4 rounded-2xl bg-black/80 border border-orange-500/25 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between border-b border-orange-500/20 pb-2">
                <span className="text-stone-400 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-orange-400" />
                  COORDINATES
                </span>
                <span className="text-orange-300 font-bold">
                  {targetInfo.coordinates.lat}° N, {targetInfo.coordinates.lng}° W
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-orange-500/20 pb-2">
                <span className="text-stone-400 flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-orange-400" />
                  DISTANCE & BEARING
                </span>
                <span className="text-stone-200 font-bold">
                  {targetInfo.distanceKm.toLocaleString()} km · {targetInfo.bearingDeg}°
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-orange-500/20 pb-2">
                <span className="text-stone-400 flex items-center gap-1">
                  <Wifi className="w-3.5 h-3.5 text-orange-400" />
                  SIGNAL & LATENCY
                </span>
                <span className="text-emerald-400 font-bold">
                  {targetInfo.signalStrength}% Signal · {targetInfo.latencyMs} ms
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-stone-400 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-orange-400" />
                  CARRIER / AS
                </span>
                <span className="text-stone-300 truncate max-w-[180px]" title={targetInfo.carrierOrIsp}>
                  {targetInfo.carrierOrIsp}
                </span>
              </div>

              {/* View On Globe Button */}
              {onTrackOnGlobe && (
                <button
                  onClick={() => onTrackOnGlobe(targetInfo.coordinates.lat, targetInfo.coordinates.lng)}
                  className="w-full mt-2 py-2 rounded-xl bg-orange-950/60 hover:bg-orange-600 hover:text-black border border-orange-500/40 text-orange-300 font-mono text-xs font-bold transition flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                >
                  <Globe className="w-4 h-4" />
                  <span>ROTATE 3D EARTH TO TARGET</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Persona Profile & Digital Footprint Matrix (7 Cols) */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            {/* 1. Persona Overview Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-orange-950/40 to-black/80 border border-orange-500/30 flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/20 border border-orange-500/50 flex items-center justify-center font-mono text-xl font-bold text-orange-300 shadow-[0_0_20px_rgba(249,115,22,0.25)]">
                {targetInfo.avatarLetter}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold font-mono text-white truncate">
                    {targetInfo.displayName}
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-orange-500/15 border border-orange-500/40 text-orange-300">
                    CONFIDENCE: {targetInfo.confidence}%
                  </span>
                </div>
                <div className="text-xs font-mono text-orange-400 font-bold">
                  {targetInfo.handle}
                </div>
                <p className="text-xs text-stone-300 mt-1.5 font-sans leading-relaxed">
                  {targetInfo.probableBio}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] font-mono text-stone-400">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-orange-400" /> {targetInfo.locationName}
                  </span>
                  <span>·</span>
                  <span>TZ: {targetInfo.timezone}</span>
                  {targetInfo.deviceFingerprint.batteryLevel !== undefined && (
                    <>
                      <span>·</span>
                      <span className="flex items-center gap-1 text-emerald-400">
                        <Battery className="w-3 h-3" /> {targetInfo.deviceFingerprint.batteryLevel}% Battery
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Cross-Platform Footprint Grid */}
            <div className="p-4 rounded-2xl bg-black/80 border border-orange-500/25 space-y-3">
              <div className="flex items-center justify-between border-b border-orange-500/20 pb-2">
                <h4 className="text-xs font-mono font-bold text-orange-300 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-orange-400" />
                  CROSS-PLATFORM FOOTPRINT CORRELATION
                </h4>
                <span className="text-[10px] font-mono text-stone-500">
                  {targetInfo.footprints.filter((f) => f.status !== 'Not Found').length} MATCHES
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {targetInfo.footprints.map((item) => {
                  const isFound = item.status === 'Found' || item.status === 'Active';
                  return (
                    <button
                      key={item.platform}
                      type="button"
                      onClick={() => {
                        audioSynth.playClick();
                        appLauncherService.launchBrowser(item.url);
                      }}
                      title="Inspect in Integrated In-App Browser"
                      className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 group cursor-pointer ${
                        isFound
                          ? 'bg-orange-950/20 hover:bg-orange-500/20 border-orange-500/30 hover:border-orange-400'
                          : 'bg-black/40 border-stone-800 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-white group-hover:text-orange-300 transition">
                          {item.platform}
                        </span>
                        <ExternalLink className="w-3 h-3 text-stone-500 group-hover:text-orange-400 transition" />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span
                          className={
                            item.status === 'Active'
                              ? 'text-emerald-400'
                              : item.status === 'Found'
                              ? 'text-orange-400'
                              : item.status === 'Protected'
                              ? 'text-amber-400'
                              : 'text-stone-500'
                          }
                        >
                          {item.status}
                        </span>
                        {item.lastActive && (
                          <span className="text-stone-500 truncate max-w-[80px]">
                            {item.lastActive}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Hardware & Breach Exposure Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Device / Hardware Telemetry */}
              <div className="p-3.5 rounded-2xl bg-black/80 border border-orange-500/20 font-mono text-xs space-y-2">
                <div className="text-stone-400 font-bold border-b border-orange-500/20 pb-1.5 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-orange-400" />
                  DEVICE & CLIENT FINGERPRINT
                </div>
                <div className="space-y-1 text-stone-300">
                  <div>OS: <span className="text-white font-bold">{targetInfo.deviceFingerprint.os}</span></div>
                  <div>Engine: <span className="text-white">{targetInfo.deviceFingerprint.browser}</span></div>
                  <div>Class: <span className="text-orange-300">{targetInfo.deviceFingerprint.deviceType}</span></div>
                  <div>Last Seen: <span className="text-emerald-400">{targetInfo.deviceFingerprint.lastSeen}</span></div>
                </div>
              </div>

              {/* Breach Leak Analysis */}
              <div className="p-3.5 rounded-2xl bg-black/80 border border-orange-500/20 font-mono text-xs space-y-2">
                <div className="text-stone-400 font-bold border-b border-orange-500/20 pb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-orange-400" />
                    DARK WEB LEAK AUDIT
                  </span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      targetInfo.breaches.length > 0
                        ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    RISK SCORE: {targetInfo.riskScore}/100
                  </span>
                </div>

                {targetInfo.breaches.length === 0 ? (
                  <div className="text-emerald-400 text-xs py-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> No critical credential leaks observed
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {targetInfo.breaches.map((b) => (
                      <div key={b.source} className="p-1.5 rounded bg-red-950/30 border border-red-500/30 text-[11px]">
                        <div className="text-red-300 font-bold">{b.source}</div>
                        <div className="text-stone-400 text-[10px]">Leaked: {b.leakedData.join(', ')}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 4. Live Telemetry Stream */}
            <div className="p-3 rounded-2xl bg-black/90 border border-stone-800 font-mono text-[11px] text-stone-400 space-y-1">
              <div className="text-stone-500 text-[10px] uppercase tracking-wider font-bold">
                AUDIT LOGS & TRACE BUFFER
              </div>
              {targetInfo.telemetryLogs.map((log, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-stone-600">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                  <span
                    className={
                      log.status === 'ok'
                        ? 'text-emerald-400'
                        : log.status === 'warn'
                        ? 'text-amber-400'
                        : 'text-stone-300'
                    }
                  >
                    {log.event}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
