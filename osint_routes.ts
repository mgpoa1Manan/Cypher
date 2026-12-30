/**
 * Live OSINT data + neural text-to-speech, proxied through the local server (no CORS problems, cached to
 * respect upstream rate limits). Every source here is a public, legitimate API:
 *  USGS (earthquakes) · airplanes.live / OpenSky (aircraft) · wheretheiss.at (ISS) · NASA EONET (wildfires,
 *  storms, volcanoes...) · Windy Webcams (public webcams, needs a FREE key from api.windy.com/keys).
 */
import type { Express, Request } from 'express';
import { guard, getAi } from './agent';

const cache = new Map<string, { t: number; v: any }>();
async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const c = cache.get(key);
  if (c && Date.now() - c.t < ttlMs) return c.v;
  const v = await fn();
  cache.set(key, { t: Date.now(), v });
  if (cache.size > 300) { const first = cache.keys().next().value; if (first) cache.delete(first); }
  return v;
}
async function getJson(url: string, headers: Record<string, string> = {}) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Cypher/1.0 (desktop assistant)', Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`${new URL(url).host} returned ${r.status}`);
  return r.json();
}
const isNum = (v: any): v is number => typeof v === 'number' && isFinite(v);
const clampN = (v: any, lo: number, hi: number, d: number) => { const n = Number(v); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; };

export function pickEmbed(player: any): string | undefined {
  for (const k of ['live', 'day', 'month', 'year', 'lifetime']) {
    const v = player?.[k];
    if (typeof v === 'string' && v) return v;
    if (v && typeof v.embed === 'string') return v.embed;
  }
  return undefined;
}

export const mapQuakes = (j: any) => (j?.features || []).map((f: any) => ({
  id: f.id, lon: f.geometry?.coordinates?.[0], lat: f.geometry?.coordinates?.[1], depth: f.geometry?.coordinates?.[2],
  mag: f.properties?.mag, place: f.properties?.place, time: f.properties?.time, url: f.properties?.url,
})).filter((q: any) => isNum(q.lat) && isNum(q.lon));

export const mapEvents = (j: any) => (j?.events || []).map((ev: any) => {
  const g = [...(ev.geometry || [])].reverse().find((x: any) => x?.coordinates);
  let c = g?.coordinates; if (Array.isArray(c?.[0])) c = Array.isArray(c[0][0]) ? c[0][0] : c[0];
  return { id: ev.id, title: ev.title, category: ev.categories?.[0]?.title || 'Event', lon: c?.[0], lat: c?.[1], date: g?.date, url: ev.sources?.[0]?.url || ev.link };
}).filter((e: any) => isNum(e.lat) && isNum(e.lon));

export const mapWindy = (j: any) => (j?.webcams || []).map((w: any) => ({
  id: String(w.webcamId), title: w.title, city: w.location?.city, country: w.location?.country,
  lat: w.location?.latitude, lon: w.location?.longitude,
  thumb: w.images?.current?.preview || w.images?.current?.thumbnail, embed: pickEmbed(w.player), status: w.status,
})).filter((c: any) => isNum(c.lat) && isNum(c.lon));

const VOICES = ['Zephyr', 'Kore', 'Leda', 'Aoede', 'Callirrhoe', 'Autonoe', 'Despina', 'Erinome', 'Laomedeia', 'Achernar', 'Gacrux', 'Pulcherrima', 'Vindemiatrix', 'Sulafat'];
let goodTts: string | null = null;
const withTimeout = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('TTS timeout')), ms))]);
const TTS_MODELS = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts', 'gemini-3.1-flash-tts-preview'];

