/**
 * @file memory_service.ts
 * @description Central Neural Memory Core for CYPHER Assistant.
 * 
 * Features:
 * - Persistent memory of facts, user preferences, custom protocols, shortcuts, and tech specs.
 * - Instilled Routines (multi-step action sequences: speak, open_app, run_powershell, open_website).
 * - System Alarms & Real-Time Countdown Timers with audio alert notifications.
 * - Custom Teachable Rules ("When I say X, do Y") allowing the user to teach CYPHER any new action.
 * - Natural language learning parser ("remember that...", "teach routine...", "set alarm for...").
 * - Dynamic context injection into Gemini AI prompts.
 */

import { Routine, RoutineStep, MemoryAlarm, MemoryTimer, CustomTrigger } from '../types';
import { activityLogger } from './activity_logger';
import { audioEarcons } from './audio_earcons';

export interface KnowledgeItem {
  id: string;
  topic: string;
  content: string;
  category: 'fact' | 'protocol' | 'preference' | 'shortcut';
  learnedAt: number;
  source: 'user_voice' | 'user_ui' | 'system_default';
  actionDirective?: string;
}

const STORAGE_KNOWLEDGE_KEY = 'cypher_neural_knowledge_base_v2';
const STORAGE_ROUTINES_KEY = 'cypher_memory_routines_v1';
const STORAGE_ALARMS_KEY = 'cypher_memory_alarms_v1';
const STORAGE_TRIGGERS_KEY = 'cypher_memory_triggers_v1';

const DEFAULT_KNOWLEDGE: KnowledgeItem[] = [
  {
    id: 'kb-default-1',
    topic: 'Identity & Lineage',
    content: 'CYPHER is an elite cyber intelligence and tactical reconnaissance assistant with persistent Memory Core, PowerShell command execution, and AI App Builder.',
    category: 'fact',
    learnedAt: Date.now() - 100000,
    source: 'system_default',
  },
  {
    id: 'kb-default-2',
    topic: 'Tactical Protocol: Clean Slate',
    content: 'Protocol Clean Slate: Resets active subsystems, clears temporary buffers, and returns CYPHER to quiet standby.',
    category: 'protocol',
    learnedAt: Date.now() - 90000,
    source: 'system_default',
    actionDirective: 'clear_buffers',
  },
  {
    id: 'kb-default-3',
    topic: 'Tactical Protocol: Recon Sweep',
    content: 'Protocol Recon Sweep: Engages full telemetry diagnostics, intelligence modules, and planetary sensor mapping.',
    category: 'protocol',
    learnedAt: Date.now() - 80000,
    source: 'system_default',
    actionDirective: 'engage_diagnostics',
  },
  {
    id: 'kb-default-4',
    topic: 'User Address',
    content: 'Always address the user politely and respectfully as "sir" or by their specified moniker.',
    category: 'preference',
    learnedAt: Date.now() - 70000,
    source: 'system_default',
  },
];

const DEFAULT_ROUTINES: Routine[] = [
  {
    id: 'rtn_morning',
    name: 'Morning Tactical Briefing',
    description: 'Greets user, executes system health check, and checks current schedule.',
    triggerPhrase: 'morning routine',
    enabled: true,
    createdAt: Date.now() - 120000,
    steps: [
      { id: 's1', type: 'speak', payload: 'Good morning, sir. Orbital sensors and memory core are fully operational.', label: 'Spoken Greeting', delayMs: 200 },
      { id: 's2', type: 'run_powershell', payload: 'Get-Date', label: 'Query System Date & Time', delayMs: 800 },
      { id: 's3', type: 'run_powershell', payload: 'Get-Process', label: 'Scan Active System Processes', delayMs: 1200 },
    ],
  },
  {
    id: 'rtn_dev_mode',
    name: 'Developer Workspace Setup',
    description: 'Instantly prepares developer environment: opens Notepad and powers up PowerShell.',
    triggerPhrase: 'dev mode',
    enabled: true,
    createdAt: Date.now() - 60000,
    steps: [
      { id: 's1', type: 'speak', payload: 'Engaging developer workspace protocol.', label: 'Announce Mode', delayMs: 200 },
      { id: 's2', type: 'open_app', payload: 'notepad', label: 'Launch Text Editor', delayMs: 600 },
      { id: 's3', type: 'run_powershell', payload: 'Get-ChildItem', label: 'Query Directory Hierarchy', delayMs: 1000 },
    ],
  },
];

