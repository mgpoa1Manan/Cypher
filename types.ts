/**
 * @file types.ts
 * @description Core TypeScript definitions and state interfaces for CYPHER Windows Assistant.
 */

export type AssistantState =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'camera_active'
  | 'stopped'
  | 'error';

export type RiskLevel = 'low' | 'medium' | 'high' | 'blocked';

export type ScreenTab =
  | 'home'
  | 'chat'
  | 'commands'
  | 'voice'
  | 'designs'
  | 'system'
  | 'camera'
  | 'memory'
  | 'vision'
  | 'activity'
  | 'settings'
  | 'tests'
  | 'osint'
  | 'earth'
  | 'builder'
  | 'powershell'
  | 'tracker';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'cypher' | 'system';
  text: string;
  timestamp: number;
  image?: string;
  status?: 'delivered' | 'pending' | 'cancelled';
  riskLevel?: RiskLevel;
  actionTaken?: string;
  isAudioSpoken?: boolean;
  voiceCard?: VoiceCard;
  /** Backwards compatibility alias */
  alexaCard?: VoiceCard;
  data?: any;
}

// ==========================================
// CYPHER ACOUSTIC VOICE ARCHITECTURE
// ==========================================
export type VoiceCoreState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'muted';
/** Backwards compatibility alias */
export type AlexaVoiceState = VoiceCoreState;

export interface VoiceCard {
  title: string;
  subtitle?: string;
  text: string;
  intentName?: string;
  skillName?: string;
  imageUrl?: string;
  suggestions?: string[];
  slots?: Record<string, string>;
  reprompt?: string;
  shouldEndSession?: boolean;
}
/** Backwards compatibility alias */
export type AlexaVoiceCard = VoiceCard;

export interface VoiceIntentSlot {
  name: string;
  value?: string;
  resolvedValue?: string;
  required?: boolean;
  prompt?: string;
}
/** Backwards compatibility alias */
export type AlexaIntentSlot = VoiceIntentSlot;

export interface VoiceIntent {
  name: string;
  skill: string;
  description: string;
  sampleUtterances: string[];
  slots?: VoiceIntentSlot[];
  category: 'recon' | 'navigation' | 'system' | 'media' | 'knowledge' | 'voice_builtin';
}
/** Backwards compatibility alias */
export type AlexaIntent = VoiceIntent;

export interface VoiceSkill {
  id: string;
  name: string;
  invocationPhrase: string; // e.g., "Cypher, what's my flash briefing"
  description: string;
  iconName: string;
  intents: VoiceIntent[];
  enabled: boolean;
}
/** Backwards compatibility alias */
export type AlexaSkill = VoiceSkill;

// ==========================================
// CYPHER DESIGN STUDIO PRESETS & INSTANCES
// ==========================================
export type DesignThemeId =
  | 'obsidian_orange'  // Cypher Signature (Obsidian & High-Voltage Electric Orange)
  | 'cobalt_horizon'   // Aero Cyber Cyan & Deep Marine Sapphire
  | 'quantum_emerald'  // Terminal Phosphor Green & Tactical Matrix Dark
  | 'solar_helios'     // Vibrant Golden Amber & Plasma Bronze Telemetry
  | 'amethyst_nebula'  // Deep Cosmic Violet & Ultraviolet Luminescence
  | 'arctic_titanium'  // Crisp Silver Frost, Polarized Ice Blue & Minimalist Titanium
  | 'crimson_protocol' // High-Threat Blood Ruby & Carbon Defense Dark
  | 'synth_sunset'     // Hot Magenta Pink & Electric Twilight Violet
  | 'stealth_monolith' // Minimalist Pure Stark White on Carbon Graphite
  | 'bioluminescent_teal' // Deep Abyss Navy & Seafoam Turquoise
  | 'cyber_gold'       // Brushed Champagne Gold on Slate Titanium
  | 'hyperion_copper'; // Industrial Burnished Rose Copper & Amber

export type OrbStyleId =
  | 'geodesic_core'       // Holographic icosahedron core with wireframe modifiers & spikes
  | 'resonance_wave'      // Voice acoustic harmonic wave pulsation orb
  | 'quantum_singularity' // Dual-event horizon singularity with orbital rings
  | 'vector_tactical'     // Minimal wireframe vector globe
  | 'photoreal_earth'     // High-res satellite photorealistic Earth
  | 'atomic_lattice'      // Atomic orbital kinetic rings with nuclear nodes
  | 'particle_vortex';    // Swirling celestial particle field with solar core

export type OrbVoiceReactionMode =
  | 'orbital_gyro_flux'   // Gyroscopic gimbal rings accelerate and dilate with voice
  | 'harmonic_waveform'   // Acoustic wave distortion ripples across orbital perimeter
  | 'singularity_pulse'   // Central core fusion breathing & particle halo bloom
  | 'quantum_lattice';    // Wireframe polygon mesh expansion & vertex bead shimmer

/** Backwards compatibility alias */
export type VoiceRingMode = OrbVoiceReactionMode | 'echo_light_ring' | 'bottom_beam' | 'orb_surround' | 'compact_pill';

export interface DesignPreset {
  id: DesignThemeId;
  name: string;
  subtitle: string;
  accentColor: string;     // Hex (e.g. #FF6321)
  secondaryColor: string;  // Hex (e.g. #ffaa00)
  glowColor: string;       // Hex rgba / glowing drop shadow
  bgBaseColor: string;     // Dark background
  cardBgColor: string;     // Panel surface
  borderColor: string;     // Active border
  textColor: string;       // Primary text
  orbStyle: OrbStyleId;
  voiceReactionMode?: OrbVoiceReactionMode;
  voiceRingMode?: VoiceRingMode;
  fontFamily: string;
}

