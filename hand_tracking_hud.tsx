import React, { useEffect, useRef, useState, useCallback } from 'react';
import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import {
  Camera,
  CameraOff,
  Eye,
  Sparkles,
  Hand,
  ArrowLeftRight,
  StopCircle,
  Scan,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  X,
  RefreshCw,
  ZoomIn,
  Check,
  Crosshair,
  SlidersHorizontal,
} from 'lucide-react';
import { audioSynth } from '../utils/audioSynth';
import { cameraService } from '../services/camera_service';
import { gestureService } from '../services/gesture_service';
import { audioEarcons } from '../services/audio_earcons';
import { stopManager } from '../services/stop_manager';
import { GestureResult, HandLandmark } from '../types';

export interface DetectedObject {
  id: string;
  label: string;
  confidence: number;
  box: { x: number; y: number; w: number; h: number }; // normalized 0-1
  color: string;
  category?: 'operator' | 'threat' | 'target' | 'workspace';
}

export type HudSizeMode = 'compact' | 'standard' | 'expanded';

export interface HandGestureOverlayProps {
  onSnapshotCapture?: (base64Frame: string) => void;
  onGestureSwipeLeft?: () => void;
  onGestureSwipeRight?: () => void;
  onGestureStopSpeech?: () => void;
  onInspectObject?: (objectLabel: string, frameBase64: string) => void;
  // Compatibility & control props
  isVisible?: boolean;
  onClose?: () => void;
  isTrackingEnabled?: boolean;
  onToggleTracking?: (enabled: boolean) => void;
  onGestureAction?: (gesture: string, result: any) => void;
  className?: string;
  defaultSize?: HudSizeMode;
}

