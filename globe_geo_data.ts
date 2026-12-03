/**
 * @file globe_geo_data.ts
 * @description Geographic continent vector boundaries, landmass sampling,
 * and major world cities / intelligence hubs with Bangalore highlighted.
 */

import * as THREE from 'three';

export interface WorldCityHub {
  id: string;
  name: string;
  country: string;
  continent: string;
  lat: number;
  lng: number;
  tier: 'Cyber & AI Capital' | 'Tier 1 Internet Exchange' | 'Global Cloud Nexus' | 'Subsea Cable Landing' | 'Financial & Defense Ops';
  ixpName: string;
  targetDomain: string;
  typicalPingMs: number;
  hasLiveCams?: boolean;
  camCount?: number;
  status: 'OPTIMAL' | 'CONGESTED' | 'ELEVATED_THREAT';
}

/**
 * World Intelligence Hubs with Bangalore prominently featured
 */
export const WORLD_HUBS: WorldCityHub[] = [
  // India & South Asia
  {
    id: 'blr',
    name: 'Bangalore (Bengaluru)',
    country: 'India',
    continent: 'Asia',
    lat: 12.9716,
    lng: 77.5946,
    tier: 'Cyber & AI Capital',
    ixpName: 'NIXI Bangalore & DE-CIX Silicon Valley of India',
    targetDomain: 'isro.gov.in',
    typicalPingMs: 4,
    hasLiveCams: true,
    camCount: 5,
    status: 'OPTIMAL',
  },
  {
    id: 'bom',
    name: 'Mumbai',
    country: 'India',
    continent: 'Asia',
    lat: 19.0760,
    lng: 72.8777,
    tier: 'Subsea Cable Landing',
    ixpName: 'Extreme IX & NIXI Mumbai Subsea Gateway',
    targetDomain: 'iitb.ac.in',
    typicalPingMs: 16,
    status: 'OPTIMAL',
  },
  {
    id: 'del',
    name: 'New Delhi',
    country: 'India',
    continent: 'Asia',
    lat: 28.6139,
    lng: 77.2090,
    tier: 'Financial & Defense Ops',
    ixpName: 'NIXI Northern Exchange & NIC Hub',
    targetDomain: 'nic.in',
    typicalPingMs: 18,
    status: 'OPTIMAL',
  },
  {
    id: 'sin',
    name: 'Singapore',
    country: 'Singapore',
    continent: 'Asia',
    lat: 1.3521,
    lng: 103.8198,
    tier: 'Tier 1 Internet Exchange',
    ixpName: 'SGIX & Equinix SG1 Gateway',
    targetDomain: 'gov.sg',
    typicalPingMs: 24,
    status: 'OPTIMAL',
  },
  {
    id: 'tyo',
    name: 'Tokyo',
    country: 'Japan',
    continent: 'Asia',
    lat: 35.6762,
    lng: 139.6503,
    tier: 'Tier 1 Internet Exchange',
    ixpName: 'JPIX & BBIX Tokyo Otemachi',
    targetDomain: 'nic.ad.jp',
    typicalPingMs: 38,
    status: 'OPTIMAL',
  },
  {
    id: 'dxb',
    name: 'Dubai',
    country: 'UAE',
    continent: 'Asia',
    lat: 25.2048,
    lng: 55.2708,
    tier: 'Subsea Cable Landing',
    ixpName: 'UAE-IX datamena MENA Hub',
    targetDomain: 'etisalat.ae',
    typicalPingMs: 28,
    status: 'OPTIMAL',
  },
  {
    id: 'sfo',
    name: 'San Francisco',
    country: 'United States',
    continent: 'North America',
    lat: 37.7749,
    lng: -122.4194,
    tier: 'Global Cloud Nexus',
    ixpName: 'SFMIX & Equinix Silicon Valley',
    targetDomain: 'cloudflare.com',
    typicalPingMs: 120,
    status: 'OPTIMAL',
  },
  {
    id: 'nyc',
    name: 'New York',
    country: 'United States',
    continent: 'North America',
    lat: 40.7128,
    lng: -74.0060,
    tier: 'Financial & Defense Ops',
    ixpName: 'NYIIX & Telx 60 Hudson St',
    targetDomain: 'nyse.com',
    typicalPingMs: 132,
    status: 'OPTIMAL',
  },
  {
    id: 'iad',
    name: 'Ashburn / Washington DC',
    country: 'United States',
    continent: 'North America',
    lat: 38.9072,
    lng: -77.0369,
    tier: 'Tier 1 Internet Exchange',
    ixpName: 'Equinix Data Center Alley (70% World Internet)',
    targetDomain: 'aws.amazon.com',
    typicalPingMs: 128,
    status: 'OPTIMAL',
  },
  {
    id: 'lon',
    name: 'London',
    country: 'United Kingdom',
    continent: 'Europe',
    lat: 51.5074,
    lng: -0.1278,
    tier: 'Tier 1 Internet Exchange',
    ixpName: 'LINX (London Internet Exchange)',
    targetDomain: 'bbc.co.uk',
    typicalPingMs: 98,
    status: 'OPTIMAL',
  },
  {
    id: 'fra',
    name: 'Frankfurt',
    country: 'Germany',
    continent: 'Europe',
    lat: 50.1109,
    lng: 8.6821,
    tier: 'Tier 1 Internet Exchange',
    ixpName: 'DE-CIX Frankfurt (World Largest IXP by traffic)',
    targetDomain: 'fraunhofer.de',
    typicalPingMs: 94,
    status: 'OPTIMAL',
  },
  {
    id: 'ams',
    name: 'Amsterdam',
    country: 'Netherlands',
    continent: 'Europe',
    lat: 52.3676,
    lng: 4.9041,
    tier: 'Tier 1 Internet Exchange',
    ixpName: 'AMS-IX Science Park',
    targetDomain: 'ripe.net',
    typicalPingMs: 96,
    status: 'OPTIMAL',
  },
  {
    id: 'syd',
    name: 'Sydney',
    country: 'Australia',
    continent: 'Oceania',
    lat: -33.8688,
    lng: 151.2093,
    tier: 'Tier 1 Internet Exchange',
    ixpName: 'NSW-IX & Megaport Sydney Hub',
    targetDomain: 'sydney.edu.au',
    typicalPingMs: 110,
    status: 'OPTIMAL',
  },
  {
    id: 'sao',
    name: 'São Paulo',
    country: 'Brazil',
    continent: 'South America',
    lat: -23.5505,
    lng: -46.6333,
    tier: 'Tier 1 Internet Exchange',
    ixpName: 'IX.br São Paulo Metro Gateway',
    targetDomain: 'registro.br',
    typicalPingMs: 165,
    status: 'OPTIMAL',
  },
  {
    id: 'cpt',
    name: 'Cape Town',
    country: 'South Africa',
    continent: 'Africa',
    lat: -33.9249,
    lng: 18.4241,
    tier: 'Subsea Cable Landing',
    ixpName: 'CINX & Equinix Subsea Landing',
    targetDomain: 'uct.ac.za',
    typicalPingMs: 140,
    status: 'OPTIMAL',
  },
];

