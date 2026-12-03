/**
 * @file vision_screen.tsx
 * @description Computer Vision, Real-Time Hand Landmark Tracking & Gesture Learning Studio for CYPHER.
 * 
 * Features:
 * - Live Hand & Finger Landmark Canvas Overlay: Displays tracked finger positions (Thumb, Index, Middle, Ring, Pinky), wrist, and palm.
 * - Air-Pinch Zoom & Gesture Heuristics (Open Palm, Closed Fist, Pointing, Two Fingers, Three Fingers).
 * - Teachable Gesture Studio: Train custom hand gestures, record finger signatures, and bind them to voice/action directives.
 * - Strict Privacy & Safety Guardrails.
 */

import React, { useEffect, useRef, useState } from 'react';
import { AppSettings, DetectedObject, GestureResult, LearnedGesture } from '../types';
import {
  Camera,
  CameraOff,
  Eye,
  Hand,
  Octagon,
  Radio,
  ShieldCheck,
  Sparkles,
  Plus,
  Trash2,
  Play,
  Zap,
} from 'lucide-react';
import { cameraService } from '../services/camera_service';
import { gestureService } from '../services/gesture_service';
import { objectRecognitionService } from '../services/object_recognition_service';
import { stopManager } from '../services/stop_manager';

interface VisionScreenProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onTriggerListening: () => void;
}

