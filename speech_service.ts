import { geminiSpeak, stopGemini } from './tts_client';
/**
 * @file speech_service.ts
 * @description Speech Synthesis (Text-to-Speech) service for CYPHER Assistant.
 * 
 * Safety & Formatting: Automatically strips markdown symbols (#, *, `, code blocks, URLs)
 * and guarantees immediate silence whenever STOP is triggered.
 */

import { stopManager } from './stop_manager';

export interface SpeechCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
  onBoundary?: (charIndex: number) => void;
}

class SpeechService {
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private isSpeaking: boolean = false;
  private voices: SpeechSynthesisVoice[] = [];
  private isSupported: boolean = false;
  private volumeListeners: Set<(vol: number) => void> = new Set();
  private speechAnimFrame: number | null = null;

  public subscribeVolume(listener: (vol: number) => void): () => void {
    this.volumeListeners.add(listener);
    return () => {
      this.volumeListeners.delete(listener);
    };
  }

  private emitVolume(vol: number) {
    for (const listener of this.volumeListeners) {
      listener(vol);
    }
  }

  private startSpeakingVolumePulse() {
    this.stopSpeakingVolumePulse();
    const startTime = Date.now();

    const updatePulse = () => {
      if (!this.isSpeaking) {
        this.emitVolume(0);
        return;
      }

      const elapsed = (Date.now() - startTime) / 1000;
      // Realistic speech modulation envelope: combining syllable carrier (4Hz), word cadence (8Hz) and phoneme fluctuations
      const base = 0.35;
      const syllable = Math.sin(elapsed * 9.5) * 0.28;
      const cadence = Math.cos(elapsed * 16.2) * 0.18;
      const noise = (Math.random() - 0.5) * 0.12;
      const vol = Math.max(0.05, Math.min(1.0, base + syllable + cadence + noise));

      this.emitVolume(vol);
      this.speechAnimFrame = requestAnimationFrame(updatePulse);
    };

    this.speechAnimFrame = requestAnimationFrame(updatePulse);
  }

  private stopSpeakingVolumePulse() {
    if (this.speechAnimFrame) {
      cancelAnimationFrame(this.speechAnimFrame);
      this.speechAnimFrame = null;
    }
    this.emitVolume(0);
  }

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
      this.isSupported = true;
      this.loadVoices();
      if (this.synth.onvoiceschanged !== undefined) {
        this.synth.onvoiceschanged = () => this.loadVoices();
      }

