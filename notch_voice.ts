/**
 * Mic capture with voice-activity detection. Produces 16 kHz mono WAV clips.
 * Used instead of webkitSpeechRecognition, which does not work inside Electron.
 */

const WORKLET = `
class Cap extends AudioWorkletProcessor {
  process(inputs) { const c = inputs[0] && inputs[0][0]; if (c) this.port.postMessage(c.slice(0)); return true; }
}
registerProcessor('cap', Cap);`;

function downsample(buf: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return buf;
  const ratio = from / to;
  const out = new Float32Array(Math.floor(buf.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const s = Math.floor(i * ratio), e = Math.min(buf.length, Math.floor((i + 1) * ratio));
    let sum = 0; for (let j = s; j < e; j++) sum += buf[j];
    out[i] = sum / Math.max(1, e - s);
  }
  return out;
}

function toWavBase64(samples: Float32Array, rate: number): string {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buf);
  let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export interface ListenOptions {
  /** stop after the first utterance (push-to-talk). false = keep listening (hands-free). */
  once: boolean;
  onLevel?: (level: number) => void;
  onSpeechStart?: () => void;
  onClip: (wavBase64: string) => void;
  onEnd?: (reason: 'done' | 'timeout' | 'stopped' | 'error') => void;
}

export class NotchMic {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private node: AudioWorkletNode | null = null;
  public paused = false; // set true while Cypher is speaking so it doesn't hear itself
  private running = false;

  get active() { return this.running; }

  async start(opts: ListenOptions) {
    if (this.running) return;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    } catch { opts.onEnd?.('error'); return; }
    this.running = true;
    const ctx = new AudioContext();
    this.ctx = ctx;
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const src = ctx.createMediaStreamSource(this.stream);
    const node = new AudioWorkletNode(ctx, 'cap');
    this.node = node;
    src.connect(node);

    const rate = ctx.sampleRate;
    const preRoll: Float32Array[] = [];
    const preRollMax = Math.ceil((rate * 0.35) / 128);
    let clip: Float32Array[] = [];
    let speaking = false, silentFor = 0, speechFor = 0, floor = 0.006, idleFor = 0;
    const frameSec = 128 / rate;

    const finish = (reason: 'done' | 'timeout' | 'stopped') => { this.stop(); opts.onEnd?.(reason); };

    node.port.onmessage = (ev) => {
      if (!this.running) return;
      const f: Float32Array = ev.data;
      if (this.paused) { preRoll.length = 0; return; }
      let sum = 0; for (let i = 0; i < f.length; i++) sum += f[i] * f[i];
      const rms = Math.sqrt(sum / f.length);
      opts.onLevel?.(Math.min(1, rms * 12));
      const threshold = Math.max(0.018, floor * 3.2);
      const loud = rms > threshold;
      if (!speaking && !loud) floor = floor * 0.98 + rms * 0.02; // adapt to room noise

      if (!speaking) {
        preRoll.push(f); if (preRoll.length > preRollMax) preRoll.shift();
        idleFor += frameSec;
        if (loud) { speaking = true; speechFor = 0; silentFor = 0; clip = [...preRoll]; opts.onSpeechStart?.(); }
        else if (opts.once && idleFor > 9) finish('timeout');
        return;
      }
      clip.push(f);
      speechFor += frameSec;
      if (loud) silentFor = 0; else silentFor += frameSec;
      if (silentFor > 0.85 || speechFor > 30) {
        const total = clip.reduce((n, c) => n + c.length, 0);
        const all = new Float32Array(total); let o = 0; for (const c of clip) { all.set(c, o); o += c.length; }
        const dur = total / rate;
        speaking = false; clip = []; preRoll.length = 0; idleFor = 0;
        if (dur > 0.5) {
          opts.onClip(toWavBase64(downsample(all, rate, 16000), 16000));
          if (opts.once) finish('done');
        }
      }
    };
  }

  stop() {
    this.running = false;
    try { this.node?.disconnect(); } catch {}
    try { this.stream?.getTracks().forEach((t) => t.stop()); } catch {}
    try { this.ctx?.close(); } catch {}
    this.node = null; this.stream = null; this.ctx = null;
  }
}
