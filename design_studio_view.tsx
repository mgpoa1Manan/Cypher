/**
 * @file design_studio_view.tsx
 * @description Design Studio for CYPHER: Select and create new UI design instances,
 * customize 3D Orb geometries, and configure voice resonance reactivity.
 * 
 * Provides:
 * - 12 Pre-built design presets with live CSS color variables
 * - Kinetic 3D Orb Archetype customization
 * - Voice Resonance reactivity configuration (Orbital Gyro Flux, Harmonic Wave, Singularity Pulse, Quantum Lattice)
 * - Custom Design Instance creator (custom hex colors, custom names, persistent storage)
 * - Integrated Interactive Voice Resonance Simulator (no separate ring; all functions synced to the Orb)
 */

import React, { useState, useEffect } from 'react';
import {
  Palette,
  Sparkles,
  Check,
  Plus,
  Trash2,
  RefreshCw,
  Sliders,
  Eye,
  Layers,
  CircleDot,
  Radio,
  Zap,
  Volume2,
  Cpu,
  X,
} from 'lucide-react';
import { designThemeService } from '../services/design_theme_service';
import { DesignPreset, OrbStyleId, OrbVoiceReactionMode } from '../types';
import { audioSynth } from '../utils/audioSynth';

interface DesignStudioViewProps {
  onNotify?: (message: string) => void;
  onClose?: () => void;
}

