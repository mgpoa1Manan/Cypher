/**
 * @file earth_globe_3d_sphere.tsx
 * @description Layer 2: True 3D Photorealistic Google Earth Spherical Globe.
 * Renders a true rotating 3D Earth sphere with continent biomes, ocean specular reflections,
 * atmospheric cloud layer, city night lights, 3D orbiting satellites, and spherical OSINT pins.
 * Users can freely drag and spin the 3D globe in any direction or target key world sectors.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  Globe,
  Rotate3d,
  Navigation,
  Crosshair,
  Radio,
  Zap,
  Shield,
  Eye,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  WORLD_HUBS,
  WorldCityHub,
  createPhotorealisticEarthTexture,
  createEarthCloudsTexture,
  createEarthSpecularMap,
  latLngToVector3,
} from '../services/globe_geo_data';

export interface EarthGlobe3DSphereProps {
  isVisible: boolean;
  opacity: number; // 0 to 1
  onSelectCity?: (city: WorldCityHub) => void;
  onDescendToSurface?: (cityName?: string) => void;
  targetLat?: number;
  targetLng?: number;
}

const GLOBE_RADIUS = 3.6;

export const EarthGlobe3DSphere: React.FC<EarthGlobe3DSphereProps> = ({
  isVisible,
  opacity,
  onSelectCity,
  onDescendToSurface,
  targetLat = 12.9716, // Default: Bangalore
  targetLng = 77.5946,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedHub, setSelectedHub] = useState<WorldCityHub | null>(null);
  const [currentCityName, setCurrentCityName] = useState<string>('Bangalore (Bengaluru)');
  const [isRotatingAuto, setIsRotatingAuto] = useState<boolean>(true);

  // References to three objects for smooth interactive rotation
  const sceneRef = useRef<THREE.Scene | null>(null);
  const globeGroupRef = useRef<THREE.Group | null>(null);
  const cloudsMeshRef = useRef<THREE.Mesh | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Mouse drag rotation state
  const isDraggingRef = useRef<boolean>(false);
  const prevMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rotationVelocityRef = useRef<{ x: number; y: number }>({ x: 0, y: 0.002 });

  // Rotate globe smoothly to target Lat / Lng
  const rotateToCoordinates = useCallback((lat: number, lng: number) => {
    if (!globeGroupRef.current) return;
    setIsRotatingAuto(false);
    // Lat & Lng to Euler rotation
    const targetRotY = -((lng + 90) * Math.PI) / 180;
    const targetRotX = (lat * Math.PI) / 180;

    // Smooth lerp in animation
    globeGroupRef.current.rotation.y = targetRotY;
    globeGroupRef.current.rotation.x = targetRotX;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // 1. SCENE & CAMERA
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 9.5);
    cameraRef.current = camera;

    // 2. RENDERER
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3. LIGHTING (Sunlight + Ambient Earth Glow)
    const ambientLight = new THREE.AmbientLight(0x446688, 1.2);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 2.4);
    sunLight.position.set(12, 6, 10);
    scene.add(sunLight);

    const blueRimLight = new THREE.DirectionalLight(0x00f0ff, 1.0);
    blueRimLight.position.set(-10, -5, -6);
    scene.add(blueRimLight);

    // 4. GLOBE GROUP (Contains Earth sphere, clouds, and pins)
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);
    globeGroupRef.current = globeGroup;

    // 5. PHOTOREALISTIC 3D EARTH SPHERE
    const earthGeometry = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 64);

    // Procedural textures
    const earthMap = createPhotorealisticEarthTexture(false);
    const specularMap = createEarthSpecularMap();

    const earthMaterial = new THREE.MeshPhongMaterial({
      map: earthMap,
      specularMap: specularMap,
      specular: new THREE.Color(0x3388bb),
      shininess: 25,
      bumpScale: 0.05,
    });
    const earthMesh = new THREE.Mesh(earthGeometry, earthMaterial);
    globeGroup.add(earthMesh);

    // 6. ATMOSPHERIC CLOUD LAYER (Slightly larger sphere)
    const cloudsGeometry = new THREE.SphereGeometry(GLOBE_RADIUS * 1.012, 48, 48);
    const cloudsTexture = createEarthCloudsTexture();
    const cloudsMaterial = new THREE.MeshLambertMaterial({
      map: cloudsTexture,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeometry, cloudsMaterial);
    globeGroup.add(cloudsMesh);
    cloudsMeshRef.current = cloudsMesh;

    // 7. ATMOSPHERE GLOW HALO
    const atmosphereGeometry = new THREE.SphereGeometry(GLOBE_RADIUS * 1.05, 48, 48);
    const atmosphereMaterial = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.2);
          gl_FragColor = vec4(0.0, 0.85, 1.0, 1.0) * intensity * 0.9;
        }
      `,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
    });
    const atmosphereMesh = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
    scene.add(atmosphereMesh);

    // 8. MERIDIAN COORDINATE RINGS
    const ringMat = new THREE.LineBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.15,
    });
    // Equator Ring
    const equatorGeo = new THREE.BufferGeometry();
    const equatorPts: number[] = [];
    for (let i = 0; i <= 64; i++) {
      const theta = (i / 64) * Math.PI * 2;
      equatorPts.push(
        (GLOBE_RADIUS * 1.003) * Math.cos(theta),
        0,
        (GLOBE_RADIUS * 1.003) * Math.sin(theta)
      );
    }
    equatorGeo.setAttribute('position', new THREE.Float32BufferAttribute(equatorPts, 3));
    const equatorLine = new THREE.Line(equatorGeo, ringMat);
    globeGroup.add(equatorLine);

    // 9. OSINT HUBS & CITY PINS ANCHORED ONTO SPHERE
    WORLD_HUBS.forEach((hub) => {
      const pos = latLngToVector3(hub.lat, hub.lng, GLOBE_RADIUS * 1.004);

      // Pin stem
      const stemPoints = [pos, pos.clone().multiplyScalar(1.04)];
      const stemGeo = new THREE.BufferGeometry().setFromPoints(stemPoints);
      const isBlr = hub.id === 'blr';
      const stemMat = new THREE.LineBasicMaterial({
        color: isBlr ? 0xffffff : 0x10b981,
        linewidth: 2,
      });
      const stemLine = new THREE.Line(stemGeo, stemMat);
      globeGroup.add(stemLine);

      // Glowing pin head
      const pinHeadGeo = new THREE.SphereGeometry(isBlr ? 0.07 : 0.045, 16, 16);
      const pinHeadMat = new THREE.MeshBasicMaterial({
        color: isBlr ? 0xffffff : 0x00f0ff,
      });
      const pinHead = new THREE.Mesh(pinHeadGeo, pinHeadMat);
      pinHead.position.copy(pos.clone().multiplyScalar(1.04));
      globeGroup.add(pinHead);
    });

    // 10. ORBITING MILITARY & RECON SATELLITES IN 3D
    const satelliteGroup = new THREE.Group();
    globeGroup.add(satelliteGroup);

    const orbitCount = 3;
    for (let o = 0; o < orbitCount; o++) {
      const orbitRadius = GLOBE_RADIUS * (1.25 + o * 0.15);
      const orbitGeo = new THREE.BufferGeometry();
      const orbitPts: number[] = [];
      for (let i = 0; i <= 64; i++) {
        const theta = (i / 64) * Math.PI * 2;
        orbitPts.push(
          orbitRadius * Math.cos(theta),
          orbitRadius * Math.sin(theta) * 0.35,
          orbitRadius * Math.sin(theta)
        );
      }
      orbitGeo.setAttribute('position', new THREE.Float32BufferAttribute(orbitPts, 3));
      const orbitLine = new THREE.Line(
        orbitGeo,
        new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.25 })
      );
      orbitLine.rotation.x = o * 0.6;
      orbitLine.rotation.z = o * 0.4;
      satelliteGroup.add(orbitLine);

      // Satellite mesh
      const satGeo = new THREE.BoxGeometry(0.08, 0.04, 0.08);
      const satMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
      const satMesh = new THREE.Mesh(satGeo, satMat);
      satMesh.position.set(orbitRadius, 0, 0);
      orbitLine.add(satMesh);
    }

    // Set initial view to Bangalore
    rotateToCoordinates(targetLat, targetLng);

    // 11. ANIMATION LOOP
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);

      if (globeGroupRef.current) {
        if (!isDraggingRef.current) {
          // Inertia damping
          rotationVelocityRef.current.y *= 0.96;
          rotationVelocityRef.current.x *= 0.96;

          if (isRotatingAuto && Math.abs(rotationVelocityRef.current.y) < 0.0005) {
            globeGroupRef.current.rotation.y += 0.0012; // Slow elegant cosmic spin
          } else {
            globeGroupRef.current.rotation.y += rotationVelocityRef.current.y;
            globeGroupRef.current.rotation.x += rotationVelocityRef.current.x;
          }
        }
      }

      // Rotate cloud layer slightly faster for realistic dynamic weather patterns
      if (cloudsMeshRef.current) {
        cloudsMeshRef.current.rotation.y += 0.0003;
      }

      renderer.render(scene, camera);
    };

    animate();

    // 12. WINDOW RESIZE HANDLER
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      renderer.dispose();
      earthGeometry.dispose();
      earthMaterial.dispose();
      earthMap.dispose();
      specularMap.dispose();
      cloudsGeometry.dispose();
      cloudsMaterial.dispose();
      cloudsTexture.dispose();
    };
  }, [rotateToCoordinates, targetLat, targetLng]);

  // Mouse Drag to Spin Globe
  const handleMouseDown = (e: React.MouseEvent) => {
    isDraggingRef.current = true;
    setIsRotatingAuto(false);
    prevMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current || !globeGroupRef.current) return;
    const deltaX = e.clientX - prevMouseRef.current.x;
    const deltaY = e.clientY - prevMouseRef.current.y;

    const rotSpeed = 0.005;
    globeGroupRef.current.rotation.y += deltaX * rotSpeed;
    globeGroupRef.current.rotation.x += deltaY * rotSpeed;

    rotationVelocityRef.current = {
      x: deltaY * rotSpeed * 0.4,
      y: deltaX * rotSpeed * 0.4,
    };

    prevMouseRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  // Quick Preset City Targets
  const PRESET_CITIES = [
    { name: 'Bangalore', lat: 12.9716, lng: 77.5946, hub: WORLD_HUBS[0] },
    { name: 'Tokyo', lat: 35.6762, lng: 139.6503, hub: WORLD_HUBS[4] },
    { name: 'New York', lat: 40.7128, lng: -74.0060, hub: WORLD_HUBS[7] },
    { name: 'London', lat: 51.5074, lng: -0.1278, hub: WORLD_HUBS[9] },
    { name: 'Dubai', lat: 25.2048, lng: 55.2708, hub: WORLD_HUBS[5] },
    { name: 'Singapore', lat: 1.3521, lng: 103.8198, hub: WORLD_HUBS[3] },
  ];

  if (!isVisible || opacity <= 0.02) return null;

  return (
    <div
      className="absolute inset-0 w-full h-full font-mono select-none overflow-hidden transition-opacity duration-300"
      style={{
        opacity,
        pointerEvents: opacity > 0.3 ? 'auto' : 'none',
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} className="w-full h-full absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* 1. TOP STATUS BADGE: Layer 2 Globe Status */}
      <div className="absolute top-4 left-4 z-30 flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#060b14]/90 border border-[#00f0ff]/40 backdrop-blur-xl shadow-[0_0_20px_rgba(0,240,255,0.15)] pointer-events-auto">
        <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_#10b981]" />
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white tracking-wider">
            <Globe className="w-3.5 h-3.5 text-[#00f0ff] animate-spin-slow" />
            <span>LAYER 2: LITHOSPHERE // 3D EARTH GLOBE</span>
          </div>
          <span className="text-[10px] text-white/50">
            TRUE 3D SPHERICAL PROJECTION · ORBIT ALT: 120 KM · CLICK & DRAG TO SPIN
          </span>
        </div>
      </div>

      {/* 2. QUICK CITY SECTOR SELECTOR (Top-Right Floating Bar) */}
      <div className="absolute top-4 right-4 z-30 flex items-center gap-1.5 p-1 rounded-2xl bg-[#060b14]/90 border border-white/15 backdrop-blur-xl shadow-xl pointer-events-auto text-xs">
        <span className="text-[10px] px-2 text-white/40 font-bold uppercase hidden sm:inline">SECTOR:</span>
        {PRESET_CITIES.map((c) => (
          <button
            key={c.name}
            type="button"
            onClick={() => {
              setCurrentCityName(c.name);
              setSelectedHub(c.hub || null);
              rotateToCoordinates(c.lat, c.lng);
              if (onSelectCity && c.hub) onSelectCity(c.hub);
            }}
            className={`px-2.5 py-1 rounded-xl text-[10px] font-bold transition-all cursor-pointer ${
              currentCityName.includes(c.name)
                ? 'bg-[#00f0ff] text-black shadow-[0_0_10px_#00f0ff]'
                : 'text-white/70 hover:text-white hover:bg-white/10'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* 3. ROTATION CONTROLS (Bottom-Right) */}
      <div className="absolute bottom-20 right-4 z-30 flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={() => setIsRotatingAuto(!isRotatingAuto)}
          className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 backdrop-blur-xl transition-all shadow-md cursor-pointer ${
            isRotatingAuto
              ? 'bg-[#00f0ff]/20 text-[#00f0ff] border-[#00f0ff]/50'
              : 'bg-black/70 text-white/60 border-white/20 hover:text-white'
          }`}
        >
          <Rotate3d className="w-3.5 h-3.5" />
          <span>{isRotatingAuto ? 'AUTO ROTATION' : 'MANUAL SPHERICAL ROTATION'}</span>
        </button>
      </div>

      {/* 4. SELECTED CITY TELEMETRY CARD & "DESCEND TO RADAR" BUTTON */}
      {selectedHub && (
        <div className="absolute bottom-20 left-4 max-w-sm w-full bg-[#060b14]/95 border border-white/40 rounded-2xl p-4 backdrop-blur-2xl shadow-[0_0_30px_rgba(255,255,255,0.15)] z-40 pointer-events-auto">
          <div className="flex items-center justify-between pb-2 border-b border-white/10 mb-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Crosshair className="w-4 h-4 text-white animate-pulse" />
              <span>LITHOSPHERE CITY TARGET</span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedHub(null)}
              className="text-white/40 hover:text-white text-xs p-1"
            >
              ✕
            </button>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="text-white font-bold text-sm text-white">{selectedHub.name}</div>
            <div className="text-white/70 text-[11px]">{selectedHub.tier} • {selectedHub.country}</div>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[10px] text-white/60">
              <div>LAT/LNG: <span className="text-white font-bold">{selectedHub.lat.toFixed(2)}°, {selectedHub.lng.toFixed(2)}°</span></div>
              <div>TYPICAL PING: <span className="text-emerald-400 font-bold">{selectedHub.typicalPingMs} ms</span></div>
              <div>IXP: <span className="text-white font-bold">{selectedHub.ixpName}</span></div>
              <div>STATUS: <span className="text-white font-bold">{selectedHub.status}</span></div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  if (onDescendToSurface) onDescendToSurface(selectedHub.name);
                }}
                className="w-full py-2 rounded-xl bg-[#00f0ff] hover:bg-white text-black font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>DESCEND TO SURFACE RADAR & LIVE CAMS</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
