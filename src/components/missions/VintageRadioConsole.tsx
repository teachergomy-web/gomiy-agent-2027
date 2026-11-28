import type { MorsePlaybackPhase } from '../../utils/morseAudioEngine';
import { withBaseUrl } from '../../utils/assetUrl';

export type RadioPlaybackStatus = 'idle' | 'playing' | 'paused' | 'completed';

export const MISSION_04_RADIO_IMAGE = withBaseUrl(
  'assets/aistudio/Vintage_Military_Radio_Console_c7a51909.png',
);

interface VintageRadioConsoleProps {
  status: RadioPlaybackStatus;
  phase: MorsePlaybackPhase;
  progress: number;
  elapsedMs: number;
  totalDurationMs: number;
  isToneActive: boolean;
  activeKind: 'dot' | 'dash' | null;
  signalLevel: number;
  onPlay: () => void;
  onPause: () => void;
  onReplay: () => void;
}

/**
 * 29-bar symmetric CRT oscilloscope array (center index = 14).
 * - Dot (short tone): ONLY center region [10..18] lights up bright phosphor green.
 * - Dash (long tone): ENTIRE waveform [0..28] lights up bright phosphor green.
 * - Silent gaps / idle / completed: ALL bars remain dark unlit phosphor green.
 */
export const WAVE_BAR_COUNT = 29;
export const DOT_REGION_START = 10;
export const DOT_REGION_END = 18;

const WAVE_BAR_INDICES = Array.from({ length: WAVE_BAR_COUNT }, (_, idx) => idx);

/**
 * Classic vintage military oscilloscope triple-lobe silhouette (0..1 per bar),
 * matching the aesthetic of the green CRT screen.
 */
const SILHOUETTE_PROFILE: readonly number[] = WAVE_BAR_INDICES.map((idx) => {
  const center = (WAVE_BAR_COUNT - 1) / 2; // 14
  const distCenter = Math.abs(idx - center) / center; // 0..1
  const mainLobe = Math.exp(-Math.pow((idx - center) / 3.2, 2));
  const leftLobe = 0.54 * Math.exp(-Math.pow((idx - 5) / 2.5, 2));
  const rightLobe = 0.54 * Math.exp(-Math.pow((idx - 23) / 2.5, 2));
  const edgeTaper = Math.max(0.16, 1 - Math.pow(distCenter, 3) * 0.55);
  return Math.min(1, Math.max(0.14, (mainLobe + leftLobe + rightLobe) * edgeTaper));
});

