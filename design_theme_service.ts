/**
 * @file design_theme_service.ts
 * @description Design Preset & Instance Management Service for CYPHER.
 * 
 * Provides:
 * - 12 Diverse, high-fidelity UI design presets
 * - Custom design instance creation, persistence, and live switching
 * - Kinetic 3D Orb style selection & Voice Resonance animation synchronization
 * - Dynamic CSS variable injection for universal theme reactivity
 */

import { DesignPreset, DesignThemeId, OrbStyleId, OrbVoiceReactionMode, VoiceRingMode } from '../types';

export type { DesignPreset, DesignThemeId, OrbStyleId, OrbVoiceReactionMode, VoiceRingMode };

export const BUILTIN_DESIGN_PRESETS: DesignPreset[] = [
  {
    id: 'stealth_monolith',
    name: 'Monochrome Stealth',
    subtitle: 'Pure minimalist stark white on matte carbon graphite & obsidian black',
    accentColor: '#FFFFFF',
    secondaryColor: '#E2E8F0',
    glowColor: 'rgba(255, 255, 255, 0.45)',
    bgBaseColor: '#000000',
    cardBgColor: '#0A0A0A',
    borderColor: 'rgba(255, 255, 255, 0.25)',
    textColor: '#FFFFFF',
    orbStyle: 'vector_tactical',
    voiceReactionMode: 'orbital_gyro_flux',
    fontFamily: 'Rajdhani, sans-serif',
  },
  {
    id: 'obsidian_orange',
    name: 'Cypher Obsidian',
    subtitle: 'Signature high-voltage electric orange on pitch obsidian',
    accentColor: '#FF6321',
    secondaryColor: '#FFA500',
    glowColor: 'rgba(255, 99, 33, 0.45)',
    bgBaseColor: '#040404',
    cardBgColor: '#0A0A0A',
    borderColor: 'rgba(255, 99, 33, 0.35)',
    textColor: '#FFFFFF',
    orbStyle: 'geodesic_core',
    voiceReactionMode: 'orbital_gyro_flux',
    fontFamily: 'Orbitron, sans-serif',
  },
  {
    id: 'cobalt_horizon',
    name: 'Cobalt Horizon',
    subtitle: 'Aero cyber cyan & deep marine sapphire telemetry',
    accentColor: '#00D8FF',
    secondaryColor: '#0051FF',
    glowColor: 'rgba(0, 216, 255, 0.45)',
    bgBaseColor: '#030814',
    cardBgColor: '#061126',
    borderColor: 'rgba(0, 216, 255, 0.35)',
    textColor: '#E0F7FF',
    orbStyle: 'resonance_wave',
    voiceReactionMode: 'harmonic_waveform',
    fontFamily: 'Rajdhani, sans-serif',
  },
  {
    id: 'solar_helios',
    name: 'Solar Helios',
    subtitle: 'Kinetic solar plasma gold & deep ember bronze',
    accentColor: '#F5A623',
    secondaryColor: '#E65100',
    glowColor: 'rgba(245, 166, 35, 0.45)',
    bgBaseColor: '#080604',
    cardBgColor: '#120D08',
    borderColor: 'rgba(245, 166, 35, 0.35)',
    textColor: '#FFF8E7',
    orbStyle: 'quantum_singularity',
    voiceReactionMode: 'singularity_pulse',
    fontFamily: 'Chakra Petch, sans-serif',
  },
  {
    id: 'quantum_emerald',
    name: 'Quantum Emerald',
    subtitle: 'Cathode terminal phosphor green & tactical cyber grid',
    accentColor: '#00FF66',
    secondaryColor: '#008F11',
    glowColor: 'rgba(0, 255, 102, 0.4)',
    bgBaseColor: '#020A04',
    cardBgColor: '#051408',
    borderColor: 'rgba(0, 255, 102, 0.35)',
    textColor: '#E6FFE6',
    orbStyle: 'vector_tactical',
    voiceReactionMode: 'quantum_lattice',
    fontFamily: 'Share Tech Mono, monospace',
  },
  {
    id: 'arctic_titanium',
    name: 'Arctic Titanium',
    subtitle: 'Crisp glacial frost, polarized ice blue & minimalist titanium',
    accentColor: '#38BDF8',
    secondaryColor: '#94A3B8',
    glowColor: 'rgba(56, 189, 248, 0.4)',
    bgBaseColor: '#080C14',
    cardBgColor: '#0F172A',
    borderColor: 'rgba(56, 189, 248, 0.3)',
    textColor: '#F8FAFC',
    orbStyle: 'photoreal_earth',
    voiceReactionMode: 'harmonic_waveform',
    fontFamily: 'Rajdhani, sans-serif',
  },
  {
    id: 'amethyst_nebula',
    name: 'Amethyst Nebula',
    subtitle: 'Cosmic violet, ultraviolet glow & deep void luminescence',
    accentColor: '#A855F7',
    secondaryColor: '#EC4899',
    glowColor: 'rgba(168, 85, 247, 0.45)',
    bgBaseColor: '#0A0512',
    cardBgColor: '#140A24',
    borderColor: 'rgba(168, 85, 247, 0.35)',
    textColor: '#FAF5FF',
    orbStyle: 'particle_vortex',
    voiceReactionMode: 'singularity_pulse',
    fontFamily: 'Orbitron, sans-serif',
  },
  {
    id: 'crimson_protocol',
    name: 'Crimson Protocol',
    subtitle: 'Tactical high-threat blood ruby & carbon defense dark',
    accentColor: '#EF4444',
    secondaryColor: '#991B1B',
    glowColor: 'rgba(239, 68, 68, 0.45)',
    bgBaseColor: '#0A0303',
    cardBgColor: '#180707',
    borderColor: 'rgba(239, 68, 68, 0.35)',
    textColor: '#FEF2F2',
    orbStyle: 'geodesic_core',
    voiceReactionMode: 'orbital_gyro_flux',
    fontFamily: 'Share Tech Mono, monospace',
  },
  {
    id: 'synth_sunset',
    name: 'Synthwave Sunset',
    subtitle: 'Electric neon magenta pink & twilight violet grid',
    accentColor: '#FF007F',
    secondaryColor: '#7928CA',
    glowColor: 'rgba(255, 0, 127, 0.45)',
    bgBaseColor: '#0C0314',
    cardBgColor: '#170626',
    borderColor: 'rgba(255, 0, 127, 0.35)',
    textColor: '#FDF2F8',
    orbStyle: 'quantum_singularity',
    voiceReactionMode: 'harmonic_waveform',
    fontFamily: 'Orbitron, sans-serif',
  },
  {
    id: 'bioluminescent_teal',
    name: 'Bioluminescent Teal',
    subtitle: 'Deep abyss navy & radiant oceanic seafoam turquoise',
    accentColor: '#14B8A6',
    secondaryColor: '#06B6D4',
    glowColor: 'rgba(20, 184, 166, 0.45)',
    bgBaseColor: '#020D12',
    cardBgColor: '#051922',
    borderColor: 'rgba(20, 184, 166, 0.35)',
    textColor: '#F0FDFA',
    orbStyle: 'resonance_wave',
    voiceReactionMode: 'harmonic_waveform',
    fontFamily: 'Chakra Petch, sans-serif',
  },
  {
    id: 'cyber_gold',
    name: 'Cyber Gold Minimal',
    subtitle: 'Brushed champagne gold on deep slate titanium',
    accentColor: '#EAB308',
    secondaryColor: '#CA8A04',
    glowColor: 'rgba(234, 179, 8, 0.4)',
    bgBaseColor: '#0A0A08',
    cardBgColor: '#141410',
    borderColor: 'rgba(234, 179, 8, 0.35)',
    textColor: '#FEFCE8',
    orbStyle: 'atomic_lattice',
    voiceReactionMode: 'orbital_gyro_flux',
    fontFamily: 'Rajdhani, sans-serif',
  },
  {
    id: 'hyperion_copper',
    name: 'Hyperion Copper',
    subtitle: 'Industrial rose copper, burnished metal & amber indicators',
    accentColor: '#FB923C',
    secondaryColor: '#B45309',
    glowColor: 'rgba(251, 146, 60, 0.4)',
    bgBaseColor: '#0A0604',
    cardBgColor: '#160E0A',
    borderColor: 'rgba(251, 146, 60, 0.35)',
    textColor: '#FFF7ED',
    orbStyle: 'particle_vortex',
    voiceReactionMode: 'singularity_pulse',
    fontFamily: 'Share Tech Mono, monospace',
  },
];

