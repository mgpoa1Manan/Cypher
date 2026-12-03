/**
 * @file holographic_orb.tsx
 * @description Optimized, High-Performance 3D Holographic Kinetic Orb with:
 * - Holographic outer shell with multi-axis coordinate grid & meridians
 * - Concentric grid panels & inner core
 * - 3D Holographic Audio Equalizer rings that react to voice amplitude
 * - Floating code snippets with pre-cached texture atlas (ultra lightweight)
 * - Kinetic debris, particle dust, and scanning rings
 * - Smooth post-processing bloom & chromatic refraction
 * - WebGL Picture-in-Picture & Camera gesture tracking
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import {
  Camera,
  ExternalLink,
  Minimize2,
  Sparkles,
  RotateCcw,
  RotateCw,
  ArrowUp,
  ArrowDown,
  Zap,
  Square,
  Play,
  Hand,
  MousePointer,
} from 'lucide-react';
import { OrbHandTracker, type TrackerStatus } from '../utils/orbHandTracker';
import { audioSynth } from '../utils/audioSynth';
import { gestureService } from '../services/gesture_service';

export type OrbThemeKey =
  | 'orange'
  | 'white'
  | 'cyan'
  | 'green'
  | 'red'
  | 'amber'
  | 'crimson'
  | 'emerald'
  | 'purple';

export interface ThemePalette {
  name: string;
  bright: number;
  mid: number;
  dim: number;
  faint: number;
  hot: number;
  hex: string;
  bgGlow: string;
}

export const THEME_PALETTES: Record<OrbThemeKey, ThemePalette> = {
  orange: {
    name: 'Orange',
    bright: 0xffa044,
    mid: 0xf97316,
    dim: 0xc2410c,
    faint: 0x431407,
    hot: 0xffedd5,
    hex: '#f97316',
    bgGlow: 'rgba(249,115,22,0.35)',
  },
  white: {
    name: 'White',
    bright: 0xffffff,
    mid: 0xf1f5f9,
    dim: 0x94a3b8,
    faint: 0x334155,
    hot: 0xffffff,
    hex: '#ffffff',
    bgGlow: 'rgba(255,255,255,0.35)',
  },
  cyan: {
    name: 'Cyan',
    bright: 0x00f0ff,
    mid: 0x00d2ff,
    dim: 0x0066cc,
    faint: 0x002255,
    hot: 0xe0f8ff,
    hex: '#00d2ff',
    bgGlow: 'rgba(0,210,255,0.35)',
  },
  green: {
    name: 'Green(Neon cyber)',
    bright: 0x39ff14,
    mid: 0x00ff88,
    dim: 0x047857,
    faint: 0x064e3b,
    hot: 0xd1fae5,
    hex: '#00ff88',
    bgGlow: 'rgba(0,255,136,0.35)',
  },
  red: {
    name: 'Red',
    bright: 0xff4d4d,
    mid: 0xef4444,
    dim: 0xb91c1c,
    faint: 0x7f1d1d,
    hot: 0xffe4e6,
    hex: '#ef4444',
    bgGlow: 'rgba(239,68,68,0.35)',
  },
  amber: {
    name: 'Orange',
    bright: 0xfbbf24,
    mid: 0xd97706,
    dim: 0xb45309,
    faint: 0x451a03,
    hot: 0xfef3c7,
    hex: '#f59e0b',
    bgGlow: 'rgba(245,158,11,0.28)',
  },
  crimson: {
    name: 'Red',
    bright: 0xff6b81,
    mid: 0xef4444,
    dim: 0xb91c1c,
    faint: 0x7f1d1d,
    hot: 0xffe4e6,
    hex: '#ef4444',
    bgGlow: 'rgba(239,68,68,0.25)',
  },
  emerald: {
    name: 'Green(Neon cyber)',
    bright: 0x61ffb5,
    mid: 0x10b981,
    dim: 0x047857,
    faint: 0x064e3b,
    hot: 0xd1fae5,
    hex: '#10b981',
    bgGlow: 'rgba(16,185,129,0.25)',
  },
  purple: {
    name: 'Arkham Violet',
    bright: 0xd8b4fe,
    mid: 0xa855f7,
    dim: 0x7e22ce,
    faint: 0x581c87,
    hot: 0xf3e8ff,
    hex: '#a855f7',
    bgGlow: 'rgba(168,85,247,0.25)',
  },
};

export interface HolographicOrbProps {
  isSpeaking?: boolean;
  isListening?: boolean;
  isThinking?: boolean;
  state?: string;
  audioLevel?: number; // 0-1
  onOrbClick?: () => void;
  theme?: OrbThemeKey;
  onThemeChange?: (theme: OrbThemeKey) => void;
  className?: string;
  zoomFactor?: number; // 0.0 (Orb) to 1.0 (Earth 3D)
  onZoomChange?: (newZoom: number) => void;
}

const HOME_POSITION = new THREE.Vector3(0, 0.5, 8.5);
const MIN_DISTANCE = 3;
const MAX_DISTANCE = 24;

interface OrbSceneApi {
  rotateBy(deltaTheta: number, deltaPhi: number): void;
  zoomBy(factor: number): void;
  zoomIn(): void;
  zoomOut(): void;
  resetView(): void;
  setVoiceState(isSpeaking: boolean, audioLevel: number): void;
  setOrbTheme(themeKey: OrbThemeKey, customHex?: string): void;
  spinOrb(deltaY: number, deltaX?: number): void;
  setSpinVelocity(vy: number, vx?: number): void;
  stopSpin(): void;
  resetOrbSpin(): void;
  toggleAutoSpin(): boolean;
  wasDrag(): boolean;
  dispose(): void;
}

function createOrbScene(container: HTMLElement, initialTheme: OrbThemeKey = 'white'): OrbSceneApi {
  const width = container.clientWidth || 600;
  const height = container.clientHeight || 500;

  let currentPalette = THEME_PALETTES[initialTheme] || THEME_PALETTES.white;

  // ——— SCENE / CAMERA / RENDERER (Optimized) ———
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 500);
  camera.position.copy(HOME_POSITION);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  // Cap device pixel ratio at 1.5 to keep GPU fillrate lightweight
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  renderer.setClearAlpha(0);

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  // ——— POST PROCESSING (Lightweight half-res bloom) ———
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  // Half-resolution bloom target gives clean glow without blowing out core colors
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(Math.floor(width * 0.5), Math.floor(height * 0.5)),
    1.1,
    0.35,
    0.45
  );
  composer.addPass(bloom);

  const chromaticShader = {
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uIntensity: { value: 0.002 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 dir = vUv - vec2(0.5);
        float d = length(dir);
        float offset = uIntensity * d;
        float flicker = 1.0 + 0.012 * sin(uTime * 24.0);
        vec4 cr = texture2D(tDiffuse, vUv + dir * offset);
        vec4 cg = texture2D(tDiffuse, vUv);
        vec4 cb = texture2D(tDiffuse, vUv - dir * offset * 0.5);
        gl_FragColor = vec4(cr.r, cg.g, cb.b, 1.0) * flicker;
      }
    `,
  };
  const chromaticPass = new ShaderPass(chromaticShader);
  composer.addPass(chromaticPass);

  // ——— CONTROLS ———
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = MIN_DISTANCE;
  controls.maxDistance = MAX_DISTANCE;
  controls.zoomSpeed = 1.3;
  controls.enablePan = false;
  controls.enableRotate = false; // Smooth direct pointer drag handles Orb rotation with inertia

  // ——— ORB ROOT ———
  const orbGroup = new THREE.Group();
  scene.add(orbGroup);

  function lineMat(color: number, opacity = 1) {
    return new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }

  // Optimized segment counts: 64 for rings gives crisp arcs without heavy vertex count
  function latRing(radius: number, lat: number, segs = 64) {
    const r = radius * Math.cos(lat);
    const y = radius * Math.sin(lat);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }

  function meridian(radius: number, lon: number, segs = 64) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segs; i++) {
      const lat = (i / segs) * Math.PI - Math.PI / 2;
      pts.push(
        new THREE.Vector3(radius * Math.cos(lat) * Math.cos(lon), radius * Math.sin(lat), radius * Math.cos(lat) * Math.sin(lon))
      );
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }

  // LAYER 1: OUTER SHELL
  const outerShell = new THREE.Group();
  const R1 = 2.0;

  for (let i = -12; i <= 12; i++) {
    const lat = (i / 12) * (Math.PI / 2) * 0.95;
    const opacity = i % 3 === 0 ? 0.5 : 0.12;
    const color = i % 3 === 0 ? currentPalette.mid : currentPalette.faint;
    outerShell.add(new THREE.Line(latRing(R1, lat, 64), lineMat(color, opacity)));
  }

  for (let i = 0; i < 20; i++) {
    const lon = (i / 20) * Math.PI * 2;
    const isMajor = i % 5 === 0;
    outerShell.add(new THREE.Line(meridian(R1, lon, 64), lineMat(isMajor ? currentPalette.mid : currentPalette.faint, isMajor ? 0.6 : 0.1)));
  }

  const CROSS_LINES = 12;
  const CROSS_SPREAD = 0.25;
  for (let i = 0; i < 4; i++) {
    const lon = (i / 4) * Math.PI * 2;
    for (let j = 0; j < CROSS_LINES; j++) {
      const t = (j / (CROSS_LINES - 1)) * 2 - 1;
      const offset = (t * CROSS_SPREAD) / 2;
      const falloff = 1 - Math.abs(t) * 0.7;
      const opacity = 0.85 * falloff;
      const color = Math.abs(t) < 0.3 ? currentPalette.bright : currentPalette.mid;
      outerShell.add(new THREE.Line(meridian(R1, lon + offset, 80), lineMat(color, opacity)));
    }
  }

  const EQ_LINES = 14;
  const EQ_SPREAD = 0.35;
  for (let j = 0; j < EQ_LINES; j++) {
    const t = (j / (EQ_LINES - 1)) * 2 - 1;
    const offset = (t * EQ_SPREAD) / 2;
    const falloff = 1 - Math.abs(t) * 0.65;
    const opacity = 0.8 * falloff;
    const color = Math.abs(t) < 0.3 ? currentPalette.bright : currentPalette.mid;
    outerShell.add(new THREE.Line(latRing(R1, offset, 80), lineMat(color, opacity)));
  }

  orbGroup.add(outerShell);

  // LAYER 2: GRID PANELS
  const panelGroup = new THREE.Group();

  function createSpherePanel(
    latCenter: number,
    lonCenter: number,
    latSpan: number,
    lonSpan: number,
    radius: number,
    divisions = 3
  ) {
    const group = new THREE.Group();
    for (let i = 0; i <= divisions; i++) {
      const lat = latCenter - latSpan / 2 + (i / divisions) * latSpan;
      const pts: THREE.Vector3[] = [];
      for (let j = 0; j <= divisions; j++) {
        const lon = lonCenter - lonSpan / 2 + (j / divisions) * lonSpan;
        pts.push(
          new THREE.Vector3(radius * Math.cos(lat) * Math.cos(lon), radius * Math.sin(lat), radius * Math.cos(lat) * Math.sin(lon))
        );
      }
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat(currentPalette.bright, 0.4)));
    }
    for (let j = 0; j <= divisions; j++) {
      const lon = lonCenter - lonSpan / 2 + (j / divisions) * lonSpan;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= divisions; i++) {
        const lat = latCenter - latSpan / 2 + (i / divisions) * latSpan;
        pts.push(
          new THREE.Vector3(radius * Math.cos(lat) * Math.cos(lon), radius * Math.sin(lat), radius * Math.cos(lat) * Math.sin(lon))
        );
      }
      group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat(currentPalette.bright, 0.4)));
    }
    return group;
  }

  const R2 = 1.7;
  const panelPositions: [number, number, number, number][] = [
    [0.3, 0.5, 0.35, 0.45],
    [-0.4, 1.8, 0.3, 0.5],
    [0.5, 3.2, 0.4, 0.4],
    [-0.2, 4.5, 0.35, 0.5],
    [0.1, 5.8, 0.3, 0.4],
  ];
  panelPositions.forEach(([lat, lon, latS, lonS]) => {
    panelGroup.add(createSpherePanel(lat, lon, latS, lonS, R2));
  });
  orbGroup.add(panelGroup);

  // LAYER 3: SECONDARY CONCENTRIC SHELL
  const shell2 = new THREE.Group();
  for (let i = -6; i <= 6; i++) {
    const lat = (i / 6) * (Math.PI / 2) * 0.9;
    shell2.add(new THREE.Line(latRing(R2, lat, 48), lineMat(i % 2 === 0 ? currentPalette.mid : currentPalette.faint, i % 2 === 0 ? 0.35 : 0.08)));
  }
  orbGroup.add(shell2);

  // LAYER 4: GLOW CORE
  const coreGroup = new THREE.Group();
  const R3 = 0.9;

  const coreSphere = new THREE.Mesh(
    new THREE.SphereGeometry(R3, 32, 32),
    new THREE.MeshBasicMaterial({ color: currentPalette.hot, transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending })
  );
  coreGroup.add(coreSphere);

  const innerCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(R3 * 0.85, 2),
    new THREE.MeshBasicMaterial({
      color: currentPalette.bright,
      wireframe: true,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
    })
  );
  coreGroup.add(innerCore);

  const icoWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(R3 * 1.15, 1),
    new THREE.MeshBasicMaterial({
      color: currentPalette.mid,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
    })
  );
  coreGroup.add(icoWire);
  orbGroup.add(coreGroup);

  // 3D HOLOGRAPHIC AUDIO EQUALIZER RINGS (48 Kinetic Bars)
  const audioEqGroup = new THREE.Group();
  const eqBarCount = 48;
  const eqRadius = R1 + 0.3;
  const eqBars: THREE.Mesh[] = [];

  for (let i = 0; i < eqBarCount; i++) {
    const angle = (i / eqBarCount) * Math.PI * 2;
    const barGeo = new THREE.BoxGeometry(0.018, 0.12, 0.018);
    barGeo.translate(0, 0.06, 0); // scale upwards from base
    const barMat = new THREE.MeshBasicMaterial({
      color: currentPalette.bright,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
    });
    const bar = new THREE.Mesh(barGeo, barMat);
    bar.position.set(eqRadius * Math.cos(angle), 0, eqRadius * Math.sin(angle));
    bar.rotation.y = -angle;
    audioEqGroup.add(bar);
    eqBars.push(bar);
  }
  orbGroup.add(audioEqGroup);

  // PRE-CACHED TEXTURE POOL FOR FLOATING TEXT (Optimized: 15 Textures instead of 770!)
  const codeSnippets = [
    '0x7F9A', 'SYS_OK', 'QUANTUM_88', 'SPECTR_OS', 'GRID_ACTIVE', 'NEURAL_LINK', 'HYPER_CORE', 'SEC_OVERRIDE',
    '3.14159', 'E_MC2', 'VECTOR_LOCK', 'STABILITY_99.8%', 'SPECTRAL_SCAN', 'FREQ_440HZ', 'ORB_ONLINE'
  ];

  const cachedTextures: THREE.CanvasTexture[] = codeSnippets.map((text) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 24;
    const ctx = c.getContext('2d')!;
    ctx.font = 'bold 12px Courier New';
    ctx.fillStyle = 'rgba(200, 230, 255, 0.75)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 64, 12);
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    return tex;
  });

  interface SpriteDrift {
    phi: number;
    theta: number;
    r: number;
    speed: number;
  }

  function scatterText(count: number, sizeFn: () => number, rFn: () => number, speedScale: [number, number]) {
    const group = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const tex = cachedTextures[i % cachedTextures.length];
      const mat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.45 + (i % 5) * 0.1,
      });
      const sp = new THREE.Sprite(mat);
      const size = sizeFn();
      sp.scale.set(size * 4.5, size * 0.8, 1);

      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      const r = rFn();
      sp.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
      sp.userData = {
        phi,
        theta,
        r,
        speed: (speedScale[0] + Math.random() * speedScale[1]) * (i % 2 === 0 ? 1 : -1),
      } satisfies SpriteDrift;
      group.add(sp);
    }
    return group;
  }

  // Lightweight particle distribution: 140 outer and 30 inner (buttery smooth 60fps)
  const textOuter = scatterText(140, () => 0.04 + Math.random() * 0.03, () => R1 + 0.03 + Math.random() * 0.08, [0.0002, 0.0008]);
  orbGroup.add(textOuter);

  const textInner = scatterText(30, () => 0.03 + Math.random() * 0.02, () => R3 + 0.02, [0.0005, 0.001]);
  orbGroup.add(textInner);

  // SHARED MATERIAL DEBRIS (Optimized: 4 materials shared across 40 debris)
  const debrisGeos = [
    new THREE.IcosahedronGeometry(0.015, 0),
    new THREE.IcosahedronGeometry(0.022, 0),
    new THREE.TetrahedronGeometry(0.018, 0),
  ];
  const sharedDebrisMats = [
    new THREE.MeshBasicMaterial({ color: currentPalette.bright, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending }),
    new THREE.MeshBasicMaterial({ color: currentPalette.mid, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending }),
    new THREE.MeshBasicMaterial({ color: currentPalette.dim, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending }),
  ];

  interface DebrisOrbit {
    orbitR: number;
    speed: number;
    tiltX: number;
    tiltZ: number;
    phase: number;
  }
  const debris: THREE.Mesh[] = [];
  for (let i = 0; i < 45; i++) {
    const geo = debrisGeos[i % debrisGeos.length];
    const mat = sharedDebrisMats[i % sharedDebrisMats.length];
    const mesh = new THREE.Mesh(geo, mat);
    const orbitR = 1.2 + (i / 45) * 3.8;
    const speed = (0.1 + (i % 5) * 0.1) * (i % 2 === 0 ? 1 : -1);
    const tiltX = ((i % 10) / 10 - 0.5) * Math.PI * 0.9;
    const tiltZ = ((i % 8) / 8 - 0.5) * Math.PI * 0.5;
    const phase = (i / 45) * Math.PI * 2;
    mesh.userData = { orbitR, speed, tiltX, tiltZ, phase } satisfies DebrisOrbit;
    debris.push(mesh);
    orbGroup.add(mesh);
  }

  // DUST PARTICLES (Optimized: 450 points)
  const dustCount = 450;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const rr = 0.5 + Math.pow(Math.random(), 0.6) * 6.5;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    dustPos[i * 3] = rr * Math.sin(phi) * Math.cos(theta);
    dustPos[i * 3 + 1] = rr * Math.cos(phi);
    dustPos[i * 3 + 2] = rr * Math.sin(phi) * Math.sin(theta);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dustPos, 3));

  const dotC = document.createElement('canvas');
  dotC.width = dotC.height = 32;
  const dCtx = dotC.getContext('2d')!;
  const g = dCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(160,220,255,0.6)');
  g.addColorStop(1, 'rgba(10,40,90,0)');
  dCtx.fillStyle = g;
  dCtx.fillRect(0, 0, 32, 32);

  const dustMat = new THREE.PointsMaterial({
    map: new THREE.CanvasTexture(dotC),
    size: 0.05,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    color: currentPalette.bright,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  orbGroup.add(dustPoints);

  // SCANNING RINGS
  function makeScanRing(radius: number, thickness = 0.015) {
    const geo = new THREE.RingGeometry(radius - thickness, radius + thickness, 64);
    const mat = new THREE.MeshBasicMaterial({
      color: currentPalette.bright,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  }

  const scanRing1 = makeScanRing(R1, 0.01);
  const scanRing2 = makeScanRing(R3, 0.008);
  orbGroup.add(scanRing1, scanRing2);

  // CAMERA CONTROLS
  const sphericalScratch = new THREE.Spherical();
  const offsetScratch = new THREE.Vector3();

  function rotateBy(deltaTheta: number, deltaPhi: number) {
    offsetScratch.copy(camera.position).sub(controls.target);
    sphericalScratch.setFromVector3(offsetScratch);
    sphericalScratch.theta -= deltaTheta;
    sphericalScratch.phi = THREE.MathUtils.clamp(sphericalScratch.phi - deltaPhi, 0.05, Math.PI - 0.05);
    sphericalScratch.makeSafe();
    offsetScratch.setFromSpherical(sphericalScratch);
    camera.position.copy(controls.target).add(offsetScratch);
    camera.lookAt(controls.target);
  }

  function zoomBy(factor: number) {
    offsetScratch.copy(camera.position).sub(controls.target);
    const dist = THREE.MathUtils.clamp(offsetScratch.length() * factor, MIN_DISTANCE, MAX_DISTANCE);
    offsetScratch.setLength(dist);
    camera.position.copy(controls.target).add(offsetScratch);
  }

  function resetView() {
    camera.position.copy(HOME_POSITION);
    controls.target.set(0, 0, 0);
    camera.lookAt(controls.target);
    controls.update();
  }

  // THEME SWITCHER
  function setOrbTheme(themeKey: OrbThemeKey, customHex?: string) {
    if (customHex && /^#[0-9A-F]{6}$/i.test(customHex)) {
      const col = new THREE.Color(customHex);
      const brightVal = col.getHex();
      const midVal = col.getHex();
      const dimVal = new THREE.Color(customHex).multiplyScalar(0.6).getHex();
      const faintVal = new THREE.Color(customHex).multiplyScalar(0.25).getHex();
      currentPalette = {
        name: 'Custom',
        bright: brightVal,
        mid: midVal,
        dim: dimVal,
        faint: faintVal,
        hot: 0xffffff,
        hex: customHex,
        bgGlow: `${customHex}66`,
      };
    } else {
      currentPalette = THEME_PALETTES[themeKey] || THEME_PALETTES.orange;
    }

    const pCol = currentPalette.bright;
    const mCol = currentPalette.mid;

    // Traverse all materials in scene
    scene.traverse((obj: any) => {
      if (obj && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat: any) => {
          if (mat && mat.color && typeof mat.color.setHex === 'function') {
            mat.color.setHex(mCol);
            mat.needsUpdate = true;
          }
        });
      }
    });

    if (coreSphere?.material) {
      coreSphere.material.color.setHex(pCol);
      coreSphere.material.needsUpdate = true;
    }
    if (innerCore?.material) {
      innerCore.material.color.setHex(pCol);
      innerCore.material.needsUpdate = true;
    }
    if (icoWire?.material) {
      icoWire.material.color.setHex(mCol);
      icoWire.material.needsUpdate = true;
    }
    if (scanRing1?.material) {
      (scanRing1.material as THREE.MeshBasicMaterial).color.setHex(pCol);
      scanRing1.material.needsUpdate = true;
    }
    eqBars.forEach((bar) => {
      if (bar?.material) {
        const barMat = bar.material as THREE.MeshBasicMaterial;
        barMat.color.setHex(pCol);
        barMat.needsUpdate = true;
      }
    });
    if (dustMat) {
      dustMat.color.setHex(pCol);
      dustMat.needsUpdate = true;
    }
    sharedDebrisMats.forEach((m) => {
      m.color.setHex(pCol);
      m.needsUpdate = true;
    });
  }

  // VOICE & KINETIC STATE
  let voiceSpeaking = false;
  let voiceLevel = 0;

  function setVoiceState(isSpeaking: boolean, audioLevel: number) {
    voiceSpeaking = isSpeaking;
    voiceLevel = audioLevel;
  }

  // MANUAL SPIN & GESTURE INERTIA STATE
  let manualSpinY = 0;
  let manualSpinX = 0;
  let manualVelocityY = 0;
  let manualVelocityX = 0;
  let autoSpinEnabled = true;
  let isPointerDown = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let dragMoved = false;

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.closest('button') ||
        target.closest('input') ||
        target.closest('select') ||
        target.closest('textarea') ||
        target.closest('a'))
    ) {
      return;
    }
    isPointerDown = true;
    dragMoved = false;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    manualVelocityY = 0;
    manualVelocityX = 0;
    container.style.cursor = 'grabbing';
    renderer.domElement.style.cursor = 'grabbing';
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!isPointerDown) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      dragMoved = true;
    }
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    const rotSpeedY = 0.009;
    const rotSpeedX = 0.007;
    manualSpinY += dx * rotSpeedY;
    manualSpinX += dy * rotSpeedX;
    manualVelocityY = dx * rotSpeedY;
    manualVelocityX = dy * rotSpeedX;
  };

  const onPointerUp = () => {
    if (isPointerDown) {
      isPointerDown = false;
      container.style.cursor = 'grab';
      renderer.domElement.style.cursor = 'grab';
    }
  };

  container.style.touchAction = 'none';
  renderer.domElement.style.touchAction = 'none';
  container.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  // ANIMATION LOOP
  const clock = new THREE.Clock();
  let rafId = 0;
  let disposed = false;

  function animate() {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const speedMult = voiceSpeaking ? 2.2 : 1.0;

    // Inertia damping and spin application
    if (!isPointerDown) {
      manualVelocityY *= 0.94;
      manualVelocityX *= 0.94;
      manualSpinY += manualVelocityY;
      manualSpinX += manualVelocityX;
      if (autoSpinEnabled && Math.abs(manualVelocityY) < 0.0003) {
        manualSpinY += 0.0012 * speedMult;
      }
    }
    manualSpinX = THREE.MathUtils.clamp(manualSpinX, -Math.PI / 2.5, Math.PI / 2.5);

    // SPECTR SPEECH PHYSICAL ORB KINETIC MOVEMENT
    if (voiceSpeaking) {
      const talkLevel = 1.0 + voiceLevel * 1.4;
      const targetY = Math.sin(t * 6.5) * 0.4 * talkLevel + Math.cos(t * 11.0) * 0.12;
      const targetX = Math.sin(t * 4.2) * 0.3 * talkLevel;
      const targetZ = Math.sin(t * 5.1) * 0.25 * talkLevel;
      const targetTiltZ = Math.sin(t * 3.8) * 0.12 * talkLevel;
      const targetTiltX = Math.cos(t * 4.4) * 0.1 * talkLevel;

      orbGroup.position.x += (targetX - orbGroup.position.x) * 0.1;
      orbGroup.position.y += (targetY - orbGroup.position.y) * 0.1;
      orbGroup.position.z += (targetZ - orbGroup.position.z) * 0.1;
      orbGroup.rotation.y = manualSpinY;
      orbGroup.rotation.x = manualSpinX + targetTiltX;
      orbGroup.rotation.z += (targetTiltZ - orbGroup.rotation.z) * 0.1;
      orbGroup.scale.set(1, 1, 1);
    } else {
      const idleY = Math.sin(t * 1.5) * 0.08;
      orbGroup.position.x += (0 - orbGroup.position.x) * 0.05;
      orbGroup.position.y += (idleY - orbGroup.position.y) * 0.05;
      orbGroup.position.z += (0 - orbGroup.position.z) * 0.05;
      orbGroup.rotation.y = manualSpinY;
      orbGroup.rotation.x = manualSpinX;
      orbGroup.rotation.z += (0 - orbGroup.rotation.z) * 0.05;
      orbGroup.scale.set(1, 1, 1);
    }

    // 3D HOLOGRAPHIC EQUALIZER BARS REACTIVITY
    audioEqGroup.rotation.y += 0.005 * speedMult;
    eqBars.forEach((bar, idx) => {
      const wave = Math.sin(t * 7.0 + idx * 0.4) * 0.5 + 0.5;
      const speechAmp = voiceSpeaking ? 0.5 + voiceLevel * 2.2 + wave * 1.2 : 0.1 + wave * 0.25;
      bar.scale.y = Math.max(0.2, speechAmp * 3.0);
      (bar.material as THREE.MeshBasicMaterial).opacity = Math.min(0.95, 0.25 + speechAmp * 0.5);
    });

    outerShell.rotation.y += 0.0015 * speedMult;
    outerShell.rotation.x = Math.sin(t * 0.08) * 0.05;

    panelGroup.rotation.y += 0.0018 * speedMult;
    panelGroup.rotation.x = Math.sin(t * 0.08 + 0.5) * 0.04;

    shell2.rotation.y -= 0.001 * speedMult;
    shell2.rotation.z = Math.sin(t * 0.12) * 0.03;

    innerCore.rotation.y -= 0.005 * speedMult;
    innerCore.rotation.z += 0.002 * speedMult;
    innerCore.rotation.x = Math.cos(t * 0.1) * 0.08;

    icoWire.rotation.x += 0.008 * speedMult;
    icoWire.rotation.y += 0.012 * speedMult;

    // CORE SURGE PULSE
    const wave3 = Math.pow(Math.max(0, Math.sin(t * 0.4)), 5);
    const wave4 = Math.pow(Math.max(0, Math.sin(t * 0.15 + 1)), 8);
    const voiceSurge = voiceSpeaking ? 0.5 + voiceLevel * 0.8 : voiceLevel * 0.4;
    const surge = wave3 * 1.5 + wave4 * 2.0 + voiceSurge;
    const coreScale = 1 + surge + Math.sin(t * (voiceSpeaking ? 8 : 5)) * 0.05;
    coreSphere.scale.setScalar(coreScale);

    // DEBRIS UPDATE
    debris.forEach((d) => {
      const u = d.userData as DebrisOrbit;
      const a = t * u.speed * speedMult + u.phase;
      d.position.set(
        u.orbitR * Math.cos(a) * Math.cos(u.tiltX),
        u.orbitR * Math.sin(u.tiltX) * Math.sin(a * 0.8) + Math.sin(a * 0.3 + u.tiltZ) * 0.2,
        u.orbitR * Math.sin(a) * Math.cos(u.tiltZ)
      );
    });

    const scanY1 = Math.sin(t * 0.8) * R1;
    scanRing1.position.y = scanY1;
    const scanS1 = Math.sqrt(Math.max(0, R1 * R1 - scanY1 * scanY1)) / R1;
    scanRing1.scale.set(scanS1, scanS1, 1);
    (scanRing1.material as THREE.MeshBasicMaterial).opacity = 0.2 * scanS1;

    dustPoints.rotation.y += 0.0002;

    bloom.strength = (voiceSpeaking ? 2.0 : 1.5) + Math.sin(t * 0.8) * 0.25 + voiceLevel * 0.4;
    chromaticPass.uniforms.uTime.value = t;

    controls.update();
    composer.render();
  }

  function handleResize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloom.setSize(Math.floor(w * 0.5), Math.floor(h * 0.5));
  }

  const resizeObserver = new ResizeObserver(() => handleResize());
  resizeObserver.observe(container);

  animate();

  function dispose() {
    disposed = true;
    resizeObserver.disconnect();
    cancelAnimationFrame(rafId);
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    controls.dispose();
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        const anyMat = mat as THREE.Material & { map?: THREE.Texture };
        anyMat.map?.dispose();
        mat.dispose();
      }
    });
    cachedTextures.forEach((tex) => tex.dispose());
    composer.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  }

  return {
    rotateBy,
    zoomBy,
    zoomIn: () => zoomBy(0.65),
    zoomOut: () => zoomBy(1.55),
    resetView,
    setVoiceState,
    setOrbTheme,
    spinOrb: (deltaY: number, deltaX: number = 0) => {
      manualSpinY += deltaY;
      manualSpinX += deltaX;
      manualVelocityY = deltaY;
      manualVelocityX = deltaX;
    },
    setSpinVelocity: (vy: number, vx: number = 0) => {
      manualVelocityY = vy;
      manualVelocityX = vx;
    },
    stopSpin: () => {
      manualVelocityY = 0;
      manualVelocityX = 0;
    },
    resetOrbSpin: () => {
      manualSpinY = 0;
      manualSpinX = 0;
      manualVelocityY = 0;
      manualVelocityX = 0;
    },
    toggleAutoSpin: () => {
      autoSpinEnabled = !autoSpinEnabled;
      return autoSpinEnabled;
    },
    wasDrag: () => dragMoved,
    dispose,
  };
}

type CameraState = 'off' | 'starting' | 'on' | 'error';

const MODE_LABEL: Record<TrackerStatus['mode'], string> = {
  idle: 'STANDBY',
  spin: 'SPIN',
  zoom: 'ZOOM',
};

export const HolographicOrb: React.FC<HolographicOrbProps> = ({
  isSpeaking,
  isListening,
  isThinking,
  state,
  audioLevel = 0,
  onOrbClick,
  theme = 'white',
  onThemeChange,
  className = '',
  zoomFactor = 0,
  onZoomChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<OrbSceneApi | null>(null);
  const trackerRef = useRef<OrbHandTracker | null>(null);

  const [activeTheme, setActiveTheme] = useState<OrbThemeKey>(theme);
  const [camera, setCamera] = useState<CameraState>('off');
  const [status, setStatus] = useState<TrackerStatus>({ hands: 0, mode: 'idle' });
  const [error, setError] = useState<string | null>(null);

  const pipVideoRef = useRef<HTMLVideoElement>(null);
  const [isPipActive, setIsPipActive] = useState(false);
  const [isFloatingOverlay, setIsFloatingOverlay] = useState(false);
  const [isGesturesOpen, setIsGesturesOpen] = useState(false);

  // Wheel zoom handler to drive zoomFactor towards 3D Earth
  const handleWheel = (e: React.WheelEvent) => {
    if (!onZoomChange) return;
    if (e.deltaY < 0) {
      // Zoom in towards 3D Earth
      onZoomChange(Math.min(1.0, zoomFactor + 0.15));
    } else if (e.deltaY > 0 && zoomFactor > 0) {
      // Zoom out towards normal orb
      onZoomChange(Math.max(0.0, zoomFactor - 0.15));
    }
  };

  const toggleNativePip = async () => {
    audioSynth.playClick();
    const canvas = containerRef.current?.querySelector('canvas');
    if (!canvas || !pipVideoRef.current) return;

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPipActive(false);
      } else {
        const stream = (canvas as any).captureStream ? (canvas as any).captureStream(30) : null;
        if (!stream) {
          setError('PiP stream unsupported in this browser.');
          return;
        }
        pipVideoRef.current.srcObject = stream;
        await pipVideoRef.current.play();
        await pipVideoRef.current.requestPictureInPicture();
        setIsPipActive(true);
      }
    } catch (err: any) {
      console.warn('PiP launch notice:', err);
      setError('PiP permission denied or unsupported.');
    }
  };

  useEffect(() => {
    const handlePipLeave = () => setIsPipActive(false);
    const v = pipVideoRef.current;
    if (v) v.addEventListener('leavepictureinpicture', handlePipLeave);
    return () => {
      if (v) v.removeEventListener('leavepictureinpicture', handlePipLeave);
    };
  }, []);

  useEffect(() => {
    setActiveTheme(theme);
    sceneRef.current?.setOrbTheme(theme);
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const scene = createOrbScene(container, activeTheme);
    sceneRef.current = scene;
    return () => {
      trackerRef.current?.stop();
      trackerRef.current = null;
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleCanvasClick = () => {
    if (sceneRef.current?.wasDrag()) {
      return;
    }
    audioSynth.playClick();
    if (onOrbClick) onOrbClick();
  };

  useEffect(() => {
    sceneRef.current?.setVoiceState(Boolean(isSpeaking || state === 'speaking'), audioLevel);
  }, [isSpeaking, state, audioLevel]);

  const stopGestures = useCallback(() => {
    trackerRef.current?.stop();
    trackerRef.current = null;
    setCamera('off');
    setStatus({ hands: 0, mode: 'idle' });
  }, []);

  const startGestures = useCallback(async () => {
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!video || !overlay || trackerRef.current) return;

    setCamera('starting');
    setError(null);

    const tracker = new OrbHandTracker(video, overlay, {
      onRotate: (dt, dp) => {
        sceneRef.current?.spinOrb(-dt * 1.5, dp * 1.2);
        sceneRef.current?.rotateBy(dt * 0.4, dp * 0.4);
      },
      onZoom: (factor) => sceneRef.current?.zoomBy(factor),
      onStatus: setStatus,
    });
    trackerRef.current = tracker;

    try {
      await tracker.start();
      setCamera('on');
    } catch (err) {
      trackerRef.current = null;
      tracker.stop();
      setCamera('error');
      setError(err instanceof DOMException && err.name === 'NotAllowedError' ? 'CAMERA DENIED' : 'GESTURE INIT FAILED');
    }
  }, []);

  // Listen to gesture service for hand tracking events
  useEffect(() => {
    const unsubscribe = gestureService.addListener((res) => {
      if (res.handDelta && (Math.abs(res.handDelta.x) > 0.001 || Math.abs(res.handDelta.y) > 0.001)) {
        sceneRef.current?.spinOrb(-res.handDelta.x * 2.8, res.handDelta.y * 2.2);
      }
    });

    const handleWindowSpin = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) {
        sceneRef.current?.spinOrb(detail.deltaX || 0.12, detail.deltaY || 0);
      }
    };

    const handleWindowTheme = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (typeof detail === 'string') {
        if (detail.startsWith('#')) {
          sceneRef.current?.setOrbTheme(activeTheme, detail);
        } else if (THEME_PALETTES[detail as OrbThemeKey]) {
          setActiveTheme(detail as OrbThemeKey);
          sceneRef.current?.setOrbTheme(detail as OrbThemeKey);
        }
      }
    };

    window.addEventListener('cypher-orb-manual-spin', handleWindowSpin);
    window.addEventListener('cypher-orb-theme-change', handleWindowTheme);

    return () => {
      gestureService.removeListener(unsubscribe);
      window.removeEventListener('cypher-orb-manual-spin', handleWindowSpin);
      window.removeEventListener('cypher-orb-theme-change', handleWindowTheme);
    };
  }, [activeTheme]);

  // Sync incoming theme prop directly to 3D scene and activeTheme
  useEffect(() => {
    if (theme && THEME_PALETTES[theme]) {
      setActiveTheme(theme);
      sceneRef.current?.setOrbTheme(theme);
    }
  }, [theme]);

  const [autoSpin, setAutoSpin] = useState(true);

  const handleManualSpinLeft = () => {
    audioSynth.playClick();
    sceneRef.current?.spinOrb(-0.12, 0);
  };
  const handleManualSpinRight = () => {
    audioSynth.playClick();
    sceneRef.current?.spinOrb(0.12, 0);
  };
  const handleManualTiltUp = () => {
    audioSynth.playClick();
    sceneRef.current?.spinOrb(0, -0.08);
  };
  const handleManualTiltDown = () => {
    audioSynth.playClick();
    sceneRef.current?.spinOrb(0, 0.08);
  };
  const handleTurboSpin = () => {
    audioSynth.playClick();
    sceneRef.current?.setSpinVelocity(0.12, 0);
  };
  const handleStopSpin = () => {
    audioSynth.playClick();
    sceneRef.current?.stopSpin();
  };
  const handleToggleAutoSpin = () => {
    audioSynth.playClick();
    if (sceneRef.current) {
      const next = sceneRef.current.toggleAutoSpin();
      setAutoSpin(next);
    }
  };

  const toggleGestures = useCallback(() => {
    if (trackerRef.current) stopGestures();
    else void startGestures();
  }, [startGestures, stopGestures]);

  const changeTheme = (newTheme: OrbThemeKey) => {
    audioSynth.playClick();
    setActiveTheme(newTheme);
    sceneRef.current?.setOrbTheme(newTheme);
    if (onThemeChange) onThemeChange(newTheme);
  };

  const cameraOn = camera === 'on';
  const palette = THEME_PALETTES[activeTheme] || THEME_PALETTES.amber;

  // Smooth cinematic zoom: Orb scales up into the camera and stays visible until crossing the 100% threshold
  const orbScale = 1 + zoomFactor * 2.2;
  const orbOpacity = zoomFactor > 0.88 ? Math.max(0, (1 - zoomFactor) / 0.12) : 1.0;

  return (
    <div
      onWheel={handleWheel}
      className={`select-none transition-all duration-200 ${
        isFloatingOverlay
          ? 'fixed bottom-6 right-6 z-50 w-72 h-72 sm:w-88 sm:h-88 rounded-2xl bg-transparent border-0 shadow-2xl backdrop-blur-none pointer-events-auto'
          : `relative w-full h-full overflow-hidden ${className}`
      }`}
      style={{
        transform: `scale(${orbScale})`,
        opacity: orbOpacity,
        pointerEvents: zoomFactor >= 1.0 ? 'none' : 'auto',
      }}
    >
      {/* Hidden Video element for Canvas stream -> Native OS Picture-in-Picture */}
      <video ref={pipVideoRef} muted playsInline className="hidden" />

      {/* Three.js 3D WebGL canvas */}
      <div
        ref={containerRef}
        className="w-full h-full absolute inset-0 z-0 cursor-grab active:cursor-grabbing bg-transparent pointer-events-auto"
        onClick={handleCanvasClick}
      />

      {/* Floating Overlay Controls & Drag Bar */}
      {isFloatingOverlay && (
        <div className="absolute top-2 right-2 z-30 flex items-center gap-1.5 bg-black/85 border border-stone-800 rounded-full px-2 py-1 backdrop-blur-md">
          <span className="text-[9px] font-mono font-bold text-orange-300 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-orange-400 animate-pulse" /> TRANSPARENT ORB
          </span>
          <button
            onClick={() => setIsFloatingOverlay(false)}
            className="p-1 rounded-full hover:bg-stone-800 text-stone-300 transition cursor-pointer"
            title="Dock back to workspace"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Discrete Toggle for Gestures / Themes (Hidden by default to keep UI pure) */}
      <div className="absolute top-3 left-3 z-20 pointer-events-auto flex flex-col gap-1.5">
        {!isGesturesOpen ? (
          <button
            type="button"
            onClick={() => setIsGesturesOpen(true)}
            className="p-1.5 rounded-xl bg-black/40 hover:bg-black/80 border border-white/10 hover:border-orange-500/40 text-white/30 hover:text-orange-400 transition-all backdrop-blur-sm shadow-md"
            title="Toggle Hand Gestures & Orb Themes"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        ) : (
          <div
            className={`relative w-48 sm:w-60 rounded-2xl border transition-all duration-300 bg-black/85 backdrop-blur-2xl p-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.95)] flex flex-col font-mono text-xs ${
              cameraOn ? 'border-orange-400/60 shadow-[0_0_20px_rgba(249,115,22,0.3)]' : 'border-orange-500/25'
            }`}
          >
            <div className="flex items-center justify-between border-b border-orange-500/20 pb-1.5 mb-1.5">
              <div className="flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-orange-400 animate-pulse" />
                <span className="text-[10px] text-orange-300 font-bold uppercase tracking-wider">GESTURES</span>
              </div>
              <div className="flex items-center gap-1">
                {/* Close Gestures Panel */}
                <button
                  type="button"
                  onClick={() => setIsGesturesOpen(false)}
                  className="p-1 text-white/40 hover:text-white rounded"
                  title="Close gestures panel"
                >
                  <span className="text-xs">✕</span>
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {/* Native OS Picture-in-Picture Button */}
              <button
                type="button"
                onClick={toggleNativePip}
                className={`p-1.5 text-[9px] border rounded-lg transition font-bold cursor-pointer flex items-center gap-1 ${
                  isPipActive
                    ? 'bg-orange-950 border-orange-400 text-orange-200 shadow-[0_0_10px_rgba(249,115,22,0.4)]'
                    : 'bg-stone-900/80 hover:bg-stone-800 border-stone-800 text-stone-300'
                }`}
                title="Launch Native Floating Picture-in-Picture Window"
              >
                <ExternalLink className="w-3 h-3 text-orange-400" />
                <span>PiP</span>
              </button>

              <button
                type="button"
                onClick={toggleGestures}
                disabled={camera === 'starting'}
                className="px-2 py-1 text-[9px] bg-orange-950/90 hover:bg-orange-900 border border-orange-400/60 text-orange-300 rounded-lg transition font-bold cursor-pointer shadow-sm disabled:opacity-50"
              >
                {camera === 'starting' ? '...' : cameraOn ? 'STOP' : 'CAM'}
              </button>
            </div>

            <div className={`relative w-full rounded-xl overflow-hidden bg-black/70 border border-stone-800 ${cameraOn ? 'block' : 'hidden'}`} style={{ aspectRatio: '4 / 3' }}>
            <video ref={videoRef} muted playsInline className="w-full h-full object-cover" style={{ transform: 'scaleX(-1)' }} />
            <canvas ref={overlayRef} width={208} height={156} className="absolute inset-0 w-full h-full" />
          </div>

          <div className="mt-1.5 text-[9px] text-stone-400 leading-relaxed flex items-center justify-between">
            {cameraOn ? (
              <span className="text-orange-300 font-bold">
                {status.hands > 0 ? `${status.hands} HAND${status.hands > 1 ? 'S' : ''} · ${MODE_LABEL[status.mode]}` : 'SHOW HANDS'}
              </span>
            ) : error ? (
              <span className="text-red-400 font-bold">{error}</span>
            ) : (
              <span>
                <span className="text-orange-300 font-semibold">CLICK</span> interact · <span className="text-orange-300 font-semibold">DRAG</span> spin
              </span>
            )}
          </div>

          {/* Theme Palette Dots */}
          <div className="flex items-center justify-between gap-1 pt-2 mt-1.5 border-t border-white/10">
            {(['orange', 'white', 'cyan', 'green', 'red'] as OrbThemeKey[]).map((tKey) => (
              <button
                key={tKey}
                type="button"
                onClick={() => changeTheme(tKey)}
                className={`w-4 h-4 rounded-full transition-transform border ${
                  activeTheme === tKey ? 'scale-125 border-white shadow-md' : 'border-transparent opacity-60 hover:opacity-100'
                }`}
                style={{ backgroundColor: THEME_PALETTES[tKey].hex }}
                title={THEME_PALETTES[tKey].name}
              />
            ))}
          </div>

          {/* Manual Spin Quick Controller */}
          <div className="mt-2 pt-2 border-t border-orange-500/20 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[10px] text-stone-400">
              <span className="flex items-center gap-1">
                <MousePointer className="w-3 h-3 text-orange-400" />
                MANUAL CONTROL
              </span>
              <button
                type="button"
                onClick={handleToggleAutoSpin}
                className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                  autoSpin ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40' : 'bg-stone-800 text-stone-400'
                }`}
                title="Toggle continuous auto-rotation"
              >
                {autoSpin ? 'AUTO: ON' : 'AUTO: OFF'}
              </button>
            </div>

            {/* Spin Buttons Grid */}
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={handleManualSpinLeft}
                className="p-1.5 rounded-lg bg-black/60 hover:bg-orange-500/20 border border-orange-500/25 text-orange-300 flex items-center justify-center transition active:scale-90"
                title="Spin Left (Click or Drag mouse on orb)"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleManualSpinRight}
                className="p-1.5 rounded-lg bg-black/60 hover:bg-orange-500/20 border border-orange-500/25 text-orange-300 flex items-center justify-center transition active:scale-90"
                title="Spin Right (Click or Drag mouse on orb)"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleManualTiltUp}
                className="p-1.5 rounded-lg bg-black/60 hover:bg-orange-500/20 border border-orange-500/25 text-orange-300 flex items-center justify-center transition active:scale-90"
                title="Tilt Up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleManualTiltDown}
                className="p-1.5 rounded-lg bg-black/60 hover:bg-orange-500/20 border border-orange-500/25 text-orange-300 flex items-center justify-center transition active:scale-90"
                title="Tilt Down"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={handleTurboSpin}
                className="py-1 px-2 rounded-lg bg-amber-950/70 hover:bg-amber-600 hover:text-black border border-amber-500/40 text-amber-200 text-[10px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
                title="Turbo Spin Burst"
              >
                <Zap className="w-3 h-3 text-amber-400" />
                <span>TURBO</span>
              </button>
              <button
                type="button"
                onClick={handleStopSpin}
                className="py-1 px-2 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 text-[10px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
                title="Halt Orb Rotation"
              >
                <Square className="w-3 h-3" />
                <span>STOP</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>


  </div>
  );
};