export const DesignStudioView: React.FC<DesignStudioViewProps> = ({ onClose }) => {
  const [activePreset, setActivePreset] = useState<DesignPreset>(() =>
    designThemeService.getActivePreset()
  );
  const [allPresets, setAllPresets] = useState<DesignPreset[]>(() =>
    designThemeService.getAllPresets()
  );
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  // New instance form state
  const [newInstanceName, setNewInstanceName] = useState('');
  const [newInstanceAccent, setNewInstanceAccent] = useState('#00D8FF');
  const [newInstanceSecondary, setNewInstanceSecondary] = useState('#0051FF');
  const [newInstanceOrb, setNewInstanceOrb] = useState<OrbStyleId>('resonance_wave');
  const [newInstanceReactivity, setNewInstanceReactivity] = useState<OrbVoiceReactionMode>('harmonic_waveform');

  // Simulated Voice State for Interactive Preview
  const [simulatedState, setSimulatedState] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('listening');
  const [simulatedVolume, setSimulatedVolume] = useState<number>(0.75);

  useEffect(() => {
    const unsub = designThemeService.subscribe((p) => {
      setActivePreset(p);
      setAllPresets(designThemeService.getAllPresets());
    });
    return unsub;
  }, []);

  const handleSelectPreset = (presetId: string) => {
    audioSynth.playChime();
    designThemeService.setPresetById(presetId);
    const p = designThemeService.getActivePreset();
    if (p) {
      setToastMessage(`Theme Activated: ${p.name}`);
      setTimeout(() => setToastMessage(''), 3000);
      window.dispatchEvent(
        new CustomEvent('cypher-orb-theme-change', {
          detail: p.accentColor,
        })
      );
    }
  };

  const handleSelectOrbStyle = (orbStyle: OrbStyleId) => {
    audioSynth.playClick();
    designThemeService.setOrbStyle(orbStyle);
  };

  const handleSelectReactivity = (reactivityMode: OrbVoiceReactionMode) => {
    audioSynth.playClick();
    designThemeService.setVoiceReactionMode(reactivityMode);
  };

  const handleCreateNewInstance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInstanceName.trim()) return;

    designThemeService.createCustomInstance({
      name: newInstanceName.trim(),
      subtitle: `Custom instance crafted on ${new Date().toLocaleDateString()}`,
      accentColor: newInstanceAccent,
      secondaryColor: newInstanceSecondary,
      glowColor: `${newInstanceAccent}66`,
      bgBaseColor: '#05070D',
      cardBgColor: '#0A0F1A',
      borderColor: `${newInstanceAccent}4D`,
      textColor: '#FFFFFF',
      orbStyle: newInstanceOrb,
      voiceReactionMode: newInstanceReactivity,
      fontFamily: 'Orbitron, sans-serif',
    });

    setIsCreatingNew(false);
    setNewInstanceName('');
  };

  const handleDeleteCustomInstance = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    designThemeService.deleteCustomInstance(id);
  };

  const orbOptions: Array<{ id: OrbStyleId; label: string; desc: string }> = [
    {
      id: 'geodesic_core',
      label: 'Geodesic IcoSphere Core',
      desc: 'Segmented kinetic icosahedron with high-frequency energy spikes & wireframe geometry',
    },
    {
      id: 'resonance_wave',
      label: 'Acoustic Resonance Wave',
      desc: 'Harmonic sine wave pulsation sphere with reactive audio frequency rings',
    },
    {
      id: 'quantum_singularity',
      label: 'Quantum Singularity',
      desc: 'Dual event-horizon distortion field with high-speed gyroscopic rings',
    },
    {
      id: 'vector_tactical',
      label: 'Vector Tactical Grid',
      desc: 'Minimal high-precision tactical wireframe with latitude markers',
    },
    {
      id: 'photoreal_earth',
      label: 'Photorealistic Satellite Core',
      desc: 'High-resolution satellite topography with dynamic atmospheric shroud',
    },
    {
      id: 'atomic_lattice',
      label: 'Atomic Kinetic Reactor',
      desc: 'Multi-axis tilted atomic orbital rings with fusion singularity nodes',
    },
    {
      id: 'particle_vortex',
      label: 'Celestial Particle Vortex',
      desc: 'Swirling celestial particle cloud with concentrated solar core',
    },
  ];

  const reactivityOptions: Array<{ id: OrbVoiceReactionMode; label: string; desc: string }> = [
    {
      id: 'orbital_gyro_flux',
      label: 'Orbital Gyro Flux',
      desc: 'Gyroscopic gimbal rings accelerate multi-axis rotation and expand with audio volume',
    },
    {
      id: 'harmonic_waveform',
      label: 'Harmonic Waveform',
      desc: 'Acoustic wave distortion ripples across the orbital perimeter in real-time',
    },
    {
      id: 'singularity_pulse',
      label: 'Singularity Pulse',
      desc: 'Central core fusion breathing & radiant particle halo bloom with voice cadence',
    },
    {
      id: 'quantum_lattice',
      label: 'Quantum Lattice',
      desc: 'Polygon mesh wireframe expansion & vertex bead shimmer on voice detection',
    },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col h-full bg-[#03060C] text-[#E0F7FF] p-4 md:p-6 overflow-y-auto">
      {/* Active Theme Toast Notification */}
      {toastMessage && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-mono text-xs flex items-center gap-2 animate-pulse shadow-lg">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="border-b border-white/10 pb-4 mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Palette className="w-6 h-6 text-[var(--theme-accent,#FF6321)] animate-pulse" />
              <h1 className="text-xl md:text-2xl font-bold font-mono tracking-wider text-white">
                CYPHER DESIGN STUDIO & INSTANCE MANAGER
              </h1>
            </div>
            <p className="text-xs font-mono text-white/60 mt-1">
              Select UI color presets, configure kinetic 3D Orb architectures, and sync voice resonance directly to the Orb.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCreatingNew(!isCreatingNew)}
              className="px-3.5 py-2 rounded-xl bg-[var(--theme-accent,#FF6321)] text-black font-mono font-bold text-xs uppercase flex items-center gap-1.5 hover:opacity-90 transition-all shadow-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isCreatingNew ? 'Cancel Instance' : 'Create Custom Instance'}</span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-2 rounded-xl bg-red-950/80 hover:bg-[#FF6321] text-red-200 hover:text-black border border-red-500/40 font-mono text-xs font-bold transition flex items-center gap-1 cursor-pointer shrink-0"
                title="Close Design Studio & return to Orb"
              >
                <X className="w-3.5 h-3.5" />
                <span>CLOSE</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Custom Instance Creation Modal/Form */}
      {isCreatingNew && (
        <form
          onSubmit={handleCreateNewInstance}
          className="p-5 rounded-2xl bg-[#080B12] border border-[var(--theme-accent,#FF6321)]/40 mb-8 space-y-4 shadow-2xl"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold font-mono text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--theme-accent,#FF6321)]" /> Forge New Design Instance
            </h3>
            <span className="text-xs font-mono text-white/40">Custom Palette & Orb Matrix</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-xs font-mono text-white/60 block mb-1">Instance Name</label>
              <input
                type="text"
                value={newInstanceName}
                onChange={(e) => setNewInstanceName(e.target.value)}
                placeholder="e.g. Apex Cybernetic"
                required
                className="w-full bg-black/60 border border-white/20 rounded-xl px-3 py-2 text-xs font-mono text-white focus:border-[var(--theme-accent,#FF6321)] outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-mono text-white/60 block mb-1">Primary Accent</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newInstanceAccent}
                  onChange={(e) => setNewInstanceAccent(e.target.value)}
                  className="w-9 h-9 rounded-lg bg-transparent border-0 cursor-pointer"
                />
                <input
                  type="text"
                  value={newInstanceAccent}
                  onChange={(e) => setNewInstanceAccent(e.target.value)}
                  className="flex-1 bg-black/60 border border-white/20 rounded-xl px-2.5 py-1.5 text-xs font-mono text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-mono text-white/60 block mb-1">Secondary Accent</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={newInstanceSecondary}
                  onChange={(e) => setNewInstanceSecondary(e.target.value)}
                  className="w-9 h-9 rounded-lg bg-transparent border-0 cursor-pointer"
                />
                <input
                  type="text"
                  value={newInstanceSecondary}
                  onChange={(e) => setNewInstanceSecondary(e.target.value)}
                  className="flex-1 bg-black/60 border border-white/20 rounded-xl px-2.5 py-1.5 text-xs font-mono text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-mono text-white/60 block mb-1">Orb Geometry Style</label>
              <select
                value={newInstanceOrb}
                onChange={(e) => setNewInstanceOrb(e.target.value as OrbStyleId)}
                className="w-full bg-black/60 border border-white/20 rounded-xl px-3 py-2 text-xs font-mono text-white focus:border-[var(--theme-accent,#FF6321)] outline-none"
              >
                {orbOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setIsCreatingNew(false)}
              className="px-3 py-1.5 rounded-xl border border-white/20 text-xs font-mono text-white/60 hover:text-white"
            >
              Discard
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl bg-[var(--theme-accent,#FF6321)] text-black font-mono font-bold text-xs uppercase flex items-center gap-1.5 hover:opacity-90"
            >
              <Check className="w-3.5 h-3.5" /> Save & Activate Instance
            </button>
          </div>
        </form>
      )}

      {/* Design Presets Gallery Grid */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-mono font-bold tracking-wider text-white/70 uppercase flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--theme-accent,#FF6321)]" /> Available UI Design Instances ({allPresets.length})
          </h2>
          <span className="text-[11px] font-mono text-white/40">Click any card to activate live theme</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {allPresets.map((preset) => {
            const isActive = activePreset.id === preset.id;
            const isCustom = preset.id.startsWith('custom_');

            return (
              <div
                key={preset.id}
                onClick={() => handleSelectPreset(preset.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group flex flex-col justify-between ${
                  isActive
                    ? 'border-[var(--theme-accent,#FF6321)] shadow-[0_0_20px_rgba(255,99,33,0.25)]'
                    : 'border-white/10 hover:border-white/30 hover:bg-white/5'
                }`}
                style={{
                  backgroundColor: preset.cardBgColor,
                }}
              >
                {/* Active Indicator Badge */}
                {isActive && (
                  <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-[var(--theme-accent,#FF6321)] text-black font-mono font-bold text-[10px] uppercase flex items-center gap-1">
                    <Check className="w-3 h-3 stroke-[3]" /> Active
                  </div>
                )}

                <div>
                  {/* Color Swatch Dots */}
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-5 h-5 rounded-full shadow-md border border-white/20"
                      style={{ backgroundColor: preset.accentColor }}
                      title="Primary Accent"
                    />
                    <div
                      className="w-5 h-5 rounded-full shadow-md border border-white/20"
                      style={{ backgroundColor: preset.secondaryColor }}
                      title="Secondary Accent"
                    />
                    <div
                      className="w-5 h-5 rounded-full shadow-md border border-white/20"
                      style={{ backgroundColor: preset.bgBaseColor }}
                      title="Canvas Base"
                    />
                  </div>

                  <h3 className="text-sm font-bold font-mono text-white flex items-center gap-2">
                    {preset.name}
                  </h3>
                  <p className="text-xs font-mono text-white/50 mt-1 line-clamp-2">
                    {preset.subtitle}
                  </p>
                </div>

                {/* Specs Badges */}
                <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-white/60">
                  <span className="truncate">Orb: {preset.orbStyle.replace('_', ' ')}</span>
                  {isCustom && (
                    <button
                      onClick={(e) => handleDeleteCustomInstance(preset.id, e)}
                      className="p-1 rounded hover:bg-red-500/20 text-white/30 hover:text-red-400"
                      title="Delete custom instance"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Section: Orb Customization & Voice Resonance Reactivity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Orb Geometry Archetype Selector */}
        <div className="lg:col-span-6 p-4 md:p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h3 className="text-sm font-bold font-mono text-white flex items-center gap-2">
              <CircleDot className="w-4 h-4 text-[var(--theme-accent,#FF6321)]" /> Holographic 3D Orb Geometry
            </h3>
            <span className="text-xs font-mono text-white/40">Active: {activePreset.orbStyle}</span>
          </div>

          <div className="space-y-2">
            {orbOptions.map((opt) => {
              const isSelected = activePreset.orbStyle === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => handleSelectOrbStyle(opt.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-white/10 border-[var(--theme-accent,#FF6321)] shadow-[0_0_12px_rgba(255,99,33,0.2)]'
                      : 'border-white/10 hover:border-white/20 bg-black/40'
                  }`}
                >
                  <div>
                    <h4 className="text-xs font-bold font-mono text-white">{opt.label}</h4>
                    <p className="text-[11px] font-mono text-white/50 mt-0.5">{opt.desc}</p>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 ${
                      isSelected ? 'border-[var(--theme-accent,#FF6321)] bg-[var(--theme-accent,#FF6321)]' : 'border-white/30'
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 text-black stroke-[3]" />}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Orb Voice Resonance Reactivity Mode (Syncing Ring Functions to the Orb) */}
        <div className="lg:col-span-6 p-4 md:p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h3 className="text-sm font-bold font-mono text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-[var(--theme-accent,#FF6321)]" /> Orb Voice Resonance Reactivity
              </h3>
              <p className="text-[11px] font-mono text-white/50 mt-0.5">
                All voice states and audio volume pulse directly through the 3D Orb.
              </p>
            </div>
            <span className="text-xs font-mono text-[var(--theme-accent,#FF6321)]">
              {activePreset.voiceReactionMode || 'orbital_gyro_flux'}
            </span>
          </div>

          <div className="space-y-2">
            {reactivityOptions.map((opt) => {
              const isSelected = (activePreset.voiceReactionMode || 'orbital_gyro_flux') === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => handleSelectReactivity(opt.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-white/10 border-[var(--theme-accent,#FF6321)] shadow-[0_0_12px_rgba(255,99,33,0.2)]'
                      : 'border-white/10 hover:border-white/20 bg-black/40'
                  }`}
                >
                  <div>
                    <h4 className="text-xs font-bold font-mono text-white">{opt.label}</h4>
                    <p className="text-[11px] font-mono text-white/50 mt-0.5">{opt.desc}</p>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 ${
                      isSelected ? 'border-[var(--theme-accent,#FF6321)] bg-[var(--theme-accent,#FF6321)]' : 'border-white/30'
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 text-black stroke-[3]" />}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Integrated Interactive Voice Resonance Simulator */}
          <div className="mt-3 p-4 rounded-xl bg-black/60 border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono text-white/60 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-[var(--theme-accent,#FF6321)]" /> Live Voice State Simulator
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--theme-accent,#FF6321)]/20 text-[var(--theme-accent,#FF6321)] uppercase font-bold">
                {simulatedState}
              </span>
            </div>

            {/* State Toggle Buttons */}
            <div className="grid grid-cols-4 gap-1.5 mb-3">
              {(['idle', 'listening', 'thinking', 'speaking'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setSimulatedState(st)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-mono uppercase font-bold transition-all border ${
                    simulatedState === st
                      ? 'bg-[var(--theme-accent,#FF6321)] text-black border-[var(--theme-accent,#FF6321)]'
                      : 'bg-white/5 text-white/60 border-white/10 hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Kinetic Orb Audio Pulse Visualizer Mock */}
            <div className="h-16 rounded-lg bg-black/80 border border-white/10 flex items-center justify-center relative overflow-hidden">
              {/* Dynamic Animated Wave Bar Spectrum synced to state */}
              <div className="flex items-center justify-center gap-1 h-full px-4 w-full">
                {Array.from({ length: 28 }).map((_, i) => {
                  const normalized = Math.sin((i / 28) * Math.PI);
                  let heightPercent = 20;
                  if (simulatedState === 'listening') {
                    heightPercent = 25 + normalized * simulatedVolume * 70 * (0.6 + 0.4 * Math.sin(i * 0.8));
                  } else if (simulatedState === 'thinking') {
                    heightPercent = 30 + Math.sin(i * 1.2) * 35;
                  } else if (simulatedState === 'speaking') {
                    heightPercent = 35 + normalized * 50 * Math.sin(i * 0.5);
                  }
                  return (
                    <div
                      key={i}
                      className="w-1.5 rounded-full transition-all duration-150"
                      style={{
                        height: `${Math.min(95, Math.max(12, heightPercent))}%`,
                        backgroundColor: i % 2 === 0 ? activePreset.accentColor : activePreset.secondaryColor,
                        opacity: simulatedState === 'idle' ? 0.35 : 0.85,
                      }}
                    />
                  );
                })}
              </div>
            </div>
            <span className="text-[10px] font-mono text-white/40 block text-center mt-2">
              Synced directly to the 3D Gimbal Rings, Geodesic Core & Singularity. No external ring needed.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
