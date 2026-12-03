/**
 * @file app_settings.ts
 * @description Application settings management and default configuration for CYPHER.
 */

import { AppSettings } from '../types';

export const DEFAULT_SETTINGS: AppSettings = {
  voiceURI: '',
  volume: 0.9,
  rate: 1.0,
  pitch: 1.0,
  autoSpeak: true,
  wakeWordEnabled: true,
  gestureControlEnabled: true,
  objectRecognitionEnabled: true,
  cameraPermissionGranted: false,
  highContrastMode: false,
  reducedMotion: false,
  orbTheme: 'white',
  intelligenceCardsEnabled: false,
};

const STORAGE_KEY = 'cypher_assistant_settings_v1';

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch (err) {
    console.warn('[CYPHER Settings] Failed to load stored settings, using defaults.', err);
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('[CYPHER Settings] Failed to save settings.', err);
  }
}

export class AppSettingsManager {
  private currentSettings: AppSettings;

  constructor() {
    this.currentSettings = loadSettings();
  }

  public getSettings(): AppSettings {
    return { ...this.currentSettings };
  }

  public updateSettings(partial: Partial<AppSettings>): AppSettings {
    this.currentSettings = { ...this.currentSettings, ...partial };
    saveSettings(this.currentSettings);
    return { ...this.currentSettings };
  }
}

export const appSettingsManager = new AppSettingsManager();
