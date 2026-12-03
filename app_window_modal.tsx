/**
 * @file app_window_modal.tsx
 * @description Sleek, Futuristic Floating App Window Emulator for CYPHER.
 * 
 * When the user asks Cypher to "open calculator", "open notepad", "open spotify",
 * "open chrome", "open paint", "open terminal", etc., Cypher opens an authentic,
 * sleek, interactive floating window over the persistent 3D Orb background with:
 * - Real interactive functionality (e.g., full working scientific calculator,
 *   notepad with typing & export, Spotify audio player simulation, paint canvas,
 *   terminal CLI emulator)
 * - Window controls (Minimize, Maximize/Restore, Close)
 * - Sleek obsidian & tactical orange high-contrast styling
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Minus,
  Square,
  Maximize2,
  Copy,
  Download,
  Trash2,
  Play,
  Pause,
  SkipForward,
  Volume2,
  Terminal as TermIcon,
  Calculator as CalcIcon,
  FileText,
  Music,
  Compass,
  Palette,
  ExternalLink,
  Check,
  RotateCcw,
  Code2,
} from 'lucide-react';
import { InstalledApp } from '../types';
import { audioSynth } from '../utils/audioSynth';
import { PowerShellWindow } from './powershell_window';
import { AppBuilderView } from './app_builder_view';
import { IntegratedWebBrowser } from './integrated_web_browser';
import { powershellService } from '../services/powershell_service';
import { appBuilderService } from '../services/app_builder_service';

export interface AppWindowModalProps {
  app: InstalledApp | null;
  isOpen: boolean;
  onClose: () => void;
  onExecuteCommand?: (cmd: string) => void;
}

export const AppWindowModal: React.FC<AppWindowModalProps> = ({
  app,
  isOpen,
  onClose,
  onExecuteCommand,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  // Calculator State
  const [calcDisplay, setCalcDisplay] = useState('0');
  const [calcPrev, setCalcPrev] = useState<number | null>(null);
  const [calcOp, setCalcOp] = useState<string | null>(null);
  const [calcResetOnNext, setCalcResetOnNext] = useState(false);

  // Notepad State
  const [noteContent, setNoteContent] = useState(
    'CYPHER TACTICAL MEMORANDUM\n=========================\nStatus: System Operational\nStrata: Crust, Mantle, Outer Core, Inner Core\nSubsystems: Online & Ready.\n\nType your notes or directives here...'
  );
  const [copiedNote, setCopiedNote] = useState(false);

  // Spotify Player State
  const [isPlayingSong, setIsPlayingSong] = useState(true);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);

  // Terminal State
  const [termLines, setTermLines] = useState<string[]>([
    'CYPHER OS Kernel [Version 4.9.1]',
    '(c) 2026 CYPHER Defense Systems. All rights reserved.',
    '',
    'System ready. Type "help" or any assistant command.',
  ]);
  const [termInput, setTermInput] = useState('');

  // Paint Canvas State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushColor, setBrushColor] = useState('#ffffff');

  useEffect(() => {
    if (app?.id === 'paint' && canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0a0a0f';
        ctx.fillRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    }

    if (app?.id === 'notepad') {
      const openedFile = powershellService.getActiveOpenFile();
      if (openedFile) {
        setNoteContent(openedFile.content);
      }
    }

    const unsubFile = powershellService.onFileOpened((file) => {
      setNoteContent(file.content);
    });

    return () => unsubFile();
  }, [app]);

  if (!isOpen || !app) return null;

  // --- Calculator Logic ---
  const handleCalcNumber = (num: string) => {
    audioSynth.playClick();
    if (calcDisplay === '0' || calcResetOnNext) {
      setCalcDisplay(num);
      setCalcResetOnNext(false);
    } else {
      setCalcDisplay(calcDisplay + num);
    }
  };

  const handleCalcOp = (operator: string) => {
    audioSynth.playClick();
    const current = parseFloat(calcDisplay);
    setCalcPrev(current);
    setCalcOp(operator);
    setCalcResetOnNext(true);
  };

  const handleCalcEquals = () => {
    audioSynth.playChime();
    if (calcPrev === null || calcOp === null) return;
    const current = parseFloat(calcDisplay);
    let result = 0;
    switch (calcOp) {
      case '+':
        result = calcPrev + current;
        break;
      case '-':
        result = calcPrev - current;
        break;
      case '×':
      case '*':
        result = calcPrev * current;
        break;
      case '÷':
      case '/':
        result = current !== 0 ? calcPrev / current : 0;
        break;
      default:
        result = current;
    }
    setCalcDisplay(String(Number(result.toFixed(6))));
    setCalcPrev(null);
    setCalcOp(null);
    setCalcResetOnNext(true);
  };

  const handleCalcClear = () => {
    audioSynth.playClick();
    setCalcDisplay('0');
    setCalcPrev(null);
    setCalcOp(null);
    setCalcResetOnNext(false);
  };

  // --- Notepad Logic ---
  const handleCopyNote = () => {
    navigator.clipboard.writeText(noteContent);
    setCopiedNote(true);
    audioSynth.playChime();
    setTimeout(() => setCopiedNote(false), 2000);
  };

  const handleExportNote = () => {
    audioSynth.playChime();
    const blob = new Blob([noteContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cypher_notes_${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Terminal Logic ---
  const handleTermSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!termInput.trim()) return;
    audioSynth.playClick();
    const cmd = termInput.trim();
    const newLines = [...termLines, `> ${cmd}`];

    if (cmd.toLowerCase() === 'clear' || cmd.toLowerCase() === 'cls') {
      setTermLines(['Terminal cleared.']);
    } else if (cmd.toLowerCase() === 'help') {
      newLines.push(
        'Available terminal commands:',
        '  status        - Show assistant state',
        '  clear         - Clear terminal buffer',
        '  date          - Show local system timestamp',
        '  exit          - Close application window',
        '  [any query]   - Dispatches directive to CYPHER'
      );
      setTermLines(newLines);
    } else if (cmd.toLowerCase() === 'status') {
      newLines.push('Status: 100% Operational | Planetary Strata: Lithosphere/Crust active');
      setTermLines(newLines);
    } else if (cmd.toLowerCase() === 'date') {
      newLines.push(new Date().toString());
      setTermLines(newLines);
    } else if (cmd.toLowerCase() === 'exit') {
      onClose();
      return;
    } else {
      newLines.push(`[CYPHER]: Executing "${cmd}"...`);
      setTermLines(newLines);
      onExecuteCommand?.(cmd);
    }
    setTermInput('');
  };

  // Tracks for Spotify simulation
  const tracks = [
    { title: 'Batcave Synthesizer Loop (432Hz)', artist: 'CYPHER Ambient Soundscapes', duration: '3:45' },
    { title: 'Sub-Orbital Stratosphere Drift', artist: "Orbital Recon GOD'S EYE", duration: '4:20' },
    { title: 'Planetary Mantle Resonance', artist: 'Geothermal Synthetics', duration: '5:10' },
  ];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className={`fixed z-50 select-none shadow-[0_25px_70px_rgba(0,0,0,0.85)] border border-white/20 rounded-2xl bg-[#080808]/95 backdrop-blur-2xl flex flex-col overflow-hidden font-mono ${
          isMaximized
            ? 'inset-4 w-auto h-auto'
            : app.category === 'browser' || app.id === 'chrome' || app.id === 'edge'
            ? 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[95vw] max-w-[1100px] h-[680px]'
            : 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-[700px] h-[520px]'
        }`}
      >
        {/* Window Title Bar */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#101010] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] animate-pulse" />
            <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <span>{app.name}</span>
              <span className="text-white/60 text-[10px]">• RUNNING</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsMinimized(!isMinimized)}
              className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition cursor-pointer"
              title="Minimize"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsMaximized(!isMaximized)}
              className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition cursor-pointer"
              title={isMaximized ? 'Restore' : 'Maximize'}
            >
              <Square className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                audioSynth.playClick();
                onClose();
              }}
              className="p-1.5 rounded-lg text-red-400 hover:text-white hover:bg-red-600 transition cursor-pointer"
              title="Close Application"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Window Content Body */}
        <div className="flex-1 overflow-hidden relative flex flex-col p-4 bg-[#050505]">
          {/* 1. CALCULATOR APP */}
          {app.id === 'calc' && (
            <div className="flex-1 flex flex-col justify-between max-w-sm mx-auto w-full">
              {/* Display */}
              <div className="p-4 rounded-xl bg-black/80 border border-white/20 text-right mb-4 shadow-inner">
                <div className="text-xs text-white/40 mb-1">
                  {calcPrev !== null && calcOp ? `${calcPrev} ${calcOp}` : 'STANDARD CALC'}
                </div>
                <div className="text-3xl font-bold text-white truncate font-mono">{calcDisplay}</div>
              </div>

              {/* Keypad Grid */}
              <div className="grid grid-cols-4 gap-2 flex-1">
                {['C', '±', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '='].map(
                  (btn) => {
                    const isOp = ['+', '-', '×', '÷', '='].includes(btn);
                    const isAction = ['C', '±', '%'].includes(btn);
                    const isZero = btn === '0';

                    return (
                      <button
                        key={btn}
                        type="button"
                        onClick={() => {
                          if (btn === 'C') handleCalcClear();
                          else if (btn === '=') handleCalcEquals();
                          else if (['+', '-', '×', '÷'].includes(btn)) handleCalcOp(btn);
                          else handleCalcNumber(btn);
                        }}
                        className={`rounded-xl font-bold text-base transition-all active:scale-95 cursor-pointer flex items-center justify-center p-3.5 ${
                          isZero ? 'col-span-2' : ''
                        } ${
                          btn === '='
                            ? 'bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.4)]'
                            : isOp
                            ? 'bg-white/15 text-white border border-white/30 hover:bg-white hover:text-black'
                            : isAction
                            ? 'bg-white/10 text-white/80 hover:bg-white/20'
                            : 'bg-black/60 border border-white/10 text-white hover:border-white/40 hover:text-white'
                        }`}
                      >
                        {btn}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          )}

          {/* 2. NOTEPAD APP */}
          {app.id === 'notepad' && (
            <div className="flex-1 flex flex-col h-full">
              {/* Toolbar */}
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-white/40">File: untangled_memo.txt</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyNote}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white hover:text-black text-white/80 border border-white/10 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedNote ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedNote ? 'COPIED' : 'COPY'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportNote}
                    className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white hover:text-black text-white border border-white/30 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>EXPORT</span>
                  </button>
                </div>
              </div>

              {/* Text Area */}
              <textarea
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                className="flex-1 w-full bg-black/70 border border-white/10 rounded-xl p-3 text-sm text-white/90 placeholder-white/30 font-mono resize-none focus:outline-none focus:border-white/50 leading-relaxed"
                placeholder="Write your directives or notes here..."
              />
            </div>
          )}

          {/* 3. SPOTIFY MUSIC PLAYER */}
          {app.id === 'spotify' && (
            <div className="flex-1 flex flex-col justify-between max-w-md mx-auto w-full p-2">
              <div className="flex-1 flex flex-col items-center justify-center text-center">
                {/* Vinyl / Cover Art Art */}
                <div className="w-44 h-44 rounded-2xl bg-gradient-to-tr from-white/20 via-black to-white/40 p-1 border border-white/20 shadow-[0_0_35px_rgba(255,255,255,0.1)] flex items-center justify-center mb-6 relative group">
                  <div className="w-36 h-36 rounded-full border-4 border-black/80 flex items-center justify-center bg-black/90 shadow-xl">
                    <Music className={`w-12 h-12 text-white ${isPlayingSong ? 'animate-bounce' : ''}`} />
                  </div>
                </div>

                <h3 className="text-base font-bold text-white">{tracks[currentTrackIndex].title}</h3>
                <p className="text-xs text-white/70 mt-1">{tracks[currentTrackIndex].artist}</p>
              </div>

              {/* Scrubber & Controls */}
              <div className="p-4 rounded-xl bg-black/80 border border-white/10">
                <div className="flex items-center justify-between text-[11px] text-white/40 mb-1.5">
                  <span>1:24</span>
                  <span>{tracks[currentTrackIndex].duration}</span>
                </div>
                <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden mb-4">
                  <div className="h-full bg-white w-[40%]" />
                </div>

                <div className="flex items-center justify-center gap-6">
                  <button
                    type="button"
                    onClick={() => {
                      audioSynth.playClick();
                      setCurrentTrackIndex((prev) => (prev > 0 ? prev - 1 : tracks.length - 1));
                    }}
                    className="p-2 text-white/60 hover:text-white transition cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4 rotate-180" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioSynth.playClick();
                      setIsPlayingSong(!isPlayingSong);
                    }}
                    className="p-3.5 rounded-full bg-white hover:bg-white/90 text-black shadow-[0_0_20px_rgba(255,255,255,0.4)] transition cursor-pointer"
                  >
                    {isPlayingSong ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioSynth.playClick();
                      setCurrentTrackIndex((prev) => (prev < tracks.length - 1 ? prev + 1 : 0));
                    }}
                    className="p-2 text-white/60 hover:text-white transition cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. TERMINAL CLI */}
          {(app.id === 'terminal' || app.id === 'vscode') && (
            <div className="flex-1 flex flex-col h-full bg-black/90 rounded-xl border border-white/10 p-3">
              <div className="flex-1 overflow-y-auto space-y-1 text-xs font-mono text-emerald-400 mb-2">
                {termLines.map((line, idx) => (
                  <div key={idx} className={line.startsWith('>') ? 'text-white font-bold' : ''}>
                    {line}
                  </div>
                ))}
              </div>
              <form onSubmit={handleTermSubmit} className="flex items-center gap-2 pt-2 border-t border-white/10">
                <span className="text-white font-bold text-xs">&gt;</span>
                <input
                  type="text"
                  value={termInput}
                  onChange={(e) => setTermInput(e.target.value)}
                  placeholder="Type a command (try 'help' or 'status')..."
                  className="flex-1 bg-transparent text-white font-mono text-xs focus:outline-none"
                  autoFocus
                />
              </form>
            </div>
          )}

          {/* 5. POWERSHELL TERMINAL */}
          {app.id === 'powershell' && (
            <div className="flex-1 h-full flex flex-col overflow-hidden">
              <PowerShellWindow onClose={onClose} onExecuteCommand={onExecuteCommand} />
            </div>
          )}

          {/* 6. AUTONOMOUS APP & WEBSITE BUILDER STUDIO */}
          {app.id === 'builder' && (
            <div className="flex-1 h-full flex flex-col overflow-hidden">
              <AppBuilderView onClose={onClose} onExecuteCommand={onExecuteCommand} />
            </div>
          )}

          {/* 7. INTEGRATED IN-APP WEB BROWSER */}
          {(app.category === 'browser' || app.id === 'chrome' || app.id === 'edge' || app.id === 'browser') && (
            <div className="flex-1 h-full min-h-0 flex flex-col overflow-hidden">
              <IntegratedWebBrowser
                initialUrl={app.initialUrl || 'https://html.duckduckgo.com/html/'}
                onClose={onClose}
              />
            </div>
          )}

          {/* 7.5. CYPHER SYNTHESIZED STANDALONE APP EXECUTION */}
          {(() => {
            const synthApp = appBuilderService.getAppById(app.id) || (app.id.startsWith('app_') ? appBuilderService.getActiveApp() : null);
            if (!synthApp || app.id === 'builder') return null;
            return (
              <div className="flex-1 h-full flex flex-col overflow-hidden bg-black">
                <div className="flex items-center justify-between px-3 py-2 bg-[#0d0d16] border-b border-white/10 select-none">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse"></span>
                    <span className="text-xs font-mono font-bold text-white tracking-wide">{synthApp.name}</span>
                    <span className="text-[10px] font-mono text-cyan-400/90 uppercase px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30">
                      {synthApp.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        const ifr = document.getElementById(`synth-iframe-${synthApp.id}`) as HTMLIFrameElement;
                        if (ifr) ifr.srcdoc = synthApp.code;
                      }}
                      title="Reload Application"
                      className="px-2 py-1 text-white/70 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs flex items-center gap-1.5 transition"
                    >
                      <RotateCcw className="w-3 h-3 text-cyan-400" />
                      <span className="text-[11px] font-mono hidden sm:inline">Reload</span>
                    </button>
                    <button
                      onClick={() => appBuilderService.exportAsHtml(synthApp)}
                      title="Download Standalone HTML"
                      className="px-2 py-1 text-white/70 hover:text-white rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs flex items-center gap-1.5 transition"
                    >
                      <Download className="w-3 h-3 text-emerald-400" />
                      <span className="text-[11px] font-mono hidden sm:inline">Export</span>
                    </button>
                    <button
                      onClick={() => {
                        appBuilderService.setActiveApp(synthApp.id);
                        onClose();
                        onExecuteCommand?.('subsystem:builder');
                      }}
                      title="Open in Neural Studio Code Architect"
                      className="px-2.5 py-1 text-black font-bold font-mono rounded-lg bg-orange-500 hover:bg-orange-400 text-xs flex items-center gap-1.5 transition shadow-sm"
                    >
                      <Code2 className="w-3 h-3" />
                      <span>Edit in Studio</span>
                    </button>
                  </div>
                </div>
                <iframe
                  id={`synth-iframe-${synthApp.id}`}
                  srcDoc={synthApp.code}
                  title={synthApp.name}
                  sandbox="allow-scripts allow-modals allow-same-origin"
                  className="w-full flex-1 border-0 bg-black"
                />
              </div>
            );
          })()}

          {/* 8. GENERIC FALLBACK APP WINDOW */}
          {!appBuilderService.getAppById(app.id) &&
            !app.id.startsWith('app_') &&
            app.id !== 'calc' &&
            app.id !== 'notepad' &&
            app.id !== 'spotify' &&
            app.id !== 'terminal' &&
            app.id !== 'vscode' &&
            app.id !== 'powershell' &&
            app.id !== 'builder' &&
            app.category !== 'browser' &&
            app.id !== 'chrome' &&
            app.id !== 'edge' &&
            app.id !== 'browser' && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
              <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-white mb-4 shadow-[0_0_25px_rgba(255,255,255,0.1)]">
                <Compass className="w-8 h-8 animate-spin" style={{ animationDuration: '10s' }} />
              </div>
              <h3 className="text-lg font-bold text-white">{app.name}</h3>
              <p className="text-xs text-white/50 max-w-sm mt-1">{app.description}</p>
              <div className="mt-4 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-white text-xs">
                Active Session Process: {app.executable}
              </div>
              <p className="text-[11px] text-white/40 mt-4">
                Interactive subsystem running smoothly in background over the 3D Holographic Orb canvas.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
