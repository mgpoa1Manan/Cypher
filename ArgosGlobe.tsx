/**
 * ARGOS: live OSINT globe. Real data only: USGS quakes, live aircraft, the ISS, NASA natural events,
 * public webcams (Windy, free key) plus cameras you add yourself and your own device camera.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { WORLD_HUBS } from '../services/globe_geo_data';

type LayerKey = 'quakes' | 'aircraft' | 'iss' | 'events' | 'cams' | 'hubs';
interface Pt { id: string; layer: LayerKey; lat: number; lon: number; title: string; lines: string[]; url?: string; cam?: Cam }
interface Cam { id: string; title: string; lat: number; lon: number; thumb?: string; embed?: string; url?: string; source: string }
interface Viewer { title: string; kind: 'iframe' | 'image' | 'video' | 'device'; url?: string; link?: string }

const api: any = (window as any).electronAPI;
const hdr = (): Record<string, string> => (api?.token ? { 'X-Cypher-Token': api.token } : {});
const getApi = async (p: string) => (await fetch(p, { headers: hdr() })).json();
const LAYERS: { key: LayerKey; label: string; shape: string; size: number; refresh: string }[] = [
  { key: 'quakes', label: 'Earthquakes · 24 h', shape: 'ring', size: 16, refresh: 'USGS' },
  { key: 'aircraft', label: 'Aircraft · live', shape: 'triangle', size: 13, refresh: 'airplanes.live' },
  { key: 'iss', label: 'International Space Station', shape: 'diamond', size: 22, refresh: 'wheretheiss.at' },
  { key: 'events', label: 'Natural events', shape: 'cross', size: 17, refresh: 'NASA EONET' },
  { key: 'cams', label: 'Cameras', shape: 'square', size: 14, refresh: 'Windy + yours' },
  { key: 'hubs', label: 'Global hubs', shape: 'dot', size: 8, refresh: 'built-in' },
];
const EMPTY: Record<LayerKey, Pt[]> = { quakes: [], aircraft: [], iss: [], events: [], cams: [], hubs: [] };

const ll2v = (lat: number, lon: number, r = 1) => {
  const phi = ((90 - lat) * Math.PI) / 180, th = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};
const v2ll = (v: THREE.Vector3) => { const n = v.clone().normalize(); return { lat: 90 - (Math.acos(n.y) * 180) / Math.PI, lon: ((Math.atan2(n.z, -n.x) * 180) / Math.PI + 540) % 360 - 180 }; };

function sprite(shape: string) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!; g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 5;
  g.beginPath();
  if (shape === 'ring') g.arc(32, 32, 22, 0, 7);
  else if (shape === 'dot') g.arc(32, 32, 14, 0, 7);
  else if (shape === 'triangle') { g.moveTo(32, 6); g.lineTo(54, 56); g.lineTo(32, 44); g.lineTo(10, 56); g.closePath(); }
  else if (shape === 'diamond') { g.moveTo(32, 4); g.lineTo(60, 32); g.lineTo(32, 60); g.lineTo(4, 32); g.closePath(); }
  else if (shape === 'cross') { g.moveTo(32, 6); g.lineTo(32, 58); g.moveTo(6, 32); g.lineTo(58, 32); }
  else g.rect(12, 12, 40, 40);
  if (shape === 'ring' || shape === 'cross') g.stroke(); else g.fill();
  return new THREE.CanvasTexture(c);
}

const fmtAlt = (a: any) => (typeof a === 'number' ? `${Math.round(a).toLocaleString()} ft` : 'n/a');
const kindOf = (u: string): Viewer['kind'] => (/\.(jpe?g|png|gif|webp)(\?|$)/i.test(u) || /(mjpe?g|snapshot|\.cgi)/i.test(u) ? 'image' : /\.(mp4|webm)(\?|$)/i.test(u) ? 'video' : 'iframe');

export default function ArgosGlobe() {
  const mount = useRef<HTMLDivElement>(null);
  const three = useRef<any>({});
  const [on, setOn] = useState<Record<LayerKey, boolean>>({ quakes: true, aircraft: false, iss: true, events: true, cams: true, hubs: true });
  const [data, setData] = useState<Record<LayerKey, Pt[]>>(EMPTY);
  const [status, setStatus] = useState<Record<string, string>>({});
  const [sel, setSel] = useState<Pt | null>(null);
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [center, setCenter] = useState({ lat: 20, lon: 0 });
  const [q, setQ] = useState('');
  const [windyKey, setWindyKey] = useState(() => localStorage.getItem('cypher_windy_key') || '');
  const [custom, setCustom] = useState<Cam[]>(() => { try { return JSON.parse(localStorage.getItem('cypher_custom_cams') || '[]'); } catch { return []; } });
  const [windyCams, setWindyCams] = useState<Cam[]>([]);
  const [form, setForm] = useState({ title: '', url: '', lat: '', lon: '' });
  const [spin, setSpin] = useState(true);
  const dataRef = useRef(data), onRef = useRef(on);
  dataRef.current = data; onRef.current = on;

  const setLayer = useCallback((k: LayerKey, pts: Pt[]) => setData((d) => ({ ...d, [k]: pts })), []);
  const stamp = (k: string, msg?: string) => setStatus((s) => ({ ...s, [k]: msg || new Date().toLocaleTimeString() }));
  const viewCenter = () => { const t = three.current; return t.camera ? v2ll(t.camera.position) : { lat: 20, lon: 0 }; };

  const flyTo = useCallback((lat: number, lon: number, dist = 1.9) => {
    const t = three.current; if (!t.camera) return;
    t.fly = { from: t.camera.position.clone(), to: ll2v(lat, lon, dist), t0: performance.now(), dur: 900 };
  }, []);

  /* ---------- scene ---------- */
  useEffect(() => {
    const el = mount.current!; const t = three.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setClearColor(0x000000, 1);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 100); camera.position.copy(ll2v(20, 20, 3.2));
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false; controls.enableDamping = true; controls.minDistance = 1.08; controls.maxDistance = 6; controls.rotateSpeed = 0.5; controls.zoomSpeed = 0.7;
    controls.autoRotate = true; controls.autoRotateSpeed = 0.35;
    Object.assign(t, { renderer, scene, camera, controls, layers: {} });

    const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), new THREE.MeshBasicMaterial({ color: 0x050505 }));
    scene.add(globe);
    new THREE.TextureLoader().load('https://unpkg.com/three-globe@2.31.0/example/img/earth-night.jpg',
      (tx) => { (tx as any).colorSpace = (THREE as any).SRGBColorSpace; (globe.material as THREE.MeshBasicMaterial).map = tx; (globe.material as THREE.MeshBasicMaterial).color.set(0xffffff); (globe.material as THREE.MeshBasicMaterial).needsUpdate = true; },
      undefined, () => stamp('map', 'offline: using graticule only'));
    const grat: number[] = [];
    for (let la = -75; la <= 75; la += 15) for (let lo = -180; lo < 180; lo += 4) { const a = ll2v(la, lo, 1.001), b = ll2v(la, lo + 4, 1.001); grat.push(a.x, a.y, a.z, b.x, b.y, b.z); }
    for (let lo = -180; lo < 180; lo += 15) for (let la = -88; la < 88; la += 4) { const a = ll2v(la, lo, 1.001), b = ll2v(la + 4, lo, 1.001); grat.push(a.x, a.y, a.z, b.x, b.y, b.z); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(grat, 3));
    scene.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07 })));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1.07, 64, 64), new THREE.ShaderMaterial({
      transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 n;void main(){float i=pow(0.62-dot(n,vec3(0,0,1.)),3.);gl_FragColor=vec4(vec3(1.),1.)*i*0.55;}',
    }));
    scene.add(halo);
    const sp: number[] = []; for (let i = 0; i < 1500; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(40 + Math.random() * 20); sp.push(v.x, v.y, v.z); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false, transparent: true, opacity: 0.55 })));
    const marker = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.019, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, depthTest: false })); marker.visible = false; marker.renderOrder = 10;
    scene.add(marker); t.marker = marker;
    t.sprites = Object.fromEntries(LAYERS.map((l) => [l.key, sprite(l.shape)]));

    const resize = () => { const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    resize(); window.addEventListener('resize', resize);
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (t.fly) { const p = Math.min(1, (performance.now() - t.fly.t0) / t.fly.dur), e = 1 - Math.pow(1 - p, 3); camera.position.lerpVectors(t.fly.from, t.fly.to, e); if (p >= 1) t.fly = null; }
      controls.update(); renderer.render(scene, camera);
    };
    loop();
    const ci = setInterval(() => setCenter(v2ll(camera.position)), 400);

    let down = { x: 0, y: 0 };
    const pd = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; controls.autoRotate = false; setSpin(false); };
    const pu = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return;
      const rect = renderer.domElement.getBoundingClientRect(), mx = e.clientX - rect.left, my = e.clientY - rect.top;
      const camDir = camera.position.clone().normalize(), dist = camera.position.length();
      let best: Pt | null = null, bd = 16;
      for (const l of LAYERS) {
        if (!onRef.current[l.key]) continue;
        for (const p of dataRef.current[l.key]) {
          const v = ll2v(p.lat, p.lon, 1.004);
          if (v.clone().normalize().dot(camDir) < 1 / dist) continue;
          const s = v.project(camera), d = Math.hypot(((s.x + 1) / 2) * rect.width - mx, ((1 - s.y) / 2) * rect.height - my);
          if (d < bd) { bd = d; best = p; }
        }
      }
      setSel(best);
    };
    renderer.domElement.addEventListener('pointerdown', pd); renderer.domElement.addEventListener('pointerup', pu);
    return () => { cancelAnimationFrame(raf); clearInterval(ci); window.removeEventListener('resize', resize); renderer.domElement.removeEventListener('pointerdown', pd); renderer.domElement.removeEventListener('pointerup', pu); renderer.dispose(); el.removeChild(renderer.domElement); };
  }, []);

  useEffect(() => { if (three.current.controls) three.current.controls.autoRotate = spin; }, [spin]);

  /* rebuild point clouds when data / toggles change */
  useEffect(() => {
    const t = three.current; if (!t.scene) return;
    for (const l of LAYERS) {
      const old = t.layers[l.key]; if (old) { t.scene.remove(old); old.geometry.dispose(); old.material.dispose(); t.layers[l.key] = null; }
      const pts = data[l.key]; if (!on[l.key] || !pts.length) continue;
      const arr = new Float32Array(pts.length * 3);
      pts.forEach((p, i) => { const v = ll2v(p.lat, p.lon, 1.004); arr[i * 3] = v.x; arr[i * 3 + 1] = v.y; arr[i * 3 + 2] = v.z; });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const m = new THREE.PointsMaterial({ map: t.sprites[l.key], size: l.size, sizeAttenuation: false, transparent: true, alphaTest: 0.2, depthWrite: false, opacity: l.key === 'hubs' ? 0.55 : 1 });
      const obj = new THREE.Points(g, m); obj.frustumCulled = false; t.scene.add(obj); t.layers[l.key] = obj;
    }
  }, [data, on]);

  useEffect(() => {
    const m = three.current.marker; if (!m) return;
    if (!sel) { m.visible = false; return; }
    const v = ll2v(sel.lat, sel.lon, 1.006); m.position.copy(v); m.lookAt(v.clone().multiplyScalar(2)); m.visible = true;
  }, [sel]);

  /* ---------- live data ---------- */
  const load = useCallback(async (k: LayerKey) => {
    try {
      if (k === 'quakes') {
        const j = await getApi('/api/osint/quakes'); if (j.error) throw new Error(j.error);
        setLayer('quakes', j.items.map((x: any): Pt => ({ id: x.id, layer: 'quakes', lat: x.lat, lon: x.lon, title: `M ${x.mag ?? '?'} earthquake`, lines: [x.place || '', `Depth ${Math.round(x.depth || 0)} km`, new Date(x.time).toLocaleString()], url: x.url })));
      } else if (k === 'events') {
        const j = await getApi('/api/osint/events'); if (j.error) throw new Error(j.error);
        setLayer('events', j.items.map((x: any): Pt => ({ id: x.id, layer: 'events', lat: x.lat, lon: x.lon, title: x.title, lines: [x.category, x.date ? new Date(x.date).toLocaleDateString() : ''], url: x.url })));
      } else if (k === 'iss') {
        const j = await getApi('/api/osint/iss'); if (j.error) throw new Error(j.error);
        setLayer('iss', j.items.map((x: any): Pt => ({ id: 'iss', layer: 'iss', lat: x.lat, lon: x.lon, title: 'International Space Station', lines: [`Altitude ${Math.round(x.alt)} km`, `Speed ${Math.round(x.speed).toLocaleString()} km/h`, `Sunlight: ${x.visibility}`] })));
      } else if (k === 'aircraft') {
        const c = viewCenter(); const j = await getApi(`/api/osint/aircraft?lat=${c.lat.toFixed(2)}&lon=${c.lon.toFixed(2)}&radius=250`); if (j.error) throw new Error(j.error);
        setLayer('aircraft', j.items.map((x: any): Pt => ({ id: x.id, layer: 'aircraft', lat: x.lat, lon: x.lon, title: x.callsign || x.reg || x.id, lines: [[x.type, x.reg].filter(Boolean).join(' · '), `Altitude ${fmtAlt(x.alt)}`, `Speed ${x.speed ?? 'n/a'} kt · Track ${x.track != null ? Math.round(x.track) + '°' : 'n/a'}`, x.country || ''].filter(Boolean) })));
        stamp('aircraft', `${j.items.length} aircraft · ${j.source} · ${new Date().toLocaleTimeString()}`); return;
      }
      stamp(k);
    } catch (e: any) { stamp(k, 'error: ' + (e?.message || 'failed')); }
  }, [setLayer]);

  useEffect(() => { load('quakes'); load('events'); const a = setInterval(() => load('quakes'), 300000), b = setInterval(() => load('events'), 600000); return () => { clearInterval(a); clearInterval(b); }; }, [load]);
  useEffect(() => { if (!on.iss) return; load('iss'); const i = setInterval(() => load('iss'), 6000); return () => clearInterval(i); }, [on.iss, load]);
  useEffect(() => { if (!on.aircraft) return; load('aircraft'); const i = setInterval(() => load('aircraft'), 30000); return () => clearInterval(i); }, [on.aircraft, load]);
  useEffect(() => { setLayer('hubs', WORLD_HUBS.map((h): Pt => ({ id: h.id, layer: 'hubs', lat: h.lat, lon: h.lng, title: h.name, lines: [h.country, h.tier] }))); }, [setLayer]);
  useEffect(() => {
    const toPt = (c: Cam): Pt => ({ id: c.source + c.id, layer: 'cams', lat: c.lat, lon: c.lon, title: c.title, lines: [c.source === 'you' ? 'Your camera' : 'Public webcam (Windy)'], cam: c });
    setLayer('cams', [...custom, ...windyCams].map(toPt));
  }, [custom, windyCams, setLayer]);

  const loadWindy = async () => {
    const c = viewCenter(); stamp('cams', 'loading…');
    try {
      const j = await getApi(`/api/osint/cams?lat=${c.lat.toFixed(3)}&lon=${c.lon.toFixed(3)}&radius=250&key=${encodeURIComponent(windyKey)}`);
      if (j.needsKey) { stamp('cams', j.error || 'Add a free Windy key below.'); return; }
      if (j.error) throw new Error(j.error);
      setWindyCams(j.items.map((x: any): Cam => ({ id: x.id, title: [x.title, x.city].filter(Boolean).join(' · '), lat: x.lat, lon: x.lon, thumb: x.thumb, embed: x.embed, source: 'windy' })));
      stamp('cams', `${j.items.length} cameras near ${c.lat.toFixed(1)}, ${c.lon.toFixed(1)}`);
    } catch (e: any) { stamp('cams', 'error: ' + e.message); }
  };
  const saveKey = (k: string) => { setWindyKey(k); localStorage.setItem('cypher_windy_key', k); };
  const addCam = () => {
    const c = viewCenter(); const lat = parseFloat(form.lat), lon = parseFloat(form.lon);
    if (!form.url.trim() || !/^https?:\/\//i.test(form.url.trim())) { stamp('cams', 'Camera URL must start with http(s)://'); return; }
    const cam: Cam = { id: String(Date.now()), title: form.title.trim() || 'My camera', lat: isFinite(lat) ? lat : c.lat, lon: isFinite(lon) ? lon : c.lon, url: form.url.trim(), source: 'you' };
    const next = [...custom, cam]; setCustom(next); localStorage.setItem('cypher_custom_cams', JSON.stringify(next)); setForm({ title: '', url: '', lat: '', lon: '' }); stamp('cams', 'Camera added.');
  };
  const removeCam = (id: string) => { const next = custom.filter((c) => c.id !== id); setCustom(next); localStorage.setItem('cypher_custom_cams', JSON.stringify(next)); setSel(null); };
  const openCam = (c: Cam) => { const u = c.embed || c.url || ''; setViewer({ title: c.title, kind: c.embed ? 'iframe' : kindOf(u), url: u || c.thumb, link: u }); };
  const search = () => {
    const s = q.trim().toLowerCase(); if (!s) return;
    const m = s.match(/^(-?\d+(\.\d+)?)\s*[, ]\s*(-?\d+(\.\d+)?)$/);
    if (m) { flyTo(+m[1], +m[3], 1.5); return; }
    const h = WORLD_HUBS.find((x) => (x.name + ' ' + x.country).toLowerCase().includes(s)); if (h) flyTo(h.lat, h.lng, 1.45); else stamp('search', 'No match. Try a hub city or "lat, lon".');
  };

  const btn = 'border border-white/25 px-3 py-1.5 text-[10px] tracking-[0.25em] uppercase hover:bg-white hover:text-black transition-colors';
  const inp = 'w-full bg-black border border-white/20 px-2.5 py-1.5 text-[12px] text-white outline-none focus:border-white';

  return (
    <div className="fixed inset-0 bg-black text-white flex" style={{ fontFamily: 'Inter, "Segoe UI", sans-serif' }}>
      <aside className="w-[330px] shrink-0 h-full overflow-y-auto border-r border-white/15 p-5 space-y-5 bg-black">
        <div>
          <div className="text-[22px] font-light tracking-[0.5em]" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>ARGOS</div>
          <div className="text-[10px] tracking-[0.3em] text-white/45 uppercase mt-1">Live planetary intelligence</div>
        </div>
        <div className="flex gap-2"><input className={inp} placeholder="City, or  lat, lon" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} list="hubs" /><button className={btn} onClick={search}>Go</button></div>
        <datalist id="hubs">{WORLD_HUBS.map((h) => <option key={h.id} value={h.name} />)}</datalist>
        {status.search && <div className="text-[11px] text-white/50">{status.search}</div>}

        <div className="space-y-1.5">
          {LAYERS.map((l) => (
            <label key={l.key} className="flex items-start gap-3 py-1.5 border-b border-white/10 cursor-pointer">
              <input type="checkbox" className="mt-1 accent-white" checked={on[l.key]} onChange={(e) => setOn((o) => ({ ...o, [l.key]: e.target.checked }))} />
              <span className="flex-1"><span className="text-[13px]">{l.label}</span><span className="block text-[10px] text-white/40 tracking-wide">{data[l.key].length} shown · {status[l.key] || l.refresh}</span></span>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button className={btn} onClick={() => setSpin((s) => !s)}>{spin ? 'Stop spin' : 'Spin'}</button>
          <button className={btn} onClick={() => { const c = viewCenter(); setOn((o) => ({ ...o, aircraft: true })); setTimeout(() => load('aircraft'), 0); flyTo(c.lat, c.lon, 1.7); }}>Scan aircraft here</button>
          <button className={btn} onClick={() => { const i = data.iss[0]; if (i) { setOn((o) => ({ ...o, iss: true })); flyTo(i.lat, i.lon, 1.6); setSel(i); } }}>Find ISS</button>
        </div>

        <div className="space-y-2 border-t border-white/15 pt-4">
          <div className="text-[11px] tracking-[0.3em] uppercase text-white/70">Cameras</div>
          <button className={btn + ' w-full'} onClick={() => setViewer({ title: 'This device camera', kind: 'device' })}>Open my device camera</button>
          <button className={btn + ' w-full'} onClick={loadWindy}>Load public cameras near view</button>
          <input className={inp} type="password" placeholder="Windy API key (free at api.windy.com/keys)" value={windyKey} onChange={(e) => saveKey(e.target.value)} />
          {status.cams && <div className="text-[11px] text-white/55">{status.cams}</div>}
          <div className="text-[10px] text-white/40 pt-1">Add your own camera: image/snapshot URL, video file, or an embed link.</div>
          <input className={inp} placeholder="Name" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input className={inp} placeholder="https://… camera URL" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <div className="flex gap-2"><input className={inp} placeholder="lat (blank = view)" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} /><input className={inp} placeholder="lon" value={form.lon} onChange={(e) => setForm({ ...form, lon: e.target.value })} /></div>
          <button className={btn + ' w-full'} onClick={addCam}>Add camera</button>
          <div className="text-[10px] text-white/40 pt-2">Public camera directories</div>
          <div className="flex flex-wrap gap-2">{[['EarthCam', 'https://www.earthcam.com/'], ['SkylineWebcams', 'https://www.skylinewebcams.com/'], ['Windy Webcams', 'https://www.windy.com/webcams']].map(([n, u]) => <button key={n} className={btn} onClick={() => window.open(u, '_blank')}>{n}</button>)}</div>
        </div>
      </aside>

      <main className="relative flex-1 min-w-0">
        <div ref={mount} className="absolute inset-0" style={{ filter: 'grayscale(1) contrast(1.1)' }} />
        <div className="absolute top-4 right-5 text-right text-[10px] tracking-[0.3em] text-white/55 uppercase pointer-events-none">
          <div>Lat {center.lat.toFixed(2)}°  ·  Lon {center.lon.toFixed(2)}°</div><div className="mt-1 text-white/35">Drag to rotate · scroll to zoom · click a marker</div>
        </div>

        {sel && (
          <div className="absolute left-5 bottom-5 w-[340px] border border-white/25 bg-black p-4 space-y-2">
            <div className="flex justify-between gap-3"><div className="text-[18px] leading-tight" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>{sel.title}</div><button className="text-white/50 hover:text-white" onClick={() => setSel(null)}>✕</button></div>
            {sel.lines.map((l, i) => l && <div key={i} className="text-[12px] text-white/70">{l}</div>)}
            <div className="text-[10px] tracking-[0.2em] text-white/40">{sel.lat.toFixed(3)}°, {sel.lon.toFixed(3)}°</div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button className={btn} onClick={() => flyTo(sel.lat, sel.lon, 1.35)}>Zoom to</button>
              {sel.cam && <button className={btn} onClick={() => openCam(sel.cam!)}>Watch</button>}
              {sel.cam?.source === 'you' && <button className={btn} onClick={() => removeCam(sel.cam!.id)}>Remove</button>}
              {sel.url && <button className={btn} onClick={() => window.open(sel.url, '_blank')}>Source</button>}
            </div>
            {sel.cam?.thumb && !sel.cam.embed && <img src={sel.cam.thumb} className="w-full mt-1 border border-white/15" />}
          </div>
        )}

        {viewer && (
          <div className="absolute right-5 bottom-5 w-[520px] border border-white/25 bg-black">
            <div className="flex items-center justify-between px-3 py-2 border-b border-white/15"><span className="text-[11px] tracking-[0.2em] uppercase truncate">{viewer.title}</span><span className="flex gap-3">{viewer.link && <button className="text-[10px] text-white/60 hover:text-white" onClick={() => window.open(viewer.link, '_blank')}>Open in browser</button>}<button className="text-white/60 hover:text-white" onClick={() => setViewer(null)}>✕</button></span></div>
            <div className="aspect-video bg-black">
              {viewer.kind === 'device' ? <DeviceCam /> :
                viewer.kind === 'iframe' ? <iframe src={viewer.url} className="w-full h-full border-0" allow="autoplay; fullscreen" sandbox="allow-scripts allow-same-origin allow-presentation" /> :
                viewer.kind === 'video' ? <video src={viewer.url} className="w-full h-full object-contain" autoPlay muted controls /> :
                <RefreshImg src={viewer.url!} />}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function RefreshImg({ src }: { src: string }) {
  const [n, setN] = useState(0);
  useEffect(() => { const i = setInterval(() => setN((x) => x + 1), 8000); return () => clearInterval(i); }, []);
  return <img src={src + (src.includes('?') ? '&' : '?') + '_=' + n} className="w-full h-full object-contain" />;
}

function DeviceCam() {
  const ref = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let stream: MediaStream | null = null;
    navigator.mediaDevices.getUserMedia({ video: true }).then((s) => { stream = s; if (ref.current) ref.current.srcObject = s; }).catch((e) => setErr(e.message || 'Camera unavailable'));
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, []);
  return err ? <div className="p-4 text-[12px] text-white/60">{err}. Check Windows Settings → Privacy → Camera.</div> : <video ref={ref} autoPlay muted playsInline className="w-full h-full object-cover" />;
}