const DEFAULT_ALARMS: MemoryAlarm[] = [
  {
    id: 'alm_1',
    label: 'Daily Tactical Sync',
    time: '09:00',
    frequency: 'weekdays',
    enabled: true,
    createdAt: Date.now() - 200000,
  },
  {
    id: 'alm_2',
    label: 'Orbital Recon Sweep',
    time: '18:00',
    frequency: 'daily',
    enabled: false,
    createdAt: Date.now() - 150000,
  },
];

const DEFAULT_TRIGGERS: CustomTrigger[] = [
  {
    id: 'trig_1',
    triggerPhrase: 'lockdown',
    actionType: 'speak',
    actionPayload: 'Lockdown protocol acknowledged. Perimeter secured.',
    responseMessage: 'Lockdown initiated.',
    enabled: true,
    createdAt: Date.now() - 50000,
  },
  {
    id: 'trig_2',
    triggerPhrase: 'open dev files',
    actionType: 'run_powershell',
    actionPayload: 'Invoke-Item C:\\Users\\Admin\\Documents\\notes.txt',
    responseMessage: 'Opening tactical notes file in Notepad.',
    enabled: true,
    createdAt: Date.now() - 40000,
  },
];

export interface TriggeredAlarmEvent {
  alarm: MemoryAlarm;
  timestamp: number;
}

class MemoryService {
  private items: KnowledgeItem[] = [];
  private routines: Routine[] = [];
  private alarms: MemoryAlarm[] = [];
  private timers: MemoryTimer[] = [];
  private triggers: CustomTrigger[] = [];
  
  private listeners: Set<() => void> = new Set();
  private alarmTriggerListeners: Set<(event: TriggeredAlarmEvent) => void> = new Set();
  private timerCompleteListeners: Set<(timer: MemoryTimer) => void> = new Set();
  private tickerInterval: any = null;

  constructor() {
    this.loadFromStorage();
    this.startClockTicker();
  }

  private loadFromStorage() {
    if (typeof window === 'undefined') {
      this.items = [...DEFAULT_KNOWLEDGE];
      this.routines = [...DEFAULT_ROUTINES];
      this.alarms = [...DEFAULT_ALARMS];
      this.triggers = [...DEFAULT_TRIGGERS];
      return;
    }

    try {
      const savedItems = localStorage.getItem(STORAGE_KNOWLEDGE_KEY);
      this.items = savedItems ? JSON.parse(savedItems) : [...DEFAULT_KNOWLEDGE];

      const savedRoutines = localStorage.getItem(STORAGE_ROUTINES_KEY);
      this.routines = savedRoutines ? JSON.parse(savedRoutines) : [...DEFAULT_ROUTINES];

      const savedAlarms = localStorage.getItem(STORAGE_ALARMS_KEY);
      this.alarms = savedAlarms ? JSON.parse(savedAlarms) : [...DEFAULT_ALARMS];

      const savedTriggers = localStorage.getItem(STORAGE_TRIGGERS_KEY);
      this.triggers = savedTriggers ? JSON.parse(savedTriggers) : [...DEFAULT_TRIGGERS];
    } catch {
      this.items = [...DEFAULT_KNOWLEDGE];
      this.routines = [...DEFAULT_ROUTINES];
      this.alarms = [...DEFAULT_ALARMS];
      this.triggers = [...DEFAULT_TRIGGERS];
    }
  }

  private saveKnowledge() {
    try {
      localStorage.setItem(STORAGE_KNOWLEDGE_KEY, JSON.stringify(this.items));
      this.notifyListeners();
    } catch (e) {
      console.warn('Memory saveKnowledge error:', e);
    }
  }

