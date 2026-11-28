import { useCallback, useEffect, useRef, useState } from 'react';
import type { Mission05CapturedPhoto } from '../../../config/mission05Data';

export type CameraErrorCode =
  | 'permission-denied'
  | 'no-device'
  | 'unsupported'
  | 'device-error';

export type CameraStatus = 'idle' | 'requesting' | 'active' | 'error';

export interface CameraDeviceOption {
  readonly deviceId: string;
  readonly label: string;
}

export interface UseMission05CameraResult {
  stream: MediaStream | null;
  status: CameraStatus;
  errorCode: CameraErrorCode | null;
  availableCameras: readonly CameraDeviceOption[];
  activeDeviceId: string | null;
  facingMode: 'user' | 'environment';
  canSwitchCamera: boolean;
  isSwitching: boolean;
  startCamera: () => Promise<boolean>;
  switchCamera: () => Promise<void>;
  selectCameraById: (deviceId: string) => Promise<void>;
  stopCamera: () => void;
  capturePhoto: (videoEl: HTMLVideoElement | null) => Mission05CapturedPhoto | null;
}

function classifyCameraError(error: unknown): CameraErrorCode {
  if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return 'unsupported';
  }
  if (error instanceof DOMException || (typeof error === 'object' && error !== null && 'name' in error)) {
    const name = String((error as { name?: unknown }).name ?? '');
    if (
      name === 'NotAllowedError' ||
      name === 'PermissionDeniedError' ||
      name === 'SecurityError'
    ) {
      return 'permission-denied';
    }
    if (
      name === 'NotFoundError' ||
      name === 'DevicesNotFoundError' ||
      name === 'OverconstrainedError'
    ) {
      return 'no-device';
    }
  }
  return 'device-error';
}

function stopStreamTracks(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // Ignore already-ended track cleanup errors
    }
  }
}

/**
 * Dedicated camera lifecycle hook for Mission 05 Stage 4:
 * - Never triggers getUserMedia automatically on mount; only runs when startCamera() is called
 *   after passcode verification succeeds.
 * - Guarantees at most one active MediaStream at any moment (single-flight guard).
 * - Keeps the stream alive across unlimited retakes so browser permissions are never re-prompted.
 * - Supports tablet/mobile front-rear facingMode toggling AND multi-device camera selection.
 * - Captures un-mirrored (true real-world orientation) JPEG DataURL strictly in memory.
 * - Automatically stops all MediaStreamTracks on unmount or explicit stopCamera().
 */