export function registerOsintRoutes(app: Express) {
  const route = (p: string, fn: (req: Request) => Promise<any>) =>
    app.get(p, guard, async (req, res) => {
      try { res.json(await fn(req)); } catch (e: any) { res.status(502).json({ error: e?.message || 'upstream failed', items: [] }); }
    });

  route('/api/osint/quakes', () => cached('quakes', 120_000, async () => ({ items: mapQuakes(await getJson('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson')) })));

  route('/api/osint/events', () => cached('events', 600_000, async () => ({ items: mapEvents(await getJson('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=250')) })));

  route('/api/osint/iss', () => cached('iss', 4_000, async () => {
    const j = await getJson('https://api.wheretheiss.at/v1/satellites/25544');
    return { items: isNum(j.latitude) ? [{ id: 'iss', lat: j.latitude, lon: j.longitude, alt: j.altitude, speed: j.velocity, visibility: j.visibility, time: j.timestamp }] : [] };
  }));

  route('/api/osint/aircraft', (req) => {
    const lat = clampN(req.query.lat, -89, 89, 20), lon = clampN(req.query.lon, -180, 180, 0), r = Math.round(clampN(req.query.radius, 10, 250, 250));
    return cached(`ac:${lat.toFixed(1)},${lon.toFixed(1)},${r}`, 15_000, async () => {
      try {
        const j = await getJson(`https://api.airplanes.live/v2/point/${lat.toFixed(3)}/${lon.toFixed(3)}/${r}`);
        const items = (j.ac || []).filter((a: any) => isNum(a.lat) && isNum(a.lon)).map((a: any) => ({
          id: a.hex, lat: a.lat, lon: a.lon, callsign: String(a.flight || '').trim(), reg: a.r, type: a.t,
          alt: a.alt_baro === 'ground' ? 0 : a.alt_baro, speed: a.gs, track: a.track,
        }));
        return { items, source: 'airplanes.live' };
      } catch {
        const j = await getJson('https://opensky-network.org/api/states/all');
        const items = (j.states || []).filter((s: any) => isNum(s[5]) && isNum(s[6])).slice(0, 6000).map((s: any) => ({
          id: s[0], callsign: String(s[1] || '').trim(), country: s[2], lon: s[5], lat: s[6],
          alt: isNum(s[7]) ? Math.round(s[7] * 3.28084) : undefined, speed: isNum(s[9]) ? Math.round(s[9] * 1.944) : undefined, track: s[10],
        }));
        return { items, source: 'opensky' };
      }
    });
  });

  route('/api/osint/cams', async (req) => {
    const key = process.env.WINDY_API_KEY || String(req.query.key || '');
    if (!key || key.length < 8) return { needsKey: true, items: [] };
    const lat = clampN(req.query.lat, -89, 89, 0), lon = clampN(req.query.lon, -180, 180, 0), r = Math.round(clampN(req.query.radius, 5, 250, 250));
    try {
      return await cached(`cams:${lat.toFixed(1)},${lon.toFixed(1)},${r},${key.slice(-4)}`, 300_000, async () => ({
        items: mapWindy(await getJson(`https://api.windy.com/webcams/api/v3/webcams?nearby=${lat.toFixed(4)},${lon.toFixed(4)},${r}&limit=50&include=images,location,player&lang=en`, { 'x-windy-api-key': key })),
      }));
    } catch (e: any) {
      if (/40[13]/.test(String(e?.message))) return { needsKey: true, items: [], error: 'Windy rejected that key.' };
      throw e;
    }
  });

  // neural female voices (Gemini TTS). Returns raw 24 kHz 16-bit mono PCM, base64.
  app.post('/api/tts', guard, async (req, res) => {
    const { text, voice, clientApiKey } = req.body || {};
    const ai = getAi(clientApiKey);
    if (!ai) { res.status(401).json({ error: 'No API key.' }); return; }
    const v = VOICES.includes(voice) ? voice : 'Kore';
    const t = String(text || '').trim().slice(0, 700);
    if (!t) { res.status(400).json({ error: 'No text.' }); return; }
    let last = '';
    const order = [goodTts, ...TTS_MODELS].filter((m, i, a): m is string => !!m && a.indexOf(m) === i);
    for (const model of order) {
      try {
        const resp: any = await withTimeout(ai.models.generateContent({
          model, contents: [{ role: 'user', parts: [{ text: `Say in a calm, refined, warm voice: ${t}` }] }],
          config: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: v } } } },
        }), 20000);
        const part = resp.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData?.data);
        if (part) { goodTts = model; res.json({ pcm: part.inlineData.data, sampleRate: 24000, voice: v, model }); return; }
      } catch (e: any) { last = e?.message || String(e); }
    }
    res.status(502).json({ error: last || 'TTS unavailable.' });
  });
}
