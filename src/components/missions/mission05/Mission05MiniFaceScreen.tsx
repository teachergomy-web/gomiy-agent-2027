import { MISSION_05_MINI_SCREEN } from '../../../config/mission05Data';

export type MiniScreenScanPhase =
  | 'standby'
  | 'lens'
  | 'horizontal'
  | 'vertical'
  | 'complete'
  | 'live';

interface Mission05MiniFaceScreenProps {
  phase: MiniScreenScanPhase;
  /** 0 to 100 scan progress displayed on the mini-screen's segmented bar */
  progressPct: number;
}

const TRACKING_LANDMARKS: readonly { cx: number; cy: number; delay: string }[] = [
  { cx: 50, cy: 25, delay: '0s' },
  { cx: 36, cy: 36, delay: '0.18s' },
  { cx: 64, cy: 36, delay: '0.32s' },
  { cx: 39, cy: 46, delay: '0.12s' },
  { cx: 61, cy: 46, delay: '0.26s' },
  { cx: 50, cy: 52, delay: '0.08s' },
  { cx: 32, cy: 55, delay: '0.4s' },
  { cx: 68, cy: 55, delay: '0.22s' },
  { cx: 43, cy: 65, delay: '0.36s' },
  { cx: 57, cy: 65, delay: '0.16s' },
  { cx: 50, cy: 76, delay: '0.28s' },
];

const TOTAL_PROGRESS_SEGMENTS = 10;

/**
 * Synchronized left mini face-scan monitor aligned directly onto the security panel's
 * painted left screen (MISSION_05_MINI_SCREEN).
 * - Never leaves the mini-screen blank; enhances it with an animated cyan facial wireframe,
 *   corner targeting frame, glowing tracking landmarks, cross-axis scan lasers, and live
 *   segmented progress readout that stay synchronized with the camera lens & large preview.
 */
