/**
 * @file google_earth_underlay.tsx
 * @description Photorealistic Google Earth & High-Resolution Satellite Underlay Layer
 * Rendered underneath the 3D Holographic OSINT Cyber Orb with smooth zoom-in blend,
 * 3D terrain elevation, street overlays, live camera hubs, and tactical coordinate HUD.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Globe,
  Layers,
  MapPin,
  Compass,
  Maximize2,
  Camera,
  ExternalLink,
  Crosshair,
  Radio,
  Eye,
  Zap,
} from 'lucide-react';
import { WORLD_HUBS, WorldCityHub } from '../services/globe_geo_data';
import { BANGALORE_CAMERAS } from '../services/osint_movement_service';
import { appLauncherService } from '../services/app_launcher_service';

export type EarthDisplayMode = 'blend' | 'satellite' | 'hybrid' | 'terrain';

interface GoogleEarthUnderlayProps {
  lat: number;
  lng: number;
  zoomLevel: number; // 1.4 (deep zoom) to 5.5 (far orbit)
  targetName: string;
  isUnderlayVisible: boolean;
  blendOpacity: number; // 0 (hidden) to 1 (fully visible)
  earthMode: EarthDisplayMode;
  onEarthModeChange: (mode: EarthDisplayMode) => void;
  onSelectHub?: (hub: WorldCityHub) => void;
  onOpenCamModal?: (cityName: string, camId?: string) => void;
  isVisorMode?: boolean;
  onCloseVisor?: () => void;
  onToggleMaximize?: () => void;
  isMaximized?: boolean;
}

export const GoogleEarthUnderlay: React.FC<GoogleEarthUnderlayProps> = ({
  lat,
  lng,
  zoomLevel,
  targetName,
  isUnderlayVisible,
  blendOpacity,
  earthMode,
  onEarthModeChange,
  onSelectHub,
  onOpenCamModal,
  isVisorMode = false,
  onCloseVisor,
  onToggleMaximize,
  isMaximized = false,
}) => {
  const [internalZoom, setInternalZoom] = useState<number>(14);
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showCams, setShowCams] = useState(true);
  const mapFrameRef = useRef<HTMLIFrameElement | null>(null);

  // Map 3D Orb zoom (1.4 - 5.5) to Google Earth Satellite Zoom (4 - 18)
  useEffect(() => {
    // When 3D Orb is at 1.4 (closest), zoom to 17 (street/neighborhood)
    // When 3D Orb is at 3.4 (normal), zoom to 11 (city/metropolitan)
    // When 3D Orb is at 5.5 (far), zoom to 5 (continental)
    const normalized = Math.max(0, Math.min(1, (5.5 - zoomLevel) / (5.5 - 1.4)));
    const calculatedZoom = Math.round(5 + normalized * 12);
    setInternalZoom(calculatedZoom);
  }, [zoomLevel]);

  // Calculate altitude in km for telemetry
  const altitudeKm = Math.round(Math.pow(2, 18 - internalZoom) * 0.15);

  // Google Maps / Earth URL builder
  // Uses Satellite 'k' or Hybrid 'h' mode with high-resolution satellite photography
  const mapTypeParam = earthMode === 'terrain' ? 'p' : earthMode === 'satellite' ? 'k' : 'h';
  const embedUrl = `https://maps.google.com/maps?q=${lat},${lng}&t=${mapTypeParam}&z=${internalZoom}&ie=UTF8&iwloc=&output=embed`;

  // External Google Earth Direct Web URL
  const googleEarthWebUrl = `https://earth.google.com/web/@${lat},${lng},${altitudeKm * 1000}a,${altitudeKm * 1500}d,35y,0h,45t,0r`;

  // Find nearest World Hub for live info
  const matchedHub = WORLD_HUBS.find(
    (h) => Math.abs(h.lat - lat) < 0.5 && Math.abs(h.lng - lng) < 0.5
  ) || {
    id: 'target',
    name: targetName || 'Target Coordinate',
    country: 'Global Grid',
    lat,
    lng,
    tier: 'Tier-1 Target Node',
    ixpName: 'Target Optical IXP',
    hasLiveCams: true,
  };

  const isBangalore = Math.abs(lat - 12.9716) < 1.0 && Math.abs(lng - 77.5946) < 1.0;

  if (!isUnderlayVisible) {
    return null;
  }

  // Visor Container Classes
  const containerClasses = isVisorMode && !isMaximized
    ? 'fixed bottom-4 right-4 z-30 w-80 sm:w-96 h-64 sm:h-72 rounded-2xl border-2 border-[#FF6321]/60 shadow-2xl overflow-hidden backdrop-blur-lg bg-black/95 font-mono'
    : 'absolute inset-0 w-full h-full pointer-events-auto transition-opacity duration-300 overflow-hidden bg-[#020202] font-mono';

  return (
    <div
      id="google-earth-underlay-layer"
      className={containerClasses}
      style={{
        opacity: isVisorMode ? 1 : blendOpacity,
        pointerEvents: isVisorMode || blendOpacity > 0.4 ? 'auto' : 'none',
      }}
    >
      {/* Visor Header (when in PiP mode) */}
      {isVisorMode && (
        <div className="absolute top-0 inset-x-0 z-30 bg-[#0c0603]/90 border-b border-[#FF6321]/40 px-3 py-1.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-[#FF6321] font-bold">
            <Crosshair className="w-3.5 h-3.5 animate-spin" />
            <span className="truncate">SATELLITE RECON: {((matchedHub?.name as string) || 'SECTOR NODE').toUpperCase()}</span>
          </div>
          <div className="flex items-center gap-1">
            {onToggleMaximize && (
              <button
                type="button"
                onClick={onToggleMaximize}
                className="p-1 text-white/50 hover:text-white rounded"
                title={isMaximized ? 'Restore Visor Size' : 'Maximize Satellite Visor'}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onCloseVisor && (
              <button
                type="button"
                onClick={onCloseVisor}
                className="p-1 text-white/50 hover:text-red-400 rounded"
                title="Close Satellite Recon Visor"
              >
                <span className="text-xs font-bold">✕</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 1. Real Google Earth / High-Resolution Satellite Map Engine */}
      <div className="absolute inset-0 w-full h-full scale-[1.03] origin-center">
        <iframe
          ref={mapFrameRef}
          src={embedUrl}
          title="Google Earth Real-Time Satellite View"
          className="w-full h-full border-0 pointer-events-auto filter saturate-[1.2] contrast-[1.1] brightness-[0.95]"
          allow="geolocation"
          loading="lazy"
        />
      </div>

      {/* 2. Cybernetic Recon Holographic Grid Overlay on top of Google Earth */}
      {showGrid && (
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `
                linear-gradient(to right, rgba(255, 99, 33, 0.25) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(255, 99, 33, 0.25) 1px, transparent 1px)
              `,
              backgroundSize: '48px 48px',
            }}
          />
        </div>
      )}

      {/* 3. Center Tactical Targeting Crosshair */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
        <div className="relative flex items-center justify-center">
          {/* Outer Pulsing Reticle */}
          <div className="w-36 h-36 rounded-full border border-white/40 border-dashed animate-[spin_20s_linear_infinite]" />
          <div className="absolute w-24 h-24 rounded-full border border-white/60" />
          <div className="absolute w-4 h-4 rounded-full border border-white bg-white/20 shadow-[0_0_12px_rgba(255,255,255,0.8)]" />

          {/* Crosshair Axes */}
          <div className="absolute w-48 h-[1px] bg-gradient-to-r from-transparent via-white/70 to-transparent" />
          <div className="absolute h-48 w-[1px] bg-gradient-to-b from-transparent via-white/70 to-transparent" />

          {/* Telemetry Corner Brackets */}
          <div className="absolute -top-12 -left-12 w-4 h-4 border-t-2 border-l-2 border-white" />
          <div className="absolute -top-12 -right-12 w-4 h-4 border-t-2 border-r-2 border-white" />
          <div className="absolute -bottom-12 -left-12 w-4 h-4 border-b-2 border-l-2 border-white" />
          <div className="absolute -bottom-12 -right-12 w-4 h-4 border-b-2 border-r-2 border-white" />

          {/* Center Coordinate Tag */}
          <div className="absolute top-14 bg-black/90 text-white font-mono text-[9px] px-2 py-0.5 rounded border border-white/40 shadow-lg whitespace-nowrap">
            LOC: {lat.toFixed(4)}°N, {lng.toFixed(4)}°E • ALT: {altitudeKm} KM
          </div>
        </div>
      </div>

      {/* 4. TOP HUD BAR: Real Google Earth Status, Layer Switcher, & Direct Link */}
      <div className="absolute top-16 left-4 right-4 z-20 flex items-center justify-between pointer-events-none gap-2">
        {/* Left: Google Earth Badge & Coordinates */}
        <div className="flex items-center gap-2 pointer-events-auto bg-black/90 border border-white/20 px-3 py-1.5 rounded-xl backdrop-blur-md shadow-2xl">
          <div className="w-2.5 h-2.5 rounded-full bg-white animate-pulse shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
          <div className="flex flex-col">
            <span className="font-mono text-[10px] font-bold text-white tracking-wider flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-white" />
              GOOGLE EARTH SATELLITE UNDERLAY
            </span>
            <span className="font-mono text-[8.5px] text-white/50">
              {((matchedHub?.name as string) || 'SECTOR TARGET').toUpperCase()} • {lat.toFixed(4)}° N, {lng.toFixed(4)}° E
            </span>
          </div>
        </div>

        {/* Right: Earth Modes & External Google Earth 3D Link */}
        <div className="flex items-center gap-1.5 pointer-events-auto bg-black/90 border border-white/15 p-1 rounded-xl backdrop-blur-md shadow-xl text-xs font-mono">
          <button
            type="button"
            onClick={() => onEarthModeChange('hybrid')}
            className={`px-2 py-1 rounded-lg text-[9px] font-bold transition-all ${
              earthMode === 'hybrid'
                ? 'bg-white text-black shadow-[0_0_8px_rgba(255,255,255,0.4)]'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Hybrid
          </button>
          <button
            type="button"
            onClick={() => onEarthModeChange('satellite')}
            className={`px-2 py-1 rounded-lg text-[9px] font-bold transition-all ${
              earthMode === 'satellite'
                ? 'bg-white text-black shadow-[0_0_8px_rgba(255,255,255,0.4)]'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Satellite
          </button>
          <button
            type="button"
            onClick={() => onEarthModeChange('terrain')}
            className={`px-2 py-1 rounded-lg text-[9px] font-bold transition-all ${
              earthMode === 'terrain'
                ? 'bg-white text-black shadow-[0_0_8px_rgba(255,255,255,0.4)]'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Terrain
          </button>

          {/* Direct Google Earth Web In-App Browser */}
          <button
            type="button"
            onClick={() => appLauncherService.launchBrowser(googleEarthWebUrl)}
            className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/20 border border-white/10 hover:border-white/40 text-white text-[9px] font-bold flex items-center gap-1 transition-all cursor-pointer"
            title="Open Google Earth 3D in Integrated In-App Browser"
          >
            <span>Earth 3D</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      {/* 5. BOTTOM HUD BAR: Zoom Slider, Live Surveillance Hubs & Cameras */}
      <div className="absolute bottom-20 left-4 right-4 z-20 flex items-center justify-between pointer-events-none gap-2">
        {/* Left: Tactical Camera Hub Quick Launcher */}
        <div className="pointer-events-auto flex items-center gap-1.5 bg-black/90 border border-white/20 p-2 rounded-xl backdrop-blur-md shadow-xl text-[10px] font-mono">
          <div className="flex items-center gap-1 text-white font-bold mr-1">
            <Camera className="w-3.5 h-3.5" />
            <span>OPTICAL SENSORS:</span>
          </div>

          {isBangalore ? (
            <div className="flex items-center gap-1">
              {BANGALORE_CAMERAS.slice(0, 3).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onOpenCamModal?.('Bangalore', cam.id)}
                  className="px-2 py-1 rounded-lg bg-white/10 border border-white/20 text-white hover:bg-white/20 text-[9px] font-bold flex items-center gap-1 transition-all"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  <span>{cam.locationName.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenCamModal?.(matchedHub.name)}
              className="px-2 py-1 rounded-lg bg-white/15 border border-white/30 text-white hover:bg-white/25 text-[9px] font-bold transition-all"
            >
              Launch {matchedHub.name} Camera
            </button>
          )}
        </div>

        {/* Right: Earth Zoom Control Gauge */}
        <div className="pointer-events-auto flex items-center gap-2 bg-black/90 border border-white/15 px-3 py-1.5 rounded-xl backdrop-blur-md shadow-xl text-[10px] font-mono text-white/70">
          <span>ALTITUDE:</span>
          <span className="text-white font-bold">{altitudeKm} KM</span>
          <div className="w-20 h-1.5 bg-black rounded-full overflow-hidden border border-white/20">
            <div
              className="h-full bg-white rounded-full transition-all"
              style={{ width: `${Math.min(100, (internalZoom / 18) * 100)}%` }}
            />
          </div>
          <span className="text-white/40">{internalZoom}x</span>
        </div>
      </div>
    </div>
  );
};
