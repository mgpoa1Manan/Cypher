/**
 * @file App.tsx
 * @description Main Desktop Shell and State Coordinator for CYPHER Assistant.
 */

import React, { useEffect, useState } from 'react';
import { AppSettings, AssistantState, ChatMessage, ConfirmationRequest, ScreenTab } from './types';
import { appSettingsManager } from './config/app_settings';
import { HomeScreen } from './ui/home_screen';
import { TitleBar } from './ui/titlebar';
import { ConfirmationModal } from './ui/confirmation_modal';
import { stopManager } from './services/stop_manager';
import { voiceInputService } from './services/voice_input_service';
import { speechService } from './services/speech_service';
import { cameraService } from './services/camera_service';
import { activityLogger } from './services/activity_logger';

export function App() {
  const [activeTab, setActiveTab] = useState<ScreenTab>('home');
  const [assistantState, setAssistantState] = useState<AssistantState>('idle');
  const [settings, setSettings] = useState<AppSettings>(() => appSettingsManager.getSettings());
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg_welcome',
      sender: 'cypher',
      text: 'Good day. I am CYPHER, your personal AI desktop assistant and GOD\'S EYE intelligence matrix. All systems operational. How may I assist you?',
      timestamp: Date.now(),
    },
  ]);
  const [confirmationRequest, setConfirmationRequest] = useState<ConfirmationRequest | null>(null);
  const [audioVolume, setAudioVolume] = useState<number>(0);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);

  // Sync settings changes
  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    const updated = appSettingsManager.updateSettings(newSettings);
    setSettings({ ...updated });
  };

  // Add message
  const handleAddMessage = (msg: ChatMessage) => {
    setMessages((prev) => [...prev, msg]);
  };

  // Clear conversation history
  const handleClearHistory = () => {
    setMessages([]);
    activityLogger.log('Conversation history cleared by user.', 'system', 'info');
  };

  // Toggle Camera
  const handleToggleCamera = async () => {
    if (isCameraActive) {
      cameraService.stopCamera('User toggle in Cockpit');
      setIsCameraActive(false);
      activityLogger.log('Camera deactivated.', 'camera', 'info');
    } else {
      const res = await cameraService.startCamera();
      if (res.success) {
        setIsCameraActive(true);
        activityLogger.log('Camera activated for vision detection.', 'camera', 'info');
      }
    }
  };

  // Subscribe to system services on mount
  useEffect(() => {
    // 1. Stop manager hook
    const unregStop = stopManager.registerStopCallback((reason) => {
      setAssistantState('stopped');
      setAudioVolume(0);
      setConfirmationRequest(null);
    });

    // 2. Camera status hook
    const unregCamera = cameraService.subscribe((active) => {
      setIsCameraActive(active);
      if (active) {
        setAssistantState((prev) => (prev === 'idle' ? 'camera_active' : prev));
      } else {
        setAssistantState((prev) => (prev === 'camera_active' ? 'idle' : prev));
      }
    });

    // 3. Audio volume visualizer hook (Mic input + Speech synthesis output)
    const unregVolume = voiceInputService.subscribeVolume((vol) => {
      setAudioVolume(vol);
    });

    const unregSpeechVolume = speechService.subscribeVolume((vol) => {
      setAudioVolume(vol);
    });

    // 4. Global keyboard shortcuts: Escape for STOP
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopManager.triggerStop('Keyboard Shortcut: Escape');
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      unregStop();
      unregCamera();
      unregVolume();
      unregSpeechVolume();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const [isTitleBarOpen, setIsTitleBarOpen] = useState(false);

  return (
    <div
      id="cypher-app-root"
      className={`flex flex-col h-screen w-screen bg-[#000000] text-gray-200 select-none overflow-hidden font-mono relative ${
        settings.highContrastMode ? 'contrast-125' : ''
      }`}
    >
      {/* Top Frame Titlebar (Hidden by default to keep UI pure; toggleable on demand) */}
      {isTitleBarOpen ? (
        <TitleBar onNavigateTab={setActiveTab} onClose={() => setIsTitleBarOpen(false)} />
      ) : (
        <div className="absolute top-0 inset-x-0 h-1.5 z-40 group flex justify-center pointer-events-auto">
          <button
            type="button"
            onClick={() => setIsTitleBarOpen(true)}
            className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/80 hover:bg-white text-white/50 hover:text-black border-b border-x border-white/20 hover:border-white rounded-b-md px-3 py-0.5 text-[9px] font-mono tracking-widest shadow-md flex items-center gap-1"
            title="Click to show System TitleBar"
          >
            <span>CYPHER OS</span>
            <span>▾</span>
          </button>
        </div>
      )}

      {/* Primary Workspace */}
      <main className="flex-1 flex flex-row overflow-hidden relative">
        <HomeScreen
          activeTab={activeTab}
          onTabChange={setActiveTab}
          state={assistantState}
          onStateChange={setAssistantState}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          messages={messages}
          onAddMessage={handleAddMessage}
          onRequestConfirmation={setConfirmationRequest}
          audioVolume={audioVolume}
          isCameraActive={isCameraActive}
          onToggleCamera={handleToggleCamera}
          onClearHistory={handleClearHistory}
        />
      </main>

      {/* Explicit User Confirmation Modal */}
      <ConfirmationModal
        request={confirmationRequest}
        onClose={() => setConfirmationRequest(null)}
      />
    </div>
  );
}

export default App;
