/**
 * @file osint_matrix.tsx
 * @description Master OSINT & Cyber Reconnaissance Operations Matrix.
 * 
 * Features:
 * 1. Authentic Glowing 3D Cybernetic Earth Orb with:
 *    - Volumetric Luminous Plasma Core & Magma-Dark Continents.
 *    - Holographic Latitude/Longitude Coordinate Grid & Orbital Meridian Rings.
 *    - Atmospheric Outer Fresnel Glowing Halo & Rim Aura.
 *    - 3,600 Glowing Continental Landmass Particles & Crisp Vector Coastlines.
 *    - Ambient Orbital Cyber-Dust Particle Cloud.
 *    - Real-time ADS-B Flights & AIS Maritime Vessels moving with 3D paths.
 *    - Audio-reactive Gyroscopic Amber Gimbal Rings & Frequency Spikes.
 * 2. Dedicated Single OSINT Panel Button & Toggleable Drawer:
 *    - Single prominent trigger button to open/close the OSINT Command Panel.
 *    - Rich OSINT Drawer with dedicated "Cameras" tab supporting Bangalore (5 live stations)
 *      and global feeds (London, Tokyo, New York, Dubai).
 * 3. Actual Surveillance Video Feeds (Not synthetic canvas remakes):
 *    - Direct launch of high-definition surveillance video footage with PTZ, Night Vision IR,
 *      and dynamic ANPR telemetry overlays.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as THREE from 'three';
import { AssistantState } from '../types';
import {
  osintService,
  OsintScanResult,
  ThreatArc,
  CveAlert,
  OSINT_FRAMEWORK_TREE,
  OsintFrameworkCategory,
} from '../services/osint_service';
import { orbControlService } from '../services/orb_control_service';
import {
  WORLD_HUBS,
  WorldCityHub,
  CONTINENT_POLYGONS,
  latLngToVector3,
  getRotationForLatLng,
  createOrangeContinentalTexture,
  generateOrangeContinentalPoints,
  createPhotorealisticEarthTexture,
  createEarthCloudsTexture,
  createEarthSpecularMap,
} from '../services/globe_geo_data';
import { cyberAudioEngine } from '../services/cyber_audio_engine';
import {
  osintMovementService,
  OsintFlight,
  OsintShip,
  PublicCameraFeed,
  BANGALORE_CAMERAS,
  GLOBAL_CAMERAS,
} from '../services/osint_movement_service';
import { BangaloreCamModal } from './bangalore_cam_modal';
import { GoogleEarthUnderlay, EarthDisplayMode } from './google_earth_underlay';
import { HandTrackingHud } from './hand_tracking_hud';
import { gestureService } from '../services/gesture_service';
import { designThemeService } from '../services/design_theme_service';
import { appLauncherService } from '../services/app_launcher_service';
import { GestureResult } from '../types';
import {
  Globe,
  Search,
  Shield,
  Radio,
  Server,
  Lock,
  Cpu,
  AlertTriangle,
  RotateCw,
  Eye,
  Crosshair,
  Share2,
  Terminal,
  Activity,
  Music,
  Volume2,
  VolumeX,
  ChevronRight,
  ChevronLeft,
  X,
  MapPin,
  Maximize2,
  Compass,
  Sliders,
  Sparkles,
  Zap,
  Camera,
  Plane,
  Anchor,
  Filter,
  Layers,
  ExternalLink,
  FolderOpen,
  Hand,
} from 'lucide-react';

interface OsintMatrixProps {
  state: AssistantState;
  audioLevel?: number;
  onVoiceToggle?: () => void;
}

type OsintViewMode = 'globe' | 'graph' | 'dossier' | 'threats';
type DrawerTab = 'osint' | 'cams' | 'cities' | 'flights' | 'ships' | 'search' | 'threats';

export const OsintMatrix: React.FC<OsintMatrixProps> = ({
  state,
  audioLevel = 0,
  onVoiceToggle,
}) => {
  // Navigation, Search Bar & Drawer State
  const [isSearchBarOpen, setIsSearchBarOpen] = useState<boolean>(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<OsintViewMode>('globe');
  const [activeDrawerTab, setActiveDrawerTab] = useState<DrawerTab>('cams');
  const [activeDossierTab, setActiveDossierTab] = useState<'dns' | 'geoip' | 'headers' | 'tech' | 'social'>('dns');

  // 3D Earth inside Holographic Matrix & Tactical Recon State
  const [earthModelMode, setEarthModelMode] = useState<'hybrid' | 'satellite' | 'cyber'>('hybrid');
  const [isTacticalVisorOpen, setIsTacticalVisorOpen] = useState<boolean>(false);
  const [isTacticalVisorMaximized, setIsTacticalVisorMaximized] = useState<boolean>(false);
  const [earthDisplayMode, setEarthDisplayMode] = useState<EarthDisplayMode>('hybrid');
  const [currentZoomLevel, setCurrentZoomLevel] = useState<number>(3.4);

  // Toggleable Finger & Hand Tracking State
  const [isHandTrackingVisible, setIsHandTrackingVisible] = useState<boolean>(true);
  const [isHandTrackingActive, setIsHandTrackingActive] = useState<boolean>(true);
  const [liveGesture, setLiveGesture] = useState<GestureResult | null>(null);

  // Sync refs for gesture subscription callback
  const isHandTrackingActiveRef = useRef(isHandTrackingActive);
  const isHandTrackingVisibleRef = useRef(isHandTrackingVisible);
  useEffect(() => {
    isHandTrackingActiveRef.current = isHandTrackingActive;
  }, [isHandTrackingActive]);
  useEffect(() => {
    isHandTrackingVisibleRef.current = isHandTrackingVisible;
  }, [isHandTrackingVisible]);

  // Global hotkeys: Escape closes drawer, 'o' toggles drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDrawerOpen) setIsDrawerOpen(false);
      } else if ((e.key === 'o' || e.key === 'O') && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        setIsDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen]);

  // Camera Surveillance Modal State
  const [isCamModalOpen, setIsCamModalOpen] = useState<boolean>(false);
  const [selectedCamId, setSelectedCamId] = useState<string>('blr-cam-01');
  const [selectedCamCity, setSelectedCamCity] = useState<string>('Bangalore (Bengaluru)');

  // Recon Data & Entity State
  const [targetInput, setTargetInput] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanResult, setScanResult] = useState<OsintScanResult | null>(null);
  const [threatArcs, setThreatArcs] = useState<ThreatArc[]>([]);
  const [cveAlerts, setCveAlerts] = useState<CveAlert[]>([]);
  const [selectedHub, setSelectedHub] = useState<WorldCityHub>(WORLD_HUBS[0]); // Default Bangalore
  const [hoveredHub, setHoveredHub] = useState<WorldCityHub | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [liveLog, setLiveLog] = useState<string>('3D CYBER ORB ARMED • OSINT TELEMETRY ACTIVE • ADS-B/AIS ONLINE');

  // Live Flights and Ships Telemetry Selection
  const [flights, setFlights] = useState<OsintFlight[]>([]);
  const [ships, setShips] = useState<OsintShip[]>([]);
  const [selectedFlight, setSelectedFlight] = useState<OsintFlight | null>(null);
  const [selectedShip, setSelectedShip] = useState<OsintShip | null>(null);

  // Music / Audio Reactivity State
  const [isMusicPlaying, setIsMusicPlaying] = useState<boolean>(false);
  const [audioReactiveEnabled, setAudioReactiveEnabled] = useState<boolean>(true);
  const [isAutoRotate, setIsAutoRotate] = useState<boolean>(true);

  // 3D Three.js Globe refs
  const globeContainerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const globeGroupRef = useRef<THREE.Group | null>(null);
  const cityPinsGroupRef = useRef<THREE.Group | null>(null);
  const flightsGroupRef = useRef<THREE.Group | null>(null);
  const shipsGroupRef = useRef<THREE.Group | null>(null);
  const targetPinMeshRef = useRef<THREE.Group | null>(null);
  const arcsGroupRef = useRef<THREE.Group | null>(null);
  const audioRingsGroupRef = useRef<THREE.Group | null>(null);

  // Mesh refs for animation & audio reactivity
  const audioRingWaveMeshRef = useRef<THREE.LineLoop | null>(null);
  const audioGimbalRing1Ref = useRef<THREE.Mesh | null>(null);
  const audioGimbalRing2Ref = useRef<THREE.Mesh | null>(null);
  const audioBarsGroupRef = useRef<THREE.Group | null>(null);
  const innerEnergyCoreRef = useRef<THREE.Mesh | null>(null);
  const outerAtmosphereRef = useRef<THREE.Mesh | null>(null);
  const coreSphereRef = useRef<THREE.Mesh | null>(null);
  const cloudsSphereRef = useRef<THREE.Mesh | null>(null);
  const shockwaveRingsRef = useRef<THREE.Mesh[]>([]);
  const cyberDustRef = useRef<THREE.Points | null>(null);

  // Ultron / Cypher Holographic Core Orb mesh refs
  const ultronCoreGroupRef = useRef<THREE.Group | null>(null);
  const icoBaseMeshRef = useRef<THREE.Mesh | null>(null);
  const icoWireframeMeshRef = useRef<THREE.LineSegments | null>(null);
  const vertexBeadsRef = useRef<THREE.Points | null>(null);
  const hairSpikesGroupRef = useRef<THREE.Group | null>(null);
  const emittingParticlesRef = useRef<THREE.Points | null>(null);
  const ultronRing3Ref = useRef<THREE.Mesh | null>(null);
  const lastReportedZoomRef = useRef<number>(3.4);

  // Drag, Zoom & Fly-to Refs
  const isDraggingRef = useRef(false);
  const dragDistRef = useRef(0);
  const prevPointerRef = useRef({ x: 0, y: 0 });
  const targetRotationRef = useRef({ x: 0.22, y: -2.9 }); // Initial focus facing South Asia / Bangalore
  const currentRotationRef = useRef({ x: 0.22, y: -2.9 });
  const zoomRef = useRef(3.4);
  const targetZoomRef = useRef(3.4);
  const audioLevelRef = useRef(audioLevel);
  const isAutoRotateRef = useRef(isAutoRotate);
  const cityPinMeshesRef = useRef<{ hub: WorldCityHub; mesh: THREE.Group }[]>([]);
  const flightMeshesRef = useRef<{ flight: OsintFlight; mesh: THREE.Group; trailMesh?: THREE.Line }[]>([]);
  const shipMeshesRef = useRef<{ ship: OsintShip; mesh: THREE.Group }[]>([]);

  // 2D Entity Graph Canvas Ref
  const graphCanvasRef = useRef<HTMLCanvasElement>(null);

  // Keep state & audio refs synced
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    audioLevelRef.current = audioLevel;
  }, [audioLevel]);

  // Dynamically synchronize 3D Orb gimbal rings & core materials to active theme palette
  useEffect(() => {
    const unsub = designThemeService.subscribe((preset) => {
      const accentCol = new THREE.Color(preset.accentColor);
      const secCol = new THREE.Color(preset.secondaryColor);

      if (audioRingWaveMeshRef.current) {
        (audioRingWaveMeshRef.current.material as THREE.LineBasicMaterial).color.copy(accentCol);
      }
      if (audioGimbalRing1Ref.current) {
        (audioGimbalRing1Ref.current.material as THREE.MeshBasicMaterial).color.copy(accentCol);
      }
      if (audioGimbalRing2Ref.current) {
        (audioGimbalRing2Ref.current.material as THREE.MeshBasicMaterial).color.copy(secCol);
      }
      if (ultronRing3Ref.current) {
        (ultronRing3Ref.current.material as THREE.MeshBasicMaterial).color.copy(accentCol);
      }
      if (icoWireframeMeshRef.current) {
        (icoWireframeMeshRef.current.material as THREE.LineBasicMaterial).color.copy(secCol);
      }
      if (vertexBeadsRef.current) {
        (vertexBeadsRef.current.material as THREE.PointsMaterial).color.copy(accentCol);
      }
      if (innerEnergyCoreRef.current) {
        (innerEnergyCoreRef.current.material as THREE.MeshBasicMaterial).color.copy(accentCol);
      }
    });
    return unsub;
  }, []);

  // Keep auto-rotate ref synced
  useEffect(() => {
    isAutoRotateRef.current = isAutoRotate;
  }, [isAutoRotate]);

  // Initialize Movement & OSINT Data
  useEffect(() => {
    setThreatArcs(osintService.getThreatArcs());
    setCveAlerts(osintService.getCveAlerts());
    setFlights(osintMovementService.getFlights());
    setShips(osintMovementService.getShips());

    const unsubscribe = osintMovementService.subscribe(() => {
      setFlights([...osintMovementService.getFlights()]);
      setShips([...osintMovementService.getShips()]);
    });

    const unsubOrb = orbControlService.subscribe((orbState) => {
      targetZoomRef.current = orbState.targetZoom;
      targetRotationRef.current = {
        x: orbState.targetRotationX,
        y: orbState.targetRotationY,
      };
      setIsAutoRotate(orbState.isAutoRotate);
    });

    // 🖐️ Subscribe to Real-Time Hand & Finger Tracking System
    const unsubGesture = gestureService.subscribe((res: GestureResult) => {
      setLiveGesture(res);

      // Only steer or zoom if tracking is actively enabled and HUD is open
      if (isHandTrackingActiveRef.current && isHandTrackingVisibleRef.current) {
        // Continuous 3D Orb Steering via Hand Motion & Delta
        if (res.handDelta && (Math.abs(res.handDelta.x) > 0.001 || Math.abs(res.handDelta.y) > 0.001)) {
          targetRotationRef.current.y += res.handDelta.x * 0.4;
          targetRotationRef.current.x -= res.handDelta.y * 0.4;
          targetRotationRef.current.x = Math.max(-1.25, Math.min(1.25, targetRotationRef.current.x));
        } else if (res.handPosition) {
          targetRotationRef.current.y += res.handPosition.x * 0.008;
          targetRotationRef.current.x -= res.handPosition.y * 0.008;
          targetRotationRef.current.x = Math.max(-1.25, Math.min(1.25, targetRotationRef.current.x));
        }

        // Air Pinch Zooming (deep space or earth zoom)
        if (res.isPinching) {
          targetZoomRef.current = Math.max(1.6, Math.min(5.5, targetZoomRef.current - 0.03));
        }

        // Temporal-debounced Gestures
        if (res.gesture === 'open_palm') {
          setIsAutoRotate(true);
        } else if (res.gesture === 'closed_fist') {
          setIsAutoRotate(false);
        }
      }
    });

    return () => {
      unsubscribe();
      unsubOrb();
      unsubGesture();
    };
  }, []);

  // Fly-to Coordinates animation on 3D Orb
  const flyToLatLng = useCallback((lat: number, lng: number) => {
    const rot = getRotationForLatLng(lat, lng);
    targetRotationRef.current = rot;
    targetZoomRef.current = 2.6; // Smooth zoom-in on focus
  }, []);

  // Execute Recon Scan on query
  const executeReconScan = async (query: string) => {
    if (!query.trim()) return;
    setIsScanning(true);
    setLiveLog(`INITIALIZING MULTI-VECTOR RECON MATRIX FOR: ${query.toUpperCase()}`);

    try {
      const result = await osintService.scanTarget(query);
      setScanResult(result);
      setIsScanning(false);
      setLiveLog(`RECON COMPLETED FOR ${result.query.toUpperCase()} • RISK SCORE: ${result.riskScore}/100`);

      if (result.geoIp) {
        flyToLatLng(result.geoIp.latitude, result.geoIp.longitude);
      }
    } catch (err: any) {
      setIsScanning(false);
      setLiveLog(`RECON FAILED: ${err.message || 'Unknown network error'}`);
    }
  };

  const handleSelectCity = (hub: WorldCityHub) => {
    setSelectedHub(hub);
    flyToLatLng(hub.lat, hub.lng);
    setLiveLog(`ORB TELEMETRY LOCKED: ${hub.name.toUpperCase()}, ${hub.country.toUpperCase()} • IXP: ${hub.ixpName}`);
  };

  const handleOpenCamForCity = (cityName: string, camId?: string) => {
    setSelectedCamCity(cityName);
    if (camId) setSelectedCamId(camId);
    setIsCamModalOpen(true);
    setLiveLog(`OPTICAL SURVEILLANCE FEED LAUNCHED: ${cityName.toUpperCase()}`);
  };

  const handleZoomIn = () => {
    targetZoomRef.current = Math.max(1.6, targetZoomRef.current - 0.4);
  };

  const handleZoomOut = () => {
    targetZoomRef.current = Math.min(5.5, targetZoomRef.current + 0.4);
  };

  const handleJumpToOrb = () => {
    targetZoomRef.current = 3.8;
    setLiveLog('ZOOM JUMP: RESTORED ULTRON / CYPHER QUANTUM CORE ORB');
  };

  const handleJumpToEarth = () => {
    targetZoomRef.current = 2.65;
    setLiveLog('ZOOM JUMP: 3D EARTH CONTINENTAL VIEW (PLANETARY ORBIT)');
  };

  const handleJumpToGoogleEarth = () => {
    targetZoomRef.current = 1.75;
    setLiveLog('ZOOM JUMP: PENETRATING ORB INTO GOOGLE EARTH SATELLITE RECON');
  };

  const handleResetView = () => {
    targetRotationRef.current = { x: 0.22, y: -2.9 };
    targetZoomRef.current = 3.6;
    setSelectedHub(WORLD_HUBS[0]);
    setLiveLog('3D CYBER ORB POSITION RESET TO GLOBAL EQUATORIAL MERIDIAN');
  };

  const handleToggleCyberAudio = () => {
    const isNowPlaying = cyberAudioEngine.toggleMusic();
    setIsMusicPlaying(isNowPlaying);
    if (isNowPlaying) {
      setLiveLog('CYBER AUDIO SEQUENCER: PLAYING DARK AMBIENT SYNTH • ORB RINGS REACTIVE');
    } else {
      setLiveLog('CYBER AUDIO SEQUENCER: MUTED');
    }
  };

  // =========================================================================
  // 3D GLOWING CYBERNETIC EARTH ORB (Three.js Engine)
  // =========================================================================
  useEffect(() => {
    if (viewMode !== 'globe') return;
    const container = globeContainerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, zoomRef.current);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendererRef.current = renderer;

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    const globeGroup = new THREE.Group();
    globeGroupRef.current = globeGroup;
    globeGroup.rotation.x = currentRotationRef.current.x;
    globeGroup.rotation.y = currentRotationRef.current.y;
    scene.add(globeGroup);

    const globeRadius = 1.35;

    // 1. INNER GLOWING PLASMA CORE (Gives glowing depth from within the orb)
    const energyCoreGeo = new THREE.SphereGeometry(globeRadius * 0.94, 32, 32);
    const energyCoreMat = new THREE.MeshBasicMaterial({
      color: 0xff4500,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const energyCore = new THREE.Mesh(energyCoreGeo, energyCoreMat);
    innerEnergyCoreRef.current = energyCore;
    globeGroup.add(energyCore);

    // 2. CONTINENT TEXTURED CORE SPHERE (Photorealistic Blue Marble Earth or Amber Cyber Orb)
    const earthTexture = earthModelMode === 'cyber'
      ? createOrangeContinentalTexture()
      : createPhotorealisticEarthTexture(earthModelMode === 'hybrid');
    const specularMap = createEarthSpecularMap();

    const coreSphereGeo = new THREE.SphereGeometry(globeRadius * 0.995, 64, 64);
    const coreSphereMat = new THREE.MeshStandardMaterial({
      map: earthTexture,
      roughnessMap: specularMap,
      roughness: 0.45,
      metalness: 0.15,
      emissive: earthModelMode === 'cyber' ? 0x220c02 : 0x050505,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 1.0,
    });
    const coreSphere = new THREE.Mesh(coreSphereGeo, coreSphereMat);
    coreSphereRef.current = coreSphere;
    globeGroup.add(coreSphere);

    // 2b. DYNAMIC ATMOSPHERIC CLOUD LAYER (Rotates gently over continents)
    const cloudsTexture = createEarthCloudsTexture();
    const cloudsGeo = new THREE.SphereGeometry(globeRadius * 1.008, 48, 48);
    const cloudsMat = new THREE.MeshStandardMaterial({
      map: cloudsTexture,
      transparent: true,
      opacity: earthModelMode === 'cyber' ? 0.0 : 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cloudsSphere = new THREE.Mesh(cloudsGeo, cloudsMat);
    cloudsSphereRef.current = cloudsSphere;
    globeGroup.add(cloudsSphere);

    // 3. CONTINENTAL COASTLINE VECTOR BOUNDARIES (3D Glowing Amber Lines)
    CONTINENT_POLYGONS.forEach((poly) => {
      const points = poly.coordinates.map(([lat, lng]) =>
        latLngToVector3(lat, lng, globeRadius * 1.004)
      );
      const coastGeo = new THREE.BufferGeometry().setFromPoints(points);
      const coastMat = new THREE.LineBasicMaterial({
        color: 0xff6321,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
      });
      const coastLine = new THREE.Line(coastGeo, coastMat);
      globeGroup.add(coastLine);
    });

    // 4. CONTINENTAL LANDMASS POINT CLOUD (3,600 points in fiery orange & gold)
    const { positions: landPos, colors: landCols } = generateOrangeContinentalPoints(globeRadius, 3600);
    const landPointsGeo = new THREE.BufferGeometry();
    landPointsGeo.setAttribute('position', new THREE.BufferAttribute(landPos, 3));
    landPointsGeo.setAttribute('color', new THREE.BufferAttribute(landCols, 3));

    const landPointsMat = new THREE.PointsMaterial({
      size: 0.036,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    const landPoints = new THREE.Points(landPointsGeo, landPointsMat);
    globeGroup.add(landPoints);

    // 5. HOLOGRAPHIC LATITUDE & LONGITUDE COORDINATE GRID RINGS
    const gridGroup = new THREE.Group();
    globeGroup.add(gridGroup);

    // Latitude Rings (Equator + Tropics + Arctic)
    const latAngles = [0, 23.5, -23.5, 45, -45, 66.5, -66.5];
    latAngles.forEach((latDeg) => {
      const latRad = (latDeg * Math.PI) / 180;
      const ringR = globeRadius * 1.006 * Math.cos(latRad);
      const ringY = globeRadius * 1.006 * Math.sin(latRad);
      const ringGeo = new THREE.BufferGeometry();
      const ringPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const theta = (i / 64) * Math.PI * 2;
        ringPts.push(new THREE.Vector3(Math.cos(theta) * ringR, ringY, Math.sin(theta) * ringR));
      }
      ringGeo.setFromPoints(ringPts);
      const ringMat = new THREE.LineBasicMaterial({
        color: latDeg === 0 ? 0xff6321 : 0xffaa00,
        transparent: true,
        opacity: latDeg === 0 ? 0.6 : 0.2,
        blending: THREE.AdditiveBlending,
      });
      const ringLine = new THREE.Line(ringGeo, ringMat);
      gridGroup.add(ringLine);
    });

    // Longitude Meridian Rings (0, 90, 180, 270)
    [0, 45, 90, 135, 180, 225, 270, 315].forEach((lngDeg) => {
      const lngRad = (lngDeg * Math.PI) / 180;
      const meridianPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const lat = -90 + (i / 64) * 180;
        const v = latLngToVector3(lat, lngDeg, globeRadius * 1.006);
        meridianPts.push(v);
      }
      const mGeo = new THREE.BufferGeometry().setFromPoints(meridianPts);
      const mMat = new THREE.LineBasicMaterial({
        color: lngDeg === 0 || lngDeg === 90 ? 0xff8800 : 0xff6321,
        transparent: true,
        opacity: lngDeg === 0 ? 0.5 : 0.18,
        blending: THREE.AdditiveBlending,
      });
      const mLine = new THREE.Line(mGeo, mMat);
      gridGroup.add(mLine);
    });

    // 6. ATMOSPHERIC OUTER FRESNEL GLOWING AURA (Orb Atmosphere Halo)
    const atmosphereGeo = new THREE.SphereGeometry(globeRadius * 1.075, 48, 48);
    const atmosphereMat = new THREE.MeshBasicMaterial({
      color: 0xff6321,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    });
    const atmosphereMesh = new THREE.Mesh(atmosphereGeo, atmosphereMat);
    outerAtmosphereRef.current = atmosphereMesh;
    globeGroup.add(atmosphereMesh);

    // Outer soft aura
    const outerAuraGeo = new THREE.SphereGeometry(globeRadius * 1.15, 32, 32);
    const outerAuraMat = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 0.05,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    });
    globeGroup.add(new THREE.Mesh(outerAuraGeo, outerAuraMat));

    // =========================================================================
    // 6b. ULTRON / CYPHER GEODESIC QUANTUM CORE & WIREFRAME MODIFIER
    // (Restoring the iconic Ultron holographic core around the globe)
    // =========================================================================
    const ultronGroup = new THREE.Group();
    ultronCoreGroupRef.current = ultronGroup;
    globeGroup.add(ultronGroup);

    const icoRadius = globeRadius * 1.05;
    const icoGeometry = new THREE.IcosahedronGeometry(icoRadius, 2);

    // Dark crystalline faceted outer core
    const icoBaseMat = new THREE.MeshStandardMaterial({
      color: 0x080301,
      emissive: 0xff4500,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.85,
      transparent: true,
      opacity: 0.8,
    });
    const icoBaseMesh = new THREE.Mesh(icoGeometry, icoBaseMat);
    icoBaseMeshRef.current = icoBaseMesh;
    ultronGroup.add(icoBaseMesh);

    // Glowing Geodesic Wireframe Modifier
    const wireframeGeo = new THREE.WireframeGeometry(icoGeometry);
    const wireframeMat = new THREE.LineBasicMaterial({
      color: 0xff6321,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    const icoWireframeMesh = new THREE.LineSegments(wireframeGeo, wireframeMat);
    icoWireframeMesh.scale.set(1.008, 1.008, 1.008);
    icoWireframeMeshRef.current = icoWireframeMesh;
    ultronGroup.add(icoWireframeMesh);

    // Emissive Geodesic Vertex Nodes
    const posAttr = icoGeometry.attributes.position;
    const vCount = posAttr.count;
    const vPositions = new Float32Array(vCount * 3);
    for (let i = 0; i < vCount; i++) {
      vPositions[i * 3] = posAttr.getX(i);
      vPositions[i * 3 + 1] = posAttr.getY(i);
      vPositions[i * 3 + 2] = posAttr.getZ(i);
    }
    const vPointsGeo = new THREE.BufferGeometry();
    vPointsGeo.setAttribute('position', new THREE.BufferAttribute(vPositions, 3));
    const vPointsMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.045,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    const vertexBeads = new THREE.Points(vPointsGeo, vPointsMat);
    vertexBeadsRef.current = vertexBeads;
    ultronGroup.add(vertexBeads);

    // Blender Particle System "Hair" (Vertex Normal Spikes)
    const hairSpikesGroup = new THREE.Group();
    hairSpikesGroupRef.current = hairSpikesGroup;
    const spikePositions: number[] = [];
    const baseSpikeLen = 0.35;
    for (let i = 0; i < vCount; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const normal = new THREE.Vector3(vx, vy, vz).normalize();
      const tip = normal.clone().multiplyScalar(icoRadius + baseSpikeLen);
      spikePositions.push(vx, vy, vz, tip.x, tip.y, tip.z);
    }
    const spikeGeo = new THREE.BufferGeometry();
    spikeGeo.setAttribute('position', new THREE.Float32BufferAttribute(spikePositions, 3));
    const spikeMat = new THREE.LineBasicMaterial({
      color: 0xff8833,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
    });
    const spikeLines = new THREE.LineSegments(spikeGeo, spikeMat);
    hairSpikesGroup.add(spikeLines);
    ultronGroup.add(hairSpikesGroup);

    // 1,200 Emitting Quantum Core Particles
    const qCount = 1200;
    const qPos = new Float32Array(qCount * 3);
    const qCols = new Float32Array(qCount * 3);
    for (let i = 0; i < qCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const r = globeRadius * (1.12 + Math.random() * 0.85);
      qPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      qPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      qPos[i * 3 + 2] = r * Math.cos(phi);

      const isAmber = Math.random() > 0.3;
      qCols[i * 3] = 1.0;
      qCols[i * 3 + 1] = isAmber ? 0.45 : 0.78;
      qCols[i * 3 + 2] = isAmber ? 0.12 : 0.22;
    }
    const qGeo = new THREE.BufferGeometry();
    qGeo.setAttribute('position', new THREE.BufferAttribute(qPos, 3));
    qGeo.setAttribute('color', new THREE.BufferAttribute(qCols, 3));
    const qMat = new THREE.PointsMaterial({
      size: 0.026,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
    });
    const emittingParticles = new THREE.Points(qGeo, qMat);
    emittingParticlesRef.current = emittingParticles;
    scene.add(emittingParticles);

    // 7. SWIRLING COSMIC CYBER DUST PARTICLES (600 ambient orbiting particles)
    const dustCount = 600;
    const dustPos = new Float32Array(dustCount * 3);
    const dustCols = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = globeRadius * (1.25 + Math.random() * 0.9);
      dustPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      dustPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      dustPos[i * 3 + 2] = r * Math.cos(phi);

      const isGold = Math.random() < 0.3;
      dustCols[i * 3] = isGold ? 1.0 : 1.0;
      dustCols[i * 3 + 1] = isGold ? 0.8 : 0.38;
      dustCols[i * 3 + 2] = isGold ? 0.1 : 0.12;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCols, 3));
    const dustMat = new THREE.PointsMaterial({
      size: 0.024,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    cyberDustRef.current = dustPoints;
    scene.add(dustPoints);

    // 8. WORLD PLACES & INTELLIGENCE HUBS (3D Glowing Pins)
    const cityPinsGroup = new THREE.Group();
    cityPinsGroupRef.current = cityPinsGroup;
    globeGroup.add(cityPinsGroup);

    cityPinMeshesRef.current = [];

    WORLD_HUBS.forEach((hub) => {
      const pinGroup = new THREE.Group();
      const pos = latLngToVector3(hub.lat, hub.lng, globeRadius);

      const pinColor = hub.id === selectedHub.id ? 0xffaa00 : hub.hasLiveCams ? 0x22c55e : 0xff6321;

      // Surface Anchor Radar Ring
      const ringGeo = new THREE.RingGeometry(0.025, 0.045, 16);
      const ringMat = new THREE.MeshBasicMaterial({
        color: pinColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.copy(pos);
      ringMesh.lookAt(new THREE.Vector3(0, 0, 0));
      pinGroup.add(ringMesh);

      // Vertical Telemetry Laser Needle
      const needleTop = latLngToVector3(hub.lat, hub.lng, globeRadius + 0.14);
      const needleGeo = new THREE.BufferGeometry().setFromPoints([pos, needleTop]);
      const needleMat = new THREE.LineBasicMaterial({
        color: pinColor,
        transparent: true,
        opacity: 0.85,
      });
      const needleLine = new THREE.Line(needleGeo, needleMat);
      pinGroup.add(needleLine);

      // Top Glowing Beacon Jewel
      const jewelGeo = new THREE.SphereGeometry(0.03, 8, 8);
      const jewelMat = new THREE.MeshBasicMaterial({
        color: pinColor,
      });
      const jewelMesh = new THREE.Mesh(jewelGeo, jewelMat);
      jewelMesh.position.copy(needleTop);
      (jewelMesh as any).userData = { hub };
      pinGroup.add(jewelMesh);

      cityPinsGroup.add(pinGroup);
      cityPinMeshesRef.current.push({ hub, mesh: pinGroup });
    });

    // 9. SIMULATED ADS-B FLIGHTS
    const flightsGroup = new THREE.Group();
    flightsGroupRef.current = flightsGroup;
    globeGroup.add(flightsGroup);

    flightMeshesRef.current = [];
    const activeFlights = osintMovementService.getFlights();
    activeFlights.forEach((fl) => {
      const flGroup = new THREE.Group();
      const flPos = latLngToVector3(fl.currentLat, fl.currentLng, globeRadius * 1.055);
      flGroup.position.copy(flPos);

      const jetGeo = new THREE.ConeGeometry(0.025, 0.06, 4);
      const jetMat = new THREE.MeshBasicMaterial({
        color: fl.category === 'RECON_DRONE' ? 0xff2222 : 0xffaa00,
      });
      const jetMesh = new THREE.Mesh(jetGeo, jetMat);
      jetMesh.rotation.x = Math.PI / 2;
      (jetMesh as any).userData = { flight: fl };
      flGroup.add(jetMesh);

      // Flight Trail
      const pOrig = latLngToVector3(fl.originLat, fl.originLng, globeRadius * 1.02);
      const pDest = latLngToVector3(fl.destLat, fl.destLng, globeRadius * 1.02);
      const mid = pOrig.clone().add(pDest).multiplyScalar(0.5).normalize().multiplyScalar(globeRadius * 1.07);

      const curve = new THREE.QuadraticBezierCurve3(pOrig, mid, pDest);
      const curvePts = curve.getPoints(24);
      const trailGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
      const trailMat = new THREE.LineBasicMaterial({
        color: 0xffaa00,
        transparent: true,
        opacity: 0.35,
      });
      const trailLine = new THREE.Line(trailGeo, trailMat);
      globeGroup.add(trailLine);

      flightsGroup.add(flGroup);
      flightMeshesRef.current.push({ flight: fl, mesh: flGroup, trailMesh: trailLine });
    });

    // 10. SIMULATED AIS MARITIME SHIPS
    const shipsGroup = new THREE.Group();
    shipsGroupRef.current = shipsGroup;
    globeGroup.add(shipsGroup);

    shipMeshesRef.current = [];
    const activeShips = osintMovementService.getShips();
    activeShips.forEach((sh) => {
      const shGroup = new THREE.Group();
      const shPos = latLngToVector3(sh.currentLat, sh.currentLng, globeRadius * 1.008);
      shGroup.position.copy(shPos);

      const shipGeo = new THREE.BoxGeometry(0.024, 0.012, 0.04);
      const shipMat = new THREE.MeshBasicMaterial({
        color: sh.type === 'NAVAL_DEFENSE' ? 0xef4444 : 0x00d2ff,
      });
      const shipMesh = new THREE.Mesh(shipGeo, shipMat);
      (shipMesh as any).userData = { ship: sh };
      shGroup.add(shipMesh);

      shipsGroup.add(shGroup);
      shipMeshesRef.current.push({ ship: sh, mesh: shGroup });
    });

    // 11. TARGET PIN MARKER
    const targetPinGroup = new THREE.Group();
    targetPinMeshRef.current = targetPinGroup;

    const pinLat = scanResult?.geoIp?.latitude || selectedHub.lat;
    const pinLng = scanResult?.geoIp?.longitude || selectedHub.lng;
    const pinPos = latLngToVector3(pinLat, pinLng, globeRadius);

    const targetMarkerGeo = new THREE.SphereGeometry(0.05, 16, 16);
    const targetMarkerMat = new THREE.MeshBasicMaterial({ color: 0xff6321 });
    const targetMarker = new THREE.Mesh(targetMarkerGeo, targetMarkerMat);
    targetMarker.position.copy(pinPos);
    targetPinGroup.add(targetMarker);

    const targetPulseRingGeo = new THREE.RingGeometry(0.06, 0.09, 24);
    const targetPulseRingMat = new THREE.MeshBasicMaterial({
      color: 0xff6321,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const targetPulseRing = new THREE.Mesh(targetPulseRingGeo, targetPulseRingMat);
    targetPulseRing.position.copy(pinPos);
    targetPulseRing.lookAt(new THREE.Vector3(0, 0, 0));
    targetPinGroup.add(targetPulseRing);

    globeGroup.add(targetPinGroup);

    // 12. THREAT TELEMETRY ARCS GROUP
    const arcsGroup = new THREE.Group();
    arcsGroupRef.current = arcsGroup;
    globeGroup.add(arcsGroup);

    threatArcs.forEach((arc) => {
      const p1 = latLngToVector3(arc.sourceLat, arc.sourceLng, globeRadius);
      const p2 = latLngToVector3(arc.targetLat, arc.targetLng, globeRadius);
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const dist = p1.distanceTo(p2);
      mid.normalize().multiplyScalar(globeRadius + dist * 0.45);

      const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(32));
      const arcMat = new THREE.LineBasicMaterial({
        color: arc.severity === 'critical' ? 0xff2222 : 0xff8800,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
      });
      arcsGroup.add(new THREE.Line(arcGeo, arcMat));
    });

    // 13. MUSIC-REACTING GYROSCOPIC AMBER RINGS SYSTEM
    const audioRingsGroup = new THREE.Group();
    audioRingsGroupRef.current = audioRingsGroup;
    scene.add(audioRingsGroup);

    // Dynamic Waveform Ring
    const waveSegments = 128;
    const wavePoints: THREE.Vector3[] = [];
    const baseWaveRadius = globeRadius * 1.55;

    for (let i = 0; i <= waveSegments; i++) {
      const angle = (i / waveSegments) * Math.PI * 2;
      wavePoints.push(new THREE.Vector3(Math.cos(angle) * baseWaveRadius, 0, Math.sin(angle) * baseWaveRadius));
    }

    const waveGeo = new THREE.BufferGeometry().setFromPoints(wavePoints);
    const waveMat = new THREE.LineBasicMaterial({
      color: 0xff6321,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });
    const waveLoop = new THREE.LineLoop(waveGeo, waveMat);
    waveLoop.rotation.x = Math.PI / 3.2;
    audioRingWaveMeshRef.current = waveLoop;
    audioRingsGroup.add(waveLoop);

    // Gimbal Ring 1
    const gimbal1Geo = new THREE.RingGeometry(globeRadius * 1.72, globeRadius * 1.745, 64);
    const gimbal1Mat = new THREE.MeshBasicMaterial({
      color: 0xff8800,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
    });
    const gimbal1 = new THREE.Mesh(gimbal1Geo, gimbal1Mat);
    gimbal1.rotation.x = Math.PI / 2.5;
    gimbal1.rotation.y = Math.PI / 4;
    audioGimbalRing1Ref.current = gimbal1;
    audioRingsGroup.add(gimbal1);

    // Gimbal Ring 2
    const gimbal2Geo = new THREE.RingGeometry(globeRadius * 1.9, globeRadius * 1.92, 64);
    const gimbal2Mat = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
    });
    const gimbal2 = new THREE.Mesh(gimbal2Geo, gimbal2Mat);
    gimbal2.rotation.x = -Math.PI / 3.5;
    gimbal2.rotation.z = Math.PI / 6;
    audioGimbalRing2Ref.current = gimbal2;
    audioRingsGroup.add(gimbal2);

    // Gimbal Ring 3 (Outer Horizon Ring from original Ultron Orb)
    const gimbal3Geo = new THREE.RingGeometry(globeRadius * 2.08, globeRadius * 2.105, 64);
    const gimbal3Mat = new THREE.MeshBasicMaterial({
      color: 0xff3b00,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
    });
    const gimbal3 = new THREE.Mesh(gimbal3Geo, gimbal3Mat);
    gimbal3.rotation.z = Math.PI / 3;
    gimbal3.rotation.y = -Math.PI / 4;
    ultronRing3Ref.current = gimbal3;
    audioRingsGroup.add(gimbal3);

    // Radial Audio Bars
    const audioBarsGroup = new THREE.Group();
    audioBarsGroupRef.current = audioBarsGroup;
    const barCount = 48;
    const barMeshes: THREE.Line[] = [];

    for (let i = 0; i < barCount; i++) {
      const angle = (i / barCount) * Math.PI * 2;
      const x1 = Math.cos(angle) * (globeRadius * 1.55);
      const z1 = Math.sin(angle) * (globeRadius * 1.55);
      const x2 = Math.cos(angle) * (globeRadius * 1.68);
      const z2 = Math.sin(angle) * (globeRadius * 1.68);

      const bGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x1, 0, z1),
        new THREE.Vector3(x2, 0, z2),
      ]);
      const bMat = new THREE.LineBasicMaterial({
        color: i % 4 === 0 ? 0xff2222 : 0xff6321,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
      });
      const barLine = new THREE.Line(bGeo, bMat);
      audioBarsGroup.add(barLine);
      barMeshes.push(barLine);
    }
    audioBarsGroup.rotation.x = Math.PI / 3.2;
    audioRingsGroup.add(audioBarsGroup);

    // Shockwave Rings
    shockwaveRingsRef.current = [];
    for (let s = 0; s < 2; s++) {
      const shockGeo = new THREE.RingGeometry(globeRadius * 1.55, globeRadius * 1.57, 64);
      const shockMat = new THREE.MeshBasicMaterial({
        color: 0xff6321,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
      });
      const shockMesh = new THREE.Mesh(shockGeo, shockMat);
      shockMesh.rotation.x = Math.PI / 2;
      audioRingsGroup.add(shockMesh);
      shockwaveRingsRef.current.push(shockMesh);
    }

    // 14. 3D LIGHTING (Natural Solar Key Light + Ambient Illumination + Amber Rim)
    const ambientLight = new THREE.AmbientLight(0xfff3e6, 1.2);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff8ee, 2.2);
    sunLight.position.set(5, 3.5, 5);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xff6321, 1.2);
    rimLight.position.set(-6, -3, -5);
    scene.add(rimLight);

    // Render loop
    const clock = new THREE.Clock();
    let animId: number;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Update Flights & Ships Movements
      osintMovementService.updateMovements(0.016);

      // Reposition 3D Flight Meshes
      flightMeshesRef.current.forEach((item) => {
        const p = latLngToVector3(item.flight.currentLat, item.flight.currentLng, globeRadius * 1.055);
        item.mesh.position.copy(p);
        item.mesh.lookAt(new THREE.Vector3(0, 0, 0));
      });

      // Reposition 3D Ship Meshes
      shipMeshesRef.current.forEach((item) => {
        const p = latLngToVector3(item.ship.currentLat, item.ship.currentLng, globeRadius * 1.008);
        item.mesh.position.copy(p);
        item.mesh.lookAt(new THREE.Vector3(0, 0, 0));
      });

      // Sample live audio telemetry
      const telemetry = cyberAudioEngine.getTelemetry(audioLevelRef.current);
      const liveAudio = telemetry.overallLevel;
      const liveBass = telemetry.bassLevel;

      // Inertial Drag & Auto-Rotation
      if (!isDraggingRef.current && isAutoRotateRef.current) {
        targetRotationRef.current.y += 0.0025;
      }

      currentRotationRef.current.x += (targetRotationRef.current.x - currentRotationRef.current.x) * 0.08;
      currentRotationRef.current.y += (targetRotationRef.current.y - currentRotationRef.current.y) * 0.08;

      globeGroup.rotation.x = currentRotationRef.current.x;
      globeGroup.rotation.y = currentRotationRef.current.y;

      // Orbit ambient cyber dust and swirl atmosphere clouds
      if (cyberDustRef.current) {
        cyberDustRef.current.rotation.y += 0.0008;
        cyberDustRef.current.rotation.x = Math.sin(elapsedTime * 0.2) * 0.08;
      }
      if (cloudsSphereRef.current) {
        cloudsSphereRef.current.rotation.y += 0.0004;
      }

      // Energy core pulsating breathing
      if (innerEnergyCoreRef.current) {
        const pulse = 1.0 + Math.sin(elapsedTime * 3.0) * 0.04 + liveBass * 0.12;
        innerEnergyCoreRef.current.scale.set(pulse, pulse, pulse);
      }

      // Smooth camera zoom
      zoomRef.current += (targetZoomRef.current - zoomRef.current) * 0.12;
      camera.position.z = zoomRef.current;

      // Throttle React state update for currentZoomLevel (to drive Google Earth & UI HUD smoothly)
      const roundedZoom = Number(zoomRef.current.toFixed(2));
      if (Math.abs(roundedZoom - lastReportedZoomRef.current) > 0.03) {
        lastReportedZoomRef.current = roundedZoom;
        setCurrentZoomLevel(roundedZoom);
      }

      // Penetration transition factor:
      // When zoom >= 3.2: penetration = 0.0 (Full Ultron Quantum Core Orb visible)
      // When zoom in (3.2 -> 2.3): penetration increases 0 -> 1 (rings expand, wireframe aperture dilates, Earth appears)
      // When zoom in (< 2.3 -> 1.6): Google Earth satellite view dissolves in behind the targeting reticle!
      const penetration = Math.max(0, Math.min(1.0, (3.2 - zoomRef.current) / (3.2 - 2.1)));

      // ULTRON CORE ORB DYNAMICS & APERTURE OPENING
      if (icoBaseMeshRef.current) {
        const baseOpacity = Math.max(0.0, 0.8 * (1.0 - penetration * 1.3));
        (icoBaseMeshRef.current.material as THREE.MeshStandardMaterial).opacity = baseOpacity;
        const s = 1.0 + penetration * 0.45;
        icoBaseMeshRef.current.scale.set(s, s, s);
      }
      if (icoWireframeMeshRef.current) {
        const wireOpacity = Math.max(0.0, 0.95 * (1.0 - penetration * 1.3));
        (icoWireframeMeshRef.current.material as THREE.LineBasicMaterial).opacity = wireOpacity;
        const s = 1.008 + penetration * 0.48;
        icoWireframeMeshRef.current.scale.set(s, s, s);
      }
      if (vertexBeadsRef.current) {
        const beadOpacity = Math.max(0.0, 0.95 * (1.0 - penetration * 1.3));
        (vertexBeadsRef.current.material as THREE.PointsMaterial).opacity = beadOpacity;
        const s = 1.0 + penetration * 0.45;
        vertexBeadsRef.current.scale.set(s, s, s);
      }
      if (hairSpikesGroupRef.current) {
        const spikeOpacity = Math.max(0.0, 0.7 * (1.0 - penetration * 1.3));
        const spikeMat = (hairSpikesGroupRef.current.children[0] as THREE.LineSegments)?.material as THREE.LineBasicMaterial;
        if (spikeMat) spikeMat.opacity = spikeOpacity;
        const spikeScale = (1.0 + liveAudio * 0.25 + liveBass * 0.35) * (1.0 + penetration * 0.5);
        hairSpikesGroupRef.current.scale.set(spikeScale, spikeScale, spikeScale);
      }
      if (emittingParticlesRef.current) {
        emittingParticlesRef.current.rotation.y += 0.0012;
        emittingParticlesRef.current.rotation.x = Math.sin(elapsedTime * 0.25) * 0.06;
      }
      if (audioRingsGroupRef.current) {
        // Gyro rings dilate outward like an aperture as camera approaches Earth
        const ringScale = 1.0 + penetration * 1.25;
        audioRingsGroupRef.current.scale.set(ringScale, ringScale, ringScale);
      }
      if (ultronRing3Ref.current) {
        ultronRing3Ref.current.rotation.x += 0.004;
        ultronRing3Ref.current.rotation.z -= 0.003;
      }

      // Earth Globe crossfade into Google Earth underlay when zoomed in (< 2.4 down to 1.6)
      if (coreSphereRef.current) {
        const earthOpacity = zoomRef.current < 2.4 ? Math.max(0.08, (zoomRef.current - 1.6) / (2.4 - 1.6)) : 1.0;
        (coreSphereRef.current.material as THREE.MeshStandardMaterial).opacity = earthOpacity;
      }
      if (cloudsSphereRef.current) {
        const cloudOpacity = zoomRef.current < 2.4 ? Math.max(0.0, ((zoomRef.current - 1.6) / (2.4 - 1.6)) * 0.42) : (earthModelMode === 'cyber' ? 0.0 : 0.42);
        (cloudsSphereRef.current.material as THREE.MeshStandardMaterial).opacity = cloudOpacity;
      }
      if (innerEnergyCoreRef.current) {
        const innerOpacity = zoomRef.current < 2.4 ? Math.max(0.05, ((zoomRef.current - 1.6) / (2.4 - 1.6)) * 0.55) : 0.55;
        (innerEnergyCoreRef.current.material as THREE.MeshBasicMaterial).opacity = innerOpacity;
      }
      if (outerAtmosphereRef.current) {
        const atmoOpacity = zoomRef.current < 2.4 ? Math.max(0.02, ((zoomRef.current - 1.6) / (2.4 - 1.6)) * 0.12) : 0.12;
        (outerAtmosphereRef.current.material as THREE.MeshBasicMaterial).opacity = atmoOpacity;
      }

      // Target pin radar pulse animation
      const pulseScale = 1.0 + Math.sin(elapsedTime * 4.0) * 0.35 + liveAudio * 0.5;
      targetPulseRing.scale.set(pulseScale, pulseScale, pulseScale);

      // DYNAMIC 3D ORB VOICE REACTIVITY & GIMBAL DYNAMICS (Ring functions synced to Orb)
      const curVoiceState = stateRef.current;
      const effectiveAudio = Math.max(liveAudio, audioLevelRef.current || 0);

      if (curVoiceState === 'listening') {
        // High-velocity dynamic voice dilation & acoustic harmonic resonance
        if (audioRingWaveMeshRef.current) {
          const positions = (audioRingWaveMeshRef.current.geometry.attributes.position as THREE.BufferAttribute);
          for (let i = 0; i <= waveSegments; i++) {
            const angle = (i / waveSegments) * Math.PI * 2;
            const harmonicDistort = Math.sin(angle * 8 + elapsedTime * 8) * (0.08 + effectiveAudio * 0.35);
            const r = baseWaveRadius * (1.0 + harmonicDistort + effectiveAudio * 0.28);
            positions.setXYZ(i, Math.cos(angle) * r, 0, Math.sin(angle) * r);
          }
          positions.needsUpdate = true;
          audioRingWaveMeshRef.current.rotation.y += 0.012 + effectiveAudio * 0.025;
        }

        if (audioGimbalRing1Ref.current) {
          audioGimbalRing1Ref.current.rotation.z += 0.015 + effectiveAudio * 0.04;
          audioGimbalRing1Ref.current.rotation.x += 0.008;
          const g1Scale = 1.0 + effectiveAudio * 0.35;
          audioGimbalRing1Ref.current.scale.set(g1Scale, g1Scale, g1Scale);
          (audioGimbalRing1Ref.current.material as THREE.MeshBasicMaterial).opacity = 0.5 + effectiveAudio * 0.45;
        }

        if (audioGimbalRing2Ref.current) {
          audioGimbalRing2Ref.current.rotation.y -= 0.016 + effectiveAudio * 0.035;
          audioGimbalRing2Ref.current.rotation.z += 0.006;
          const g2Scale = 1.0 + effectiveAudio * 0.30;
          audioGimbalRing2Ref.current.scale.set(g2Scale, g2Scale, g2Scale);
          (audioGimbalRing2Ref.current.material as THREE.MeshBasicMaterial).opacity = 0.45 + effectiveAudio * 0.45;
        }

        if (ultronRing3Ref.current) {
          ultronRing3Ref.current.rotation.x += 0.012;
          ultronRing3Ref.current.rotation.z -= 0.01;
          const g3Scale = 1.0 + effectiveAudio * 0.25;
          ultronRing3Ref.current.scale.set(g3Scale, g3Scale, g3Scale);
        }

        if (innerEnergyCoreRef.current) {
          const corePulse = 1.0 + Math.sin(elapsedTime * 8) * 0.08 + effectiveAudio * 0.35;
          innerEnergyCoreRef.current.scale.set(corePulse, corePulse, corePulse);
        }
      } else if (curVoiceState === 'thinking') {
        // High-speed multi-axis gyroscopic computation rotation
        if (audioGimbalRing1Ref.current) {
          audioGimbalRing1Ref.current.rotation.z += 0.045;
          audioGimbalRing1Ref.current.rotation.x += 0.025;
          (audioGimbalRing1Ref.current.material as THREE.MeshBasicMaterial).opacity = 0.75 + Math.sin(elapsedTime * 12) * 0.2;
        }
        if (audioGimbalRing2Ref.current) {
          audioGimbalRing2Ref.current.rotation.y -= 0.04;
          audioGimbalRing2Ref.current.rotation.z += 0.02;
          (audioGimbalRing2Ref.current.material as THREE.MeshBasicMaterial).opacity = 0.7 + Math.cos(elapsedTime * 10) * 0.2;
        }
        if (ultronRing3Ref.current) {
          ultronRing3Ref.current.rotation.x += 0.035;
          ultronRing3Ref.current.rotation.z -= 0.03;
        }
        if (audioRingWaveMeshRef.current) {
          audioRingWaveMeshRef.current.rotation.y += 0.03;
        }
        if (icoWireframeMeshRef.current) {
          icoWireframeMeshRef.current.rotation.y += 0.02;
        }
      } else if (curVoiceState === 'speaking') {
        // Rhythmic breathing vocal resonance
        const speakPulse = Math.sin(elapsedTime * 5.0) * 0.12;
        if (audioGimbalRing1Ref.current) {
          audioGimbalRing1Ref.current.rotation.z += 0.01;
          const s = 1.0 + speakPulse;
          audioGimbalRing1Ref.current.scale.set(s, s, s);
          (audioGimbalRing1Ref.current.material as THREE.MeshBasicMaterial).opacity = 0.55 + speakPulse * 0.2;
        }
        if (audioGimbalRing2Ref.current) {
          audioGimbalRing2Ref.current.rotation.y -= 0.008;
          const s = 1.0 + speakPulse * 0.85;
          audioGimbalRing2Ref.current.scale.set(s, s, s);
          (audioGimbalRing2Ref.current.material as THREE.MeshBasicMaterial).opacity = 0.5 + speakPulse * 0.2;
        }
        if (audioRingWaveMeshRef.current) {
          audioRingWaveMeshRef.current.rotation.y += 0.008;
        }
      } else {
        // Idle cosmic drift
        if (audioRingWaveMeshRef.current) {
          const positions = (audioRingWaveMeshRef.current.geometry.attributes.position as THREE.BufferAttribute);
          for (let i = 0; i <= waveSegments; i++) {
            const angle = (i / waveSegments) * Math.PI * 2;
            const harmonicDistort = Math.sin(angle * 6 + elapsedTime * 3) * (0.04 + liveBass * 0.15);
            const r = baseWaveRadius * (1.0 + harmonicDistort);
            positions.setXYZ(i, Math.cos(angle) * r, 0, Math.sin(angle) * r);
          }
          positions.needsUpdate = true;
          audioRingWaveMeshRef.current.rotation.y += 0.004;
        }
        if (audioGimbalRing1Ref.current) {
          audioGimbalRing1Ref.current.rotation.z += 0.004;
          audioGimbalRing1Ref.current.scale.set(1.0, 1.0, 1.0);
          (audioGimbalRing1Ref.current.material as THREE.MeshBasicMaterial).opacity = 0.4;
        }
        if (audioGimbalRing2Ref.current) {
          audioGimbalRing2Ref.current.rotation.y -= 0.005;
          audioGimbalRing2Ref.current.scale.set(1.0, 1.0, 1.0);
          (audioGimbalRing2Ref.current.material as THREE.MeshBasicMaterial).opacity = 0.35;
        }
      }

      if (audioBarsGroupRef.current) {
        audioBarsGroupRef.current.rotation.y += 0.003;
        const freqArr = telemetry.frequencyData;
        barMeshes.forEach((bar, idx) => {
          const freqVal = (freqArr[idx % freqArr.length] || 0) / 255;
          const spikeLength = 1.0 + freqVal * 0.6 + effectiveAudio * 0.4;
          bar.scale.set(spikeLength, spikeLength, spikeLength);
        });
      }

      shockwaveRingsRef.current.forEach((shock, idx) => {
        const offsetTime = elapsedTime * 0.8 + idx * 0.5;
        const phase = offsetTime % 1.0;
        const shockRadiusScale = 1.0 + phase * 0.9;
        shock.scale.set(shockRadiusScale, shockRadiusScale, shockRadiusScale);
        (shock.material as THREE.MeshBasicMaterial).opacity = (1.0 - phase) * (0.35 + liveBass * 0.5);
      });

      renderer.render(scene, camera);
    };

    animate();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newW, height: newH } = entry.contentRect;
        if (newW > 0 && newH > 0) {
          camera.aspect = newW / newH;
          camera.updateProjectionMatrix();
          renderer.setSize(newW, newH);
        }
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, [viewMode, threatArcs, scanResult, selectedHub]);

  // Dynamically update Earth Model texture (Hybrid / Satellite Blue Marble / Cyber Orb)
  useEffect(() => {
    if (!coreSphereRef.current) return;
    const newTex = earthModelMode === 'cyber'
      ? createOrangeContinentalTexture()
      : createPhotorealisticEarthTexture(earthModelMode === 'hybrid');
    (coreSphereRef.current.material as THREE.MeshStandardMaterial).map = newTex;
    (coreSphereRef.current.material as THREE.MeshStandardMaterial).emissive.setHex(
      earthModelMode === 'cyber' ? 0x220c02 : 0x050505
    );
    (coreSphereRef.current.material as THREE.MeshStandardMaterial).needsUpdate = true;

    if (cloudsSphereRef.current) {
      (cloudsSphereRef.current.material as THREE.MeshStandardMaterial).opacity =
        earthModelMode === 'cyber' ? 0.0 : 0.42;
      (cloudsSphereRef.current.material as THREE.MeshStandardMaterial).needsUpdate = true;
    }
    setLiveLog(`3D EARTH MATRIX TEXTURE UPDATED: ${earthModelMode.toUpperCase()}`);
  }, [earthModelMode]);

  // Pointer Interaction Handlers for Globe Dragging & Raycasting
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    dragDistRef.current = 0;
    prevPointerRef.current = { x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDraggingRef.current) {
      const deltaX = e.clientX - prevPointerRef.current.x;
      const deltaY = e.clientY - prevPointerRef.current.y;
      dragDistRef.current += Math.abs(deltaX) + Math.abs(deltaY);

      targetRotationRef.current.y += deltaX * 0.006;
      targetRotationRef.current.x += deltaY * 0.006;
      targetRotationRef.current.x = Math.max(-1.25, Math.min(1.25, targetRotationRef.current.x));

      prevPointerRef.current = { x: e.clientX, y: e.clientY };
    }

    // Raycasting for city marker tooltips
    if (!isDraggingRef.current && rendererRef.current && cameraRef.current && globeContainerRef.current) {
      const rect = globeContainerRef.current.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), cameraRef.current);

      const cityMeshes = cityPinMeshesRef.current.map((item) => item.mesh);
      const cityHits = raycaster.intersectObjects(cityMeshes, true);

      if (cityHits.length > 0) {
        let hubFound: WorldCityHub | null = null;
        cityHits[0].object.traverseAncestors((p) => {
          if ((p as any).userData?.hub) hubFound = (p as any).userData.hub;
        });
        if (!hubFound && (cityHits[0].object as any).userData?.hub) {
          hubFound = (cityHits[0].object as any).userData.hub;
        }

        if (hubFound) {
          setHoveredHub(hubFound);
          setHoverPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
          return;
        }
      }

      setHoveredHub(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    } catch {}

    if (dragDistRef.current < 6 && hoveredHub) {
      handleSelectCity(hoveredHub);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomDelta = e.deltaY * 0.002;
    targetZoomRef.current = Math.max(1.6, Math.min(5.5, targetZoomRef.current + zoomDelta));
  };

  // Render 2D Entity Graph View
  useEffect(() => {
    if (viewMode !== 'graph') return;
    const canvas = graphCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let t = 0;

    const render = () => {
      t += 0.02;
      const width = (canvas.width = canvas.parentElement?.clientWidth || 700);
      const height = (canvas.height = canvas.parentElement?.clientHeight || 450);

      ctx.fillStyle = '#050201';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;

      // Draw Orbit circles
      ctx.strokeStyle = 'rgba(255, 99, 33, 0.15)';
      ctx.lineWidth = 1;
      [80, 150, 220].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Center Root Node
      ctx.fillStyle = '#FF6321';
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(scanResult?.query || selectedHub.name, cx, cy + 26);

      // Branch nodes
      const nodes = [
        { label: 'DNS / MX', count: scanResult?.dnsRecords?.length || 4, col: '#ffaa00', angle: 0 },
        { label: 'IPv4 / ASN', count: 1, col: '#22c55e', angle: 1.25 },
        { label: 'Tech Stack', count: scanResult?.techStack?.length || 6, col: '#00d2ff', angle: 2.5 },
        { label: 'Threat Arcs', count: threatArcs.length, col: '#ef4444', angle: 3.75 },
        { label: 'Optical Cams', count: BANGALORE_CAMERAS.length, col: '#10b981', angle: 5.0 },
      ];

      nodes.forEach((n, idx) => {
        const curAngle = n.angle + t * 0.2;
        const nx = cx + Math.cos(curAngle) * 150;
        const ny = cy + Math.sin(curAngle) * 150;

        ctx.strokeStyle = n.col;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        ctx.fillStyle = n.col;
        ctx.beginPath();
        ctx.arc(nx, ny, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '9px monospace';
        ctx.fillText(`${n.label} (${n.count})`, nx, ny + 18);
      });

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [viewMode, scanResult, selectedHub, threatArcs]);

  return (
    <div
      id="osint-matrix-root"
      className="flex-1 w-full h-full flex flex-row overflow-hidden bg-[#030100] text-gray-200 select-none relative font-mono"
    >
      {/* ===================================================================== */}
      {/* 1. PRIMARY VIEWPORT (3D Glowing Earth Orb / Graph / Dossier)          */}
      {/* ===================================================================== */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-[#030100]">
        {/* VIEW MODE 1: 3D CYBER EARTH ORB + REAL GOOGLE EARTH UNDERLAY */}
        {/* VIEW MODE 1: 3D CYBER EARTH ORB + REAL GOOGLE EARTH SATELLITE RECON VISOR */}
        {viewMode === 'globe' && (
          <div className="flex-1 w-full h-full relative overflow-hidden bg-[#020202]">
            {/* Real Google Earth & Satellite Tactical Recon Visor (Inside UI / Penetrated or Maximized) */}
            <GoogleEarthUnderlay
              lat={selectedHub.lat}
              lng={selectedHub.lng}
              zoomLevel={currentZoomLevel}
              targetName={selectedHub.name}
              isUnderlayVisible={isTacticalVisorOpen || currentZoomLevel < 2.5}
              blendOpacity={
                isTacticalVisorOpen && currentZoomLevel >= 2.5
                  ? 1.0
                  : Math.max(0, Math.min(1.0, (2.5 - currentZoomLevel) / (2.5 - 1.6)))
              }
              earthMode={earthDisplayMode}
              onEarthModeChange={(mode) => setEarthDisplayMode(mode)}
              onSelectHub={handleSelectCity}
              onOpenCamModal={handleOpenCamForCity}
              isVisorMode={isTacticalVisorOpen && !isTacticalVisorMaximized && currentZoomLevel >= 2.5}
              onCloseVisor={() => setIsTacticalVisorOpen(false)}
              onToggleMaximize={() => setIsTacticalVisorMaximized(!isTacticalVisorMaximized)}
              isMaximized={isTacticalVisorMaximized}
            />

            {/* Three.js Holographic 3D Earth Orb Canvas (Earth Model rendered inside holographic matrix) */}
            <div
              ref={globeContainerRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onWheel={handleWheel}
              className={`absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing select-none z-10 transition-opacity ${
                currentZoomLevel < 1.75 ? 'pointer-events-none' : 'pointer-events-auto'
              }`}
            />

            {/* Live Finger & Hand Tracking HUD (Top-Left, Fully Toggleable) */}
            {isHandTrackingVisible && (
              <div className="absolute top-16 left-4 z-30 pointer-events-auto">
                <HandTrackingHud
                  isVisible={isHandTrackingVisible}
                  onClose={() => setIsHandTrackingVisible(false)}
                  isTrackingEnabled={isHandTrackingActive}
                  onToggleTracking={(val) => setIsHandTrackingActive(val)}
                  onGestureAction={(gesture, res) => {
                    if (gesture && gesture !== 'none') {
                      setLiveLog(`HAND GESTURE: ${gesture.toUpperCase()} (${(res.confidence * 100).toFixed(0)}% CONF)`);
                    }
                  }}
                />
              </div>
            )}

            {/* Top HUD: Search + Earth Inside UI Mode + Tactical Visor + Hand Tracking + Single OSINT Panel Button */}
            <div className="absolute top-3 left-4 right-4 z-20 flex items-center justify-between pointer-events-none gap-2">
              {/* Top Left: Search Command Console */}
              <div className="flex items-center gap-2 pointer-events-auto">
                {isSearchBarOpen ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (targetInput.trim()) executeReconScan(targetInput.trim());
                    }}
                    className="flex items-center bg-[#0c0603]/90 border border-[#FF6321]/50 rounded-2xl p-1.5 backdrop-blur-md shadow-2xl focus-within:border-[#FF6321] transition-all"
                  >
                    <Search className="w-4 h-4 text-[#FF6321] ml-2" />
                    <input
                      type="text"
                      value={targetInput}
                      onChange={(e) => setTargetInput(e.target.value)}
                      placeholder="Search Domain, IP, Flight, Ship..."
                      className="w-36 sm:w-56 bg-transparent px-2 py-1 text-xs font-mono text-white placeholder-white/40 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isScanning}
                      className="px-3 py-1 rounded-xl text-xs font-mono font-bold bg-[#FF6321] text-black hover:bg-[#ff8800] transition-all flex items-center gap-1 shadow-md"
                    >
                      {isScanning ? (
                        <RotateCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <span>SCAN</span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSearchBarOpen(false)}
                      className="p-1 text-white/40 hover:text-white ml-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsSearchBarOpen(true)}
                    className="p-2 rounded-xl bg-[#0c0603]/80 border border-white/15 text-white/70 hover:text-[#FF6321] hover:border-[#FF6321]/50 backdrop-blur-md transition-all shadow-lg"
                    title="Open Search Console"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Top Right: Holographic Earth Selector + Tactical Visor + Hand Tracking + OSINT PANEL */}
              <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto flex-wrap justify-end">
                {/* 🌍 3D Earth Inside UI Mode Selector */}
                <div className="hidden xl:flex items-center bg-[#0c0603]/90 p-1 rounded-xl border border-[#FF6321]/30 backdrop-blur-md text-xs font-mono">
                  <span className="text-[9px] text-[#FF6321] font-bold px-1.5 flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    EARTH:
                  </span>
                  <button
                    type="button"
                    onClick={() => setEarthModelMode('hybrid')}
                    className={`px-2 py-0.5 rounded-lg text-[9px] font-bold transition-all ${
                      earthModelMode === 'hybrid'
                        ? 'bg-[#FF6321] text-black shadow-[0_0_8px_#FF6321]'
                        : 'text-white/60 hover:text-white'
                    }`}
                    title="Real Blue Marble Earth with Clouds & Volcanic Cyber Grid inside UI"
                  >
                    Hybrid 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setEarthModelMode('satellite')}
                    className={`px-2 py-0.5 rounded-lg text-[9px] font-bold transition-all ${
                      earthModelMode === 'satellite'
                        ? 'bg-[#FF6321] text-black shadow-[0_0_8px_#FF6321]'
                        : 'text-white/60 hover:text-white'
                    }`}
                    title="Satellite Photorealistic Ocean & Continental Landmasses"
                  >
                    Satellite
                  </button>
                  <button
                    type="button"
                    onClick={() => setEarthModelMode('cyber')}
                    className={`px-2 py-0.5 rounded-lg text-[9px] font-bold transition-all ${
                      earthModelMode === 'cyber'
                        ? 'bg-[#FF6321] text-black shadow-[0_0_8px_#FF6321]'
                        : 'text-white/60 hover:text-white'
                    }`}
                    title="Cyber Volcanic Amber Vector Wireframe"
                  >
                    Cyber Orb
                  </button>
                </div>

                {/* 🛰️ Tactical Satellite Visor Button */}
                <button
                  type="button"
                  onClick={() => setIsTacticalVisorOpen(!isTacticalVisorOpen)}
                  className={`px-2.5 py-1.5 rounded-xl font-mono text-xs font-bold border transition-all flex items-center gap-1.5 shadow-lg ${
                    isTacticalVisorOpen
                      ? 'bg-blue-600/90 text-white border-blue-400 shadow-[0_0_12px_#2563eb]'
                      : 'bg-[#0c0603]/90 text-white/70 hover:text-blue-400 border-white/15 hover:border-blue-400/50'
                  }`}
                  title={isTacticalVisorOpen ? 'Close Satellite Recon Visor' : 'Open Tactical Satellite Recon Visor'}
                >
                  <Eye className="w-3.5 h-3.5 text-blue-400" />
                  <span className="hidden sm:inline">RECON VISOR</span>
                  <span className={`w-1.5 h-1.5 rounded-full ${isTacticalVisorOpen ? 'bg-cyan-400 animate-pulse' : 'bg-white/30'}`} />
                </button>

                {/* 🖐️ Toggle Hand Tracking Button */}
                <button
                  type="button"
                  onClick={() => setIsHandTrackingVisible(!isHandTrackingVisible)}
                  className={`px-2.5 py-1.5 rounded-xl font-mono text-xs font-bold border transition-all flex items-center gap-1.5 shadow-lg ${
                    isHandTrackingVisible
                      ? 'bg-[#FF6321]/20 text-[#FF6321] border-[#FF6321] shadow-[0_0_10px_#FF6321]/40'
                      : 'bg-[#0c0603]/90 text-white/60 hover:text-white border-white/15'
                  }`}
                  title={isHandTrackingVisible ? 'Hide Hand & Finger Tracking HUD' : 'Show Hand & Finger Tracking HUD'}
                >
                  <Hand className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">HAND TRACK</span>
                  <span className={`w-1.5 h-1.5 rounded-full ${isHandTrackingActive && isHandTrackingVisible ? 'bg-emerald-400 animate-pulse' : 'bg-white/30'}`} />
                </button>

                {/* 🌟 Dedicated Toggleable GOD'S EYE OPERATIONS PANEL Button */}
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(!isDrawerOpen)}
                  className={`px-3 py-1.5 rounded-xl font-mono text-xs font-bold border transition-all flex items-center gap-2 shadow-xl ${
                    isDrawerOpen
                      ? 'bg-[#FF6321] text-black border-[#FF6321] shadow-[0_0_15px_#FF6321]'
                      : 'bg-[#0c0603]/90 text-white hover:text-[#FF6321] border-[#FF6321]/60 hover:bg-[#FF6321]/20'
                  }`}
                  title={isDrawerOpen ? "Close GOD'S EYE Operations Panel (Hotkey: Esc or O)" : "Open GOD'S EYE Operations Panel (Hotkey: O)"}
                >
                  <Layers className="w-4 h-4" />
                  <span>{isDrawerOpen ? "CLOSE GOD'S EYE PANEL" : "OPEN GOD'S EYE PANEL"}</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </button>

                {/* Music / Audio Reactivity Pill */}
                <button
                  type="button"
                  onClick={handleToggleCyberAudio}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-mono border transition-all flex items-center gap-1.5 ${
                    isMusicPlaying
                      ? 'bg-[#FF6321]/20 text-[#FF6321] border-[#FF6321]'
                      : 'bg-[#0c0603]/80 text-white/50 border-white/10 hover:text-white'
                  }`}
                  title={isMusicPlaying ? 'Mute Cyber Audio' : 'Play Cyber Ambient Audio (Orb Reacts)'}
                >
                  <Music className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{isMusicPlaying ? 'AUDIO LIVE' : 'AUDIO OFF'}</span>
                </button>

                {/* View Switchers */}
                <div className="flex items-center bg-[#0c0603]/80 p-1 rounded-xl border border-white/10 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => setViewMode('globe')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition-all ${
                      viewMode === 'globe' ? 'bg-[#FF6321] text-black shadow-[0_0_10px_#FF6321]' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    <Globe className="w-3 h-3" />
                    <span className="hidden md:inline">Globe</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('graph')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition-all ${
                      viewMode === 'graph' ? 'bg-[#FF6321] text-black shadow-[0_0_10px_#FF6321]' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    <Share2 className="w-3 h-3" />
                    <span className="hidden md:inline">Graph</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('dossier')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition-all ${
                      viewMode === 'dossier' ? 'bg-[#FF6321] text-black shadow-[0_0_10px_#FF6321]' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    <Terminal className="w-3 h-3" />
                    <span className="hidden md:inline">Dossier</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('threats')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold flex items-center gap-1 transition-all ${
                      viewMode === 'threats' ? 'bg-red-500 text-black shadow-[0_0_10px_#ef4444]' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    <Shield className="w-3 h-3" />
                    <span className="hidden md:inline">Threats</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Floating Bottom Left: 3D Camera Controls & Selected Hub HUD */}
            <div className="absolute bottom-4 left-4 z-20 flex flex-col gap-2 pointer-events-auto">
              {/* Zoom Tier Quick Jump Buttons */}
              <div className="flex items-center gap-1 bg-[#0c0603]/90 border border-[#FF6321]/40 px-2 py-1.5 rounded-xl text-xs font-mono shadow-xl backdrop-blur-md">
                <span className="text-white/50 text-[10px] font-bold mr-1">ZOOM:</span>
                <button
                  type="button"
                  onClick={handleJumpToOrb}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                    currentZoomLevel >= 3.2
                      ? 'bg-[#FF6321] text-black shadow-[0_0_8px_#FF6321]'
                      : 'text-white/60 hover:text-white'
                  }`}
                  title="Outer Holographic Ultron Quantum Core Orb"
                >
                  CORE ORB
                </button>
                <button
                  type="button"
                  onClick={handleJumpToEarth}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                    currentZoomLevel < 3.2 && currentZoomLevel >= 2.3
                      ? 'bg-[#FF6321] text-black shadow-[0_0_8px_#FF6321]'
                      : 'text-white/60 hover:text-white'
                  }`}
                  title="3D Earth Planetary Orbit with Flights and Hubs"
                >
                  3D EARTH
                </button>
                <button
                  type="button"
                  onClick={handleJumpToGoogleEarth}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                    currentZoomLevel < 2.3
                      ? 'bg-emerald-400 text-black shadow-[0_0_8px_#10b981]'
                      : 'text-white/60 hover:text-white'
                  }`}
                  title="Zoom into Orb -> Reveal Google Earth Satellite Recon"
                >
                  GOOGLE EARTH
                </button>
              </div>

              <div className="flex items-center gap-1.5 bg-[#0c0603]/85 border border-white/10 p-1.5 rounded-xl backdrop-blur-md text-xs font-mono shadow-xl">
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="w-7 h-7 rounded-lg bg-[#1a0c06] hover:bg-[#FF6321]/20 text-white hover:text-[#FF6321] flex items-center justify-center border border-white/10 transition-all font-bold"
                  title="Zoom In (Penetrates Orb to Google Earth)"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="w-7 h-7 rounded-lg bg-[#1a0c06] hover:bg-[#FF6321]/20 text-white hover:text-[#FF6321] flex items-center justify-center border border-white/10 transition-all font-bold"
                  title="Zoom Out (Ultron Core Orb Orbit)"
                >
                  -
                </button>

                {/* Penetration Slider */}
                <div className="flex items-center gap-1 px-1.5">
                  <input
                    type="range"
                    min="1.6"
                    max="4.5"
                    step="0.05"
                    value={currentZoomLevel}
                    onChange={(e) => {
                      targetZoomRef.current = parseFloat(e.target.value);
                    }}
                    className="w-20 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#FF6321]"
                    title="Slide to zoom continuously between Core Orb, 3D Earth, and Google Earth"
                  />
                  <span className="text-[9px] text-[#FF6321] w-8 text-right">{currentZoomLevel.toFixed(1)}x</span>
                </div>

                <button
                  type="button"
                  onClick={handleResetView}
                  className="px-2 h-7 rounded-lg bg-[#1a0c06] hover:bg-[#FF6321]/20 text-white hover:text-[#FF6321] flex items-center gap-1 border border-white/10 text-[10px] transition-all"
                  title="Reset Orientation"
                >
                  <RotateCw className="w-3 h-3" />
                  <span>RESET</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAutoRotate(!isAutoRotate)}
                  className={`px-2 h-7 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-1 ${
                    isAutoRotate
                      ? 'bg-[#FF6321]/20 text-[#FF6321] border-[#FF6321]/40'
                      : 'bg-[#1a0c06] text-white/50 border-white/10'
                  }`}
                  title="Toggle Auto Rotation"
                >
                  <Compass className="w-3 h-3" />
                  <span>{isAutoRotate ? 'ROTATING' : 'PAUSED'}</span>
                </button>
              </div>

              {/* Selected Hub Telemetry Card */}
              <div className="p-3 rounded-xl bg-[#0c0603]/90 border border-[#FF6321]/40 backdrop-blur-md text-[11px] font-mono shadow-xl max-w-xs">
                <div className="flex items-center justify-between gap-3 text-white/50 border-b border-white/10 pb-1 mb-1.5">
                  <span className="text-[#FF6321] font-bold flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    <span>{selectedHub.name.toUpperCase()}</span>
                  </span>
                  <span className="text-emerald-400 font-bold">{selectedHub.typicalPingMs}ms</span>
                </div>
                <div className="text-[10px] text-white/70 truncate">{selectedHub.tier}</div>
                <div className="text-[10px] text-white/40 truncate">{selectedHub.ixpName}</div>
              </div>
            </div>

            {/* Hovered City Tooltip */}
            {hoveredHub && hoverPos && (
              <div
                className="absolute z-30 pointer-events-none p-2.5 rounded-xl bg-[#0c0603]/95 border border-[#FF6321] backdrop-blur-md text-[10px] font-mono shadow-2xl transition-all"
                style={{
                  left: Math.min(hoverPos.x + 12, window.innerWidth - 220),
                  top: Math.max(hoverPos.y - 50, 10),
                }}
              >
                <div className="font-bold text-[#FF6321] flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  <span>{hoveredHub.name}, {hoveredHub.country}</span>
                </div>
                <div className="text-white/70 text-[9px]">{hoveredHub.ixpName}</div>
                <div className="text-emerald-400 text-[9px]">Click to lock target on orb</div>
              </div>
            )}
          </div>
        )}

        {/* VIEW MODE 2: ENTITY ATTACK GRAPH */}
        {viewMode === 'graph' && (
          <div className="w-full h-full relative p-4 flex items-center justify-center bg-[#040201]">
            <canvas
              ref={graphCanvasRef}
              className="w-full h-full max-w-4xl max-h-[550px] rounded-2xl border border-[#FF6321]/30 bg-[#080402]/80 shadow-2xl"
            />
            <div className="absolute top-6 left-6 p-2 rounded-xl bg-black/70 border border-white/10 text-[10px] font-mono text-white/70">
              ENTITY ATTACK GRAPH • MULTI-VECTOR RECON INTELLIGENCE
            </div>
          </div>
        )}

        {/* VIEW MODE 3: TARGET DOSSIER */}
        {viewMode === 'dossier' && (
          <div className="w-full h-full overflow-y-auto p-4 md:p-6 max-w-5xl">
            <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3 mb-4">
              {[
                { id: 'dns', label: 'DNS Enumeration', icon: Server },
                { id: 'geoip', label: 'GeoIP & Network', icon: Globe },
                { id: 'headers', label: 'Security Headers', icon: Shield },
                { id: 'tech', label: 'Tech Stack Fingerprint', icon: Cpu },
                { id: 'social', label: 'Identity / Social', icon: Eye },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveDossierTab(tab.id as any)}
                    className={`px-3 py-1.5 rounded-xl font-mono text-xs flex items-center gap-1.5 transition-all ${
                      activeDossierTab === tab.id
                        ? 'bg-[#FF6321] text-black font-bold shadow-[0_0_10px_#FF6321]'
                        : 'bg-[#0c0603] text-white/70 hover:text-white border border-white/10'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab: DNS */}
            {activeDossierTab === 'dns' && (
              <div className="space-y-3 font-mono text-xs">
                <div className="text-white/50 text-[11px]">AUTHORITATIVE RESOLUTION VIA DOH CLOUDFLARE BACKBONE</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {scanResult?.dnsRecords && scanResult.dnsRecords.length > 0 ? (
                    scanResult.dnsRecords.map((rec, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-[#0c0603] border border-[#FF6321]/30 flex items-center justify-between">
                        <div>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FF6321]/20 text-[#FF6321] mr-2">
                            {rec.type}
                          </span>
                          <span className="text-white font-bold">{rec.name}</span>
                        </div>
                        <div className="text-right">
                          <div className="text-white/80 truncate max-w-[170px]">{rec.data}</div>
                          <div className="text-[10px] text-white/40">TTL: {rec.TTL}s</div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 rounded-xl bg-[#0c0603] text-white/40 col-span-2 text-center">
                      No DNS records found for target query.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab: GeoIP */}
            {activeDossierTab === 'geoip' && scanResult?.geoIp && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                <div className="p-4 rounded-xl bg-[#0c0603] border border-white/10 space-y-2">
                  <div className="text-white/40 font-bold border-b border-white/10 pb-1">INFRASTRUCTURE</div>
                  <div className="flex justify-between"><span className="text-white/50">Primary IP:</span><span className="text-[#FF6321] font-bold">{scanResult.geoIp.ip}</span></div>
                  <div className="flex justify-between"><span className="text-white/50">Autonomous System:</span><span className="text-white">{scanResult.geoIp.asn}</span></div>
                  <div className="flex justify-between"><span className="text-white/50">Organization:</span><span className="text-white">{scanResult.geoIp.org}</span></div>
                  <div className="flex justify-between"><span className="text-white/50">ISP Provider:</span><span className="text-white truncate max-w-[180px]">{scanResult.geoIp.isp}</span></div>
                </div>
                <div className="p-4 rounded-xl bg-[#0c0603] border border-white/10 space-y-2">
                  <div className="text-white/40 font-bold border-b border-white/10 pb-1">GEOGRAPHIC POSITION</div>
                  <div className="flex justify-between"><span className="text-white/50">City & Region:</span><span>{scanResult.geoIp?.city || 'Unknown'}, {scanResult.geoIp?.region || 'Global'}</span></div>
                  <div className="flex justify-between"><span className="text-white/50">Country:</span><span>{scanResult.geoIp?.country || 'Unknown'} ({scanResult.geoIp?.countryCode || 'N/A'})</span></div>
                  <div className="flex justify-between"><span className="text-white/50">Coordinates:</span><span className="text-emerald-400">{scanResult.geoIp?.latitude?.toFixed?.(4) ?? '0.0000'}, {scanResult.geoIp?.longitude?.toFixed?.(4) ?? '0.0000'}</span></div>
                  <div className="flex justify-between"><span className="text-white/50">Timezone:</span><span>{scanResult.geoIp?.timezone || 'UTC'}</span></div>
                </div>
              </div>
            )}

            {/* Tab: Security Headers */}
            {activeDossierTab === 'headers' && (
              <div className="space-y-2 font-mono text-xs">
                {scanResult?.headers.map((h, i) => (
                  <div key={i} className={`p-3 rounded-xl border flex flex-col gap-1 ${h.present ? 'bg-[#0c0603] border-emerald-500/20' : 'bg-red-950/20 border-red-500/30'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">{h.header}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${h.present ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                        {h.present ? 'CONFIGURED' : 'MISSING / EXPOSED'}
                      </span>
                    </div>
                    {h.value && <div className="text-white/60 text-[11px] truncate">{h.value}</div>}
                    <div className="text-white/40 text-[10px]">{h.recommendation}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Tab: Tech Stack */}
            {activeDossierTab === 'tech' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
                {scanResult?.techStack.map((tech, i) => (
                  <div key={i} className="p-4 rounded-xl bg-[#0c0603] border border-[#FF6321]/30 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-[#FF6321] font-bold">{tech.category}</div>
                      <div className="text-white font-bold">{tech.name}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-emerald-400 font-bold">{(tech.confidence * 100).toFixed(0)}%</div>
                      <div className="text-[10px] text-white/40">Confidence</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Tab: Social */}
            {activeDossierTab === 'social' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
                {scanResult?.socialFootprint?.map((s, i) => (
                  <div key={i} className="p-3 rounded-xl bg-[#0c0603] border border-white/10 flex items-center justify-between">
                    <span className="text-white font-bold">{s.platform}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.status === 'Found' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-white/40'}`}>
                      {s.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW MODE 4: THREAT CVE STREAM */}
        {viewMode === 'threats' && (
          <div className="w-full h-full overflow-y-auto p-4 md:p-6 max-w-5xl space-y-3 font-mono text-xs">
            <div className="text-white/50 text-[11px]">GLOBAL CVE & REAL-TIME THREAT INTEL TELEMETRY</div>
            {cveAlerts.map((cve) => (
              <div key={cve.id} className="p-4 rounded-xl bg-[#0c0603] border border-red-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 font-bold border border-red-500/30">
                      {cve.cveId}
                    </span>
                    <span className="text-white font-bold text-sm">{cve.title}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-500 text-black">
                    CVSS {cve.cvss}
                  </span>
                </div>
                <div className="text-white/70 text-[11px]">{cve.description}</div>
                <div className="flex justify-between items-center text-[10px] text-white/40 border-t border-white/10 pt-2">
                  <span>Affected: {cve.affected}</span>
                  <span className="text-emerald-400">Mitigation: {cve.mitigation}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 2. OSINT OPERATIONS PANEL DRAWER (CAMERAS, HUBS, FLIGHTS, SHIPS)     */}
      {/* ===================================================================== */}
      {isDrawerOpen && (
        <div className="w-full md:w-96 h-full bg-[#070302] border-l border-[#FF6321]/40 flex flex-col z-30 shadow-2xl animate-in slide-in-from-right duration-200">
          {/* Drawer Header */}
          <div className="p-3.5 bg-[#0c0603] border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#FF6321]" />
              <span className="font-mono text-xs font-bold tracking-wider text-white">GOD'S EYE OPERATIONS PANEL</span>
            </div>
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10"
              title="Close Panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Tab Switchers */}
          <div className="flex border-b border-white/10 bg-[#0a0502] p-1 gap-1 overflow-x-auto">
            {[
              { id: 'osint', label: 'Framework', icon: Shield },
              { id: 'cams', label: 'Cameras', icon: Camera },
              { id: 'cities', label: 'Hubs', icon: MapPin },
              { id: 'flights', label: 'Flights', icon: Plane },
              { id: 'ships', label: 'Ships', icon: Anchor },
              { id: 'search', label: 'Recon', icon: Search },
              { id: 'threats', label: 'CVEs', icon: AlertTriangle },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveDrawerTab(tab.id as DrawerTab)}
                  className={`flex-1 min-w-[50px] py-1.5 rounded-lg text-[9px] font-mono font-bold flex flex-col items-center gap-0.5 transition-all ${
                    activeDrawerTab === tab.id
                      ? 'bg-[#FF6321] text-black shadow-md'
                      : 'text-white/60 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Drawer Content Area */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 font-mono text-xs">
            {/* TAB 0: OSINT FRAMEWORK (https://osintframework.com/ Full Directory) */}
            {activeDrawerTab === 'osint' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[10px] text-white/40 font-bold border-b border-white/10 pb-1">
                  <span className="flex items-center gap-1.5 text-white">
                    <Shield className="w-3.5 h-3.5 text-[#FF6321]" />
                    GOD'S EYE INTELLIGENCE DIRECTORY
                  </span>
                  <button
                    type="button"
                    onClick={() => appLauncherService.launchBrowser('https://osintframework.com/')}
                    className="text-[#FF6321] hover:underline flex items-center gap-1 text-[9px] cursor-pointer"
                    title="Open OSINT Framework in Integrated In-App Browser"
                  >
                    <span>osintframework.com</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </button>
                </div>

                {/* Categories Accordion */}
                <div className="space-y-2">
                  {OSINT_FRAMEWORK_TREE.map((category) => (
                    <div
                      key={category.id}
                      className="rounded-xl bg-[#0c0603] border border-[#FF6321]/20 overflow-hidden"
                    >
                      <div className="p-2.5 bg-black/40 border-b border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FolderOpen className="w-3.5 h-3.5 text-[#FF6321]" />
                          <span className="font-bold text-white text-[11px]">{category.title}</span>
                        </div>
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/5 text-white/50">
                          {category.subcategories.reduce((acc, s) => acc + s.items.length, 0)} TOOLS
                        </span>
                      </div>

                      <div className="p-2 space-y-2">
                        <p className="text-[9px] text-white/50 leading-relaxed">{category.description}</p>

                        {category.subcategories.map((sub, sIdx) => (
                          <div key={sIdx} className="space-y-1">
                            <div className="text-[9px] font-bold text-[#FF6321]/90 uppercase tracking-wider">
                              ▸ {sub.name}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pl-1">
                              {sub.items.map((tool, tIdx) => (
                                <button
                                  key={tIdx}
                                  type="button"
                                  onClick={() => appLauncherService.launchBrowser(tool.url)}
                                  className="p-1.5 rounded-lg bg-white/5 hover:bg-[#FF6321]/20 border border-white/10 hover:border-[#FF6321]/50 text-white text-left flex items-center justify-between transition-all group cursor-pointer"
                                  title={`Open ${tool.name} in Integrated In-App Browser`}
                                >
                                  <div className="truncate">
                                    <div className="text-[10px] font-bold text-white group-hover:text-[#FF6321] truncate">
                                      {tool.name}
                                    </div>
                                    <div className="text-[8px] text-white/40 truncate">{tool.desc}</div>
                                  </div>
                                  <ExternalLink className="w-2.5 h-2.5 text-white/30 group-hover:text-[#FF6321] ml-1 shrink-0" />
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 1: CAMERAS & SURVEILLANCE MATRIX (BANGALORE SELECTOR) */}
            {activeDrawerTab === 'cams' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[10px] text-white/40 font-bold">
                  <span>OPTICAL SURVEILLANCE HUBS</span>
                  <span className="text-emerald-400 font-bold">{GLOBAL_CAMERAS.length} STATIONS</span>
                </div>

                {/* City Selection Pills */}
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {['Bangalore (Bengaluru)', 'London', 'Tokyo', 'New York', 'Dubai'].map((cityName) => {
                    const isCurrent = (selectedCamCity || '').toLowerCase().includes(cityName.toLowerCase().split(' ')[0]);
                    const count = GLOBAL_CAMERAS.filter((c) =>
                      c?.city && c.city.toLowerCase().includes(cityName.toLowerCase().split(' ')[0])
                    ).length;

                    return (
                      <button
                        key={cityName}
                        type="button"
                        onClick={() => setSelectedCamCity(cityName)}
                        className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border transition-all flex items-center gap-1 ${
                          isCurrent
                            ? 'bg-[#FF6321] text-black border-[#FF6321] shadow-md'
                            : 'bg-[#0c0603] text-white/70 border-white/10 hover:border-white/30'
                        }`}
                      >
                        <span>{cityName.split(' ')[0]}</span>
                        <span className={`text-[9px] px-1 rounded ${isCurrent ? 'bg-black/30 text-black' : 'bg-white/10 text-white/50'}`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Camera List for Selected City */}
                <div className="space-y-2">
                  {GLOBAL_CAMERAS.filter((c) =>
                    c?.city && c.city.toLowerCase().includes((selectedCamCity || '').toLowerCase().split(' ')[0])
                  ).map((cam) => (
                    <div
                      key={cam.id}
                      className="p-3 rounded-xl bg-[#0c0603] border border-[#FF6321]/30 hover:border-[#FF6321] transition-all space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white text-xs">{cam.locationName}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                          {cam.fps} FPS
                        </span>
                      </div>
                      <div className="text-[10px] text-white/50">{cam.area} • {cam.resolution}</div>
                      <div className="text-[9px] text-[#00d2ff]">{cam.streamType}</div>

                      <button
                        type="button"
                        onClick={() => {
                          flyToLatLng(cam.lat, cam.lng);
                          handleOpenCamForCity(cam.city, cam.id);
                        }}
                        className="w-full py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-400 border border-emerald-500/50 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all shadow-md"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>LAUNCH ACTUAL VIDEO FOOTAGE</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 2: WORLD HUBS */}
            {activeDrawerTab === 'cities' && (
              <div className="space-y-1.5">
                <div className="text-[10px] text-white/40 font-bold mb-1">
                  WORLD INTELLIGENCE HUBS ({WORLD_HUBS.length})
                </div>
                {WORLD_HUBS.map((hub) => (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => handleSelectCity(hub)}
                    className={`w-full p-2.5 rounded-xl text-left border transition-all flex items-center justify-between ${
                      hub.id === selectedHub.id
                        ? 'bg-[#FF6321]/20 border-[#FF6321] text-white'
                        : 'bg-[#0c0603] border-white/5 text-white/70 hover:bg-white/5'
                    }`}
                  >
                    <div>
                      <div className="font-bold text-white flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#FF6321]" />
                        <span>{hub.name}</span>
                        {hub.hasLiveCams && (
                          <span className="text-[9px] px-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            {hub.camCount || 1} CAMS
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-white/40 truncate max-w-[180px]">{hub.ixpName}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-emerald-400 font-bold">{hub.typicalPingMs}ms</div>
                      <div className="text-[9px] text-white/40">{hub.country}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* TAB 3: ADS-B FLIGHTS */}
            {activeDrawerTab === 'flights' && (
              <div className="space-y-2">
                <div className="text-[10px] text-white/40 font-bold mb-1">
                  LIVE ADS-B AIRCRAFT TRACKER ({flights.length} ACTIVE)
                </div>
                {flights.map((fl) => (
                  <div
                    key={fl.id}
                    onClick={() => {
                      setSelectedFlight(fl);
                      flyToLatLng(fl.currentLat, fl.currentLng);
                    }}
                    className="p-2.5 rounded-xl bg-[#0c0603] border border-white/10 hover:border-[#FF6321] cursor-pointer transition-all space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[#FF6321] font-bold flex items-center gap-1">
                        <Plane className="w-3 h-3" />
                        <span>{fl.callsign}</span>
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-white font-bold">
                        {fl.aircraftType.split(' ')[0]}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-white/70">
                      <span>{fl.originIata} ({fl.originCity}) → {fl.destIata} ({fl.destCity})</span>
                    </div>
                    <div className="flex justify-between text-[10px] text-white/40 border-t border-white/5 pt-1">
                      <span>Alt: {fl.altitudeFt} ft</span>
                      <span>Speed: {fl.speedKts} kts</span>
                      <span>Squawk: {fl.squawk}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 4: AIS MARITIME SHIPS */}
            {activeDrawerTab === 'ships' && (
              <div className="space-y-2">
                <div className="text-[10px] text-white/40 font-bold mb-1">
                  LIVE AIS MARITIME VESSEL TRACKER ({ships.length} ACTIVE)
                </div>
                {ships.map((sh) => (
                  <div
                    key={sh.id}
                    onClick={() => {
                      setSelectedShip(sh);
                      flyToLatLng(sh.currentLat, sh.currentLng);
                    }}
                    className="p-2.5 rounded-xl bg-[#0c0603] border border-white/10 hover:border-[#00d2ff] cursor-pointer transition-all space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[#00d2ff] font-bold flex items-center gap-1">
                        <Anchor className="w-3 h-3" />
                        <span>{sh.name}</span>
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-500/20 text-[#00d2ff]">
                        {sh.type}
                      </span>
                    </div>
                    <div className="text-[11px] text-white/70 truncate">{sh.originPort} → {sh.destPort}</div>
                    <div className="flex justify-between text-[10px] text-white/40 border-t border-white/5 pt-1">
                      <span>Flag: {sh.flag}</span>
                      <span>Speed: {sh.speedKnots} kts</span>
                      <span>MMSI: {sh.mmsi}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 5: RECON SUMMARY */}
            {activeDrawerTab === 'search' && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-[#0c0603] border border-[#FF6321]/30 space-y-2">
                  <div className="text-[10px] text-white/40 font-bold border-b border-white/10 pb-1">
                    TARGET RECON DOSSIER
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/50">Target:</span>
                    <span className="text-[#FF6321] font-bold truncate max-w-[170px]">{scanResult?.query || selectedHub.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/50">Risk Index:</span>
                    <span className="text-emerald-400 font-bold">{scanResult?.riskScore || 12}/100</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/50">Resolved IP:</span>
                    <span className="text-white">{scanResult?.geoIp?.ip || '104.21.55.120'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/50">Server Tech:</span>
                    <span className="text-white">{scanResult?.techStack?.[0]?.name || 'Nginx / Cloudflare'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 6: CVE ADVISORIES */}
            {activeDrawerTab === 'threats' && (
              <div className="space-y-2">
                <div className="text-[10px] text-white/40 font-bold mb-1">
                  ACTIVE GLOBAL CVE ADVISORIES
                </div>
                {cveAlerts.map((cve) => (
                  <div key={cve.id} className="p-2.5 rounded-xl bg-[#0c0603] border border-red-500/30 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-red-400 font-bold">{cve.cveId}</span>
                      <span className="px-1.5 py-0.2 rounded bg-red-500/20 text-red-400 font-bold">
                        CVSS {cve.cvss}
                      </span>
                    </div>
                    <div className="text-white/80 font-bold text-[11px] truncate">{cve.title}</div>
                    <div className="text-[10px] text-white/50 truncate">{cve.affected}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Edge Trigger for OSINT Operations Panel when closed */}
      {!isDrawerOpen && (
        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          className="absolute right-0 top-1/2 -translate-y-1/2 z-20 px-2 py-3 rounded-l-2xl bg-[#0c0603]/95 border-y border-l border-[#FF6321]/60 text-[#FF6321] hover:text-white hover:bg-[#FF6321]/20 backdrop-blur-md shadow-2xl flex flex-col items-center gap-2 group transition-all"
          title="Open GOD'S EYE Operations Panel (Press 'O')"
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span className="[writing-mode:vertical-lr] text-[9px] font-bold tracking-widest text-white/80 group-hover:text-white uppercase">
            GOD'S EYE PANEL
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        </button>
      )}

      {/* ===================================================================== */}
      {/* 3. ACTUAL REAL VIDEO SURVEILLANCE STREAM MODAL                        */}
      {/* ===================================================================== */}
      <BangaloreCamModal
        isOpen={isCamModalOpen}
        onClose={() => setIsCamModalOpen(false)}
        initialCamId={selectedCamId}
        initialCity={selectedCamCity}
      />
    </div>
  );
};
