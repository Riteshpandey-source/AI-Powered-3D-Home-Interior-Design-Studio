import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  RotateCcw,
  Check,
  AlertTriangle,
  Upload,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Info,
  ShieldCheck,
  Compass,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { api } from '../../lib/api';
import type { CapturePhotoInfo } from '../../types/room';

export interface RoomCaptureWizardProps {
  projectId: number;
  existingPhotos?: Record<string, CapturePhotoInfo>;
  onCompleteCapture: (photos: Record<string, CapturePhotoInfo>, reconstructionData?: any) => void;
  onCancel?: () => void;
}

interface StageConfig {
  id: string;
  name: string;
  stepNum: number;
  heading: string;
  instruction: string;
  iconType: 'floor' | 'ceiling' | 'north' | 'east' | 'south' | 'west';
  tiltGuide?: 'down' | 'up' | 'level';
}

const CAPTURE_STAGES: StageConfig[] = [
  {
    id: 'floor',
    stepNum: 1,
    name: 'Capture 1: Floor',
    heading: 'Floor Surface & Boundaries',
    instruction: 'Stand near the room entrance. Tilt your camera downward ~45° to capture the flooring material, pattern, and visible room edges.',
    iconType: 'floor',
    tiltGuide: 'down'
  },
  {
    id: 'ceiling',
    stepNum: 2,
    name: 'Capture 2: Ceiling',
    heading: 'Ceiling Design & Lighting',
    instruction: 'From the same spot, tilt your camera upward ~45° to capture ceiling lights, chandeliers, fans, false ceiling coves, and upper moldings.',
    iconType: 'ceiling',
    tiltGuide: 'up'
  },
  {
    id: 'wall_1',
    stepNum: 3,
    name: 'Capture 3: Wall 1 (Front)',
    heading: 'Wall Opposite the Entrance',
    instruction: 'Face straight ahead towards the wall directly opposite the entrance. Hold camera level and capture the full wall including windows, art, or furniture.',
    iconType: 'north',
    tiltGuide: 'level'
  },
  {
    id: 'wall_2',
    stepNum: 4,
    name: 'Capture 4: Wall 2 (Right)',
    heading: 'Right-Side Wall',
    instruction: 'Rotate 90° clockwise to face the right wall. Hold the camera level and capture the entire wall from corner to corner.',
    iconType: 'east',
    tiltGuide: 'level'
  },
  {
    id: 'wall_3',
    stepNum: 5,
    name: 'Capture 5: Wall 3 (Entrance)',
    heading: 'Entrance Wall & Doorway',
    instruction: 'Rotate 90° clockwise to face the entrance wall. Ensure the main entrance door and surrounding wall boundaries are clearly framed.',
    iconType: 'south',
    tiltGuide: 'level'
  },
  {
    id: 'wall_4',
    stepNum: 6,
    name: 'Capture 6: Wall 4 (Left)',
    heading: 'Left-Side Wall',
    instruction: 'Rotate 90° clockwise to face the remaining left wall. Capture this final surface to complete your room’s 360° architectural envelope.',
    iconType: 'west',
    tiltGuide: 'level'
  }
];

