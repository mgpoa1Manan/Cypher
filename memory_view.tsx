/**
 * @file memory_view.tsx
 * @description Central Neural Memory Core for CYPHER.
 * Manages Instilled Routines, Alarms, Countdown Timers, Learned Directives, and Custom Action Rules.
 */

import React, { useEffect, useState } from 'react';
import {
  memoryService,
  KnowledgeItem,
  TriggeredAlarmEvent,
} from '../services/memory_service';
import { Routine, RoutineStep, MemoryAlarm, MemoryTimer, CustomTrigger } from '../types';
import { powershellService } from '../services/powershell_service';
import { appLauncherService, REGISTERED_WINDOWS_APPS } from '../services/app_launcher_service';
import { audioEarcons } from '../services/audio_earcons';
import { speechService } from '../services/speech_service';
import {
  Brain,
  Clock,
  Zap,
  BookOpen,
  Sliders,
  Plus,
  Trash2,
  Play,
  CheckCircle,
  AlertCircle,
  Bell,
  Hourglass,
  Sparkles,
  Search,
  ExternalLink,
  ChevronRight,
  Shield,
  Volume2,
  Terminal,
} from 'lucide-react';

interface MemoryViewProps {
  onExecuteCommand?: (cmd: string) => void;
}

export const MemoryView: React.FC<MemoryViewProps> = ({ onExecuteCommand }) => {
  const [activeTab, setActiveTab] = useState<'routines' | 'alarms' | 'memories' | 'triggers'>('routines');

  // Routines state
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [isAddingRoutine, setIsAddingRoutine] = useState(false);
  const [newRtnName, setNewRtnName] = useState('');
  const [newRtnTrigger, setNewRtnTrigger] = useState('');
  const [newRtnDesc, setNewRtnDesc] = useState('');
  const [newRtnStepsText, setNewRtnStepsText] = useState('');

  // Alarms & Timers state
  const [alarms, setAlarms] = useState<MemoryAlarm[]>([]);
  const [timers, setTimers] = useState<MemoryTimer[]>([]);
  const [isAddingAlarm, setIsAddingAlarm] = useState(false);
  const [alarmTime, setAlarmTime] = useState('08:00');
  const [alarmLabel, setAlarmLabel] = useState('');
  const [alarmFreq, setAlarmFreq] = useState<'daily' | 'weekdays' | 'once'>('daily');
  const [customTimerMinutes, setCustomTimerMinutes] = useState(5);

  // Memories state
  const [memories, setMemories] = useState<KnowledgeItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'fact' | 'protocol' | 'preference' | 'shortcut'>('all');
  const [isAddingMemory, setIsAddingMemory] = useState(false);
  const [memTopic, setMemTopic] = useState('');
  const [memContent, setMemContent] = useState('');
  const [memCat, setMemCat] = useState<'fact' | 'protocol' | 'preference' | 'shortcut'>('fact');

  // Custom Triggers state
  const [triggers, setTriggers] = useState<CustomTrigger[]>([]);
  const [isAddingTrigger, setIsAddingTrigger] = useState(false);
  const [trigPhrase, setTrigPhrase] = useState('');
  const [trigActionType, setTrigActionType] = useState<CustomTrigger['actionType']>('speak');
  const [trigPayload, setTrigPayload] = useState('');
  const [trigResponse, setTrigResponse] = useState('');

  // Active execution notification
  const [executingRoutineId, setExecutingRoutineId] = useState<string | null>(null);

  useEffect(() => {
    const refreshAll = () => {
      setRoutines(memoryService.getAllRoutines());
      setAlarms(memoryService.getAllAlarms());
      setTimers(memoryService.getAllTimers());
      setMemories(memoryService.getAll());
      setTriggers(memoryService.getAllTriggers());
    };

    refreshAll();
    const unsub = memoryService.subscribe(refreshAll);
    return unsub;
  }, []);

  // Routine execution engine
  const handleExecuteRoutine = async (routine: Routine) => {
    setExecutingRoutineId(routine.id);
    audioEarcons.playConfirmationChime();

    for (const step of routine.steps) {
      if (step.delayMs) {
        await new Promise((resolve) => setTimeout(resolve, step.delayMs));
      }

      if (step.type === 'speak') {
        speechService.speak(step.payload);
      } else if (step.type === 'open_app') {
        const matched = REGISTERED_WINDOWS_APPS.find(
          (a) => a.id === step.payload || a.name.toLowerCase().includes(step.payload.toLowerCase())
        );
        if (matched) appLauncherService.launchApp(matched);
      } else if (step.type === 'run_powershell') {
        await powershellService.execute(step.payload);
      } else if (step.type === 'open_website') {
        const target = step.payload.startsWith('http') ? step.payload : `https://${step.payload}`;
        appLauncherService.launchBrowser(target);
      } else if (step.type === 'custom_command' && onExecuteCommand) {
        onExecuteCommand(step.payload);
      }
    }

    setTimeout(() => setExecutingRoutineId(null), 1000);
  };

  const handleSaveRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRtnName.trim() || !newRtnTrigger.trim()) return;

    // Parse step lines
    const lines = newRtnStepsText.split('\n').filter((l) => l.trim().length > 0);
    const steps: RoutineStep[] = lines.map((line, idx) => {
      const clean = line.trim();
      let type: RoutineStep['type'] = 'speak';
      let payload = clean;

      if (/^speak\s+/i.test(clean)) {
        type = 'speak';
        payload = clean.replace(/^speak\s+/i, '');
      } else if (/^open\s+https?:\/\//i.test(clean)) {
        type = 'open_website';
      } else if (/^open\s+/i.test(clean)) {
        type = 'open_app';
        payload = clean.replace(/^open\s+/i, '');
      } else if (/^(?:powershell|run|ps)\s+/i.test(clean)) {
        type = 'run_powershell';
        payload = clean.replace(/^(?:powershell|run|ps)\s+/i, '');
      }

      return {
        id: `s_${Date.now()}_${idx}`,
        type,
        payload,
        label: clean,
        delayMs: (idx + 1) * 600,
      };
    });

    if (steps.length === 0) {
      steps.push({
        id: 's_default',
        type: 'speak',
        payload: `Executing routine: ${newRtnName}`,
        label: `Speak: Executing ${newRtnName}`,
        delayMs: 300,
      });
    }

    memoryService.addRoutine(newRtnName, newRtnTrigger, newRtnDesc || `Instilled Routine: ${newRtnName}`, steps);
    setNewRtnName('');
    setNewRtnTrigger('');
    setNewRtnDesc('');
    setNewRtnStepsText('');
    setIsAddingRoutine(false);
  };

  const handleSaveAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alarmTime) return;
    memoryService.addAlarm(alarmLabel || 'Tactical Alarm', alarmTime, alarmFreq);
    setAlarmLabel('');
    setIsAddingAlarm(false);
  };

  const handleSaveTrigger = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trigPhrase.trim() || !trigPayload.trim()) return;
    memoryService.addTrigger(trigPhrase, trigActionType, trigPayload, trigResponse || undefined);
    setTrigPhrase('');
    setTrigPayload('');
    setTrigResponse('');
    setIsAddingTrigger(false);
  };

  const handleSaveMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memTopic.trim() || !memContent.trim()) return;
    memoryService.add(memTopic, memContent, memCat, undefined, 'user_ui');
    setMemTopic('');
    setMemContent('');
    setIsAddingMemory(false);
  };

  const filteredMemories = memories.filter((m) => {
    const matchesCat = selectedCategory === 'all' || m.category === selectedCategory;
    const matchesQ =
      m.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQ;
  });

  return (
    <div className="flex-1 flex flex-col h-full bg-[#050509] text-white p-4 md:p-6 overflow-y-auto space-y-4 select-none">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-orange-500/20 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-orange-500" />
            <h2 className="text-lg md:text-xl font-bold font-mono tracking-wider text-white">
              CYPHER NEURAL MEMORY CORE
            </h2>
          </div>
          <p className="text-xs text-white/50 font-mono mt-1">
            Instill custom multi-step routines, alarms, timers, directives, and teachable action rules.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-black/60 p-1 rounded-xl border border-white/10 text-xs font-mono">
          <button
            onClick={() => setActiveTab('routines')}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeTab === 'routines' ? 'bg-orange-500 text-black font-bold' : 'text-white/60 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Routines ({routines.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('alarms')}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeTab === 'alarms' ? 'bg-orange-500 text-black font-bold' : 'text-white/60 hover:text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Alarms & Timers ({alarms.length + timers.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('memories')}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeTab === 'memories' ? 'bg-orange-500 text-black font-bold' : 'text-white/60 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Directives ({memories.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('triggers')}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
              activeTab === 'triggers' ? 'bg-orange-500 text-black font-bold' : 'text-white/60 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Taught Rules ({triggers.length})</span>
          </button>
        </div>
      </div>

      {/* ==================================================== */}
      {/* TAB 1: ROUTINES */}
      {/* ==================================================== */}
      {activeTab === 'routines' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs font-mono text-white/60">
              Instilled automated action sequences triggered by voice commands or quick-run buttons.
            </div>
            <button
              onClick={() => setIsAddingRoutine(!isAddingRoutine)}
              className="px-3 py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/30 text-xs font-mono font-bold flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAddingRoutine ? 'CANCEL' : 'INSTILL ROUTINE'}</span>
            </button>
          </div>

          {/* New Routine Creation Form */}
          {isAddingRoutine && (
            <form onSubmit={handleSaveRoutine} className="p-4 bg-[#0f0f18] border border-orange-500/30 rounded-2xl space-y-3">
              <div className="text-xs font-mono font-bold text-orange-400 uppercase tracking-wider">
                Instill New Multi-Step Routine
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Routine Name (e.g., Tactical Morning Protocol)"
                  value={newRtnName}
                  onChange={(e) => setNewRtnName(e.target.value)}
                  className="bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  required
                />
                <input
                  type="text"
                  placeholder='Voice Trigger Phrase (e.g., "morning routine")'
                  value={newRtnTrigger}
                  onChange={(e) => setNewRtnTrigger(e.target.value)}
                  className="bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  required
                />
              </div>
              <input
                type="text"
                placeholder="Description / Purpose of this routine"
                value={newRtnDesc}
                onChange={(e) => setNewRtnDesc(e.target.value)}
                className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
              />
              <div>
                <label className="block text-[11px] font-mono text-white/50 mb-1">
                  Steps to execute (1 per line: speak ..., open &lt;app&gt;, powershell &lt;cmd&gt;, open https://...)
                </label>
                <textarea
                  placeholder={"speak Good morning, sir.\nopen notepad\npowershell Get-Process"}
                  value={newRtnStepsText}
                  onChange={(e) => setNewRtnStepsText(e.target.value)}
                  rows={4}
                  className="w-full bg-black/60 border border-white/15 rounded-xl p-3 text-xs text-white font-mono focus:outline-none focus:border-orange-500"
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-black font-bold text-xs rounded-xl transition"
                >
                  Save & Instill Routine
                </button>
              </div>
            </form>
          )}

          {/* Routine List Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {routines.map((rtn) => (
              <div
                key={rtn.id}
                className="p-4 bg-[#0d0d15] border border-white/10 hover:border-orange-500/40 rounded-2xl flex flex-col justify-between transition group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-orange-500"></div>
                      <h3 className="text-sm font-bold text-white tracking-wide">{rtn.name}</h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => memoryService.toggleRoutine(rtn.id)}
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                          rtn.enabled
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : 'bg-white/5 text-white/40 border-white/10'
                        }`}
                      >
                        {rtn.enabled ? 'ACTIVE' : 'DISABLED'}
                      </button>
                      <button
                        onClick={() => memoryService.deleteRoutine(rtn.id)}
                        className="p-1 text-white/30 hover:text-red-400 rounded transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-white/60 mb-3">{rtn.description}</p>

                  <div className="p-2 bg-black/40 border border-white/5 rounded-xl mb-3 space-y-1">
                    <div className="text-[10px] font-mono text-orange-400/80 uppercase">
                      Voice Trigger: <span className="text-white font-semibold">"{rtn.triggerPhrase}"</span>
                    </div>
                    <div className="text-[10px] font-mono text-white/40 uppercase">
                      Sequential Steps ({rtn.steps.length}):
                    </div>
                    <div className="space-y-1 pt-1">
                      {rtn.steps.map((s, idx) => (
                        <div key={s.id} className="text-[11px] font-mono text-white/80 flex items-center gap-1.5 pl-1">
                          <span className="text-orange-500 text-[10px]">{idx + 1}.</span>
                          <span className="text-white/40 uppercase text-[9px]">[{s.type}]</span>
                          <span className="truncate">{s.payload}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleExecuteRoutine(rtn)}
                  disabled={executingRoutineId === rtn.id}
                  className="w-full py-2 px-3 bg-orange-500/10 hover:bg-orange-500 text-orange-400 hover:text-black border border-orange-500/30 font-mono text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{executingRoutineId === rtn.id ? 'EXECUTING SEQUENCE...' : 'EXECUTE ROUTINE NOW'}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 2: ALARMS & TIMERS */}
      {/* ==================================================== */}
      {activeTab === 'alarms' && (
        <div className="space-y-6">
          {/* Alarms Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-orange-500" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-white">
                  Instilled Alarms ({alarms.length})
                </span>
              </div>
              <button
                onClick={() => setIsAddingAlarm(!isAddingAlarm)}
                className="px-3 py-1 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/30 text-xs font-mono font-bold flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>{isAddingAlarm ? 'Cancel' : 'New Alarm'}</span>
              </button>
            </div>

            {isAddingAlarm && (
              <form onSubmit={handleSaveAlarm} className="p-4 bg-[#0f0f18] border border-orange-500/30 rounded-2xl flex flex-wrap gap-3 items-center">
                <input
                  type="time"
                  value={alarmTime}
                  onChange={(e) => setAlarmTime(e.target.value)}
                  className="bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-orange-500"
                  required
                />
                <input
                  type="text"
                  placeholder="Alarm label (e.g., Morning Briefing)"
                  value={alarmLabel}
                  onChange={(e) => setAlarmLabel(e.target.value)}
                  className="flex-1 bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 min-w-[180px]"
                />
                <select
                  value={alarmFreq}
                  onChange={(e: any) => setAlarmFreq(e.target.value)}
                  className="bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-orange-500"
                >
                  <option value="daily">Daily</option>
                  <option value="weekdays">Weekdays</option>
                  <option value="once">Once</option>
                </select>
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-black font-bold text-xs rounded-xl transition"
                >
                  Save Alarm
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {alarms.map((alarm) => (
                <div
                  key={alarm.id}
                  className="p-3.5 bg-[#0d0d14] border border-white/10 hover:border-orange-500/30 rounded-xl flex items-center justify-between transition group"
                >
                  <div>
                    <div className="text-2xl font-bold font-mono tracking-tight text-white">{alarm.time}</div>
                    <div className="text-xs text-white/80 font-medium">{alarm.label}</div>
                    <div className="text-[10px] text-white/40 font-mono uppercase mt-0.5">{alarm.frequency}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => memoryService.toggleAlarm(alarm.id)}
                      className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition ${
                        alarm.enabled
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-white/5 text-white/40 border border-white/10'
                      }`}
                    >
                      {alarm.enabled ? 'ON' : 'OFF'}
                    </button>
                    <button
                      onClick={() => memoryService.deleteAlarm(alarm.id)}
                      className="p-1 text-white/30 hover:text-red-400 rounded transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Timers Section */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Hourglass className="w-4 h-4 text-orange-500" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-white">
                  Countdown Timers
                </span>
              </div>
              {/* Quick Preset Buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => memoryService.addTimer('1 Min Focus', 60)}
                  className="px-2 py-1 bg-white/5 hover:bg-orange-500/20 text-white/80 hover:text-orange-300 rounded border border-white/10 text-[10px] font-mono transition"
                >
                  +1m
                </button>
                <button
                  onClick={() => memoryService.addTimer('5 Min Timer', 300)}
                  className="px-2 py-1 bg-white/5 hover:bg-orange-500/20 text-white/80 hover:text-orange-300 rounded border border-white/10 text-[10px] font-mono transition"
                >
                  +5m
                </button>
                <button
                  onClick={() => memoryService.addTimer('15 Min Pomodoro', 900)}
                  className="px-2 py-1 bg-white/5 hover:bg-orange-500/20 text-white/80 hover:text-orange-300 rounded border border-white/10 text-[10px] font-mono transition"
                >
                  +15m
                </button>
                <button
                  onClick={() => memoryService.addTimer('25 Min Sprint', 1500)}
                  className="px-2 py-1 bg-white/5 hover:bg-orange-500/20 text-white/80 hover:text-orange-300 rounded border border-white/10 text-[10px] font-mono transition"
                >
                  +25m
                </button>
              </div>
            </div>

            {timers.length === 0 ? (
              <div className="p-6 text-center text-white/40 font-mono text-xs border border-dashed border-white/10 rounded-2xl">
                No active countdown timers. Click a preset above (+1m, +5m, +15m) or tell CYPHER "set timer for 10 minutes".
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {timers.map((t) => {
                  const m = Math.floor(t.remainingSeconds / 60);
                  const s = t.remainingSeconds % 60;
                  const timeDisplay = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
                  return (
                    <div
                      key={t.id}
                      className={`p-3.5 bg-[#0d0d14] border rounded-xl flex items-center justify-between transition ${
                        t.remainingSeconds === 0
                          ? 'border-emerald-500/60 bg-emerald-950/20'
                          : 'border-white/10'
                      }`}
                    >
                      <div>
                        <div className="text-2xl font-bold font-mono tracking-tight text-white">{timeDisplay}</div>
                        <div className="text-xs text-white/80 font-medium">{t.label}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => memoryService.toggleTimer(t.id)}
                          className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition ${
                            t.isRunning
                              ? 'bg-orange-500/20 text-orange-400 border border-orange-500/40'
                              : 'bg-white/5 text-white/40 border border-white/10'
                          }`}
                        >
                          {t.isRunning ? 'PAUSE' : 'RESUME'}
                        </button>
                        <button
                          onClick={() => memoryService.deleteTimer(t.id)}
                          className="p-1 text-white/30 hover:text-red-400 rounded transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 3: MEMORIES & DIRECTIVES */}
      {/* ==================================================== */}
      {activeTab === 'memories' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search memories, facts, protocols..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-white/30 focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>
              <select
                value={selectedCategory}
                onChange={(e: any) => setSelectedCategory(e.target.value)}
                className="bg-black/60 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-mono text-white/80 focus:outline-none focus:border-orange-500"
              >
                <option value="all">All Types</option>
                <option value="fact">Facts</option>
                <option value="preference">Preferences</option>
                <option value="protocol">Protocols</option>
                <option value="shortcut">Shortcuts</option>
              </select>
            </div>

            <button
              onClick={() => setIsAddingMemory(!isAddingMemory)}
              className="px-3 py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/30 text-xs font-mono font-bold flex items-center gap-1.5 self-end sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAddingMemory ? 'Cancel' : 'New Directive'}</span>
            </button>
          </div>

          {isAddingMemory && (
            <form onSubmit={handleSaveMemory} className="p-4 bg-[#0f0f18] border border-orange-500/30 rounded-2xl space-y-3">
              <div className="text-xs font-mono font-bold text-orange-400 uppercase tracking-wider">
                Teach New Memory Directive
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Topic / Title (e.g. Favorite Editor, Server IP)"
                  value={memTopic}
                  onChange={(e) => setMemTopic(e.target.value)}
                  className="bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  required
                />
                <select
                  value={memCat}
                  onChange={(e: any) => setMemCat(e.target.value)}
                  className="bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-orange-500"
                >
                  <option value="fact">Fact / Knowledge</option>
                  <option value="preference">User Preference</option>
                  <option value="protocol">Tactical Protocol</option>
                  <option value="shortcut">Shortcut</option>
                </select>
              </div>
              <textarea
                placeholder="Content to commit to neural memory..."
                value={memContent}
                onChange={(e) => setMemContent(e.target.value)}
                rows={3}
                className="w-full bg-black/60 border border-white/15 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-orange-500"
                required
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-black font-bold text-xs rounded-xl transition"
                >
                  Commit to Memory
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredMemories.map((m) => (
              <div
                key={m.id}
                className="p-3.5 bg-[#0d0d14] border border-white/10 hover:border-orange-500/30 rounded-xl flex flex-col justify-between transition group"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-white tracking-wide">{m.topic}</span>
                    <span className="text-[10px] font-mono text-orange-400/80 bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/20 uppercase">
                      {m.category}
                    </span>
                  </div>
                  <p className="text-xs text-white/70 leading-relaxed">{m.content}</p>
                </div>
                <div className="flex items-center justify-between pt-3 mt-2 border-t border-white/5 text-[10px] font-mono text-white/30">
                  <span>Source: {m.source}</span>
                  <button
                    onClick={() => memoryService.remove(m.id)}
                    className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-red-400 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 4: TAUGHT RULES ("WHEN I SAY X, DO Y") */}
      {/* ==================================================== */}
      {activeTab === 'triggers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs font-mono text-white/60">
              Custom rules taught to CYPHER. Anything you want changed or automated can be taught here.
            </div>
            <button
              onClick={() => setIsAddingTrigger(!isAddingTrigger)}
              className="px-3 py-1.5 rounded-xl bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/30 text-xs font-mono font-bold flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAddingTrigger ? 'CANCEL' : 'TEACH NEW RULE'}</span>
            </button>
          </div>

          {isAddingTrigger && (
            <form onSubmit={handleSaveTrigger} className="p-4 bg-[#0f0f18] border border-orange-500/30 rounded-2xl space-y-3">
              <div className="text-xs font-mono font-bold text-orange-400 uppercase tracking-wider">
                Teach Custom Action Rule
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-white/50 mb-1">When I say (trigger phrase):</label>
                  <input
                    type="text"
                    placeholder='e.g., "code time", "deploy now"'
                    value={trigPhrase}
                    onChange={(e) => setTrigPhrase(e.target.value)}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-white/50 mb-1">Action Type:</label>
                  <select
                    value={trigActionType}
                    onChange={(e: any) => setTrigActionType(e.target.value)}
                    className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-orange-500"
                  >
                    <option value="speak">Speak Message</option>
                    <option value="run_powershell">Run PowerShell Command</option>
                    <option value="open_app">Open Application</option>
                    <option value="open_website">Open Website URL</option>
                    <option value="create_app">Synthesize App / Website</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-mono text-white/50 mb-1">Action Payload (what to execute or open):</label>
                <input
                  type="text"
                  placeholder='e.g., "Invoke-Item notes.txt", "notepad", "https://github.com"'
                  value={trigPayload}
                  onChange={(e) => setTrigPayload(e.target.value)}
                  className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-white/50 mb-1">Spoken Response (optional):</label>
                <input
                  type="text"
                  placeholder='e.g., "Right away, sir. Opening your code workspace."'
                  value={trigResponse}
                  onChange={(e) => setTrigResponse(e.target.value)}
                  className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-black font-bold text-xs rounded-xl transition"
                >
                  Instill Rule
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {triggers.map((trig) => (
              <div
                key={trig.id}
                className="p-3.5 bg-[#0d0d14] border border-white/10 hover:border-orange-500/30 rounded-xl flex flex-col justify-between transition group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs font-mono text-white">
                      When I say <span className="text-orange-400 font-bold">"{trig.triggerPhrase}"</span>
                    </div>
                    <button
                      onClick={() => memoryService.toggleTrigger(trig.id)}
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                        trig.enabled
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : 'bg-white/5 text-white/40 border-white/10'
                      }`}
                    >
                      {trig.enabled ? 'ENABLED' : 'DISABLED'}
                    </button>
                  </div>

                  <div className="p-2 bg-black/40 border border-white/5 rounded-lg space-y-1 text-xs">
                    <div className="text-white/60 font-mono text-[10px]">
                      Action: <span className="text-white font-semibold uppercase">{trig.actionType}</span>
                    </div>
                    <div className="text-white font-mono text-[11px] truncate">
                      Payload: {trig.actionPayload}
                    </div>
                    {trig.responseMessage && (
                      <div className="text-white/50 text-[11px] italic">
                        "{trig.responseMessage}"
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 mt-2 border-t border-white/5 text-[10px] font-mono text-white/30">
                  <span>Instilled Rule</span>
                  <button
                    onClick={() => memoryService.deleteTrigger(trig.id)}
                    className="opacity-0 group-hover:opacity-100 text-white/40 hover:text-red-400 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
