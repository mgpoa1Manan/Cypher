/**
 * @file orbHandTracker.ts
 * @description Lightweight computer vision & motion hand tracker for 3D Holographic Orb interaction.
 */

export interface TrackerStatus {
  hands: number;
  mode: 'idle' | 'spin' | 'zoom';
}

export interface TrackerCallbacks {
  onRotate?: (deltaTheta: number, deltaPhi: number) => void;
  onZoom?: (factor: number) => void;
  onStatus?: (status: TrackerStatus) => void;
}

export class OrbHandTracker {
  private video: HTMLVideoElement;
  private overlay: HTMLCanvasElement;
  private callbacks: TrackerCallbacks;
  private stream: MediaStream | null = null;
  private animId: number | null = null;
  private isRunning: boolean = false;
  private prevCentroid: { x: number; y: number } | null = null;
  private prevPinchDist: number | null = null;

  constructor(video: HTMLVideoElement, overlay: HTMLCanvasElement, callbacks: TrackerCallbacks = {}) {
    this.video = video;
    this.overlay = overlay;
    this.callbacks = callbacks;
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera API unsupported in this browser.');
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 320 },
          height: { ideal: 240 },
          facingMode: 'user',
        },
        audio: false,
      });

      this.video.srcObject = this.stream;
      await this.video.play();

      this.isRunning = true;
      this.loop();
    } catch (err) {
      this.stop();
      throw err;
    }
  }

  private loop = (): void => {
    if (!this.isRunning) return;

    this.processFrame();
    this.animId = requestAnimationFrame(this.loop);
  };

  private processFrame(): void {
    if (this.video.readyState < 2) return;

    const ctx = this.overlay.getContext('2d');
    if (!ctx) return;

    const w = this.overlay.width;
    const h = this.overlay.height;
    ctx.clearRect(0, 0, w, h);

    // Simple optical luminance centroid tracking
    const offCanvas = document.createElement('canvas');
    offCanvas.width = 40;
    offCanvas.height = 30;
    const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return;

    offCtx.drawImage(this.video, 0, 0, 40, 30);
    const imgData = offCtx.getImageData(0, 0, 40, 30);
    const data = imgData.data;

    let sumX = 0;
    let sumY = 0;
    let count = 0;

    // Detect skin or motion-range luminance
    for (let y = 0; y < 30; y++) {
      for (let x = 0; x < 40; x++) {
        const idx = (y * 40 + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];

        // Skin / foreground highlight heuristic
        if (r > 60 && g > 40 && b > 20 && r > b && (r - g) > 10) {
          sumX += x;
          sumY += y;
          count++;
        }
      }
    }

    if (count > 25) {
      const avgX = (sumX / count) / 40;
      const avgY = (sumY / count) / 30;

      // Draw tracked target reticle on overlay
      const targetScreenX = (1 - avgX) * w; // mirrored
      const targetScreenY = avgY * h;

      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(targetScreenX, targetScreenY, 14, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(targetScreenX - 20, targetScreenY);
      ctx.lineTo(targetScreenX + 20, targetScreenY);
      ctx.moveTo(targetScreenX, targetScreenY - 20);
      ctx.lineTo(targetScreenX, targetScreenY + 20);
      ctx.stroke();
      ctx.restore();

      // Motion deltas
      if (this.prevCentroid) {
        const dx = avgX - this.prevCentroid.x;
        const dy = avgY - this.prevCentroid.y;

        if (Math.abs(dx) > 0.015 || Math.abs(dy) > 0.015) {
          this.callbacks.onRotate?.(-dx * 2.8, dy * 2.4);
          this.callbacks.onStatus?.({ hands: 1, mode: 'spin' });
        } else {
          this.callbacks.onStatus?.({ hands: 1, mode: 'idle' });
        }
      }

      this.prevCentroid = { x: avgX, y: avgY };
    } else {
      this.prevCentroid = null;
      this.callbacks.onStatus?.({ hands: 0, mode: 'idle' });
    }
  }

  public stop(): void {
    this.isRunning = false;
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    this.prevCentroid = null;
    this.prevPinchDist = null;

    const ctx = this.overlay.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, this.overlay.width, this.overlay.height);
  }
}
