import type { CSSProperties, ReactNode } from 'react';
import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { HQ_BACKDROP_IMAGE } from '../config/gameConfig';
import type { ActiveScreen } from '../types/game';

interface CommandStageProps {
  currentScreen: ActiveScreen;
  soundEnabled: boolean;
  onToggleSound: () => void;
  children: ReactNode;
}

const DATA_STREAMS = [
  { left: '6%', duration: '11s', delay: '0s', height: '120px' },
  { left: '12%', duration: '14s', delay: '-4s', height: '90px' },
  { left: '88%', duration: '12.5s', delay: '-2.5s', height: '110px' },
  { left: '94%', duration: '15s', delay: '-7s', height: '84px' },
] as const;

export function CommandStage({
  currentScreen,
  soundEnabled,
  onToggleSound,
  children,
}: CommandStageProps) {
  const [imageError, setImageError] = useState(false);
  const isGradeView = currentScreen !== 'HOME';
  const isMission04 = currentScreen === 'MISSION_04';
  const isMission05 = currentScreen === 'MISSION_05';
  const isImmersiveSceneMission = isMission04 || isMission05;
  const isFullStageMission =
    currentScreen === 'PROLOGUE' ||
    currentScreen === 'MISSION_01' ||
    currentScreen === 'MISSION_02' ||
    currentScreen === 'MISSION_03' ||
    isImmersiveSceneMission;

  return (
    <div
      className={`relative w-full overflow-hidden flex items-center justify-center ${
        isImmersiveSceneMission ? 'bg-[#050A12]' : 'bg-[#071426]'
      } ${isFullStageMission ? 'h-[100dvh]' : 'min-h-[100dvh]'}`}
    >
      {/* Layer 1-6: Full-bleed Spy HQ Backdrop & Sci-Fi Decorations (Hidden on MISSION_04 & MISSION_05) */}
      {!isImmersiveSceneMission && (
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {!imageError ? (
          <img
            src={HQ_BACKDROP_IMAGE}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className={`h-full w-full object-cover object-center transition-transform duration-700 ease-out will-change-transform ${
              isGradeView ? 'scale-[1.06] opacity-55' : 'scale-100 opacity-68'
            }`}
          />
        ) : (
          <div
            aria-hidden="true"
            className="h-full w-full hq-tactical-grid"
            style={{
              backgroundImage:
                'radial-gradient(ellipse at 50% 35%, rgba(16, 44, 73, 0.92) 0%, rgba(7, 20, 38, 0.98) 70%)',
            }}
          />
        )}

        {/* Layer 2: Cinematic Deep-Navy Scrim for High Legibility Across Projectors & Tablets */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-500 ${
            isGradeView ? 'opacity-95' : 'opacity-85'
          }`}
          style={{
            background:
              'radial-gradient(ellipse 75% 70% at 50% 48%, rgba(7, 20, 38, 0.42) 0%, rgba(7, 20, 38, 0.78) 65%, rgba(4, 12, 24, 0.96) 100%)',
          }}
        />

        {/* Layer 3: Subtle Ambient Cyan Top-Center & Bottom Horizon Glow */}
        <div
          aria-hidden="true"
          className="animate-hq-glow absolute left-1/2 top-1/2 h-[62vh] w-[62vw] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(0, 217, 245, 0.11) 0%, rgba(16, 44, 73, 0.04) 48%, transparent 72%)',
          }}
        />

        {/* Layer 4: Holographic Projection Reticle Rings (Centered Behind Main Stage) */}
        <div
          aria-hidden="true"
          className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-500 ${
            isGradeView ? 'opacity-20' : 'opacity-40'
          }`}
        >
          <svg
            viewBox="0 0 640 640"
            className="h-[min(78vw,78vh)] w-[min(78vw,78vh)] text-[#00D9F5]"
            fill="none"
          >
            <g className="animate-hq-orbit origin-center">
              <circle
                cx="320"
                cy="320"
                r="285"
                stroke="currentColor"
                strokeWidth="1"
                strokeOpacity="0.22"
                strokeDasharray="6 14"
              />
              <path
                d="M320 22 A298 298 0 0 1 468 62"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeOpacity="0.45"
              />
              <path
                d="M320 618 A298 298 0 0 1 172 578"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeOpacity="0.45"
              />
            </g>
            <g className="animate-hq-orbit-reverse origin-center">
              <circle
                cx="320"
                cy="320"
                r="224"
                stroke="currentColor"
                strokeWidth="0.9"
                strokeOpacity="0.18"
                strokeDasharray="2 10"
              />
              <path
                d="M96 320 A224 224 0 0 1 142 184"
                stroke="#E34250"
                strokeWidth="1.4"
                strokeOpacity="0.48"
              />
              <path
                d="M544 320 A224 224 0 0 1 498 456"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeOpacity="0.38"
              />
            </g>
            <circle
              cx="320"
              cy="320"
              r="164"
              stroke="currentColor"
              strokeWidth="0.75"
              strokeOpacity="0.12"
            />
          </svg>
        </div>

        {/* Layer 5: Subtle Vertical Peripheral Data Streams */}
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          {DATA_STREAMS.map((stream, index) => (
            <div
              key={index}
              className="animate-hq-stream absolute top-0 w-px"
              style={
                {
                  left: stream.left,
                  height: stream.height,
                  background:
                    'linear-gradient(180deg, transparent 0%, rgba(0, 217, 245, 0.38) 55%, rgba(255, 248, 231, 0.55) 100%)',
                  '--stream-duration': stream.duration,
                  '--stream-delay': stream.delay,
                } as CSSProperties
              }
            />
          ))}
        </div>

        {/* Layer 6: Micro Scanlines & Slow Ambient Scan Beam */}
        <div aria-hidden="true" className="hq-scanlines absolute inset-0 opacity-60" />
        <div
          aria-hidden="true"
          className="animate-hq-scan absolute inset-x-0 top-0 h-28"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, rgba(0, 217, 245, 0.06) 50%, rgba(0, 217, 245, 0.14) 51%, transparent 55%)',
          }}
        />
      </div>
      )}

      {/* Layer 7: Responsive 16:9 Widescreen Tactical Stage */}
      <main
        className={`relative z-10 flex w-full flex-col justify-between ${
          isMission05
            ? 'h-[100dvh] max-h-[100dvh] max-w-none p-0 overflow-hidden'
            : isMission04
              ? 'h-[100dvh] max-h-[100dvh] max-w-none px-2.5 py-2 sm:px-4 sm:py-2.5 overflow-hidden'
              : isFullStageMission
                ? 'h-[100dvh] max-h-[100dvh] max-w-none px-4 py-2.5 sm:px-6 sm:py-3 lg:px-7 lg:py-3 overflow-hidden'
                : 'max-w-[1440px] px-6 py-6 sm:px-10 sm:py-8 lg:aspect-video lg:max-h-[100dvh] lg:px-14 lg:py-10 min-h-[100dvh] lg:min-h-0'
        }`}
      >
        {/* Precision Architectural Metallic Corner Brackets (Hidden on MISSION_04 & MISSION_05) */}
        {!isImmersiveSceneMission && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute ${
            isFullStageMission
              ? 'inset-1.5 sm:inset-2'
              : 'inset-4 sm:inset-6 lg:inset-7'
          }`}
        >
          {/* Top-Left Corner */}
          <span className="absolute left-0 top-0 h-6 w-6 border-l-2 border-t-2 border-[#00D9F5]/45" />
          <span className="absolute left-7 top-0 h-[2px] w-3 bg-[#E34250]/75" />

          {/* Top-Right Corner */}
          <span className="absolute right-0 top-0 h-6 w-6 border-r-2 border-t-2 border-[#00D9F5]/45" />

          {/* Bottom-Left Corner */}
          <span className="absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2 border-[#00D9F5]/45" />

          {/* Bottom-Right Corner */}
          <span className="absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2 border-[#00D9F5]/45" />
          <span className="absolute bottom-0 right-7 h-[2px] w-3 bg-[#E34250]/75" />
        </div>
        )}

        {/* Global Sound Control (Top-Right Safe Touch Zone, aligned with Stage Padding) */}
        <div
          className={`pointer-events-none absolute z-50 flex items-center ${
            isMission05
              ? 'right-3 top-2.5 sm:right-4 sm:top-3'
              : isMission04
                ? 'right-2.5 top-2 sm:right-4 sm:top-2.5'
                : isFullStageMission
                  ? 'right-4 top-2.5 sm:right-6 sm:top-3 lg:right-7 lg:top-3'
                  : 'right-6 top-6 sm:right-10 sm:top-8 lg:right-14 lg:top-10'
          }`}
        >
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? '關閉互動音效' : '開啟互動音效'}
            className={`pointer-events-auto hq-metallic-surface group flex items-center gap-2.5 border border-[#00D9F5]/35 px-4 text-sm font-medium text-[#D5E9F8] transition-all duration-200 hover:border-[#00D9F5]/85 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071426] active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
              isFullStageMission
                ? 'min-h-[40px] sm:min-h-[42px] py-1.5'
                : 'min-h-[48px] py-2.5'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#00D9F5] transition-transform duration-200 group-hover:scale-110" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#E34250]" />
            )}
            <span className="hidden sm:inline tracking-wider">
              {soundEnabled ? '音效開啟' : '已靜音'}
            </span>
          </button>
        </div>

        {/* Active Screen Slot */}
        <div
          className={`relative z-20 flex flex-1 min-h-0 flex-col ${
            isFullStageMission
              ? 'justify-between overflow-hidden'
              : 'justify-center'
          }`}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
