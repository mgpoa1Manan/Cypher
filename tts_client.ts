/**
 * Gemini neural voices (female), streamed: the reply is cut into short chunks, the FIRST chunk (about one
 * sentence) is fetched alone so speech starts in a couple of seconds, and the next chunk is fetched while
 * the current one plays. If the first chunk is not ready in time, the caller falls back to a PC voice.
 */
import { getActiveApiKey, isConfiguredApiKey } from '../config/gemini_config';

export const GEMINI_VOICES: { id: string; label: string }[] = [
  { id: 'Kore', label: 'Kore · firm, composed' }, { id: 'Zephyr', label: 'Zephyr · bright' },
  { id: 'Leda', label: 'Leda · youthful' }, { id: 'Aoede', label: 'Aoede · breezy' },
  { id: 'Callirrhoe', label: 'Callirrhoe · easy-going' }, { id: 'Autonoe', label: 'Autonoe · clear, bright' },
  { id: 'Despina', label: 'Despina · smooth' }, { id: 'Erinome', label: 'Erinome · articulate' },
  { id: 'Laomedeia', label: 'Laomedeia · upbeat' }, { id: 'Achernar', label: 'Achernar · soft' },
  { id: 'Gacrux', label: 'Gacrux · mature' }, { id: 'Pulcherrima', label: 'Pulcherrima · forward' },
  { id: 'Vindemiatrix', label: 'Vindemiatrix · gentle' }, { id: 'Sulafat', label: 'Sulafat · warm' },
];

export type SpeakResult = 'done' | 'stopped' | 'superseded';

let ctx: AudioContext | null = null;
let sources: AudioBufferSourceNode[] = [];
let token = 0;
let stopToken = -1;

export function stopGemini() {
  token++; stopToken = token;
  for (const s of sources) { try { s.stop(); } catch {} }
  sources = [];
}

/** First chunk is short (fast start); the rest are grouped up to ~260 characters. */
export function chunkText(t: string): string[] {
  const clean = t.replace(/\s+/g, ' ').trim();
  const parts = clean.match(/[^.!?]+[.!?]*\s*/g) || (clean ? [clean] : []);
  const out: string[] = []; let cur = '';
  for (const p of parts) {
    const limit = out.length === 0 ? 110 : 260;
    if (cur && (cur + p).length > limit) { out.push(cur.trim()); cur = p; } else cur += p;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.slice(0, 6);
}

async function fetchChunk(text: string, voice: string, c: AudioContext): Promise<AudioBuffer> {
  const k = getActiveApiKey();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const tk = (window as any).electronAPI?.token; if (tk) headers['X-Cypher-Token'] = tk;
  const res = await fetch('/api/tts', { method: 'POST', headers, body: JSON.stringify({ text, voice, clientApiKey: isConfiguredApiKey(k) ? k : undefined }) });
  if (!res.ok) throw new Error('tts ' + res.status);
  const { pcm, sampleRate } = await res.json();
  if (!pcm) throw new Error('no audio');
  const bin = atob(pcm), n = bin.length >> 1, f = new Float32Array(n);
  for (let i = 0; i < n; i++) { let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); if (v >= 0x8000) v -= 0x10000; f[i] = v / 32768; }
  const buf = c.createBuffer(1, n, sampleRate); buf.copyToChannel(f, 0);
  return buf;
}

export async function geminiSpeak(
  text: string, voice: string,
  o: { volume?: number; onStart?: () => void; onEnd?: () => void; firstChunkTimeoutMs?: number } = {},
): Promise<SpeakResult> {
  const mine = ++token;
  for (const s of sources) { try { s.stop(); } catch {} }
  sources = [];
  const status = (): SpeakResult => (stopToken === token ? 'stopped' : 'superseded');
  const chunks = chunkText(text);
  if (!chunks.length) return 'done';
  ctx = ctx || new AudioContext({ sampleRate: 24000 });
  const c = ctx; if (c.state === 'suspended') await c.resume();
  const prefetch = (i: number) => { const p = fetchChunk(chunks[i], voice, c); p.catch(() => {}); return p; };

  const first = prefetch(0);
  const buf0 = await Promise.race([first, new Promise<never>((_, rej) => setTimeout(() => rej(new Error('tts timeout')), o.firstChunkTimeoutMs ?? 9000))]);
  if (mine !== token) return status();

  const gain = c.createGain(); gain.gain.value = o.volume ?? 0.9; gain.connect(c.destination);
  let startAt = c.currentTime + 0.03;
  let last = null as AudioBufferSourceNode | null;
  const play = (b: AudioBuffer) => {
    const s = c.createBufferSource(); s.buffer = b; s.connect(gain);
    startAt = Math.max(startAt, c.currentTime + 0.02); s.start(startAt); startAt += b.duration;
    sources.push(s); last = s;
  };
  o.onStart?.(); play(buf0);

  let next: Promise<AudioBuffer> | null = chunks.length > 1 ? prefetch(1) : null;
  for (let i = 1; i < chunks.length; i++) {
    let b: AudioBuffer;
    try { b = await next!; } catch { break; } // a later chunk failing just ends speech early
    if (mine !== token) return status();
    next = i + 1 < chunks.length ? prefetch(i + 1) : null;
    play(b);
  }
  await new Promise<void>((res) => { const l = last as AudioBufferSourceNode | null; if (!l) return res(); l.onended = () => res(); });
  if (mine !== token) return status();
  o.onEnd?.();
  return 'done';
}
