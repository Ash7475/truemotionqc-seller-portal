import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Camera,
  Video,
  VideoOff,
  Square,
  RefreshCw,
  Check,
  RotateCcw,
  X,
  SwitchCamera,
  AlertTriangle,
} from 'lucide-react';

export interface LiveCameraCaptureProps {
  mode: 'photo' | 'video';
  label?: string;
  hint?: string;
  fileNamePrefix?: string;
  maxVideoSeconds?: number;
  onCapture: (file: File, previewUrl: string) => void;
  onCancel?: () => void;
}

export const LiveCameraCapture: React.FC<LiveCameraCaptureProps> = ({
  mode,
  label,
  hint,
  fileNamePrefix = mode === 'photo' ? 'tmqc-live-photo' : 'tmqc-live-video',
  maxVideoSeconds = 60,
  onCapture,
  onCancel,
}) => {
  const [status, setStatus] = useState<'starting' | 'live' | 'recording' | 'preview' | 'error'>('starting');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceIndex, setActiveDeviceIndex] = useState<number>(0);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [audioMutedFallback, setAudioMutedFallback] = useState<boolean>(false);

  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const confirmedRef = useRef<boolean>(false);
  const previewUrlRef = useRef<string | null>(null);

  const stopAllTracks = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.ondataavailable = null;
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      } catch {
        // ignore stop errors on cleanup
      }
    }
    mediaRecorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
    }
  }, []);

  const refreshDevices = useCallback(async () => {
    try {
      if (navigator.mediaDevices?.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const cams = devices.filter((d) => d.kind === 'videoinput');
        if (isMountedRef.current) {
          setVideoDevices(cams);
        }
      }
    } catch {
      // ignore enumeration failures
    }
  }, []);

  const mapCameraError = (err: any): string => {
    const name = err?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      return mode === 'video'
        ? 'Camera or microphone permission was denied. Please allow access in your browser settings and click Retry.'
        : 'Camera permission was denied. Please allow camera access in your browser settings and click Retry.';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return 'No live camera device was detected. Please connect or enable a camera and try again.';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return 'Your camera is currently being used by another application. Close the other app and click Retry.';
    }
    if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
      return 'The selected camera could not meet the requested resolution. Switching to default camera constraints.';
    }
    return err?.message || 'Unable to start the live camera. Ensure camera permissions are enabled and retry.';
  };

  const startCamera = useCallback(
    async (explicitDeviceId?: string, nextFacing: 'environment' | 'user' = facingMode) => {
      stopAllTracks();
      setErrorMessage('');
      setAudioMutedFallback(false);
      setStatus('starting');

      if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErrorMessage(
          'Live camera capture is unavailable in this browser or requires a secure HTTPS / localhost connection.'
        );
        setStatus('error');
        return;
      }

      const videoConstraint: MediaTrackConstraints = explicitDeviceId
        ? { deviceId: { exact: explicitDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: { ideal: nextFacing }, width: { ideal: 1280 }, height: { ideal: 720 } };

      let stream: MediaStream | null = null;

      try {
        if (mode === 'photo') {
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: videoConstraint,
              audio: false,
            });
          } catch (primaryErr: any) {
            if (
              primaryErr?.name === 'OverconstrainedError' ||
              primaryErr?.name === 'ConstraintNotSatisfiedError'
            ) {
              stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: false,
              });
            } else {
              throw primaryErr;
            }
          }
        } else {
          // Video mode: request camera + microphone audio
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: videoConstraint,
              audio: true,
            });
          } catch (primaryErr: any) {
            if (primaryErr?.name === 'NotAllowedError' || primaryErr?.name === 'PermissionDeniedError') {
              // Retry once without audio only if mic blocked, or rethrow if camera itself is denied
              try {
                stream = await navigator.mediaDevices.getUserMedia({
                  video: videoConstraint,
                  audio: false,
                });
                if (isMountedRef.current) setAudioMutedFallback(true);
              } catch {
                throw primaryErr;
              }
            } else if (
              primaryErr?.name === 'OverconstrainedError' ||
              primaryErr?.name === 'ConstraintNotSatisfiedError' ||
              primaryErr?.name === 'NotFoundError'
            ) {
              try {
                stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
              } catch {
                stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                if (isMountedRef.current) setAudioMutedFallback(true);
              }
            } else {
              throw primaryErr;
            }
          }
        }
      } catch (err: any) {
        if (!isMountedRef.current) return;
        setErrorMessage(mapCameraError(err));
        setStatus('error');
        return;
      }

      if (!isMountedRef.current) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      if (videoElRef.current) {
        videoElRef.current.srcObject = stream;
        await videoElRef.current.play().catch(() => {});
      }

      await refreshDevices();
      if (isMountedRef.current) {
        setStatus('live');
      }
    },
    [facingMode, mode, refreshDevices, stopAllTracks]
  );

  useEffect(() => {
    isMountedRef.current = true;
    confirmedRef.current = false;
    startCamera();

    return () => {
      isMountedRef.current = false;
      stopAllTracks();
      if (!confirmedRef.current && previewUrlRef.current?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-attach stream if video element mounts cleanly in live state
  useEffect(() => {
    if ((status === 'live' || status === 'recording') && videoElRef.current && streamRef.current) {
      if (videoElRef.current.srcObject !== streamRef.current) {
        videoElRef.current.srcObject = streamRef.current;
        videoElRef.current.play().catch(() => {});
      }
    }
  }, [status]);

  const handleSwitchCamera = () => {
    if (videoDevices.length > 1) {
      const nextIdx = (activeDeviceIndex + 1) % videoDevices.length;
      setActiveDeviceIndex(nextIdx);
      const nextDeviceId = videoDevices[nextIdx]?.deviceId;
      startCamera(nextDeviceId || undefined, facingMode);
    } else {
      const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
      setFacingMode(nextFacing);
      startCamera(undefined, nextFacing);
    }
  };

  const handleSnapPhoto = () => {
    const video = videoElRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setErrorMessage('Camera feed is not ready yet. Please wait a moment and try snapping again.');
      return;
    }

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setErrorMessage('Could not initialize image capture canvas.');
      return;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setErrorMessage('Failed to encode live photo. Please try capturing again.');
          return;
        }
        const fileName = `${fileNamePrefix}-${Date.now()}.jpg`;
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        stopAllTracks();
        previewUrlRef.current = dataUrl;
        setCapturedFile(file);
        setPreviewUrl(dataUrl);
        setStatus('preview');
      },
      'image/jpeg',
      0.9
    );
  };

  const handleStopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.requestData();
        mediaRecorderRef.current.stop();
      } catch {
        // handled by fallback if needed
      }
    }
  }, []);

  const handleStartRecording = () => {
    const stream = streamRef.current;
    if (!stream) {
      setErrorMessage('Live camera stream is not active.');
      setStatus('error');
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setErrorMessage('Video recording (MediaRecorder) is not supported by this browser.');
      setStatus('error');
      return;
    }

    try {
      recordedChunksRef.current = [];
      const candidates = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4',
      ];
      const supportedMime = candidates.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime, videoBitsPerSecond: 1500000 })
        : new MediaRecorder(stream);

      const finalMime = recorder.mimeType || supportedMime || 'video/webm';

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (!isMountedRef.current) return;
        const blob = new Blob(recordedChunksRef.current, { type: finalMime });
        const ext = finalMime.includes('mp4') ? 'mp4' : 'webm';
        const fileName = `${fileNamePrefix}-${Date.now()}.${ext}`;
        const file = new File([blob], fileName, { type: finalMime });
        const objectUrl = URL.createObjectURL(blob);

        stopAllTracks();
        previewUrlRef.current = objectUrl;
        setCapturedFile(file);
        setPreviewUrl(objectUrl);
        setStatus('preview');
      };

      recorder.start(500);
      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setStatus('recording');

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => {
          const next = prev + 1;
          if (next >= maxVideoSeconds) {
            handleStopRecording();
          }
          return next;
        });
      }, 1000);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not start video recording on this device.');
      setStatus('error');
    }
  };

  const handleRetake = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    previewUrlRef.current = null;
    setCapturedFile(null);
    setPreviewUrl(null);
    setRecordingSeconds(0);
    const currentDevId = videoDevices[activeDeviceIndex]?.deviceId;
    startCamera(currentDevId || undefined, facingMode);
  };

  const handleConfirm = () => {
    if (!capturedFile || !previewUrl) return;
    confirmedRef.current = true;
    stopAllTracks();
    onCapture(capturedFile, previewUrl);
  };

  const handleCancel = () => {
    stopAllTracks();
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    previewUrlRef.current = null;
    onCancel?.();
  };

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const canSwitchCamera = videoDevices.length > 1;

  return (
    <div className="rounded-2xl border border-[#E6ECF5] bg-white shadow-sm overflow-hidden font-sans text-[#0F172A]">
      {/* Header */}
      <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E6ECF5] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#EAF0FF] text-[#0A22B8] flex items-center justify-center shrink-0">
            {mode === 'photo' ? <Camera className="w-4 h-4" /> : <Video className="w-4 h-4" />}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#0F172A] truncate">
              {label || (mode === 'photo' ? 'Live Camera Photo Capture' : 'Live Camera Video Recording')}
            </p>
            {hint && <p className="text-[11px] text-[#64748B] truncate">{hint}</p>}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {canSwitchCamera && (status === 'live' || status === 'starting') && (
            <button
              type="button"
              onClick={handleSwitchCamera}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#EAF0FF] border border-[#E2E8F0] hover:border-[#0A22B8] text-[#0A22B8] text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Switch camera"
            >
              <SwitchCamera className="w-3.5 h-3.5" />
              <span>Switch Camera</span>
            </button>
          )}
          {onCancel && (
            <button
              type="button"
              onClick={handleCancel}
              className="p-1.5 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer"
              title="Close camera"
              aria-label="Close camera"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Viewport */}
      <div className="relative aspect-[16/10] bg-[#060D1A] flex items-center justify-center overflow-hidden">
        {(status === 'starting' || status === 'live' || status === 'recording') && (
          <video
            ref={videoElRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        )}

        {status === 'starting' && (
          <div className="absolute inset-0 bg-[#060D1A]/85 flex flex-col items-center justify-center gap-2.5 text-white p-4">
            <RefreshCw className="w-6 h-6 text-[#93C5FD] animate-spin" />
            <p className="text-xs font-medium text-[#CBD5E1]">Initializing live camera...</p>
          </div>
        )}

        {status === 'recording' && (
          <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none">
            <div className="px-2.5 py-1 rounded-full bg-rose-600/95 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-md">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <span>REC</span>
            </div>
            <div className="px-2.5 py-1 rounded-full bg-[#060D1A]/80 border border-white/15 text-white text-[11px] font-mono font-semibold tabular-nums">
              {formatDuration(recordingSeconds)} / {formatDuration(maxVideoSeconds)}
            </div>
          </div>
        )}

        {status === 'preview' && previewUrl && mode === 'photo' && (
          <img
            src={previewUrl}
            alt="Captured live preview"
            className="w-full h-full object-contain bg-[#060D1A]"
          />
        )}

        {status === 'preview' && previewUrl && mode === 'video' && (
          <video
            src={previewUrl}
            controls
            playsInline
            className="w-full h-full object-contain bg-[#060D1A]"
          />
        )}

        {status === 'error' && (
          <div className="absolute inset-0 bg-[#060D1A]/95 flex flex-col items-center justify-center p-5 text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <VideoOff className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-sm">
              <p className="text-xs font-bold text-white">Camera Unavailable</p>
              <p className="text-[11px] text-[#CBD5E1] leading-relaxed">{errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => startCamera(videoDevices[activeDeviceIndex]?.deviceId, facingMode)}
              className="px-3.5 py-2 rounded-xl bg-[#0A22B8] hover:bg-[#081B9A] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Camera</span>
            </button>
          </div>
        )}
      </div>

      {/* Audio Fallback Notice */}
      {audioMutedFallback && status === 'live' && (
        <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-amber-800 text-[11px] flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>Microphone permission unavailable — video will be recorded without audio.</span>
        </div>
      )}

      {/* Action Controls Bar */}
      <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#E6ECF5] flex flex-wrap items-center justify-between gap-2">
        {status === 'live' && mode === 'photo' && (
          <>
            <span className="text-[11px] text-[#64748B]">
              Frame the item clearly, then snap a live JPEG photo.
            </span>
            <button
              type="button"
              onClick={handleSnapPhoto}
              className="px-4 py-2 rounded-xl bg-[#0A22B8] hover:bg-[#081B9A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Snap Photo</span>
            </button>
          </>
        )}

        {status === 'live' && mode === 'video' && (
          <>
            <span className="text-[11px] text-[#64748B]">
              Record an unedited live clip (max {maxVideoSeconds}s).
            </span>
            <button
              type="button"
              onClick={handleStartRecording}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-white" />
              <span>Start Recording</span>
            </button>
          </>
        )}

        {status === 'recording' && (
          <>
            <span className="text-[11px] font-medium text-rose-700">
              Recording live video in progress...
            </span>
            <button
              type="button"
              onClick={handleStopRecording}
              className="px-4 py-2 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Stop Recording</span>
            </button>
          </>
        )}

        {status === 'preview' && (
          <>
            <button
              type="button"
              onClick={handleRetake}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] text-[#0F172A] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake</span>
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="px-4 py-2 rounded-xl bg-[#0A22B8] hover:bg-[#081B9A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{mode === 'photo' ? 'Confirm Photo' : 'Confirm Video'}</span>
            </button>
          </>
        )}

        {(status === 'starting' || status === 'error') && (
          <div className="w-full flex justify-end">
            {onCancel && (
              <button
                type="button"
                onClick={handleCancel}
                className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] text-[#475569] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