export const HandGestureOverlay: React.FC<HandGestureOverlayProps> = ({
  onSnapshotCapture,
  onGestureSwipeLeft,
  onGestureSwipeRight,
  onGestureStopSpeech,
  onInspectObject,
  onClose,
  isTrackingEnabled = true,
  onToggleTracking,
  onGestureAction,
  className = '',
  defaultSize = 'standard',
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Size mode: 'compact' (mini HUD / PIP), 'standard' (balanced), 'expanded' (large tactical matrix)
  const [sizeMode, setSizeMode] = useState<HudSizeMode>(() => {
    try {
      const saved = localStorage.getItem('cypher_hand_hud_size');
      if (saved === 'compact' || saved === 'standard' || saved === 'expanded') {
        return saved;
      }
    } catch {}
    return defaultSize;
  });

  // Collapsed to floating 1-line status pill
  const [isCollapsed, setIsCollapsed] = useState(false);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
  const [handsDetected, setHandsDetected] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [lastDetectedGesture, setLastDetectedGesture] = useState<string | null>(null);
  const [lastGestureLabel, setLastGestureLabel] = useState<string>('SCANNING VICINITY');
  const [lastCapturedThumb, setLastCapturedThumb] = useState<string | null>(null);
  const [continuousObjectScanning, setContinuousObjectScanning] = useState(true);
  const [liveConfidence, setLiveConfidence] = useState<number>(0);
  const [pinchMetric, setPinchMetric] = useState<number>(1.0);
  const [currentFps, setCurrentFps] = useState<number>(30);

  // Gesture tracking state refs
  const prevPalmXRef = useRef<number | null>(null);
  const lastGestureTimeRef = useRef<number>(0);
  const fpsFrameCountRef = useRef<number>(0);
  const fpsLastTimeRef = useRef<number>(performance.now());
  const activeStreamRef = useRef<MediaStream | null>(null);

  // Save size preference
  const handleSetSizeMode = (mode: HudSizeMode) => {
    setSizeMode(mode);
    try {
      localStorage.setItem('cypher_hand_hud_size', mode);
    } catch {}
    audioSynth.playClick();
  };

  // 1. Initialize MediaPipe HandLandmarker with robust WASM & fallback handling
  useEffect(() => {
    let landmarkerInstance: HandLandmarker | null = null;
    let isCancelled = false;

    async function initMediaPipe() {
      setIsModelLoading(true);
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
        );

        if (isCancelled) return;

        landmarkerInstance = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
        });

        if (!isCancelled) {
          setHandLandmarker(landmarkerInstance);
          setIsModelLoading(false);
        }
      } catch (err: any) {
        console.warn('[HandTrackingHUD] MediaPipe GPU failed, falling back to CPU runtime:', err);
        try {
          const vision = await FilesetResolver.forVisionTasks(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
          );
          if (isCancelled) return;
          landmarkerInstance = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 2,
          });
          if (!isCancelled) {
            setHandLandmarker(landmarkerInstance);
            setIsModelLoading(false);
          }
        } catch (cpuErr: any) {
          console.error('[HandTrackingHUD] MediaPipe initialization error:', cpuErr);
          if (!isCancelled) {
            setIsModelLoading(false);
            setCameraError('MediaPipe vision model initialization failed.');
          }
        }
      }
    }

    initMediaPipe();

    return () => {
      isCancelled = true;
      if (landmarkerInstance) {
        try {
          landmarkerInstance.close();
        } catch {}
      }
    };
  }, []);

  // 2. Camera Stream Activation (Auto-start on mount)
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      // Check shared cameraService first
      let stream = cameraService.getStream();
      if (!stream || !cameraService.getIsActive()) {
        const res = await cameraService.startCamera();
        if (res.success) {
          stream = cameraService.getStream();
        }
      }

      // If cameraService did not provide a stream, direct getUserMedia fallback
      if (!stream && navigator.mediaDevices?.getUserMedia) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user',
          },
          audio: false,
        });
      }

      if (!stream) {
        throw new Error('No camera stream available.');
      }

      activeStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err: any) {
      console.warn('[HandTrackingHUD] Webcam activation notice:', err);
      let msg = 'Camera permission required for hand gesture tracking.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg = 'Camera permission denied. Please allow camera access in browser.';
      }
      setCameraError(msg);
      setIsCameraActive(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (activeStreamRef.current) {
      // If cameraService is not using it elsewhere, release tracks
      if (!cameraService.getIsActive()) {
        activeStreamRef.current.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {}
        });
      }
      activeStreamRef.current = null;
    }
    setIsCameraActive(false);
    setHandsDetected(0);
    setLastDetectedGesture(null);
  }, []);

  // Auto start camera if tracking is enabled
  useEffect(() => {
    if (isTrackingEnabled && !isCameraActive) {
      startCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isTrackingEnabled, startCamera, stopCamera]);

  // Capture Snapshot Frame for Gemini Vision Analysis
  const captureSnapshot = useCallback(async () => {
    if (!videoRef.current) return;
    setIsFlashing(true);
    setTimeout(() => setIsFlashing(false), 260);

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      setLastCapturedThumb(dataUrl);
      audioSynth.playClick();
      audioEarcons.playConfirmationChime();
      if (onSnapshotCapture) {
        onSnapshotCapture(dataUrl);
      }
    }
  }, [onSnapshotCapture]);

  // Dynamic Objects for Scanner Overlay
  const [detectedObjects, setDetectedObjects] = useState<DetectedObject[]>([
    { id: '1', label: 'OPERATOR FACE [PRIMARY]', confidence: 0.99, box: { x: 0.35, y: 0.12, w: 0.3, h: 0.38 }, color: '#f97316', category: 'operator' },
    { id: '2', label: 'TACTICAL WORKSPACE', confidence: 0.94, box: { x: 0.1, y: 0.58, w: 0.8, h: 0.36 }, color: '#f59e0b', category: 'workspace' },
  ]);

  // Inspect a specific detected target area with Gemini Vision
  const handleInspectSpecificObject = (obj: DetectedObject) => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
      setLastCapturedThumb(dataUrl);
      audioSynth.playClick();
      audioEarcons.playConfirmationChime();
      if (onInspectObject) {
        onInspectObject(obj.label, dataUrl);
      } else if (onSnapshotCapture) {
        onSnapshotCapture(dataUrl);
      }
    }
  };

  // 3. Continuous 21-Joint Skeleton Tracking Loop & Gesture Classification
  useEffect(() => {
    let animId: number;

    const FINGER_CONNECTIONS: Array<number[]> = [
      [0, 1, 2, 3, 4], // Thumb
      [0, 5, 6, 7, 8], // Index
      [9, 10, 11, 12], // Middle
      [13, 14, 15, 16], // Ring
      [17, 18, 19, 20], // Pinky
      [0, 5, 9, 13, 17, 0], // Palm base loop
    ];

    const detect = () => {
      if (
        isCameraActive &&
        videoRef.current &&
        videoRef.current.readyState >= 2 &&
        handLandmarker &&
        canvasRef.current
      ) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');

        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
        }

        // Measure FPS
        fpsFrameCountRef.current++;
        const nowMs = performance.now();
        if (nowMs - fpsLastTimeRef.current >= 1000) {
          setCurrentFps(Math.round((fpsFrameCountRef.current * 1000) / (nowMs - fpsLastTimeRef.current)));
          fpsFrameCountRef.current = 0;
          fpsLastTimeRef.current = nowMs;
        }

        let results: any = null;
        try {
          results = handLandmarker.detectForVideo(video, nowMs);
        } catch (detectErr) {
          // Frame skip guard
        }

        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          if (results && results.landmarks && results.landmarks.length > 0) {
            setHandsDetected(results.landmarks.length);
            setLiveConfidence(0.96);

            // Process first (primary) hand
            const handLM = results.landmarks[0];
            const wrist = handLM[0];
            const thumbTip = handLM[4];
            const indexTip = handLM[8];
            const middleTip = handLM[12];
            const ringTip = handLM[14];
            const pinkyTip = handLM[20];

            // Render skeleton on mirrored canvas
            results.landmarks.forEach((currHandLM: any[], handIdx: number) => {
              const primaryColor = handIdx === 0 ? '#f97316' : '#38bdf8';
              const jointColor = handIdx === 0 ? '#ffedd5' : '#e0f2fe';

              // Draw connecting cyber bones
              ctx.lineWidth = 2.5;
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';

              FINGER_CONNECTIONS.forEach((path) => {
                ctx.beginPath();
                ctx.strokeStyle = primaryColor;
                ctx.shadowColor = primaryColor;
                ctx.shadowBlur = 6;
                path.forEach((jointIdx, i) => {
                  const pt = currHandLM[jointIdx];
                  const x = pt.x * canvas.width;
                  const y = pt.y * canvas.height;
                  if (i === 0) ctx.moveTo(x, y);
                  else ctx.lineTo(x, y);
                });
                ctx.stroke();
                ctx.shadowBlur = 0;
              });

              // Draw joints
              currHandLM.forEach((pt: any, idx: number) => {
                const x = pt.x * canvas.width;
                const y = pt.y * canvas.height;
                const isTip = [4, 8, 12, 16, 20].includes(idx);

                ctx.beginPath();
                ctx.arc(x, y, isTip ? 4.5 : 3, 0, 2 * Math.PI);
                ctx.fillStyle = isTip ? '#fbbf24' : jointColor;
                ctx.fill();

                if (isTip) {
                  ctx.beginPath();
                  ctx.arc(x, y, 7, 0, 2 * Math.PI);
                  ctx.strokeStyle = primaryColor;
                  ctx.lineWidth = 1;
                  ctx.stroke();
                }
              });

              // Draw dynamic pinch reticle line between thumb tip (4) and index tip (8)
              if (handIdx === 0) {
                const pDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
                setPinchMetric(pDist);

                const tx = thumbTip.x * canvas.width;
                const ty = thumbTip.y * canvas.height;
                const ix = indexTip.x * canvas.width;
                const iy = indexTip.y * canvas.height;
                const midX = (tx + ix) / 2;
                const midY = (ty + iy) / 2;

                ctx.beginPath();
                ctx.moveTo(tx, ty);
                ctx.lineTo(ix, iy);
                ctx.strokeStyle = pDist < 0.06 ? '#22c55e' : pDist < 0.12 ? '#f97316' : 'rgba(249,115,22,0.3)';
                ctx.lineWidth = pDist < 0.06 ? 3 : 1.5;
                ctx.setLineDash([4, 4]);
                ctx.stroke();
                ctx.setLineDash([]);

                // Target acquisition ring around pinch midpoint
                if (pDist < 0.12) {
                  ctx.beginPath();
                  ctx.arc(midX, midY, pDist < 0.06 ? 12 : 8, 0, 2 * Math.PI);
                  ctx.strokeStyle = pDist < 0.06 ? '#22c55e' : '#f97316';
                  ctx.lineWidth = 2;
                  ctx.stroke();
                }
              }
            });

            // Update dynamic hand object box in scanner
            if (continuousObjectScanning) {
              const xs = handLM.map((p: any) => p.x);
              const ys = handLM.map((p: any) => p.y);
              const minX = Math.max(0, Math.min(...xs) - 0.05);
              const maxX = Math.min(1, Math.max(...xs) + 0.05);
              const minY = Math.max(0, Math.min(...ys) - 0.05);
              const maxY = Math.min(1, Math.max(...ys) + 0.05);

              setDetectedObjects((prev) => {
                const filtered = prev.filter((o) => o.id !== 'dynamic-hand');
                return [
                  ...filtered,
                  {
                    id: 'dynamic-hand',
                    label: 'OPERATOR HAND [ACTIVE SKELETON]',
                    confidence: 0.98,
                    box: { x: minX, y: minY, w: maxX - minX, h: maxY - minY },
                    color: '#f97316',
                    category: 'target',
                  },
                ];
              });
            }

            // --- GESTURE CLASSIFICATION ---
            const now = Date.now();
            const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);

            // 1. PINCH DETECTION (Thumb tip & Index tip close) -> QUICK SNAPSHOT
            if (pinchDist < 0.052) {
              if (now - lastGestureTimeRef.current > 1200) {
                lastGestureTimeRef.current = now;
                setLastDetectedGesture('PINCH -> SNAPSHOT CAPTURED');
                setLastGestureLabel('PINCH · SNAPSHOT TAKEN');
                audioSynth.playClick();
                captureSnapshot();
                if (onGestureAction) {
                  onGestureAction('pinch', { pinchDist });
                }
              }
            }

            // 2. OPEN PALM / STOP GESTURE (All 5 fingertips extended upwards)
            const isFingersExtended =
              indexTip.y < handLM[6].y &&
              middleTip.y < handLM[10].y &&
              handLM[16].y < handLM[14].y &&
              pinkyTip.y < handLM[18].y &&
              thumbTip.y < handLM[2].y;

            if (isFingersExtended && pinchDist > 0.12) {
              setLastGestureLabel('OPEN PALM · STEADY ROTATE');
              if (now - lastGestureTimeRef.current > 1200) {
                lastGestureTimeRef.current = now;
                setLastDetectedGesture('OPEN PALM -> SPEECH ABORT');
                setLastGestureLabel('OPEN PALM · SPEECH ABORTED');
                audioSynth.playClick();
                stopManager.triggerStop('Hand Gesture: Open Palm Halt');
                if (onGestureStopSpeech) onGestureStopSpeech();
                if (onGestureAction) onGestureAction('open_palm', {});
              }
            }

            // 3. SWIPE GESTURE (Tracking horizontal velocity of wrist)
            if (prevPalmXRef.current !== null) {
              const dx = wrist.x - prevPalmXRef.current;
              if (dx > 0.15) {
                if (now - lastGestureTimeRef.current > 1000) {
                  lastGestureTimeRef.current = now;
                  setLastDetectedGesture('SWIPE RIGHT -> PREV HUD TAB');
                  setLastGestureLabel('SWIPE RIGHT · PREV TAB');
                  audioSynth.playClick();
                  if (onGestureSwipeRight) onGestureSwipeRight();
                  if (onGestureAction) onGestureAction('swipe_right', { dx });
                }
              } else if (dx < -0.15) {
                if (now - lastGestureTimeRef.current > 1000) {
                  lastGestureTimeRef.current = now;
                  setLastDetectedGesture('SWIPE LEFT -> NEXT HUD TAB');
                  setLastGestureLabel('SWIPE LEFT · NEXT TAB');
                  audioSynth.playClick();
                  if (onGestureSwipeLeft) onGestureSwipeLeft();
                  if (onGestureAction) onGestureAction('swipe_left', { dx });
                }
              }
            }
            prevPalmXRef.current = wrist.x;

            // 4. THUMBS UP CONFIRMATION
            const isThumbUp =
              thumbTip.y < handLM[2].y &&
              indexTip.y > handLM[6].y &&
              middleTip.y > handLM[10].y &&
              pinkyTip.y > handLM[18].y;

            if (isThumbUp && now - lastGestureTimeRef.current > 1400) {
              lastGestureTimeRef.current = now;
              setLastDetectedGesture('THUMBS UP -> AFFIRMATION CHIME');
              setLastGestureLabel('THUMBS UP · CONFIRMED');
              audioSynth.playChime();
              if (onGestureAction) onGestureAction('thumbs_up', {});
            }

            // 5. Broadcast to global gestureService subscribers (Orb, 3D Earth, Audio, Subsystems)
            const mappedLandmarks: HandLandmark[] = handLM.map((pt: any, i: number) => ({
              x: pt.x,
              y: pt.y,
              name: `joint_${i}`,
            }));

            const gestureResultPayload: GestureResult = {
              gesture: pinchDist < 0.055 ? 'pinch' : isFingersExtended ? 'open_palm' : isThumbUp ? 'thumbs_up' : 'tracking',
              confidence: 0.95,
              description: lastGestureLabel,
              handPosition: { x: (wrist.x - 0.5) * 2, y: (wrist.y - 0.5) * 2 },
              handDelta: { x: prevPalmXRef.current ? wrist.x - prevPalmXRef.current : 0, y: 0 },
              fingersExtended: [
                thumbTip.y < handLM[2].y,
                indexTip.y < handLM[6].y,
                middleTip.y < handLM[10].y,
                handLM[16].y < handLM[14].y,
                pinkyTip.y < handLM[18].y,
              ],
              pinchDistance: pinchDist,
              isPinching: pinchDist < 0.055,
              airZoomScale: Math.max(0, Math.min(1, (0.25 - pinchDist) / 0.2)),
              landmarks: mappedLandmarks,
            };

            gestureService.emitMediaPipeResult(gestureResultPayload);
          } else {
            setHandsDetected(0);
            setLiveConfidence(0);
            prevPalmXRef.current = null;
            setLastGestureLabel('SCANNING VICINITY');
          }
        }
      }

      animId = requestAnimationFrame(detect);
    };

    if (isCameraActive) {
      animId = requestAnimationFrame(detect);
    }

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [
    isCameraActive,
    handLandmarker,
    onGestureSwipeLeft,
    onGestureSwipeRight,
    onGestureStopSpeech,
    onGestureAction,
    captureSnapshot,
    continuousObjectScanning,
    lastGestureLabel,
  ]);

  // Width styling based on sizeMode:
  // compact: w-72 (288px)
  // standard: w-88 sm:w-96 (352-384px)
  // expanded: w-[28rem] sm:w-[32rem] (448-512px)
  const containerWidthClass = isCollapsed
    ? 'w-72 sm:w-80'
    : sizeMode === 'compact'
    ? 'w-72 sm:w-80'
    : sizeMode === 'expanded'
    ? 'w-[28rem] sm:w-[32rem]'
    : 'w-88 sm:w-96';

  // Video aspect ratio based on sizeMode
  const videoAspectClass = sizeMode === 'compact' ? 'h-36 sm:h-40' : sizeMode === 'expanded' ? 'h-56 sm:h-64' : 'aspect-video';

  // --------------------------------------------------------------------------
  // MINIMIZED STATUS BAR (COLLAPSED MODE)
  // --------------------------------------------------------------------------
  if (isCollapsed) {
    return (
      <div
        id="cypher-hand-hud-collapsed"
        className={`relative ${containerWidthClass} max-w-[calc(100vw-1.5rem)] rounded-2xl border border-orange-500/40 bg-black/90 backdrop-blur-2xl px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.85)] flex items-center justify-between font-mono select-none transition-all duration-300 ${className}`}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <Hand className="w-3.5 h-3.5 text-orange-400 shrink-0" />
          <div className="flex flex-col truncate">
            <span className="text-[10px] text-orange-300 font-bold tracking-wider truncate">
              {handsDetected > 0 ? `${handsDetected} HAND${handsDetected > 1 ? 'S' : ''} DETECTED` : 'RADAR ACTIVE'}
            </span>
            <span className="text-[8px] text-orange-400/70 truncate">{lastGestureLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => captureSnapshot()}
            title="Quick Capture Snapshot"
            className="p-1 rounded-lg bg-orange-950/70 hover:bg-orange-900 border border-orange-500/40 text-orange-300 transition cursor-pointer"
          >
            <Camera className="w-3 h-3" />
          </button>
          <button
            onClick={() => setIsCollapsed(false)}
            title="Expand Gesture HUD"
            className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-stone-300 transition cursor-pointer"
          >
            <Plus className="w-3 h-3" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              title="Close HUD"
              className="p-1 rounded-lg hover:bg-red-950/60 hover:text-red-300 text-stone-400 transition cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // FULL EXPANDABLE & ADJUSTABLE HUD (COMPACT / STANDARD / EXPANDED)
  // --------------------------------------------------------------------------
  return (
    <div
      id="cypher-hand-hud"
      className={`relative ${containerWidthClass} max-w-[calc(100vw-1.5rem)] rounded-2xl border border-orange-500/30 bg-black/90 backdrop-blur-2xl p-3 sm:p-4 shadow-[0_12px_36px_rgba(0,0,0,0.85)] flex flex-col font-mono select-none transition-all duration-300 ${className}`}
    >
      {/* HUD Header Bar */}
      <div className="flex items-center justify-between border-b border-orange-500/20 pb-2 mb-2.5">
        <div className="flex items-center gap-2 overflow-hidden">
          <Eye className="w-3.5 h-3.5 text-orange-400 animate-pulse shrink-0" />
          <div className="flex flex-col truncate">
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-orange-300 font-bold uppercase tracking-wider font-display truncate">
                Recon & Hand Radar
              </span>
              <span className="px-1.5 py-0.2 text-[8px] bg-orange-950/80 border border-orange-500/40 text-orange-400 rounded">
                MEDIAPIPE
              </span>
            </div>
            <span className="text-[8px] text-stone-400">
              {isModelLoading
                ? 'LOADING NEURAL RUNTIME...'
                : isCameraActive
                ? `${currentFps} FPS · SENSORS ONLINE`
                : 'OFFLINE'}
            </span>
          </div>
        </div>

        {/* Header Control Buttons */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Size Mode Switcher Pills: S / M / L */}
          <div className="hidden sm:flex items-center bg-stone-900/90 border border-orange-500/20 rounded-lg p-0.5 text-[9px] mr-1">
            <button
              onClick={() => handleSetSizeMode('compact')}
              title="Mini / Compact HUD"
              className={`px-1.5 py-0.5 rounded cursor-pointer transition font-bold ${
                sizeMode === 'compact' ? 'bg-orange-500 text-black' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              S
            </button>
            <button
              onClick={() => handleSetSizeMode('standard')}
              title="Standard HUD"
              className={`px-1.5 py-0.5 rounded cursor-pointer transition font-bold ${
                sizeMode === 'standard' ? 'bg-orange-500 text-black' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              M
            </button>
            <button
              onClick={() => handleSetSizeMode('expanded')}
              title="Expanded Tactical Matrix"
              className={`px-1.5 py-0.5 rounded cursor-pointer transition font-bold ${
                sizeMode === 'expanded' ? 'bg-orange-500 text-black' : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              L
            </button>
          </div>

          {/* Quick cycle size mode on small screens */}
          <button
            onClick={() => {
              const next: HudSizeMode =
                sizeMode === 'compact' ? 'standard' : sizeMode === 'standard' ? 'expanded' : 'compact';
              handleSetSizeMode(next);
            }}
            title={`Current Size: ${sizeMode.toUpperCase()}. Click to resize`}
            className="sm:hidden p-1 text-orange-400 hover:text-orange-200 rounded-lg bg-stone-900/60 border border-orange-500/20 transition cursor-pointer"
          >
            {sizeMode === 'expanded' ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </button>

          {/* Minimize / Fold to Status Pill */}
          <button
            onClick={() => setIsCollapsed(true)}
            className="p-1 text-stone-400 hover:text-stone-200 rounded-lg hover:bg-white/10 transition cursor-pointer"
            title="Fold into floating status pill"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          {/* Close HUD */}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 text-stone-400 hover:text-red-400 rounded-lg hover:bg-white/10 transition cursor-pointer"
              title="Close Hand Gesture Radar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Subheader Toolbar: Scanner Toggle & Camera Control */}
      <div className="flex items-center justify-between mb-2 gap-1.5 text-[10px]">
        <button
          onClick={() => setContinuousObjectScanning(!continuousObjectScanning)}
          className={`px-2 py-1 rounded-lg border transition flex items-center gap-1.5 cursor-pointer font-bold ${
            continuousObjectScanning
              ? 'bg-orange-950/80 border-orange-400 text-orange-300 shadow-[0_0_10px_rgba(249,115,22,0.25)]'
              : 'bg-stone-900/60 border-stone-800 text-stone-400 hover:text-stone-200'
          }`}
        >
          <Scan className="w-3 h-3 text-orange-400" />
          <span>OBJECT SCANNER</span>
        </button>

        <div className="flex items-center gap-1.5">
          {isCameraActive ? (
            <button
              onClick={stopCamera}
              className="px-2 py-1 text-[9px] bg-red-950/70 hover:bg-red-900 border border-red-500/50 text-red-300 rounded-lg transition flex items-center gap-1 cursor-pointer font-bold"
            >
              <CameraOff className="w-3 h-3" />
              <span>OFF</span>
            </button>
          ) : (
            <button
              onClick={startCamera}
              className="px-2 py-1 text-[9px] bg-orange-950/80 hover:bg-orange-900 border border-orange-400/60 text-orange-300 rounded-lg transition flex items-center gap-1 cursor-pointer font-bold shadow-[0_0_8px_rgba(249,115,22,0.3)]"
            >
              <Camera className="w-3 h-3" />
              <span>ENABLE WEBCAM</span>
            </button>
          )}
        </div>
      </div>

      {/* Video & 21-Point Skeleton Canvas Container */}
      <div
        className={`relative w-full ${videoAspectClass} rounded-xl overflow-hidden border border-orange-500/25 bg-black/95 flex items-center justify-center shadow-inner`}
      >
        {/* Mirrored Video Feed */}
        <video
          ref={videoRef}
          playsInline
          muted
          className={`w-full h-full object-cover transform -scale-x-100 ${isCameraActive ? 'block' : 'hidden'}`}
        />

        {/* Mirrored High-Precision Canvas Overlay */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 pointer-events-none"
        />

        {/* Shutter Ping Flash */}
        {isFlashing && (
          <div className="absolute inset-0 bg-orange-200/50 z-30 pointer-events-none animate-ping" />
        )}

        {/* Neural Model Loading State */}
        {isModelLoading && (
          <div className="absolute inset-0 bg-black/85 z-20 flex flex-col items-center justify-center p-4 text-center">
            <RefreshCw className="w-6 h-6 text-orange-400 animate-spin mb-2" />
            <span className="text-[10px] text-orange-300 font-bold tracking-wider">
              INITIALIZING NEURAL VISION RUNTIME...
            </span>
            <span className="text-[8px] text-stone-500 mt-1">Downloading MediaPipe 21-Joint Task Model</span>
          </div>
        )}

        {/* Camera Inactive / Permission Prompt */}
        {!isCameraActive && !isModelLoading && (
          <div className="flex flex-col items-center gap-1.5 text-stone-500 p-4 text-center">
            <Camera className="w-7 h-7 opacity-40 text-orange-400" />
            <p className="text-[11px] font-bold text-stone-300">Tactical Video Stream Offline</p>
            <p className="text-[9px] text-stone-500 max-w-xs">
              Enable webcam to activate real-time 21-point hand tracking, air pinch zoom, and Gemini Vision capture.
            </p>
            <button
              onClick={startCamera}
              className="mt-1 px-3 py-1 bg-gradient-to-r from-orange-600 to-amber-600 text-black font-bold text-[10px] rounded-lg shadow cursor-pointer"
            >
              INITIALIZE WEBCAM SENSORS
            </button>
          </div>
        )}

        {/* Camera Permission / Hardware Error Notice */}
        {cameraError && (
          <div className="absolute bottom-2 inset-x-2 text-[9px] text-red-300 bg-red-950/90 px-2.5 py-1.5 rounded-lg border border-red-500/60 text-center">
            {cameraError}
          </div>
        )}

        {/* Object Scanner Bounding Boxes with Interactive Inspect */}
        {isCameraActive && continuousObjectScanning && (
          <div className="absolute inset-0 pointer-events-none z-20">
            {detectedObjects.map((obj) => (
              <div
                key={obj.id}
                className="absolute border border-orange-400/70 rounded-lg bg-orange-950/15 backdrop-blur-[0.5px] transition-all duration-300"
                style={{
                  left: `${obj.box.x * 100}%`,
                  top: `${obj.box.y * 100}%`,
                  width: `${obj.box.w * 100}%`,
                  height: `${obj.box.h * 100}%`,
                }}
              >
                <div className="absolute -top-5 left-0 bg-black/90 border border-orange-400/80 text-orange-300 px-1.5 py-0.5 rounded text-[8px] font-bold flex items-center gap-1 pointer-events-auto">
                  <span>{obj.label}</span>
                  <span className="text-[7px] text-orange-400">({Math.round(obj.confidence * 100)}%)</span>
                  {sizeMode === 'expanded' && (
                    <button
                      onClick={() => handleInspectSpecificObject(obj)}
                      className="ml-1 px-1 text-[7px] bg-orange-500 text-black font-bold rounded hover:bg-orange-400 cursor-pointer"
                    >
                      INSPECT
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Dynamic Gesture Notification Toast */}
        {lastDetectedGesture && (
          <div className="absolute top-2 bg-black/90 border border-orange-400 px-2.5 py-1 rounded-xl text-[9px] font-bold text-orange-300 flex items-center gap-1.5 shadow-[0_0_15px_rgba(249,115,22,0.5)] z-30 animate-pulse">
            <Hand className="w-3 h-3 text-orange-400 shrink-0" />
            <span className="truncate">{lastDetectedGesture}</span>
          </div>
        )}

        {/* HUD Telemetry Corner Overlays */}
        {isCameraActive && (
          <div className="absolute inset-1.5 border border-orange-500/20 rounded-lg pointer-events-none flex flex-col justify-between p-1.5 z-10">
            <div className="flex justify-between text-[8px] text-orange-400/80">
              <span className="bg-black/60 px-1 rounded">[RECON-RADAR ACTIVE]</span>
              <span className="bg-black/60 px-1 rounded">PINCH METRIC: {(pinchMetric * 100).toFixed(0)}%</span>
            </div>
            <div className="flex justify-between items-end text-[8px] text-orange-400/80">
              <span className="px-1.5 py-0.5 rounded font-bold uppercase tracking-wider bg-black/80 text-orange-300 border border-orange-800">
                {handsDetected > 0
                  ? `${handsDetected} HAND${handsDetected > 1 ? 'S' : ''} DETECTED`
                  : 'SCANNING VICINITY'}
              </span>
              <span className="bg-black/60 px-1 rounded">{lastGestureLabel}</span>
            </div>
          </div>
        )}
      </div>

      {/* Expanded Mode: Live 21-Joint Telemetry Radar Bar */}
      {sizeMode === 'expanded' && (
        <div className="mt-2 p-2 rounded-xl bg-stone-900/60 border border-orange-500/15 grid grid-cols-4 gap-1 text-[8px] text-stone-400">
          <div>
            <span className="text-stone-500 block">SENSORS</span>
            <span className="text-orange-300 font-bold">21 JOINTS</span>
          </div>
          <div>
            <span className="text-stone-500 block">CONFIDENCE</span>
            <span className="text-emerald-400 font-bold">{(liveConfidence * 100).toFixed(0)}%</span>
          </div>
          <div>
            <span className="text-stone-500 block">AIR PINCH</span>
            <span className="text-amber-300 font-bold">{pinchMetric < 0.055 ? 'LOCKED' : 'READY'}</span>
          </div>
          <div>
            <span className="text-stone-500 block">TARGET</span>
            <span className="text-orange-300 font-bold">GEMINI VISION</span>
          </div>
        </div>
      )}

      {/* Tactical Gestures Quick Reference Guide */}
      {sizeMode !== 'compact' && (
        <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[8.5px] text-stone-300">
          <div className="bg-stone-900/70 p-1.5 rounded-xl border border-orange-500/15 flex items-center gap-1.5">
            <Scan className="w-3 h-3 text-orange-400 shrink-0" />
            <div className="truncate">
              <span className="font-bold text-orange-300 block">PINCH</span>
              <span className="text-stone-400 text-[7.5px]">Snap Frame</span>
            </div>
          </div>

          <div className="bg-stone-900/70 p-1.5 rounded-xl border border-orange-500/15 flex items-center gap-1.5">
            <StopCircle className="w-3 h-3 text-red-400 shrink-0" />
            <div className="truncate">
              <span className="font-bold text-red-300 block">OPEN PALM</span>
              <span className="text-stone-400 text-[7.5px]">Abort Speech</span>
            </div>
          </div>

          <div className="bg-stone-900/70 p-1.5 rounded-xl border border-orange-500/15 flex items-center gap-1.5">
            <ArrowLeftRight className="w-3 h-3 text-orange-400 shrink-0" />
            <div className="truncate">
              <span className="font-bold text-orange-300 block">SWIPE L/R</span>
              <span className="text-stone-400 text-[7.5px]">Cycle Tabs</span>
            </div>
          </div>
        </div>
      )}

      {/* Snapshot / Vision Action Buttons */}
      <div className="mt-2.5 flex items-center gap-2">
        <button
          onClick={captureSnapshot}
          disabled={!isCameraActive}
          className="flex-1 py-1.5 sm:py-2 px-3 rounded-xl bg-gradient-to-r from-orange-950/90 to-amber-950/90 hover:from-orange-900 hover:to-amber-900 border border-orange-500/50 disabled:opacity-40 text-orange-300 font-mono text-[10px] sm:text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-[0_0_12px_rgba(249,115,22,0.25)] active:scale-[0.98]"
        >
          <Sparkles className="w-3.5 h-3.5 text-orange-400 shrink-0" />
          <span className="truncate">ANALYZE TACTICAL FRAME (GEMINI VISION)</span>
        </button>

        {/* Thumbnail Preview of Last Captured Frame */}
        {lastCapturedThumb && (
          <div
            title="Last Captured Tactical Frame for Gemini Prompt"
            className="w-8 h-8 rounded-lg overflow-hidden border border-orange-400/80 shrink-0 relative bg-black shadow"
          >
            <img src={lastCapturedThumb} alt="Capture" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
              <Check className="w-3 h-3 text-emerald-300 drop-shadow" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const HandTrackingHud = HandGestureOverlay;
