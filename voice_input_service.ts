/**
 * @file voice_input_service.ts
 * @description Voice input & Continuous Wake Word ("Hey Cypher") listener for CYPHER Assistant.
 * 
 * Operating Principles:
 * - Always-on passive listening in the background.
 * - STRICT WAKE WORD FILTER: Zero actions or responses are triggered unless the utterance begins with or contains
 *   the wake phrase ("Hey Cypher", "Cypher", "OK Cypher", "Hi Cypher", "Hey Ultron").
 * - Instant hotword cancellation ("Stop", "Halt", "Silence").
 * - Real-time microphone audio energy analysis for the 3D reactive matrix.
 */

import { stopManager } from './stop_manager';
import { speechService } from './speech_service';

export interface VoiceInputCallbacks {
  onListeningStart?: () => void;
  onListeningEnd?: () => void;
  onTranscript?: (transcript: string, isFinal: boolean) => void;
  onWakeWordDetected?: (commandAfterWake: string, fullPhrase: string) => void;
  onVolumeChange?: (volume: number) => void; // 0.0 to 1.0
  onError?: (error: string) => void;
}

// Window typing for SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

class VoiceInputService {
  private recognition: any = null;
  private isListening: boolean = false;
  private isSupported: boolean = false;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private volumeListeners: Set<(vol: number) => void> = new Set();
  private animFrameId: number | null = null;
  private callbacks: VoiceInputCallbacks = {};
  private shouldKeepListening: boolean = true; // Always listening by default (ambient model)
  private restartTimeout: any = null;
  private lastProcessedTimestamp: number = 0;
  private directPromptMode: boolean = false;
  private directPromptTimeout: any = null;
  private openMicMode: boolean = false;
  private silenceCommitTimeout: any = null;
  private pendingUtterance: { command: string; full: string } | null = null;

  public setOpenMicMode(active: boolean): void {
    this.openMicMode = active;
  }

  public getOpenMicMode(): boolean {
    return this.openMicMode;
  }

  public setDirectPromptMode(active: boolean, timeoutMs: number = 10000): void {
    this.directPromptMode = active;
    if (this.directPromptTimeout) {
      clearTimeout(this.directPromptTimeout);
      this.directPromptTimeout = null;
    }
    if (active) {
      this.directPromptTimeout = setTimeout(() => {
        this.directPromptMode = false;
      }, timeoutMs);
    }
  }

  public getDirectPromptMode(): boolean {
    return this.directPromptMode;
  }

  private clearSilenceTimer(): void {
    if (this.silenceCommitTimeout) {
      clearTimeout(this.silenceCommitTimeout);
      this.silenceCommitTimeout = null;
    }
  }

  private scheduleSilenceCommit(command: string, full: string, delayMs: number = 950): void {
    this.clearSilenceTimer();
    this.pendingUtterance = { command, full };
    this.silenceCommitTimeout = setTimeout(() => {
      this.commitPendingUtterance();
    }, delayMs);
  }

  private commitPendingUtterance(): void {
    this.clearSilenceTimer();
    if (!this.pendingUtterance) return;
    const { command, full } = this.pendingUtterance;
    this.pendingUtterance = null;
    const now = Date.now();
    if (now - this.lastProcessedTimestamp > 500) {
      this.lastProcessedTimestamp = now;
      this.setDirectPromptMode(false);
      this.callbacks.onWakeWordDetected?.(command, full);
    }
  }

  public subscribeVolume(listener: (vol: number) => void): () => void {
    this.volumeListeners.add(listener);
    return () => {
      this.volumeListeners.delete(listener);
    };
  }

  private isOfflineMode: boolean = false;
  private networkRetryDelay: number = 10000;

