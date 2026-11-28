import { useEffect, useState } from 'react';
import { useMissionGameplayActive } from '../story/MissionBriefingGate';

export interface LampFrame {
  readonly phase: 'entrance' | 'steady';
  /** Darkness opacity right under the overhead lamp (1 = pitch black, 0 = fully lit) */
  readonly centerDarkness: number;
  /** Darkness opacity at outer edges of the room (1 = pitch black, 0 = fully lit) */
  readonly edgeDarkness: number;
  /** Expanding radial light spread (%) emanating from the pendant lamp at (50%, 10.6%) */
  readonly lightRadiusPct: number;
  /** Warm tungsten bulb filament glow directly inside the lamp cage */
  readonly bulbGlowOpacity: number;
  /** Expanding warm amber light wash pouring downward from the lamp */
  readonly warmWashOpacity: number;
}

export const INITIAL_DARK_FRAME: LampFrame = {
  phase: 'entrance',
  centerDarkness: 1,
  edgeDarkness: 1,
  lightRadiusPct: 0,
  bulbGlowOpacity: 0,
  warmWashOpacity: 0,
};

export const STEADY_LAMP_FRAME: LampFrame = {
  phase: 'steady',
  centerDarkness: 0,
  edgeDarkness: 0,
  lightRadiusPct: 165,
  bulbGlowOpacity: 0.68,
  warmWashOpacity: 0.14,
};

interface EntranceKeyframe {
  readonly timeMs: number;
  readonly centerDarkness: number;
  readonly edgeDarkness: number;
  readonly lightRadiusPct: number;
  readonly bulbGlowOpacity: number;
  readonly warmWashOpacity: number;
  readonly easing?: 'linear' | 'easeOut';
}

/**
 * Choreographed pitch-black -> 3 weak warm flickers -> radial light expansion -> steady room illumination.
 * Total duration: 2200ms.
 */
const ENTRANCE_TIMELINE: readonly EntranceKeyframe[] = [
  // 0..320ms: Complete darkness — background, boards, desk & radio fully hidden
  {
    timeMs: 0,
    centerDarkness: 1,
    edgeDarkness: 1,
    lightRadiusPct: 0,
    bulbGlowOpacity: 0,
    warmWashOpacity: 0,
  },
  {
    timeMs: 320,
    centerDarkness: 1,
    edgeDarkness: 1,
    lightRadiusPct: 0,
    bulbGlowOpacity: 0,
    warmWashOpacity: 0,
  },
  // Flicker 1: brief weak warm flash around the overhead lamp
  {
    timeMs: 375,
    centerDarkness: 0.56,
    edgeDarkness: 0.98,
    lightRadiusPct: 28,
    bulbGlowOpacity: 0.56,
    warmWashOpacity: 0.24,
  },
  {
    timeMs: 440,
    centerDarkness: 0.64,
    edgeDarkness: 0.99,
    lightRadiusPct: 24,
    bulbGlowOpacity: 0.42,
    warmWashOpacity: 0.16,
  },
  // Return to darkness
  {
    timeMs: 505,
    centerDarkness: 0.98,
    edgeDarkness: 1,
    lightRadiusPct: 8,
    bulbGlowOpacity: 0.03,
    warmWashOpacity: 0.01,
  },
  {
    timeMs: 600,
    centerDarkness: 0.99,
    edgeDarkness: 1,
    lightRadiusPct: 6,
    bulbGlowOpacity: 0.02,
    warmWashOpacity: 0.01,
  },
  // Flicker 2: slightly wider warm pulse
  {
    timeMs: 655,
    centerDarkness: 0.38,
    edgeDarkness: 0.95,
    lightRadiusPct: 44,
    bulbGlowOpacity: 0.74,
    warmWashOpacity: 0.34,
  },
  {
    timeMs: 730,
    centerDarkness: 0.48,
    edgeDarkness: 0.96,
    lightRadiusPct: 36,
    bulbGlowOpacity: 0.54,
    warmWashOpacity: 0.22,
  },
  // Drop back dark
  {
    timeMs: 805,
    centerDarkness: 0.94,
    edgeDarkness: 0.99,
    lightRadiusPct: 12,
    bulbGlowOpacity: 0.06,
    warmWashOpacity: 0.02,
  },
  {
    timeMs: 880,
    centerDarkness: 0.95,
    edgeDarkness: 0.99,
    lightRadiusPct: 10,
    bulbGlowOpacity: 0.05,
    warmWashOpacity: 0.02,
  },
  // Flicker 3: stronger ignition spark followed by quick ballast dip
  {
    timeMs: 940,
    centerDarkness: 0.22,
    edgeDarkness: 0.87,
    lightRadiusPct: 60,
    bulbGlowOpacity: 0.9,
    warmWashOpacity: 0.4,
  },
  {
    timeMs: 1025,
    centerDarkness: 0.62,
    edgeDarkness: 0.94,
    lightRadiusPct: 34,
    bulbGlowOpacity: 0.28,
    warmWashOpacity: 0.12,
  },
  // Final ignition: warm light blooms outward from the lamp and reveals the entire bunker
  {
    timeMs: 1130,
    centerDarkness: 0.14,
    edgeDarkness: 0.78,
    lightRadiusPct: 72,
    bulbGlowOpacity: 1,
    warmWashOpacity: 0.44,
    easing: 'easeOut',
  },
  {
    timeMs: 1620,
    centerDarkness: 0,
    edgeDarkness: 0.26,
    lightRadiusPct: 128,
    bulbGlowOpacity: 0.82,
    warmWashOpacity: 0.24,
    easing: 'easeOut',
  },
  {
    timeMs: 2200,
    centerDarkness: 0,
    edgeDarkness: 0,
    lightRadiusPct: 165,
    bulbGlowOpacity: 0.68,
    warmWashOpacity: 0.14,
    easing: 'easeOut',
  },
];