  private saveRoutines() {
    try {
      localStorage.setItem(STORAGE_ROUTINES_KEY, JSON.stringify(this.routines));
      this.notifyListeners();
    } catch (e) {
      console.warn('Memory saveRoutines error:', e);
    }
  }

  private saveAlarms() {
    try {
      localStorage.setItem(STORAGE_ALARMS_KEY, JSON.stringify(this.alarms));
      this.notifyListeners();
    } catch (e) {
      console.warn('Memory saveAlarms error:', e);
    }
  }

  private saveTriggers() {
    try {
      localStorage.setItem(STORAGE_TRIGGERS_KEY, JSON.stringify(this.triggers));
      this.notifyListeners();
    } catch (e) {
      console.warn('Memory saveTriggers error:', e);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public onAlarmTriggered(listener: (event: TriggeredAlarmEvent) => void): () => void {
    this.alarmTriggerListeners.add(listener);
    return () => this.alarmTriggerListeners.delete(listener);
  }

  public onTimerCompleted(listener: (timer: MemoryTimer) => void): () => void {
    this.timerCompleteListeners.add(listener);
    return () => this.timerCompleteListeners.delete(listener);
  }

  private notifyListeners() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (e) {
        console.warn('Memory listener error:', e);
      }
    });
  }

  // ====================================================
  // CLOCK TICKER: ALARMS & TIMERS ENGINE
  // ====================================================
  private startClockTicker() {
    if (typeof window === 'undefined') return;
    if (this.tickerInterval) clearInterval(this.tickerInterval);

    this.tickerInterval = setInterval(() => {
      this.tick();
    }, 1000);
  }

  private tick() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${hours}:${minutes}`;
    const seconds = now.getSeconds();
    const dayOfWeek = now.getDay(); // 0 = Sun, 6 = Sat

    // Check Alarms at second 0
    if (seconds === 0) {
      this.alarms.forEach((alarm) => {
        if (!alarm.enabled) return;
        if (alarm.time !== currentTimeStr) return;

        // Check frequency
        if (alarm.frequency === 'weekdays' && (dayOfWeek === 0 || dayOfWeek === 6)) {
          return;
        }

        // Check if already triggered in last 60 seconds
        if (alarm.lastTriggered && Date.now() - alarm.lastTriggered < 60000) {
          return;
        }

        alarm.lastTriggered = Date.now();
        if (alarm.frequency === 'once') {
          alarm.enabled = false;
        }
        this.saveAlarms();

        // Sound earcon chime & fire event
        audioEarcons.playConfirmationChime();
        activityLogger.log(`ALARM SOUNDING: ${alarm.label} (${alarm.time})`, 'system', 'warning');

        this.alarmTriggerListeners.forEach((l) => {
          try {
            l({ alarm, timestamp: Date.now() });
          } catch (e) {
            console.warn('Alarm listener error:', e);
          }
        });
      });
    }

    // Tick Countdown Timers
    if (this.timers.length > 0) {
      let changed = false;
      this.timers.forEach((t) => {
        if (t.isRunning && t.remainingSeconds > 0) {
          t.remainingSeconds -= 1;
          changed = true;

          if (t.remainingSeconds <= 0) {
            t.isRunning = false;
            audioEarcons.playWakeChime();
            activityLogger.log(`TIMER COMPLETED: ${t.label}`, 'system', 'success');

            this.timerCompleteListeners.forEach((l) => {
              try {
                l(t);
              } catch (e) {
                console.warn('Timer listener error:', e);
              }
            });
          }
        }
      });

      if (changed) {
        this.notifyListeners();
      }
    }
  }

  // ====================================================
  // MEMORIES & DIRECTIVES API
  // ====================================================
  public getAll(): KnowledgeItem[] {
    return [...this.items];
  }

  public add(
    topic: string,
    content: string,
    category: 'fact' | 'protocol' | 'preference' | 'shortcut' = 'fact',
    actionDirective?: string,
    source: 'user_voice' | 'user_ui' = 'user_ui'
  ): KnowledgeItem {
    const newItem: KnowledgeItem = {
      id: `kb-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      topic: topic.trim(),
      content: content.trim(),
      category,
      learnedAt: Date.now(),
      source,
      actionDirective: actionDirective?.trim(),
    };

    const existingIndex = this.items.findIndex(
      (k) => k.topic.toLowerCase() === topic.trim().toLowerCase()
    );

    if (existingIndex >= 0) {
      this.items[existingIndex] = newItem;
    } else {
      this.items.unshift(newItem);
    }

    this.saveKnowledge();
    activityLogger.log(`Memory: Encoded "${newItem.topic}"`, 'system', 'success');
    return newItem;
  }

  public update(id: string, updates: Partial<Omit<KnowledgeItem, 'id' | 'learnedAt'>>) {
    const item = this.items.find((k) => k.id === id);
    if (item) {
      Object.assign(item, updates);
      this.saveKnowledge();
    }
  }

  public remove(id: string): boolean {
    const initialLen = this.items.length;
    this.items = this.items.filter((k) => k.id !== id);
    if (this.items.length !== initialLen) {
      this.saveKnowledge();
      return true;
    }
    return false;
  }

  public clearUserMemories() {
    this.items = [...DEFAULT_KNOWLEDGE];
    this.saveKnowledge();
  }

  // ====================================================
  // ROUTINES ENGINE
  // ====================================================
  public getAllRoutines(): Routine[] {
    return [...this.routines];
  }

  public getRoutine(id: string): Routine | undefined {
    return this.routines.find((r) => r.id === id);
  }

  public addRoutine(
    name: string,
    triggerPhrase: string,
    description: string,
    steps: RoutineStep[]
  ): Routine {
    const newRoutine: Routine = {
      id: `rtn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      triggerPhrase: triggerPhrase.trim().toLowerCase(),
      description: description.trim(),
      steps,
      enabled: true,
      createdAt: Date.now(),
    };

    this.routines.unshift(newRoutine);
    this.saveRoutines();
    activityLogger.log(`Memory: Instilled Routine "${newRoutine.name}"`, 'system', 'success');
    return newRoutine;
  }

  public updateRoutine(id: string, updates: Partial<Routine>) {
    const routine = this.routines.find((r) => r.id === id);
    if (routine) {
      Object.assign(routine, updates);
      this.saveRoutines();
    }
  }

  public toggleRoutine(id: string): boolean {
    const routine = this.routines.find((r) => r.id === id);
    if (routine) {
      routine.enabled = !routine.enabled;
      this.saveRoutines();
      return routine.enabled;
    }
    return false;
  }

  public deleteRoutine(id: string): boolean {
    const initialLen = this.routines.length;
    this.routines = this.routines.filter((r) => r.id !== id);
    if (this.routines.length !== initialLen) {
      this.saveRoutines();
      return true;
    }
    return false;
  }

  public findMatchingRoutine(command: string): Routine | undefined {
    const clean = command.toLowerCase().replace(/^(?:cypher,?\s*)?(?:run|execute|engage|start|trigger|initiate)?\s*/i, '').trim();
    return this.routines.find((r) => {
      if (!r.enabled) return false;
      const trig = r.triggerPhrase.toLowerCase();
      return clean === trig || clean.includes(trig) || trig.includes(clean);
    });
  }

  // ====================================================
  // ALARMS API
  // ====================================================
  public getAllAlarms(): MemoryAlarm[] {
    return [...this.alarms];
  }

  public addAlarm(label: string, time: string, frequency: 'once' | 'daily' | 'weekdays' = 'daily'): MemoryAlarm {
    // Validate HH:MM format
    const cleanTime = time.trim();
    const newAlarm: MemoryAlarm = {
      id: `alm_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      label: label.trim() || 'Alarm',
      time: cleanTime,
      frequency,
      enabled: true,
      createdAt: Date.now(),
    };

    this.alarms.push(newAlarm);
    this.saveAlarms();
    activityLogger.log(`Memory: Instilled Alarm "${newAlarm.label}" for ${newAlarm.time}`, 'system', 'success');
    return newAlarm;
  }

  public toggleAlarm(id: string): boolean {
    const alarm = this.alarms.find((a) => a.id === id);
    if (alarm) {
      alarm.enabled = !alarm.enabled;
      this.saveAlarms();
      return alarm.enabled;
    }
    return false;
  }

  public deleteAlarm(id: string): boolean {
    const initialLen = this.alarms.length;
    this.alarms = this.alarms.filter((a) => a.id !== id);
    if (this.alarms.length !== initialLen) {
      this.saveAlarms();
      return true;
    }
    return false;
  }

  // ====================================================
  // TIMERS API
  // ====================================================
  public getAllTimers(): MemoryTimer[] {
    return [...this.timers];
  }

  public addTimer(label: string, seconds: number): MemoryTimer {
    const timer: MemoryTimer = {
      id: `tmr_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      label: label.trim() || 'Timer',
      durationSeconds: seconds,
      remainingSeconds: seconds,
      isRunning: true,
      createdAt: Date.now(),
    };
    this.timers.unshift(timer);
    this.notifyListeners();
    activityLogger.log(`Memory: Started Timer "${timer.label}" (${seconds}s)`, 'system', 'info');
    return timer;
  }

  public toggleTimer(id: string) {
    const timer = this.timers.find((t) => t.id === id);
    if (timer) {
      timer.isRunning = !timer.isRunning;
      this.notifyListeners();
    }
  }

  public deleteTimer(id: string) {
    this.timers = this.timers.filter((t) => t.id !== id);
    this.notifyListeners();
  }

  // ====================================================
  // CUSTOM TEACHABLE RULES ("WHEN I SAY X, DO Y")
  // ====================================================
  public getAllTriggers(): CustomTrigger[] {
    return [...this.triggers];
  }

  public addTrigger(
    triggerPhrase: string,
    actionType: CustomTrigger['actionType'],
    actionPayload: string,
    responseMessage?: string
  ): CustomTrigger {
    const newTrig: CustomTrigger = {
      id: `trig_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      triggerPhrase: triggerPhrase.trim().toLowerCase(),
      actionType,
      actionPayload: actionPayload.trim(),
      responseMessage: responseMessage?.trim(),
      enabled: true,
      createdAt: Date.now(),
    };
    this.triggers.unshift(newTrig);
    this.saveTriggers();
    activityLogger.log(`Memory: Taught rule "When I say '${newTrig.triggerPhrase}'"`, 'system', 'success');
    return newTrig;
  }

  public toggleTrigger(id: string): boolean {
    const trig = this.triggers.find((t) => t.id === id);
    if (trig) {
      trig.enabled = !trig.enabled;
      this.saveTriggers();
      return trig.enabled;
    }
    return false;
  }

  public deleteTrigger(id: string): boolean {
    const initialLen = this.triggers.length;
    this.triggers = this.triggers.filter((t) => t.id !== id);
    if (this.triggers.length !== initialLen) {
      this.saveTriggers();
      return true;
    }
    return false;
  }

  public findMatchingTrigger(command: string): CustomTrigger | undefined {
    const clean = command.toLowerCase().trim();
    return this.triggers.find((t) => {
      if (!t.enabled) return false;
      const phrase = t.triggerPhrase.toLowerCase();
      return clean === phrase || clean.includes(phrase);
    });
  }

  // ====================================================
  // NATURAL LANGUAGE TEACHING PARSER
  // ====================================================
  public parseAndLearn(input: string): { learned: boolean; message: string; item?: KnowledgeItem; routine?: Routine; alarm?: MemoryAlarm } {
    const raw = input.trim();

    // 1. Alarm parsing: "set alarm for 07:30 [am/pm] [label]" or "set alarm at 7:30"
    const alarmMatch = raw.match(/^(?:cypher,?\s*)?(?:set|create|instill)?\s*(?:an?\s+)?alarm\s+(?:for|at)\s+(\d{1,2}:\d{2})\s*(am|pm)?(?:\s+(?:called|labeled|for)\s+(.+))?$/i);
    if (alarmMatch) {
      let [_, timePart, ampm, labelPart] = alarmMatch;
      let [hStr, mStr] = timePart.split(':');
      let hours = parseInt(hStr, 10);
      const minutes = parseInt(mStr, 10);

      if (ampm && ampm.toLowerCase() === 'pm' && hours < 12) hours += 12;
      if (ampm && ampm.toLowerCase() === 'am' && hours === 12) hours = 0;

      const formattedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
      const alarmLabel = labelPart ? labelPart.trim() : 'Scheduled Alarm';
      const createdAlarm = this.addAlarm(alarmLabel, formattedTime, 'daily');

      return {
        learned: true,
        message: `Alarm '${alarmLabel}' set for ${formattedTime}, sir.`,
        alarm: createdAlarm,
      };
    }

    // 2. Timer parsing: "set timer for 10 minutes" or "set a 5 minute timer"
    const timerMatch = raw.match(/^(?:cypher,?\s*)?(?:set|start|begin)?\s*(?:a\s+)?(?:timer\s+for\s+|(\d+)\s*minute\s+timer)(\d+)?\s*(?:minutes?|mins?|seconds?|secs?)?(?:\s+(?:called|labeled|for)\s+(.+))?$/i);
    if (timerMatch && (raw.toLowerCase().includes('timer') || raw.toLowerCase().includes('minute'))) {
      const numMatch = raw.match(/(\d+)\s*(?:minutes?|mins?|seconds?|secs?)/i);
      if (numMatch) {
        const val = parseInt(numMatch[1], 10);
        const isSeconds = /seconds?|secs?/i.test(numMatch[0]);
        const totalSecs = isSeconds ? val : val * 60;
        const timer = this.addTimer(`Timer ${val}${isSeconds ? 's' : 'm'}`, totalSecs);
        return {
          learned: true,
          message: `Timer for ${val} ${isSeconds ? 'seconds' : 'minutes'} started now, sir.`,
        };
      }
    }

    // 3. Teach rule: "When I say [trigger], do [action]" or "teach rule: when I say X, do Y"
    const ruleMatch = raw.match(/^(?:cypher,?\s*)?(?:teach\s+(?:me\s+to\s+|rule\s*:\s*)?|always\s+)?when\s+i\s+say\s+['"]?([^'"]+)['"]?,?\s*(?:then\s+|you\s+should\s+|do\s+|run\s+|open\s+|please\s+)?(.+)$/i);
    if (ruleMatch) {
      const triggerPhrase = ruleMatch[1].trim();
      const actionRaw = ruleMatch[2].trim();

      let actionType: CustomTrigger['actionType'] = 'speak';
      let payload = actionRaw;

      if (/^open\s+https?:\/\//i.test(actionRaw)) {
        actionType = 'open_website';
      } else if (/^(?:open|launch)\s+([a-z0-9_-]+)$/i.test(actionRaw)) {
        actionType = 'open_app';
        payload = actionRaw.replace(/^(?:open|launch)\s+/i, '');
      } else if (/^(?:powershell|run|execute)\s+/i.test(actionRaw)) {
        actionType = 'run_powershell';
        payload = actionRaw.replace(/^(?:powershell|run|execute)\s+/i, '');
      }

      this.addTrigger(triggerPhrase, actionType, payload, `Executing taught rule for: ${triggerPhrase}`);
      return {
        learned: true,
        message: `Understood, sir. I have instilled that rule into Memory: Whenever you say "${triggerPhrase}", I will execute "${actionRaw}".`,
      };
    }

    // 4. "remember that [topic] is [content]" OR "remember that [content]"
    const rememberMatch = raw.match(/^(?:cypher,?\s*)?(?:please\s*)?(?:remember|memorize|learn|note\s+down)\s+(?:that\s+)?(.+)$/i);
    if (rememberMatch) {
      const statement = rememberMatch[1].trim();

      // Check if it's a protocol: "protocol [name]: [action]"
      const protocolMatch = statement.match(/^(?:protocol\s+)?([a-z0-9\s_-]+)(?:\s*[:=]\s*|\s+is\s+)(.+)$/i);
      if (protocolMatch && (statement.toLowerCase().includes('protocol') || statement.toLowerCase().includes('command'))) {
        const name = protocolMatch[1].replace(/^protocol\s+/i, '').trim();
        const action = protocolMatch[2].trim();
        const item = this.add(`Protocol: ${name}`, action, 'protocol', action, 'user_voice');
        return {
          learned: true,
          message: `Right away, sir. I have encoded Protocol '${name}' into my memory core.`,
          item,
        };
      }

      // Check if "X is Y" format
      const isMatch = statement.match(/^(.+?)\s+(?:is|are|=|means)\s+(.+)$/i);
      if (isMatch) {
        const topic = isMatch[1].trim();
        const content = isMatch[2].trim();
        const item = this.add(topic, content, 'fact', undefined, 'user_voice');
        return {
          learned: true,
          message: `I have committed that to memory, sir: ${topic} is ${content}.`,
          item,
        };
      }

      const item = this.add('General Note', statement, 'fact', undefined, 'user_voice');
      return {
        learned: true,
        message: `I've recorded that note in your memory archives, sir.`,
        item,
      };
    }

    // 5. "teach routine [name] to [action]"
    const teachRtnMatch = raw.match(/^(?:cypher,?\s*)?teach\s+routine\s+([a-z0-9\s_-]+)\s+(?:to|as|:)\s+(.+)$/i);
    if (teachRtnMatch) {
      const name = teachRtnMatch[1].trim();
      const actionsText = teachRtnMatch[2].trim();
      const steps: RoutineStep[] = actionsText.split(/(?:and then|then|, and|;)/i).map((part, idx) => {
        const cleanPart = part.trim();
        let type: RoutineStep['type'] = 'speak';
        if (/^open\s+https?:\/\//i.test(cleanPart)) type = 'open_website';
        else if (/^(?:open|launch)\s+/i.test(cleanPart)) type = 'open_app';
        else if (/^(?:powershell|run|execute)\s+/i.test(cleanPart)) type = 'run_powershell';
        return {
          id: `s_${idx + 1}`,
          type,
          payload: cleanPart,
          label: cleanPart,
          delayMs: (idx + 1) * 500,
        };
      });

      const rtn = this.addRoutine(name, name, `User instilled routine: ${name}`, steps);
      return {
        learned: true,
        message: `Understood, sir. Routine '${name}' is now instilled and ready to execute.`,
        routine: rtn,
      };
    }

    return { learned: false, message: '' };
  }

  public findMatchingProtocol(command: string): KnowledgeItem | undefined {
    const clean = command.toLowerCase().replace(/^(?:cypher,?\s*)?(?:execute|run|engage|start|trigger|initiate)?\s*/i, '').trim();
    return this.items.find((item) => {
      if (item.category !== 'protocol') return false;
      const topicClean = item.topic.toLowerCase().replace(/^protocol:\s*/i, '').trim();
      return clean === topicClean || clean.includes(topicClean) || topicClean.includes(clean);
    });
  }

  public buildKnowledgeContextForAI(): string {
    const memLines = this.items.map((k) => `- [${k.category.toUpperCase()}] ${k.topic}: ${k.content}`);
    const rtnLines = this.routines.map((r) => `- [ROUTINE] "${r.name}" (trigger: "${r.triggerPhrase}"): ${r.steps.map((s) => s.label).join(' -> ')}`);
    const almLines = this.alarms.filter((a) => a.enabled).map((a) => `- [ALARM] "${a.label}" at ${a.time} (${a.frequency})`);
    const trigLines = this.triggers.filter((t) => t.enabled).map((t) => `- [TEACH_RULE] When user says "${t.triggerPhrase}" -> execute ${t.actionType}: ${t.actionPayload}`);

    return `\nUser's Personal CYPHER Neural Memory Core:\n` +
      `[MEMORIES & DIRECTIVES]\n${memLines.join('\n')}\n` +
      `[INSTILLED ROUTINES]\n${rtnLines.join('\n')}\n` +
      `[ACTIVE ALARMS]\n${almLines.join('\n')}\n` +
      `[TAUGHT RULES]\n${trigLines.join('\n')}\n`;
  }
}

export const memoryService = new MemoryService();

// Backward compatibility alias for knowledgeService
export const knowledgeService = memoryService;