export type ActivityCategory =
  | 'system'
  | 'voice'
  | 'gemini'
  | 'app'
  | 'website'
  | 'file'
  | 'camera'
  | 'safety'
  | 'stop';

export type ActivitySeverity = 'info' | 'success' | 'warning' | 'danger';

export interface ActivityLog {
  id: string;
  timestamp: number;
  message: string;
  category: ActivityCategory;
  severity: ActivitySeverity;
}

export type ActivityLogEntry = ActivityLog;

export interface AppSettings {
  voiceURI: string;
  volume: number; // 0 to 1
  rate: number; // 0.5 to 2
  pitch: number; // 0.5 to 1.5
  autoSpeak: boolean;
  wakeWordEnabled: boolean;
  gestureControlEnabled: boolean;
  objectRecognitionEnabled: boolean;
  cameraPermissionGranted: boolean;
  highContrastMode: boolean;
  reducedMotion: boolean;
  orbTheme?: 'orange' | 'white' | 'cyan' | 'green' | 'red' | string;
  intelligenceCardsEnabled?: boolean;
}

export interface InstalledApp {
  id: string;
  name: string;
  executable: string;
  category: 'productivity' | 'entertainment' | 'utility' | 'browser' | 'system';
  isSafe: boolean;
  riskReason?: string;
  launchedInSession?: boolean;
  launchTime?: number;
  description: string;
  aliases: string[];
  initialUrl?: string;
}

export interface PermittedFile {
  id: string;
  name: string;
  folder: 'Documents' | 'Downloads' | 'Desktop' | 'Pictures' | 'Music' | 'Videos';
  path: string;
  extension: string;
  type: string;
  sizeBytes: number;
  lastModified: number;
  isExecutable: boolean;
}

export interface ConfirmationRequest {
  id: string;
  title: string;
  message: string;
  type: 'app_launch' | 'file_open' | 'website_open' | 'app_close' | 'ambiguous_choice';
  targetName: string;
  targetDetails?: string;
  options?: Array<{ id: string; label: string; details?: string }>;
  onConfirm: (selectedId?: string) => void;
  onCancel: () => void;
}

export interface DetectedObject {
  id: string;
  label: string;
  confidence: number;
  boundingBox?: { x: number; y: number; width: number; height: number };
}

export interface HandLandmark {
  x: number; // 0 to 1
  y: number; // 0 to 1
  name?: string;
}

export interface LearnedGesture {
  id: string;
  name: string;
  description: string;
  fingerCount: number;
  patternSignature: number[];
  actionCommand?: string;
  createdAt: number;
}

export interface GestureResult {
  gesture: 'none' | 'open_palm' | 'closed_fist' | 'pointing' | 'two_fingers' | 'three_fingers' | 'pinch' | 'thumbs_up' | 'wave' | string;
  confidence: number;
  description: string;
  handPosition?: { x: number; y: number }; // normalized -1 to 1 for 3D gesture tracking
  handDelta?: { x: number; y: number }; // delta motion since last frame
  fingersExtendedCount?: number;
  fingersExtended?: boolean[]; // [thumb, index, middle, ring, pinky]
  pinchDistance?: number; // 0.0 (pinched) to 1.0 (apart)
  isPinching?: boolean;
  airZoomScale?: number;
  landmarks?: HandLandmark[]; // 0: wrist, 1: palm, 2: thumbTip, 3: indexTip, 4: middleTip, 5: ringTip, 6: pinkyTip
  joint21Points?: Array<{ x: number; y: number; z?: number; name?: string }>;
  skeletonBones?: Array<[number, number]>;
}

export interface TestCaseResult {
  id: string;
  name: string;
  description: string;
  passed: boolean;
  details: string;
  executionTimeMs: number;
  timestamp: number;
}

// ==========================================
// APP & WEBSITE CREATOR ENGINE
// ==========================================
export interface CreatedApp {
  id: string;
  name: string;
  description: string;
  category: 'app' | 'website' | 'game' | 'utility';
  code: string; // complete self-contained HTML/CSS/JS
  promptUsed: string;
  createdAt: number;
  updatedAt: number;
  framework?: 'html_tailwind' | 'react_cdn' | 'vanilla';
}

// ==========================================
// MEMORY CORE: ROUTINES, ALARMS & RULES
// ==========================================
export interface RoutineStep {
  id: string;
  type: 'speak' | 'open_app' | 'run_powershell' | 'open_website' | 'set_alarm' | 'custom_command';
  payload: string;
  label: string;
  delayMs?: number;
}

export interface Routine {
  id: string;
  name: string;
  description: string;
  triggerPhrase: string; // e.g. "morning routine", "dev mode"
  steps: RoutineStep[];
  enabled: boolean;
  createdAt: number;
  lastExecuted?: number;
}

export interface MemoryAlarm {
  id: string;
  label: string;
  time: string; // "HH:MM" 24-hour format e.g. "07:30"
  frequency: 'once' | 'daily' | 'weekdays';
  enabled: boolean;
  createdAt: number;
  lastTriggered?: number;
}

export interface MemoryTimer {
  id: string;
  label: string;
  durationSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  createdAt: number;
}

export interface CustomTrigger {
  id: string;
  triggerPhrase: string; // "When I say..."
  actionType: 'speak' | 'run_powershell' | 'open_app' | 'open_website' | 'create_app';
  actionPayload: string; // What to execute
  responseMessage?: string; // What to say
  enabled: boolean;
  createdAt: number;
}

// ==========================================
// POWERSHELL EXECUTION
// ==========================================
export interface PowerShellExecutionResult {
  command: string;
  stdout: string;
  stderr?: string;
  exitCode: number;
  actionTriggered?: {
    type: 'app_launch' | 'file_open' | 'website_open' | 'notification';
    target: string;
  };
}