export const ENTRANCE_DURATION_MS =
  ENTRANCE_TIMELINE[ENTRANCE_TIMELINE.length - 1].timeMs;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Evaluates the smooth entrance lamp lighting frame at any elapsed millisecond.
 */
export function evaluateEntranceLampFrame(elapsedMs: number): LampFrame {
  if (elapsedMs <= 0) {
    return INITIAL_DARK_FRAME;
  }
  if (elapsedMs >= ENTRANCE_DURATION_MS) {
    return STEADY_LAMP_FRAME;
  }

  for (let i = 0; i < ENTRANCE_TIMELINE.length - 1; i += 1) {
    const start = ENTRANCE_TIMELINE[i];
    const end = ENTRANCE_TIMELINE[i + 1];
    if (elapsedMs >= start.timeMs && elapsedMs <= end.timeMs) {
      const span = Math.max(1, end.timeMs - start.timeMs);
      const rawT = Math.min(1, Math.max(0, (elapsedMs - start.timeMs) / span));
      const t = end.easing === 'easeOut' ? 1 - Math.pow(1 - rawT, 3) : rawT;
      return {
        phase: 'entrance',
        centerDarkness: lerp(start.centerDarkness, end.centerDarkness, t),
        edgeDarkness: lerp(start.edgeDarkness, end.edgeDarkness, t),
        lightRadiusPct: lerp(start.lightRadiusPct, end.lightRadiusPct, t),
        bulbGlowOpacity: lerp(start.bulbGlowOpacity, end.bulbGlowOpacity, t),
        warmWashOpacity: lerp(start.warmWashOpacity, end.warmWashOpacity, t),
      };
    }
  }

  return STEADY_LAMP_FRAME;
}

/**
 * Pure non-interactive lighting overlay anchored directly onto the existing
 * top-center brass pendant lamp of the MISSION 04 bunker background image.
 *
 * - Entrance (0..2200ms):
 *   1. Starts in true 100% darkness (background, boards, desk & radio completely hidden)
 *   2. Overhead pendant lamp flickers 3 times with brief, weak warm light
 *   3. Lamp ignites fully as warm light radiates outward from the fixture to reveal the room
 *   4. Settles cleanly to 0% darkness (normal room lighting & original colors preserved)
 * - Gameplay (steady):
 *   Occasional, irregular, subtle voltage dips (6.5s..14.5s random spacing) that never
 *   obscure text/controls and always remain pointer-events-none.
 */
interface Mission04PendantLampProps {
  onEntranceComplete?: () => void;
  /** Optional explicit override; defaults to MissionBriefingGate gameplay-active state. */
  active?: boolean;
}