export function useMission05Camera(): UseMission05CameraResult {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>('idle');
  const [errorCode, setErrorCode] = useState<CameraErrorCode | null>(null);
  const [availableCameras, setAvailableCameras] = useState<CameraDeviceOption[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [isSwitching, setIsSwitching] = useState<boolean>(false);

  const streamRef = useRef<MediaStream | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const isRequestingRef = useRef<boolean>(false);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      stopStreamTracks(streamRef.current);
      streamRef.current = null;
    }
    if (isMountedRef.current) {
      setStream(null);
      setStatus('idle');
      setErrorCode(null);
      setIsSwitching(false);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (streamRef.current) {
        stopStreamTracks(streamRef.current);
        streamRef.current = null;
      }
    };
  }, []);

  const refreshVideoDevices = useCallback(async (activeStream: MediaStream) => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return;
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label?.trim() || `攝影機 ${idx + 1}`,
        }));

      const currentTrack = activeStream.getVideoTracks()[0];
      const currentSettings = currentTrack?.getSettings?.();
      const resolvedDeviceId =
        currentSettings?.deviceId ?? videoInputs[0]?.deviceId ?? null;

      const matchedDeviceLabel =
        videoInputs.find((d) => d.deviceId === resolvedDeviceId)?.label ?? '';
      const combinedLabel = `${currentTrack?.label ?? ''} ${matchedDeviceLabel}`.toLowerCase();

      let detectedFacing: 'user' | 'environment' | null = null;
      if (currentSettings?.facingMode === 'environment') {
        detectedFacing = 'environment';
      } else if (currentSettings?.facingMode === 'user') {
        detectedFacing = 'user';
      } else if (/(back|rear|environment|後置|後鏡頭|主鏡頭|外鏡頭)/i.test(combinedLabel)) {
        detectedFacing = 'environment';
      } else if (/(front|user|facetime|前置|前鏡頭|自拍)/i.test(combinedLabel)) {
        detectedFacing = 'user';
      }

      if (isMountedRef.current) {
        setAvailableCameras(videoInputs);
        setActiveDeviceId(resolvedDeviceId);
        if (detectedFacing) {
          setFacingMode(detectedFacing);
        }
      }
    } catch {
      // Enumerating devices is best-effort; core stream remains functional
    }
  }, []);

  const acquireStream = useCallback(
    async (constraintsList: MediaStreamConstraints[]): Promise<boolean> => {
      if (
        typeof window === 'undefined' ||
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        if (isMountedRef.current) {
          setErrorCode('unsupported');
          setStatus('error');
        }
        return false;
      }

      if (isRequestingRef.current) {
        return Boolean(streamRef.current);
      }

      isRequestingRef.current = true;

      try {
        let newStream: MediaStream | null = null;
        let lastError: unknown = null;

        for (const constraints of constraintsList) {
          try {
            newStream = await navigator.mediaDevices.getUserMedia(constraints);
            break;
          } catch (err) {
            lastError = err;
            const code = classifyCameraError(err);
            // If user explicitly denied permission, stop retrying immediately
            if (code === 'permission-denied') {
              throw err;
            }
          }
        }

        if (!newStream) {
          throw lastError ?? new Error('Unable to acquire camera stream');
        }

        // Guard against unmount during async permission prompt
        if (!isMountedRef.current) {
          stopStreamTracks(newStream);
          return false;
        }

        // Stop any previous stream before storing the new one
        if (streamRef.current && streamRef.current !== newStream) {
          stopStreamTracks(streamRef.current);
        }

        streamRef.current = newStream;
        setStream(newStream);
        setErrorCode(null);
        setStatus('active');

        await refreshVideoDevices(newStream);
        return true;
      } catch (err) {
        if (isMountedRef.current) {
          setErrorCode(classifyCameraError(err));
          setStatus('error');
        }
        return false;
      } finally {
        isRequestingRef.current = false;
      }
    },
    [refreshVideoDevices],
  );

  const startCamera = useCallback(async (): Promise<boolean> => {
    // Reuse existing live stream if already active (never double-open)
    if (
      streamRef.current &&
      streamRef.current.getVideoTracks().some((t) => t.readyState === 'live')
    ) {
      setStatus('active');
      setErrorCode(null);
      return true;
    }

    setStatus('requesting');
    setErrorCode(null);

    return acquireStream([
      {
        video: {
          facingMode: { exact: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      },
      {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      },
      {
        video: true,
        audio: false,
      },
    ]);
  }, [acquireStream, facingMode]);

  const selectCameraById = useCallback(
    async (deviceId: string): Promise<void> => {
      if (!deviceId || isRequestingRef.current) return;
      setIsSwitching(true);

      const previousStream = streamRef.current;

      // Attempt seamless switch FIRST while keeping previousStream visible (avoids black screen)
      const switchedSeamlessly = await acquireStream([
        {
          video: {
            deviceId: { exact: deviceId },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        },
      ]);

      // Fallback for mobile devices whose hardware disallows opening two camera lenses simultaneously
      if (!switchedSeamlessly && isMountedRef.current) {
        if (previousStream && streamRef.current === previousStream) {
          stopStreamTracks(previousStream);
          streamRef.current = null;
        }
        await acquireStream([
          {
            video: {
              deviceId: { exact: deviceId },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          },
          {
            video: true,
            audio: false,
          },
        ]);
      }

      if (isMountedRef.current) {
        setIsSwitching(false);
      }
    },
    [acquireStream],
  );

  const switchCamera = useCallback(async (): Promise<void> => {
    if (isRequestingRef.current) return;

    // If multiple distinct camera deviceIds exist, cycle to the next camera cleanly
    if (availableCameras.length >= 2) {
      const currentIdx = availableCameras.findIndex(
        (cam) => cam.deviceId === activeDeviceId,
      );
      const nextCamera =
        availableCameras[(currentIdx + 1 + availableCameras.length) % availableCameras.length];
      if (nextCamera) {
        await selectCameraById(nextCamera.deviceId);
        return;
      }
    }

    // Toggle facingMode while keeping current stream visible until the new stream is ready
    const nextFacing: 'user' | 'environment' =
      facingMode === 'user' ? 'environment' : 'user';
    setIsSwitching(true);

    const previousStream = streamRef.current;

    let ok = await acquireStream([
      {
        video: {
          facingMode: { exact: nextFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      },
      {
        video: {
          facingMode: { ideal: nextFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      },
    ]);

    // Hardware-lock fallback for devices requiring prior lens release before switching facingMode
    if (!ok && isMountedRef.current) {
      if (previousStream && streamRef.current === previousStream) {
        stopStreamTracks(previousStream);
        streamRef.current = null;
      }
      ok = await acquireStream([
        {
          video: {
            facingMode: { exact: nextFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        },
        {
          video: {
            facingMode: { ideal: nextFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        },
        {
          video: true,
          audio: false,
        },
      ]);
    }

    if (isMountedRef.current) {
      if (ok) {
        setFacingMode(nextFacing);
      }
      setIsSwitching(false);
    }
  }, [acquireStream, activeDeviceId, availableCameras, facingMode, selectCameraById]);

  /**
   * Captures the current live video frame into an in-memory JPEG data URL.
   * IMPORTANT: Reads raw video stream data with an explicit identity matrix (no horizontal mirror),
   * so the captured & confirmed photo always restores normal left-right orientation even though
   * the live preview <video> is visually mirrored with CSS scaleX(-1).
   */
  const capturePhoto = useCallback(
    (videoEl: HTMLVideoElement | null): Mission05CapturedPhoto | null => {
      if (!videoEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
        return null;
      }
      if (typeof document === 'undefined') return null;

      const width = videoEl.videoWidth;
      const height = videoEl.videoHeight;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      // Explicit un-mirrored identity transform: preserves true normal left-right orientation
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(videoEl, 0, 0, width, height);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      return {
        dataUrl,
        width,
        height,
        capturedAt: Date.now(),
      };
    },
    [],
  );

  // Allow switching whenever 2+ cameras exist OR on touch/mobile devices that may have front/rear lenses
  const isLikelyTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  const canSwitchCamera = availableCameras.length >= 2 || isLikelyTouchDevice;

  return {
    stream,
    status,
    errorCode,
    availableCameras,
    activeDeviceId,
    facingMode,
    canSwitchCamera,
    isSwitching,
    startCamera,
    switchCamera,
    selectCameraById,
    stopCamera,
    capturePhoto,
  };
}
