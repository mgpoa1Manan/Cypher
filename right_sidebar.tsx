/**
 * @file right_sidebar.tsx
 * @description Right Stark Telemetry HUD featuring Recon Control Panel and Camera Feed (Collapsible & Draggable).
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  GripHorizontal,
  Hand,
  RotateCcw,
  Shield,
  Search,
  Globe,
  Server,
  MapPin,
  Plane,
  Anchor,
  Compass,
  Zap,
  Radio,
  Sliders,
  ExternalLink,
  ChevronDown,
  Layers,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { cameraService } from '../services/camera_service';
import { gestureService } from '../services/gesture_service';
import { GestureResult } from '../types';
import { orbControlService } from '../services/orb_control_service';
import { osintService, OSINT_FRAMEWORK_TREE, OsintScanResult } from '../services/osint_service';
import { WORLD_HUBS, WorldCityHub } from '../services/globe_geo_data';
import { osintMovementService } from '../services/osint_movement_service';
import { appLauncherService } from '../services/app_launcher_service';

interface RightSidebarProps {
  isCameraActive: boolean;
  onToggleCamera: () => void;
  isOpen: boolean;
  onToggleOpen: () => void;
  onOpenCamModal?: (cityName: string, camId?: string) => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  isCameraActive,
  onToggleCamera,
  isOpen,
  onToggleOpen,
  onOpenCamModal,
}) => {
  const [timeString, setTimeString] = useState('');
  const [showReconPanel, setShowReconPanel] = useState(true);
  const [showCameraCard, setShowCameraCard] = useState(true);
  const [gestureInfo, setGestureInfo] = useState<GestureResult | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Recon Panel interactive state
  const [reconQuery, setReconQuery] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanResult, setLastScanResult] = useState<OsintScanResult | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('domain');
  const [flightCount, setFlightCount] = useState<number>(0);
  const [shipCount, setShipCount] = useState<number>(0);
  const [selectedHubName, setSelectedHubName] = useState<string>('Bangalore');

  // Live HUD clock timer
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

  // Subscribe to gesture updates
  useEffect(() => {
    const unsub = gestureService.subscribe((res) => {
      setGestureInfo(res);
    });
    return unsub;
  }, []);

  // Subscribe to OSINT flights and ships counts
  useEffect(() => {
    setFlightCount(osintMovementService.getFlights().length);
    setShipCount(osintMovementService.getShips().length);
    const unsub = osintMovementService.subscribe(() => {
      setFlightCount(osintMovementService.getFlights().length);
      setShipCount(osintMovementService.getShips().length);
    });
    return unsub;
  }, []);

  // Bind video element to cameraService stream when active
  useEffect(() => {
    if (!isCameraActive || !videoRef.current) return;
    const stream = cameraService.getStream();
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }
  }, [isCameraActive]);

  const handleExecuteQuickScan = async (target: string) => {
    const clean = (target || reconQuery).trim();
    if (!clean) return;
    setIsScanning(true);
    try {
      const result = await osintService.scanTarget(clean);
      setLastScanResult(result);
      if (result?.geoIp) {
        orbControlService.focusCoordinates(
          result.geoIp.latitude,
          result.geoIp.longitude,
          result.geoIp.city || result.query || 'Target'
        );
      }
    } catch {
      // Handled gracefully
    } finally {
      setIsScanning(false);
    }
  };

  const handleFocusCity = (hub: WorldCityHub) => {
    setSelectedHubName(hub.name);
    orbControlService.focusCoordinates(hub.lat, hub.lng, hub.name, true);
  };

  if (!isOpen) {
    return (
      <aside
        id="cypher-right-sidebar-collapsed"
        className="w-12 shrink-0 flex flex-col justify-between items-center py-3 bg-[#040404] border-l border-white/20 select-none z-30 transition-all"
      >
        <div className="flex flex-col items-center space-y-4">
          {/* Expand Toggle Button */}
          <button
            onClick={onToggleOpen}
            className="w-8 h-8 rounded-lg bg-[#0A0A0A] hover:bg-white text-white hover:text-black border border-white/20 flex items-center justify-center transition-all shadow-[0_0_10px_rgba(255,255,255,0.1)]"
            title="Open Telemetry HUD"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Quick HUD Icons */}
          <div className="flex flex-col items-center space-y-3 pt-2 text-white/40">
            <button
              onClick={() => {
                onToggleOpen();
                setShowReconPanel(true);
              }}
              className="p-1.5 rounded-lg hover:bg-white/5 hover:text-white transition-all"
              title="Recon Control Panel"
            >
              <Shield className="w-4 h-4 text-white" />
            </button>

            <button
              onClick={() => {
                onToggleOpen();
                setShowCameraCard(true);
              }}
              className="p-1.5 rounded-lg hover:bg-white/5 hover:text-white transition-all"
              title="Camera Feed"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mini Arc Status Dot */}
        <div className="flex flex-col items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] animate-pulse" />
        </div>
      </aside>
    );
  }

  const selectedCategoryData = OSINT_FRAMEWORK_TREE.find((c) => c.id === activeCategory) || OSINT_FRAMEWORK_TREE[0];

  return (
    <aside
      id="cypher-right-sidebar"
      className="w-64 lg:w-72 shrink-0 flex flex-col p-3 bg-[#040404] border-l border-white/20 select-none overflow-y-auto space-y-3 z-30 transition-all relative"
    >
      {/* Top Header with Collapse Button */}
      <div className="flex items-center justify-between p-2 rounded-xl bg-[#0A0A0A] border border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.06)]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.8)] animate-pulse" />
          <span className="font-mono font-bold text-xs tracking-wider text-white uppercase">
            TELEMETRY HUD
          </span>
        </div>

        {/* Collapse Button */}
        <button
          onClick={onToggleOpen}
          className="p-1 rounded-lg hover:bg-white/20 text-white/40 hover:text-white transition-all"
          title="Collapse Telemetry Panel"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* 1. MOVEABLE & CLOSABLE RECON CONTROL PANEL (Replacing Core Status) */}
      {showReconPanel && (
        <motion.div
          drag
          dragMomentum={false}
          className="p-3 rounded-xl bg-[#0A0A0A] border border-white/20 shadow-[0_0_20px_rgba(255,255,255,0.05)] space-y-2.5 cursor-grab active:cursor-grabbing hover:border-white/40 transition-colors"
        >
          {/* Card Title & Close Action */}
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-1.5">
              <GripHorizontal className="w-3.5 h-3.5 text-white/30" />
              <span className="text-[11px] font-mono font-bold tracking-widest text-white uppercase flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-white" />
                RECON CONTROL PANEL
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[9px] font-mono text-white tracking-wider font-semibold mr-1">
                ARMED
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowReconPanel(false);
                }}
                className="p-0.5 rounded text-white/30 hover:text-white hover:bg-white/10"
                title="Close Recon Control Panel"
              >
                <EyeOff className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Quick Target Recon Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleExecuteQuickScan(reconQuery);
            }}
            className="relative flex items-center bg-[#020202] border border-white/20 focus-within:border-white rounded-lg p-1"
          >
            <Search className="w-3.5 h-3.5 text-white/80 ml-1 shrink-0" />
            <input
              type="text"
              value={reconQuery}
              onChange={(e) => setReconQuery(e.target.value)}
              placeholder="Domain, IP, User, CVE..."
              className="w-full bg-transparent px-2 py-1 text-[11px] font-mono text-white placeholder-white/30 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isScanning || !reconQuery.trim()}
              className="px-2 py-0.5 rounded bg-white text-black font-mono font-bold text-[9px] hover:bg-white/90 disabled:opacity-40 transition-all shrink-0 cursor-pointer"
            >
              {isScanning ? 'SCAN...' : 'SCAN'}
            </button>
          </form>

          {/* Quick Vector Selectors (GOD'S EYE Framework Taxonomy) */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[9px] font-mono text-white/40">
              <span>GOD&apos;S EYE FRAMEWORK VECTORS</span>
              <button
                type="button"
                onClick={() => appLauncherService.launchBrowser('https://osintframework.com/')}
                className="text-white/80 hover:text-white hover:underline flex items-center gap-0.5 cursor-pointer"
                title="Open official OSINT Framework in Integrated In-App Browser"
              >
                <span>osintframework.com</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1">
              {[
                { id: 'domain', label: 'Domain', icon: Globe },
                { id: 'ip', label: 'IP / BGP', icon: Server },
                { id: 'username', label: 'User', icon: Search },
                { id: 'threats', label: 'Threats', icon: Zap },
                { id: 'geo_transport', label: 'Radar', icon: Plane },
                { id: 'email', label: 'Email', icon: Shield },
                { id: 'public_records', label: 'Corp', icon: Layers },
                { id: 'darkweb', label: 'Tor/Onion', icon: Radio },
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = activeCategory === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveCategory(item.id)}
                    className={`py-1 px-1 rounded flex flex-col items-center justify-center font-mono text-[8px] transition-all border ${
                      isSelected
                        ? 'bg-white text-black font-bold border-white shadow-[0_0_8px_rgba(255,255,255,0.4)]'
                        : 'bg-[#020202] text-white/60 hover:text-white border-white/10 hover:border-white/30'
                    }`}
                  >
                    <Icon className="w-3 h-3 mb-0.5" />
                    <span className="truncate w-full text-center">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Tools Preview */}
          {selectedCategoryData && (
            <div className="p-2 rounded-lg bg-[#020202] border border-white/15 font-mono text-[9px] space-y-1.5">
              <div className="flex items-center justify-between text-white font-bold">
                <span>{((selectedCategoryData.title as string) || 'GOD\'S EYE').toUpperCase()}</span>
                <span className="text-white/40">{(selectedCategoryData.subcategories || []).length} SUB-SUITES</span>
              </div>
              <p className="text-white/60 text-[8.5px] leading-tight line-clamp-2">
                {selectedCategoryData.description}
              </p>

              {/* Quick tool pills */}
              <div className="flex flex-wrap gap-1 pt-1">
                {selectedCategoryData.subcategories?.[0]?.items?.slice(0, 3).map((tool, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => appLauncherService.launchBrowser(tool.url)}
                    className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/20 text-white/80 hover:text-white border border-white/10 flex items-center gap-1 transition-all cursor-pointer"
                    title={`Open ${tool.name} in Integrated In-App Browser`}
                  >
                    <span>{tool.name}</span>
                    <ExternalLink className="w-2 h-2 text-white/40" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3D Orb Rapid Geo Target Focus */}
          <div className="space-y-1 font-mono text-[9px]">
            <div className="flex items-center justify-between text-white/40">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-white" />
                GEOTARGET ORB LOCK
              </span>
              <span className="text-white/80">{selectedHubName}</span>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {WORLD_HUBS.slice(0, 6).map((hub) => (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => handleFocusCity(hub)}
                  className={`px-1.5 py-1 rounded text-[8.5px] font-bold border transition-all truncate ${
                    selectedHubName === hub.name
                      ? 'bg-white/20 text-white border-white'
                      : 'bg-[#020202] text-white/60 hover:text-white border-white/10 hover:border-white/30'
                  }`}
                  title={`Focus 3D Earth on ${hub.name}, ${hub.country}`}
                >
                  {hub.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Live Telemetry Radar Ticker */}
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10 font-mono text-[9px]">
            <div className="p-1.5 rounded bg-[#020202] border border-white/10 flex items-center justify-between">
              <span className="text-white/50 flex items-center gap-1">
                <Plane className="w-2.5 h-2.5 text-amber-400" />
                ADS-B
              </span>
              <span className="text-amber-400 font-bold">{flightCount} LIVE</span>
            </div>
            <div className="p-1.5 rounded bg-[#020202] border border-white/10 flex items-center justify-between">
              <span className="text-white/50 flex items-center gap-1">
                <Anchor className="w-2.5 h-2.5 text-cyan-400" />
                AIS SHIPS
              </span>
              <span className="text-cyan-400 font-bold">{shipCount} LIVE</span>
            </div>
          </div>

          {/* Scan result summary if present */}
          {lastScanResult && (
            <div className="p-2 rounded bg-emerald-950/30 border border-emerald-500/30 font-mono text-[9px] text-emerald-300 flex items-center justify-between">
              <span className="truncate max-w-[140px]">🎯 {lastScanResult.query}</span>
              <span className="font-bold">Risk: {lastScanResult.riskScore}/100</span>
            </div>
          )}
        </motion.div>
      )}

      {/* 2. MOVEABLE & CLOSABLE CAMERA FEED / VISION SCANNER */}
      {showCameraCard && (
        <motion.div
          drag
          dragMomentum={false}
          className="p-3 rounded-xl bg-[#0A0A0A] border border-white/20 space-y-2 cursor-grab active:cursor-grabbing hover:border-white/40 transition-colors shadow-[0_0_15px_rgba(255,255,255,0.05)]"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-1.5">
              <GripHorizontal className="w-3.5 h-3.5 text-white/30" />
              <span className="text-[11px] font-mono font-bold tracking-widest text-white uppercase flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-white" />
                CAMERA FEED
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCamera();
                }}
                className={`px-2 py-0.5 rounded-lg text-[8px] font-mono tracking-wider transition-all font-semibold ${
                  isCameraActive
                    ? 'bg-white text-black shadow-[0_0_8px_rgba(255,255,255,0.4)]'
                    : 'bg-white/5 text-white/40 hover:text-white border border-white/10'
                }`}
              >
                {isCameraActive ? 'ACTIVE' : 'STANDBY'}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCameraCard(false);
                }}
                className="p-0.5 rounded text-white/30 hover:text-white hover:bg-white/10"
                title="Close Camera Card"
              >
                <EyeOff className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Video / Tactical Targeting Reticle Viewport */}
          <div className="relative w-full h-32 bg-[#000000] rounded-lg border border-white/20 overflow-hidden flex items-center justify-center">
            {isCameraActive ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover transform -scale-x-100"
                />
                {/* Finger tracking HUD overlay */}
                {gestureInfo && gestureInfo.gesture !== 'none' && (
                  <div className="absolute top-1.5 right-1.5 font-mono text-[8px] text-white bg-black/90 px-1.5 py-0.5 rounded border border-white/30 flex items-center gap-1 z-10">
                    <Hand className="w-2.5 h-2.5" />
                    <span>{gestureInfo.fingersExtendedCount ?? 0}F • {gestureInfo.gesture}</span>
                  </div>
                )}
              </>
            ) : (
              <div className="relative w-full h-full flex flex-col items-center justify-center p-2 bg-[#020202]">
                {/* Tactical Crosshair Grid */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-40">
                  <div className="w-20 h-20 rounded-full border border-white/30 border-dashed" />
                  <div className="absolute w-full h-[1px] bg-white/20" />
                  <div className="absolute h-full w-[1px] bg-white/20" />
                </div>
                <span className="text-[9px] font-mono text-white/40 z-10 uppercase tracking-widest text-center">
                  HUD OPTICAL SENSOR READY
                </span>
              </div>
            )}

            {/* Timestamp overlay */}
            <div className="absolute bottom-1.5 left-1.5 font-mono text-[8px] text-white bg-black/80 px-1.5 py-0.5 rounded border border-white/30 flex items-center gap-1 z-10">
              <span className="w-1 h-1 rounded-full bg-white animate-pulse" />
              <span>{timeString || '12:00:00'}</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* If cards are hidden, show quick restore bar */}
      {(!showReconPanel || !showCameraCard) && (
        <div className="p-2 rounded-xl bg-[#0A0A0A] border border-white/10 flex items-center justify-between text-[10px] font-mono">
          <span className="text-white/40">Widgets Hidden</span>
          <button
            onClick={() => {
              setShowReconPanel(true);
              setShowCameraCard(true);
            }}
            className="text-white hover:underline flex items-center gap-1 cursor-pointer font-bold"
          >
            <RotateCcw className="w-3 h-3" />
            Restore All
          </button>
        </div>
      )}
    </aside>
  );
};


