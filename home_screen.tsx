/**
 * @file home_screen.tsx
 * @description Master Cockpit Layout and Minimalist Holographic Kinetic Stage.
 * 
 * Design Principles:
 * - Minimalist Mode by default: When the app opens, ONLY the Holographic Orb in the center
 *   and the sleek Search Bar at the bottom are visible. No clutter, sidebars, or static toolboxes.
 * - Apps Launcher: Clicking [ ⊞ APPS ] opens the high-tech subsystems drawer to launch any tool
 *   or toggle sidebars. Any opened app features a prominent "✕ CLOSE APP" button to return to the Orb.
 * - Seamless 3D Earth Deep Zoom: Mouse wheel scroll or hand-gesture air pinch transitions into Google Earth 3D,
 *   rendering 3D real-life roads, elevation contours, 3D buildings, and all live OSINT pins.
 * - Enhanced Alexa Functionality: Interactive Echo Show response cards for live Weather, Countdown Timers,
 *   Smart Home Device Hub, Cosmic Ambient Synth, Flash Briefings, and utilities.
 * - Optical Gesture Control: Live webcam skeletal tracking with Air Pinch Zoom, 3D Palm Rotate, and V-Sign Alexa Wake.
 */

import React, { useEffect, useState, useRef } from 'react';
import { AppSettings, AssistantState, ChatMessage, ConfirmationRequest, ScreenTab, VoiceCard } from '../types';
import { HolographicOrb, OrbThemeKey } from './holographic_orb';
import { OsintMatrix } from './osint_matrix';
import { LeftSidebar } from './left_sidebar';
import { RightSidebar } from './right_sidebar';
import { ChatView } from './chat_view';
import { CommandsView } from './commands_view';
import { VisionScreen } from './vision_screen';
import { ActivityScreen } from './activity_screen';
import { SettingsScreen } from './settings_screen';
import { MemoryView } from './memory_view';
import { AppBuilderView } from './app_builder_view';
import { PowerShellWindow } from './powershell_window';
import { VoiceConsoleView } from './voice_console_view';
import { DesignStudioView } from './design_studio_view';
import { EarthCrustZoomView, EarthStratum } from './earth_crust_zoom_view';
import { PersonTrackerView } from './person_tracker_view';
import { audioSynth } from '../utils/audioSynth';
import { audioEarcons } from '../services/audio_earcons';
import { designThemeService } from '../services/design_theme_service';
import { commandDispatcher } from '../services/command_dispatcher';
import { voiceInputService } from '../services/voice_input_service';
import { speechService } from '../services/speech_service';
import { memoryService } from '../services/memory_service';
import { stopManager } from '../services/stop_manager';
import { AlexaLightBar } from './alexa_light_bar';
import { AlexaResponseCard, AlexaCardData } from './alexa_response_card';
import { AppsLauncherModal } from './apps_launcher_modal';
import { SubsystemsLeftPanel } from './subsystems_left_panel';
import { AppWindowModal } from './app_window_modal';
import { appLauncherService, REGISTERED_WINDOWS_APPS } from '../services/app_launcher_service';
import { InstalledApp } from '../types';
import { HandTrackingHud } from './hand_tracking_hud';
import { gestureService } from '../services/gesture_service';
import { cameraService } from '../services/camera_service';
import {
  GripHorizontal,
  Mic,
  MicOff,
  Minimize2,
  Maximize2,
  LayoutGrid,
  Hand,
  Crosshair,
  X,
  RotateCcw,
  Send,
  Sparkles,
  Image as ImageIcon,
  Eye,
  EyeOff,
  Terminal,
  Monitor,
  Music,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LivelyWallpaperModal } from './lively_wallpaper_modal';
import { isWallpaperMode, initLivelyBridge, LivelyTrackInfo } from '../utils/livelyWallpaperBridge';

