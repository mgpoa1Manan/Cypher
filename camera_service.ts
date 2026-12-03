/**
 * @file camera_service.ts
 * @description Safe Webcam Stream Manager for CYPHER Assistant.
 * 
 * Safety & Privacy:
 * - Disabled by default.
 * - Always displays a clear visible "Camera Active" state.
 * - Shuts down immediately upon STOP or explicit turn off.
 * - Never records, stores, or transmits video frames externally.
 */

import { activityLogger } from './activity_logger';
import { stopManager } from './stop_manager';

export interface CameraStateListener {
  (isActive: boolean, stream: MediaStream | null): void;
}

class CameraService {
  private activeStream: MediaStream | null = null;
  private isCameraActive: boolean = false;
  private listeners: Set<CameraStateListener> = new Set();
  private videoElement: HTMLVideoElement | null = null;

  constructor() {
    // STOP integration
    stopManager.registerStopCallback(() => {
      if (this.isCameraActive) {
        this.stopCamera('Emergency Stop');
      }
    });
  }

  /**
   * Starts user camera with explicit user consent.
   */
  public async startCamera(): Promise<{ success: boolean; error?: string }> {
    if (this.isCameraActive && this.activeStream) {
      return { success: true };
    }

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        return { success: false, error: 'Webcam not supported on this device/browser.' };
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });

      this.activeStream = stream;
      this.isCameraActive = true;

      activityLogger.log('Camera turned on.', 'camera', 'info');
      this.notify();

      return { success: true };
    } catch (err: any) {
      console.warn('[CameraService] Camera activation error:', err);
      let errMsg = 'Camera access was not granted.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errMsg = 'Camera permission was denied. Please allow camera access in browser settings.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errMsg = 'No webcam was detected on this device.';
      }
      return { success: false, error: errMsg };
    }
  }

  /**
   * Immediately stops camera stream and releases hardware tracks.
   */
  public stopCamera(reason: string = 'User Action'): void {
    if (!this.isCameraActive && !this.activeStream) return;

    if (this.activeStream) {
      this.activeStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      this.activeStream = null;
    }

    this.isCameraActive = false;
    activityLogger.log(`Camera turned off (${reason}).`, 'camera', 'info');
    this.notify();
  }

  public toggleCamera(): Promise<{ success: boolean; error?: string }> {
    if (this.isCameraActive) {
      this.stopCamera('Toggle Off');
      return Promise.resolve({ success: true });
    } else {
      return this.startCamera();
    }
  }

  public getIsActive(): boolean {
    return this.isCameraActive;
  }

  public getStream(): MediaStream | null {
    return this.activeStream;
  }

  public subscribe(listener: CameraStateListener): () => void {
    this.listeners.add(listener);
    listener(this.isCameraActive, this.activeStream);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      try {
        listener(this.isCameraActive, this.activeStream);
      } catch (err) {
        console.error('[CameraService] Listener error', err);
      }
    }
  }
}

export const cameraService = new CameraService();