export function Mission04PendantLamp({
  onEntranceComplete,
  active,
}: Mission04PendantLampProps = {}) {
  const isGameplayActive = useMissionGameplayActive();
  const shouldStart = active ?? isGameplayActive;
  const [frame, setFrame] = useState<LampFrame>(INITIAL_DARK_FRAME);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!shouldStart) {
      setFrame(INITIAL_DARK_FRAME);
      return;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setFrame(STEADY_LAMP_FRAME);
      onEntranceComplete?.();
      return;
    }

    let cancelled = false;
    let rafId: number | null = null;
    const activeTimers = new Set<number>();

    const scheduleTimeout = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        activeTimers.delete(id);
        if (!cancelled) {
          fn();
        }
      }, ms);
      activeTimers.add(id);
    };

    // Irregular, subtle ambient voltage fluctuations after entrance lighting stabilizes
    const scheduleNextAmbientDip = () => {
      const waitMs = 6500 + Math.round(Math.random() * 8000); // 6.5s..14.5s irregular
      scheduleTimeout(() => {
        const isDoubleDip = Math.random() < 0.35;
        const dipEdge = 0.06 + Math.random() * 0.04; // ultra-subtle 0.06..0.10
        const dipCenter = dipEdge * 0.45;
        const dipBulb = 0.34 + Math.random() * 0.14;
        const dipWash = 0.06 + Math.random() * 0.03;

        setFrame({
          phase: 'steady',
          centerDarkness: dipCenter,
          edgeDarkness: dipEdge,
          lightRadiusPct: 148,
          bulbGlowOpacity: dipBulb,
          warmWashOpacity: dipWash,
        });

        if (isDoubleDip) {
          scheduleTimeout(() => {
            setFrame({
              ...STEADY_LAMP_FRAME,
              edgeDarkness: 0.02,
              bulbGlowOpacity: 0.62,
            });
          }, 125);

          scheduleTimeout(() => {
            setFrame({
              phase: 'steady',
              centerDarkness: dipCenter * 0.85,
              edgeDarkness: dipEdge * 0.85,
              lightRadiusPct: 152,
              bulbGlowOpacity: dipBulb + 0.09,
              warmWashOpacity: dipWash + 0.02,
            });
          }, 235);

          scheduleTimeout(() => {
            setFrame(STEADY_LAMP_FRAME);
            scheduleNextAmbientDip();
          }, 370);
        } else {
          scheduleTimeout(() => {
            setFrame(STEADY_LAMP_FRAME);
            scheduleNextAmbientDip();
          }, 185 + Math.round(Math.random() * 95));
        }
      }, waitMs);
    };

    // Smooth 60fps entrance ignition animation from true pitch black
    const startTs =
      typeof performance !== 'undefined' ? performance.now() : Date.now();

    const tickEntrance = () => {
      if (cancelled) return;
      const now =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsedMs = Math.max(0, now - startTs);
      const nextFrame = evaluateEntranceLampFrame(elapsedMs);
      setFrame(nextFrame);

      if (elapsedMs >= ENTRANCE_DURATION_MS) {
        rafId = null;
        onEntranceComplete?.();
        scheduleNextAmbientDip();
        return;
      }

      rafId = window.requestAnimationFrame(tickEntrance);
    };

    rafId = window.requestAnimationFrame(tickEntrance);

    return () => {
      cancelled = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      for (const id of activeTimers) {
        window.clearTimeout(id);
      }
      activeTimers.clear();
    };
  }, [onEntranceComplete, shouldStart]);

  const hasDarkness =
    frame.edgeDarkness > 0.002 || frame.centerDarkness > 0.002;
  const isSteady = frame.phase === 'steady';
  const steadyTransition = isSteady ? 'opacity 260ms ease-out' : 'none';

  // Radial darkness aperture centered strictly on the existing pendant lamp at (50%, 10.6%)
  const buildDarknessBackground = (): string => {
    const cD = Math.min(1, Math.max(0, frame.centerDarkness));
    const eD = Math.min(1, Math.max(0, frame.edgeDarkness));
    const r = Math.max(0, frame.lightRadiusPct);

    if (r <= 1) {
      return `rgba(2, 3, 6, ${eD.toFixed(3)})`;
    }

    const midInner = cD + (eD - cD) * 0.28;
    const midOuter = cD + (eD - cD) * 0.74;
    return `radial-gradient(ellipse ${r.toFixed(1)}% ${(r * 1.16).toFixed(1)}% at 50% 10.6%, rgba(12, 8, 4, ${cD.toFixed(3)}) 0%, rgba(9, 7, 5, ${midInner.toFixed(3)}) 38%, rgba(5, 5, 8, ${midOuter.toFixed(3)}) 72%, rgba(2, 3, 6, ${eD.toFixed(3)}) 100%)`;
  };

  const washRadiusX = Math.max(18, Math.min(95, frame.lightRadiusPct * 0.62));
  const washRadiusY = Math.max(24, Math.min(98, frame.lightRadiusPct * 0.72));

  return (
    <div
      aria-hidden="true"
      data-lamp-phase={frame.phase}
      data-edge-darkness={frame.edgeDarkness.toFixed(2)}
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden select-none"
    >
      {/* 1. Full-Room Pitch-Black Darkness Veil with Expanding Radial Light Aperture from (50%, 10.6%) */}
      {hasDarkness && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: buildDarknessBackground(),
            transition: steadyTransition,
          }}
        />
      )}

      {/* 2. Expanding Warm Amber Illumination Wash pouring outward from the pendant lamp */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse ${washRadiusX.toFixed(1)}% ${washRadiusY.toFixed(1)}% at 50% 10.6%, rgba(255, 214, 128, 0.72) 0%, rgba(255, 174, 72, 0.32) 42%, rgba(255, 140, 42, 0.08) 72%, transparent 100%)`,
          mixBlendMode: 'screen',
          opacity: frame.warmWashOpacity,
          transition: steadyTransition,
        }}
      />

      {/* 3. Localized Warm Tungsten Core Glow anchored directly inside the brass lamp cage */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          left: '50.0%',
          top: '10.6%',
          width: '13.5%',
          height: '22%',
          background:
            'radial-gradient(circle at center, rgba(255, 245, 206, 0.9) 0%, rgba(255, 198, 92, 0.52) 38%, rgba(255, 150, 40, 0.16) 66%, transparent 84%)',
          mixBlendMode: 'screen',
          opacity: frame.bulbGlowOpacity,
          transition: steadyTransition,
        }}
      />
    </div>
  );
}
