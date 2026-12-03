/**
 * @file cyber_audio_engine.ts
 * @description Web Audio Synth & Telemetry Analyzer for real-time visualizer reactivity.
 */

export interface AudioTelemetry {
  overallLevel: number; // 0 to 1
  bassLevel: number;    // 0 to 1
  midLevel: number;     // 0 to 1
  trebleLevel: number;  // 0 to 1
  frequencyData: Uint8Array;
}

class CyberAudioEngine {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private isMusicPlaying: boolean = false;
  private sequenceTimer: any = null;
  private step: number = 0;
  private freqArray: Uint8Array = new Uint8Array(64);

  private initContext() {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 128;
        this.analyser.smoothingTimeConstant = 0.8;
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  public toggleMusic(): boolean {
    this.initContext();
    if (this.isMusicPlaying) {
      this.stopMusic();
      return false;
    } else {
      this.startMusic();
      return true;
    }
  }

  public getIsPlaying(): boolean {
    return this.isMusicPlaying;
  }

  public startMusic() {
    this.initContext();
    if (!this.audioCtx || !this.analyser) return;

    this.isMusicPlaying = true;
    this.step = 0;

    // 124 BPM Cyber Synth Sequencer
    const intervalMs = (60 / 124 / 4) * 1000; // 16th notes
    this.sequenceTimer = setInterval(() => {
      this.playStep();
      this.step = (this.step + 1) % 16;
    }, intervalMs);
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    if (this.sequenceTimer) {
      clearInterval(this.sequenceTimer);
      this.sequenceTimer = null;
    }
  }

  private playStep() {
    if (!this.audioCtx || !this.analyser) return;
    const now = this.audioCtx.currentTime;

    // Bass Kick on steps 0, 4, 8, 12
    if (this.step % 4 === 0) {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.14);

      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(this.analyser);
      gain.connect(this.audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.18);
    }

    // Hi-hat / Percussion on off-beats (step 2, 6, 10, 14)
    if (this.step % 2 === 0 && this.step % 4 !== 0) {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(200, now + 0.05);

      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.analyser);
      gain.connect(this.audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.05);
    }

    // Cyber Synth Lead Melody Arpeggio
    const notes = [220, 261.63, 329.63, 392.0, 440, 523.25, 659.25, 523.25];
    if (this.step % 2 === 0 || this.step === 7 || this.step === 15) {
      const noteFreq = notes[this.step % notes.length];
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      const filter = this.audioCtx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(noteFreq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200 + (this.step % 4) * 400, now);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.analyser);
      gain.connect(this.audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.13);
    }
  }

  public getTelemetry(externalVoiceLevel: number = 0): AudioTelemetry {
    if (!this.analyser) {
      const simLevel = Math.max(externalVoiceLevel, 0);
      return {
        overallLevel: simLevel,
        bassLevel: simLevel * 0.9,
        midLevel: simLevel * 0.7,
        trebleLevel: simLevel * 0.5,
        frequencyData: this.freqArray,
      };
    }

    this.analyser.getByteFrequencyData(this.freqArray);

    let sum = 0;
    let bassSum = 0;
    let midSum = 0;
    let trebleSum = 0;

    const len = this.freqArray.length;
    for (let i = 0; i < len; i++) {
      const val = this.freqArray[i];
      sum += val;
      if (i < len * 0.2) bassSum += val;
      else if (i < len * 0.6) midSum += val;
      else trebleSum += val;
    }

    const maxVal = len * 255;
    const overall = Math.max(sum / maxVal, externalVoiceLevel);
    const bass = Math.max(bassSum / (len * 0.2 * 255), externalVoiceLevel * 0.9);
    const mid = Math.max(midSum / (len * 0.4 * 255), externalVoiceLevel * 0.7);
    const treble = Math.max(trebleSum / (len * 0.4 * 255), externalVoiceLevel * 0.5);

    return {
      overallLevel: Math.min(1.0, overall),
      bassLevel: Math.min(1.0, bass),
      midLevel: Math.min(1.0, mid),
      trebleLevel: Math.min(1.0, treble),
      frequencyData: this.freqArray,
    };
  }
}

export const cyberAudioEngine = new CyberAudioEngine();
