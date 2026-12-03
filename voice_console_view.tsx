/**
 * @file voice_console_view.tsx
 * @description Cypher Acoustic Voice Architecture Console & Skill Explorer.
 * 
 * Provides:
 * - Skill Catalog and Intent Registry viewer
 * - One-click Intent Triggering with simulated voice pipeline
 * - Real-time Earcon audio chime testing
 * - Slot resolution and sample utterances
 * - Voice Card inspector
 */

import React, { useState, useEffect } from 'react';
import {
  Radio,
  Volume2,
  Sparkles,
  ShieldAlert,
  Palette,
  Globe,
  LayoutGrid,
  HelpCircle,
  Play,
  CheckCircle2,
  Mic,
  Music,
  ChevronRight,
  Terminal,
  Download,
  Copy,
  Check,
  Cpu,
  Wifi,
  WifiOff,
  ExternalLink,
} from 'lucide-react';
import { voiceSkillsService } from '../services/voice_skills_service';
import { audioEarcons } from '../services/audio_earcons';
import { ScreenTab, VoiceCard, VoiceIntent, VoiceSkill } from '../types';

interface VoiceConsoleViewProps {
  onExecuteCommand: (command: string) => void;
  onNavigateTab: (tab: ScreenTab) => void;
}

export const VoiceConsoleView: React.FC<VoiceConsoleViewProps> = ({
  onExecuteCommand,
  onNavigateTab,
}) => {
  const skills = voiceSkillsService.getSkills();
  const [activeTab, setActiveTab] = useState<'catalog' | 'python_brain'>('catalog');
  const [selectedSkill, setSelectedSkill] = useState<VoiceSkill>(skills[0]);
  const [activeCard, setActiveCard] = useState<VoiceCard | null>(null);
  const [testResult, setTestResult] = useState<string>('');
  const [isPythonOnline, setIsPythonOnline] = useState<boolean>(false);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);

  // Check Python Voice Brain connection status
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/voice/status');
        if (res.ok) {
          const data = await res.json();
          setIsPythonOnline(data.online);
        }
      } catch {
        setIsPythonOnline(false);
      }
    };
    checkStatus();
    const interval = setInterval(checkStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const getSkillIcon = (iconName: string) => {
    switch (iconName) {
      case 'Radio':
        return <Radio className="w-4 h-4 text-[var(--theme-accent,#00D8FF)]" />;
      case 'ShieldAlert':
        return <ShieldAlert className="w-4 h-4 text-white" />;
      case 'Palette':
        return <Palette className="w-4 h-4 text-[#FF007F]" />;
      case 'Globe':
        return <Globe className="w-4 h-4 text-[#00FF66]" />;
      case 'LayoutGrid':
        return <LayoutGrid className="w-4 h-4 text-[#F5A623]" />;
      case 'Sparkles':
        return <Sparkles className="w-4 h-4 text-[#E2E8F0]" />;
      default:
        return <HelpCircle className="w-4 h-4 text-[var(--theme-accent,#00D8FF)]" />;
    }
  };

  const handleTestIntent = (intent: VoiceIntent, utterance: string) => {
    // 1. Play authentic Wake Earcon
    audioEarcons.playWakeChime();

    const cleanCommand = utterance.replace(/\{(\w+)\}/g, (match, slot) => {
      if (slot === 'target') return 'cloudflare.com';
      if (slot === 'theme') return 'Cobalt Horizon';
      if (slot === 'style') return 'Quantum Singularity';
      if (slot === 'direction') return 'left';
      if (slot === 'app') return 'Calculator';
      if (slot === 'fact') return 'my favorite protocol is TLS 1.3';
      return match;
    });

    setTestResult(`Invoked: "Cypher, ${cleanCommand}" (Skill: ${selectedSkill.name})`);

    // 2. Generate Voice Card
    setTimeout(() => {
      audioEarcons.playConfirmationChime();
      const card = voiceSkillsService.createVoiceCard({
        title: intent.name,
        subtitle: `${selectedSkill.name} • Directive Executed`,
        text: `Successfully executed intent ${intent.name} via Cypher Voice Architecture. Directive: "${cleanCommand}".`,
        intentName: intent.name,
        skillName: selectedSkill.name,
        suggestions: [
          "Cypher, what's my flash briefing?",
          'Cypher, switch theme to Cobalt Horizon',
          'Cypher, switch theme to Solar Helios',
          'Cypher, run recon on cloudflare.com',
        ],
      });
      setActiveCard(card);
    }, 350);

    // 3. Dispatch to main assistant pipeline
    onExecuteCommand(cleanCommand);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#03060C] text-[#E0F7FF] p-4 md:p-6 overflow-y-auto select-none">
      {/* Header Banner */}
      <div className="border-b border-white/10 pb-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Radio className="w-6 h-6 text-[var(--theme-accent,#00D8FF)] animate-pulse" />
              <h1 className="text-xl md:text-2xl font-bold font-mono tracking-wider text-white">
                CYPHER ACOUSTIC VOICE ARCHITECTURE
              </h1>
            </div>
            <p className="text-xs font-mono text-white/60 mt-1">
              Skills, Intent Resolution, Web Audio Acoustic Earcons & Visual Voice Directives.
            </p>
          </div>

          {/* Sound Effect Quick Trigger Test */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-white/50 flex items-center gap-1">
              <Music className="w-3.5 h-3.5 text-[var(--theme-accent,#00D8FF)]" /> Earcons:
            </span>
            <button
              onClick={() => audioEarcons.playWakeChime()}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/20 text-xs font-mono text-[var(--theme-accent,#00D8FF)] flex items-center gap-1 transition-all"
              title="Test Wake Chime"
            >
              <Volume2 className="w-3 h-3" /> Wake
            </button>
            <button
              onClick={() => audioEarcons.playConfirmationChime()}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/20 text-xs font-mono text-[var(--theme-accent,#00D8FF)] flex items-center gap-1 transition-all"
              title="Test Confirmation Chime"
            >
              <CheckCircle2 className="w-3 h-3" /> Confirm
            </button>
            <button
              onClick={() => audioEarcons.playStopChime()}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/20 text-xs font-mono text-amber-400 flex items-center gap-1 transition-all"
              title="Test Stop Chime"
            >
              <Volume2 className="w-3 h-3" /> Stop
            </button>
          </div>
        </div>
      </div>

      {/* Subsystem Sub-Tabs */}
      <div className="flex items-center gap-3 border-b border-white/10 pb-3 mb-6">
        <button
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold tracking-wider transition-all flex items-center gap-2 ${
            activeTab === 'catalog'
              ? 'bg-[var(--theme-accent,#00D8FF)] text-black shadow-[0_0_15px_rgba(0,216,255,0.4)]'
              : 'bg-white/5 text-white/70 hover:text-white hover:bg-white/10 border border-white/10'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>VOICE SKILLS & INTENTS</span>
        </button>

        <button
          onClick={() => setActiveTab('python_brain')}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold tracking-wider transition-all flex items-center gap-2 ${
            activeTab === 'python_brain'
              ? 'bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.4)]'
              : 'bg-white/5 text-white/70 hover:text-white hover:bg-white/10 border border-white/10'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>PYTHON VOICE BRAIN (OFFLINE CORE)</span>
          <span className={`w-2 h-2 rounded-full ${isPythonOnline ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
        </button>
      </div>

      {activeTab === 'python_brain' ? (
        /* Python Voice Brain Control Center */
        <div className="flex flex-col gap-6">
          {/* Status & Architecture Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono uppercase text-white/40">Bridge Status</span>
                  <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                    isPythonOnline
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}>
                    {isPythonOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                    {isPythonOnline ? 'Online & Linked' : 'Standby (Ready)'}
                  </span>
                </div>
                <h3 className="text-sm font-bold font-mono text-white">CYPHER Voice Engine</h3>
                <p className="text-xs text-white/60 mt-1 font-sans">
                  Connected to <code className="text-cyan-400 font-mono">/api/voice/command</code>. Spoken voice commands instantly manipulate this web app in real time.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono uppercase text-white/40">Keyword Recognition</span>
                  <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-mono font-bold">
                    CYPHER (Strict)
                  </span>
                </div>
                <h3 className="text-sm font-bold font-mono text-white">Wake Word Filter</h3>
                <p className="text-xs text-white/60 mt-1 font-sans">
                  Keyword switched from &quot;Alexa&quot; to <strong className="text-cyan-400 font-mono">&quot;Cypher&quot;</strong>. Say &quot;Cypher play synth&quot; or &quot;Hey Cypher, who is Alan Turing&quot;.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono uppercase text-white/40">Offline Reliability</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono font-bold">
                    100% Offline
                  </span>
                </div>
                <h3 className="text-sm font-bold font-mono text-white">Autonomous Voice Core</h3>
                <p className="text-xs text-white/60 mt-1 font-sans">
                  Uses local <code className="text-white font-mono">pyttsx3</code> offline TTS engine and fallback dictionaries. Operates seamlessly without internet.
                </p>
              </div>
            </div>
          </div>

          {/* Quick File Downloads & Setup */}
          <div className="p-4 rounded-2xl bg-black/60 border border-cyan-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                <Terminal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-mono font-bold text-white flex items-center gap-2">
                  <span>cypher_voice_brain.py</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-white/70">Modified Voice Engine</span>
                </h3>
                <p className="text-xs text-white/60 font-sans mt-0.5">
                  Run locally on your Windows, Mac, or Linux desktop. Connects your microphone directly to CYPHER.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <a
                href="/api/voice/download-brain"
                download="cypher_voice_brain.py"
                className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-black font-mono font-bold text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>Download .py</span>
              </a>

              <a
                href="/api/voice/download-requirements"
                download="requirements.txt"
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-mono font-bold text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>requirements.txt</span>
              </a>

              <button
                onClick={() => {
                  fetch('/cypher_voice_brain.py')
                    .then((r) => r.text())
                    .then((t) => {
                      navigator.clipboard.writeText(t);
                      setCopiedScript(true);
                      setTimeout(() => setCopiedScript(false), 2000);
                    })
                    .catch(() => {});
                }}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-mono font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95"
              >
                {copiedScript ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedScript ? 'Copied!' : 'Copy Code'}</span>
              </button>
            </div>
          </div>

          {/* Offline Voice Directives Testing Matrix */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-bold text-white/80 uppercase tracking-wider">
                Directives Test Bench (Keyword: Cypher)
              </h3>
              <span className="text-[11px] font-mono text-cyan-400">Click to execute simulated voice directive</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                { cmd: 'who is Alan Turing', label: 'Who Is (Wikipedia / Archive)', tag: 'Knowledge' },
                { cmd: 'are you single', label: 'Are You Single (Wi-Fi Banter)', tag: 'Banter' },
                { cmd: 'date', label: 'Date (Headache Banter)', tag: 'Banter' },
                { cmd: 'tell me a joke', label: 'Joke of the Day (Tech Humor)', tag: 'Humor' },
                { cmd: 'what time is it', label: 'Current Time (Offline Clock)', tag: 'Time' },
                { cmd: 'play cosmic synth', label: 'Play Media (YouTube / Stream)', tag: 'Media' },
                { cmd: 'generate code space shooter', label: 'Generate Code (Neural Studio)', tag: 'Synthesis' },
                { cmd: 'open calculator', label: 'Open App (Calculator)', tag: 'OS Launch' },
                { cmd: 'search quantum computing', label: 'Search Web (Query)', tag: 'Web' },
                { cmd: 'shutdown', label: 'Shutdown System (Hibernate Sequence)', tag: 'System' },
                { cmd: 'restart', label: 'Restart System (Reboot Sequence)', tag: 'System' },
              ].map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    audioEarcons.playWakeChime();
                    setTestResult(`Executed voice command: "Cypher, ${item.cmd}"`);
                    onExecuteCommand(item.cmd);
                  }}
                  className="p-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-500/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/10 text-cyan-300 border border-white/10">
                      {item.tag}
                    </span>
                    <Play className="w-3.5 h-3.5 text-white/40 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold font-mono text-white group-hover:text-cyan-300 transition-colors">
                      &ldquo;Cypher, {item.cmd}&rdquo;
                    </h4>
                    <p className="text-[11px] text-white/60 font-sans mt-0.5">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Terminal Guide */}
          <div className="p-4 rounded-xl bg-black/80 border border-white/15 font-mono text-xs">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-white/10 text-white/60">
              <span className="flex items-center gap-1.5 text-cyan-400 font-bold">
                <Terminal className="w-4 h-4" /> Quick Terminal Execution Guide
              </span>
              <span className="text-[10px] text-white/40">Python 3.8+ Required</span>
            </div>
            <div className="space-y-2 text-white/90">
              <p className="text-white/50 text-[11px]"># 1. Install dependencies</p>
              <div className="p-2 rounded bg-white/5 border border-white/10 text-emerald-400 font-mono text-[11px]">
                pip install -r requirements.txt
              </div>
              <p className="text-white/50 text-[11px] mt-2"># 2. Run CYPHER Voice Brain with wake word &quot;CYPHER&quot;</p>
              <div className="p-2 rounded bg-white/5 border border-white/10 text-cyan-300 font-mono text-[11px]">
                python cypher_voice_brain.py
              </div>
              <p className="text-[11px] text-white/50 mt-2">
                * When speaking into your microphone, say: <strong className="text-white">&quot;Cypher, open calculator&quot;</strong> or <strong className="text-white">&quot;Cypher, generate code space game&quot;</strong>. The Python engine will speak via offline pyttsx3 and immediately control this web app!
              </p>
            </div>
          </div>
        </div>
      ) : (
      /* Main Grid: Left Skills Catalog | Right Intent Inspector & Voice Card */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        {/* Left: Installed Skills */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono font-bold tracking-wider text-white/80 uppercase">
              Registered Cypher Skills ({skills.length})
            </h2>
            <span className="text-[11px] font-mono text-[var(--theme-accent,#00D8FF)]">Voice Service Matrix</span>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-[520px] pr-1">
            {skills.map((skill) => {
              const isSelected = selectedSkill.id === skill.id;
              return (
                <div
                  key={skill.id}
                  onClick={() => setSelectedSkill(skill)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white/10 border-[var(--theme-accent,#00D8FF)] shadow-[0_0_15px_rgba(0,216,255,0.2)]'
                      : 'bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-black/50 border border-white/10">
                        {getSkillIcon(skill.iconName)}
                      </div>
                      <div>
                        <h3 className="text-sm font-bold font-mono text-white flex items-center gap-2">
                          {skill.name}
                        </h3>
                        <p className="text-xs text-white/60 line-clamp-1 mt-0.5">
                          {skill.description}
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 transition-transform ${
                        isSelected ? 'text-[var(--theme-accent,#00D8FF)] translate-x-0.5' : 'text-white/20'
                      }`}
                    />
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-white/40">
                    <span>Invocation: "{skill.invocationPhrase}"</span>
                    <span className="text-[var(--theme-accent,#00D8FF)]">{skill.intents.length} intents</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Flash Briefing Trigger Action Card */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-white/5 to-white/10 border border-white/10 mt-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-[var(--theme-accent,#00D8FF)]" />
                <span className="text-xs font-mono font-bold text-white uppercase">One-Click Flash Briefing</span>
              </div>
              <button
                onClick={() => {
                  audioEarcons.playWakeChime();
                  onExecuteCommand("what's my flash briefing");
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--theme-accent,#00D8FF)] hover:opacity-90 text-black text-xs font-mono font-bold flex items-center gap-1.5 transition-all shadow-md"
              >
                <Play className="w-3 h-3 fill-current" /> Play Briefing
              </button>
            </div>
          </div>
        </div>

        {/* Right: Selected Skill Intents & Live Voice Card Inspector */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Skill Detail Box */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-black/60 border border-white/10">
                  {getSkillIcon(selectedSkill.iconName)}
                </div>
                <div>
                  <h3 className="text-base font-bold font-mono text-white">{selectedSkill.name}</h3>
                  <p className="text-xs text-white/60">{selectedSkill.description}</p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Core Online
              </span>
            </div>

            {/* Invocations */}
            <div className="mt-4 pt-3 border-t border-white/10">
              <span className="text-xs font-mono text-white/50 block mb-2">Available Voice Intents:</span>
              <div className="space-y-2">
                {selectedSkill.intents.map((intent) => (
                  <div
                    key={intent.name}
                    className="p-3 rounded-lg bg-black/40 border border-white/10 hover:border-white/30 transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-white">{intent.name}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-white/70 font-mono">
                            {intent.category}
                          </span>
                        </div>
                        <p className="text-xs text-white/60 mt-0.5">{intent.description}</p>
                      </div>
                    </div>

                    {/* Utterances */}
                    <div className="mt-2.5 pt-2 border-t border-white/5">
                      <span className="text-[10px] font-mono text-white/40 block mb-1">Click to trigger utterance:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {intent.sampleUtterances.map((utt, i) => (
                          <button
                            key={i}
                            onClick={() => handleTestIntent(intent, utt)}
                            className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/15 border border-white/10 hover:border-[var(--theme-accent,#00D8FF)]/40 text-[11px] font-mono text-white/80 hover:text-white flex items-center gap-1 transition-all"
                          >
                            <Mic className="w-2.5 h-2.5 text-[var(--theme-accent,#00D8FF)]" />
                            <span>"{utt}"</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Test Status Banner */}
          {testResult && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{testResult}</span>
            </div>
          )}

          {/* Live Voice Directive Card Inspector */}
          <div className="flex-1 flex flex-col p-4 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--theme-accent,#00D8FF)]" />
                <h4 className="text-xs font-mono font-bold text-white uppercase">
                  Active Voice Directive Card
                </h4>
              </div>
              <div className="flex items-center gap-2">
                {activeCard && (
                  <button
                    onClick={() => setActiveCard(null)}
                    className="px-2 py-0.5 rounded text-[10px] font-mono text-white/50 hover:text-white hover:bg-white/10 border border-white/10 transition-all cursor-pointer"
                    title="Turn off active directive card"
                  >
                    Clear Card
                  </button>
                )}
                <span className="text-[11px] font-mono text-white/40">Visual Feedback Layer</span>
              </div>
            </div>

            {activeCard ? (
              <div className="p-4 rounded-xl bg-black/60 border border-[var(--theme-accent,#00D8FF)]/40 shadow-lg flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                    <span className="text-xs font-mono text-[var(--theme-accent,#00D8FF)] font-bold uppercase tracking-wider">
                      {activeCard.skillName || 'Cypher Voice Directive'}
                    </span>
                    <span className="text-[10px] font-mono text-white/40">
                      {activeCard.subtitle}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold font-mono text-white mb-2">
                    {activeCard.title}
                  </h3>

                  <p className="text-xs text-white/80 leading-relaxed font-sans mb-3">
                    {activeCard.text}
                  </p>

                  {/* Slot Inspector */}
                  {activeCard.slots && Object.keys(activeCard.slots).length > 0 && (
                    <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 mb-3">
                      <span className="text-[10px] font-mono text-white/40 block mb-1">Resolved Slots:</span>
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                        {Object.entries(activeCard.slots).map(([k, v]) => (
                          <div key={k} className="flex items-center gap-1.5">
                            <span className="text-white/50">{k}:</span>
                            <span className="text-[var(--theme-accent,#00D8FF)] font-bold">{v}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Suggestions Pills */}
                {activeCard.suggestions && activeCard.suggestions.length > 0 && (
                  <div className="pt-3 border-t border-white/10">
                    <span className="text-[10px] font-mono text-white/40 block mb-1.5">Suggested Directives:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeCard.suggestions.map((sug, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            audioEarcons.playWakeChime();
                            onExecuteCommand(sug);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[var(--theme-accent,#00D8FF)] hover:text-black border border-white/20 text-xs font-mono text-white transition-all"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center p-8 text-center text-xs font-mono text-white/40">
                Execute an intent above to generate a Voice Directive Card.
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </div>
  );
};

/** Backwards compatibility alias */
export const AlexaConsoleView = VoiceConsoleView;