export const VisionScreen: React.FC<VisionScreenProps> = ({
  settings,
  onTriggerListening,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [currentGesture, setCurrentGesture] = useState<GestureResult>({
    gesture: 'none',
    confidence: 0,
    description: 'No hand detected.',
    landmarks: [],
  });
  const [detectedObjects, setDetectedObjects] = useState<DetectedObject[]>([]);
  const [objectDescription, setObjectDescription] = useState<string>('Camera inactive.');
  const [learnedGestures, setLearnedGestures] = useState<LearnedGesture[]>([]);

  // Training state
  const [isTrainingOpen, setIsTrainingOpen] = useState(false);
  const [trainName, setTrainName] = useState('');
  const [trainDesc, setTrainDesc] = useState('');
  const [trainAction, setTrainAction] = useState('');
  const [trainSuccessMsg, setTrainSuccessMsg] = useState<string | null>(null);

  // Load learned gestures
  useEffect(() => {
    setLearnedGestures(gestureService.getLearnedGestures());
  }, []);

  // Camera stream subscription
  useEffect(() => {
    const unsub = cameraService.subscribe((active, stream) => {
      setIsCameraActive(active);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        if (active) {
          videoRef.current.play().catch((err) => console.warn('Video playback notice', err));
        }
      }

      if (active && videoRef.current) {
        if (settings.gestureControlEnabled) {
          gestureService.startAnalysis(videoRef.current, true);
        }
        if (settings.objectRecognitionEnabled) {
          objectRecognitionService.startRecognition(videoRef.current, true);
        }
      } else {
        gestureService.stopAnalysis();
        objectRecognitionService.stopRecognition();
      }
    });

    return () => unsub();
  }, [settings.gestureControlEnabled, settings.objectRecognitionEnabled]);

  // Set gesture callbacks and subscription
  useEffect(() => {
    gestureService.setCallbacks({
      onOpenPalm: () => {
        onTriggerListening();
      },
      onClosedFist: () => {
        stopManager.triggerStop('Gesture: Closed Fist');
      },
      onCustomGesture: (g) => {
        if (g.actionCommand) {
          // Trigger recognized custom gesture
          console.log(`[VisionScreen] Custom gesture triggered: ${g.name} -> ${g.actionCommand}`);
        }
      },
    });

    const unsubGesture = gestureService.subscribe((res) => {
      setCurrentGesture(res);
      drawLandmarksOverlay(res);
    });

    const unsubObjects = objectRecognitionService.subscribe((objs, desc) => {
      setDetectedObjects(objs);
      setObjectDescription(desc);
    });

    return () => {
      unsubGesture();
      unsubObjects();
    };
  }, [onTriggerListening]);

  // Render hand landmark skeleton over canvas
  const drawLandmarksOverlay = (gesture: GestureResult) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!gesture.landmarks || gesture.landmarks.length === 0) return;

    const w = canvas.width;
    const h = canvas.height;

    // Landmarks: [0: wrist, 1: palm, 2: thumb, 3: index, 4: middle, 5: ring, 6: pinky]
    const wrist = gesture.landmarks[0];
    const palm = gesture.landmarks[1];

    // Connect wrist to palm
    if (wrist && palm) {
      ctx.beginPath();
      ctx.moveTo((1 - wrist.x) * w, wrist.y * h); // mirror X for camera display
      ctx.lineTo((1 - palm.x) * w, palm.y * h);
      ctx.strokeStyle = 'rgba(255, 99, 33, 0.6)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Connect palm to each fingertip
    for (let i = 2; i < gesture.landmarks.length; i++) {
      const tip = gesture.landmarks[i];
      if (palm && tip) {
        ctx.beginPath();
        ctx.moveTo((1 - palm.x) * w, palm.y * h);
        ctx.lineTo((1 - tip.x) * w, tip.y * h);
        ctx.strokeStyle = 'rgba(255, 99, 33, 0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Connect thumb to index if pinching
    if (gesture.isPinching && gesture.landmarks[2] && gesture.landmarks[3]) {
      const thumb = gesture.landmarks[2];
      const index = gesture.landmarks[3];
      ctx.beginPath();
      ctx.moveTo((1 - thumb.x) * w, thumb.y * h);
      ctx.lineTo((1 - index.x) * w, index.y * h);
      ctx.strokeStyle = '#00FFFF';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Draw landmark joint points
    gesture.landmarks.forEach((lm, idx) => {
      const x = (1 - lm.x) * w;
      const y = lm.y * h;

      ctx.beginPath();
      ctx.arc(x, y, idx <= 1 ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = idx <= 1 ? '#FF6321' : idx === 3 ? '#FF9A6C' : '#FFFFFF';
      ctx.shadowColor = '#FF6321';
      ctx.shadowBlur = 10;
      ctx.fill();

      // Label fingertips
      if (lm.name && idx >= 2) {
        ctx.font = '10px monospace';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillText(lm.name, x + 8, y - 4);
      }
    });
  };

  const handleStartCamera = async () => {
    setCameraError(null);
    const res = await cameraService.startCamera();
    if (!res.success) {
      setCameraError(res.error || 'Failed to start camera.');
    }
  };

  const handleStopCamera = () => {
    cameraService.stopCamera('User clicked Turn Off');
  };

  const handleEmergencyStop = () => {
    stopManager.triggerStop('Vision Screen Stop Button');
  };

  const handleTrainSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trainName.trim()) return;

    const trained = gestureService.trainNewGesture(trainName, trainDesc, trainAction);
    if (trained) {
      setLearnedGestures(gestureService.getLearnedGestures());
      setTrainSuccessMsg(`Trained gesture "${trained.name}" successfully!`);
      setTrainName('');
      setTrainDesc('');
      setTrainAction('');
      setTimeout(() => setTrainSuccessMsg(null), 4000);
      setIsTrainingOpen(false);
    }
  };

  const handleDeleteLearned = (id: string) => {
    gestureService.deleteLearnedGesture(id);
    setLearnedGestures(gestureService.getLearnedGestures());
  };

  return (
    <div id="vision-screen-root" className="flex-1 flex flex-col p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6 overflow-y-auto font-mono select-none">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0A0A0A]/90 p-5 rounded-2xl border border-[#FF6321]/20 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.8)]">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-mono font-bold uppercase tracking-widest text-white flex items-center gap-2">
              <Hand className="w-4 h-4 text-[#FF6321]" />
              Hand & Finger Tracking Studio
            </h2>
            {isCameraActive ? (
              <span className="flex items-center gap-1.5 text-[10px] font-mono px-3 py-1 rounded-full bg-[#FF6321]/15 text-[#FF6321] border border-[#FF6321]/40 animate-pulse shadow-[0_0_10px_rgba(255,99,33,0.2)]">
                <Radio className="w-3 h-3" />
                OPTICAL TRACKING ACTIVE
              </span>
            ) : (
              <span className="text-[10px] font-mono px-3 py-1 rounded-full bg-white/[0.03] text-white/40 border border-white/5">
                CAMERA INACTIVE
              </span>
            )}
          </div>
          <p className="text-xs text-white/50 font-sans mt-1">
            Real-time finger skeleton tracking and teachable gesture recognition. Steer and air-zoom the 3D Milky Way matrix.
          </p>
        </div>

        {/* Primary Controls */}
        <div className="flex items-center gap-3">
          {isCameraActive ? (
            <button
              id="btn-turn-camera-off"
              onClick={handleStopCamera}
              className="px-4 py-2 rounded-xl bg-[#FF6321] hover:bg-[#ff7539] text-black font-mono text-xs uppercase tracking-wider font-semibold shadow-[0_0_20px_rgba(255,99,33,0.3)] flex items-center gap-2 transition-all active:scale-95"
            >
              <CameraOff className="w-4 h-4" />
              Turn Camera Off
            </button>
          ) : (
            <button
              id="btn-turn-camera-on"
              onClick={handleStartCamera}
              className="px-4 py-2 rounded-xl bg-[#FF6321] hover:bg-[#ff7539] text-black font-mono text-xs uppercase tracking-wider font-bold shadow-[0_0_20px_rgba(255,99,33,0.4)] flex items-center gap-2 transition-all active:scale-95"
            >
              <Camera className="w-4 h-4" />
              Turn Camera On
            </button>
          )}

          <button
            id="btn-vision-stop"
            onClick={handleEmergencyStop}
            className="px-4 py-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 font-mono text-xs uppercase tracking-widest font-bold shadow-[0_0_15px_rgba(239,68,68,0.2)] border border-red-500/50 flex items-center gap-1.5 transition-all active:scale-95 group"
            title="Emergency Stop"
          >
            <Octagon className="w-4 h-4 fill-red-500/20 group-hover:scale-110 transition-transform" />
            <span>STOP</span>
          </button>
        </div>
      </div>

      {trainSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{trainSuccessMsg}</span>
        </div>
      )}

      {cameraError && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300 text-xs font-mono">
          {cameraError}
        </div>
      )}

      {/* Main Vision Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Video Canvas Feed & Real-Time Landmark Overlay */}
        <div className="lg:col-span-2 flex flex-col bg-[#050505] rounded-2xl border border-[#FF6321]/20 overflow-hidden shadow-2xl relative min-h-[420px]">
          {/* Active indicator overlay */}
          {isCameraActive && (
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/80 border border-[#FF6321]/50 backdrop-blur-md text-[10px] font-mono text-[#FF6321] shadow-[0_0_15px_rgba(255,99,33,0.3)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF6321] animate-ping" />
              LIVE FINGER SKELETON TRACKING
            </div>
          )}

          {/* Video Stream & Landmark Canvas */}
          <div className="flex-1 relative flex items-center justify-center bg-black min-h-[350px]">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover transform -scale-x-100 ${isCameraActive ? 'block' : 'hidden'}`}
            />

            <canvas
              ref={canvasRef}
              width={640}
              height={480}
              className={`absolute inset-0 w-full h-full pointer-events-none z-10 ${isCameraActive ? 'block' : 'hidden'}`}
            />

            {!isCameraActive && (
              <div className="flex flex-col items-center justify-center p-8 text-center text-white/40 space-y-3">
                <div className="w-16 h-16 rounded-full bg-white/[0.03] border border-white/5 flex items-center justify-center">
                  <CameraOff className="w-7 h-7 text-white/30" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-mono text-white/70">Camera is strictly disabled</p>
                  <p className="text-xs text-white/40 max-w-sm">
                    Vision features run locally in memory. Click &apos;Turn Camera On&apos; above to enable real-time hand & finger tracking and air gestures.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Stream Status */}
          {isCameraActive && (
            <div className="p-3 bg-[#0A0A0A] border-t border-[#FF6321]/20 flex items-center justify-between text-xs font-mono text-white/60">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#FF6321]" />
                <span className="text-white/90">
                  {currentGesture.description || objectDescription}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-white/40">
                <span>Fingers: {currentGesture.fingersExtendedCount ?? 0}</span>
                <span>Pinch: {Math.round((1 - (currentGesture.pinchDistance ?? 0.5)) * 100)}%</span>
                <span className="text-[#FF6321]">Local CV Matrix</span>
              </div>
            </div>
          )}
        </div>

        {/* Right HUD: Gesture Guide & Gesture Learning Studio */}
        <div className="space-y-4 flex flex-col">
          {/* Current Gesture Telemetry Card */}
          <div className="p-5 rounded-2xl bg-[#0A0A0A]/90 border border-[#FF6321]/25 shadow-[0_8px_32px_rgba(0,0,0,0.8)] space-y-3">
            <div className="flex items-center justify-between border-b border-[#FF6321]/15 pb-2">
              <div className="flex items-center gap-2">
                <Hand className="w-4 h-4 text-[#FF6321]" />
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-white/90">
                  Tracking Telemetry
                </h3>
              </div>
              <span className="text-[10px] font-mono text-[#FF6321] font-semibold">
                {isCameraActive ? 'ONLINE' : 'STANDBY'}
              </span>
            </div>

            {/* Current Active Gesture */}
            <div className="p-3 rounded-xl bg-black border border-[#FF6321]/20 space-y-1">
              <div className="text-[10px] text-white/40 uppercase">Detected Pose / Gesture:</div>
              <div className="text-sm font-bold text-[#FF6321]">
                {currentGesture.description}
              </div>
              {currentGesture.confidence > 0 && (
                <div className="flex items-center justify-between text-[10px] text-white/40 pt-1">
                  <span>Confidence: {Math.round(currentGesture.confidence * 100)}%</span>
                  <span>Fingers Extended: {currentGesture.fingersExtendedCount ?? 0} / 5</span>
                </div>
              )}
            </div>

            {/* Live Finger States */}
            <div className="grid grid-cols-5 gap-1 text-center text-[9px] pt-1">
              {['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'].map((fName, idx) => {
                const isExtended = currentGesture.fingersExtended?.[idx] ?? false;
                return (
                  <div
                    key={fName}
                    className={`p-1.5 rounded border transition-all ${
                      isExtended
                        ? 'bg-[#FF6321]/20 border-[#FF6321] text-[#FF6321] font-bold shadow-[0_0_8px_rgba(255,99,33,0.3)]'
                        : 'bg-white/[0.02] border-white/5 text-white/30'
                    }`}
                  >
                    <div>{fName}</div>
                    <div className="text-[8px] mt-0.5">{isExtended ? 'UP' : 'DOWN'}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Teachable Gesture Learning Matrix */}
          <div className="p-5 rounded-2xl bg-[#0A0A0A]/90 border border-[#FF6321]/25 shadow-[0_8px_32px_rgba(0,0,0,0.8)] space-y-3 flex-1">
            <div className="flex items-center justify-between border-b border-[#FF6321]/15 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FF6321]" />
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-white/90">
                  Learned Gestures
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTrainingOpen(!isTrainingOpen)}
                className="px-2 py-1 rounded-lg bg-[#FF6321]/20 hover:bg-[#FF6321] hover:text-black text-[#FF6321] border border-[#FF6321]/40 text-[10px] font-bold flex items-center gap-1 transition-all"
              >
                <Plus className="w-3 h-3" />
                Train Gesture
              </button>
            </div>

            {/* Train New Gesture Drawer */}
            {isTrainingOpen && (
              <form onSubmit={handleTrainSubmit} className="p-3 rounded-xl bg-black border border-[#FF6321]/30 space-y-2">
                <div className="text-[10px] text-[#FF6321] font-bold uppercase">
                  Record Current Hand Pose ({currentGesture.fingersExtendedCount ?? 0} fingers)
                </div>
                <input
                  type="text"
                  placeholder="Gesture Name (e.g. Precision Point)"
                  value={trainName}
                  onChange={(e) => setTrainName(e.target.value)}
                  className="w-full bg-[#111] border border-[#FF6321]/30 rounded px-2 py-1 text-xs text-white placeholder-white/30 focus:outline-none focus:border-[#FF6321]"
                  required
                />
                <input
                  type="text"
                  placeholder="Description / Purpose"
                  value={trainDesc}
                  onChange={(e) => setTrainDesc(e.target.value)}
                  className="w-full bg-[#111] border border-[#FF6321]/30 rounded px-2 py-1 text-xs text-white placeholder-white/30 focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Action Command (e.g. system status)"
                  value={trainAction}
                  onChange={(e) => setTrainAction(e.target.value)}
                  className="w-full bg-[#111] border border-[#FF6321]/30 rounded px-2 py-1 text-xs text-white placeholder-white/30 focus:outline-none"
                />
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsTrainingOpen(false)}
                    className="px-2.5 py-1 text-[10px] text-white/50 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded bg-[#FF6321] text-black text-[10px] font-bold uppercase hover:bg-[#ff7539]"
                  >
                    Save & Train
                  </button>
                </div>
              </form>
            )}

            {/* Learned Gestures List */}
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {learnedGestures.map((g) => (
                <div
                  key={g.id}
                  className="p-2 rounded-xl bg-white/[0.02] border border-white/5 hover:border-[#FF6321]/30 flex items-center justify-between group transition-all"
                >
                  <div className="space-y-0.5">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Zap className="w-3 h-3 text-[#FF6321]" />
                      <span>{g.name}</span>
                    </div>
                    <div className="text-[9px] text-white/40">{g.description}</div>
                    {g.actionCommand && (
                      <div className="text-[9px] text-[#FF6321]">Directive: {g.actionCommand}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteLearned(g.id)}
                    className="p-1 rounded text-white/20 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Delete Gesture"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