  constructor() {
    if (typeof window !== 'undefined') {
      const SpeechRecognitionConstructor =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognitionConstructor) {
        this.isSupported = true;
        this.recognition = new SpeechRecognitionConstructor();
        this.setupRecognition();
      }

      window.addEventListener('online', () => {
        this.isOfflineMode = false;
        if (this.shouldKeepListening && !this.isListening) {
          try {
            this.recognition?.start();
          } catch {}
        }
      });

      window.addEventListener('offline', () => {
        this.isOfflineMode = true;
      });
    }

    // StopManager hook
    stopManager.registerStopCallback(() => {
      // Temporarily halt on stop, then keep standing by
      this.stopListening();
    });
  }

  public getIsOffline(): boolean {
    return this.isOfflineMode;
  }

  public simulateVoiceUtterance(command: string): void {
    const clean = command.trim();
    if (!clean) return;
    this.callbacks.onTranscript?.(`⚡ [VOICE DIRECTIVE]: ${clean}`, true);
    this.callbacks.onWakeWordDetected?.(clean, clean);
  }

  private setupRecognition(): void {
    if (!this.recognition) return;

    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';
    this.recognition.maxAlternatives = 1;

    this.recognition.onstart = () => {
      this.isListening = true;
      this.callbacks.onListeningStart?.();
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.callbacks.onListeningEnd?.();

      // If an utterance was pending when speech ended, commit it now
      if (this.pendingUtterance) {
        this.commitPendingUtterance();
      }

      // If continuous listening / wake word mode is active, restart safely
      if (this.shouldKeepListening && !stopManager.isStopping()) {
        if (this.restartTimeout) clearTimeout(this.restartTimeout);
        const delay = this.isOfflineMode ? 10000 : 250;
        this.restartTimeout = setTimeout(() => {
          if (this.shouldKeepListening && !this.isListening) {
            try {
              this.recognition?.start();
            } catch {
              // Ignore restart collision if already starting
            }
          }
        }, delay);
      } else {
        this.stopVolumeAnalysis();
      }
    };

    this.recognition.onresult = (event: any) => {
      // If CYPHER is currently speaking its own TTS response, ignore self-echo to prevent feedback loops
      if (speechService.getIsSpeaking()) {
        return;
      }

      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const text = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += text;
        } else {
          interim += text;
        }
      }

      const activeText = (final || interim).trim();
      if (!activeText) return;

      // 1. FAST CHECK FOR IMMEDIATE STOP HOTWORDS
      if (/\b(?:stop(?:\s+cypher)?|cancel|halt|silence|be\s+quiet|shut\s+up|pause)\b/i.test(activeText)) {
        this.clearSilenceTimer();
        this.pendingUtterance = null;
        stopManager.triggerStop('Voice Hotword: Stop');
        this.callbacks.onTranscript?.('[HALT DETECTED: STOP]', true);
        return;
      }

      // 2. CHECK FOR OPEN-MIC CONVERSATION MODE OR ACTIVE DIRECT PROMPT
      if (this.openMicMode || this.directPromptMode) {
        this.callbacks.onTranscript?.(activeText, !!final);
        if (final) {
          this.clearSilenceTimer();
          const now = Date.now();
          if (now - this.lastProcessedTimestamp > 400) {
            this.lastProcessedTimestamp = now;
            if (!this.openMicMode) {
              this.setDirectPromptMode(false);
            }
            this.callbacks.onWakeWordDetected?.(activeText, activeText);
          }
        } else {
          // If the speech engine is streaming interim results, auto-commit upon 900ms silence
          this.scheduleSilenceCommit(activeText, activeText, 950);
        }
        return;
      }

      // 3. CYPHER WAKE WORD PARSING
      // Expands phonetics: "Cypher", "Cipher", "Sypher", "Psypher", "Cyber", "Saifer", "Ultron", "Jarvis", "Computer", "Assistant"
      const wakeWordRegex = /(?:^|\b)(?:hey|ok|okay|hi|yo|hello|dear)?\s*(?:cypher|cipher|cyphr|sypher|psypher|cyber|saifer|seifer|sniper|ultron|jarvis|computer|assistant)[,:\s]*(.*)$/i;
      const wakeMatch = activeText.match(wakeWordRegex);

      if (wakeMatch) {
        const statementAfterWake = wakeMatch[1].trim();
        this.callbacks.onTranscript?.(activeText, !!final);

        if (final) {
          this.clearSilenceTimer();
          const now = Date.now();
          if (now - this.lastProcessedTimestamp > 500) {
            this.lastProcessedTimestamp = now;
            this.callbacks.onWakeWordDetected?.(statementAfterWake, activeText);
          }
        } else if (statementAfterWake) {
          // Has actionable command after wake word in interim speech
          this.scheduleSilenceCommit(statementAfterWake, activeText, 950);
        } else {
          // Just wake word was spoken
          this.scheduleSilenceCommit('', activeText, 900);
        }
      } else {
        // Ambient conversation is displayed in standby mode
        this.callbacks.onTranscript?.(`[Standby: Say "Cypher"...] ${activeText}`, false);
      }
    };

    this.recognition.onerror = (event: any) => {
      if (event.error === 'network') {
        this.isOfflineMode = true;
        this.callbacks.onTranscript?.('[OFFLINE SPEECH: Web recognition server unavailable. Offline input active.]', false);
        return;
      }
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        console.warn('[VoiceInputService] Recognition notice:', event.error);
        if (event.error === 'not-allowed') {
          this.callbacks.onError?.('Microphone access not permitted. Click the mic icon or allow permissions in your browser.');
        } else {
          this.callbacks.onError?.(`Microphone notice: ${event.error}`);
        }
      }
    };
  }

  /**
   * Starts microphone audio volume analysis using Web Audio API for 3D Orb reactivity.
   */
  private async startVolumeAnalysis(): Promise<void> {
    if (this.analyser && this.audioContext) return;

    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioCtx();
      const source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 64;
      source.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const updateVolume = () => {
        if (!this.analyser || !this.isListening) return;
        this.analyser.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;
        const normalized = Math.min(1, Math.max(0, average / 128));

        this.callbacks.onVolumeChange?.(normalized);
        for (const listener of this.volumeListeners) {
          listener(normalized);
        }
        this.animFrameId = requestAnimationFrame(updateVolume);
      };

      updateVolume();
    } catch (err) {
      console.warn('[VoiceInputService] Mic audio stream not available for visualizer', err);
    }
  }

  private stopVolumeAnalysis(): void {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
    if (this.audioContext && this.audioContext.state !== 'closed') {
      try {
        this.audioContext.close();
      } catch {}
      this.audioContext = null;
    }
    this.analyser = null;
    this.callbacks.onVolumeChange?.(0);
    for (const listener of this.volumeListeners) {
      listener(0);
    }
  }

  /**
   * Starts always-on passive or active voice listening.
   */
  public startListening(callbacks: VoiceInputCallbacks = {}, continuousMode: boolean = true): boolean {
    if (!this.isSupported || !this.recognition) {
      callbacks.onError?.('Speech recognition is not supported in this browser.');
      return false;
    }

    this.callbacks = { ...this.callbacks, ...callbacks };
    this.shouldKeepListening = continuousMode;

    if (this.isListening) {
      this.startVolumeAnalysis();
      return true;
    }

    try {
      this.recognition.start();
      this.startVolumeAnalysis();
      return true;
    } catch (err) {
      console.warn('[VoiceInputService] Recognition start warning', err);
      return false;
    }
  }

  /**
   * Stops listening.
   */
  public stopListening(): void {
    this.shouldKeepListening = false;
    if (this.restartTimeout) {
      clearTimeout(this.restartTimeout);
      this.restartTimeout = null;
    }
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch {}
    }
    this.isListening = false;
    this.stopVolumeAnalysis();
  }

  public getIsListening(): boolean {
    return this.isListening;
  }

  public isVoiceInputSupported(): boolean {
    return this.isSupported;
  }
}

export const voiceInputService = new VoiceInputService();
