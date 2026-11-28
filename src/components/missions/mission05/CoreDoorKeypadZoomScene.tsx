import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, ScanFace } from 'lucide-react';
import {
  MISSION_05_ASSETS,
  MISSION_05_CAMERA_LENS,
  MISSION_05_CODE_LENGTH,
  MISSION_05_DIGIT_SLOTS,
  MISSION_05_KEYPAD_BUTTONS,
  MISSION_05_PANEL_FRAME,
  MISSION_05_SUCCESS_SUBTEXT_DELAY_MS,
  type KeypadActionKey,
  type Mission05CapturedPhoto,
  type Mission05DoorSequenceScene,
  type Mission05Scene,
} from '../../../config/mission05Data';
import { soundEngine } from '../../../utils/soundEngine';
import type { ComposedIdCardResult } from './localAgentCompositor';
import { Mission05IdCardShowcase } from './Mission05IdCardShowcase';
import { Mission05IdentityOverlay } from './Mission05IdentityOverlay';
import {
  Mission05MiniFaceScreen,
  type MiniScreenScanPhase,
} from './Mission05MiniFaceScreen';
import type { CameraDeviceOption, CameraErrorCode } from './useMission05Camera';

export type KeypadStageScene = Exclude<
  Mission05Scene,
  'fullScene' | Mission05DoorSequenceScene
>;

interface CoreDoorKeypadZoomSceneProps {
  sceneState: KeypadStageScene;
  isTransitioning: boolean;
  scanPhase: MiniScreenScanPhase;
  scanProgressPct: number;
  stream: MediaStream | null;
  cameraError: CameraErrorCode | null;
  availableCameras: readonly CameraDeviceOption[];
  activeDeviceId: string | null;
  cameraFacingMode: 'user' | 'environment';
  canSwitchCamera: boolean;
  isSwitchingCamera: boolean;
  capturedPhoto: Mission05CapturedPhoto | null;
  composedIdCard: ComposedIdCardResult | null;
  onValidatePasscode: (code: string) => void;
  onReturnToFullScene: () => void;
  onRetryCamera: () => void;
  onBackFromCameraError: () => void;
  onSwitchCamera: () => void;
  onSelectCameraById: (deviceId: string) => void;
  onCapturePhoto: (videoEl: HTMLVideoElement | null) => void;
  onSkipPhoto: () => void;
  onRetakePhoto: () => void;
  onIdCardShowcaseComplete: () => void;
}

/**
 * MISSION 05 Interactive Security Keypad, Verification & Automatic Identity Recognition Canvas:
 * Preserves all keypad entry, 5s red alarm, and bright cyan success behaviors while seamlessly
 * hosting camera permission, cross-axis facial scan, synchronized left mini face-scan screen,
 * centered large live preview, automatic local eye-aligned sunglasses + GOMY ID card creation,
 * strict failure retake handling, and 5-second ID card showcase with auto PNG download.
 */