function formatClock(ms: number): string {
  const safeSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isDotCenterBar(barIdx: number): boolean {
  return barIdx >= DOT_REGION_START && barIdx <= DOT_REGION_END;
}

interface BarVisual {
  heightPct: number;
  lit: boolean;
  color: string;
  glow: string;
  opacity: number;
}

/**
 * Computes strictly audio-clock-synced visual state for each oscilloscope bar.
 * Zero independent CSS animations or timers — freezes identically when paused,
 * and extinguishes to dark immediately when Morse tone ends or during gaps.
 */
function computeBarVisual(
  barIdx: number,
  status: RadioPlaybackStatus,
  phase: MorsePlaybackPhase,
  elapsedMs: number,
  isToneActive: boolean,
  activeKind: 'dot' | 'dash' | null,
  signalLevel: number,
): BarVisual {
  const profile = SILHOUETTE_PROFILE[barIdx] ?? 0.2;
  const dormantHeight = Math.round(9 + profile * 17);
  const darkBar: BarVisual = {
    heightPct: dormantHeight,
    lit: false,
    color: '#114224',
    glow: 'none',
    opacity: status === 'paused' ? 0.48 : 0.55,
  };

  // Idle or completed: calm dark unlit oscilloscope waveform
  if (status === 'idle' || status === 'completed') {
    return darkBar;
  }

  // Stage 1: Standalone radio tuning static (fades cleanly to dark at 2.0s)
  if (phase === 'static') {
    if (signalLevel <= 0.025) {
      return darkBar;
    }
    const hash = Math.abs(
      Math.sin(barIdx * 12.9898 + Math.floor(elapsedMs / 48) * 4.1414) * 43758.5453,
    );
    const frac = hash - Math.floor(hash);
    const jitter = 0.25 + 0.75 * frac;
    const heightPct = Math.round(
      10 + signalLevel * jitter * (0.35 + 0.65 * profile) * 44,
    );
    return {
      heightPct,
      lit: false,
      color: '#5EA876',
      glow:
        signalLevel > 0.14 ? '0 0 0.25cqw rgba(126, 214, 152, 0.35)' : 'none',
      opacity: status === 'paused' ? 0.66 : 0.82,
    };
  }

  // Stage 2: Morse CW transmission — strictly synchronized Dot vs Dash illumination
  if (phase === 'morse' && isToneActive && activeKind) {
    const t = elapsedMs * 0.026;
    const carrierRipple = 0.82 + 0.18 * Math.abs(Math.sin(t + barIdx * 0.65));

    // Short tone (Dot): ONLY center region [10..18] lights up; outer bars stay dark
    if (activeKind === 'dot') {
      if (!isDotCenterBar(barIdx)) {
        return darkBar;
      }
      const centerDist = Math.abs(barIdx - 14) / 4.2;
      const dotPeak = Math.max(0.32, 1 - Math.pow(centerDist, 1.8) * 0.64);
      const heightPct = Math.round(28 + signalLevel * dotPeak * carrierRipple * 66);
      return {
        heightPct,
        lit: true,
        color: '#7CFF9E',
        glow: '0 0 0.65cqw rgba(108, 255, 149, 0.96)',
        opacity: status === 'paused' ? 0.84 : 1,
      };
    }

    // Long tone (Dash): ENTIRE waveform [0..28] lights up completely
    if (activeKind === 'dash') {
      const fullEnergy = 0.42 + 0.58 * profile;
      const heightPct = Math.round(30 + signalLevel * fullEnergy * carrierRipple * 64);
      return {
        heightPct,
        lit: true,
        color: '#7CFF9E',
        glow: '0 0 0.65cqw rgba(108, 255, 149, 0.96)',
        opacity: status === 'paused' ? 0.84 : 1,
      };
    }
  }

  // Intra-character gap, inter-letter gap, inter-word gap, post-static silence, or tail-out
  return darkBar;
}

/**
 * Independent transparent-background Vintage Military Radio Console for MISSION 04.
 * Preserves the exact PNG chassis, size, desk placement, and Play/Pause/Replay hotspots,
 * while driving the green CRT oscilloscope waveform (Dot = center lit, Dash = full lit,
 * gaps/idle/done = dark), status text, and progress bar strictly from real Web Audio timing.
 */
export function VintageRadioConsole({
  status,
  phase,
  progress,
  elapsedMs,
  totalDurationMs,
  isToneActive,
  activeKind,
  signalLevel,
  onPlay,
  onPause,
  onReplay,
}: VintageRadioConsoleProps) {
  const isPlaying = status === 'playing';
  const isPaused = status === 'paused';
  const isCompleted = status === 'completed';
  const isStaticPhase = phase === 'static';
  const isDotLit =
    (isPlaying || isPaused) && phase === 'morse' && isToneActive && activeKind === 'dot';
  const isDashLit =
    (isPlaying || isPaused) && phase === 'morse' && isToneActive && activeKind === 'dash';
  const clampedPercent = Math.max(0, Math.min(100, Math.round(progress * 100)));

  const waveState: 'dot' | 'dash' | 'static' | 'dark' = isDotLit
    ? 'dot'
    : isDashLit
      ? 'dash'
      : (isPlaying || isPaused) && isStaticPhase && signalLevel > 0.025
        ? 'static'
        : 'dark';

  const statusLabel = isPlaying
    ? isStaticPhase
      ? '雜訊調頻中…'
      : '摩斯訊號接收中'
    : isPaused
      ? isStaticPhase
        ? '已暫停（雜訊）'
        : '已暫停（密碼）'
      : isCompleted
        ? '接收完成'
        : '待命';

  return (
    <div
      role="region"
      aria-label="復古無線電摩斯密碼接收器"
      className="absolute z-20 select-none"
      style={{
        left: '49.25%',
        bottom: '1.2%',
        width: '47.5%',
        height: '42.18%',
        transform: 'translateX(-50%)',
      }}
    >
      {/* Grounded contact shadow so the radio rests naturally on the wooden tabletop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full"
        style={{
          left: '11%',
          bottom: '7.4%',
          width: '79%',
          height: '9.5%',
          background:
            'radial-gradient(ellipse at center, rgba(0,0,0,0.84) 0%, rgba(0,0,0,0.46) 56%, transparent 78%)',
          filter: 'blur(0.45cqw)',
        }}
      />

      {/* Transparent-background vintage military radio PNG (preserved completely intact) */}
      <img
        src={MISSION_04_RADIO_IMAGE}
        alt="復古軍用無線電接收器"
        draggable={false}
        referrerPolicy="no-referrer"
        className="pointer-events-none relative h-full w-full object-contain"
        style={{
          filter: 'drop-shadow(0 0.85cqw 1.35cqw rgba(0, 0, 0, 0.65))',
        }}
      />

      {/* Green CRT Screen Inner Mask: Audio-Synced Dot/Dash Waveform + Bottom Status & Progress */}
      <div
        aria-live="polite"
        data-wave-state={waveState}
        className="pointer-events-none absolute flex flex-col justify-between overflow-hidden"
        style={{
          left: '33.8%',
          top: '27.6%',
          width: '35.5%',
          height: '29.6%',
          borderRadius: '1.5cqw',
          boxShadow: isDashLit
            ? 'inset 0 0 1.8cqw rgba(74, 255, 128, 0.56)'
            : isDotLit
              ? 'inset 0 0 1.1cqw rgba(74, 255, 128, 0.28)'
              : 'inset 0 0 1.2cqw rgba(0, 0, 0, 0.55)',
        }}
      >
        {/* Always-mounted CRT Oscilloscope Canvas (dark when idle/gap/done; center lit for Dot; full lit for Dash) */}
        <div
          aria-hidden="true"
          className="relative flex flex-1 items-center justify-center px-[0.85cqw] pt-[0.45cqw]"
          style={{
            backgroundColor: 'rgba(2, 22, 9, 0.94)',
            backgroundImage:
              'linear-gradient(to right, rgba(46, 204, 113, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(46, 204, 113, 0.14) 1px, transparent 1px)',
            backgroundSize: '1.15cqw 1.15cqw',
          }}
        >
          {/* Localized phosphor halo: compact center glow for Dot, full-width glow for Dash */}
          {isDotLit && (
            <span
              className="pointer-events-none absolute top-1/2 h-[82%] w-[34%] -translate-y-1/2 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(108, 255, 149, 0.36) 0%, rgba(56, 232, 118, 0.14) 55%, transparent 80%)',
              }}
            />
          )}
          {isDashLit && (
            <span
              className="pointer-events-none absolute inset-x-[0.4cqw] top-1/2 h-[88%] -translate-y-1/2 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(108, 255, 149, 0.34) 0%, rgba(56, 232, 118, 0.22) 68%, transparent 96%)',
              }}
            />
          )}

          {/* CRT Center Horizon Axis Line */}
          <span
            className="absolute inset-x-[0.55cqw] top-1/2 h-px -translate-y-1/2"
            style={{
              backgroundColor: isDashLit
                ? 'rgba(124, 255, 158, 0.72)'
                : isDotLit
                  ? 'rgba(42, 138, 76, 0.42)'
                  : 'rgba(30, 108, 58, 0.32)',
            }}
          />

          {/* 29 Real-Audio-Driven Oscilloscope Bars (zero CSS transition lag, freezes cleanly on pause) */}
          <div className="relative z-10 flex h-[80%] w-full items-center justify-between gap-[0.16cqw]">
            {WAVE_BAR_INDICES.map((barIdx) => {
              const bar = computeBarVisual(
                barIdx,
                status,
                phase,
                elapsedMs,
                isToneActive,
                activeKind,
                signalLevel,
              );

              return (
                <span
                  key={barIdx}
                  data-bar-idx={barIdx}
                  data-lit={bar.lit ? 'true' : 'false'}
                  className="block flex-1 rounded-full"
                  style={{
                    height: `${bar.heightPct}%`,
                    backgroundColor: bar.color,
                    boxShadow: bar.glow,
                    opacity: bar.opacity,
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Translucent Bottom-Edge Status, Timer & Full-Duration Progress Bar */}
        <div
          className="relative z-10 flex flex-col gap-[0.28cqw] px-[0.85cqw] pb-[0.5cqw] pt-[0.55cqw]"
          style={{
            background:
              'linear-gradient(to top, rgba(2, 18, 8, 0.96) 0%, rgba(2, 22, 9, 0.92) 78%, rgba(2, 22, 9, 0.88) 100%)',
          }}
        >
          <div className="flex items-baseline justify-between gap-[0.45cqw] leading-none">
            <span
              className="truncate font-bold tracking-[0.06em]"
              style={{
                fontSize: '1.14cqw',
                color: isPlaying
                  ? isStaticPhase
                    ? '#FDE07B'
                    : '#7DFF9E'
                  : isPaused
                    ? '#FDE07B'
                    : isCompleted
                      ? '#F5D576'
                      : '#9BE8B1',
              }}
            >
              {statusLabel}
            </span>
            <span
              className="shrink-0 font-bold tabular-nums tracking-[0.04em] text-[#C4FAD3]"
              style={{
                fontFamily: 'var(--font-tech)',
                fontSize: '1.08cqw',
              }}
            >
              {formatClock(elapsedMs)} / {formatClock(totalDurationMs)}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="摩斯密碼播放進度"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clampedPercent}
            className="h-[0.44cqw] w-full overflow-hidden rounded-full bg-[#042411]/90 ring-1 ring-[#3CF57B]/35"
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${clampedPercent}%`,
                background:
                  isPaused || isCompleted || (isPlaying && isStaticPhase)
                    ? 'linear-gradient(90deg, #D99B26 0%, #FDE07B 100%)'
                    : 'linear-gradient(90deg, #16C75B 0%, #7DFF9E 100%)',
                boxShadow: isPlaying
                  ? isStaticPhase
                    ? '0 0 0.6cqw rgba(253, 224, 123, 0.78)'
                    : '0 0 0.75cqw rgba(92, 255, 146, 0.88)'
                  : 'none',
              }}
            />
          </div>
        </div>
      </div>

      {/* Transparent Interactive Hotspot 1: PLAY (Green ▶ Button) */}
      <button
        type="button"
        onClick={onPlay}
        aria-label={isPaused ? '從暫停處繼續播放摩斯密碼' : '播放摩斯密碼'}
        aria-pressed={isPlaying}
        title={isPaused ? '繼續播放' : '播放'}
        className={`absolute cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7DFF9E] active:scale-[0.95] ${
          isPlaying
            ? 'bg-[#4ADE80]/14 shadow-[inset_0_0_0.95cqw_rgba(125,255,158,0.65),0_0_1.0cqw_rgba(74,222,128,0.45)]'
            : 'bg-transparent hover:bg-[#4ADE80]/14 hover:shadow-[inset_0_0_0.85cqw_rgba(125,255,158,0.55)]'
        }`}
        style={{
          left: '36.0%',
          top: '64.4%',
          width: '10.9%',
          height: '14.6%',
          borderRadius: '0.7cqw',
        }}
      />

      {/* Transparent Interactive Hotspot 2: PAUSE (Gray ⏸ Button) */}
      <button
        type="button"
        onClick={onPause}
        disabled={!isPlaying}
        aria-label="暫停播放摩斯密碼"
        aria-pressed={isPaused}
        title={isPlaying ? '暫停' : isPaused ? '已暫停（點擊播放繼續）' : '暫停'}
        className={`absolute transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE07B] ${
          isPlaying
            ? 'cursor-pointer bg-transparent hover:bg-white/14 hover:shadow-[inset_0_0_0.85cqw_rgba(255,255,255,0.48)] active:scale-[0.95]'
            : isPaused
              ? 'cursor-default bg-[#FDE07B]/16 shadow-[inset_0_0_0.95cqw_rgba(253,224,123,0.62)]'
              : 'cursor-default bg-transparent'
        }`}
        style={{
          left: '47.5%',
          top: '64.4%',
          width: '10.8%',
          height: '14.6%',
          borderRadius: '0.7cqw',
        }}
      />

      {/* Transparent Interactive Hotspot 3: REPLAY (Amber ↻ Button) */}
      <button
        type="button"
        onClick={onReplay}
        aria-label="從頭重播摩斯密碼"
        title="重播"
        className="absolute cursor-pointer bg-transparent transition-all duration-150 hover:bg-[#F59E0B]/18 hover:shadow-[inset_0_0_0.85cqw_rgba(253,224,123,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE07B] active:scale-[0.95]"
        style={{
          left: '58.9%',
          top: '64.4%',
          width: '10.9%',
          height: '14.6%',
          borderRadius: '0.7cqw',
        }}
      />
    </div>
  );
}