const STORAGE_KEY_ACTIVE = 'cypher_design_active_v2';
const STORAGE_KEY_CUSTOM = 'cypher_design_custom_instances_v2';

type ThemeChangeListener = (preset: DesignPreset) => void;

class DesignThemeService {
  private activePreset: DesignPreset;
  private customInstances: DesignPreset[] = [];
  private listeners: Set<ThemeChangeListener> = new Set();

  constructor() {
    this.customInstances = this.loadCustomInstances();
    this.activePreset = this.loadActivePreset();
    this.applyToDOM(this.activePreset);
  }

  public subscribe(listener: ThemeChangeListener): () => void {
    this.listeners.add(listener);
    listener(this.activePreset);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getActivePreset(): DesignPreset {
    return this.activePreset;
  }

  public getAllPresets(): DesignPreset[] {
    return [...BUILTIN_DESIGN_PRESETS, ...this.customInstances];
  }

  public getCustomInstances(): DesignPreset[] {
    return this.customInstances;
  }

  public setPresetById(id: string): boolean {
    const all = this.getAllPresets();
    const found = all.find((p) => p.id === id);
    if (found) {
      this.activePreset = found;
      this.saveActivePreset(found.id);
      this.applyToDOM(found);
      this.notifyListeners();
      return true;
    }
    return false;
  }

  public updateActivePreset(partial: Partial<DesignPreset>): void {
    this.activePreset = {
      ...this.activePreset,
      ...partial,
    };
    this.saveActivePreset(this.activePreset.id);
    this.applyToDOM(this.activePreset);
    this.notifyListeners();
  }

  public createCustomInstance(preset: Omit<DesignPreset, 'id'> & { name: string }): DesignPreset {
    const id = `custom_${Date.now()}` as DesignThemeId;
    const newPreset: DesignPreset = {
      ...preset,
      id,
    };
    this.customInstances.push(newPreset);
    this.saveCustomInstances();
    this.setPresetById(id);
    return newPreset;
  }

  public deleteCustomInstance(id: string): boolean {
    const index = this.customInstances.findIndex((p) => p.id === id);
    if (index !== -1) {
      this.customInstances.splice(index, 1);
      this.saveCustomInstances();
      if (this.activePreset.id === id) {
        this.setPresetById('obsidian_orange');
      } else {
        this.notifyListeners();
      }
      return true;
    }
    return false;
  }

  public setOrbStyle(orbStyle: OrbStyleId) {
    this.updateActivePreset({ orbStyle });
  }

  public setVoiceReactionMode(voiceReactionMode: OrbVoiceReactionMode) {
    this.updateActivePreset({ voiceReactionMode });
  }

  private applyToDOM(preset: DesignPreset) {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.style.setProperty('--theme-accent', preset.accentColor);
    root.style.setProperty('--theme-secondary', preset.secondaryColor);
    root.style.setProperty('--theme-glow', preset.glowColor);
    root.style.setProperty('--theme-bg', preset.bgBaseColor);
    root.style.setProperty('--theme-card-bg', preset.cardBgColor);
    root.style.setProperty('--theme-border', preset.borderColor);
    root.style.setProperty('--theme-text', preset.textColor);
  }

  private notifyListeners() {
    for (const listener of this.listeners) {
      listener(this.activePreset);
    }
  }

  private loadActivePreset(): DesignPreset {
    if (typeof localStorage === 'undefined') return BUILTIN_DESIGN_PRESETS[0];
    try {
      const storedId = localStorage.getItem(STORAGE_KEY_ACTIVE);
      if (storedId) {
        const found = this.getAllPresets().find((p) => p.id === storedId);
        if (found) return found;
      }
    } catch {}
    return BUILTIN_DESIGN_PRESETS[0];
  }

  private saveActivePreset(id: string) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVE, id);
    } catch {}
  }

  private loadCustomInstances(): DesignPreset[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CUSTOM);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch {}
    return [];
  }

  private saveCustomInstances() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY_CUSTOM, JSON.stringify(this.customInstances));
    } catch {}
  }
}

export const designThemeService = new DesignThemeService();