export function CoreDoorKeypadZoomScene({
  sceneState,
  isTransitioning,
  scanPhase,
  scanProgressPct,
  stream,
  cameraError,
  availableCameras,
  activeDeviceId,
  cameraFacingMode,
  canSwitchCamera,
  isSwitchingCamera,
  capturedPhoto,
  composedIdCard,
  onValidatePasscode,
  onReturnToFullScene,
  onRetryCamera,
  onBackFromCameraError,
  onSwitchCamera,
  onSelectCameraById,
  onCapturePhoto,
  onSkipPhoto,
  onRetakePhoto,
  onIdCardShowcaseComplete,
}: CoreDoorKeypadZoomSceneProps) {
  const [enteredDigits, setEnteredDigits] = useState<string>('');
  const [pressedKey, setPressedKey] = useState<KeypadActionKey | null>(null);
  const [incompleteNotice, setIncompleteNotice] = useState<boolean>(false);
  const [showIdentityPrepPrompt, setShowIdentityPrepPrompt] =
    useState<boolean>(false);

  const pressTimerRef = useRef<number | null>(null);
  const successPromptTimerRef = useRef<number | null>(null);

  const isWrongState = sceneState === 'wrongPassword';
  const isPasswordSuccessState = sceneState === 'passwordSuccess';
  const isCameraOverlayStage =
    sceneState === 'cameraRequest' ||
    sceneState === 'identityScan' ||
    sceneState === 'cameraPreview' ||
    sceneState === 'photoProcessing' ||
    sceneState === 'photoComposeFailed';
  const isShowcaseStage = sceneState === 'idCardShowcase';
  const isIdentityStage = isCameraOverlayStage || isShowcaseStage;
  const isPanelShiftedLeft =
    sceneState === 'identityScan' ||
    sceneState === 'cameraPreview' ||
    sceneState === 'photoProcessing';
  const isSuccessVisual = isPasswordSuccessState || isIdentityStage;
  const isInputLocked = isTransitioning || isWrongState || isSuccessVisual;

  const clearPressTimer = useCallback(() => {
    if (pressTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPressTimer();
      if (
        successPromptTimerRef.current !== null &&
        typeof window !== 'undefined'
      ) {
        window.clearTimeout(successPromptTimerRef.current);
        successPromptTimerRef.current = null;
      }
    };
  }, [clearPressTimer]);

  // Reset digits cleanly when returning to keypadZoom from an aborted camera error
  useEffect(() => {
    if (sceneState === 'keypadZoom') {
      setEnteredDigits('');
      setIncompleteNotice(false);
    }
  }, [sceneState]);

  // Sequence "密碼驗證成功" -> "啟動身分辨識程序" smoothly upon entering passwordSuccess
  useEffect(() => {
    if (!isPasswordSuccessState) {
      setShowIdentityPrepPrompt(false);
      return;
    }
    if (typeof window === 'undefined') {
      setShowIdentityPrepPrompt(true);
      return;
    }
    successPromptTimerRef.current = window.setTimeout(() => {
      successPromptTimerRef.current = null;
      setShowIdentityPrepPrompt(true);
    }, MISSION_05_SUCCESS_SUBTEXT_DELAY_MS);

    return () => {
      if (successPromptTimerRef.current !== null) {
        window.clearTimeout(successPromptTimerRef.current);
        successPromptTimerRef.current = null;
      }
    };
  }, [isPasswordSuccessState]);

  const triggerPressFeedback = useCallback(
    (key: KeypadActionKey) => {
      clearPressTimer();
      setPressedKey(key);
      if (typeof window !== 'undefined') {
        pressTimerRef.current = window.setTimeout(() => {
          pressTimerRef.current = null;
          setPressedKey(null);
        }, 140);
      }
    },
    [clearPressTimer],
  );

  const handleKeypadPress = useCallback(
    (key: KeypadActionKey) => {
      if (isInputLocked) return;
      triggerPressFeedback(key);

      if (key === 'delete') {
        soundEngine.playKeyTap();
        setEnteredDigits((prev) => prev.slice(0, -1));
        setIncompleteNotice(false);
        return;
      }

      if (key === 'confirm') {
        if (enteredDigits.length < MISSION_05_CODE_LENGTH) {
          soundEngine.playAlert();
          setIncompleteNotice(true);
          return;
        }

        setIncompleteNotice(false);
        onValidatePasscode(enteredDigits);
        return;
      }

      // Digit key '0'..'9': append up to 4 digits max
      if (enteredDigits.length >= MISSION_05_CODE_LENGTH) {
        soundEngine.playKeyTap();
        return;
      }

      soundEngine.playKeyTap();
      setEnteredDigits((prev) =>
        prev.length < MISSION_05_CODE_LENGTH ? prev + key : prev,
      );
      setIncompleteNotice(false);
    },
    [enteredDigits, isInputLocked, onValidatePasscode, triggerPressFeedback],
  );

  const miniScreenPhase: MiniScreenScanPhase =
    sceneState === 'identityScan'
      ? scanPhase
      : sceneState === 'photoProcessing' ||
          sceneState === 'photoComposeFailed' ||
          sceneState === 'idCardShowcase'
        ? 'complete'
        : 'standby';

  const miniScreenProgress =
    sceneState === 'identityScan'
      ? scanProgressPct
      : sceneState === 'photoProcessing' ||
          sceneState === 'photoComposeFailed' ||
          sceneState === 'idCardShowcase'
        ? 100
        : 0;

  const isLensBoosted =
    sceneState === 'identityScan' &&
    (scanPhase === 'horizontal' || scanPhase === 'vertical');

  return (
    <div
      data-mission05-scene={sceneState}
      className={`relative h-full w-full overflow-hidden bg-[#18212C] select-none ${
        isWrongState ? 'animate-hq-wrong-shake' : ''
      }`}
    >
      {/* Seamless Metallic Bulkhead Fill Visible When Panel Glides Left for Large Camera Preview */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 90% at 68% 48%, rgba(16, 42, 66, 0.72) 0%, rgba(11, 20, 32, 0.96) 75%, rgba(6, 12, 22, 1) 100%)',
        }}
      />

      {/* Unified Security Panel Layer (Glides left to -29% so left mini-screen stays clearly visible at 2.3%..15.5% while large preview centers at 50%) */}
      <div
        data-mission05-panel-layer="true"
        data-panel-shifted={isPanelShiftedLeft ? 'true' : 'false'}
        className="absolute inset-0 transition-transform duration-500 ease-out"
        style={{
          transform: isPanelShiftedLeft ? 'translateX(-29%)' : 'translateX(0%)',
        }}
      >
        {/* Dedicated Zoomed-In Security Panel Background */}
        <img
          src={MISSION_05_ASSETS.keypadZoomScene}
          alt="高米研究基地核心門密碼鎖放大畫面"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain transition-[filter] duration-300"
          style={{
            filter: isWrongState
              ? 'hue-rotate(155deg) saturate(1.85) brightness(0.92) contrast(1.12)'
              : isSuccessVisual
                ? 'brightness(1.16) saturate(1.45) contrast(1.06)'
                : 'none',
          }}
        />

        {/* Ambient Atmospheric Alert / Authorization Perimeter Veil */}
        {isWrongState && (
          <div
            aria-hidden="true"
            data-mission05-alarm-glow="true"
            className="pointer-events-none absolute inset-0 z-[5]"
            style={{
              background:
                'radial-gradient(ellipse 68% 72% at 50% 46%, rgba(255, 36, 56, 0.14) 0%, rgba(227, 32, 48, 0.28) 60%, rgba(120, 8, 20, 0.56) 100%)',
            }}
          />
        )}

        {isSuccessVisual && (
          <div
            aria-hidden="true"
            data-mission05-success-glow="true"
            className="pointer-events-none absolute inset-0 z-[5]"
            style={{
              background:
                'radial-gradient(ellipse 66% 70% at 50% 46%, rgba(0, 229, 255, 0.16) 0%, rgba(14, 165, 233, 0.22) 56%, rgba(4, 32, 68, 0.34) 100%)',
            }}
          />
        )}

        {/* Security Panel Perimeter Tech Halo */}
        {(isWrongState || isSuccessVisual) && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute z-[8] rounded-[2.2cqw] ${
              isWrongState ? 'animate-pulse' : 'animate-hq-glow'
            }`}
            style={{
              left: `${MISSION_05_PANEL_FRAME.leftPct}%`,
              top: `${MISSION_05_PANEL_FRAME.topPct}%`,
              width: `${MISSION_05_PANEL_FRAME.widthPct}%`,
              height: `${MISSION_05_PANEL_FRAME.heightPct}%`,
              border: isWrongState
                ? '0.28cqw solid rgba(255, 72, 88, 0.85)'
                : '0.28cqw solid rgba(56, 228, 255, 0.9)',
              boxShadow: isWrongState
                ? '0 0 2.6cqw rgba(255, 38, 58, 0.78), inset 0 0 2.4cqw rgba(255, 38, 58, 0.42)'
                : '0 0 3.0cqw rgba(0, 224, 255, 0.82), 0 0 5.5cqw rgba(37, 150, 255, 0.45), inset 0 0 2.2cqw rgba(56, 228, 255, 0.35)',
            }}
          />
        )}

        {/* Glowing Camera Lens Activation Indicator (Intensifies during Stage 4 scan) */}
        {isSuccessVisual && (
          <div
            aria-hidden="true"
            data-mission05-camera-lens-glow="true"
            data-lens-boosted={isLensBoosted ? 'true' : 'false'}
            className="pointer-events-none absolute z-10 flex items-center justify-center transition-transform duration-500"
            style={{
              left: `${MISSION_05_CAMERA_LENS.leftPct}%`,
              top: `${MISSION_05_CAMERA_LENS.topPct}%`,
              width: `${MISSION_05_CAMERA_LENS.widthPct}%`,
              height: `${MISSION_05_CAMERA_LENS.heightPct}%`,
              transform: isLensBoosted ? 'scale(1.22)' : 'scale(1)',
            }}
          >
            {/* Outer Pulsing Cyan Optical Halo */}
            <span
              className="animate-ping absolute h-[78%] w-[78%] rounded-full border-2 border-[#7DF9FF]/85"
              style={{ animationDuration: isLensBoosted ? '1.05s' : '1.6s' }}
            />
            {/* Core Luminous Blue-Cyan Camera Lens Glow */}
            <span
              className="h-[68%] w-[68%] rounded-full transition-all duration-500"
              style={{
                background: isLensBoosted
                  ? 'radial-gradient(circle, rgba(245, 255, 255, 1) 0%, rgba(72, 244, 255, 0.95) 42%, rgba(0, 178, 255, 0.62) 74%, transparent 100%)'
                  : 'radial-gradient(circle, rgba(224, 254, 255, 0.92) 0%, rgba(0, 229, 255, 0.78) 38%, rgba(30, 144, 255, 0.42) 70%, transparent 100%)',
                boxShadow: isLensBoosted
                  ? '0 0 2.2cqw rgba(92, 248, 255, 1), 0 0 4.4cqw rgba(0, 217, 245, 0.95)'
                  : '0 0 1.4cqw rgba(0, 229, 255, 0.95), 0 0 2.8cqw rgba(56, 189, 248, 0.85)',
              }}
            />
          </div>
        )}

        {/* Synchronized Left Mini Face-Scan Screen (Always active during Stage 4 scan/preview/confirm) */}
        {isIdentityStage && (
          <Mission05MiniFaceScreen
            phase={miniScreenPhase}
            progressPct={miniScreenProgress}
          />
        )}

        {/* 4 Real Digit Display Slots Precisely Aligned Over the Painted Display Boxes */}
        <div
          aria-label="已輸入的密碼顯示區"
          aria-live="polite"
          data-mission05-digit-display={enteredDigits}
          className="pointer-events-none absolute inset-0 z-10"
        >
          {MISSION_05_DIGIT_SLOTS.map((slot, index) => {
            const digit = enteredDigits[index] ?? '';
            return (
              <div
                key={index}
                data-digit-slot={index}
                className={`absolute flex items-center justify-center rounded-[0.42cqw] transition-all duration-200 ${
                  isWrongState ? 'animate-hq-error-blink border-2' : ''
                }`}
                style={{
                  left: `${slot.leftPct}%`,
                  top: `${slot.topPct}%`,
                  width: `${slot.widthPct}%`,
                  height: `${slot.heightPct}%`,
                  ...(isSuccessVisual
                    ? {
                        border: '0.18cqw solid rgba(138, 246, 255, 0.95)',
                        backgroundColor: 'rgba(0, 198, 255, 0.24)',
                        boxShadow:
                          '0 0 1.3cqw rgba(0, 229, 255, 0.9), inset 0 0 0.85cqw rgba(165, 248, 255, 0.65)',
                      }
                    : {}),
                }}
              >
                {digit && (
                  <span
                    className={`font-bold leading-none tabular-nums ${
                      isWrongState
                        ? 'text-[#FFE4E7]'
                        : isSuccessVisual
                          ? 'text-[#E8FEFF]'
                          : 'text-[#B8FBFF]'
                    }`}
                    style={{
                      fontFamily: 'var(--font-tech)',
                      fontSize: '3.15cqw',
                      textShadow: isWrongState
                        ? '0 0 0.9cqw rgba(255, 64, 80, 0.95), 0 0 0.25cqw rgba(255, 255, 255, 0.85)'
                        : isSuccessVisual
                          ? '0 0 1.1cqw rgba(0, 238, 255, 1), 0 0 0.35cqw rgba(255, 255, 255, 0.95)'
                          : '0 0 0.75cqw rgba(0, 229, 255, 0.92), 0 0 0.22cqw rgba(255, 255, 255, 0.85)',
                    }}
                  >
                    {digit}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* 12 Transparent Interactive Keypad Hitbox Buttons Precisely Aligned Over Painted Keys */}
        <div
          role="group"
          aria-label="核心門電子密碼鎖按鍵"
          className="absolute inset-0 z-20"
        >
          {MISSION_05_KEYPAD_BUTTONS.map((btn) => {
            const isPressed = pressedKey === btn.key && !isInputLocked;
            const isConfirm = btn.key === 'confirm';
            return (
              <button
                key={btn.key}
                type="button"
                data-keypad-key={btn.key}
                disabled={isInputLocked}
                onClick={() => handleKeypadPress(btn.key)}
                aria-label={btn.ariaLabel}
                className="absolute cursor-pointer rounded-[0.55cqw] bg-transparent p-0 transition-all duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF]/85 disabled:cursor-not-allowed"
                style={{
                  left: `${btn.leftPct}%`,
                  top: `${btn.topPct}%`,
                  width: `${btn.widthPct}%`,
                  height: `${btn.heightPct}%`,
                  transform: isPressed ? 'scale(0.94)' : 'scale(1)',
                  boxShadow: isPressed
                    ? isConfirm
                      ? 'inset 0 0 0.9cqw rgba(110, 255, 165, 0.55), 0 0 0.85cqw rgba(74, 222, 128, 0.65)'
                      : 'inset 0 0 0.9cqw rgba(0, 229, 255, 0.45), 0 0 0.75cqw rgba(0, 229, 255, 0.5)'
                    : 'none',
                  backgroundColor: isPressed
                    ? isConfirm
                      ? 'rgba(74, 222, 128, 0.16)'
                      : 'rgba(0, 229, 255, 0.14)'
                    : 'transparent',
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Stage 3 Status Readouts (Wrong Alarm / Password Success / Incomplete Notice) */}
      {isWrongState && (
        <div
          role="alert"
          aria-live="assertive"
          data-mission05-status-banner="wrongPassword"
          className="pointer-events-none absolute bottom-[3.2%] left-1/2 z-30 -translate-x-1/2"
        >
          <div className="animate-hq-error-blink inline-flex items-center gap-[0.8cqw] border-2 border-[#FF5464] bg-[#2D0810]/94 px-[2.4cqw] py-[0.8cqw] text-[1.75cqw] font-black tracking-[0.16em] text-[#FFE8EB] shadow-[0_0_32px_rgba(255,54,74,0.72)] whitespace-nowrap backdrop-blur-sm">
            <AlertTriangle
              aria-hidden="true"
              className="h-[1.9cqw] w-[1.9cqw] shrink-0 text-[#FF6B78]"
            />
            <span>密碼錯誤！請重新輸入</span>
          </div>
        </div>
      )}

      {isPasswordSuccessState && (
        <div
          role="status"
          aria-live="polite"
          data-mission05-status-banner="passwordSuccess"
          className="pointer-events-none absolute bottom-[2.4%] left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-[0.55cqw]"
        >
          <div className="animate-hq-success inline-flex items-center gap-[0.8cqw] border-2 border-[#4CE8FF] bg-[#062238]/94 px-[2.4cqw] py-[0.68cqw] text-[1.72cqw] font-black tracking-[0.18em] text-[#E6FDFF] shadow-[0_0_34px_rgba(0,229,255,0.68)] whitespace-nowrap backdrop-blur-sm">
            <CheckCircle2
              aria-hidden="true"
              className="h-[1.85cqw] w-[1.85cqw] shrink-0 text-[#52F3FF]"
            />
            <span>密碼驗證成功</span>
          </div>

          {showIdentityPrepPrompt && (
            <div
              data-mission05-identity-prep="true"
              className="animate-hq-success inline-flex items-center gap-[0.65cqw] border border-[#00D9F5]/80 bg-[#05182B]/92 px-[1.9cqw] py-[0.45cqw] text-[1.32cqw] font-bold tracking-[0.2em] text-[#9CF6FF] shadow-[0_0_24px_rgba(0,217,245,0.45)] whitespace-nowrap backdrop-blur-sm"
            >
              <ScanFace
                aria-hidden="true"
                className="h-[1.45cqw] w-[1.45cqw] shrink-0 text-[#4CE8FF]"
              />
              <span>啟動身分辨識程序</span>
            </div>
          )}
        </div>
      )}

      {!isWrongState && !isSuccessVisual && incompleteNotice && (
        <div
          role="status"
          aria-live="polite"
          data-mission05-status-banner="incomplete"
          className="pointer-events-none absolute bottom-[3.6%] left-1/2 z-20 -translate-x-1/2"
        >
          <div
            className="border border-[#FF6B78]/75 bg-[#260910]/90 px-[1.9cqw] py-[0.55cqw] text-[1.35cqw] font-bold tracking-[0.14em] text-[#FFB2B9] shadow-[0_0_20px_rgba(227,66,80,0.38)] whitespace-nowrap backdrop-blur-sm"
            style={{ fontFamily: 'var(--font-tech), var(--font-display)' }}
          >
            請輸入完整密碼
          </div>
        </div>
      )}

      {/* Identity Overlay (Camera Permission / Cross-Axis Scan / Large Preview / Auto Processing / Failure Retake) */}
      {isCameraOverlayStage && (
        <Mission05IdentityOverlay
          sceneState={sceneState}
          scanPhase={scanPhase}
          scanProgressPct={scanProgressPct}
          stream={stream}
          cameraError={cameraError}
          availableCameras={availableCameras}
          activeDeviceId={activeDeviceId}
          cameraFacingMode={cameraFacingMode}
          canSwitchCamera={canSwitchCamera}
          isSwitchingCamera={isSwitchingCamera}
          capturedPhoto={capturedPhoto}
          onRetryCamera={onRetryCamera}
          onBackFromCameraError={onBackFromCameraError}
          onSwitchCamera={onSwitchCamera}
          onSelectCameraById={onSelectCameraById}
          onCapturePhoto={onCapturePhoto}
          onSkipPhoto={onSkipPhoto}
          onRetakePhoto={onRetakePhoto}
        />
      )}

      {/* Official GOMY ID Card Ejection, Auto PNG Download, 5-Second Showcase & Door Opening Handoff */}
      {isShowcaseStage && composedIdCard && (
        <Mission05IdCardShowcase
          idCard={composedIdCard}
          onShowcaseComplete={onIdCardShowcaseComplete}
        />
      )}

      {/* Return to Full Core Door Scene Control (Only active in keypadZoom) */}
      {!isWrongState && !isSuccessVisual && (
        <div className="absolute bottom-[3.2%] left-[2.6%] z-20">
          <button
            type="button"
            data-mission05-return-fullscene="true"
            disabled={isTransitioning}
            onClick={onReturnToFullScene}
            className="hq-metallic-surface group inline-flex items-center gap-[0.65cqw] border border-[#00D9F5]/55 px-[1.45cqw] py-[0.65cqw] text-[1.15cqw] font-bold tracking-[0.12em] text-[#E4F6FF] shadow-[0_6px_22px_rgba(0,0,0,0.68),0_0_18px_rgba(0,217,245,0.2)] transition-all duration-200 hover:border-[#00E5FF] hover:text-white hover:shadow-[0_6px_26px_rgba(0,0,0,0.75),0_0_24px_rgba(0,217,245,0.42)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.97] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft
              aria-hidden="true"
              className="h-[1.25cqw] w-[1.25cqw] text-[#00D9F5] transition-transform duration-200 group-hover:-translate-x-[0.25cqw]"
            />
            <span>返回核心門場景</span>
          </button>
        </div>
      )}
    </div>
  );
}
