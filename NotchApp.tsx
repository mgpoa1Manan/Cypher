/**
 * @file NotchApp.tsx
 * @description CYPHER as a Dynamic-Island style notch: a tiny pill at the top-centre of the screen that
 * expands when you hover it. Runs in its own transparent, always-on-top Electron window (route #/notch).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getActiveApiKey, setActiveApiKey, isConfiguredApiKey } from '../config/gemini_config';
import { NotchMic } from './notch_voice';
import { drawAGRing } from './ag_ring';
import { geminiSpeak, stopGemini, GEMINI_VOICES } from '../services/tts_client';

const SPEED_PRESET = 'Reply in one or two short sentences unless I ask for detail. Never explain what you are about to do. Answer simple questions immediately without using tools. Do the task first, ask questions only if you truly cannot proceed. Open apps and websites directly.';
const SWATCHES = ['#ffffff', '#f59e0b', '#22d3ee', '#a78bfa', '#fb7185', '#34d399'];
const FEMALE = /(zira|hazel|susan|aria|jenny|sonia|libby|michelle|natasha|clara|samantha|victoria|karen|moira|tessa|fiona|eva|helena|heera|female|woman)/i;

type Orb = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';
type Mode = 'notch' | 'peek' | 'window';
interface Msg { id: string; role: 'user' | 'cypher'; text: string }
interface Step { tool: string; summary: string; ok: boolean }
interface Pending { id: string; tool: string; summary: string }

const api: any = (typeof window !== 'undefined' && (window as any).electronAPI) || null;
const COLORS: Record<Orb, string> = { idle: '#d4d4d4', listening: '#ffffff', thinking: '#ffffff', speaking: '#ffffff', error: '#ffffff' };

const GLASS_CSS = `
.gl-root{position:fixed;inset:0;color:#fff;overflow:hidden;font-family:Inter,"Segoe UI Variable Text","Segoe UI",sans-serif;-webkit-user-select:none;user-select:none}
.gl-tint{position:absolute;inset:0;background:#000}
.gl-edge{position:absolute;inset:0;pointer-events:none;border:1px solid rgba(255,255,255,.12)}
.gl-card{background:#000;border:1px solid rgba(255,255,255,.18);border-radius:16px}
.gl-bubble-user{background:#fff;color:#000;font-size:14px;font-weight:500}
.gl-btn{background:#000;border:1px solid rgba(255,255,255,.20);transition:background .15s,color .15s,transform .1s}
.gl-btn:hover,.gl-btn.on{background:#fff;color:#000} .gl-btn:active{transform:scale(.94)}
.gl-input{background:#000;border:1px solid rgba(255,255,255,.24)}
.gl-input:focus-within{border-color:#fff}
.gl-chip{background:#000;border:1px solid rgba(255,255,255,.22)}
.gl-serif{font-family:"Cormorant Garamond","Playfair Display",Georgia,serif;font-size:21px;line-height:1.28;font-weight:500;letter-spacing:.01em}
.gl-title{font-weight:300;letter-spacing:.55em}
@keyframes gl-fade{from{opacity:0}to{opacity:1}}
.drag{-webkit-app-region:drag} .nodrag{-webkit-app-region:no-drag}
.gl-scroll::-webkit-scrollbar{width:5px}.gl-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.25);border-radius:3px}
`;

function authHeaders(): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (api?.token) h['X-Cypher-Token'] = api.token;
  return h;
}
function clientKey() { const k = getActiveApiKey(); return isConfiguredApiKey(k) ? k : undefined; }
function stripForSpeech(t: string) {
  return t.replace(/```[\s\S]*?```/g, ' code omitted ').replace(/[*_`#>]/g, '').replace(/https?:\/\/\S+/g, 'link').replace(/\s+/g, ' ').trim();
}

export default function NotchApp() {
  const [mode, setModeState] = useState<Mode>('notch');
  const [material, setMaterial] = useState(false);
  const [idleSeconds, setIdleSeconds] = useState(10);
  const [onTop, setOnTop] = useState(false);
  const [keepOpen, setKeepOpen] = useState(false); // "pin": never shrink back to the notch
  const [orb, setOrb] = useState<Orb>('idle');
  const [level, setLevel] = useState(0);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [needsKey, setNeedsKey] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [startup, setStartup] = useState(false);
  const [version, setVersion] = useState('');
  const [notchCm, setNotchCm] = useState(1.5);
  const [orbColor, setOrbColor] = useState(() => localStorage.getItem('cypher_orb_color') || '#ffffff');
  const [talkKey, setTalkKey] = useState('F12');
  const [talkOk, setTalkOk] = useState(true);
  const [speed, setSpeed] = useState(() => localStorage.getItem('cypher_speed') || 'fast');
  const [custom, setCustom] = useState(() => localStorage.getItem('cypher_custom_instructions') || '');
  const [accent, setAccent] = useState(() => localStorage.getItem('cypher_accent') || '#ffffff');
  const [voicePref, setVoicePref] = useState<{ engine: 'gemini' | 'system'; voice: string }>(() => { try { return JSON.parse(localStorage.getItem('cypher_voice_v2') || ''); } catch { return { engine: 'system', voice: '' }; } });
  const voicePrefRef = useRef(voicePref); voicePrefRef.current = voicePref;
  const [sysVoices, setSysVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => { const l = () => setSysVoices(window.speechSynthesis.getVoices()); l(); window.speechSynthesis.onvoiceschanged = l; }, []);
  const [vw, setVw] = useState(typeof window !== 'undefined' ? window.innerWidth : 300);
  useEffect(() => { const f = () => setVw(window.innerWidth); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);

  const mic = useRef(new NotchMic());
  const abort = useRef<AbortController | null>(null);
  const timer = useRef<number | null>(null);
  const hover = useRef(false);
  const touch = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);
  const msgsRef = useRef<Msg[]>([]);
  msgsRef.current = msgs;
  const live = useRef({ mode: 'notch' as Mode, keepOpen: false, busy: false, listening: false, speaking: false, hasText: false, pending: false, settings: false, idle: 10 });
  live.current = { ...live.current, mode, keepOpen, busy, hasText: input.length > 0, pending: !!pending, settings: showSettings, idle: idleSeconds };

  const setMode = useCallback((m: Mode) => { setModeState(m); api?.win?.setMode(m); }, []);
  const busyNow = () => { const l = live.current; return l.keepOpen || l.busy || l.listening || l.speaking || l.hasText || l.pending || l.settings; };
  const clearTimer = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  const collapseIn = useCallback((ms: number) => {
    clearTimer();
    timer.current = window.setTimeout(() => { if (!busyNow() && live.current.mode !== 'notch') setMode('notch'); else if (live.current.mode !== 'notch') collapseIn(2500); }, ms);
  }, [setMode]);

  /* transparent page so the acrylic shows through */
  useEffect(() => {
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.className = '';
  }, []);

  /* initial state from the shell */
  useEffect(() => {
    api?.win?.getState().then((st: any) => {
      setModeState(st.mode); setMaterial(!!st.material); setIdleSeconds(st.idleSeconds); setOnTop(!!st.windowOnTop); setStartup(!!st.startup); setVersion(st.version || ''); setNotchCm(st.notchCm ?? 1.5); setTalkKey(st.talkKey || 'F12'); setTalkOk(st.talkKeyOk !== false);
      if (st.firstRun) { setNeedsKey(true); setShowSettings(true); setMode('window'); }
    });
    const status = api?.key ? api.key.status() : Promise.resolve({ configured: isConfiguredApiKey(getActiveApiKey()) });
    status.then((s: any) => { if (!s.configured) { setNeedsKey(true); setShowSettings(true); setMode('window'); } });
    const offMode = api?.win?.onMode((m: Mode) => setModeState(m));
    const offSummon = api?.win?.onSummon((d: any) => { clearTimer(); if (d?.listen) startListening(true); });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') stopAll(); };
    window.addEventListener('keydown', onKey);
    // leaving the window alone for a while folds it back into the notch
    const onBlur = () => { if (live.current.mode === 'window' && live.current.idle > 0) collapseIn(live.current.idle * 1000); };
    const onFocus = () => clearTimer();
    window.addEventListener('blur', onBlur); window.addEventListener('focus', onFocus);
    return () => { offMode?.(); offSummon?.(); window.removeEventListener('keydown', onKey); window.removeEventListener('blur', onBlur); window.removeEventListener('focus', onFocus); };
    // eslint-disable-next-line
  }, []);

  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }); }, [msgs, steps, pending, busy]);

  // after work finishes while peeking, give the user a moment to read, then fold away
  useEffect(() => { if (mode === 'peek' && !hover.current && !busyNow()) collapseIn(3500); }, [mode, busy, pending, orb, input, showSettings, keepOpen, collapseIn]);

  /* ---------- pointer: hover (mouse) or tap (touch / tablet mode) ---------- */
  const onEnter = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    hover.current = true; clearTimer();
    if (live.current.mode === 'notch') timer.current = window.setTimeout(() => setMode('peek'), 90);
  };
  const onLeave = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return;
    hover.current = false;
    if (live.current.mode === 'peek') collapseIn(450);
    else if (live.current.mode === 'notch') clearTimer();
  };
  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') {
      touch.current = true;
      if (live.current.mode === 'notch') setMode('peek');
      if (live.current.mode === 'peek') collapseIn(9000); // no hover on touch: fold away after a quiet spell
    }
  };

  /* ---------- speech out ---------- */
  const finishSpeaking = useCallback(() => {
    live.current.speaking = false; mic.current.paused = false;
    setOrb((o) => (o === 'speaking' ? (live.current.listening ? 'listening' : 'idle') : o));
  }, []);
  const systemSpeak = useCallback((clean: string) => {
    const u = new SpeechSynthesisUtterance(clean);
    try { const s = JSON.parse(localStorage.getItem('cypher_assistant_settings_v1') || '{}'); u.rate = s.rate || 1; u.pitch = s.pitch || 1; u.volume = s.volume ?? 0.9; } catch {}
    const vs = window.speechSynthesis.getVoices(), vp = voicePrefRef.current;
    const v = (vp.engine === 'system' && vp.voice && vs.find((x) => x.voiceURI === vp.voice)) || vs.find((x) => FEMALE.test(x.name) && x.lang.startsWith('en'));
    if (v) u.voice = v;
    u.onstart = () => { live.current.speaking = true; mic.current.paused = true; setOrb('speaking'); };
    u.onend = u.onerror = finishSpeaking;
    window.speechSynthesis.speak(u);
  }, [finishSpeaking]);
  const speak = useCallback((text: string) => {
    const clean = stripForSpeech(text); if (!clean) return;
    try { if (JSON.parse(localStorage.getItem('cypher_assistant_settings_v1') || '{}').autoSpeak === false) return; } catch {}
    window.speechSynthesis?.cancel(); stopGemini();
    const vp = voicePrefRef.current;
    if (vp.engine === 'gemini') {
      live.current.speaking = true; mic.current.paused = true; setOrb('speaking');
      geminiSpeak(clean, vp.voice || 'Kore', { volume: 0.95 }).then((r) => { if (r !== 'superseded') finishSpeaking(); }).catch(() => { finishSpeaking(); systemSpeak(clean); });
      return;
    }
    systemSpeak(clean);
  }, [systemSpeak, finishSpeaking]);

  /* ---------- talking to the agent ---------- */
  const applyResult = useCallback((r: any) => {
    if (r.steps?.length) setSteps((p) => [...p, ...r.steps]);
    for (const a of r.clientActions || []) if (a.type === 'timer') {
      setTimeout(() => {
        const t = `${a.label || 'Timer'} is up.`;
        try { new Notification('Cypher', { body: t }); } catch {}
        setMsgs((p) => [...p, { id: crypto.randomUUID(), role: 'cypher', text: t }]); speak(t);
      }, a.seconds * 1000);
    }
    if (r.needsKey) { setNeedsKey(true); setShowSettings(true); setMode('window'); }
    if (r.pending) { setPending(r.pending); setOrb('idle'); if (live.current.mode === 'notch') setMode('peek'); return; }
    setPending(null);
    if (r.answer) { setMsgs((p) => [...p, { id: crypto.randomUUID(), role: 'cypher', text: r.answer }]); speak(r.answer); }
    setOrb((o) => (o === 'thinking' ? 'idle' : o));
  }, [speak, setMode]);

  const send = useCallback(async (text: string) => {
    const prompt = text.trim(); if (!prompt || live.current.busy) return;
    window.speechSynthesis?.cancel();
    if (live.current.mode === 'notch') setMode('peek'); // voice commands pop the notch open so you can see the result
    setInput(''); setSteps([]); setPending(null);
    const history = msgsRef.current.slice(-12).map((m) => ({ sender: m.role === 'user' ? 'user' : 'cypher', text: m.text }));
    setMsgs((p) => [...p, { id: crypto.randomUUID(), role: 'user', text: prompt }]);
    setBusy(true); setOrb('thinking');
    const ctl = new AbortController(); abort.current = ctl;
    try {
      const res = await fetch('/api/agent/chat', { method: 'POST', headers: authHeaders(), signal: ctl.signal, body: JSON.stringify({ prompt, history, clientApiKey: clientKey(), mode: localStorage.getItem('cypher_speed') || 'fast', customInstructions: localStorage.getItem('cypher_custom_instructions') || '' }) });
      applyResult(await res.json());
    } catch (e: any) {
      if (e?.name !== 'AbortError') { setOrb('error'); setMsgs((p) => [...p, { id: crypto.randomUUID(), role: 'cypher', text: 'I lost the connection to my core. Try again.' }]); }
    } finally { setBusy(false); abort.current = null; }
  }, [applyResult, setMode]);

  const decide = useCallback(async (approve: boolean) => {
    if (!pending) return;
    const id = pending.id; setPending(null); setBusy(true); setOrb('thinking');
    const ctl = new AbortController(); abort.current = ctl;
    try {
      const res = await fetch('/api/agent/confirm', { method: 'POST', headers: authHeaders(), signal: ctl.signal, body: JSON.stringify({ id, approve }) });
      applyResult(await res.json());
    } catch (e: any) { if (e?.name !== 'AbortError') setOrb('error'); }
    finally { setBusy(false); abort.current = null; }
  }, [pending, applyResult]);

  /* ---------- listening ---------- */
  const transcribeAndSend = useCallback(async (wav: string, requireWake: boolean) => {
    try {
      const res = await fetch('/api/stt', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ audioBase64: wav, mimeType: 'audio/wav', clientApiKey: clientKey() }) });
      const { text } = await res.json();
      let t = String(text || '').trim(); if (!t) return;
      if (requireWake) {
        const m = t.match(/\b(cypher|cipher|sifer|siphon)\b[\s,.:!-]*/i);
        if (!m) return;
        t = t.slice((m.index || 0) + m[0].length).trim();
        if (!t) { if (live.current.mode === 'notch') setMode('peek'); return; }
      }
      if (/^(stop|cancel|halt|shut up|quiet)[.!]?$/i.test(t)) { stopAll(); return; }
      send(t);
    } catch {}
    // eslint-disable-next-line
  }, [send, setMode]);

  const startListening = useCallback(async (once: boolean) => {
    if (mic.current.active) { mic.current.stop(); live.current.listening = false; setOrb('idle'); setLevel(0); return; }
    window.speechSynthesis?.cancel(); stopGemini(); live.current.speaking = false; mic.current.paused = false;
    live.current.listening = true; setOrb('listening');
    await mic.current.start({
      once, onLevel: setLevel,
      onClip: (wav) => transcribeAndSend(wav, !once),
      onEnd: () => { live.current.listening = false; setLevel(0); setOrb((o) => (o === 'listening' ? 'idle' : o)); },
    });
  }, [transcribeAndSend]);

  const toggleHandsFree = () => {
    if (handsFree) { mic.current.stop(); setHandsFree(false); live.current.listening = false; setOrb('idle'); return; }
    setHandsFree(true); startListening(false);
  };

  const stopAll = useCallback(() => {
    abort.current?.abort(); window.speechSynthesis?.cancel(); stopGemini(); mic.current.stop();
    live.current.listening = false; live.current.speaking = false; setBusy(false); setOrb('idle'); setLevel(0); setPending(null); setHandsFree(false);
  }, []);

  const saveKey = async () => {
    const k = keyInput.trim(); if (k.length < 9) return;
    if (api?.key) await api.key.set(k); else setActiveApiKey(k);
    setKeyInput(''); setNeedsKey(false); setShowSettings(false);
    setMsgs((p) => [...p, { id: crypto.randomUUID(), role: 'cypher', text: 'Neural link established. Ready when you are, Sir.' }]);
  };

  /* ---------- render ---------- */
  const color = orb === 'error' ? '#ff5a5a' : orbColor;
  const lastCypher = [...msgs].reverse().find((m) => m.role === 'cypher');
  const radius = mode === 'notch' ? '0 0 14px 14px' : mode === 'peek' ? '0 0 30px 30px' : '18px';
  const rootStyle: React.CSSProperties = { borderRadius: radius };

  return (
    <div className="gl-root" style={rootStyle} onPointerEnter={onEnter} onPointerLeave={onLeave} onPointerDown={onDown}>
      <style>{GLASS_CSS}</style>
      <div className="gl-tint" style={{ borderRadius: radius }} />
      <div className="gl-edge" style={{ borderRadius: radius, borderTopColor: mode === 'window' ? undefined : 'transparent' }} />

      {mode === 'notch' ? (
        <div key="notch" style={{ animation: 'gl-fade .2s ease both' }} className="absolute inset-0 flex items-center justify-center gap-2 cursor-pointer" onClick={() => setMode('peek')}>
          <OrbDot color={color} level={level} active={orb !== 'idle'} size={vw < 110 ? 8 : 11} />
          {vw >= 110 && <span className="text-[10px] tracking-[0.45em] text-white/85 truncate">{orb === 'thinking' ? 'THINKING' : orb === 'listening' ? 'LISTENING' : 'CYPHER'}</span>}
        </div>
      ) : (
        <div key={mode} style={{ animation: 'gl-fade .22s ease both' }} className="absolute inset-0 flex flex-col">
          {/* header (draggable in window mode) */}
          <div className={`flex items-center gap-3 px-4 pt-3 pb-2 ${mode === 'window' ? 'drag' : ''}`}>
            <OrbDot color={color} level={level} active={orb !== 'idle'} size={24} />
            <div className="flex-1 leading-tight">
              <div className="gl-title text-[13px] text-white">CYPHER</div>
              <div className="text-[10px] tracking-[0.2em] text-white/45 uppercase">{handsFree ? 'hands-free · say "Cypher…"' : orb === 'idle' ? 'standing by' : orb}</div>
            </div>
            <div className="flex gap-1.5 nodrag">
              {mode === 'peek' && <IconBtn title="Open as window" onClick={() => setMode('window')}>⧉</IconBtn>}
              {mode === 'window' && <IconBtn title="Always on top" active={onTop} onClick={() => { const v = !onTop; setOnTop(v); api?.win?.setPref('windowOnTop', v); }}>⊤</IconBtn>}
              {mode === 'peek' && <IconBtn title="Keep open" active={keepOpen} onClick={() => setKeepOpen((v) => !v)}>⚓</IconBtn>}
              <IconBtn title="ARGOS live globe" onClick={() => api?.win?.openArgos()}>◍</IconBtn>
              <IconBtn title="Full console" onClick={() => api?.win?.openConsole()}>⤢</IconBtn>
              <IconBtn title="Settings" active={showSettings} onClick={() => setShowSettings((v) => !v)}>⚙</IconBtn>
              <IconBtn title="Shrink to notch" onClick={() => setMode('notch')}>▾</IconBtn>
            </div>
          </div>

          {/* body */}
          <div ref={scroller} className="gl-scroll flex-1 overflow-y-auto px-4 pb-2 space-y-3 text-[15px]">
            {showSettings && (
              <div className="gl-card p-4 space-y-3">
                <div className="text-[12px] tracking-widest text-white/65">GEMINI API KEY {needsKey && <span className="text-white">· required</span>}</div>
                <div className="flex gap-2">
                  <input value={keyInput} onChange={(e) => setKeyInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && saveKey()} type="password" placeholder="Paste key (starts with AIza…)" className="gl-input flex-1 rounded-xl px-3 py-2.5 text-sm outline-none" />
                  <button onClick={saveKey} className="px-4 rounded-xl bg-white text-black text-sm font-semibold">Save</button>
                </div>
                <div className="text-[12px] text-white/50">Free at aistudio.google.com/apikey. Stored encrypted on this PC only.</div>
                <label className="flex items-center gap-2 text-[13px] text-white/75"><input type="checkbox" checked={handsFree} onChange={toggleHandsFree} /> Hands-free: respond when I say “Cypher” <span className="text-white/35">(uses API calls whenever you speak)</span></label>
                {api && (
                  <>
                    <label className="flex items-center gap-2 text-[13px] text-white/75">Fold into notch after
                      <select value={idleSeconds} onChange={(e) => { const v = Number(e.target.value); setIdleSeconds(v); api.win.setPref('idleSeconds', v); }} className="gl-input rounded-lg px-2 py-1 text-[13px]">
                        <option value={5}>5 s</option><option value={10}>10 s</option><option value={30}>30 s</option><option value={0}>never</option>
                      </select> of not using it
                    </label>
                    <div className="flex items-center gap-2 text-[13px] text-white/75 flex-wrap">Orb colour
                      {SWATCHES.map((c) => <button key={c} title={c} onClick={() => { setOrbColor(c); localStorage.setItem('cypher_orb_color', c); }} style={{ background: c, outline: orbColor === c ? '2px solid #fff' : 'none', outlineOffset: 2 }} className="w-5 h-5 rounded-full border border-white/30" />)}
                      <input type="color" value={orbColor} onChange={(e) => { setOrbColor(e.target.value); localStorage.setItem('cypher_orb_color', e.target.value); }} className="w-6 h-6 bg-transparent border-0 p-0" />
                    </div>
                    <div className="flex items-center gap-2 text-[13px] text-white/75 flex-wrap">App accent
                      {SWATCHES.map((c) => <button key={c} title={c} onClick={() => { setAccent(c); localStorage.setItem('cypher_accent', c); document.documentElement.style.setProperty('--cy-accent', c); }} style={{ background: c, outline: accent === c ? '2px solid #fff' : 'none', outlineOffset: 2 }} className="w-5 h-5 rounded-full border border-white/30" />)}
                      <input type="color" value={accent} onChange={(e) => { setAccent(e.target.value); localStorage.setItem('cypher_accent', e.target.value); document.documentElement.style.setProperty('--cy-accent', e.target.value); }} className="w-6 h-6 bg-transparent border-0 p-0" />
                    </div>
                    <label className="flex items-center gap-2 text-[13px] text-white/75">Talk key
                      <select value={talkKey} onChange={(e) => { setTalkKey(e.target.value); api.win.setPref('talkKey', e.target.value); api.win.getState().then((st: any) => setTalkOk(st.talkKeyOk !== false)); }} className="gl-input rounded-lg px-2 py-1 text-[13px]">
                        <option value="F12">F12 (★ star key)</option><option value="F9">F9</option><option value="F8">F8</option><option value="Insert">Insert</option>
                        <option value="CommandOrControl+Alt+Space">Ctrl + Alt + Space</option><option value="CommandOrControl+Shift+Space">Ctrl + Shift + Space</option>
                      </select>
                    </label>
                    {!talkOk && <div className="text-[12px] text-white/60">Another app is using that key. Pick a different one.</div>}
                    <label className="flex items-center gap-2 text-[13px] text-white/75">Speed
                      <select value={speed} onChange={(e) => { setSpeed(e.target.value); localStorage.setItem('cypher_speed', e.target.value); }} className="gl-input rounded-lg px-2 py-1 text-[13px]"><option value="fast">Fast (recommended)</option><option value="smart">Smart (slower, deeper)</option></select>
                    </label>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[13px] text-white/75">My instructions for Cypher<button className="text-[11px] text-white/55 hover:text-white underline" onClick={() => { setCustom(SPEED_PRESET); localStorage.setItem('cypher_custom_instructions', SPEED_PRESET); }}>Use fast preset</button></div>
                      <textarea value={custom} maxLength={1500} onChange={(e) => { setCustom(e.target.value); localStorage.setItem('cypher_custom_instructions', e.target.value); }} placeholder="e.g. Keep replies short. Call me Sir. Prefer Spotify for music." className="gl-input w-full rounded-lg px-3 py-2 text-[12px] h-20 resize-none outline-none" />
                    </div>
                    <label className="flex items-center gap-2 text-[13px] text-white/75">Voice
                      <select value={`${voicePref.engine}:${voicePref.voice}`} onChange={(e) => { const [engine, ...r] = e.target.value.split(':'); const vp = { engine: engine as 'gemini' | 'system', voice: r.join(':') }; setVoicePref(vp); localStorage.setItem('cypher_voice_v2', JSON.stringify(vp)); setTimeout(() => speak('Good evening. All systems are ready.'), 150); }} className="gl-input rounded-lg px-2 py-1 text-[13px] flex-1 min-w-0">
                        <option value="system:">Automatic (best female on this PC)</option>
                        <optgroup label="Gemini neural voices, female (uses API quota)">{GEMINI_VOICES.map((v) => <option key={v.id} value={`gemini:${v.id}`}>{v.label}</option>)}</optgroup>
                        <optgroup label="Female voices on this PC">{sysVoices.filter((v) => FEMALE.test(v.name)).map((v) => <option key={v.voiceURI} value={`system:${v.voiceURI}`}>{v.name}</option>)}</optgroup>
                        <optgroup label="Other voices on this PC">{sysVoices.filter((v) => !FEMALE.test(v.name)).map((v) => <option key={v.voiceURI} value={`system:${v.voiceURI}`}>{v.name}</option>)}</optgroup>
                      </select>
                    </label>
                    <label className="flex items-center gap-2 text-[13px] text-white/75">Notch size
                      <select value={notchCm} onChange={(e) => { const v = Number(e.target.value); setNotchCm(v); api.win.setPref('notchCm', v); }} className="gl-input rounded-lg px-2 py-1 text-[13px]"><option value={1.5}>1.5 cm</option><option value={2.5}>2.5 cm</option><option value={4}>4 cm</option></select>
                    </label>
                    <label className="flex items-center gap-2 text-[13px] text-white/75"><input type="checkbox" checked={startup} onChange={(e) => { setStartup(e.target.checked); api.win.setPref('startup', e.target.checked); }} /> Start with Windows</label>
                  </>
                )}
                <div className="flex gap-3 text-[12px] text-white/40"><span>{talkKey === 'F12' ? 'F12 (★ key)' : talkKey.replace('CommandOrControl', 'Ctrl')} talk</span><span>Esc stop</span>{version && <span>v{version}</span>}{api && <button className="ml-auto text-white/60 hover:text-white" onClick={() => api.win.quit()}>Quit Cypher</button>}</div>
              </div>
            )}

            {msgs.length === 0 && !showSettings && (
              <div className="text-white/40 text-sm pt-6 text-center leading-relaxed">Ask anything, or tell me what to do.<br /><span className="text-white/28">“Open Spotify and play something chill” · “What’s on my screen?” · “Remind me in 20 minutes”</span></div>
            )}
            {msgs.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex'}>
                <div className={m.role === 'user' ? 'gl-bubble-user max-w-[85%] rounded-2xl rounded-br-md px-4 py-2' : 'max-w-[94%] gl-serif text-white whitespace-pre-wrap'}>{m.text}</div>
              </div>
            ))}
            {steps.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {steps.map((s, i) => <span key={i} className={`gl-chip text-[11px] px-2.5 py-1 rounded-full ${s.ok ? 'text-white/85' : 'text-white/45'}`}>{s.ok ? '✓' : '✕'} {s.summary}</span>)}
              </div>
            )}
            {pending && (
              <div className="gl-card p-4 space-y-3" style={{ borderColor: 'rgba(255,255,255,.7)' }}>
                <div className="text-[11px] tracking-[0.25em] text-white">APPROVAL NEEDED</div>
                <pre className="whitespace-pre-wrap break-words text-[13px] text-white/90 font-mono leading-snug max-h-40 overflow-auto">{pending.summary}</pre>
                <div className="flex gap-2">
                  <button onClick={() => decide(true)} className="flex-1 py-2.5 rounded-xl bg-white text-black font-semibold">Approve</button>
                  <button onClick={() => decide(false)} className="gl-btn flex-1 py-2.5 rounded-xl">Deny</button>
                </div>
              </div>
            )}
            {busy && !pending && <div className="text-white/45 text-sm animate-pulse">thinking…</div>}
          </div>

          {/* input */}
          <div className="p-3 pt-1">
            <div className="gl-input flex items-center gap-2 rounded-full pl-5 pr-1.5 py-1.5">
              <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send(input)} placeholder={needsKey ? 'Add your API key in ⚙ first' : 'Ask Cypher…'} className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-white/35 min-w-0" />
              {(busy || orb === 'speaking') && <button onClick={stopAll} className="w-10 h-10 rounded-full gl-btn" title="Stop (Esc)">■</button>}
              <button onClick={() => startListening(true)} title="Talk" className={`w-10 h-10 rounded-full flex items-center justify-center ${orb === 'listening' ? 'bg-white text-black' : 'gl-btn'}`}>◉</button>
              <button onClick={() => send(input)} disabled={!input.trim() || busy} className="w-10 h-10 rounded-full bg-white text-black disabled:opacity-30 font-bold">↑</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function IconBtn({ children, onClick, title, active }: { children: React.ReactNode; onClick: () => void; title: string; active?: boolean }) {
  return <button onClick={onClick} title={title} className={`gl-btn w-10 h-10 rounded-full text-[15px] flex items-center justify-center ${active ? 'on' : ''}`}>{children}</button>;
}

function OrbDot({ color, level, active, size }: { color: string; level: number; active: boolean; size: number }) {
  const scale = 1 + level * 0.9;
  const S = Math.ceil(size * 2.6);
  const cv = useRef<HTMLCanvasElement>(null);
  const act = useRef(active); act.current = active;
  useEffect(() => {
    const c = cv.current; const ctx = c?.getContext('2d'); if (!c || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = S * dpr; c.height = S * dpr;
    let raf = 0, last = 0, T = 0, prev = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return; // ~30 fps keeps the battery happy
      last = now; T += Math.min(0.1, (now - prev) / 1000) * (act.current ? 2.2 : 1); prev = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, S, S); ctx.translate(S / 2, S / 2);
      drawAGRing(ctx, size, T, act.current ? 1.25 : 1);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [size, S]);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <canvas ref={cv} style={{ position: 'absolute', left: '50%', top: '50%', width: S, height: S, transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />
      <div className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, #fff, ${color} 62%, transparent 80%)`, boxShadow: `0 0 ${active ? 10 : 4}px ${color}`, transform: `scale(${scale})`, transition: 'transform 70ms linear, box-shadow .3s' }} />
    </div>
  );
}
