/**
 * @file sw.js
 * @description Progressive Web App Service Worker for CYPHER.
 * Enables 100% offline execution without Wi-Fi.
 */

const CACHE_NAME = 'cypher-offline-v1';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // If requesting local API when offline, provide autonomous fallback
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(event.request).catch(() => {
        // Return offline synthetic payload
        if (url.pathname.includes('/godseye/earthquakes')) {
          return new Response(JSON.stringify({
            features: [
              { id: 'off_eq_1', properties: { mag: 6.8, place: 'Off the coast of Honshu, Japan', time: Date.now() - 3600000, tsunami: 0 }, geometry: { coordinates: [142.36, 38.32, 28] } },
              { id: 'off_eq_2', properties: { mag: 7.2, place: 'Near the coast of Central Chile', time: Date.now() - 7200000, tsunami: 1 }, geometry: { coordinates: [-71.55, -31.57, 33] } },
              { id: 'off_eq_3', properties: { mag: 5.9, place: 'San Andreas Fault, Southern California', time: Date.now() - 14400000, tsunami: 0 }, geometry: { coordinates: [-116.05, 33.72, 12] } },
              { id: 'off_eq_4', properties: { mag: 6.4, place: 'Kermadec Islands, New Zealand', time: Date.now() - 28800000, tsunami: 0 }, geometry: { coordinates: [-178.5, -30.2, 45] } },
              { id: 'off_eq_5', properties: { mag: 5.5, place: 'Reykjanes Ridge, Iceland', time: Date.now() - 43200000, tsunami: 0 }, geometry: { coordinates: [-22.5, 63.8, 8] } },
            ],
            offline: true
          }), { headers: { 'Content-Type': 'application/json' } });
        }
        if (url.pathname.includes('/godseye/satellites')) {
          return new Response(JSON.stringify({
            satellites: [
              { name: 'ISS (ZARYA)', line1: '1 25544U 98067A   24001.00000000  .00016717  00000-0  10270-3 0  9002', line2: '2 25544  51.6400 208.1000 0005000 120.0000 240.0000 15.50000000100001' },
              { name: 'CSS (TIANGONG)', line1: '1 48274U 21035A   24001.00000000  .00021000  00000-0  15000-3 0  9001', line2: '2 48274  41.4700 180.2000 0004000 100.0000 260.0000 15.60000000100001' },
              { name: 'STARLINK-30142', line1: '1 55000U 23001A   24001.00000000  .00005000  00000-0  50000-4 0  9001', line2: '2 55000  53.2000 150.0000 0001000  80.0000 280.0000 15.10000000100001' },
            ],
            offline: true
          }), { headers: { 'Content-Type': 'application/json' } });
        }
        if (url.pathname.includes('/godseye/weather')) {
          return new Response(JSON.stringify({
            current: {
              temperature_2m: 23.4,
              relative_humidity_2m: 55,
              surface_pressure: 1013.2,
              wind_speed_10m: 12.8,
              wind_direction_10m: 240,
              weather_code: 1,
            },
            offline: true
          }), { headers: { 'Content-Type': 'application/json' } });
        }
        // General fallback
        return new Response(JSON.stringify({
          status: 'ok',
          offline: true,
          answer: 'All local offline protocols active, Sir.',
        }), { headers: { 'Content-Type': 'application/json' } });
      })
    );
    return;
  }

  // Static assets cache with network fallback
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return response;
      }).catch(() => {
        // Return cached index.html for navigation requests
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