      // Proactively unlock speech synthesis on first user interaction in browser/iframe
      const unlockSynth = () => {
        try {
          if (this.synth) {
            if (this.synth.paused) {
              this.synth.resume();
            }
            if (this.voices.length === 0) {
              this.loadVoices();
            }
          }
        } catch {}
      };
      window.addEventListener('pointerdown', unlockSynth, { passive: true });
      window.addEventListener('keydown', unlockSynth, { passive: true });
      window.addEventListener('touchstart', unlockSynth, { passive: true });
    }

    // Register with StopManager for instantaneous interruption
    stopManager.registerStopCallback(() => {
      this.stop();
    });
  }

  private loadVoices(): void {
    if (!this.synth) return;
    this.voices = this.synth.getVoices();
  }

  public getAvailableVoices(): SpeechSynthesisVoice[] {
    if (!this.synth) return [];
    if (this.voices.length === 0) {
      this.voices = this.synth.getVoices();
    }
    return this.voices;
  }

  private keepAliveInterval: any = null;

  private startKeepAlive() {
    this.stopKeepAlive();
    this.keepAliveInterval = setInterval(() => {
      if (this.synth && this.isSpeaking) {
        this.synth.pause();
        this.synth.resume();
      }
    }, 9000);
  }

  private stopKeepAlive() {
    if (this.keepAliveInterval) {
      clearInterval(this.keepAliveInterval);
      this.keepAliveInterval = null;
    }
  }

  /**
   * Discovers the most natural sounding Alexa/Assistant voice available on the system.
   */
  public findBestAssistantVoice(available?: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
    const list = available || this.getAvailableVoices();
    if (list.length === 0) return null;

    // 1. Direct Alexa match
    const alexa = list.find((v) => /alexa|amazon/i.test(v.name));
    if (alexa) return alexa;

    // 2. High-grade natural assistant female voices (Jenny, Aria, Samantha, Zira, Google US/UK)
    const topNatural = list.find(
      (v) =>
        v.lang.startsWith('en') &&
        /(?:jenny|aria|samantha|zira|victoria|karen|sonia|natural.*female|google\s+us\s+english|google\s+uk\s+english\s+female)/i.test(
          v.name
        )
    );
    if (topNatural) return topNatural;

    // 3. Any English natural/neural voice
    const anyNaturalEn = list.find((v) => v.lang.startsWith('en') && /(?:natural|neural|online)/i.test(v.name));
    if (anyNaturalEn) return anyNaturalEn;

    // 4. Any English female voice
    const femaleEn = list.find((v) => v.lang.startsWith('en') && /(?:female|woman)/i.test(v.name));
    if (femaleEn) return femaleEn;

    // 5. Default en-US / en-GB
    const standardEn = list.find((v) => v.lang === 'en-US' || v.lang === 'en-GB' || v.lang.startsWith('en'));
    return standardEn || list[0] || null;
  }

  /**
   * Sanitizes text for natural audio reading by stripping Markdown and symbols.
   */
  public cleanTextForSpeech(text: string): string {
    if (!text) return '';

    let clean = text;

    // 1. Remove code blocks and backticks
    clean = clean.replace(/```[\s\S]*?```/g, ' [code block omitted] ');
    clean = clean.replace(/`([^`]+)`/g, '$1');

    // 2. Remove emojis and unicode icons
    clean = clean.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '');

    // 3. Phonetic and conversational pronunciation improvements
    clean = clean.replace(/\bOSINT\b/gi, "God's Eye");
    clean = clean.replace(/\bcyphr\b/gi, 'Cypher');
    clean = clean.replace(/\balexa\b/gi, 'Cypher');
    clean = clean.replace(/\bCVE-(\d+)/gi, 'C.V.E. $1');
    clean = clean.replace(/\bAPI\b/g, 'A.P.I.');
    clean = clean.replace(/\bUI\b/g, 'U.I.');
    clean = clean.replace(/(\d+)\s*°F\b/g, '$1 degrees Fahrenheit');
    clean = clean.replace(/(\d+)\s*°C\b/g, '$1 degrees Celsius');
    clean = clean.replace(/%/g, ' percent');
    clean = clean.replace(/&/g, ' and ');
    clean = clean.replace(/\bvs\.?\b/gi, 'versus');

    // 4. Remove Markdown headings (#, ##, ###)
    clean = clean.replace(/^#{1,6}\s+/gm, '');

    // 5. Remove bold / italics (*, **, _, __)
    clean = clean.replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1');

    // 6. Remove Markdown links [text](url) -> keep text
    clean = clean.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    // 7. Remove raw URLs
    clean = clean.replace(/https?:\/\/[^\s]+/g, ' web link ');

    // 8. Remove bullet points and blockquotes
    clean = clean.replace(/^[\s*-+>]+/gm, '');

    // 9. Remove stray symbols (~, |, ^, {}, [], <>)
    clean = clean.replace(/[~|^<>{}[\]]/g, ' ');

    // 10. Normalize multiple spaces and line breaks
    clean = clean.replace(/\s+/g, ' ').trim();

    return clean;
  }

  private speechQueue: string[] = [];
  private watchdogTimer: any = null;

  /**
   * Splits text into natural sentence chunks for reliable speech delivery.
   */
  private splitIntoChunks(text: string, maxChunkLen: number = 160): string[] {
    if (text.length <= maxChunkLen) return [text];

    const sentences = text.match(/[^.!?]+[.!?]+|\S+/g) || [text];
    const chunks: string[] = [];
    let current = '';

    for (const s of sentences) {
      if ((current + ' ' + s).trim().length > maxChunkLen && current.trim()) {
        chunks.push(current.trim());
        current = s;
      } else {
        current = (current + ' ' + s).trim();
      }
    }
    if (current.trim()) {
      chunks.push(current.trim());
    }
    return chunks.length > 0 ? chunks : [text];
  }

  /**
   * Speaks the provided text using the configured voice settings.
   */
  public speak(
    text: string,
    options: {
      voiceURI?: string;
      volume?: number;
      rate?: number;
      pitch?: number;
      callbacks?: SpeechCallbacks;
    } = {}
  ): void {
    if (options.voiceURI && options.voiceURI.startsWith('gemini:')) {
      const g = this.cleanTextForSpeech(text);
      if (!g) { options.callbacks?.onEnd?.(); return; }
      this.synth?.cancel();
      geminiSpeak(g.slice(0, 700), options.voiceURI.slice(7), { volume: options.volume, onStart: options.callbacks?.onStart })
        .then((r) => { if (r !== 'superseded') options.callbacks?.onEnd?.(); })
        .catch(() => this.speak(text, { ...options, voiceURI: undefined }));
      return;
    }
    if (!this.isSupported || !this.synth) {
      options.callbacks?.onError?.(new Error('SpeechSynthesis not supported on this platform.'));
      return;
    }

    const clean = this.cleanTextForSpeech(text);
    if (!clean) {
      options.callbacks?.onEnd?.();
      return;
    }

    // Stop any existing utterance if currently speaking
    const wasSpeaking = this.isSpeaking;
    if (wasSpeaking) {
      this.stop();
    }

    const chunks = this.splitIntoChunks(clean, 170);
    this.speechQueue = [...chunks];

    const speakNextChunk = (index: number) => {
      if (index >= this.speechQueue.length) {
        this.isSpeaking = false;
        this.currentUtterance = null;
        this.stopSpeakingVolumePulse();
        this.stopKeepAlive();
        if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
        options.callbacks?.onEnd?.();
        return;
      }

      const chunk = this.speechQueue[index];
      const utterance = new SpeechSynthesisUtterance(chunk);
      this.currentUtterance = utterance;

      const available = this.getAvailableVoices();
      if (options.voiceURI) {
        const selected = available.find((v) => v.voiceURI === options.voiceURI);
        if (selected) utterance.voice = selected;
      } else {
        const best = this.findBestAssistantVoice(available);
        if (best) utterance.voice = best;
      }

      utterance.volume = options.volume !== undefined ? Math.max(0, Math.min(1, options.volume)) : 0.95;
      utterance.rate = options.rate !== undefined ? Math.max(0.5, Math.min(2, options.rate)) : 1.02;
      utterance.pitch = options.pitch !== undefined ? Math.max(0.5, Math.min(1.5, options.pitch)) : 1.02;

      utterance.onstart = () => {
        this.isSpeaking = true;
        this.startSpeakingVolumePulse();
        this.startKeepAlive();
        if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
        if (index === 0) {
          options.callbacks?.onStart?.();
        }
      };

      utterance.onend = () => {
        if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
        speakNextChunk(index + 1);
      };

      utterance.onerror = (e) => {
        if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
        if (e.error !== 'canceled' && e.error !== 'interrupted') {
          console.warn('[SpeechService] Utterance notice:', e.error);
        }
        // Advance to next chunk or finish gracefully
        if (index + 1 < this.speechQueue.length && e.error !== 'canceled') {
          speakNextChunk(index + 1);
        } else {
          this.isSpeaking = false;
          this.currentUtterance = null;
          this.stopSpeakingVolumePulse();
          this.stopKeepAlive();
          options.callbacks?.onEnd?.();
        }
      };

      utterance.onboundary = (e) => {
        options.callbacks?.onBoundary?.(e.charIndex);
      };

      // Watchdog: If browser pauses or drops the utterance before onstart
      if (this.watchdogTimer) clearTimeout(this.watchdogTimer);
      this.watchdogTimer = setTimeout(() => {
        if (this.isSpeaking && this.synth) {
          try {
            this.synth.resume();
          } catch {}
        } else if (!this.isSpeaking) {
          // If never started within 4s, gracefully exit
          this.isSpeaking = false;
          this.stopSpeakingVolumePulse();
          this.stopKeepAlive();
          options.callbacks?.onEnd?.();
        }
      }, 3500);

      try {
        if (this.synth.paused) {
          this.synth.resume();
        }
        this.synth.speak(utterance);
      } catch (err) {
        console.error('[SpeechService] Speak error', err);
        this.isSpeaking = false;
        this.stopSpeakingVolumePulse();
        this.stopKeepAlive();
        options.callbacks?.onError?.(err);
      }
    };

    // If was previously speaking and cancelled, give Chromium 70ms to flush, else dispatch immediately
    if (wasSpeaking) {
      setTimeout(() => speakNextChunk(0), 70);
    } else {
      setTimeout(() => speakNextChunk(0), 25);
    }
  }

  /**
   * Immediately stops all speech synthesis output.
   */
  public stop(): void {
    stopGemini();
    if (this.watchdogTimer) {
      clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
    this.speechQueue = [];
    this.stopSpeakingVolumePulse();
    this.stopKeepAlive();
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch (err) {
        console.error('[SpeechService] Cancel error', err);
      }
    }
    this.isSpeaking = false;
    this.currentUtterance = null;
  }

  public getIsSpeaking(): boolean {
    return this.isSpeaking || (this.synth ? this.synth.speaking : false);
  }

  public isVoiceSupported(): boolean {
    return this.isSupported;
  }
}

export const speechService = new SpeechService();
