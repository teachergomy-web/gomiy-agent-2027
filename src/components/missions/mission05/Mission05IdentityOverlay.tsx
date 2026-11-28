import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  ScanFace,
  SkipForward,
  Sparkles,
  SwitchCamera,
} from 'lucide-react';
import type {
  Mission05CapturedPhoto,
  Mission05Scene,
} from '../../../config/mission05Data';
import type { CameraErrorCode, CameraDeviceOption } from './useMission05Camera';
import type { MiniScreenScanPhase } from './Mission05MiniFaceScreen';

type IdentityOverlayScene = Extract<
  Mission05Scene,
  | 'cameraRequest'
  | 'identityScan'
  | 'cameraPreview'
  | 'photoProcessing'
  | 'photoComposeFailed'
>;

interface Mission05IdentityOverlayProps {
  sceneState: IdentityOverlayScene;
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
  onRetryCamera: () => void;
  onBackFromCameraError: () => void;
  onSwitchCamera: () => void;
  onSelectCameraById: (deviceId: string) => void;
  onCapturePhoto: (videoEl: HTMLVideoElement | null) => void;
  onSkipPhoto: () => void;
  onRetakePhoto: () => void;
}

function getCameraErrorCopy(errorCode: CameraErrorCode): {
  title: string;
  description: string;
} {
  switch (errorCode) {
    case 'permission-denied':
      return {
        title: '無法啟動攝影機',
        description: '請允許瀏覽器使用攝影機後重新嘗試',
      };
    case 'no-device':
      return {
        title: '找不到可用的攝影機',
        description: '請確認裝置已連接攝影機且未被停用後，再點擊重新嘗試',
      };
    case 'unsupported':
      return {
        title: '無法啟動攝影機',
        description: '目前瀏覽器或連線環境不支援攝影機存取，請使用 HTTPS 安全連線並允許權限',
      };
    case 'device-error':
    default:
      return {
        title: '無法啟動攝影機',
        description: '攝影機可能正被其他應用程式使用，請關閉後再點擊重新嘗試',
      };
  }
}

/**
 * MISSION 05 Stage 4 Identity Scan, Live Mirrored Camera Preview & Photo Confirmation Overlay.
 * Positioned in the center-right hero viewport so BOTH the glowing security panel +
 * synchronized left mini face-scan screen AND the large live camera preview stay visible together.
 *
 * Strictly Stage 4 scope:
 * - Zero AI API calls, zero localStorage writes, zero third-party uploads.
 * - Live preview is visually mirrored (-scale-x-100); captured photo retains normal orientation.
 */
