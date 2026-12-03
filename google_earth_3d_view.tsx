/**
 * @file google_earth_3d_view.tsx
 * @description Google Earth 3D environment with real-life roads, elevation, 3D buildings,
 * and comprehensive OSINT pins (Live Traffic & City Cameras, Flight Radar, Naval Tracking,
 * Orbital Satellites, and Cyber Defense Nodes).
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Globe,
  Layers,
  MapPin,
  Compass,
  Camera,
  Plane,
  Anchor,
  Radio,
  Shield,
  ExternalLink,
  Crosshair,
  Eye,
  Zap,
  Maximize2,
  ChevronRight,
  Rotate3d,
  Navigation,
  X,
  Sparkles,
  Move,
} from 'lucide-react';
import { WORLD_HUBS, WorldCityHub } from '../services/globe_geo_data';
import {
  BANGALORE_CAMERAS,
  GLOBAL_CAMERAS,
  PublicCameraFeed,
  OsintFlight,
  OsintShip,
  osintMovementService,
} from '../services/osint_movement_service';
import { BangaloreCamModal } from './bangalore_cam_modal';
import { audioSynth } from '../utils/audioSynth';
import { appLauncherService } from '../services/app_launcher_service';

export type Earth3DLayerMode = 'hybrid' | 'satellite' | 'terrain' | 'photorealistic';
export type OsintPinCategory = 'all' | 'cameras' | 'satellites' | 'flights' | 'ships' | 'cyber';

export interface OsintMapPin {
  id: string;
  name: string;
  category: 'camera' | 'satellite' | 'flight' | 'ship' | 'cyber';
  lat: number;
  lng: number;
  altitudeM: number;
  city?: string;
  country?: string;
  status: string;
  details: string;
  extraInfo?: string;
  camId?: string;
  color: string;
}

export interface GoogleEarth3DViewProps {
  isVisible: boolean;
  zoomFactor: number; // 0.0 (hidden) to 1.0 (fully zoomed in)
  onZoomOutToOrb: () => void;
  onZoomInToOuterCore?: () => void;
  onOpenCamModal?: (cityName: string, camId?: string) => void;
  className?: string;
}

// Preset high-profile cities with 3D buildings & photorealistic roads
const CITY_PRESETS = [
  { name: 'Bangalore 3D', lat: 12.9716, lng: 77.5946, zoom: 16, tilt: 45, desc: 'Cyber Capital & ISRO HQ' },
  { name: 'New York 3D', lat: 40.7128, lng: -74.0060, zoom: 16, tilt: 45, desc: 'Manhattan 3D Skyscrapers' },
  { name: 'London 3D', lat: 51.5074, lng: -0.1278, zoom: 16, tilt: 45, desc: 'Westminster & Canary Wharf' },
  { name: 'Tokyo 3D', lat: 35.6762, lng: 139.6503, zoom: 16, tilt: 45, desc: 'Shinjuku & Tokyo Bay' },
  { name: 'Dubai 3D', lat: 25.2048, lng: 55.2708, zoom: 16, tilt: 45, desc: 'Burj Khalifa & Downtown 3D' },
  { name: 'San Francisco 3D', lat: 37.7749, lng: -122.4194, zoom: 16, tilt: 45, desc: 'Silicon Valley Gateway' },
  { name: 'Singapore 3D', lat: 1.3521, lng: 103.8198, zoom: 16, tilt: 45, desc: 'Marina Bay & Global Port' },
];

export const GoogleEarth3DView: React.FC<GoogleEarth3DViewProps> = ({
  isVisible,
  zoomFactor,
  onZoomOutToOrb,
  onZoomInToOuterCore,
  onOpenCamModal,
  className = '',
}) => {
  // Center coordinates & zoom state for Google Earth
  const [currentLat, setCurrentLat] = useState<number>(12.9716); // Default: Bangalore
  const [currentLng, setCurrentLng] = useState<number>(77.5946);
  const [currentCityName, setCurrentCityName] = useState<string>('Bangalore 3D');
  const [mapZoom, setMapZoom] = useState<number>(16);
  const [is3DTilt, setIs3DTilt] = useState<boolean>(true); // 45° 3D perspective for buildings & elevation
  const [layerMode, setLayerMode] = useState<Earth3DLayerMode>('hybrid');
  const [isInteractingMap, setIsInteractingMap] = useState<boolean>(false);
  const [selectedFilter, setSelectedFilter] = useState<OsintPinCategory>('all');
  const [activePin, setActivePin] = useState<OsintMapPin | null>(null);
  const [isCamModalOpen, setIsCamModalOpen] = useState<boolean>(false);
  const [activeCamId, setActiveCamId] = useState<string | undefined>(undefined);
  const [activeCamCity, setActiveCamCity] = useState<string>('Bangalore (Bengaluru)');

  // Dynamic tracking lists
  const [flights, setFlights] = useState<OsintFlight[]>([]);
  const [ships, setShips] = useState<OsintShip[]>([]);

  useEffect(() => {
    // Initial flights & ships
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

  // Build unified OSINT Pins list
  const allOsintPins = useMemo<OsintMapPin[]>(() => {
    const list: OsintMapPin[] = [];

    // 1. Live Public Surveillance & Traffic Cameras
    GLOBAL_CAMERAS.forEach((cam) => {
      list.push({
        id: `cam-${cam.id}`,
        name: cam.locationName,
        category: 'camera',
        lat: cam.lat,
        lng: cam.lng,
        altitudeM: 35,
        city: cam.city,
        country: cam.country,
        status: 'LIVE STREAMING',
        details: `${cam.resolution} • ${cam.fps} FPS • ${cam.streamType}`,
        extraInfo: `Model: ${cam.cameraModel} • Source: ${cam.source}`,
        camId: cam.id,
        color: '#10b981', // Emerald green
      });
    });

    // 2. Global Cyber & Recon Hubs
    WORLD_HUBS.forEach((hub) => {
      list.push({
        id: `hub-${hub.id}`,
        name: `${hub.name} Recon Hub`,
        category: 'cyber',
        lat: hub.lat,
        lng: hub.lng,
        altitudeM: 120,
        city: hub.name,
        country: hub.country,
        status: hub.status,
        details: `${hub.tier} • IXP: ${hub.ixpName}`,
        extraInfo: `Typical Latency: ${hub.typicalPingMs}ms • Domain: ${hub.targetDomain}`,
        color: '#f97316', // Orange
      });
    });

    // 3. Real-time Satellites in Low Earth Orbit
    const SATELLITE_TARGETS = [
      { name: 'MilSat-9 Cyber Tactical', lat: 15.2, lng: 75.8, alt: 420000, desc: 'Military Tactical Comms & Recon' },
      { name: 'Recon-Optic-4 High-Res', lat: 28.6, lng: 77.2, alt: 380000, desc: 'Optical 0.25m Ground Sampling' },
      { name: 'Starlink-Alpha Recon Relay', lat: 40.7, lng: -74.0, alt: 550000, desc: 'Laser Intersatellite Mesh' },
      { name: 'Cyber-SAR Radar Satellite', lat: 1.3, lng: 103.8, alt: 480000, desc: 'Synthetic Aperture Radar Ground Penetration' },
    ];
    SATELLITE_TARGETS.forEach((sat, i) => {
      list.push({
        id: `sat-${i}`,
        name: sat.name,
        category: 'satellite',
        lat: sat.lat,
        lng: sat.lng,
        altitudeM: sat.alt,
        status: 'ORBITING // REAL-TIME TELEMETRY',
        details: `${sat.desc} • ALT: ${(sat.alt / 1000).toFixed(0)} KM`,
        color: '#00f0ff', // Cyan
      });
    });

    // 4. Real-time ADS-B Flights
    flights.forEach((f) => {
      list.push({
        id: `flight-${f.id}`,
        name: `${f.callsign} (${f.aircraftType})`,
        category: 'flight',
        lat: f.currentLat,
        lng: f.currentLng,
        altitudeM: Math.round(f.altitudeFt * 0.3048),
        status: `AIRBORNE // ${f.category}`,
        details: `${f.originIata} → ${f.destIata} • Alt: ${f.altitudeFt} ft • Speed: ${f.speedKts} kts`,
        extraInfo: `Squawk: ${f.squawk} • Heading: ${f.headingDeg}°`,
        color: '#38bdf8', // Sky blue
      });
    });

    // 5. Real-time AIS Maritime Vessels
    ships.forEach((s) => {
      list.push({
        id: `ship-${s.id}`,
        name: `${s.name} [${s.flag}]`,
        category: 'ship',
        lat: s.currentLat,
        lng: s.currentLng,
        altitudeM: 5,
        status: `UNDERWAY // ${s.type}`,
        details: `${s.originPort} → ${s.destPort} • Speed: ${s.speedKnots} kts • Draft: ${s.draughtM}m`,
        extraInfo: `MMSI: ${s.mmsi} • Heading: ${s.headingDeg}°`,
        color: '#a855f7', // Purple
      });
    });

    return list;
  }, [flights, ships]);

  // Filtered Pins
  const filteredPins = useMemo(() => {
    if (selectedFilter === 'all') return allOsintPins;
    return allOsintPins.filter((p) => {
      if (selectedFilter === 'cameras') return p.category === 'camera';
      if (selectedFilter === 'satellites') return p.category === 'satellite';
      if (selectedFilter === 'flights') return p.category === 'flight';
      if (selectedFilter === 'ships') return p.category === 'ship';
      if (selectedFilter === 'cyber') return p.category === 'cyber';
      return true;
    });
  }, [allOsintPins, selectedFilter]);

  // Pin counts for badges
  const pinCounts = useMemo(() => {
    const counts = {
      all: allOsintPins.length,
      cameras: allOsintPins.filter((p) => p.category === 'camera').length,
      satellites: allOsintPins.filter((p) => p.category === 'satellite').length,
      flights: allOsintPins.filter((p) => p.category === 'flight').length,
      ships: allOsintPins.filter((p) => p.category === 'ship').length,
      cyber: allOsintPins.filter((p) => p.category === 'cyber').length,
    };
    return counts;
  }, [allOsintPins]);

  // Calculate approximate altitude in km based on zoom
  const altitudeM = Math.round(Math.pow(2, 19 - mapZoom) * 110);
  const altitudeKm = (altitudeM / 1000).toFixed(1);

  // Google Maps / Earth 3D Embed URL builder
  // Hybrid 'h' = satellite photography + 3D buildings + vector roads and labels
  // Satellite 'k' = photorealistic satellite
  // Terrain 'p' = 3D elevation relief contours
  const mapTypeParam = layerMode === 'terrain' ? 'p' : layerMode === 'satellite' ? 'k' : 'h';
  const embedUrl = `https://maps.google.com/maps?q=${currentLat},${currentLng}&t=${mapTypeParam}&z=${mapZoom}&ie=UTF8&iwloc=&output=embed`;

  // External Google Earth 3D Web Direct Link with 45° tilt and building elevation
  const googleEarthWebUrl = `https://earth.google.com/web/@${currentLat},${currentLng},${altitudeM}a,${altitudeM * 1.5}d,35y,${is3DTilt ? 45 : 0}h,${is3DTilt ? 45 : 0}t,0r`;

  // Fly to city preset
  const handleFlyToCity = (preset: typeof CITY_PRESETS[0]) => {
    setCurrentLat(preset.lat);
    setCurrentLng(preset.lng);
    setCurrentCityName(preset.name);
    setMapZoom(preset.zoom);
    setIs3DTilt(true);
  };

  // Fly to pin
  const handleSelectPin = (pin: OsintMapPin) => {
    setActivePin(pin);
    setCurrentLat(pin.lat);
    setCurrentLng(pin.lng);
    setCurrentCityName(pin.city ? `${pin.city} (${pin.name})` : pin.name);
    setMapZoom(16);
  };

  // Open camera feed
  const handleLaunchCamera = (camId?: string, cityName?: string) => {
    const resolvedCity = cityName || 'Bangalore (Bengaluru)';
    if (onOpenCamModal) {
      onOpenCamModal(resolvedCity, camId);
    } else {
      setActiveCamId(camId);
      setActiveCamCity(resolvedCity);
      setIsCamModalOpen(true);
    }
  };

  const wheelAccumulatorRef = useRef<number>(0);
  const lastWheelTimeRef = useRef<number>(0);

  // Mouse wheel listener: smooth in-layer zooming & stratum transition
  const handleWheel = (e: React.WheelEvent) => {
    const now = Date.now();
    wheelAccumulatorRef.current += e.deltaY;
    if (now - lastWheelTimeRef.current < 260) {
      return;
    }

    if (wheelAccumulatorRef.current < -35) {
      // Zoom in
      wheelAccumulatorRef.current = 0;
      lastWheelTimeRef.current = now;
      if (mapZoom < 19) {
        setMapZoom((z) => Math.min(19, z + 2));
      } else {
        if (onZoomInToOuterCore) {
          audioSynth.playSuccess();
          onZoomInToOuterCore();
        }
      }
    } else if (wheelAccumulatorRef.current > 35) {
      // Zoom out
      wheelAccumulatorRef.current = 0;
      lastWheelTimeRef.current = now;
      if (mapZoom > 6) {
        setMapZoom((z) => Math.max(5, z - 2));
      } else {
        audioSynth.playClick();
        onZoomOutToOrb();
      }
    }
  };

  if (!isVisible && zoomFactor <= 0.05) {
    return null;
  }

  // Smooth opacity and scale transition based on zoomFactor
  const opacity = Math.min(1, Math.max(0, (zoomFactor - 0.2) / 0.8));

  return (
    <div
      id="google-earth-3d-view-container"
      onWheel={handleWheel}
      className={`absolute inset-0 w-full h-full z-10 select-none overflow-hidden font-mono transition-opacity duration-500 bg-[#020408] ${className}`}
      style={{
        opacity,
        pointerEvents: opacity > 0.4 ? 'auto' : 'none',
      }}
    >
      {/* 1. Real Google Earth / Google Maps 3D & Hybrid Satellite Engine */}
      <div
        className={`absolute inset-0 w-full h-full transition-transform duration-700 origin-center ${
          is3DTilt ? 'perspective-[1000px] scale-[1.04]' : 'scale-[1.01]'
        }`}
      >
        <iframe
          src={embedUrl}
          title="Google Earth 3D Real-Life Roads, Elevation & Buildings"
          className="w-full h-full border-0 pointer-events-auto filter saturate-[1.25] contrast-[1.15] brightness-[0.96]"
          allow="geolocation"
          loading="eager"
        />
      </div>

      {/* 1.1 Scroll Wheel Interceptor: captures mouse wheel for zoom & strata transition */}
      <div
        onWheel={handleWheel}
        className={`absolute inset-0 z-15 ${
          isInteractingMap ? 'pointer-events-none' : 'pointer-events-auto cursor-default'
        }`}
      />

      {/* 2. Cybernetic Recon HUD Grid Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div
          className="w-full h-full"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(0, 240, 255, 0.2) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(0, 240, 255, 0.2) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      {/* 3. Center Tactical Crosshair */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
        <div className="relative flex items-center justify-center">
          <div className="w-28 h-28 rounded-full border border-[#00f0ff]/30 border-dashed animate-[spin_25s_linear_infinite]" />
          <div className="absolute w-16 h-16 rounded-full border border-[#00f0ff]/50" />
          <div className="absolute w-3 h-3 rounded-full border border-[#00f0ff] bg-[#00f0ff]/30 shadow-[0_0_12px_#00f0ff]" />
          <div className="absolute w-36 h-[1px] bg-gradient-to-r from-transparent via-[#00f0ff]/60 to-transparent" />
          <div className="absolute h-36 w-[1px] bg-gradient-to-b from-transparent via-[#00f0ff]/60 to-transparent" />
          <div className="absolute top-10 bg-black/85 text-[#00f0ff] font-mono text-[9px] px-2 py-0.5 rounded border border-[#00f0ff]/30 shadow-lg whitespace-nowrap">
            {currentLat.toFixed(4)}°N, {currentLng.toFixed(4)}°E
          </div>
        </div>
      </div>

      {/* 4. TOP HUD BAR: Real Google Earth Status, 3D Elevation & Buildings Telemetry, Layer Switcher */}
      <div className="absolute top-3 left-3 right-3 z-30 flex flex-wrap items-center justify-between pointer-events-none gap-2">
        {/* Left: Google Earth 3D Badge & Status */}
        <div className="flex items-center gap-2.5 pointer-events-auto bg-[#070b14]/90 border border-[#00f0ff]/40 px-3.5 py-2 rounded-2xl backdrop-blur-xl shadow-2xl">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_#10b981]" />
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#00f0ff] animate-spin-slow" />
              <span className="font-mono text-xs font-bold text-white tracking-wider">
                GOOGLE EARTH 3D // ROADS & BUILDINGS
              </span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#00f0ff]/20 text-[#00f0ff] border border-[#00f0ff]/40 font-bold">
                ELEVATION {is3DTilt ? '45° 3D TILT' : 'TOP-DOWN'}
              </span>
            </div>
            <span className="font-mono text-[10px] text-white/60">
              TARGET: <span className="text-[#00f0ff] font-semibold">{((currentCityName as string) || 'GLOBAL SECTOR').toUpperCase()}</span> • {currentLat.toFixed(4)}° N, {currentLng.toFixed(4)}° E
            </span>
          </div>
        </div>

        {/* Right: 3D Tilt Toggle, Map Layers, Direct Earth 3D Web & Pan Toggle */}
        <div className="flex items-center gap-1.5 pointer-events-auto bg-[#070b14]/90 border border-white/15 p-1 rounded-2xl backdrop-blur-xl shadow-2xl text-xs font-mono">
          {/* 3D Tilt Perspective Toggle */}
          <button
            type="button"
            id="btn-earth-3d-tilt"
            onClick={() => setIs3DTilt(!is3DTilt)}
            className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              is3DTilt
                ? 'bg-[#00f0ff] text-black shadow-[0_0_12px_#00f0ff]'
                : 'text-white/70 hover:text-white bg-white/5'
            }`}
            title="Toggle 45° 3D Perspective Tilt for real-life buildings & elevation"
          >
            <Rotate3d className="w-3.5 h-3.5" />
            <span>3D BUILDINGS</span>
          </button>

          {/* Layer Modes */}
          <button
            type="button"
            onClick={() => setLayerMode('hybrid')}
            className={`px-2 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
              layerMode === 'hybrid'
                ? 'bg-[#00f0ff]/20 text-[#00f0ff] border border-[#00f0ff]/50'
                : 'text-white/60 hover:text-white'
            }`}
            title="Satellite photography + 3D road names and building vectors"
          >
            Hybrid 3D
          </button>
          <button
            type="button"
            onClick={() => setLayerMode('satellite')}
            className={`px-2 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
              layerMode === 'satellite'
                ? 'bg-[#00f0ff]/20 text-[#00f0ff] border border-[#00f0ff]/50'
                : 'text-white/60 hover:text-white'
            }`}
            title="Pure photorealistic satellite imagery"
          >
            Satellite
          </button>
          <button
            type="button"
            onClick={() => setLayerMode('terrain')}
            className={`px-2 py-1.5 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
              layerMode === 'terrain'
                ? 'bg-[#00f0ff]/20 text-[#00f0ff] border border-[#00f0ff]/50'
                : 'text-white/60 hover:text-white'
            }`}
            title="3D Topographic Elevation Contours"
          >
            Terrain
          </button>

          {/* Direct External Google Earth 3D In-App Web Browser */}
          <button
            type="button"
            onClick={() => {
              audioSynth.playClick();
              appLauncherService.launchBrowser(googleEarthWebUrl);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-[#00f0ff]/20 border border-white/10 hover:border-[#00f0ff]/40 text-[#00f0ff] text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
            title="Open Google Earth in Integrated In-App Browser"
          >
            <span>Google Earth Web</span>
            <ExternalLink className="w-3 h-3" />
          </button>

          {/* Pan Map Toggle (allows mouse drag & pan vs scroll zoom) */}
          <button
            type="button"
            id="btn-earth-pan-toggle"
            onClick={() => setIsInteractingMap(!isInteractingMap)}
            className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              isInteractingMap
                ? 'bg-emerald-400 text-black shadow-[0_0_12px_#10b981]'
                : 'text-white/70 hover:text-white bg-white/5'
            }`}
            title={isInteractingMap ? 'Pan active: click to use scroll wheel zoom' : 'Scroll wheel zoom active: click to drag & pan map'}
          >
            <Move className="w-3.5 h-3.5" />
            <span>{isInteractingMap ? 'PAN MAP' : 'SCROLL ZOOM'}</span>
          </button>
        </div>
      </div>

      {/* 5. OSINT PINS LAYER FILTER BAR (Top Sub-bar) */}
      <div className="absolute top-16 left-3 right-3 z-20 flex items-center justify-between pointer-events-none gap-2">
        {/* Category Filters with live pin counters */}
        <div className="pointer-events-auto flex items-center gap-1.5 bg-[#070b14]/90 border border-[#00f0ff]/30 p-1 rounded-xl backdrop-blur-md shadow-xl overflow-x-auto scrollbar-none text-[10px]">
          <span className="text-[#00f0ff] font-bold px-2 flex items-center gap-1">
            <Crosshair className="w-3 h-3" />
            <span>GOD'S EYE PINS:</span>
          </span>

          <button
            type="button"
            onClick={() => setSelectedFilter('all')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
              selectedFilter === 'all'
                ? 'bg-[#00f0ff] text-black shadow-[0_0_8px_#00f0ff]'
                : 'text-white/60 hover:text-white bg-white/5'
            }`}
          >
            <span>All Pins</span>
            <span className="text-[9px] opacity-80">({pinCounts.all})</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedFilter('cameras')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
              selectedFilter === 'cameras'
                ? 'bg-emerald-400 text-black shadow-[0_0_8px_#10b981]'
                : 'text-emerald-300 hover:text-white bg-emerald-950/40 border border-emerald-500/30'
            }`}
          >
            <Camera className="w-3 h-3" />
            <span>Live Cameras</span>
            <span className="text-[9px] opacity-80">({pinCounts.cameras})</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedFilter('satellites')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
              selectedFilter === 'satellites'
                ? 'bg-[#00f0ff] text-black shadow-[0_0_8px_#00f0ff]'
                : 'text-cyan-300 hover:text-white bg-cyan-950/40 border border-cyan-500/30'
            }`}
          >
            <Radio className="w-3 h-3" />
            <span>Satellites</span>
            <span className="text-[9px] opacity-80">({pinCounts.satellites})</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedFilter('flights')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
              selectedFilter === 'flights'
                ? 'bg-sky-400 text-black shadow-[0_0_8px_#38bdf8]'
                : 'text-sky-300 hover:text-white bg-sky-950/40 border border-sky-500/30'
            }`}
          >
            <Plane className="w-3 h-3" />
            <span>ADS-B Flights</span>
            <span className="text-[9px] opacity-80">({pinCounts.flights})</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedFilter('ships')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
              selectedFilter === 'ships'
                ? 'bg-purple-400 text-black shadow-[0_0_8px_#a855f7]'
                : 'text-purple-300 hover:text-white bg-purple-950/40 border border-purple-500/30'
            }`}
          >
            <Anchor className="w-3 h-3" />
            <span>AIS Naval</span>
            <span className="text-[9px] opacity-80">({pinCounts.ships})</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedFilter('cyber')}
            className={`px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1 ${
              selectedFilter === 'cyber'
                ? 'bg-orange-400 text-black shadow-[0_0_8px_#f97316]'
                : 'text-orange-300 hover:text-white bg-orange-950/40 border border-orange-500/30'
            }`}
          >
            <Shield className="w-3 h-3" />
            <span>Cyber Hubs</span>
            <span className="text-[9px] opacity-80">({pinCounts.cyber})</span>
          </button>
        </div>

        {/* Quick Fly-To 3D City Selector */}
        <div className="pointer-events-auto flex items-center gap-1 bg-[#070b14]/90 border border-white/15 p-1 rounded-xl backdrop-blur-md shadow-xl text-[10px]">
          <span className="text-white/50 px-1 font-mono">FLY TO:</span>
          {CITY_PRESETS.slice(0, 4).map((city) => (
            <button
              key={city.name}
              type="button"
              onClick={() => handleFlyToCity(city)}
              className={`px-2 py-1 rounded-lg font-bold transition-all ${
                currentCityName === city.name
                  ? 'bg-[#00f0ff]/20 text-[#00f0ff] border border-[#00f0ff]/50 shadow-[0_0_8px_rgba(0,240,255,0.3)]'
                  : 'text-white/70 hover:text-white bg-white/5'
              }`}
            >
              {city.name.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* 6. INTERACTIVE OSINT PINS OVERLAY (Interactive HUD list & markers) */}
      <div className="absolute top-28 left-3 z-20 w-72 max-h-[calc(100vh-180px)] overflow-y-auto pointer-events-auto flex flex-col gap-1.5 scrollbar-thin scrollbar-thumb-cyan-500/30">
        <div className="bg-[#070b14]/95 border border-[#00f0ff]/30 rounded-2xl p-2.5 backdrop-blur-xl shadow-2xl flex flex-col gap-2">
          <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
            <div className="flex items-center gap-1.5 text-xs text-[#00f0ff] font-bold">
              <MapPin className="w-3.5 h-3.5 animate-bounce" />
              <span>RADAR PINS ({filteredPins.length})</span>
            </div>
            <span className="text-[9px] text-white/50">Click pin to fly & inspect</span>
          </div>

          {/* List of active OSINT Pins */}
          <div className="flex flex-col gap-1.5 max-h-64 overflow-y-auto pr-1">
            {filteredPins.map((pin) => {
              const isSelected = activePin?.id === pin.id;
              return (
                <div
                  key={pin.id}
                  onClick={() => handleSelectPin(pin)}
                  className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-[#00f0ff]/15 border-[#00f0ff] shadow-[0_0_10px_rgba(0,240,255,0.3)]'
                      : 'bg-black/40 hover:bg-white/5 border-white/10 hover:border-[#00f0ff]/40'
                  }`}
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    {/* Category Icon */}
                    <div
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${pin.color}20`, border: `1px solid ${pin.color}60` }}
                    >
                      {pin.category === 'camera' && <Camera className="w-3 h-3" style={{ color: pin.color }} />}
                      {pin.category === 'satellite' && <Radio className="w-3 h-3" style={{ color: pin.color }} />}
                      {pin.category === 'flight' && <Plane className="w-3 h-3" style={{ color: pin.color }} />}
                      {pin.category === 'ship' && <Anchor className="w-3 h-3" style={{ color: pin.color }} />}
                      {pin.category === 'cyber' && <Shield className="w-3 h-3" style={{ color: pin.color }} />}
                    </div>

                    <div className="flex flex-col overflow-hidden">
                      <span className="text-[11px] font-bold text-white truncate">{pin.name}</span>
                      <span className="text-[9px] text-white/50 truncate">{pin.details}</span>
                    </div>
                  </div>

                  {pin.category === 'camera' ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLaunchCamera(pin.camId, pin.city);
                      }}
                      className="px-2 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-300 border border-emerald-500/40 text-[9px] font-bold shrink-0 transition"
                      title="Launch Camera Stream"
                    >
                      LIVE
                    </button>
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-white/30 shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Pin Deep Intel HUD Card */}
        {activePin && (
          <div className="bg-[#070b14]/95 border border-[#00f0ff]/60 rounded-2xl p-3 backdrop-blur-xl shadow-2xl flex flex-col gap-2 font-mono animate-in fade-in slide-in-from-left duration-300">
            <div className="flex items-center justify-between border-b border-[#00f0ff]/20 pb-1.5">
              <div className="flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-[#00f0ff] animate-spin" />
                <span className="text-xs font-bold text-[#00f0ff] truncate">
                  DOSSIER: {((activePin?.name as string) || 'INTEL NODE').toUpperCase()}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActivePin(null)}
                className="text-white/40 hover:text-white p-1 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-1 text-[10px]">
              <div className="flex justify-between">
                <span className="text-white/50">COORDINATES:</span>
                <span className="text-white font-bold">{activePin.lat.toFixed(4)}°N, {activePin.lng.toFixed(4)}°E</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">STATUS:</span>
                <span className="text-emerald-400 font-bold">{activePin.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/50">ELEVATION/ALT:</span>
                <span className="text-[#00f0ff] font-bold">
                  {activePin.altitudeM > 1000 ? `${(activePin.altitudeM / 1000).toFixed(0)} KM` : `${activePin.altitudeM} M`}
                </span>
              </div>
              <p className="text-white/80 bg-black/40 p-1.5 rounded-lg border border-white/5 mt-1">
                {activePin.details}
              </p>
              {activePin.extraInfo && (
                <p className="text-[9px] text-[#00f0ff]/80">
                  {activePin.extraInfo}
                </p>
              )}
            </div>

            {/* Actions for active pin */}
            <div className="flex items-center gap-1.5 pt-1.5 border-t border-white/10">
              {activePin.category === 'camera' && (
                <button
                  type="button"
                  onClick={() => handleLaunchCamera(activePin.camId, activePin.city)}
                  className="flex-1 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-[10px] font-bold flex items-center justify-center gap-1 transition shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                >
                  <Eye className="w-3 h-3" />
                  <span>WATCH LIVE FEED</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setCurrentLat(activePin.lat);
                  setCurrentLng(activePin.lng);
                  setMapZoom(17);
                }}
                className="flex-1 py-1.5 rounded-xl bg-[#00f0ff]/20 hover:bg-[#00f0ff]/30 border border-[#00f0ff]/50 text-[#00f0ff] text-[10px] font-bold flex items-center justify-center gap-1 transition"
              >
                <Navigation className="w-3 h-3" />
                <span>FOCUS 3D ZOOM</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 7. BOTTOM HUD BAR: Zoom Slider, Altitude Gauge & Navigation Controls */}
      <div className="absolute bottom-4 left-3 right-3 z-30 flex items-center justify-between pointer-events-none gap-2 font-mono">
        {/* Left: Tactical Camera Quick Launcher (e.g. Bangalore live stations) */}
        <div className="pointer-events-auto flex items-center gap-1.5 bg-[#070b14]/90 border border-[#00f0ff]/30 p-2 rounded-2xl backdrop-blur-xl shadow-xl text-[10px]">
          <div className="flex items-center gap-1 text-[#00f0ff] font-bold mr-1">
            <Camera className="w-3.5 h-3.5" />
            <span>LIVE STATIONS:</span>
          </div>

          {BANGALORE_CAMERAS.slice(0, 4).map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => handleLaunchCamera(cam.id, 'Bangalore (Bengaluru)')}
              className="px-2 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/20 text-[9px] font-bold flex items-center gap-1 transition-all cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{cam.locationName.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Embedded Live Camera Modal */}
      <BangaloreCamModal
        isOpen={isCamModalOpen}
        onClose={() => setIsCamModalOpen(false)}
        initialCamId={activeCamId}
        initialCity={activeCamCity}
      />
    </div>
  );
};
