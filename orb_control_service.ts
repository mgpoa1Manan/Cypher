/**
 * @file orb_control_service.ts
 * @description Centralized Reactive Control Service for 3D Earth and Holographic Orbs.
 * 
 * Enables seamless control via:
 * - Natural Language Voice & Chat Commands to CYPHER ("Zoom in", "Focus on Bangalore", "Rotate left")
 * - Interactive HUD Buttons (+ / - / Reset / City Focus)
 * - Mouse Wheel, Touch Pinch, and Double-Click Gestures
 */

export interface OrbState {
  zoom: number; // typically 1.6 (close) to 5.5 (wide)
  targetZoom: number;
  rotationX: number;
  rotationY: number;
  targetRotationX: number;
  targetRotationY: number;
  isAutoRotate: boolean;
  rotationSpeed: number;
  focusedCity?: string;
  pulseTrigger: number;
}

type OrbListener = (state: OrbState) => void;

class OrbControlService {
  private state: OrbState = {
    zoom: 3.4,
    targetZoom: 3.4,
    rotationX: 0.22,
    rotationY: -2.9, // Default facing South Asia / Bangalore
    targetRotationX: 0.22,
    targetRotationY: -2.9,
    isAutoRotate: true,
    rotationSpeed: 0.0025,
    focusedCity: 'Bangalore',
    pulseTrigger: 0,
  };

  private listeners: Set<OrbListener> = new Set();

  public subscribe(listener: OrbListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => {
      try {
        l(this.state);
      } catch {}
    });
  }

  public getState(): OrbState {
    return { ...this.state };
  }

  /**
   * Smoothly zooms into the orb.
   */
  public zoomIn(step: number = 0.6): number {
    const minZoom = 1.6;
    const newZoom = Math.max(minZoom, this.state.targetZoom - step);
    this.state.targetZoom = Number(newZoom.toFixed(2));
    this.notify();
    return this.state.targetZoom;
  }

  /**
   * Smoothly zooms out of the orb.
   */
  public zoomOut(step: number = 0.6): number {
    const maxZoom = 5.6;
    const newZoom = Math.min(maxZoom, this.state.targetZoom + step);
    this.state.targetZoom = Number(newZoom.toFixed(2));
    this.notify();
    return this.state.targetZoom;
  }

  /**
   * Sets an explicit zoom level.
   */
  public setZoom(zoomLevel: number): number {
    const clamped = Math.max(1.6, Math.min(5.6, zoomLevel));
    this.state.targetZoom = Number(clamped.toFixed(2));
    this.notify();
    return this.state.targetZoom;
  }

  /**
   * Resets zoom to default overview.
   */
  public resetZoom(): void {
    this.state.targetZoom = 3.4;
    this.notify();
  }

  /**
   * Toggles zoom between close inspection (2.0) and overview (3.4).
   */
  public toggleZoom(): number {
    if (this.state.targetZoom < 2.5) {
      this.state.targetZoom = 3.4;
    } else {
      this.state.targetZoom = 2.0;
    }
    this.notify();
    return this.state.targetZoom;
  }

  /**
   * Rotates orb by relative yaw (Y) and pitch (X) in radians.
   */
  public rotateBy(deltaYaw: number, deltaPitch: number = 0): void {
    this.state.targetRotationY += deltaYaw;
    this.state.targetRotationX = Math.max(-1.25, Math.min(1.25, this.state.targetRotationX + deltaPitch));
    this.notify();
  }

  /**
   * Sets auto-rotation state.
   */
  public setAutoRotate(enabled: boolean): void {
    this.state.isAutoRotate = enabled;
    this.notify();
  }

  public toggleAutoRotate(): boolean {
    this.state.isAutoRotate = !this.state.isAutoRotate;
    this.notify();
    return this.state.isAutoRotate;
  }

  /**
   * Adjusts auto-rotation speed multiplier.
   */
  public setRotationSpeed(speed: number): void {
    this.state.rotationSpeed = Math.max(0.0005, Math.min(0.02, speed));
    this.notify();
  }

  /**
   * Focuses orb coordinates on specific Lat / Lng with smooth zoom-in.
   */
  public focusCoordinates(lat: number, lng: number, cityName?: string, zoomIn: boolean = true): void {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);

    // Target rotation to orient lat/lng towards camera
    const rotX = -(phi - Math.PI / 2);
    const rotY = -(theta - Math.PI / 2);

    this.state.targetRotationX = Math.max(-1.25, Math.min(1.25, rotX));
    this.state.targetRotationY = rotY;
    if (zoomIn) {
      this.state.targetZoom = 2.2;
    }
    if (cityName) {
      this.state.focusedCity = cityName;
    }
    this.notify();
  }

  /**
   * Triggers an audio-reactive / core energy surge pulse.
   */
  public triggerPulse(): void {
    this.state.pulseTrigger = Date.now();
    this.notify();
  }
}

export const orbControlService = new OrbControlService();
