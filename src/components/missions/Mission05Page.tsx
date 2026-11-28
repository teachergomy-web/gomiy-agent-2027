import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Home } from 'lucide-react';
import {
  MISSION_05_ASSETS,
  MISSION_05_FADE_HALF_MS,
  MISSION_05_FADE_HOLD_MS,
  MISSION_05_SCAN_HORIZONTAL_MS,
  MISSION_05_SCAN_VERTICAL_MS,
  MISSION_05_SUCCESS_TO_CAMERA_MS,
  MISSION_05_WRONG_ALARM_MS,
  isMission05DoorSequenceScene,
  verifyMission05Passcode,
  type Mission05CapturedPhoto,
  type Mission05DoorSequenceScene,
  type Mission05Scene,
} from '../../config/mission05Data';
import type { GradeLevel } from '../../types/game';
import { soundEngine } from '../../utils/soundEngine';
import { CoreDoorFullScene } from './mission05/CoreDoorFullScene';
import { CoreDoorKeypadZoomScene } from './mission05/CoreDoorKeypadZoomScene';
import { Mission05CoreDoorOpeningScene } from './mission05/Mission05CoreDoorOpeningScene';
import {
  autoCompositeAgentSunglasses,
  composeGomyIdCard,
  preloadLocalFaceLandmarker,
  type ComposedIdCardResult,
} from './mission05/localAgentCompositor';
import type { MiniScreenScanPhase } from './mission05/Mission05MiniFaceScreen';
import { useMission05Camera } from './mission05/useMission05Camera';

interface Mission05PageProps {
  selectedGrade: GradeLevel | null;
  onBackToMissionHub: () => void;
  onBackHome: () => void;
}

/**
 * MISSION 05｜高米研究基地核心門 (Stages 1-5):
 * - Stage 1-3: Core door scene, enlarged difficulty hint note, interactive 4-digit keypad,
 *   unified passcode `3582` validation, 5s red alarm lock & auto-return, blue success state.
 * - Stage 4: Camera permission ONLY after passcode `3582` succeeds, synchronized glowing lens +
 *   left mini face-scan screen + cross-axis horizontal/vertical laser scan, centered large preview
 *   (rear camera default, front camera mirrored), unlimited retakes, non-mirrored photo capture.
 * - Stage 5: 100% free local browser-only Canvas/SVG suit & sunglasses layer compositing with
 *   drag/slider alignment and original-photo fallback -> official transparent-exterior GOMY ID
 *   Card compositing, smooth card-slot ejection, 5-second centered showcase & PNG download.
 *   ZERO Gemini API, ZERO paid API, ZERO third-party upload, ZERO localStorage persistence.
 */