/**
 * Continent Polygons for high-definition 3D orange vector outlines
 */
export const CONTINENT_POLYGONS: { name: string; coordinates: [number, number][] }[] = [
  // 1. North America
  {
    name: 'North America',
    coordinates: [
      [71, -156], [65, -168], [60, -165], [58, -158], [55, -133],
      [48, -125], [38, -123], [34, -120], [32, -117], [28, -114],
      [24, -110], [20, -105], [16, -98], [15, -92], [9, -84],
      [7, -78], [9, -83], [14, -87], [18, -89], [22, -90],
      [26, -97], [29, -95], [30, -88], [28, -82], [25, -80],
      [30, -81], [35, -75], [40, -74], [44, -67], [47, -53],
      [52, -56], [58, -62], [62, -75], [68, -85], [70, -115],
      [71, -135], [71, -156],
    ],
  },
  // 2. Greenland
  {
    name: 'Greenland',
    coordinates: [
      [83, -30], [80, -18], [75, -20], [70, -22], [65, -38],
      [60, -45], [65, -52], [72, -55], [78, -70], [82, -50], [83, -30],
    ],
  },
  // 3. South America
  {
    name: 'South America',
    coordinates: [
      [12, -72], [11, -63], [8, -59], [5, -52], [0, -50],
      [-5, -35], [-8, -35], [-13, -39], [-18, -39], [-23, -43],
      [-30, -50], [-35, -57], [-40, -62], [-46, -66], [-54, -68],
      [-55, -67], [-53, -71], [-48, -74], [-40, -73], [-33, -72],
      [-24, -70], [-18, -70], [-12, -77], [-5, -81], [1, -80],
      [5, -77], [9, -76], [12, -72],
    ],
  },
  // 4. Europe & British Isles
  {
    name: 'Europe',
    coordinates: [
      [71, 28], [70, 20], [66, 14], [62, 5], [58, 6],
      [56, 12], [54, 9], [51, 2], [48, -4], [43, -9],
      [37, -9], [36, -5], [40, 0], [43, 3], [43, 8],
      [44, 9], [41, 15], [38, 16], [40, 18], [45, 13],
      [42, 19], [39, 20], [36, 23], [40, 26], [45, 30],
      [46, 38], [55, 38], [60, 30], [65, 24], [70, 30], [71, 28],
    ],
  },
  {
    name: 'Great Britain',
    coordinates: [
      [58, -5], [58, -3], [55, -1], [53, 0], [51, 1],
      [50, -5], [51, -5], [53, -4], [55, -5], [58, -5],
    ],
  },
  // 5. Africa
  {
    name: 'Africa',
    coordinates: [
      [36, -5], [37, 10], [33, 11], [32, 20], [31, 32],
      [27, 34], [22, 37], [16, 39], [12, 43], [11, 51],
      [2, 45], [-5, 39], [-10, 40], [-15, 40], [-26, 33],
      [-30, 31], [-34, 18], [-34, 26], [-28, 16], [-22, 14],
      [-15, 12], [-5, 12], [4, 7], [5, 0], [5, -10],
      [10, -14], [15, -17], [21, -17], [28, -12], [33, -9], [36, -5],
    ],
  },
  // 6. Asia (with India & Arabian Sea prominently shaped)
  {
    name: 'Asia',
    coordinates: [
      [31, 34], [28, 34], [20, 40], [13, 45], [15, 52],
      [24, 57], [30, 48], [25, 62], [24, 69], [20, 73],
      [15, 74], [8, 77], [13, 80], [18, 83], [21, 87],
      [22, 91], [18, 94], [15, 98], [8, 100], [1, 104],
      [4, 104], [10, 107], [16, 108], [21, 108], [22, 114],
      [26, 120], [30, 122], [35, 119], [38, 118], [40, 124],
      [43, 132], [52, 141], [60, 160], [65, 175], [66, 178],
      [70, 170], [72, 140], [75, 100], [73, 73], [67, 50],
      [60, 60], [55, 50], [45, 47], [40, 40], [36, 36], [31, 34],
    ],
  },
  {
    name: 'Japan',
    coordinates: [
      [45, 142], [43, 145], [40, 141], [35, 140], [33, 136],
      [31, 131], [33, 130], [35, 135], [38, 139], [42, 140], [45, 142],
    ],
  },
  // 7. Australia
  {
    name: 'Australia',
    coordinates: [
      [-12, 131], [-15, 124], [-20, 119], [-22, 114], [-28, 114],
      [-32, 115], [-35, 118], [-35, 124], [-32, 132], [-38, 140],
      [-38, 145], [-37, 150], [-28, 153], [-20, 149], [-15, 145],
      [-11, 142], [-14, 136], [-12, 131],
    ],
  },
];