export function Mission05MiniFaceScreen({
  phase,
  progressPct,
}: Mission05MiniFaceScreenProps) {
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progressPct)));
  const filledSegments = Math.round(
    (clampedProgress / 100) * TOTAL_PROGRESS_SEGMENTS,
  );
  const isActivelyScanning =
    phase === 'lens' || phase === 'horizontal' || phase === 'vertical';

  return (
    <div
      aria-hidden="true"
      data-mission05-mini-screen="true"
      data-mini-screen-phase={phase}
      className="pointer-events-none absolute z-10 overflow-hidden rounded-[0.55cqw]"
      style={{
        left: `${MISSION_05_MINI_SCREEN.leftPct}%`,
        top: `${MISSION_05_MINI_SCREEN.topPct}%`,
        width: `${MISSION_05_MINI_SCREEN.widthPct}%`,
        height: `${MISSION_05_MINI_SCREEN.heightPct}%`,
        containerType: 'size',
        background:
          'radial-gradient(ellipse at 50% 44%, rgba(0, 224, 255, 0.16) 0%, rgba(2, 24, 42, 0.72) 78%, rgba(1, 14, 26, 0.88) 100%)',
        boxShadow: isActivelyScanning
          ? 'inset 0 0 1.4cqw rgba(0, 232, 255, 0.62), 0 0 1.2cqw rgba(0, 224, 255, 0.45)'
          : 'inset 0 0 0.9cqw rgba(0, 217, 245, 0.42)',
      }}
    >
      {/* Subtle Blue-Cyan Tactical Grid */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(0, 229, 255, 0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 229, 255, 0.25) 1px, transparent 1px)',
          backgroundSize: '14% 9%',
        }}
      />

      {/* Cyan Wireframe Face Mesh + Targeting Reticle + Tracking Landmark Dots */}
      <svg
        viewBox="0 0 100 112"
        className="relative h-[85%] w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* 4 Corner Face Targeting Brackets */}
        <g
          stroke="#56F4FF"
          strokeWidth="2.1"
          strokeLinecap="square"
          className={isActivelyScanning ? 'animate-pulse' : ''}
        >
          <path d="M12 22 L12 10 L24 10" />
          <path d="M76 10 L88 10 L88 22" />
          <path d="M12 78 L12 90 L24 90" />
          <path d="M76 90 L88 90 L88 78" />
        </g>

        {/* Outer Facial Oval + Neck Silhouette */}
        <path
          d="M50 18 C34 18 25 31 26 48 C27 64 38 78 50 81 C62 78 73 64 74 48 C75 31 66 18 50 18 Z"
          stroke="#00E5FF"
          strokeWidth="1.35"
          strokeOpacity="0.92"
        />
        <path
          d="M39 77 L37 92 M61 77 L63 92"
          stroke="#00D9F5"
          strokeWidth="1.05"
          strokeOpacity="0.6"
        />

        {/* Geodesic Cyan Facial Mesh Topology */}
        <g stroke="#3AEBFF" strokeWidth="0.78" strokeOpacity="0.72">
          {/* Forehead & Brow Triangulation */}
          <path d="M50 18 L50 81" />
          <path d="M27 46 L73 46" />
          <path d="M31 36 L69 36" />
          <path d="M32 58 L68 58" />
          <path d="M50 25 L36 36 L39 46 L50 52 L61 46 L64 36 Z" />
          <path d="M36 36 L50 52 L64 36" />
          <path d="M26 48 L39 46 L32 55 L43 65 L50 52 L57 65 L68 55 L61 46 L74 48" />
          <path d="M32 55 L50 76 L68 55" />
          <path d="M43 65 L57 65" />
          <path d="M39 46 L43 65 M61 46 L57 65" />
        </g>

        {/* Glowing Biometric Tracking Points */}
        {TRACKING_LANDMARKS.map((pt, idx) => (
          <g key={idx}>
            <circle
              cx={pt.cx}
              cy={pt.cy}
              r={isActivelyScanning ? '2.5' : '1.9'}
              fill="#B9FDFF"
              className={isActivelyScanning ? 'animate-pulse' : ''}
              style={isActivelyScanning ? { animationDelay: pt.delay } : undefined}
            />
            <circle
              cx={pt.cx}
              cy={pt.cy}
              r="4.2"
              stroke="#00E5FF"
              strokeWidth="0.6"
              strokeOpacity="0.55"
            />
          </g>
        ))}
      </svg>

      {/* Synchronized Electronic Scan Beam Overlay on Mini Screen (Runs ONLY After Photo Capture) */}
      {phase === 'horizontal' && (
        <div
          data-mini-scan-beam="horizontal"
          className="animate-hq-m5-scan-down absolute inset-x-0 top-0 h-[26%]"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, rgba(0, 229, 255, 0.35) 35%, rgba(165, 252, 255, 0.92) 50%, rgba(0, 229, 255, 0.35) 65%, transparent 100%)',
            boxShadow: '0 0 1cqw rgba(0, 229, 255, 0.8)',
          }}
        />
      )}

      {phase === 'vertical' && (
        <div
          data-mini-scan-beam="vertical"
          className="animate-hq-m5-scan-right absolute inset-y-0 left-0 w-[26%]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(0, 229, 255, 0.35) 35%, rgba(165, 252, 255, 0.92) 50%, rgba(0, 229, 255, 0.35) 65%, transparent 100%)',
            boxShadow: '0 0 1cqw rgba(0, 229, 255, 0.8)',
          }}
        />
      )}

      {/* Segmented Live Scan Progress Bar at Bottom of Mini Screen */}
      <div
        data-mini-screen-progress={clampedProgress}
        className="absolute inset-x-[12%] bottom-[4.5%] flex flex-col gap-[0.25cqw]"
      >
        <div className="flex items-center justify-between text-[0.58cqw] font-bold tracking-[0.12em] text-[#9CF8FF]">
          <span>SCAN</span>
          <span className="tabular-nums">{clampedProgress}%</span>
        </div>
        <div className="grid grid-cols-10 gap-[0.18cqw] rounded-[0.2cqw] border border-[#00E5FF]/55 bg-[#021220]/90 p-[0.18cqw]">
          {Array.from({ length: TOTAL_PROGRESS_SEGMENTS }).map((_, idx) => {
            const active = idx < filledSegments;
            return (
              <span
                key={idx}
                className="h-[0.52cqw] rounded-[0.08cqw] transition-all duration-200"
                style={{
                  backgroundColor: active
                    ? '#62F6FF'
                    : 'rgba(0, 217, 245, 0.16)',
                  boxShadow: active
                    ? '0 0 0.45cqw rgba(98, 246, 255, 0.95)'
                    : 'none',
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
