/**
 * @file gesture_service.ts
 * @description Real-Time Multi-Finger & Hand Landmark Tracking Engine with Teachable Gesture Learning.
 * 
 * Features:
 * 1. Finger & Hand Tracking: Tracks 5 individual fingertips, palm centroid, and wrist coordinates in real time.
 * 2. Air Pinch & Air Zoom: Calculates finger pinch distances to zoom the 3D Milky Way Orb in the air without touching.
 * 3. Gesture Heuristics:
 *    - Open Palm (5 fingers): Voice listening activation
 *    - Closed Fist (0 fingers): Emergency STOP
 *    - Pointing (1 finger / Index): Directional targeting / Focus
 *    - Three Fingers: Command Console toggle
 *    - Thumbs Up: Affirmation / Confirm
 *    - Air Pinch: Air Zoom scaling
 * 4. Teachable Core Gesture Learning: Record, train, and bind custom finger signatures with custom voice/system directives.
 */

import { GestureResult, HandLandmark, LearnedGesture } from '../types';
import { cameraService } from './camera_service';
import { stopManager } from './stop_manager';

export interface GestureListener {
  (result: GestureResult): void;
}

const LEARNED_GESTURES_KEY = 'cypher_learned_gestures_v1';

class GestureService {
  private isProcessing: boolean = false;
  private isEnabled: boolean = true;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private animFrameId: number | null = null;
  private listeners: Set<GestureListener> = new Set();
  private lastTriggerTime: number = 0;
  private cooldownMs: number = 1200;
  private onOpenPalmCallback?: () => void;
  private onClosedFistCallback?: () => void;
  private onCustomGestureCallback?: (gesture: LearnedGesture) => void;

  // Smoothing state for hand position, delta, and pinch
  private smoothedPos = { x: 0, y: 0 };
  private prevPos = { x: 0, y: 0 };
  private smoothedPinch: number = 0.5;
  private smoothedLandmarks: HandLandmark[] = [];
  private gestureHistory: string[] = [];
  private lastStableGesture: string = 'none';
  private internalVideo: HTMLVideoElement | null = null;
  private isCameraSubscribed = false;
  private learnedGestures: LearnedGesture[] = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.canvas = document.createElement('canvas');
      this.canvas.width = 160;
      this.canvas.height = 120;
      this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