export function Mission05Page({
  selectedGrade,
  onBackToMissionHub,
  onBackHome,
}: Mission05PageProps) {
  const difficulty: GradeLevel = selectedGrade ?? 'basic';

  const [scene, setScene] = useState<Mission05Scene>('fullScene');
  const [hasPlayedNoteEntrance, setHasPlayedNoteEntrance] =
    useState<boolean>(false);
  const [isBlackVeilVisible, setIsBlackVeilVisible] = useState<boolean>(false);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  // Stage 4 scan animation state & strictly in-memory temporary photo / ID card states
  const [scanPhase, setScanPhase] = useState<MiniScreenScanPhase>('standby');
  const [scanProgressPct, setScanProgressPct] = useState<number>(0);
  const [draftPhoto, setDraftPhoto] = useState<Mission05CapturedPhoto | null>(
    null,
  );
  const [composedIdCard, setComposedIdCard] =
    useState<ComposedIdCardResult | null>(null);

  const camera = useMission05Camera();

  const swapTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const wrongAlarmTimerRef = useRef<number | null>(null);
  const successHandoffTimerRef = useRef<number | null>(null);
  const scanTimersRef = useRef<number[]>([]);
  const scanIntervalRef = useRef<number | null>(null);
  const idCardBlobUrlRef = useRef<string | null>(null);
  const pendingScanPhotoRef = useRef<Mission05CapturedPhoto | null>(null);
  const hasTriggeredDoorSequenceRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);

  const revokeIdCardBlobUrl = useCallback(() => {
    if (idCardBlobUrlRef.current) {
      URL.revokeObjectURL(idCardBlobUrlRef.current);
      idCardBlobUrlRef.current = null;
    }
  }, []);

  const clearScanTimers = useCallback(() => {
    if (typeof window === 'undefined') return;
    for (const id of scanTimersRef.current) {
      window.clearTimeout(id);
    }
    scanTimersRef.current = [];
    if (scanIntervalRef.current !== null) {
      window.clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (swapTimerRef.current !== null) {
      window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = null;
    }
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
    if (wrongAlarmTimerRef.current !== null) {
      window.clearTimeout(wrongAlarmTimerRef.current);
      wrongAlarmTimerRef.current = null;
    }
    if (successHandoffTimerRef.current !== null) {
      window.clearTimeout(successHandoffTimerRef.current);
      successHandoffTimerRef.current = null;
    }
    clearScanTimers();
  }, [clearScanTimers]);

  // Guaranteed cleanup of timers, camera stream, door audio, temporary photos & Blob URLs on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearAllTimers();
      camera.stopCamera();
      soundEngine.stopDoorSequenceAudio();
      revokeIdCardBlobUrl();
    };
  }, [clearAllTimers, camera.stopCamera, revokeIdCardBlobUrl]);

  const fadeToScene = useCallback(
    (targetScene: 'fullScene' | 'keypadZoom', playCue: boolean) => {
      if (isTransitioning || scene === targetScene) return;

      clearAllTimers();
      if (playCue) {
        soundEngine.playStepChange();
      }
      setIsTransitioning(true);
      setIsBlackVeilVisible(true);

      // Once leaving fullScene, returning displays the hint note immediately without replaying entrance
      if (scene === 'fullScene') {
        setHasPlayedNoteEntrance(true);
      }

      if (typeof window === 'undefined') {
        setScene(targetScene);
        setIsBlackVeilVisible(false);
        setIsTransitioning(false);
        return;
      }

      swapTimerRef.current = window.setTimeout(() => {
        swapTimerRef.current = null;
        setScene(targetScene);

        revealTimerRef.current = window.setTimeout(() => {
          revealTimerRef.current = null;
          setIsBlackVeilVisible(false);
          setIsTransitioning(false);
        }, MISSION_05_FADE_HOLD_MS);
      }, MISSION_05_FADE_HALF_MS);
    },
    [clearAllTimers, isTransitioning, scene],
  );

  // Stage 3: Exact 5-second wrong-password alarm timer
  useEffect(() => {
    if (scene !== 'wrongPassword') return;
    if (typeof window === 'undefined') return;

    wrongAlarmTimerRef.current = window.setTimeout(() => {
      wrongAlarmTimerRef.current = null;
      fadeToScene('fullScene', false);
    }, MISSION_05_WRONG_ALARM_MS);

    return () => {
      if (wrongAlarmTimerRef.current !== null) {
        window.clearTimeout(wrongAlarmTimerRef.current);
        wrongAlarmTimerRef.current = null;
      }
    };
  }, [fadeToScene, scene]);

  // Stage 4: Request camera ONLY after entering passwordSuccess; once active go DIRECTLY to cameraPreview (zero pre-capture scan)
  const triggerCameraPermissionFlow = useCallback(async () => {
    setScene('cameraRequest');
    // Warm up local on-device MediaPipe face landmarker silently in background
    preloadLocalFaceLandmarker();
    const started = await camera.startCamera();
    if (!isMountedRef.current) return;
    if (started) {
      setScanPhase('standby');
      setScanProgressPct(0);
      setScene('cameraPreview');
    }
  }, [camera.startCamera]);

  useEffect(() => {
    if (scene !== 'passwordSuccess') return;
    if (typeof window === 'undefined') return;

    successHandoffTimerRef.current = window.setTimeout(() => {
      successHandoffTimerRef.current = null;
      void triggerCameraPermissionFlow();
    }, MISSION_05_SUCCESS_TO_CAMERA_MS);

    return () => {
      if (successHandoffTimerRef.current !== null) {
        window.clearTimeout(successHandoffTimerRef.current);
        successHandoffTimerRef.current = null;
      }
    };
  }, [scene, triggerCameraPermissionFlow]);

  // Runs ONLY AFTER post-capture full-frame horizontal + vertical scan finishes
  const runSunglassesAndIdCardCompose = useCallback(
    async (captured: Mission05CapturedPhoto) => {
      if (!isMountedRef.current) return;
      setScene('photoProcessing');

      try {
        const sunglassesResult = await autoCompositeAgentSunglasses(captured);
        if (!isMountedRef.current) return;

        if (!sunglassesResult.ok) {
          soundEngine.playAlert();
          pendingScanPhotoRef.current = null;
          setDraftPhoto(null);
          setScene('photoComposeFailed');
          return;
        }

        const cardResult = await composeGomyIdCard(
          sunglassesResult.portrait.dataUrl,
          MISSION_05_ASSETS.idCardTemplate,
        );
        if (!isMountedRef.current) {
          URL.revokeObjectURL(cardResult.blobUrl);
          return;
        }

        // Release camera & raw draft photo once official ID card is ready; keep composedIdCard alive through finale
        camera.stopCamera();
        pendingScanPhotoRef.current = null;
        setDraftPhoto(null);
        revokeIdCardBlobUrl();
        idCardBlobUrlRef.current = cardResult.blobUrl;
        setComposedIdCard(cardResult);
        soundEngine.playCardEject();
        setScene('idCardShowcase');
      } catch {
        if (!isMountedRef.current) return;
        soundEngine.playAlert();
        pendingScanPhotoRef.current = null;
        setDraftPhoto(null);
        setScene('photoComposeFailed');
      }
    },
    [camera.stopCamera, revokeIdCardBlobUrl],
  );

  // Post-capture full-frame cross-axis scan sequence (Horizontal 100% top->bottom, then Vertical 100% left->right)
  useEffect(() => {
    if (scene !== 'identityScan') return;
    if (typeof window === 'undefined') return;

    clearScanTimers();
    const totalActiveScanMs =
      MISSION_05_SCAN_HORIZONTAL_MS + MISSION_05_SCAN_VERTICAL_MS;
    const scanCompleteHoldMs = 650;
    const scanStartedAt = Date.now();

    setScanPhase('horizontal');
    setScanProgressPct(2);
    soundEngine.playScanSweep('horizontal');

    scanIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - scanStartedAt;
      const pct = Math.min(99, Math.round((elapsed / totalActiveScanMs) * 100));
      setScanProgressPct(pct);
    }, 75);

    const tVertical = window.setTimeout(() => {
      setScanPhase('vertical');
      soundEngine.playScanSweep('vertical');
    }, MISSION_05_SCAN_HORIZONTAL_MS);

    const tComplete = window.setTimeout(() => {
      if (scanIntervalRef.current !== null) {
        window.clearInterval(scanIntervalRef.current);
        scanIntervalRef.current = null;
      }
      setScanProgressPct(100);
      setScanPhase('complete');
      soundEngine.playSelectGrade();
    }, totalActiveScanMs);

    const tCompose = window.setTimeout(() => {
      const frozenPhoto = pendingScanPhotoRef.current;
      if (!frozenPhoto) {
        setScene('photoComposeFailed');
        return;
      }
      void runSunglassesAndIdCardCompose(frozenPhoto);
    }, totalActiveScanMs + scanCompleteHoldMs);

    scanTimersRef.current = [tVertical, tComplete, tCompose];

    return () => {
      clearScanTimers();
    };
  }, [clearScanTimers, runSunglassesAndIdCardCompose, scene]);

  const handleOpenKeypadZoom = useCallback(() => {
    if (scene !== 'fullScene' || isTransitioning) return;
    fadeToScene('keypadZoom', true);
  }, [fadeToScene, isTransitioning, scene]);

  const handleReturnToFullScene = useCallback(() => {
    if (scene !== 'keypadZoom' || isTransitioning) {
      return;
    }
    fadeToScene('fullScene', true);
  }, [fadeToScene, isTransitioning, scene]);

  const handleValidatePasscode = useCallback(
    (code: string) => {
      if (scene !== 'keypadZoom' || isTransitioning) return;

      if (verifyMission05Passcode(code)) {
        soundEngine.playSecurityUnlock();
        setScene('passwordSuccess');
      } else {
        soundEngine.playSecurityAlarm();
        setScene('wrongPassword');
      }
    },
    [isTransitioning, scene],
  );

  const handleRetryCamera = useCallback(() => {
    soundEngine.playKeyTap();
    void triggerCameraPermissionFlow();
  }, [triggerCameraPermissionFlow]);

  const handleBackFromCameraError = useCallback(() => {
    soundEngine.playStepChange();
    clearAllTimers();
    camera.stopCamera();
    revokeIdCardBlobUrl();
    setDraftPhoto(null);
    setComposedIdCard(null);
    setScanPhase('standby');
    setScanProgressPct(0);
    setScene('keypadZoom');
  }, [camera.stopCamera, clearAllTimers, revokeIdCardBlobUrl]);

  // Capture normal-orientation photo -> freeze photo -> start full-frame horizontal/vertical scan -> sunglasses & ID card
  const handleCapturePhoto = useCallback(
    (videoEl: HTMLVideoElement | null) => {
      if (scene !== 'cameraPreview') return;
      const captured = camera.capturePhoto(videoEl);
      if (!captured) return;

      soundEngine.playPhotoCapture();
      // Keep MediaStream alive during scan + processing so retake returns instantaneously if detection fails
      pendingScanPhotoRef.current = captured;
      setDraftPhoto(captured);
      setScene('identityScan');
    },
    [camera.capturePhoto, scene],
  );

  // Unlimited direct retake back to cameraPreview without re-entering passcode
  const handleRetakePhoto = useCallback(async () => {
    if (scene !== 'photoComposeFailed') return;
    soundEngine.playKeyTap();
    pendingScanPhotoRef.current = null;
    setDraftPhoto(null);
    setScanPhase('standby');
    setScanProgressPct(0);

    if (camera.stream) {
      setScene('cameraPreview');
      return;
    }

    const restarted = await camera.startCamera();
    if (!isMountedRef.current) return;
    setScene(restarted ? 'cameraPreview' : 'cameraRequest');
  }, [camera.startCamera, camera.stream, scene]);

  // Clicking anywhere on the ID card showcase directly triggers the 10-second door opening strictly ONCE (preserving composedIdCard for finale!)
  const handleIdCardShowcaseComplete = useCallback(() => {
    if (hasTriggeredDoorSequenceRef.current) return;
    hasTriggeredDoorSequenceRef.current = true;
    clearAllTimers();
    camera.stopCamera();
    pendingScanPhotoRef.current = null;
    setDraftPhoto(null);
    setHasPlayedNoteEntrance(true);
    setScene('doorUnlock');
  }, [camera.stopCamera, clearAllTimers]);

  // Skip photo capture & ID card generation and proceed directly to core door opening animation (no ID card in finale)
  const handleSkipPhotoAndOpenDoor = useCallback(() => {
    if (hasTriggeredDoorSequenceRef.current) return;
    hasTriggeredDoorSequenceRef.current = true;
    soundEngine.playStepChange();
    clearAllTimers();
    camera.stopCamera();
    revokeIdCardBlobUrl();
    pendingScanPhotoRef.current = null;
    setDraftPhoto(null);
    setComposedIdCard(null);
    setScanPhase('standby');
    setScanProgressPct(0);
    setHasPlayedNoteEntrance(true);
    setScene('doorUnlock');
  }, [camera.stopCamera, clearAllTimers, revokeIdCardBlobUrl]);

  const handleDoorPhaseChange = useCallback(
    (nextPhase: Mission05DoorSequenceScene) => {
      setScene((prev) => (prev === nextPhase ? prev : nextPhase));
    },
    [],
  );

  const handleNoteEntranceComplete = useCallback(() => {
    setHasPlayedNoteEntrance(true);
  }, []);

  const cleanupSessionAndExit = useCallback(
    (exitFn: () => void) => {
      clearAllTimers();
      camera.stopCamera();
      soundEngine.stopDoorSequenceAudio();
      revokeIdCardBlobUrl();
      pendingScanPhotoRef.current = null;
      setDraftPhoto(null);
      setComposedIdCard(null);
      exitFn();
    },
    [camera.stopCamera, clearAllTimers, revokeIdCardBlobUrl],
  );

  const handleBackToHubSafe = useCallback(() => {
    cleanupSessionAndExit(onBackToMissionHub);
  }, [cleanupSessionAndExit, onBackToMissionHub]);

  const handleBackHomeSafe = useCallback(() => {
    cleanupSessionAndExit(onBackHome);
  }, [cleanupSessionAndExit, onBackHome]);

  return (
    <section
      aria-label="MISSION 05｜高米研究基地核心門"
      data-mission05-root-state={scene}
      className="relative flex h-full min-h-0 w-full items-center justify-center overflow-hidden bg-[#050A12]"
      style={{ containerType: 'size' }}
    >
      {/* Preload zoomed keypad, official GOMY ID card & Stage 6 research lab interior */}
      <div className="hidden" aria-hidden="true">
        <img src={MISSION_05_ASSETS.keypadZoomScene} alt="" />
        <img src={MISSION_05_ASSETS.idCardTemplate} alt="" />
        <img src={MISSION_05_ASSETS.researchLabInterior} alt="" />
      </div>

      {/* Minimal Floating Top-Left Return Controls (Matches Sound Toggle Safe Zone, Zero Extra Chrome) */}
      <nav
        aria-label="任務導覽控制"
        className="pointer-events-none absolute left-3 top-2.5 sm:left-4 sm:top-3 z-30 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={handleBackToHubSafe}
          className="pointer-events-auto hq-metallic-surface group inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 border border-[#00D9F5]/35 px-3 py-1.5 text-xs sm:text-sm font-medium tracking-wider text-[#D5E9F8] transition-all duration-200 hover:border-[#00D9F5]/85 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.97] whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft
            aria-hidden="true"
            className="h-3.5 w-3.5 text-[#00D9F5] transition-transform duration-200 group-hover:-translate-x-0.5"
          />
          <span>返回任務選單</span>
        </button>

        <button
          type="button"
          onClick={handleBackHomeSafe}
          className="pointer-events-auto hq-metallic-surface group inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 border border-[#00D9F5]/25 px-3 py-1.5 text-xs sm:text-sm font-medium tracking-wider text-[#A7C4DD] transition-all duration-200 hover:border-[#00D9F5]/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.97] whitespace-nowrap cursor-pointer"
        >
          <Home aria-hidden="true" className="h-3.5 w-3.5 text-[#7BDFF2]" />
          <span className="hidden sm:inline">返回首頁</span>
        </button>
      </nav>

      {/* Locked 16:9 Full-Viewport Scene Canvas (1672:941 exact original aspect ratio, zero distortion) */}
      <div
        className="relative overflow-hidden bg-[#050A12]"
        style={{
          width: 'min(100cqw, calc(100cqh * 1672 / 941))',
          height: 'min(100cqh, calc(100cqw * 941 / 1672))',
          containerType: 'size',
        }}
      >
        {scene === 'fullScene' ? (
          <CoreDoorFullScene
            difficulty={difficulty}
            shouldAnimateNoteEntrance={!hasPlayedNoteEntrance}
            isTransitioning={isTransitioning}
            onNoteEntranceComplete={handleNoteEntranceComplete}
            onOpenKeypadZoom={handleOpenKeypadZoom}
          />
        ) : isMission05DoorSequenceScene(scene) ? (
          <Mission05CoreDoorOpeningScene
            completedIdCard={composedIdCard}
            onPhaseChange={handleDoorPhaseChange}
          />
        ) : (
          <CoreDoorKeypadZoomScene
            sceneState={scene}
            isTransitioning={isTransitioning}
            scanPhase={scanPhase}
            scanProgressPct={scanProgressPct}
            stream={camera.stream}
            cameraError={camera.errorCode}
            availableCameras={camera.availableCameras}
            activeDeviceId={camera.activeDeviceId}
            cameraFacingMode={camera.facingMode}
            canSwitchCamera={camera.canSwitchCamera}
            isSwitchingCamera={camera.isSwitching}
            capturedPhoto={draftPhoto}
            composedIdCard={composedIdCard}
            onValidatePasscode={handleValidatePasscode}
            onReturnToFullScene={handleReturnToFullScene}
            onRetryCamera={handleRetryCamera}
            onBackFromCameraError={handleBackFromCameraError}
            onSwitchCamera={() => void camera.switchCamera()}
            onSelectCameraById={(id) => void camera.selectCameraById(id)}
            onCapturePhoto={(videoEl) => void handleCapturePhoto(videoEl)}
            onSkipPhoto={handleSkipPhotoAndOpenDoor}
            onRetakePhoto={() => void handleRetakePhoto()}
            onIdCardShowcaseComplete={handleIdCardShowcaseComplete}
          />
        )}

        {/* Smooth Fade-to-Black Transition Veil (~0.43s total round-trip, zero flicker) */}
        <div
          aria-hidden="true"
          data-mission05-fade-veil={isBlackVeilVisible ? 'visible' : 'hidden'}
          className="pointer-events-none absolute inset-0 z-40 bg-black transition-opacity ease-in-out"
          style={{
            opacity: isBlackVeilVisible ? 1 : 0,
            transitionDuration: `${MISSION_05_FADE_HALF_MS}ms`,
          }}
        />
      </div>
    </section>
  );
}