export function Mission05IdentityOverlay({
  sceneState,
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
  onRetryCamera,
  onBackFromCameraError,
  onSwitchCamera,
  onSelectCameraById,
  onCapturePhoto,
  onSkipPhoto,
  onRetakePhoto,
}: Mission05IdentityOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const shouldRenderLiveVideo = sceneState === 'cameraPreview';

  // Keep MediaStream bound cleanly to <video> whenever in live cameraPreview
  useEffect(() => {
    if (!shouldRenderLiveVideo) return;
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (videoEl.srcObject !== stream) {
      videoEl.srcObject = stream;
    }

    if (stream) {
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Safari/mobile autoplay guard; playsInline + muted handles auto-start once metadata loads
        });
      }
    }
  }, [shouldRenderLiveVideo, stream, sceneState]);

  // 1) Camera Permission Requesting / Error Modal
  if (sceneState === 'cameraRequest') {
    const errorCopy = cameraError ? getCameraErrorCopy(cameraError) : null;
    return (
      <div
        data-mission05-identity-stage="cameraRequest"
        className="absolute inset-0 z-30 flex items-center justify-center bg-[#020B17]/68 px-[4cqw] backdrop-blur-[3px]"
      >
        <div className="hq-metallic-surface flex w-full max-w-[48cqw] flex-col items-center border-2 border-[#00D9F5]/75 px-[3.2cqw] py-[2.8cqw] text-center shadow-[0_0_42px_rgba(0,217,245,0.34)]">
          {errorCopy ? (
            <>
              <div className="mb-[1.1cqw] flex h-[4.4cqw] w-[4.4cqw] items-center justify-center rounded-full border-2 border-[#FF5A6B] bg-[#3B0B14]/85 shadow-[0_0_24px_rgba(255,70,88,0.5)]">
                <AlertTriangle
                  aria-hidden="true"
                  className="h-[2.3cqw] w-[2.3cqw] text-[#FF7684]"
                />
              </div>
              <h2 className="text-[2.05cqw] font-black tracking-[0.14em] text-[#FFE8EB]">
                {errorCopy.title}
              </h2>
              <p className="mt-[0.8cqw] text-[1.35cqw] font-medium leading-relaxed tracking-[0.06em] text-[#D7E9F7]">
                {errorCopy.description}
              </p>

              <div className="mt-[2.1cqw] flex flex-wrap items-center justify-center gap-[1.1cqw]">
                <button
                  type="button"
                  data-mission05-retry-camera="true"
                  onClick={onRetryCamera}
                  className="inline-flex min-h-[44px] items-center gap-[0.65cqw] border-2 border-[#4CE8FF] bg-[#00A8CC]/28 px-[2cqw] py-[0.8cqw] text-[1.28cqw] font-bold tracking-[0.12em] text-[#ECFDFF] shadow-[0_0_22px_rgba(0,229,255,0.4)] transition-all hover:bg-[#00C4EC]/38 active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw aria-hidden="true" className="h-[1.35cqw] w-[1.35cqw]" />
                  <span>重新請求攝影機權限</span>
                </button>

                <button
                  type="button"
                  data-mission05-camera-back="true"
                  onClick={onBackFromCameraError}
                  className="inline-flex min-h-[44px] items-center gap-[0.6cqw] border border-[#7CB7D8]/55 bg-[#091E35]/85 px-[1.7cqw] py-[0.8cqw] text-[1.22cqw] font-bold tracking-[0.1em] text-[#C5E0F5] transition-all hover:border-[#00D9F5] hover:text-white active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft aria-hidden="true" className="h-[1.3cqw] w-[1.3cqw]" />
                  <span>返回上一個畫面</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="mb-[1.2cqw] flex h-[4.6cqw] w-[4.6cqw] items-center justify-center rounded-full border-2 border-[#4CE8FF] bg-[#04243D]/90 shadow-[0_0_26px_rgba(0,229,255,0.55)]">
                <ScanFace
                  aria-hidden="true"
                  className="h-[2.4cqw] w-[2.4cqw] animate-pulse text-[#6DF6FF]"
                />
              </div>
              <h2 className="text-[2.0cqw] font-black tracking-[0.16em] text-[#E6FDFF]">
                啟動身分辨識程序
              </h2>
              <p className="mt-[0.75cqw] text-[1.32cqw] font-medium tracking-[0.08em] text-[#A8E8F8]">
                正在請求攝影機權限，請於瀏覽器點選「允許」以開啟即時掃描鏡頭
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  // 2) Strict Automatic Compositing Failure Modal (Shows ONLY 「重新拍攝」)
  if (sceneState === 'photoComposeFailed') {
    return (
      <div
        data-mission05-identity-stage="photoComposeFailed"
        className="absolute inset-0 z-30 flex items-center justify-center bg-[#020B17]/74 px-[4cqw] backdrop-blur-[3px]"
      >
        <div
          role="alert"
          aria-live="assertive"
          className="hq-metallic-surface flex w-full max-w-[44cqw] flex-col items-center border-2 border-[#FF5A6B]/85 px-[3.2cqw] py-[2.8cqw] text-center shadow-[0_0_44px_rgba(255,68,88,0.38)]"
        >
          <div className="mb-[1.15cqw] flex h-[4.5cqw] w-[4.5cqw] items-center justify-center rounded-full border-2 border-[#FF5A6B] bg-[#3B0B14]/88 shadow-[0_0_24px_rgba(255,70,88,0.52)]">
            <AlertTriangle
              aria-hidden="true"
              className="h-[2.3cqw] w-[2.3cqw] text-[#FF7684]"
            />
          </div>

          <h2
            data-mission05-compose-fail-title="true"
            className="text-[2.15cqw] font-black tracking-[0.16em] text-[#FFE8EB]"
          >
            特務照片合成失敗
          </h2>

          <p
            data-mission05-compose-fail-subtitle="true"
            className="mt-[0.75cqw] text-[1.48cqw] font-bold tracking-[0.14em] text-[#FFB8C0]"
          >
            請重新拍攝
          </p>

          <div className="mt-[2.1cqw] flex items-center justify-center">
            <button
              type="button"
              data-mission05-retake-button="true"
              onClick={onRetakePhoto}
              className="inline-flex min-h-[52px] items-center gap-[0.75cqw] border-2 border-[#6CF7FF] bg-gradient-to-b from-[#0891B2]/95 to-[#065A7B]/95 px-[3.0cqw] py-[0.9cqw] text-[1.52cqw] font-black tracking-[0.16em] text-white shadow-[0_0_28px_rgba(0,229,255,0.55)] transition-all hover:from-[#0BB1D8] hover:to-[#08739C] active:scale-[0.97] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw aria-hidden="true" className="h-[1.6cqw] w-[1.6cqw]" />
              <span>重新拍攝</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3) Active Identity Scan / Live Camera Preview / Automatic Local Sunglasses Processing
  const isScanning = sceneState === 'identityScan';
  const isPreview = sceneState === 'cameraPreview';
  const isProcessing = sceneState === 'photoProcessing';

  const scanHeaderLabel =
    scanPhase === 'horizontal'
      ? '水平全畫面光學掃描中（由上往下）'
      : scanPhase === 'vertical'
        ? '垂直全畫面光學掃描中（由左往右）'
        : '身分影像掃描完成';

  return (
    <div
      data-mission05-identity-stage={sceneState}
      data-mission05-preview-centered="true"
      className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-[2cqw] pb-[2.2%] pt-[2.6%]"
    >
      {/* Top Status Strip + Camera Switcher Aligned Directly Above Centered Large Viewport */}
      <div className="pointer-events-auto mb-[0.85cqw] flex w-[66cqw] items-center justify-between gap-[1cqw]">
        <div
          role="status"
          aria-live="polite"
          data-mission05-identity-status="true"
          className="inline-flex items-center gap-[0.7cqw] border border-[#4CE8FF]/85 bg-[#041B30]/94 px-[1.5cqw] py-[0.42cqw] text-[1.32cqw] font-black tracking-[0.14em] text-[#E8FEFF] shadow-[0_0_22px_rgba(0,229,255,0.38)] backdrop-blur-sm whitespace-nowrap"
        >
          {isScanning && (
            <>
              {scanPhase === 'complete' ? (
                <CheckCircle2
                  aria-hidden="true"
                  className="h-[1.45cqw] w-[1.45cqw] text-[#56F7FF]"
                />
              ) : (
                <ScanFace
                  aria-hidden="true"
                  className="h-[1.45cqw] w-[1.45cqw] animate-pulse text-[#56F7FF]"
                />
              )}
              <span>{scanHeaderLabel}</span>
            </>
          )}
          {isPreview && (
            <>
              <Camera
                aria-hidden="true"
                className="h-[1.45cqw] w-[1.45cqw] text-[#56F7FF]"
              />
              <span>即時攝影機預覽（請面向鏡頭準備拍攝）</span>
            </>
          )}
          {isProcessing && (
            <>
              <Sparkles
                aria-hidden="true"
                className="h-[1.45cqw] w-[1.45cqw] animate-pulse text-[#56F7FF]"
              />
              <span>自動偵測雙眼並合成特務墨鏡與識別證…</span>
            </>
          )}
        </div>

        {/* Teacher Camera Selector / Switcher (Available During Live Preview) */}
        {isPreview && canSwitchCamera && (
          <div className="flex items-center gap-[0.6cqw]">
            {availableCameras.length > 2 ? (
              <select
                aria-label="選擇攝影機鏡頭"
                data-mission05-camera-select="true"
                value={activeDeviceId ?? ''}
                disabled={isSwitchingCamera}
                onChange={(e) => onSelectCameraById(e.target.value)}
                className="min-h-[42px] border border-[#00D9F5]/75 bg-[#051F37]/94 px-[1cqw] py-[0.4cqw] text-[1.12cqw] font-bold text-[#DCF7FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF] cursor-pointer"
              >
                {availableCameras.map((cam) => (
                  <option
                    key={cam.deviceId}
                    value={cam.deviceId}
                    className="bg-[#062038] text-white"
                  >
                    {cam.label}
                  </option>
                ))}
              </select>
            ) : (
              <button
                type="button"
                data-mission05-switch-camera="true"
                disabled={isSwitchingCamera}
                onClick={onSwitchCamera}
                className="inline-flex min-h-[42px] items-center gap-[0.55cqw] border border-[#00D9F5]/80 bg-[#052139]/94 px-[1.4cqw] py-[0.45cqw] text-[1.18cqw] font-bold tracking-[0.1em] text-[#D8F8FF] shadow-[0_0_18px_rgba(0,217,245,0.3)] transition-all hover:border-[#6CF6FF] hover:bg-[#0A3152] active:scale-[0.97] disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <SwitchCamera
                  aria-hidden="true"
                  className="h-[1.35cqw] w-[1.35cqw] text-[#5CEEFF]"
                />
                <span>{isSwitchingCamera ? '切換鏡頭中…' : '切換鏡頭'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Large Dead-Center Hero Holographic Viewport (66cqw wide x 41.2cqw tall — Covers Keypad, Preserves Left Mini-Screen) */}
      <div
        data-mission05-large-viewport="true"
        className="pointer-events-auto relative w-[66cqw] overflow-hidden border-[0.24cqw] border-[#4CEEFF] bg-[#03101E] shadow-[0_0_46px_rgba(0,224,255,0.44),0_12px_40px_rgba(0,0,0,0.72),inset_0_0_26px_rgba(0,217,245,0.24)]"
        style={{
          aspectRatio: '16 / 10',
          containerType: 'size',
        }}
      >
        {/* Live Video Feed: Mirrored only on front-facing ('user') camera; rear ('environment') camera stays unmirrored */}
        {shouldRenderLiveVideo && (
          <video
            ref={videoRef}
            data-mission05-live-video="true"
            data-mirrored={cameraFacingMode === 'user' ? 'true' : 'false'}
            data-camera-facing={cameraFacingMode}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover"
            style={{
              transform: cameraFacingMode === 'user' ? 'scaleX(-1)' : 'none',
            }}
          />
        )}

        {/* Frozen Normal-Orientation Captured Photo as Backdrop During Post-Capture Full-Frame Scan */}
        {isScanning && capturedPhoto && (
          <img
            src={capturedPhoto.dataUrl}
            alt="已擷取的特務掃描靜止影像"
            data-mission05-frozen-scan-photo="true"
            data-mirrored="false"
            draggable={false}
            className="h-full w-full object-cover"
            style={{ transform: 'none' }}
          />
        )}

        {/* Captured Normal-Orientation Photo During Automatic Eye-Alignment & Card Processing */}
        {isProcessing && capturedPhoto && (
          <>
            <img
              src={capturedPhoto.dataUrl}
              alt="正在自動處理的特務身分照片"
              data-mission05-captured-photo="true"
              data-mirrored="false"
              draggable={false}
              className="h-full w-full object-cover"
              style={{ transform: 'none' }}
            />
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#021222]/38">
              <div className="inline-flex items-center gap-[0.8cqw] border-2 border-[#5AF4FF] bg-[#041E36]/92 px-[2.2cqw] py-[0.85cqw] text-[1.55cqw] font-black tracking-[0.14em] text-[#EAFFFF] shadow-[0_0_32px_rgba(0,229,255,0.65)]">
                <ScanFace
                  aria-hidden="true"
                  className="h-[1.85cqw] w-[1.85cqw] animate-pulse text-[#64F8FF]"
                />
                <span>雙眼定位與識別證製作中…</span>
              </div>
            </div>
          </>
        )}

        {/* Crisp Sci-Fi Cyan Corner Reticles Always Framing the Large Viewport */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-[2.4%] z-10">
          <span className="absolute left-0 top-0 h-[2.6cqw] w-[2.6cqw] border-l-[0.28cqw] border-t-[0.28cqw] border-[#6CF6FF] shadow-[0_0_12px_rgba(0,229,255,0.75)]" />
          <span className="absolute right-0 top-0 h-[2.6cqw] w-[2.6cqw] border-r-[0.28cqw] border-t-[0.28cqw] border-[#6CF6FF] shadow-[0_0_12px_rgba(0,229,255,0.75)]" />
          <span className="absolute bottom-0 left-0 h-[2.6cqw] w-[2.6cqw] border-b-[0.28cqw] border-l-[0.28cqw] border-[#6CF6FF] shadow-[0_0_12px_rgba(0,229,255,0.75)]" />
          <span className="absolute bottom-0 right-0 h-[2.6cqw] w-[2.6cqw] border-b-[0.28cqw] border-r-[0.28cqw] border-[#6CF6FF] shadow-[0_0_12px_rgba(0,229,255,0.75)]" />
        </div>

        {/* Soft Center Head-and-Shoulders Guide Silhouette during Preview for Easy Teacher Framing */}
        {isPreview && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
          >
            <div className="h-[74%] w-[42%] rounded-[50%_50%_42%_42%/44%_44%_56%_56%] border border-dashed border-[#69F4FF]/48 shadow-[0_0_18px_rgba(0,229,255,0.18)]" />
          </div>
        )}

        {/* Post-Capture Full-Frame Cross-Axis Scan Overlays (100% Width Top->Bottom, then 100% Height Left->Right) */}
        {isScanning && (
          <div
            aria-hidden="true"
            data-mission05-scan-overlay={scanPhase}
            className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
          >
            {/* Cyan Optical Scan Wash */}
            <div
              className="absolute inset-0 transition-opacity duration-300"
              style={{
                background:
                  scanPhase === 'complete'
                    ? 'radial-gradient(ellipse 68% 76% at 50% 48%, rgba(82, 248, 255, 0.22) 0%, rgba(0, 180, 230, 0.11) 62%, rgba(2, 22, 42, 0.30) 100%)'
                    : 'radial-gradient(ellipse 66% 74% at 50% 48%, rgba(0, 229, 255, 0.18) 0%, rgba(0, 145, 210, 0.12) 60%, rgba(2, 18, 36, 0.36) 100%)',
              }}
            />

            {/* Phase 1: Horizontal Multi-Line Parallel Laser Array Covering 100% Width, Sweeping Top (0%) -> Bottom (100%) */}
            {scanPhase === 'horizontal' && (
              <div
                key="horizontal-sweep"
                data-mission05-scan-axis="horizontal"
                data-mission05-full-frame-scan="true"
                className="animate-hq-m5-scan-down absolute inset-x-0 top-0 flex h-[22%] w-full flex-col justify-between"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(0,229,255,0) 0%, rgba(0,229,255,0.22) 25%, rgba(0,238,255,0.46) 50%, rgba(0,229,255,0.22) 75%, rgba(0,229,255,0) 100%)',
                }}
              >
                <span className="h-[2px] w-full bg-[#62F6FF]/75 shadow-[0_0_10px_#00E5FF]" />
                <span className="h-[2.5px] w-full bg-[#A8FDFF]/88 shadow-[0_0_14px_#00E5FF]" />
                <span className="h-[3.5px] w-full bg-[#E8FFFF] shadow-[0_0_18px_#00F0FF,0_0_32px_#00C8FF]" />
                <span className="h-[2.5px] w-full bg-[#A8FDFF]/88 shadow-[0_0_14px_#00E5FF]" />
                <span className="h-[2px] w-full bg-[#62F6FF]/75 shadow-[0_0_10px_#00E5FF]" />
              </div>
            )}

            {/* Phase 2: Vertical Multi-Line Parallel Laser Array Covering 100% Height, Sweeping Left (0%) -> Right (100%) */}
            {scanPhase === 'vertical' && (
              <div
                key="vertical-sweep"
                data-mission05-scan-axis="vertical"
                data-mission05-full-frame-scan="true"
                className="animate-hq-m5-scan-right absolute inset-y-0 left-0 flex h-full w-[20%] flex-row justify-between"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(0,229,255,0) 0%, rgba(0,229,255,0.22) 25%, rgba(0,238,255,0.46) 50%, rgba(0,229,255,0.22) 75%, rgba(0,229,255,0) 100%)',
                }}
              >
                <span className="h-full w-[2px] bg-[#62F6FF]/75 shadow-[0_0_10px_#00E5FF]" />
                <span className="h-full w-[2.5px] bg-[#A8FDFF]/88 shadow-[0_0_14px_#00E5FF]" />
                <span className="h-full w-[3.5px] bg-[#E8FFFF] shadow-[0_0_18px_#00F0FF,0_0_32px_#00C8FF]" />
                <span className="h-full w-[2.5px] bg-[#A8FDFF]/88 shadow-[0_0_14px_#00E5FF]" />
                <span className="h-full w-[2px] bg-[#62F6FF]/75 shadow-[0_0_10px_#00E5FF]" />
              </div>
            )}

            {/* Subtle Scan Progress Readout Inside Bottom-Right of Scanning Frame */}
            <div className="absolute bottom-[3.5%] right-[3.2%] border border-[#4CE8FF]/70 bg-[#04192C]/88 px-[1.1cqw] py-[0.3cqw] text-[1.05cqw] font-bold tracking-[0.14em] text-[#9CF8FF] tabular-nums">
              掃描進度 {Math.round(scanProgressPct)}%
            </div>

            {/* Scan Complete Banner Overlay */}
            {scanPhase === 'complete' && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#031B30]/35">
                <div className="animate-hq-success inline-flex items-center gap-[0.8cqw] border-2 border-[#64F7FF] bg-[#04233B]/94 px-[2.4cqw] py-[0.9cqw] text-[1.85cqw] font-black tracking-[0.16em] text-[#EAFFFF] shadow-[0_0_34px_rgba(0,229,255,0.75)]">
                  <CheckCircle2
                    aria-hidden="true"
                    className="h-[2.0cqw] w-[2.0cqw] text-[#5BF6FF]"
                  />
                  <span>身分影像掃描完成</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Action Bar (Large, Clean Tablet-Friendly Controls Centered Below Preview) */}
      <div className="pointer-events-auto mt-[1.05cqw] flex min-h-[4.4cqw] w-[66cqw] items-center justify-center gap-[1.6cqw]">
        {isScanning && (
          <p className="text-[1.22cqw] font-bold tracking-[0.14em] text-[#9CECF8]">
            已鎖定特務拍攝影像，正在進行全畫面雙軸光學掃描…
          </p>
        )}

        {isPreview && (
          <>
            <button
              type="button"
              data-mission05-capture-button="true"
              disabled={!stream || isSwitchingCamera}
              onClick={() => onCapturePhoto(videoRef.current)}
              className="inline-flex min-h-[52px] items-center gap-[0.85cqw] border-2 border-[#6CF7FF] bg-gradient-to-b from-[#0891B2]/95 to-[#065A7B]/95 px-[3.2cqw] py-[0.95cqw] text-[1.65cqw] font-black tracking-[0.18em] text-white shadow-[0_0_30px_rgba(0,229,255,0.58),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all duration-150 hover:from-[#0BB1D8] hover:to-[#08739C] hover:shadow-[0_0_38px_rgba(0,238,255,0.82)] active:scale-[0.97] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Camera aria-hidden="true" className="h-[1.85cqw] w-[1.85cqw]" />
              <span>拍攝特務照片</span>
            </button>

            <button
              type="button"
              data-mission05-skip-photo-button="true"
              onClick={onSkipPhoto}
              className="hq-metallic-surface inline-flex min-h-[52px] items-center gap-[0.65cqw] border-2 border-[#7CB7D8]/75 bg-[#091E35]/90 px-[2.3cqw] py-[0.95cqw] text-[1.52cqw] font-bold tracking-[0.16em] text-[#D8F2FF] shadow-[0_0_20px_rgba(0,180,230,0.24)] transition-all duration-150 hover:border-[#6CF7FF] hover:bg-[#0D2B4B] hover:text-white hover:shadow-[0_0_26px_rgba(0,229,255,0.45)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] cursor-pointer whitespace-nowrap"
            >
              <SkipForward
                aria-hidden="true"
                className="h-[1.65cqw] w-[1.65cqw] text-[#5CEEFF]"
              />
              <span>略過</span>
            </button>
          </>
        )}

        {isProcessing && (
          <p className="text-[1.22cqw] font-bold tracking-[0.14em] text-[#9CECF8]">
            本機自動對齊雙眼與墨鏡比例，請稍候…
          </p>
        )}
      </div>
    </div>
  );
}