interface HomeScreenProps {
  activeTab: ScreenTab;
  onTabChange: (tab: ScreenTab) => void;
  state: AssistantState;
  onStateChange: (state: AssistantState) => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  messages: ChatMessage[];
  onAddMessage: (msg: ChatMessage) => void;
  onRequestConfirmation: (req: ConfirmationRequest) => void;
  audioVolume: number;
  isCameraActive: boolean;
  onToggleCamera: () => void;
  onClearHistory: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  activeTab,
  onTabChange,
  state,
  onStateChange,
  settings,
  onUpdateSettings,
  messages,
  onAddMessage,
  onRequestConfirmation,
  audioVolume,
  isCameraActive,
  onToggleCamera,
  onClearHistory,
}) => {
  const [inputText, setInputText] = useState('');
  const [isMicListening, setIsMicListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isRightSidebarOpen, setIsRightSidebarOpen] = useState(false);
  const [isCommandBarMinimized, setIsCommandBarMinimized] = useState(false);
  const [isInputBarVisible, setIsInputBarVisible] = useState<boolean>(() => {
    if (isWallpaperMode()) return false;
    const saved = typeof window !== 'undefined' ? localStorage.getItem('cypher_input_bar_visible') : null;
    return saved !== 'false';
  });
  const [isLivelyModalOpen, setIsLivelyModalOpen] = useState(false);
  const [livelyTrack, setLivelyTrack] = useState<LivelyTrackInfo | null>(null);

  const handleToggleInputBar = (visible: boolean) => {
    setIsInputBarVisible(visible);
    if (typeof window !== 'undefined') {
      localStorage.setItem('cypher_input_bar_visible', visible ? 'true' : 'false');
    }
    audioSynth.playClick();
  };

  const [orbTheme, setOrbTheme] = useState<OrbThemeKey>(
    (settings.orbTheme as OrbThemeKey) || 'white'
  );

  useEffect(() => {
    if (settings.orbTheme && settings.orbTheme !== orbTheme) {
      setOrbTheme(settings.orbTheme as OrbThemeKey);
    }
  }, [settings.orbTheme]);

  // Keyboard shortcut (Ctrl+I, Ctrl+H, or H) and Custom Event Listener for Input Bar Toggle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'i' || e.key === 'I' || e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        handleToggleInputBar(!isInputBarVisible);
      } else if (e.key === 'h' || e.key === 'H') {
        const activeEl = document.activeElement;
        const isInputFocused =
          activeEl instanceof HTMLInputElement ||
          activeEl instanceof HTMLTextAreaElement ||
          activeEl?.getAttribute('contenteditable') === 'true';
        if (!isInputFocused) {
          handleToggleInputBar(!isInputBarVisible);
        }
      }
    };

    const handleCustomToggle = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail && typeof customEvent.detail.visible === 'boolean') {
        handleToggleInputBar(customEvent.detail.visible);
      } else {
        handleToggleInputBar(!isInputBarVisible);
      }
    };

    const handleOpenLivelyModal = () => {
      setIsLivelyModalOpen(true);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('cypher-toggle-input-bar', handleCustomToggle);
    window.addEventListener('cypher-open-lively-modal', handleOpenLivelyModal);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('cypher-toggle-input-bar', handleCustomToggle);
      window.removeEventListener('cypher-open-lively-modal', handleOpenLivelyModal);
    };
  }, [isInputBarVisible]);

  // Lively Wallpaper API Bridge (CEF/WebView2 runtime)
  useEffect(() => {
    const cleanup = initLivelyBridge({
      onPropertyChange: (name, val) => {
        if (name === 'showInputBar' || name === 'showInput') {
          handleToggleInputBar(Boolean(val));
        } else if (name === 'orbTheme') {
          const themes: OrbThemeKey[] = ['white', 'orange', 'cyan', 'green', 'red'];
          const chosen = typeof val === 'number' ? themes[val] || 'white' : (val as OrbThemeKey);
          setOrbTheme(chosen);
          onUpdateSettings({ orbTheme: chosen });
        } else if (name === 'autoSpin') {
          window.dispatchEvent(new CustomEvent('cypher-orb-manual-spin', { detail: { deltaX: val ? 0.05 : 0, deltaY: 0 } }));
        }
      },
      onTrackChange: (track) => {
        setLivelyTrack(track);
      },
    });

    return cleanup;
  }, []);

  const [isAppsMenuOpen, setIsAppsMenuOpen] = useState(false);
  // Multi-stage strata zoom: 'orb' (Ultron Orb) -> 'crust' (Radar & Pins) -> 'mantle' (Google Earth) -> 'outer_core' (Cams) -> 'inner_core' (Recon)
  type StrataStage = 'orb' | EarthStratum;
  const [currentStrata, setCurrentStrata] = useState<StrataStage>('orb');
  const [orbZoomProgress, setOrbZoomProgress] = useState(0); // 0.0 to 1.0 within Ultron Orb
  const [alexaCard, setAlexaCard] = useState<AlexaCardData | null>(null);
  const [intelligenceCardsEnabled, setIntelligenceCardsEnabled] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cypher_intelligence_cards_enabled');
      if (saved !== null) {
        return saved === 'true';
      }
    }
    return settings?.intelligenceCardsEnabled ?? false;
  });
  const [isGestureActive, setIsGestureActive] = useState(false);
  const [gestureStatusText, setGestureStatusText] = useState<string>('');
  const [isSubsystemsPanelOpen, setIsSubsystemsPanelOpen] = useState(false);
  const [activeWindowApp, setActiveWindowApp] = useState<InstalledApp | null>(null);

  // Multi-modal image attachment state for prompt analysis
  const [selectedPromptImage, setSelectedPromptImage] = useState<string | null>(null);
  const [promptImageName, setPromptImageName] = useState<string | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageFileSelect = (file: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setSelectedPromptImage(ev.target.result);
        setPromptImageName(file.name);
        audioEarcons.playConfirmationChime();
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePasteImage = (e: React.ClipboardEvent) => {
    if (e.clipboardData && e.clipboardData.items) {
      for (let i = 0; i < e.clipboardData.items.length; i++) {
        const item = e.clipboardData.items[i];
        if (item.type.indexOf('image') !== -1) {
          const file = item.getAsFile();
          if (file) {
            handleImageFileSelect(file);
            e.preventDefault();
            break;
          }
        }
      }
    }
  };

  const handleDropImage = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingImage(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        handleImageFileSelect(file);
      }
    }
  };

  // Auto-open interactive App Window whenever Cypher or user launches an app
  useEffect(() => {
    const unsub = appLauncherService.onAppLaunched((app) => {
      setActiveWindowApp(app);
    });

    const handleLaunchSynth = (e: CustomEvent) => {
      const app = e.detail?.app;
      if (app) {
        setActiveWindowApp({
          id: app.id,
          name: app.name,
          executable: `${app.id}.exe`,
          category: 'utility',
          isSafe: true,
          description: app.description,
          aliases: [app.name.toLowerCase()],
        });
      }
    };

    window.addEventListener('cypher-launch-synthesized-app', handleLaunchSynth as EventListener);

    return () => {
      unsub();
      window.removeEventListener('cypher-launch-synthesized-app', handleLaunchSynth as EventListener);
    };
  }, []);

  // Sync mic listening state
  useEffect(() => {
    setIsMicListening(state === 'listening');
  }, [state]);

  // Toggle Intelligence Card event listener (from voice commands, settings, or card button)
  useEffect(() => {
    const handleToggleCard = (e: CustomEvent) => {
      const enabled = e.detail?.enabled ?? false;
      setIntelligenceCardsEnabled(enabled);
      if (!enabled) {
        setAlexaCard(null);
      }
      try {
        localStorage.setItem('cypher_intelligence_cards_enabled', enabled ? 'true' : 'false');
      } catch {}
      onUpdateSettings?.({ intelligenceCardsEnabled: enabled });
    };

    window.addEventListener('cypher-toggle-intelligence-card', handleToggleCard as EventListener);
    return () => {
      window.removeEventListener('cypher-toggle-intelligence-card', handleToggleCard as EventListener);
    };
  }, [onUpdateSettings]);

  // Sync settings updates
  useEffect(() => {
    if (typeof settings?.intelligenceCardsEnabled === 'boolean') {
      setIntelligenceCardsEnabled(settings.intelligenceCardsEnabled);
      if (!settings.intelligenceCardsEnabled) {
        setAlexaCard(null);
      }
    }
  }, [settings?.intelligenceCardsEnabled]);

  // Sync Alexa Card from newest chat message if present and enabled
  useEffect(() => {
    if (messages.length > 0 && intelligenceCardsEnabled) {
      const last = messages[messages.length - 1];
      if (last.sender === 'cypher' && last.alexaCard) {
        setAlexaCard(last.alexaCard);
      }
    }
  }, [messages, intelligenceCardsEnabled]);

  // Listen for Memory Core Alarms & Timers
  useEffect(() => {
    const unsubAlarm = memoryService.onAlarmTriggered((event) => {
      speechService.speak(`Sir, your alarm "${event.alarm.label}" set for ${event.alarm.time} is sounding now.`);
      if (intelligenceCardsEnabled) {
        setAlexaCard({
          type: 'timer',
          title: `ALARM: ${event.alarm.label}`,
          subtitle: `Time: ${event.alarm.time}`,
          body: `Instilled alarm scheduled for ${event.alarm.time} is currently sounding.`,
        });
      }
    });

    const unsubTimer = memoryService.onTimerCompleted((timer) => {
      speechService.speak(`Sir, your timer for ${timer.label} has completed.`);
      if (intelligenceCardsEnabled) {
        setAlexaCard({
          type: 'timer',
          title: `TIMER COMPLETE: ${timer.label}`,
          subtitle: '00:00',
          body: `Countdown timer of ${timer.durationSeconds}s has elapsed.`,
        });
      }
    });

    return () => {
      unsubAlarm();
      unsubTimer();
    };
  }, [intelligenceCardsEnabled]);

  // Gesture Engine Subscription: Air Pinch Zoom & Two-Finger Alexa Wake
  const lastGestureZoomRef = useRef<number>(0);

  useEffect(() => {
    if (!isGestureActive) {
      setGestureStatusText('');
      return;
    }

    const unsub = gestureService.subscribe((res) => {
      const hasHand = res.confidence > 0.1 || !!res.handPosition;
      if (!hasHand) {
        setGestureStatusText('Scanning hand...');
        return;
      }

      const now = Date.now();

      // Air Pinch Zoom into Strata layers
      if (res.isPinching) {
        if (now - lastGestureZoomRef.current > 420) {
          lastGestureZoomRef.current = now;
          if (currentStrata === 'orb') {
            setGestureStatusText("🤏 AIR PINCH: Diving into God's Eye View");
            setOrbZoomProgress(1.0);
            setCurrentStrata('gods_eye');
            audioSynth.playSuccess();
          } else if (currentStrata === 'gods_eye') {
            setGestureStatusText('🤏 AIR PINCH: Diving into Recon Operations Matrix');
            setCurrentStrata('inner_core');
            audioSynth.playSuccess();
          } else {
            setGestureStatusText('🤏 AIR PINCH: Maximum Depth Reached');
          }
        }
      } else if (res.fingersExtended.filter(Boolean).length >= 4) {
        // Open Palm spread: ascend back layer by layer towards Orb
        if (now - lastGestureZoomRef.current > 420) {
          lastGestureZoomRef.current = now;
          if (currentStrata === 'inner_core') {
            setGestureStatusText("👋 OPEN PALM: Ascending to God's Eye View");
            setCurrentStrata('gods_eye');
            audioSynth.playClick();
          } else if (currentStrata === 'gods_eye') {
            setGestureStatusText('👋 OPEN PALM: Ascending to Ultron Orb');
            setCurrentStrata('orb');
            setOrbZoomProgress(0);
            audioSynth.playClick();
          } else if (orbZoomProgress > 0) {
            setGestureStatusText('������ OPEN PALM: Zooming out Orb');
            setOrbZoomProgress(0);
          } else {
            setGestureStatusText('👋 OPEN PALM: Active');
          }
        }
      } else if (res.gesture === 'closed_fist') {
        setGestureStatusText('✊ CLOSED FIST: View Locked');
      } else {
        setGestureStatusText(`Hand Detected (${res.fingersExtended.filter(Boolean).length} Fingers)`);
      }
    });

    return () => {
      unsub();
    };
  }, [isGestureActive, currentStrata, orbZoomProgress, state]);

  // Initialize Always-Listening Voice Mode on Mount (Alexa / Ambient Model)
  useEffect(() => {
    const startContinuousVoiceMode = () => {
      voiceInputService.startListening(
        {
          onListeningStart: () => {
            setIsMicListening(true);
            if (state === 'idle') onStateChange('listening');
          },
          onListeningEnd: () => {
            setIsMicListening(false);
            if (state === 'listening') {
              onStateChange('idle');
            }
          },
          onTranscript: (transcript) => {
            setInterimTranscript(transcript);
          },
          onWakeWordDetected: (statementAfterWake) => {
            audioEarcons.playWakeChime();
            const cleanCmd = statementAfterWake.trim();
            if (cleanCmd) {
              setInterimTranscript(`⚡ [CYPHER]: ${cleanCmd}`);
              handleExecuteCommand(cleanCmd, true);
            } else {
              setInterimTranscript('⚡ [CYPHER]: Listening...');
              onStateChange('speaking');
              speechService.speak('Cypher online. How can I help?', {
                voiceURI: settings.voiceURI,
                volume: settings.volume,
                rate: settings.rate,
                pitch: settings.pitch,
                callbacks: {
                  onEnd: () => {
                    onStateChange('listening');
                    voiceInputService.setDirectPromptMode(true, 9000);
                  },
                  onError: () => onStateChange('idle'),
                },
              });
            }
          },
          onError: () => {
            setIsMicListening(false);
          },
        },
        true // Continuous background listening
      );
    };

    startContinuousVoiceMode();
  }, []);

  const handleToggleMic = () => {
    if (isMicListening && voiceInputService.getDirectPromptMode()) {
      voiceInputService.setDirectPromptMode(false);
      onStateChange('idle');
      return;
    }

    onStateChange('listening');
    setIsMicListening(true);
    audioEarcons.playWakeChime();
    voiceInputService.setDirectPromptMode(true, 10000);

    const started = voiceInputService.startListening(
      {
        onListeningStart: () => {
          setIsMicListening(true);
          onStateChange('listening');
        },
        onListeningEnd: () => {
          setIsMicListening(false);
          if (state === 'listening') {
            onStateChange('idle');
          }
        },
        onTranscript: (transcript) => {
          setInterimTranscript(transcript);
        },
        onWakeWordDetected: (cmd) => {
          if (cmd.trim()) {
            setInterimTranscript(`⚡ [CYPHER]: ${cmd.trim()}`);
            handleExecuteCommand(cmd.trim(), true);
          }
        },
        onError: () => {
          setIsMicListening(false);
          onStateChange('error');
        },
      },
      true
    );

    if (!started) {
      setIsMicListening(false);
      onStateChange('error');
    }
  };

  const handleToggleGestures = async () => {
    const next = !isGestureActive;
    setIsGestureActive(next);
    gestureService.setEnabled(next);
    if (next && !cameraService.getIsActive()) {
      await cameraService.startCamera();
    }
  };

  const handleExecuteCommand = (command: string, isVoiceTriggered: boolean = false, imageBase64?: string | null) => {
    const effectiveImage = imageBase64 !== undefined ? imageBase64 : selectedPromptImage;
    if (!command.trim() && !effectiveImage) return;
    setInputText('');
    setInterimTranscript('');
    setSelectedPromptImage(null);
    setPromptImageName(null);

    commandDispatcher.dispatch(command, {
      autoSpeak: isVoiceTriggered ? true : (settings.autoSpeak !== false),
      voiceURI: settings.voiceURI,
      volume: settings.volume,
      rate: settings.rate,
      pitch: settings.pitch,
      onAlexaCard: (card) => {
        setAlexaCard(card);
      },
      onStateChange: (newState) => {
        onStateChange(newState);
        if (newState === 'idle' && isVoiceTriggered) {
          voiceInputService.setDirectPromptMode(true, 6000);
        }
      },
      onAddMessage,
      onRequestConfirmation,
      history: messages,
    }, effectiveImage || undefined);
  };

  // Connect to Python Voice Brain Live Bridge SSE stream
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/voice/events');
      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data && data.command) {
            handleExecuteCommand(data.command, true);
          }
        } catch {
          // ignore keepalive frames
        }
      };
    } catch (e) {
      console.warn('[CYPHER Voice Brain SSE Notice]:', e);
    }

    return () => {
      if (eventSource) eventSource.close();
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim() || selectedPromptImage) {
      handleExecuteCommand(inputText.trim() || 'Analyze this tactical frame in detail for Sir.');
    }
  };

  // Wheel zoom handler on center stage: smooth dive into Ultron Orb then pop up Crust & Pins
  const handleWheelStageZoom = (e: React.WheelEvent) => {
    if (activeTab !== 'home') return;
    if (currentStrata === 'orb') {
      const step = e.deltaY < 0 ? 0.15 : -0.15;
      setOrbZoomProgress((prev) => {
        const next = Math.max(0.0, prev + step);
        if (next >= 1.0) {
          setCurrentStrata('gods_eye');
          audioSynth.playSuccess();
          return 1.0;
        }
        return next;
      });
    }
  };

  return (
    <div
      id="cypher-cockpit-canvas"
      className="flex-1 flex flex-row h-full w-full overflow-hidden bg-[#000000] text-white relative"
    >
      {/* 0. PERSISTENT 3D HOLOGRAPHIC ORB (Centerpiece on the main page, fully interactive) */}
      <div className="fixed inset-0 z-0 pointer-events-auto flex items-center justify-center overflow-hidden">
        <HolographicOrb
          isSpeaking={state === 'speaking'}
          audioLevel={audioVolume}
          onOrbClick={handleToggleMic}
          theme={orbTheme}
          onThemeChange={(newTheme) => {
            setOrbTheme(newTheme);
            onUpdateSettings({ orbTheme: newTheme });
          }}
          zoomFactor={currentStrata === 'orb' ? orbZoomProgress : 1.0}
          onZoomChange={(newZoom) => {
            if (currentStrata === 'orb') {
              setOrbZoomProgress(newZoom);
              if (newZoom >= 1.0) {
                setCurrentStrata('gods_eye');
                audioSynth.playSuccess();
              }
            }
          }}
        />
      </div>

      {/* 0.1 APP WINDOW EMULATOR (Interactive floating window over persistent Orb background) */}
      <AppWindowModal
        app={activeWindowApp}
        isOpen={!!activeWindowApp}
        onClose={() => setActiveWindowApp(null)}
        onExecuteCommand={(cmd) => handleExecuteCommand(cmd)}
      />

      {/* 0.2 LEFT SUBSYSTEMS DRAWER (Sleek left-sliding panel keeping the Orb visible) */}
      <SubsystemsLeftPanel
        isOpen={isSubsystemsPanelOpen}
        onClose={() => setIsSubsystemsPanelOpen(false)}
        activeTab={activeTab}
        onSelectTab={(tab) => onTabChange(tab)}
        onSelectEarthStratum={(depthZoom) => {
          if (depthZoom >= 0.5) setCurrentStrata('gods_eye');
          else if (depthZoom > 0) setCurrentStrata('inner_core');
          else {
            setCurrentStrata('orb');
            setOrbZoomProgress(0);
          }
          onTabChange('home');
        }}
        onOpenAppWindow={(appId) => {
          const matched = REGISTERED_WINDOWS_APPS.find((a) => a.id === appId);
          if (matched) {
            appLauncherService.launchApp(matched);
            setActiveWindowApp(matched);
          }
        }}
        isInputBarVisible={isInputBarVisible}
        onToggleInputBar={handleToggleInputBar}
        onOpenLivelyModal={() => setIsLivelyModalOpen(true)}
      />

      {/* 0.3 LIVELY WALLPAPER COMPATIBILITY & SETUP MODAL */}
      <LivelyWallpaperModal
        isOpen={isLivelyModalOpen}
        onClose={() => setIsLivelyModalOpen(false)}
        isInputBarVisible={isInputBarVisible}
        onToggleInputBar={handleToggleInputBar}
      />

      {/* 1. APPS LAUNCHER MODAL */}
      <AppsLauncherModal
        isOpen={isAppsMenuOpen}
        onClose={() => setIsAppsMenuOpen(false)}
        onSelectTab={(tab) => onTabChange(tab)}
        onToggleLeftSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        onToggleRightSidebar={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
        onZoomToEarth3D={() => setCurrentStrata('gods_eye')}
        isLeftSidebarOpen={isSidebarOpen}
        isRightSidebarOpen={isRightSidebarOpen}
      />

      {/* 2. OPTIONAL SIDEBARS (Only shown if explicitly toggled on) */}
      {isSidebarOpen && (
        <LeftSidebar
          activeTab={activeTab}
          onTabChange={onTabChange}
          assistantState={state}
          audioVolume={audioVolume}
          isSpeaking={speechService.getIsSpeaking()}
          isOpen={isSidebarOpen}
          onToggleOpen={() => setIsSidebarOpen(!isSidebarOpen)}
        />
      )}

      {/* 3. CENTER STAGE (Pure Holographic Orb + Multi-Layer Earth Crust Zoom + Side Subsystems) */}
      <section
        onWheel={handleWheelStageZoom}
        className="flex-1 flex flex-col justify-between overflow-hidden relative bg-transparent select-none z-10 pointer-events-none"
      >
        {/* Stark White Ambient Radial Glow */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.05)_0%,transparent_70%)] pointer-events-none" />

        {/* Hand Tracking HUD (Adjustable floating live preview when gesture is enabled) */}
        {isGestureActive && (
          <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-40 pointer-events-auto max-w-[calc(100vw-1.5rem)]">
            <HandTrackingHud
              isVisible={true}
              onClose={() => setIsGestureActive(false)}
              isTrackingEnabled={isGestureActive}
              onToggleTracking={setIsGestureActive}
              onSnapshotCapture={(base64Frame) => {
                setSelectedPromptImage(base64Frame);
                setPromptImageName('tactical_frame.jpg');
                audioEarcons.playConfirmationChime();
              }}
              onGestureStopSpeech={() => {
                stopManager.triggerStop('Hand Gesture: Open Palm Halt');
                speechService.stop();
                onStateChange('idle');
              }}
              onGestureSwipeLeft={() => {
                const tabs: ScreenTab[] = ['home', 'chat', 'commands', 'voice', 'builder', 'powershell'];
                const curIdx = tabs.indexOf(activeTab);
                const nextIdx = (curIdx + 1) % tabs.length;
                onTabChange(tabs[nextIdx]);
              }}
              onGestureSwipeRight={() => {
                const tabs: ScreenTab[] = ['home', 'chat', 'commands', 'voice', 'builder', 'powershell'];
                const curIdx = tabs.indexOf(activeTab);
                const prevIdx = (curIdx - 1 + tabs.length) % tabs.length;
                onTabChange(tabs[prevIdx]);
              }}
            />
          </div>
        )}

        {/* WORKSPACE FLEX: Orb is ALWAYS visible in center; Subsystem docks into the side when opened */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative w-full h-full pointer-events-none">
          {/* PRIMARY STAGE: Holographic Orb & Earth Crust Descent (ALWAYS VISIBLE AT ALL TIMES) */}
          <div
            onWheel={handleWheelStageZoom}
            className="flex-1 flex flex-col justify-between items-center z-10 overflow-hidden relative w-full h-full min-h-[300px] pointer-events-none"
          >
            {/* Multi-Layer Earth Stratification Inspector (CRUST, MANTLE, OUTER CORE, INNER CORE) with macOS Tab Animation */}
            <div className="pointer-events-auto w-full">
              <EarthCrustZoomView
                isVisible={currentStrata !== 'orb'}
                activeStratum={currentStrata === 'orb' ? 'gods_eye' : currentStrata}
                onStratumChange={(newStratum) => setCurrentStrata(newStratum)}
                onReturnToOrb={() => {
                  setCurrentStrata('orb');
                  setOrbZoomProgress(0);
                }}
              />
            </div>

            {/* Stage Spacer: Allows background HolographicOrb to shine through unobstructed */}
            <div className="flex-1 w-full h-full pointer-events-none" />

            {/* Gesture Live Feedback Floating Pill */}
            {isGestureActive && gestureStatusText && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute top-4 left-4 z-30 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/80 border border-white/20 text-white text-xs font-mono backdrop-blur-md shadow-lg pointer-events-auto"
              >
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <span>{gestureStatusText}</span>
              </motion.div>
            )}
          </div>

          {/* DOCKED SIDE SUBSYSTEM: Opens strictly on the side, keeping the Orb visible */}
          {activeTab !== 'home' && (
            <motion.div
              initial={{ x: 350, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 350, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="w-full md:w-[480px] lg:w-[560px] xl:w-[620px] h-full min-h-0 flex flex-col bg-[#080808]/95 border-l border-white/20 shadow-[-12px_0_40px_rgba(0,0,0,0.85)] backdrop-blur-2xl z-20 shrink-0 overflow-hidden pointer-events-auto"
            >
              {/* Header for Side Subsystem with CLOSE SUBSYSTEM button */}
              <div className="flex items-center justify-between px-4 py-3 bg-[#121212] border-b border-white/15 z-30 shrink-0">
                <div className="flex items-center gap-2.5 font-mono text-xs">
                  <span className="w-2.5 h-2.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)] animate-pulse" />
                  <div>
                    <div className="text-white font-bold uppercase tracking-wider text-xs">
                      {activeTab === 'tracker'
                        ? 'FIND MY & PERSON ID TRACKER'
                        : activeTab === 'osint'
                        ? "GOD'S EYE RECON MATRIX"
                        : activeTab === 'voice'
                        ? 'CYPHER VOICE STUDIO'
                        : activeTab === 'chat'
                        ? 'TACTICAL CHAT CONSOLE'
                        : activeTab === 'vision' || activeTab === 'camera'
                        ? 'COMPUTER VISION RADAR'
                        : activeTab === 'designs'
                        ? 'DESIGN THEME STUDIO'
                        : activeTab === 'memory' || activeTab === 'tests'
                        ? 'CYPHER NEURAL MEMORY CORE'
                        : activeTab === 'builder'
                        ? 'APP & WEBSITE CREATOR STUDIO'
                        : activeTab === 'powershell'
                        ? 'WINDOWS POWERSHELL TERMINAL'
                        : activeTab === 'system' || activeTab === 'activity'
                        ? 'SYSTEM TELEMETRY HUD'
                        : activeTab === 'settings'
                        ? 'SYSTEM SETTINGS'
                        : activeTab === 'commands'
                        ? 'COMMAND SHORTCUTS MATRIX'
                        : `${String(activeTab).toUpperCase()} SUBSYSTEM`}
                    </div>
                    <div className="text-white/60 text-[10px] tracking-wide">
                      SUBSYSTEM DOCKED · 3D ORB ACTIVE
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onTabChange('home')}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white text-white hover:text-black border border-white/20 hover:border-white flex items-center gap-1.5 font-mono text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                    title="Close current subsystem and focus pure Orb"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>CLOSE SUBSYSTEM</span>
                  </button>
                </div>
              </div>

              {/* Subsystem Interactive Body */}
              <div className="flex-1 min-h-0 overflow-y-auto relative flex flex-col">
                {activeTab === 'chat' && (
                  <ChatView
                    messages={messages}
                    interimTranscript={interimTranscript}
                    onExecuteSuggestion={handleExecuteCommand}
                    onExecuteCommand={handleExecuteCommand}
                  />
                )}

                {(activeTab === 'voice' || (activeTab as string) === 'alexa') && (
                  <VoiceConsoleView
                    onExecuteCommand={handleExecuteCommand}
                    onNavigateTab={onTabChange}
                  />
                )}

                {activeTab === 'designs' && (
                  <DesignStudioView onClose={() => onTabChange('home')} />
                )}

                {activeTab === 'commands' && (
                  <CommandsView
                    onExecute={handleExecuteCommand}
                    onNavigateTab={onTabChange}
                  />
                )}

                {(activeTab === 'camera' || activeTab === 'vision') && (
                  <VisionScreen
                    settings={settings}
                    onUpdateSettings={onUpdateSettings}
                    onTriggerListening={() => {
                      handleToggleMic();
                    }}
                  />
                )}

                {(activeTab === 'system' || activeTab === 'activity') && <ActivityScreen />}

                {(activeTab === 'memory' || activeTab === 'tests') && (
                  <MemoryView onExecuteCommand={handleExecuteCommand} />
                )}

                {activeTab === 'builder' && (
                  <AppBuilderView onExecuteCommand={handleExecuteCommand} />
                )}

                {activeTab === 'powershell' && (
                  <PowerShellWindow onExecuteCommand={handleExecuteCommand} />
                )}

                {activeTab === 'settings' && (
                  <SettingsScreen
                    settings={settings}
                    onUpdateSettings={onUpdateSettings}
                    onClearHistory={onClearHistory}
                    orbTheme={orbTheme}
                    onClose={() => onTabChange('home')}
                    onOrbThemeChange={(newTheme) => {
                      setOrbTheme(newTheme);
                      onUpdateSettings({ orbTheme: newTheme });
                    }}
                  />
                )}

                {activeTab === 'osint' && (
                  <OsintMatrix
                    state={state}
                    audioLevel={audioVolume}
                    onVoiceToggle={handleToggleMic}
                  />
                )}

                {activeTab === 'tracker' && (
                  <PersonTrackerView
                    onNavigateTab={onTabChange}
                    onTrackOnGlobe={(lat, lng) => {
                      setCurrentStrata('crust');
                      setOrbZoomProgress(0.85);
                    }}
                  />
                )}
              </div>
            </motion.div>
          )}
        </div>

        {/* 4. INTERACTIVE CYPHER INTELLIGENCE RESPONSE CARD (Floats only when enabled and active) */}
        {alexaCard && intelligenceCardsEnabled && (
          <div className="w-full max-w-2xl mx-auto px-4 z-30 mb-2">
            <AlexaResponseCard
              card={alexaCard}
              onClose={() => setAlexaCard(null)}
              onAction={(act, data) => {
                if (act === 'timer_done') {
                  audioEarcons.playWakeChime();
                }
              }}
            />
          </div>
        )}


        {/* 5. MINIMALIST FLOATING SEARCH & COMMAND BAR (The Primary Anchor - Toggleable) */}
        {isInputBarVisible && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            drag
            dragMomentum={false}
            className="p-3 md:p-4 w-full max-w-3xl mx-auto z-30 cursor-grab active:cursor-grabbing flex flex-col gap-1.5 pointer-events-auto"
          >
            {isCommandBarMinimized ? (
              /* Minimized Floating Mic Pill */
              <div className="flex items-center justify-between bg-[#0A0A0A]/95 backdrop-blur-xl border border-white/20 rounded-full px-4 py-2 shadow-[0_0_25px_rgba(255,255,255,0.1)] max-w-xs mx-auto">
                <div className="flex items-center gap-2">
                  <GripHorizontal className="w-4 h-4 text-white/30" />
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                      isMicListening
                        ? 'bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.85)] animate-pulse'
                        : 'bg-black text-white border border-white/30 hover:bg-white/10'
                    }`}
                  >
                    {isMicListening ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5 text-white/40" />}
                  </button>
                  <span className="text-xs font-mono text-white/80">Voice Standby</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIsCommandBarMinimized(false)}
                    className="p-1 text-white/40 hover:text-white"
                    title="Expand Command Bar"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleInputBar(false)}
                    className="p-1 text-white/40 hover:text-white"
                    title="Hide Input Bar completely (Ctrl+I or H to toggle)"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full flex flex-col">
                {/* Attached Image Thumbnail Preview Card */}
                {selectedPromptImage && (
                  <div className="mb-2 flex items-center justify-between gap-3 p-2 bg-[#0A0A0A]/95 border border-white/30 rounded-xl backdrop-blur-xl shadow-[0_0_20px_rgba(255,255,255,0.1)] animate-in fade-in slide-in-from-bottom-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={selectedPromptImage}
                        alt="Prompt frame preview"
                        className="w-10 h-10 object-cover rounded-lg border border-white/30 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono text-white font-bold truncate flex items-center gap-1.5">
                          <Sparkles className="w-3 h-3 text-white" />
                          Tactical Image Ready for Analysis
                        </p>
                        <p className="text-[10px] font-mono text-white/60 truncate">
                          {promptImageName || 'tactical_snapshot.jpg'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleExecuteCommand('Analyze this tactical frame in detail for Sir.')}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-200 text-black font-mono font-bold text-[10px] uppercase tracking-wider transition cursor-pointer"
                      >
                        Analyze Now
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPromptImage(null);
                          setPromptImageName(null);
                        }}
                        className="p-1 text-white/40 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
                        title="Remove attached image"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Hidden File Input for Image Selection */}
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleImageFileSelect(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />

                <form
                  onSubmit={handleSubmit}
                  onPaste={handlePasteImage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(true);
                  }}
                  onDragLeave={() => setIsDraggingImage(false)}
                  onDrop={handleDropImage}
                  className={`relative flex items-center bg-[#070707]/95 border ${
                    isDraggingImage
                      ? 'border-white shadow-[0_0_40px_rgba(255,255,255,0.4)]'
                      : 'border-white/20 hover:border-white/50'
                  } rounded-2xl p-1.5 shadow-[0_0_35px_rgba(0,0,0,0.8)] transition-all focus-within:border-white focus-within:shadow-[0_0_35px_rgba(255,255,255,0.18)] backdrop-blur-2xl`}
                >
                  {/* Top Cypher Glowing Edge when active */}
                  {isMicListening && (
                    <div className="absolute -top-[1px] inset-x-4 h-[2px] bg-white shadow-[0_0_15px_rgba(255,255,255,0.9)] animate-pulse rounded-full" />
                  )}

                  {/* [ ⊞ SUBSYSTEMS ] LAUNCHER BUTTON */}
                  <button
                    type="button"
                    onClick={() => {
                      audioEarcons.playConfirmationChime();
                      setIsSubsystemsPanelOpen(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white text-white hover:text-black border border-white/15 hover:border-white flex items-center gap-1.5 text-xs font-mono font-bold tracking-wider transition-all shadow-sm active:scale-95 shrink-0 cursor-pointer"
                    title="Open CYPHER Left Subsystems Drawer"
                  >
                    <LayoutGrid className="w-3.5 h-3.5 text-white group-hover:text-black" />
                    <span className="hidden sm:inline">SUBSYSTEMS</span>
                  </button>

                  {/* [ ✋ GESTURE ] OPTICAL TRACKING TOGGLE BUTTON */}
                  <button
                    type="button"
                    onClick={handleToggleGestures}
                    className={`ml-1.5 px-2.5 py-2 rounded-xl border flex items-center gap-1.5 text-xs font-mono font-bold transition-all shrink-0 cursor-pointer ${
                      isGestureActive
                        ? 'bg-white/20 text-white border-white/60 shadow-[0_0_12px_rgba(255,255,255,0.3)]'
                        : 'bg-white/5 text-white/50 hover:text-white border-white/10 hover:bg-white/10'
                    }`}
                    title="Toggle Webcam Hand & Finger Gesture Control"
                  >
                    <Hand className={`w-3.5 h-3.5 ${isGestureActive ? 'text-white' : ''}`} />
                    <span className="hidden sm:inline">{isGestureActive ? 'GESTURE ON' : 'GESTURE'}</span>
                  </button>

                  {/* [ 🎯 TRACK ] OSINT & FIND MY QUICK LAUNCH */}
                  <button
                    type="button"
                    onClick={() => {
                      audioEarcons.playConfirmationChime();
                      onTabChange(activeTab === 'tracker' ? 'home' : 'tracker');
                    }}
                    className={`ml-1.5 px-2.5 py-2 rounded-xl border flex items-center gap-1.5 text-xs font-mono font-bold transition-all shrink-0 cursor-pointer ${
                      activeTab === 'tracker'
                        ? 'bg-white/25 text-white border-white/70 shadow-[0_0_12px_rgba(255,255,255,0.4)]'
                        : 'bg-white/5 text-white/60 hover:text-white border-white/10 hover:border-white/30'
                    }`}
                    title="Launch OSINT Person & Find My Locator"
                  >
                    <Crosshair className="w-3.5 h-3.5 text-white" />
                    <span className="hidden sm:inline">TRACK</span>
                  </button>

                  {/* [ 🖼️ IMAGE ] INPUT IMAGE BUTTON */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`ml-1.5 w-9 h-9 rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer border ${
                      selectedPromptImage
                        ? 'bg-white/20 border-white text-white shadow-[0_0_12px_rgba(255,255,255,0.3)]'
                        : 'bg-white/5 hover:bg-white/10 text-white/60 hover:text-white border-white/10'
                    }`}
                    title="Attach or upload image for AI vision analysis (drag/paste supported)"
                  >
                    <ImageIcon className="w-4 h-4" />
                  </button>

                  {/* [ 🎙️ MIC ] CYPHER VOICE BUTTON */}
                  <button
                    type="button"
                    id="btn-input-mic"
                    onClick={handleToggleMic}
                    className={`ml-1.5 w-9 h-9 rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                      isMicListening
                        ? 'bg-white text-black shadow-[0_0_18px_rgba(255,255,255,0.9)] animate-pulse'
                        : 'bg-black text-white hover:bg-white/15 border border-white/30'
                    }`}
                    title={isMicListening ? 'Cypher listening • Click to stop' : 'Click or say "Cypher"'}
                  >
                    {isMicListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4 text-white/40" />}
                  </button>

                  {/* Main Search / Command Input */}
                  <input
                    type="text"
                    id="txt-main-command-input"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={
                      selectedPromptImage
                        ? 'Ask question about this image for Sir (or press Send)...'
                        : 'Ask CYPHER, attach an image, say "Hey Cypher...", or order a command...'
                    }
                    className="flex-1 bg-transparent px-3 py-2 text-xs md:text-sm text-white placeholder-white/40 focus:outline-none font-mono tracking-wide"
                  />

                  {/* SEND > Action Button */}
                  <button
                    type="submit"
                    id="btn-main-send"
                    disabled={!inputText.trim() && !selectedPromptImage}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-200 text-black border border-white disabled:opacity-20 disabled:pointer-events-none font-mono font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm active:scale-95 shrink-0 cursor-pointer"
                  >
                    <span>SEND</span>
                    <Send className="w-3 h-3" />
                  </button>

                  {/* Minimize Command Bar Button */}
                  <button
                    type="button"
                    onClick={() => setIsCommandBarMinimized(true)}
                    className="ml-1 p-2 text-white/30 hover:text-white/80 transition-colors cursor-pointer"
                    title="Minimize Command Bar to pill"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                  </button>

                  {/* Hide Command Bar Completely Button */}
                  <button
                    type="button"
                    onClick={() => handleToggleInputBar(false)}
                    className="p-2 text-white/30 hover:text-white transition-colors cursor-pointer"
                    title="Hide Input Bar completely (Ctrl+I or H to toggle)"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        )}

        {/* Discreet Floating Input Bar Restore Pill (When Input Bar is Hidden) */}
        <AnimatePresence>
          {!isInputBarVisible && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 pointer-events-auto flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => handleToggleInputBar(true)}
                className="px-3.5 py-1.5 rounded-full bg-[#070707]/85 hover:bg-[#151515] border border-white/20 hover:border-white text-white/60 hover:text-white backdrop-blur-2xl text-xs font-mono flex items-center gap-2 transition-all shadow-[0_0_25px_rgba(0,0,0,0.9)] cursor-pointer active:scale-95 group"
                title="Show Command Input Bar (Shortcut: Ctrl+I or H)"
              >
                <Terminal className="w-3.5 h-3.5 text-white/70 group-hover:text-white" />
                <span className="tracking-wide text-[11px]">SHOW INPUT BAR</span>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white/50 group-hover:text-white border border-white/15">Ctrl+I</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Lively Wallpaper Now-Playing Desktop Pill */}
        {livelyTrack && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-3 right-3 z-30 pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/80 backdrop-blur-md border border-white/15 text-white font-mono text-xs shadow-lg"
          >
            {livelyTrack.thumbnail ? (
              <img src={livelyTrack.thumbnail} alt="album art" className="w-5 h-5 rounded object-cover border border-white/20" />
            ) : (
              <Music className="w-3.5 h-3.5 text-white animate-pulse" />
            )}
            <div className="flex flex-col max-w-[180px] truncate">
              <span className="text-[11px] font-bold text-white truncate">{livelyTrack.title}</span>
              <span className="text-[9px] text-white/50 truncate">{livelyTrack.artist}</span>
            </div>
          </motion.div>
        )}
      </section>

      {/* 6. OPTIONAL RIGHT SIDEBAR (Only shown if explicitly toggled on) */}
      {isRightSidebarOpen && (
        <RightSidebar
          isCameraActive={isCameraActive}
          onToggleCamera={onToggleCamera}
          isOpen={isRightSidebarOpen}
          onToggleOpen={() => setIsRightSidebarOpen(!isRightSidebarOpen)}
        />
      )}
    </div>
  );
};