/**
 * Coordinate Conversion: Lat/Lng to Vector3 on 3D Sphere of radius R
 */
export function latLngToVector3(lat: number, lng: number, radius: number = 1.35): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

/**
 * Vector3 back to Lat/Lng
 */
export function vector3ToLatLng(vec: THREE.Vector3): { lat: number; lng: number } {
  const norm = vec.clone().normalize();
  const lat = 90 - (Math.acos(norm.y) * 180) / Math.PI;
  const lng = ((Math.atan2(norm.z, -norm.x) * 180) / Math.PI) - 180;
  return { lat, lng: ((lng + 540) % 360) - 180 };
}

/**
 * Calculate camera/rotation target angles to focus directly on a lat/lng
 */
export function getRotationForLatLng(lat: number, lng: number): { x: number; y: number } {
  const rotX = (lat * Math.PI) / 180;
  const rotY = -((lng + 90) * Math.PI) / 180;
  return {
    x: Math.max(-1.2, Math.min(1.2, rotX)),
    y: rotY,
  };
}

/**
 * Generates an accurate 2D canvas texture with glowing ORANGE/AMBER continental landmasses
 * and cybernetic latitude/longitude gridlines.
 */
export function createOrangeContinentalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // 1. Deep Volcanic Cyber Canvas Background
  ctx.fillStyle = '#0a0502';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 2. Cyber Amber Longitude & Latitude Matrix Grid Lines
  ctx.strokeStyle = 'rgba(255, 99, 33, 0.12)';
  ctx.lineWidth = 1;

  for (let x = 0; x < canvas.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  for (let y = 0; y < canvas.height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // 3. Equator and Prime Meridian Highlight Lines
  ctx.strokeStyle = 'rgba(255, 140, 0, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, canvas.height / 2);
  ctx.lineTo(canvas.width, canvas.height / 2);
  ctx.stroke();

  // 4. Draw Detailed Continent Polygons with Cyber Orange Landmass Fill & Glow
  CONTINENT_POLYGONS.forEach((poly) => {
    ctx.beginPath();
    poly.coordinates.forEach(([lat, lng], idx) => {
      const x = ((lng + 180) / 360) * canvas.width;
      const y = ((90 - lat) / 180) * canvas.height;
      if (idx === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.closePath();

    // Landmass Dark Amber Fill
    ctx.fillStyle = 'rgba(40, 16, 5, 0.88)';
    ctx.fill();

    // Glowing Holographic Orange Landmass Outline
    ctx.strokeStyle = 'rgba(255, 115, 33, 0.75)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

/**
 * Creates a high-definition Photorealistic Satellite Earth Texture directly for Three.js.
 * Renders realistic blue marble oceans with shelf gradients, biome-accurate landmasses
 * (vegetation emeralds, Sahara/Gobi golden deserts, Andean/Himalayan peaks, polar ice),
 * and glowing golden city night lights over major global hubs.
 */
export function createPhotorealisticEarthTexture(isHybrid: boolean = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // 1. Photorealistic Ocean: Deep Abyssal Blue with subtle polar latitude gradient
  const oceanGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  oceanGradient.addColorStop(0.0, '#0c2242'); // Arctic ocean
  oceanGradient.addColorStop(0.18, '#08172e'); // Northern deep ocean
  oceanGradient.addColorStop(0.5, '#051224'); // Tropical / Equatorial blue
  oceanGradient.addColorStop(0.82, '#08172e'); // Southern deep ocean
  oceanGradient.addColorStop(1.0, '#0d2547'); // Antarctic ocean
  ctx.fillStyle = oceanGradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 2. Continental Shelf Shallows (Turquoise / Azure coastal fringes)
  CONTINENT_POLYGONS.forEach((poly) => {
    ctx.beginPath();
    poly.coordinates.forEach(([lat, lng], idx) => {
      const x = ((lng + 180) / 360) * canvas.width;
      const y = ((90 - lat) / 180) * canvas.height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(24, 118, 158, 0.45)';
    ctx.lineWidth = 10;
    ctx.stroke();
  });

  // 3. Biome-accurate Realistic Landmass Fills
  CONTINENT_POLYGONS.forEach((poly) => {
    ctx.beginPath();
    poly.coordinates.forEach(([lat, lng], idx) => {
      const x = ((lng + 180) / 360) * canvas.width;
      const y = ((90 - lat) / 180) * canvas.height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();

    // Biome determination based on latitude and continent name
    let landColor = '#2d5328'; // Default lush temperate/tropical vegetation
    const firstCoord = poly.coordinates[0];
    const avgLat = firstCoord ? firstCoord[0] : 0;
    const avgLng = firstCoord ? firstCoord[1] : 0;

    if (poly.name === 'Antarctica' || avgLat < -60 || avgLat > 72) {
      landColor = '#f0f5fa'; // Glacial Ice Cap
    } else if (poly.name === 'Africa' || (avgLat > 12 && avgLat < 34 && avgLng > -15 && avgLng < 55)) {
      landColor = '#a88544'; // Sahara / Arabian Desert Ochre
    } else if (poly.name === 'Australia') {
      landColor = '#9e6234'; // Australian Outback Red/Tan
    } else if (poly.name === 'Asia' && avgLat > 25 && avgLat < 45 && avgLng > 65 && avgLng < 105) {
      landColor = '#735f49'; // Tibetan Plateau / Central Asian steppes
    } else if (poly.name === 'South America' || (avgLat > -15 && avgLat < 10 && avgLng > -75 && avgLng < -45)) {
      landColor = '#1e4822'; // Amazon Dense Rainforest
    } else if (poly.name === 'India') {
      landColor = '#2a5b28'; // Subcontinent green
    } else if (avgLat > 48) {
      landColor = '#3a5433'; // Boreal Taiga
    }

    ctx.fillStyle = landColor;
    ctx.fill();

    // Natural Shoreline contour
    ctx.strokeStyle = isHybrid ? 'rgba(255, 99, 33, 0.7)' : 'rgba(160, 195, 150, 0.4)';
    ctx.lineWidth = isHybrid ? 2.5 : 1.2;
    ctx.stroke();
  });

  // 4. Mountain Relief Accents (Himalayas, Andes, Rockies)
  const mountainChains = [
    // Himalayas
    [[27, 75], [35, 78], [32, 88], [28, 97]],
    // Andes
    [[5, -75], [-12, -76], [-30, -70], [-50, -73]],
    // Rockies
    [[60, -135], [50, -118], [40, -106], [32, -104]],
  ];
  mountainChains.forEach((chain) => {
    ctx.beginPath();
    chain.forEach(([lat, lng], idx) => {
      const x = ((lng + 180) / 360) * canvas.width;
      const y = ((90 - lat) / 180) * canvas.height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = 'rgba(240, 244, 250, 0.65)';
    ctx.lineWidth = 4;
    ctx.stroke();
  });

  // 5. High-Resolution City Night Lights (Luminous Electric Gold)
  WORLD_HUBS.forEach((hub) => {
    const x = ((hub.lng + 180) / 360) * canvas.width;
    const y = ((90 - hub.lat) / 180) * canvas.height;

    // Glowing City Glow Halo
    const radGlow = ctx.createRadialGradient(x, y, 1, x, y, hub.id === 'blr' ? 18 : 12);
    radGlow.addColorStop(0.0, 'rgba(255, 235, 170, 0.95)');
    radGlow.addColorStop(0.3, 'rgba(255, 170, 50, 0.6)');
    radGlow.addColorStop(1.0, 'rgba(255, 100, 0, 0.0)');
    ctx.fillStyle = radGlow;
    ctx.beginPath();
    ctx.arc(x, y, hub.id === 'blr' ? 18 : 12, 0, Math.PI * 2);
    ctx.fill();

    // Hot Center Core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, hub.id === 'blr' ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 6. Tactical Cyber Matrix Grid (when in Hybrid Mode)
  if (isHybrid) {
    ctx.strokeStyle = 'rgba(255, 99, 33, 0.18)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 140, 0, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

/**
 * Procedural Dynamic Clouds Texture for the Earth's Atmosphere Sphere.
 */
export function createEarthCloudsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Swirling cloud belts (Equatorial Intertropical Convergence Zone + Mid-latitude storm tracks)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';

  for (let i = 0; i < 90; i++) {
    const lat = (Math.random() - 0.5) * 140; // Avoid extreme poles
    const lng = (Math.random() - 0.5) * 360;
    const x = ((lng + 180) / 360) * canvas.width;
    const y = ((90 - lat) / 180) * canvas.height;
    const w = 30 + Math.random() * 80;
    const h = 8 + Math.random() * 25;

    ctx.beginPath();
    ctx.ellipse(x, y, w, h, (Math.random() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

/**
 * Specular Ocean Mask (Oceans reflect specular light brilliantly, Land is matte).
 */
export function createEarthSpecularMap(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // Ocean is pure reflective white
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Land is matte black
  CONTINENT_POLYGONS.forEach((poly) => {
    ctx.beginPath();
    poly.coordinates.forEach(([lat, lng], idx) => {
      const x = ((lng + 180) / 360) * canvas.width;
      const y = ((90 - lat) / 180) * canvas.height;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = '#080808';
    ctx.fill();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}


/**
 * Samples 3D points strictly distributed across continental landmasses in glowing ORANGE/AMBER.
 */
export function generateOrangeContinentalPoints(
  globeRadius: number,
  targetPointCount: number = 3200
): { positions: Float32Array; colors: Float32Array } {
  const positions: number[] = [];
  const colors: number[] = [];

  const fieryOrange = new THREE.Color(0xff6321);
  const brightAmber = new THREE.Color(0xffaa00);
  const goldenYellow = new THREE.Color(0xffd700);
  const crimsonRed = new THREE.Color(0xff2222);

  function isPointInPolygon(point: [number, number], polygon: [number, number][]): boolean {
    const [lat, lng] = point;
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i][1];
      const yi = polygon[i][0];
      const xj = polygon[j][1];
      const yj = polygon[j][0];

      const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  // 1. Coastlines Points (guarantees crisp visible shores)
  CONTINENT_POLYGONS.forEach((poly) => {
    for (let i = 0; i < poly.coordinates.length - 1; i++) {
      const p1 = poly.coordinates[i];
      const p2 = poly.coordinates[i + 1];
      const steps = 14;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const lat = p1[0] + (p2[0] - p1[0]) * t + (Math.random() - 0.5) * 0.8;
        const lng = p1[1] + (p2[1] - p1[1]) * t + (Math.random() - 0.5) * 0.8;

        const v = latLngToVector3(lat, lng, globeRadius * 1.002);
        positions.push(v.x, v.y, v.z);

        const col = Math.random() < 0.2 ? goldenYellow : Math.random() < 0.6 ? fieryOrange : brightAmber;
        colors.push(col.r, col.g, col.b);
      }
    }
  });

  // 2. Interior Landmass Points
  CONTINENT_POLYGONS.forEach((poly) => {
    let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
    poly.coordinates.forEach(([lat, lng]) => {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    });

    const samplesPerPoly = Math.floor(targetPointCount / CONTINENT_POLYGONS.length);
    let gathered = 0;
    let attempts = 0;

    while (gathered < samplesPerPoly && attempts < samplesPerPoly * 8) {
      attempts++;
      const testLat = minLat + Math.random() * (maxLat - minLat);
      const testLng = minLng + Math.random() * (maxLng - minLng);

      if (isPointInPolygon([testLat, testLng], poly.coordinates)) {
        const v = latLngToVector3(testLat, testLng, globeRadius * 1.001);
        positions.push(v.x, v.y, v.z);

        const col = Math.random() < 0.1 ? crimsonRed : Math.random() < 0.4 ? goldenYellow : fieryOrange;
        colors.push(col.r, col.g, col.b);
        gathered++;
      }
    }
  });

  // 3. Sparse Oceanic Sensor Nodes (120 points)
  for (let i = 0; i < 120; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    const x = globeRadius * Math.sin(phi) * Math.cos(theta);
    const y = globeRadius * Math.sin(phi) * Math.sin(theta);
    const z = globeRadius * Math.cos(phi);

    positions.push(x, y, z);
    colors.push(0.6, 0.25, 0.05);
  }

  return {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
  };
}