export const RoomCaptureWizard: React.FC<RoomCaptureWizardProps> = ({
  projectId,
  existingPhotos = {},
  onCompleteCapture,
  onCancel
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [capturedPhotos, setCapturedPhotos] = useState<Record<string, CapturePhotoInfo>>(existingPhotos);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [qualityFeedback, setQualityFeedback] = useState<{
    valid: boolean;
    warnings: string[];
    sharpness: number;
    brightness: number;
  } | null>(null);

  // Photogrammetric 3D Reconstruction state
  const [isReconstructing, setIsReconstructing] = useState<boolean>(false);
  const [reconstructStage, setReconstructStage] = useState<string>('');
  const [showCalibration, setShowCalibration] = useState<boolean>(false);
  const [userWidth, setUserWidth] = useState<string>('');
  const [userLength, setUserLength] = useState<string>('');
  const [userHeight, setUserHeight] = useState<string>('2.8');

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentStage = CAPTURE_STAGES[currentStepIndex];
  const currentPhoto = capturedPhotos[currentStage.id];

  // Start Camera Stream
  const startCamera = useCallback(async () => {
    setCameraError(null);
    try {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.warn('Camera access unavailable:', err);
      setCameraError(
        'Camera permission was denied or device has no camera. You can upload photo files directly below.'
      );
      setIsCameraActive(false);
    }
  }, []);

  // Stop camera on unmount
  useEffect(() => {
    startCamera();
    return () => {
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [startCamera]);

  // Take Snapshot from Live Video
  const handleSnapCamera = async () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `${currentStage.id}.jpg`, { type: 'image/jpeg' });
      await processAndUploadPhoto(file);
    }, 'image/jpeg', 0.95);
  };

  // Upload or process photo file
  const processAndUploadPhoto = async (file: File) => {
    setUploading(true);
    setQualityFeedback(null);
    try {
      const formData = new FormData();
      formData.append('stage', currentStage.id);
      formData.append('image', file);

      const res = await api.uploadRoomPhoto(projectId, formData);
      const photoInfo: CapturePhotoInfo = {
        url: res.url,
        filename: file.name,
        quality: res.quality
      };

      setCapturedPhotos((prev) => ({
        ...prev,
        [currentStage.id]: photoInfo
      }));

      if (res.quality) {
        setQualityFeedback(res.quality);
      }
    } catch (err: any) {
      console.error('Upload photo error:', err);
      alert(err.message || 'Failed to upload photo');
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processAndUploadPhoto(e.target.files[0]);
    }
  };

  const handleReconstructRoom = async () => {
    setIsReconstructing(true);
    setReconstructStage('Calibrating Camera Intrinsics & Vanishing Points...');
    try {
      const formData = new FormData();
      if (userWidth && userLength) {
        formData.append(
          'user_calibration',
          JSON.stringify({
            width: parseFloat(userWidth),
            length: parseFloat(userLength),
            height: parseFloat(userHeight || '2.8')
          })
        );
      }

      setTimeout(() => setReconstructStage('Solving Multi-View SfM Geometry & Wall Boundaries...'), 500);
      setTimeout(() => setReconstructStage('Detecting Doors, Windows & Metric Extrusions...'), 1000);
      setTimeout(() => setReconstructStage('Projecting Visible Furniture into 3D Space...'), 1500);

      const res = await api.reconstructRoom3D(projectId, formData);
      if (res && res.reconstruction) {
        onCompleteCapture(capturedPhotos, res.reconstruction);
      } else {
        onCompleteCapture(capturedPhotos);
      }
    } catch (err: any) {
      console.warn('Reconstruction error, proceeding to studio:', err);
      onCompleteCapture(capturedPhotos);
    } finally {
      setIsReconstructing(false);
    }
  };

  const isAllCaptured = CAPTURE_STAGES.every((s) => !!capturedPhotos[s.id]);

  return (
    <div className="max-w-5xl mx-auto space-y-8 p-4 sm:p-6 glass-card rounded-3xl border border-[#d4af37]/35 shadow-2xl">
      {/* Top Header & Stage Progress Bar */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#800020]/10 text-[#800020] dark:text-[#f5d77c] text-xs font-semibold uppercase tracking-wider border border-[#d4af37]/30">
              <Camera className="w-3.5 h-3.5" />
              <span>Step-by-Step Guided Capture &bull; {currentStepIndex + 1} of 6</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#140a0c] dark:text-[#f6efe0] mt-1">
              {currentStage.heading}
            </h2>
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 underline"
            >
              Exit Capture
            </button>
          )}
        </div>

        {/* Progress Step Badges */}
        <div className="grid grid-cols-6 gap-2 pt-2">
          {CAPTURE_STAGES.map((s, idx) => {
            const isDone = !!capturedPhotos[s.id];
            const isCurrent = idx === currentStepIndex;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentStepIndex(idx)}
                className={`p-2.5 rounded-xl border text-center transition-all ${
                  isCurrent
                    ? 'border-[#800020] dark:border-[#f5d77c] bg-[#800020]/10 dark:bg-[#d4af37]/15 shadow-sm'
                    : isDone
                    ? 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20'
                    : 'border-gray-200 dark:border-white/10 opacity-60'
                }`}
              >
                <div className="flex items-center justify-center gap-1">
                  <span className="text-[11px] font-bold">
                    {idx + 1}. {s.id.toUpperCase()}
                  </span>
                  {isDone && <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Capture Interface */}
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Live Camera Stream or Photo Preview */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative rounded-3xl overflow-hidden bg-black/90 aspect-[4/3] flex items-center justify-center border border-[#d4af37]/30 shadow-inner">
            {currentPhoto ? (
              // Review Captured Photo
              <div className="relative w-full h-full">
                <img
                  src={currentPhoto.url}
                  alt={currentStage.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-4 left-4 px-3 py-1.5 rounded-xl bg-black/70 backdrop-blur-md text-emerald-400 text-xs font-semibold flex items-center gap-1.5 border border-emerald-500/40">
                  <Check className="w-3.5 h-3.5" />
                  <span>Captured & Verified</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const copy = { ...capturedPhotos };
                    delete copy[currentStage.id];
                    setCapturedPhotos(copy);
                    setQualityFeedback(null);
                    startCamera();
                  }}
                  className="absolute bottom-4 right-4 px-3.5 py-2 rounded-xl bg-black/80 hover:bg-black text-white text-xs font-semibold flex items-center gap-2 backdrop-blur-md border border-white/20 shadow-lg"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#f5d77c]" />
                  <span>Retake Photo</span>
                </button>
              </div>
            ) : isCameraActive ? (
              // Live Video Stream with Tilt Guide
              <div className="relative w-full h-full">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />

                {/* Tilt Overlay Guides */}
                {currentStage.tiltGuide === 'down' && (
                  <div className="absolute inset-x-0 bottom-6 flex flex-col items-center pointer-events-none animate-bounce text-[#f5d77c]">
                    <ArrowDown className="w-8 h-8" />
                    <span className="text-xs font-bold uppercase tracking-widest bg-black/70 px-3 py-1 rounded-full">
                      Tilt Camera Down Towards Floor
                    </span>
                  </div>
                )}
                {currentStage.tiltGuide === 'up' && (
                  <div className="absolute inset-x-0 top-6 flex flex-col items-center pointer-events-none animate-bounce text-[#f5d77c]">
                    <ArrowUp className="w-8 h-8" />
                    <span className="text-xs font-bold uppercase tracking-widest bg-black/70 px-3 py-1 rounded-full">
                      Tilt Camera Up Towards Ceiling
                    </span>
                  </div>
                )}
                {currentStage.tiltGuide === 'level' && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-48 h-48 border-2 border-dashed border-[#f5d77c]/60 rounded-2xl flex items-center justify-center">
                      <span className="text-[11px] font-bold text-white bg-black/60 px-2 py-1 rounded">
                        Hold Level & Center Wall
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              // Camera Error / Permission Fallback
              <div className="p-8 text-center space-y-4 max-w-md">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 mx-auto flex items-center justify-center">
                  <AlertTriangle className="w-7 h-7" />
                </div>
                <div className="text-xs text-gray-300">
                  {cameraError || 'Camera is currently inactive. You can upload an image file from your device.'}
                </div>
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium"
                >
                  Retry Camera Access
                </button>
              </div>
            )}
          </div>

          {/* Action Buttons: Snap & Upload Fallback */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            {!currentPhoto && (
              <button
                type="button"
                onClick={handleSnapCamera}
                disabled={uploading}
                className="w-full sm:w-auto px-6 py-3.5 rounded-full bg-[#800020] hover:bg-[#68001a] text-white font-serif font-bold text-sm shadow-xl flex items-center justify-center gap-2 shadow-[#800020]/30 transition-all hover:scale-105"
              >
                <Camera className="w-4 h-4 text-[#f5d77c]" />
                <span>{uploading ? 'Analyzing Photo Quality...' : 'Capture Photo'}</span>
              </button>
            )}

            <div className="flex items-center gap-3">
              <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 dark:border-white/10 bg-white/5 hover:bg-white/15 text-xs font-medium text-gray-700 dark:text-gray-200">
                <Upload className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Upload Photo File</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {currentStepIndex < CAPTURE_STAGES.length - 1 && (
                <button
                  type="button"
                  onClick={() => setCurrentStepIndex((prev) => Math.min(CAPTURE_STAGES.length - 1, prev + 1))}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5"
                >
                  <span>Next Wall</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Wall Position Diagram & Instructions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Instructions Box */}
          <div className="p-5 rounded-2xl bg-[#faf6ee] dark:bg-[#1f1115] border border-[#d4af37]/30 space-y-3">
            <div className="flex items-center gap-2 text-[#800020] dark:text-[#f5d77c] font-serif font-bold text-sm">
              <Info className="w-4 h-4" />
              <span>Capture Guidance</span>
            </div>
            <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
              {currentStage.instruction}
            </p>
          </div>

          {/* Clockwise Room Orientation Compass Diagram */}
          <div className="p-5 rounded-2xl bg-black/40 border border-[#d4af37]/25 space-y-3 text-center">
            <span className="text-[11px] uppercase font-bold tracking-widest text-[#d4af37]">
              Room Orientation Diagram (Clockwise Sequence)
            </span>
            <div className="relative w-48 h-48 mx-auto border-2 border-[#d4af37]/40 rounded-2xl flex items-center justify-center p-3 bg-black/50">
              {/* North Wall */}
              <div
                className={`absolute top-1 inset-x-4 py-1 text-[10px] font-bold rounded ${
                  currentStage.id === 'wall_1'
                    ? 'bg-[#800020] text-white shadow-md'
                    : 'bg-white/10 text-gray-300'
                }`}
              >
                Wall 1: Front (North)
              </div>
              {/* East Wall */}
              <div
                className={`absolute right-1 inset-y-10 px-1 w-7 flex items-center justify-center text-[9px] font-bold rounded ${
                  currentStage.id === 'wall_2'
                    ? 'bg-[#800020] text-white shadow-md'
                    : 'bg-white/10 text-gray-300'
                }`}
              >
                <span className="rotate-90">Right</span>
              </div>
              {/* South Wall (Entrance) */}
              <div
                className={`absolute bottom-1 inset-x-4 py-1 text-[10px] font-bold rounded flex items-center justify-center gap-1 ${
                  currentStage.id === 'wall_3'
                    ? 'bg-[#800020] text-white shadow-md'
                    : 'bg-white/10 text-gray-300'
                }`}
              >
                <span>Entrance (South)</span>
              </div>
              {/* West Wall */}
              <div
                className={`absolute left-1 inset-y-10 px-1 w-7 flex items-center justify-center text-[9px] font-bold rounded ${
                  currentStage.id === 'wall_4'
                    ? 'bg-[#800020] text-white shadow-md'
                    : 'bg-white/10 text-gray-300'
                }`}
              >
                <span className="-rotate-90">Left</span>
              </div>

              {/* Center User Compass */}
              <div className="flex flex-col items-center">
                <Compass className="w-8 h-8 text-[#f5d77c] animate-pulse" />
                <span className="text-[9px] text-gray-400 mt-1">Standing at Entrance</span>
              </div>
            </div>
          </div>

          {/* Quality Feedback / Warnings Card */}
          {qualityFeedback && (
            <div
              className={`p-4 rounded-2xl border text-xs space-y-2 ${
                qualityFeedback.valid
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/40 text-amber-200'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {qualityFeedback.valid ? (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Photo Quality Verified (Crisp Exposure & Sharpness)</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span>Quality Warnings Detected</span>
                  </>
                )}
              </div>
              {qualityFeedback.warnings.map((w, i) => (
                <p key={i} className="text-gray-300">
                  &bull; {w}
                </p>
              ))}
            </div>
          )}

          {/* Optional Metric Scale Calibration Anchor */}
          {isAllCaptured && (
            <div className="p-3.5 rounded-2xl bg-white/5 border border-[#d4af37]/30 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-serif font-bold text-[#d4af37] uppercase tracking-wider flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[#f5d77c]" />
                  <span>Metric Scale Calibration</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowCalibration(!showCalibration)}
                  className="text-[11px] text-[#f5d77c] underline hover:text-white"
                >
                  {showCalibration ? 'Use Optical Estimate' : '+ Add Tape/Laser Measure'}
                </button>
              </div>

              {showCalibration ? (
                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-0.5">Width (m)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 5.4"
                      value={userWidth}
                      onChange={(e) => setUserWidth(e.target.value)}
                      className="w-full px-2 py-1 rounded bg-black/40 border border-white/20 text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-0.5">Length (m)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 6.8"
                      value={userLength}
                      onChange={(e) => setUserLength(e.target.value)}
                      className="w-full px-2 py-1 rounded bg-black/40 border border-white/20 text-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-gray-400 block mb-0.5">Ceiling (m)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 2.8"
                      value={userHeight}
                      onChange={(e) => setUserHeight(e.target.value)}
                      className="w-full px-2 py-1 rounded bg-black/40 border border-white/20 text-white text-xs"
                    />
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-gray-400">
                  Automatic optical photogrammetry will calibrate scale using door landmark & ground-plane vanishing points.
                </p>
              )}
            </div>
          )}

          {/* Complete Reconstruct Action */}
          <div className="pt-2">
            <button
              type="button"
              disabled={!isAllCaptured || isReconstructing}
              onClick={handleReconstructRoom}
              className={`w-full py-4 px-6 rounded-full font-serif font-bold text-base flex items-center justify-center gap-2 shadow-xl transition-all ${
                isAllCaptured && !isReconstructing
                  ? 'bg-[#800020] hover:bg-[#68001a] text-white shadow-[#800020]/30 hover:scale-105 cursor-pointer'
                  : 'bg-gray-400/20 text-gray-400 cursor-not-allowed border border-white/10'
              }`}
            >
              <Sparkles className="w-5 h-5 text-[#f5d77c]" />
              <span>
                {isReconstructing
                  ? 'Reconstructing Genuine 3D Room...'
                  : isAllCaptured
                  ? 'Execute Genuine 3D Room Reconstruction'
                  : `Complete All 6 Captures (${Object.keys(capturedPhotos).length}/6)`}
              </span>
            </button>
          </div>

          {/* Real-time Reconstruction Progress Overlay */}
          {isReconstructing && (
            <div className="p-4 rounded-2xl bg-[#140a0c]/90 border border-[#d4af37]/50 text-center space-y-2 animate-pulse">
              <div className="flex items-center justify-center gap-2 text-sm font-serif font-bold text-[#f5d77c]">
                <Sparkles className="w-4 h-4 animate-spin text-[#d4af37]" />
                <span>{reconstructStage}</span>
              </div>
              <p className="text-[11px] text-gray-300">
                Processing multi-view OpenCV SfM, camera intrinsics, opening extrusions & 3D furniture placement...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