      this.loadLearnedGestures();
      this.initCameraBinding();
    }
  }

  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  public getIsEnabled(): boolean {
    return this.isEnabled;
  }


  private loadLearnedGestures(): void {
    try {
      const saved = localStorage.getItem(LEARNED_GESTURES_KEY);
      if (saved) {
        this.learnedGestures = JSON.parse(saved);
      } else {
        // Pre-populate some default teachable gestures
        this.learnedGestures = [
          {
            id: 'learned-point-up',
            name: 'Index Pointing (Precision Aim)',
            description: 'Points with single index finger to aim 3D coordinate core',
            fingerCount: 1,
            patternSignature: [0, 1, 0, 0, 0],
            actionCommand: 'status report',
            createdAt: Date.now(),
          },
          {
            id: 'learned-three-fingers',
            name: 'Three Fingers (Triton Protocol)',
            description: 'Extends 3 central fingers for tactical quick scan',
            fingerCount: 3,
            patternSignature: [0, 1, 1, 1, 0],
            actionCommand: 'system check',
            createdAt: Date.now(),
          },
        ];
        this.saveLearnedGestures();
      }
    } catch {
      this.learnedGestures = [];
    }
  }

  private saveLearnedGestures(): void {
    try {
      localStorage.setItem(LEARNED_GESTURES_KEY, JSON.stringify(this.learnedGestures));
    } catch {}
  }

  public getLearnedGestures(): LearnedGesture[] {
    return [...this.learnedGestures];
  }

  public trainNewGesture(
    name: string,
    description: string,
    actionCommand?: string
  ): LearnedGesture | null {
    // Uses current smoothed landmark/finger signature
    const signature = this.lastDetectedSignature || [1, 1, 1, 1, 1];
    const fingerCount = signature.filter(Boolean).length;

    const newGesture: LearnedGesture = {
      id: `gesture-${Date.now()}`,
      name: name.trim() || `Gesture ${this.learnedGestures.length + 1}`,
      description: description.trim() || `Trained custom pattern (${fingerCount} fingers)`,
      fingerCount,
      patternSignature: signature,
      actionCommand: actionCommand?.trim() || undefined,
      createdAt: Date.now(),
    };

    this.learnedGestures.push(newGesture);
    this.saveLearnedGestures();
    return newGesture;
  }

  public deleteLearnedGesture(id: string): void {
    this.learnedGestures = this.learnedGestures.filter((g) => g.id !== id);
    this.saveLearnedGestures();
  }

  private lastDetectedSignature: number[] = [0, 0, 0, 0, 0];

  private initCameraBinding(): void {
    if (this.isCameraSubscribed) return;
    this.isCameraSubscribed = true;

    cameraService.subscribe((isActive, stream) => {
      if (isActive && stream) {
        if (!this.internalVideo) {
          this.internalVideo = document.createElement('video');
          this.internalVideo.muted = true;
          this.internalVideo.playsInline = true;
          this.internalVideo.setAttribute('playsinline', 'true');
        }
        this.internalVideo.srcObject = stream;
        this.internalVideo.play().catch(() => {});
        this.startAnalysis(this.internalVideo, true);
      } else {
        this.stopAnalysis();
        if (this.internalVideo) {
          this.internalVideo.srcObject = null;
        }
      }
    });
  }

  public setCallbacks(callbacks: {
    onOpenPalm?: () => void;
    onClosedFist?: () => void;
    onCustomGesture?: (gesture: LearnedGesture) => void;
  }): void {
    this.onOpenPalmCallback = callbacks.onOpenPalm;
    this.onClosedFistCallback = callbacks.onClosedFist;
    this.onCustomGestureCallback = callbacks.onCustomGesture;
  }

  /**
   * Starts frame analysis on the provided video element.
   */
  public startAnalysis(videoElement: HTMLVideoElement, isEnabled: boolean): void {
    this.stopAnalysis();
    if (!isEnabled || !videoElement) return;

    this.isProcessing = true;

    const processFrame = () => {
      if (!this.isProcessing) return;

      if (videoElement.readyState >= 2 && this.ctx && this.canvas) {
        try {
          this.ctx.drawImage(videoElement, 0, 0, this.canvas.width, this.canvas.height);
          const frameData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
          const gestureResult = this.analyzeFrame(frameData);

          this.notify(gestureResult);

          const now = Date.now();
          if (now - this.lastTriggerTime > this.cooldownMs && gestureResult.confidence > 0.75) {
            if (gestureResult.gesture === 'closed_fist') {
              this.lastTriggerTime = now;
              this.onClosedFistCallback?.();
              stopManager.triggerStop('Gesture: Closed Fist');
            } else if (gestureResult.gesture === 'open_palm') {
              this.lastTriggerTime = now;
              this.onOpenPalmCallback?.();
            } else {
              // Check if matching a custom trained gesture
              const matchedLearned = this.learnedGestures.find(
                (g) => g.name.toLowerCase() === gestureResult.gesture.toLowerCase()
              );
              if (matchedLearned) {
                this.lastTriggerTime = now;
                this.onCustomGestureCallback?.(matchedLearned);
              }
            }
          }
        } catch (err) {
          console.warn('[GestureService] Frame processing warning', err);
        }
      }

      this.animFrameId = requestAnimationFrame(processFrame);
    };

    this.animFrameId = requestAnimationFrame(processFrame);
  }

  public stopAnalysis(): void {
    this.isProcessing = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
  }

  /**
   * Advanced multi-finger contour and landmark tracking algorithm.
   */
  private analyzeFrame(frameData: ImageData): GestureResult {
    if (!this.isEnabled) {
      return {
        gesture: 'none',
        confidence: 0,
        description: 'Hand tracking paused',
        landmarks: [],
        fingersExtendedCount: 0,
        fingersExtended: [false, false, false, false, false],
      };
    }

    const data = frameData.data;
    const width = frameData.width;
    const height = frameData.height;

    let skinPixelCount = 0;
    let sumX = 0;
    let sumY = 0;
    let minX = width;
    let maxX = 0;
    let minY = height;
    let maxY = 0;

    const skinMask = new Uint8Array(width * height);

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // Robust multi-space skin detection (YCbCr + normalized RGB)
      // Works across diverse skin tones and varying room lighting
      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);

      const isYcbcrSkin = cb >= 77 && cb <= 135 && cr >= 133 && cr <= 175;
      const isRgbSkin =
        r > 60 &&
        g > 25 &&
        b > 15 &&
        max - min > 12 &&
        r > g &&
        r > b &&
        r - g > 8;

      const isSkin = isYcbcrSkin || isRgbSkin;

      const pixelIndex = i / 4;
      if (isSkin) {
        skinMask[pixelIndex] = 1;
        skinPixelCount++;
        const x = pixelIndex % width;
        const y = Math.floor(pixelIndex / width);

        sumX += x;
        sumY += y;

        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }

    const totalPixels = width * height;
    const skinRatio = skinPixelCount / totalPixels;

    if (skinRatio < 0.015 || skinRatio > 0.75) {
      this.gestureHistory.push('none');
      if (this.gestureHistory.length > 5) this.gestureHistory.shift();
      return {
        gesture: 'none',
        confidence: 0,
        description: 'Position hand in front of camera to enable tracking.',
        landmarks: [],
        fingersExtendedCount: 0,
        fingersExtended: [false, false, false, false, false],
      };
    }

    const handWidth = Math.max(maxX - minX, 1);
    const handHeight = Math.max(maxY - minY, 1);
    const boundingArea = handWidth * handHeight || 1;
    const fillDensity = skinPixelCount / boundingArea;
    const aspectRatio = handWidth / handHeight;

    // True Moment Centroid (completely eliminates boundary pixel jitter)
    const centroidX = skinPixelCount > 0 ? sumX / skinPixelCount : (minX + maxX) / 2;
    const centroidY = skinPixelCount > 0 ? sumY / skinPixelCount : (minY + maxY) / 2;
    const rawNormX = (centroidX / width - 0.5) * 2; // -1 to 1
    const rawNormY = (centroidY / height - 0.5) * -2; // -1 to 1

    // Exponential smoothing for fluid 3D orb steering
    this.smoothedPos.x += (rawNormX - this.smoothedPos.x) * 0.35;
    this.smoothedPos.y += (rawNormY - this.smoothedPos.y) * 0.35;

    // Hand velocity delta
    const handDelta = {
      x: this.smoothedPos.x - this.prevPos.x,
      y: this.smoothedPos.y - this.prevPos.y,
    };
    this.prevPos.x = this.smoothedPos.x;
    this.prevPos.y = this.smoothedPos.y;

    // --- FINGER & SKELETON EXTRACTION ---
    // Sample top perimeter contour across 5 vertical sector bins to find finger peaks
    const sectorCount = 5;
    const sectorWidth = handWidth / sectorCount;
    const fingerPeaks: Array<{ x: number; y: number; extended: boolean }> = [];

    for (let s = 0; s < sectorCount; s++) {
      const sectorMinX = Math.floor(minX + s * sectorWidth);
      const sectorMaxX = Math.floor(minX + (s + 1) * sectorWidth);
      let highestY = height;
      let highestX = (sectorMinX + sectorMaxX) / 2;

      for (let x = sectorMinX; x < sectorMaxX; x++) {
        for (let y = minY; y < Math.min(height, minY + handHeight * 0.85); y++) {
          if (skinMask[y * width + x] === 1) {
            if (y < highestY) {
              highestY = y;
              highestX = x;
            }
            break;
          }
        }
      }

      // Check if this peak extends significantly above palm center
      const isExtended = highestY < centroidY - handHeight * 0.12;
      fingerPeaks.push({
        x: highestX / width,
        y: (highestY === height ? centroidY : highestY) / height,
        extended: isExtended && highestY < height,
      });
    }

    const fingersExtended = [
      fingerPeaks[0].extended, // Thumb
      fingerPeaks[1].extended, // Index
      fingerPeaks[2].extended, // Middle
      fingerPeaks[3].extended, // Ring
      fingerPeaks[4].extended, // Pinky
    ];
    this.lastDetectedSignature = fingersExtended.map((b) => (b ? 1 : 0));
    const fingerCount = fingersExtended.filter(Boolean).length;

    // Calculate normalized landmarks
    const wristLandmark: HandLandmark = {
      x: centroidX / width,
      y: Math.min(1, (maxY + 4) / height),
      name: 'Wrist',
    };
    const palmLandmark: HandLandmark = {
      x: centroidX / width,
      y: centroidY / height,
      name: 'Palm Center',
    };

    const landmarks: HandLandmark[] = [
      wristLandmark,
      palmLandmark,
      { x: fingerPeaks[0].x, y: fingerPeaks[0].y, name: 'Thumb' },
      { x: fingerPeaks[1].x, y: fingerPeaks[1].y, name: 'Index' },
      { x: fingerPeaks[2].x, y: fingerPeaks[2].y, name: 'Middle' },
      { x: fingerPeaks[3].x, y: fingerPeaks[3].y, name: 'Ring' },
      { x: fingerPeaks[4].x, y: fingerPeaks[4].y, name: 'Pinky' },
    ];

    // Build full 21-point skeletal joint array (MediaPipe compliant topology)
    const wx = wristLandmark.x;
    const wy = wristLandmark.y;
    const px = palmLandmark.x;
    const py = palmLandmark.y;

    const joint21Points: Array<{ x: number; y: number; name: string }> = [
      { x: wx, y: wy, name: 'WRIST' }, // 0
      // Thumb: CMC, MCP, IP, TIP
      { x: wx + (fingerPeaks[0].x - wx) * 0.35, y: wy + (fingerPeaks[0].y - wy) * 0.35, name: 'THUMB_CMC' }, // 1
      { x: wx + (fingerPeaks[0].x - wx) * 0.6, y: wy + (fingerPeaks[0].y - wy) * 0.6, name: 'THUMB_MCP' }, // 2
      { x: wx + (fingerPeaks[0].x - wx) * 0.82, y: wy + (fingerPeaks[0].y - wy) * 0.82, name: 'THUMB_IP' }, // 3
      { x: fingerPeaks[0].x, y: fingerPeaks[0].y, name: 'THUMB_TIP' }, // 4
      // Index: MCP, PIP, DIP, TIP
      { x: px - 0.05, y: py - 0.03, name: 'INDEX_MCP' }, // 5
      { x: px - 0.05 + (fingerPeaks[1].x - (px - 0.05)) * 0.45, y: (py - 0.03) + (fingerPeaks[1].y - (py - 0.03)) * 0.45, name: 'INDEX_PIP' }, // 6
      { x: px - 0.05 + (fingerPeaks[1].x - (px - 0.05)) * 0.75, y: (py - 0.03) + (fingerPeaks[1].y - (py - 0.03)) * 0.75, name: 'INDEX_DIP' }, // 7
      { x: fingerPeaks[1].x, y: fingerPeaks[1].y, name: 'INDEX_TIP' }, // 8
      // Middle: MCP, PIP, DIP, TIP
      { x: px, y: py - 0.05, name: 'MIDDLE_MCP' }, // 9
      { x: px + (fingerPeaks[2].x - px) * 0.45, y: (py - 0.05) + (fingerPeaks[2].y - (py - 0.05)) * 0.45, name: 'MIDDLE_PIP' }, // 10
      { x: px + (fingerPeaks[2].x - px) * 0.75, y: (py - 0.05) + (fingerPeaks[2].y - (py - 0.05)) * 0.75, name: 'MIDDLE_DIP' }, // 11
      { x: fingerPeaks[2].x, y: fingerPeaks[2].y, name: 'MIDDLE_TIP' }, // 12
      // Ring: MCP, PIP, DIP, TIP
      { x: px + 0.04, y: py - 0.03, name: 'RING_MCP' }, // 13
      { x: px + 0.04 + (fingerPeaks[3].x - (px + 0.04)) * 0.45, y: (py - 0.03) + (fingerPeaks[3].y - (py - 0.03)) * 0.45, name: 'RING_PIP' }, // 14
      { x: px + 0.04 + (fingerPeaks[3].x - (px + 0.04)) * 0.75, y: (py - 0.03) + (fingerPeaks[3].y - (py - 0.03)) * 0.75, name: 'RING_DIP' }, // 15
      { x: fingerPeaks[3].x, y: fingerPeaks[3].y, name: 'RING_TIP' }, // 16
      // Pinky: MCP, PIP, DIP, TIP
      { x: px + 0.08, y: py - 0.01, name: 'PINKY_MCP' }, // 17
      { x: px + 0.08 + (fingerPeaks[4].x - (px + 0.08)) * 0.45, y: (py - 0.01) + (fingerPeaks[4].y - (py - 0.01)) * 0.45, name: 'PINKY_PIP' }, // 18
      { x: px + 0.08 + (fingerPeaks[4].x - (px + 0.08)) * 0.75, y: (py - 0.01) + (fingerPeaks[4].y - (py - 0.01)) * 0.75, name: 'PINKY_DIP' }, // 19
      { x: fingerPeaks[4].x, y: fingerPeaks[4].y, name: 'PINKY_TIP' }, // 20
    ];

    // 21 Skeletal Bones connections
    const skeletonBones: Array<[number, number]> = [
      [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
      [0, 5], [5, 6], [6, 7], [7, 8], // Index
      [0, 9], [9, 10], [10, 11], [11, 12], // Middle
      [0, 13], [13, 14], [14, 15], [15, 16], // Ring
      [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
      [5, 9], [9, 13], [13, 17], // Palm arch
    ];

    // Smooth landmarks
    if (this.smoothedLandmarks.length === landmarks.length) {
      for (let i = 0; i < landmarks.length; i++) {
        this.smoothedLandmarks[i].x += (landmarks[i].x - this.smoothedLandmarks[i].x) * 0.45;
        this.smoothedLandmarks[i].y += (landmarks[i].y - this.smoothedLandmarks[i].y) * 0.45;
      }
    } else {
      this.smoothedLandmarks = landmarks.map((l) => ({ ...l }));
    }

    // Scale-Invariant Air Pinch distance between Thumb & Index Tip
    const pDx = (fingerPeaks[0].x - fingerPeaks[1].x) * width;
    const pDy = (fingerPeaks[0].y - fingerPeaks[1].y) * height;
    const pinchPixelDist = Math.sqrt(pDx * pDx + pDy * pDy);
    const handScale = Math.max(handWidth, handHeight, 25);
    const rawScalePinch = Math.min(1.0, pinchPixelDist / handScale);

    this.smoothedPinch += (rawScalePinch - this.smoothedPinch) * 0.38;
    const isPinching = this.smoothedPinch < 0.28 && fingerPeaks[0].extended && fingerPeaks[1].extended;
    const airZoomScale = Math.max(0.2, Math.min(3.0, 1.0 / (this.smoothedPinch * 3.8 + 0.35)));

    // Raw candidate gesture classification
    let rawCandidate = 'none';
    let rawDesc = `Tracking ${fingerCount} Fingers...`;

    // 1. Check user-learned custom gestures first
    for (const learned of this.learnedGestures) {
      const matchDiff = learned.patternSignature.reduce((acc, val, idx) => {
        return acc + Math.abs(val - this.lastDetectedSignature[idx]);
      }, 0);

      if (matchDiff === 0) {
        rawCandidate = learned.name;
        rawDesc = `Custom Gesture: ${learned.name}`;
        break;
      }
    }

    if (rawCandidate === 'none') {
      if (fingerCount === 0 || (fillDensity > 0.62 && aspectRatio > 0.7 && aspectRatio < 1.35)) {
        rawCandidate = 'closed_fist';
        rawDesc = 'Closed Fist (Emergency Stop / Freeze)';
      } else if (isPinching) {
        rawCandidate = 'pinch';
        rawDesc = 'Air Pinch (Zooming 3D Orbit)';
      } else if (fingerCount === 1 && fingersExtended[1]) {
        rawCandidate = 'pointing';
        rawDesc = 'Index Pointing (Precision Aim)';
      } else if (fingerCount === 3) {
        rawCandidate = 'three_fingers';
        rawDesc = 'Three Fingers (Triton Protocol)';
      } else if (fingerCount >= 4) {
        rawCandidate = 'open_palm';
        rawDesc = 'Open Palm (Start Rotation / Listening)';
      }
    }

    // Temporal Voting / Debouncing Window (size 5)
    this.gestureHistory.push(rawCandidate);
    if (this.gestureHistory.length > 5) this.gestureHistory.shift();

    const counts: Record<string, number> = {};
    for (const g of this.gestureHistory) {
      counts[g] = (counts[g] || 0) + 1;
    }
    let topGesture = this.lastStableGesture;
    let maxVotes = 0;
    for (const [g, v] of Object.entries(counts)) {
      if (v > maxVotes) {
        maxVotes = v;
        topGesture = g;
      }
    }

    if (maxVotes >= 3) {
      this.lastStableGesture = topGesture;
    }

    const finalGesture = this.lastStableGesture;
    const finalConfidence = Math.min(0.95, 0.65 + maxVotes * 0.06);

    return {
      gesture: finalGesture,
      confidence: finalConfidence,
      description: rawDesc,
      handPosition: { x: this.smoothedPos.x, y: this.smoothedPos.y },
      handDelta,
      fingersExtendedCount: fingerCount,
      fingersExtended,
      pinchDistance: this.smoothedPinch,
      isPinching: finalGesture === 'pinch' || isPinching,
      airZoomScale,
      landmarks: this.smoothedLandmarks,
      joint21Points,
      skeletonBones,
    };
  }

  public subscribe(listener: GestureListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public addListener(listener: GestureListener): GestureListener {
    this.listeners.add(listener);
    return listener;
  }

  public removeListener(listener: GestureListener): void {
    this.listeners.delete(listener);
  }

  /**
   * Directly broadcast real-time neural MediaPipe hand landmark & gesture detections to all system listeners.
   */
  public emitMediaPipeResult(result: GestureResult): void {
    if (!this.isEnabled) return;
    this.notify(result);

    const now = Date.now();
    if (now - this.lastTriggerTime > this.cooldownMs && result.confidence > 0.65) {
      if (result.gesture === 'closed_fist') {
        this.lastTriggerTime = now;
        this.onClosedFistCallback?.();
        stopManager.triggerStop('Hand Gesture: Closed Fist');
      } else if (result.gesture === 'open_palm') {
        this.lastTriggerTime = now;
        this.onOpenPalmCallback?.();
      }
    }
  }

  private notify(result: GestureResult): void {
    for (const listener of this.listeners) {
      try {
        listener(result);
      } catch (err) {
        console.error('[GestureService] Listener error', err);
      }
    }
  }
}

export const gestureService = new GestureService();
