/** Gemini neural voices (female). Falls back to the caller's system voice if anything fails. */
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

let ctx: AudioContext | null = null;
let src: AudioBufferSourceNode | null = null;
let token = 0;

export function stopGemini() { token++; try { src?.stop(); } catch {} src = null; }

export async function geminiSpeak(text: string, voice: string, o: { volume?: number; onStart?: () => void; onEnd?: () => void } = {}): Promise<void> {
  const mine = ++token;
  try { src?.stop(); } catch {}
  const k = getActiveApiKey();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const tk = (window as any).electronAPI?.token; if (tk) headers['X-Cypher-Token'] = tk;
  const res = await fetch('/api/tts', { method: 'POST', headers, body: JSON.stringify({ text, voice, clientApiKey: isConfiguredApiKey(k) ? k : undefined }) });
  if (!res.ok) throw new Error('tts ' + res.status);
  const { pcm, sampleRate } = await res.json();
  if (!pcm) throw new Error('no audio');
  if (mine !== token) return; // cancelled while downloading
  const bin = atob(pcm), n = bin.length >> 1, f = new Float32Array(n);
  for (let i = 0; i < n; i++) { let v = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); if (v >= 0x8000) v -= 0x10000; f[i] = v / 32768; }
  ctx = ctx || new AudioContext({ sampleRate });
  if (ctx.state === 'suspended') await ctx.resume();
  const buf = ctx.createBuffer(1, n, sampleRate); buf.copyToChannel(f, 0);
  const s = ctx.createBufferSource(); s.buffer = buf;
  const g = ctx.createGain(); g.gain.value = o.volume ?? 0.9;
  s.connect(g); g.connect(ctx.destination); src = s;
  await new Promise<void>((resolve) => { s.onended = () => resolve(); o.onStart?.(); s.start(); });
  o.onEnd?.();
}
