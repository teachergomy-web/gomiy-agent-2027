import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion } from 'motion/react';
import {
  MISSION_05_ASSETS,
  MISSION_05_DOOR_GEOMETRY,
  MISSION_05_DOOR_TIMELINE,
  type Mission05DoorSequenceScene,
} from '../../../config/mission05Data';
import { soundEngine } from '../../../utils/soundEngine';
import type { ComposedIdCardResult } from './localAgentCompositor';

interface Mission05CoreDoorOpeningSceneProps {
  completedIdCard: ComposedIdCardResult | null;
  onPhaseChange: (phase: Mission05DoorSequenceScene) => void;
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const easeInOutCubic = (t: number): number => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

const easeInCubic = (t: number): number => {
  const x = clamp01(t);
  return x * x * x;
};

function resolveDoorPhase(elapsedMs: number): Mission05DoorSequenceScene {
  if (elapsedMs < MISSION_05_DOOR_TIMELINE.unlockEndMs) return 'doorUnlock';
  if (elapsedMs < MISSION_05_DOOR_TIMELINE.mechanicalEndMs)
    return 'mechanicalRelease';
  if (elapsedMs < MISSION_05_DOOR_TIMELINE.openingEndMs) return 'doorOpening';
  if (elapsedMs < MISSION_05_DOOR_TIMELINE.openedEndMs) return 'doorOpened';
  if (elapsedMs < MISSION_05_DOOR_TIMELINE.pushInEndMs) return 'cameraPushIn';
  return 'missionComplete';
}

interface EnergyMoteSpec {
  readonly id: number;
  readonly baseX: number;
  readonly baseY: number;
  readonly driftX: number;
  readonly driftY: number;
  readonly sizeCqw: number;
  readonly tone: 'cyan' | 'gold';
  readonly phaseOffset: number;
}

/** Deterministic ambient holographic particles drifting softly out of the opened lab */
const ENERGY_MOTES: readonly EnergyMoteSpec[] = [
  { id: 1, baseX: 46, baseY: 34, driftX: -5, driftY: -7, sizeCqw: 0.42, tone: 'cyan', phaseOffset: 0.0 },
  { id: 2, baseX: 54, baseY: 36, driftX: 6, driftY: -6, sizeCqw: 0.36, tone: 'gold', phaseOffset: 0.5 },
  { id: 3, baseX: 43, baseY: 50, driftX: -7, driftY: -4, sizeCqw: 0.48, tone: 'cyan', phaseOffset: 1.1 },
  { id: 4, baseX: 58, baseY: 52, driftX: 7, driftY: -5, sizeCqw: 0.4, tone: 'cyan', phaseOffset: 1.6 },
  { id: 5, baseX: 49, baseY: 28, driftX: -2, driftY: -8, sizeCqw: 0.34, tone: 'gold', phaseOffset: 2.0 },
  { id: 6, baseX: 52, baseY: 60, driftX: 3, driftY: -9, sizeCqw: 0.46, tone: 'cyan', phaseOffset: 2.5 },
  { id: 7, baseX: 39, baseY: 42, driftX: -8, driftY: -6, sizeCqw: 0.38, tone: 'gold', phaseOffset: 3.1 },
  { id: 8, baseX: 62, baseY: 40, driftX: 8, driftY: -5, sizeCqw: 0.44, tone: 'cyan', phaseOffset: 3.7 },
  { id: 9, baseX: 47, baseY: 66, driftX: -4, driftY: -8, sizeCqw: 0.32, tone: 'cyan', phaseOffset: 4.2 },
  { id: 10, baseX: 55, baseY: 65, driftX: 5, driftY: -7, sizeCqw: 0.38, tone: 'gold', phaseOffset: 4.8 },
  { id: 11, baseX: 35, baseY: 56, driftX: -9, driftY: -4, sizeCqw: 0.34, tone: 'cyan', phaseOffset: 5.3 },
  { id: 12, baseX: 66, baseY: 55, driftX: 9, driftY: -4, sizeCqw: 0.36, tone: 'cyan', phaseOffset: 5.9 },
];

interface CelebrationParticleSpec {
  readonly id: number;
  readonly startXPct: number;
  readonly startYPct: number;
  readonly dxCqw: number;
  readonly dyCqw: number;
  readonly sizeCqw: number;
  readonly tone: 'gold' | 'cyan';
  readonly durationSec: number;
  readonly delaySec: number;
}

/** Refined gold & cyan micro-particles radiating softly around the final ID card (never obstructing card or text) */
const CARD_CELEBRATION_PARTICLES: readonly CelebrationParticleSpec[] = [
  { id: 1, startXPct: 8, startYPct: 14, dxCqw: -3.2, dyCqw: -2.8, sizeCqw: 0.36, tone: 'gold', durationSec: 3.1, delaySec: 0.0 },
  { id: 2, startXPct: 24, startYPct: 6, dxCqw: -1.6, dyCqw: -3.4, sizeCqw: 0.3, tone: 'cyan', durationSec: 2.8, delaySec: 0.45 },
  { id: 3, startXPct: 50, startYPct: 4, dxCqw: 0.2, dyCqw: -3.2, sizeCqw: 0.34, tone: 'gold', durationSec: 3.3, delaySec: 0.9 },
  { id: 4, startXPct: 76, startYPct: 6, dxCqw: 1.8, dyCqw: -3.5, sizeCqw: 0.3, tone: 'cyan', durationSec: 2.9, delaySec: 0.25 },
  { id: 5, startXPct: 92, startYPct: 16, dxCqw: 3.4, dyCqw: -2.6, sizeCqw: 0.38, tone: 'gold', durationSec: 3.2, delaySec: 0.7 },
  { id: 6, startXPct: 96, startYPct: 44, dxCqw: 4.1, dyCqw: -0.9, sizeCqw: 0.32, tone: 'cyan', durationSec: 2.7, delaySec: 1.15 },
  { id: 7, startXPct: 95, startYPct: 72, dxCqw: 3.8, dyCqw: 1.6, sizeCqw: 0.36, tone: 'gold', durationSec: 3.4, delaySec: 0.35 },
  { id: 8, startXPct: 84, startYPct: 94, dxCqw: 2.4, dyCqw: 2.8, sizeCqw: 0.3, tone: 'cyan', durationSec: 3.0, delaySec: 0.8 },
  { id: 9, startXPct: 58, startYPct: 96, dxCqw: 0.6, dyCqw: 3.1, sizeCqw: 0.34, tone: 'gold', durationSec: 3.2, delaySec: 1.3 },
  { id: 10, startXPct: 34, startYPct: 96, dxCqw: -1.1, dyCqw: 2.9, sizeCqw: 0.3, tone: 'cyan', durationSec: 2.85, delaySec: 0.55 },
  { id: 11, startXPct: 12, startYPct: 90, dxCqw: -2.8, dyCqw: 2.3, sizeCqw: 0.36, tone: 'gold', durationSec: 3.35, delaySec: 1.05 },
  { id: 12, startXPct: 4, startYPct: 66, dxCqw: -3.9, dyCqw: 1.0, sizeCqw: 0.32, tone: 'cyan', durationSec: 2.95, delaySec: 0.2 },
  { id: 13, startXPct: 4, startYPct: 38, dxCqw: -4.0, dyCqw: -1.2, sizeCqw: 0.34, tone: 'gold', durationSec: 3.15, delaySec: 0.65 },
  { id: 14, startXPct: 66, startYPct: 8, dxCqw: 1.1, dyCqw: -2.9, sizeCqw: 0.28, tone: 'gold', durationSec: 2.75, delaySec: 1.45 },
  { id: 15, startXPct: 18, startYPct: 94, dxCqw: -2.0, dyCqw: 2.5, sizeCqw: 0.28, tone: 'cyan', durationSec: 3.1, delaySec: 1.65 },
  { id: 16, startXPct: 94, startYPct: 30, dxCqw: 3.6, dyCqw: -1.8, sizeCqw: 0.28, tone: 'gold', durationSec: 2.9, delaySec: 1.85 },
];

const ID_CARD_FADE_IN_DELAY_SEC = 1.85;

/**
 * MISSION 05 Stage 6 — 10.0-Second Core Door Opening Animation & Permanent Finale:
 *
 * Strictly layered 16:9 architecture:
 *   Layer 1 (Bottom): High-res `Futuristic Holographic Research Lab.png` + central energy core & console glow.
 *   Layer 2 (Middle): Fixed metallic bulkhead frame & right-wall keypad masked cleanly out of `未來實驗室金屬艙門.png`
 *                     along the exact pixel-measured 8-vertex octagonal doorway aperture.
 *   Layer 3 (Upper):  Independent Left & Right metallic door leaves clipped strictly inside the doorway track,
 *                     sliding horizontally outward without stretching, rotating, shrinking, or fading out.
 *   Layer 4 (Top):    Sequential frame unlock LEDs (cyan -> warm gold/white), center seam light fissure,
 *                     atmospheric particles, and final permanent `MISSION COMPLETE` plaque at t >= 10.0s.
 */
export function Mission05CoreDoorOpeningScene({
  completedIdCard,
  onPhaseChange,
}: Mission05CoreDoorOpeningSceneProps) {
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const startedAtRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const lastPhaseRef = useRef<Mission05DoorSequenceScene | null>(null);
  const triggeredAudioPhasesRef = useRef<Set<Mission05DoorSequenceScene>>(
    new Set(),
  );
  const onPhaseChangeRef = useRef(onPhaseChange);
  onPhaseChangeRef.current = onPhaseChange;

  useEffect(() => {
    const triggerPhaseSideEffects = (phase: Mission05DoorSequenceScene) => {
      if (lastPhaseRef.current !== phase) {
        lastPhaseRef.current = phase;
        onPhaseChangeRef.current(phase);
      }

      if (!triggeredAudioPhasesRef.current.has(phase)) {
        triggeredAudioPhasesRef.current.add(phase);
        switch (phase) {
          case 'doorUnlock':
            soundEngine.playDoorElectronicUnlock();
            break;
          case 'mechanicalRelease':
            soundEngine.playDoorMechanicalRelease();
            break;
          case 'doorOpening':
            soundEngine.playDoorHeavySlide();
            break;
          case 'doorOpened':
            soundEngine.playDoorOpenEnergyIgnite();
            break;
          case 'cameraPushIn':
            soundEngine.playLabCameraPushAmbience();
            break;
          case 'missionComplete':
            soundEngine.playMissionSuccess();
            break;
        }
      }
    };

    if (typeof window === 'undefined') return;

    // Anchor monotonic clock once so re-renders or viewport resizing never restart the 10s sequence
    if (startedAtRef.current === null) {
      startedAtRef.current = performance.now();
    }

    triggerPhaseSideEffects('doorUnlock');

    const tick = (now: number) => {
      const origin = startedAtRef.current ?? now;
      const clamped = Math.min(
        MISSION_05_DOOR_TIMELINE.totalDurationMs,
        Math.max(0, now - origin),
      );
      const nextPhase = resolveDoorPhase(clamped);

      setElapsedMs(clamped);
      triggerPhaseSideEffects(nextPhase);

      if (clamped < MISSION_05_DOOR_TIMELINE.totalDurationMs) {
        rafIdRef.current = window.requestAnimationFrame(tick);
      } else {
        rafIdRef.current = null;
      }
    };

    rafIdRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      soundEngine.stopDoorSequenceAudio();
    };
  }, []);

  const phase = resolveDoorPhase(elapsedMs);
  const isComplete = phase === 'missionComplete';

  // --- Phase 1 (0.0s - 1.5s): Sequential Frame LED Unlock Progress ---
  const unlockT = clamp01(elapsedMs / MISSION_05_DOOR_TIMELINE.unlockEndMs);
  const segBottomProg = easeInOutCubic(clamp01((unlockT - 0.0) / 0.24));
  const segVerticalProg = easeInOutCubic(clamp01((unlockT - 0.14) / 0.36));
  const segChamferProg = easeInOutCubic(clamp01((unlockT - 0.44) / 0.32));
  const segTopBeaconProg = easeInOutCubic(clamp01((unlockT - 0.72) / 0.28));

  // --- Phase 2 (1.5s - 2.5s): Mechanical Release Seam Light & Damped Tremor ---
  const mechT = clamp01(
    (elapsedMs - MISSION_05_DOOR_TIMELINE.unlockEndMs) /
      (MISSION_05_DOOR_TIMELINE.mechanicalEndMs -
        MISSION_05_DOOR_TIMELINE.unlockEndMs),
  );
  const seamBuild =
    elapsedMs < MISSION_05_DOOR_TIMELINE.unlockEndMs
      ? 0
      : elapsedMs < MISSION_05_DOOR_TIMELINE.mechanicalEndMs
        ? easeInOutCubic(mechT)
        : Math.max(
            0,
            1 -
              clamp01(
                (elapsedMs - MISSION_05_DOOR_TIMELINE.mechanicalEndMs) / 900,
              ),
          );

  // Subtle mechanical bolt disengagement tremor ONLY during 1.5s - 2.5s (zero early sliding!)
  const mechEnvelope =
    phase === 'mechanicalRelease'
      ? Math.sin(mechT * Math.PI) * Math.exp(-mechT * 0.9)
      : 0;
  const tremorXPct =
    phase === 'mechanicalRelease'
      ? Math.sin(elapsedMs * 0.085) * 0.11 * mechEnvelope
      : 0;
  const tremorYPct =
    phase === 'mechanicalRelease'
      ? Math.cos(elapsedMs * 0.11) * 0.06 * mechEnvelope
      : 0;

  // --- Phase 3 (2.5s - 6.0s): Independent Left & Right Door Leaf Horizontal Slide ---
  const rawSlideT = clamp01(
    (elapsedMs - MISSION_05_DOOR_TIMELINE.mechanicalEndMs) /
      (MISSION_05_DOOR_TIMELINE.openingEndMs -
        MISSION_05_DOOR_TIMELINE.mechanicalEndMs),
  );
  const slideProgress =
    elapsedMs < MISSION_05_DOOR_TIMELINE.mechanicalEndMs
      ? 0
      : elapsedMs >= MISSION_05_DOOR_TIMELINE.openingEndMs
        ? 1
        : easeInOutCubic(rawSlideT);

  const leftLeafTranslatePct =
    -slideProgress * MISSION_05_DOOR_GEOMETRY.leftLeafSlideTravelPct +
    tremorXPct;
  const rightLeafTranslatePct =
    slideProgress * MISSION_05_DOOR_GEOMETRY.rightLeafSlideTravelPct -
    tremorXPct;

  // --- Phase 4 (6.0s - 7.0s): Full Open & Central Energy Core / Console Ignition ---
  const coreIgniteT = easeInOutCubic(
    clamp01(
      (elapsedMs - (MISSION_05_DOOR_TIMELINE.openingEndMs - 150)) /
        (MISSION_05_DOOR_TIMELINE.openedEndMs -
          (MISSION_05_DOOR_TIMELINE.openingEndMs - 150)),
    ),
  );

  // --- Phase 5 (7.0s - 10.0s): Smooth Forward Camera Dolly Toward Central Energy Core ---
  const rawPushT = clamp01(
    (elapsedMs - MISSION_05_DOOR_TIMELINE.openedEndMs) /
      (MISSION_05_DOOR_TIMELINE.pushInEndMs -
        MISSION_05_DOOR_TIMELINE.openedEndMs),
  );
  const pushProgress =
    elapsedMs < MISSION_05_DOOR_TIMELINE.openedEndMs
      ? 0
      : elapsedMs >= MISSION_05_DOOR_TIMELINE.pushInEndMs
        ? 1
        : easeInOutCubic(rawPushT);

  // Research lab pushes gently forward (1.00 -> 1.18) centered strictly on the holographic cube (50%, 44.87%)
  const labScale = 1 + pushProgress * 0.18;
  // Foreground bulkhead doorway expands past the camera lens (1.00 -> 2.95) for authentic 3D depth parallax
  const doorFrameScale = 1 + easeInCubic(pushProgress) * 1.95;
  const doorFrameOpacity =
    pushProgress <= 0.56 ? 1 : Math.max(0, 1 - (pushProgress - 0.56) / 0.34);

  // Gentle entrance veil fading out cleanly from dark transition in the first 220ms of unlock
  const entryVeilOpacity = Math.max(0, 1 - elapsedMs / 220);

  // Subtle volumetric light spill through the opening doorway
  const doorwaySpillOpacity =
    slideProgress > 0.02
      ? Math.sin(Math.min(1, slideProgress * 1.15) * Math.PI * 0.75) *
        (1 - pushProgress * 0.85) *
        0.55
      : 0;

  // Particle visibility across Phases 3 -> 5
  const particlesOpacity =
    slideProgress > 0.12
      ? clamp01((slideProgress - 0.12) / 0.45) * (1 - pushProgress * 0.35)
      : 0;

  return (
    <div
      data-mission05-scene={phase}
      data-mission05-door-sequence="true"
      data-mission05-elapsed-ms={Math.round(elapsedMs)}
      data-mission05-slide-progress={slideProgress.toFixed(3)}
      data-mission05-push-progress={pushProgress.toFixed(3)}
      className="relative h-full w-full overflow-hidden bg-[#050A12] select-none"
    >
      {/* ========================================================================
          LAYER 1 (BOTTOM): HIGH-RES RESEARCH LAB INTERIOR + ENERGY CORE & CONSOLES
         ======================================================================== */}
      <div
        data-mission05-layer="lab-interior"
        className="absolute inset-0 z-10 overflow-hidden will-change-transform"
        style={{
          transform: `scale(${labScale.toFixed(4)})`,
          transformOrigin: `${MISSION_05_DOOR_GEOMETRY.labEnergyCorePct.x}% ${MISSION_05_DOOR_GEOMETRY.labEnergyCorePct.y}%`,
        }}
      >
        <img
          src={MISSION_05_ASSETS.researchLabInterior}
          alt="高米研究基地核心區內部場景"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{
            filter: `brightness(${(0.76 + slideProgress * 0.24 + coreIgniteT * 0.08).toFixed(3)}) saturate(${(0.95 + coreIgniteT * 0.18).toFixed(3)})`,
          }}
        />

        {/* Phase 4+ Central Blue Energy Core Ignition Bloom (Locked at 50.0%, 44.87%) */}
        {coreIgniteT > 0.01 && (
          <div
            aria-hidden="true"
            data-mission05-energy-core-glow="true"
            className="pointer-events-none absolute inset-0"
            style={{ opacity: coreIgniteT }}
          >
            {/* Radiant Cyan/White Holographic Cube Aura */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                left: `${MISSION_05_DOOR_GEOMETRY.labEnergyCorePct.x}%`,
                top: `${MISSION_05_DOOR_GEOMETRY.labEnergyCorePct.y}%`,
                width: `${24 + coreIgniteT * 10}cqw`,
                height: `${24 + coreIgniteT * 10}cqw`,
                background:
                  'radial-gradient(circle, rgba(215, 253, 255, 0.58) 0%, rgba(0, 224, 255, 0.34) 36%, rgba(14, 145, 255, 0.12) 64%, transparent 78%)',
                mixBlendMode: 'screen',
              }}
            />

            {/* Vertical Holographic Containment Light Column */}
            <div
              className="absolute -translate-x-1/2"
              style={{
                left: `${MISSION_05_DOOR_GEOMETRY.labEnergyCorePct.x}%`,
                top: '14%',
                width: '18cqw',
                height: '46%',
                background:
                  'linear-gradient(180deg, rgba(84, 240, 255, 0.34) 0%, rgba(0, 217, 245, 0.18) 52%, transparent 100%)',
                mixBlendMode: 'screen',
                filter: 'blur(0.7cqw)',
              }}
            />

            {/* Expanding Resonance Halo Ring on Core Activation */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#7DF9FF]/75"
              style={{
                left: `${MISSION_05_DOOR_GEOMETRY.labEnergyCorePct.x}%`,
                top: `${MISSION_05_DOOR_GEOMETRY.labEnergyCorePct.y}%`,
                width: `${12 + coreIgniteT * 20}cqw`,
                height: `${12 + coreIgniteT * 20}cqw`,
                opacity: Math.max(0, (1 - coreIgniteT * 0.72) * 0.75),
                boxShadow:
                  '0 0 1.8cqw rgba(0, 229, 255, 0.75), inset 0 0 1.2cqw rgba(125, 249, 255, 0.45)',
              }}
            />

            {/* Left & Right Control Console Illumination Pulses */}
            <div
              className="absolute"
              style={{
                left: '10%',
                top: '32%',
                width: '26%',
                height: '28%',
                background:
                  'radial-gradient(ellipse at center, rgba(0, 224, 255, 0.24) 0%, transparent 72%)',
                mixBlendMode: 'screen',
              }}
            />
            <div
              className="absolute"
              style={{
                right: '10%',
                top: '32%',
                width: '26%',
                height: '28%',
                background:
                  'radial-gradient(ellipse at center, rgba(0, 224, 255, 0.24) 0%, transparent 72%)',
                mixBlendMode: 'screen',
              }}
            />
          </div>
        )}
      </div>

      {/* ========================================================================
          FOREGROUND CORE DOORWAY PARALLAX ASSEMBLY (LAYERS 2, 3 & FRAME LEDS)
          Remains rock-solid at 1.0x during Phases 1-4, then expands smoothly past
          the camera lens during Phase 5 cameraPushIn for authentic 3D depth.
         ======================================================================== */}
      {doorFrameOpacity > 0.005 && (
        <div
          data-mission05-doorway-assembly="true"
          className="pointer-events-none absolute inset-0 z-20 will-change-transform"
          style={{
            transform: `scale(${doorFrameScale.toFixed(4)})`,
            transformOrigin: `${MISSION_05_DOOR_GEOMETRY.doorwayCenterPct.x}% ${MISSION_05_DOOR_GEOMETRY.doorwayCenterPct.y}%`,
            opacity: doorFrameOpacity,
          }}
        >
          {/* ====================================================================
              LAYER 2 (MIDDLE): FIXED BULKHEAD FRAME & RIGHT-WALL KEYPAD
              Uses exact 8-vertex SVG cutout mask so the octagonal doorway opening
              is 100% transparent, revealing Layer 1 strictly inside the aperture.
             ==================================================================== */}
          <div
            data-mission05-layer="door-frame"
            className="absolute inset-0 z-10"
          >
            <svg
              viewBox={`0 0 ${MISSION_05_DOOR_GEOMETRY.imageWidth} ${MISSION_05_DOOR_GEOMETRY.imageHeight}`}
              preserveAspectRatio="none"
              className="h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <mask id="mission05-core-door-frame-mask">
                  <rect
                    x="0"
                    y="0"
                    width={MISSION_05_DOOR_GEOMETRY.imageWidth}
                    height={MISSION_05_DOOR_GEOMETRY.imageHeight}
                    fill="white"
                  />
                  <polygon
                    points={MISSION_05_DOOR_GEOMETRY.apertureSvgPoints}
                    fill="black"
                  />
                </mask>
              </defs>
              <image
                href={MISSION_05_ASSETS.coreDoorClosed}
                x="0"
                y="0"
                width={MISSION_05_DOOR_GEOMETRY.imageWidth}
                height={MISSION_05_DOOR_GEOMETRY.imageHeight}
                preserveAspectRatio="none"
                mask="url(#mission05-core-door-frame-mask)"
              />
            </svg>

            {/* Right-Wall Mounted Access Panel (Unlocked Authorized Warm-Gold / Cyan Glow) */}
            <div
              className="absolute"
              style={{
                left: '82.6%',
                top: '39.2%',
                width: '10.6%',
                aspectRatio: '1536 / 1024',
              }}
            >
              <span
                aria-hidden="true"
                className="absolute -inset-[10%] rounded-[0.8cqw]"
                style={{
                  background: `radial-gradient(ellipse at center, rgba(255, 217, 125, ${(0.22 + unlockT * 0.42).toFixed(3)}) 0%, rgba(0, 217, 245, 0.14) 55%, transparent 80%)`,
                }}
              />
              <img
                src={MISSION_05_ASSETS.wallKeypadPanel}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="relative h-full w-full object-contain"
                style={{
                  filter:
                    'drop-shadow(0 0.55cqw 0.9cqw rgba(0, 0, 0, 0.88)) drop-shadow(0 0 0.7cqw rgba(255, 217, 125, 0.48))',
                }}
              />
            </div>
          </div>

          {/* ====================================================================
              LAYER 3 (UPPER): INDEPENDENT LEFT & RIGHT SLIDING DOOR LEAVES
              Clipped strictly to the exact octagonal doorway track so each leaf
              slides smoothly horizontally into its bulkhead pocket without ever
              overlapping the outer wall, revealing wrong background, scaling,
              rotating, or fading out.
             ==================================================================== */}
          <div
            data-mission05-layer="door-leaves"
            className="absolute inset-0 z-20 overflow-hidden"
            style={{
              clipPath: MISSION_05_DOOR_GEOMETRY.apertureCssPolygon,
            }}
          >
            {/* Left Metallic Door Leaf (Slides Strictly Left) */}
            <div
              data-mission05-door-leaf="left"
              data-translate-x={leftLeafTranslatePct.toFixed(3)}
              className="absolute inset-0 will-change-transform"
              style={{
                transform: `translate3d(${leftLeafTranslatePct.toFixed(3)}%, ${tremorYPct.toFixed(3)}%, 0)`,
              }}
            >
              <img
                src={MISSION_05_ASSETS.coreDoorClosed}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="h-full w-full object-fill"
                style={{
                  clipPath: 'inset(0% 48.47% 0% 0%)',
                }}
              />
              {/* Metallic Inner Slab Edge Highlight Along Center Cut */}
              {slideProgress > 0.005 && (
                <div
                  aria-hidden="true"
                  className="absolute top-[19.8%] h-[57.4%] w-[0.38%]"
                  style={{
                    left: '51.18%',
                    background:
                      'linear-gradient(90deg, rgba(12, 22, 34, 0.88) 0%, rgba(164, 220, 245, 0.55) 65%, rgba(255, 245, 215, 0.7) 100%)',
                    boxShadow: '0.25cqw 0 0.9cqw rgba(0, 0, 0, 0.78)',
                  }}
                />
              )}
            </div>

            {/* Right Metallic Door Leaf (Slides Strictly Right) */}
            <div
              data-mission05-door-leaf="right"
              data-translate-x={rightLeafTranslatePct.toFixed(3)}
              className="absolute inset-0 will-change-transform"
              style={{
                transform: `translate3d(${rightLeafTranslatePct.toFixed(3)}%, ${(-tremorYPct).toFixed(3)}%, 0)`,
              }}
            >
              <img
                src={MISSION_05_ASSETS.coreDoorClosed}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="h-full w-full object-fill"
                style={{
                  clipPath: 'inset(0% 0% 0% 51.47%)',
                }}
              />
              {/* Metallic Inner Slab Edge Highlight Along Center Cut */}
              {slideProgress > 0.005 && (
                <div
                  aria-hidden="true"
                  className="absolute top-[19.8%] h-[57.4%] w-[0.38%]"
                  style={{
                    left: '51.48%',
                    background:
                      'linear-gradient(90deg, rgba(255, 245, 215, 0.7) 0%, rgba(164, 220, 245, 0.55) 35%, rgba(12, 22, 34, 0.88) 100%)',
                    boxShadow: '-0.25cqw 0 0.9cqw rgba(0, 0, 0, 0.78)',
                  }}
                />
              )}
            </div>

            {/* Subtle Interior Volumetric Light Spill Along Door Aperture Edges */}
            {doorwaySpillOpacity > 0.01 && (
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  opacity: doorwaySpillOpacity,
                  background:
                    'radial-gradient(ellipse 46% 62% at 51.5% 48%, rgba(110, 240, 255, 0.45) 0%, rgba(255, 238, 194, 0.16) 45%, transparent 78%)',
                  mixBlendMode: 'screen',
                }}
              />
            )}
          </div>

          {/* ====================================================================
              LAYER 4A (TOP FRAME FX): SEQUENTIAL DOOR-FRAME UNLOCK LEDS &
              PHASE 2 CENTER-SEAM WARM-WHITE LIGHT FISSURE
             ==================================================================== */}
          <svg
            data-mission05-layer="frame-lighting-fx"
            viewBox={`0 0 ${MISSION_05_DOOR_GEOMETRY.imageWidth} ${MISSION_05_DOOR_GEOMETRY.imageHeight}`}
            preserveAspectRatio="none"
            className="absolute inset-0 z-30 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <filter
                id="mission05-gold-led-glow"
                x="-35%"
                y="-35%"
                width="170%"
                height="170%"
              >
                <feGaussianBlur stdDeviation="7.5" result="blur1" />
                <feGaussianBlur stdDeviation="2.5" result="blur2" />
                <feMerge>
                  <feMergeNode in="blur1" />
                  <feMergeNode in="blur2" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <filter
                id="mission05-seam-bloom"
                x="-60%"
                y="-15%"
                width="220%"
                height="130%"
              >
                <feGaussianBlur stdDeviation="11" result="soft" />
                <feMerge>
                  <feMergeNode in="soft" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* --- Phase 1 Sequential Frame Lighting (Cyan -> Warm Gold/Warm White) --- */}
            {/* Step 1: Bottom Left & Right Floor Threshold Bars */}
            <g filter="url(#mission05-gold-led-glow)" opacity={segBottomProg}>
              <line
                x1="472"
                y1="716"
                x2="594"
                y2="716"
                stroke="#FFE39C"
                strokeWidth="7"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - segBottomProg)}
              />
              <line
                x1="1244"
                y1="716"
                x2="1122"
                y2="716"
                stroke="#FFE39C"
                strokeWidth="7"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - segBottomProg)}
              />
            </g>

            {/* Step 2: Left & Right Vertical Frame LED Rails Sweeping Upward */}
            <g filter="url(#mission05-gold-led-glow)" opacity={segVerticalProg}>
              {/* Outer warm gold aura */}
              <line
                x1="386"
                y1="686"
                x2="386"
                y2="274"
                stroke="#FFC857"
                strokeWidth="14"
                strokeLinecap="round"
                opacity="0.72"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - segVerticalProg)}
              />
              <line
                x1="386"
                y1="686"
                x2="386"
                y2="274"
                stroke="#FFF7DF"
                strokeWidth="6.5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - segVerticalProg)}
              />

              <line
                x1="1322"
                y1="688"
                x2="1322"
                y2="272"
                stroke="#FFC857"
                strokeWidth="14"
                strokeLinecap="round"
                opacity="0.72"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - segVerticalProg)}
              />
              <line
                x1="1322"
                y1="688"
                x2="1322"
                y2="272"
                stroke="#FFF7DF"
                strokeWidth="6.5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - segVerticalProg)}
              />
            </g>

            {/* Step 3: Upper Left & Right Chamfered Lintel Strips Flowing Toward Center */}
            <g filter="url(#mission05-gold-led-glow)" opacity={segChamferProg}>
              <polyline
                points="396,232 465,163 620,163"
                fill="none"
                stroke="#FFD470"
                strokeWidth="11"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.78"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - segChamferProg)}
              />
              <polyline
                points="396,232 465,163 620,163"
                fill="none"
                stroke="#FFF9E6"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - segChamferProg)}
              />

              <polyline
                points="1312,232 1244,163 1094,163"
                fill="none"
                stroke="#FFD470"
                strokeWidth="11"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.78"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - segChamferProg)}
              />
              <polyline
                points="1312,232 1244,163 1094,163"
                fill="none"
                stroke="#FFF9E6"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 * (1 - segChamferProg)}
              />
            </g>

            {/* Step 4: Top Center Master Unlock Beacon */}
            <g filter="url(#mission05-gold-led-glow)" opacity={segTopBeaconProg}>
              <polygon
                points="772,130 946,130 960,156 756,156"
                fill="#FFF8E1"
                opacity={0.55 + segTopBeaconProg * 0.45}
              />
              <line
                x1="762"
                y1="145"
                x2="954"
                y2="145"
                stroke="#FFE08A"
                strokeWidth="12"
                strokeLinecap="round"
                opacity="0.75"
              />
            </g>

            {/* --- Phase 2 Mechanical Lock Release: Center Seam Warm-White Light Fissure --- */}
            {seamBuild > 0.01 && (
              <g
                data-mission05-seam-light="true"
                filter="url(#mission05-seam-bloom)"
                opacity={seamBuild}
              >
                {/* Wide warm-white glow aura */}
                <line
                  x1={MISSION_05_DOOR_GEOMETRY.centerSeamPx}
                  y1="194"
                  x2={MISSION_05_DOOR_GEOMETRY.centerSeamPx}
                  y2="720"
                  stroke="#FFE6A8"
                  strokeWidth={6 + seamBuild * 14}
                  strokeLinecap="round"
                  opacity={0.45 + seamBuild * 0.4}
                />
                {/* Crisp white incandescent core line */}
                <line
                  x1={MISSION_05_DOOR_GEOMETRY.centerSeamPx}
                  y1="192"
                  x2={MISSION_05_DOOR_GEOMETRY.centerSeamPx}
                  y2="722"
                  stroke="#FFFFFF"
                  strokeWidth={2 + seamBuild * 4.5}
                  strokeLinecap="round"
                />
                {/* Upper & Lower Mechanical Latch Release Points */}
                {[315, 595].map((cy) => (
                  <g key={cy}>
                    <circle
                      cx={MISSION_05_DOOR_GEOMETRY.centerSeamPx}
                      cy={cy}
                      r={7 + seamBuild * 12}
                      fill="none"
                      stroke="#FFF4CC"
                      strokeWidth="2.5"
                      opacity={seamBuild * 0.85}
                    />
                    <circle
                      cx={MISSION_05_DOOR_GEOMETRY.centerSeamPx}
                      cy={cy}
                      r={3 + seamBuild * 4}
                      fill="#FFFFFF"
                    />
                  </g>
                ))}
              </g>
            )}
          </svg>
        </div>
      )}

      {/* ========================================================================
          LAYER 4B (TOP ATMOSPHERIC FX): FLOATING ENERGY PARTICLES &
          FINAL PERMANENT MISSION COMPLETE PLAQUE (STRICTLY AT t >= 10.0s)
         ======================================================================== */}
      {particlesOpacity > 0.01 && (
        <div
          aria-hidden="true"
          data-mission05-layer="particles"
          className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
          style={{ opacity: particlesOpacity }}
        >
          {ENERGY_MOTES.map((mote) => {
            const motionT = clamp01((elapsedMs - 2500) / 7500);
            const curX =
              mote.baseX +
              mote.driftX * motionT +
              Math.sin(motionT * Math.PI * 2 + mote.phaseOffset) * 1.1;
            const curY =
              mote.baseY +
              mote.driftY * motionT +
              Math.cos(motionT * Math.PI * 1.5 + mote.phaseOffset) * 0.9;
            return (
              <span
                key={mote.id}
                className="absolute rounded-full"
                style={{
                  left: `${curX.toFixed(2)}%`,
                  top: `${curY.toFixed(2)}%`,
                  width: `${mote.sizeCqw}cqw`,
                  height: `${mote.sizeCqw}cqw`,
                  backgroundColor:
                    mote.tone === 'cyan' ? '#8CF8FF' : '#FFE49E',
                  boxShadow:
                    mote.tone === 'cyan'
                      ? '0 0 0.85cqw rgba(0, 229, 255, 0.95)'
                      : '0 0 0.85cqw rgba(255, 214, 102, 0.92)',
                }}
              />
            );
          })}
        </div>
      )}

      {/* Smooth Entry Dissolve Veil (0ms -> 220ms) Eliminating Any Flash From ID Card Fade-Out */}
      {entryVeilOpacity > 0.005 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 bg-[#050A12]"
          style={{ opacity: entryVeilOpacity }}
        />
      )}

      {/* ========================================================================
          FINAL MISSION COMPLETE OVERLAY (ONLY AFTER t >= 10.0s WHEN CAMERA STOPS)
          Centered horizontally & vertically strictly relative to the 16:9 game stage
          (never the browser viewport). Holds permanently with:
            1) 4-line MISSION COMPLETE tech plaque (fades in sequentially)
            2) The EXACT SAME student composited GOMY ID card fading in below the plaque
            3) Subtle gold & cyan celebratory particles radiating around the ID card
            4) Low-volume continuous ambient cheering/applause loop
         ======================================================================== */}
      {isComplete && (
        <motion.div
          role="status"
          aria-live="polite"
          data-mission05-complete-overlay="true"
          data-mission05-complete-centered="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-[1.55cqw] px-[4cqw]"
        >
          {/* Centered 4-Line MISSION COMPLETE Tech Plaque */}
          <div className="relative z-10 flex max-w-[64cqw] flex-col items-center border border-[#54ECFF]/70 bg-[#041122]/74 px-[3.8cqw] py-[1.65cqw] text-center shadow-[0_1.2cqw_3.8cqw_rgba(0,0,0,0.72),0_0_2.8cqw_rgba(0,217,245,0.32),inset_0_0_1.8cqw_rgba(0,217,245,0.14)] backdrop-blur-[6px]">
            {/* Crisp Gold & Cyan Precision Tech Corner Brackets */}
            <span
              aria-hidden="true"
              className="absolute -left-[2px] -top-[2px] h-[1.15cqw] w-[1.15cqw] border-l-2 border-t-2 border-[#FFD97D]"
            />
            <span
              aria-hidden="true"
              className="absolute -right-[2px] -top-[2px] h-[1.15cqw] w-[1.15cqw] border-r-2 border-t-2 border-[#FFD97D]"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-[2px] -left-[2px] h-[1.15cqw] w-[1.15cqw] border-b-2 border-l-2 border-[#54ECFF]"
            />
            <span
              aria-hidden="true"
              className="absolute -bottom-[2px] -right-[2px] h-[1.15cqw] w-[1.15cqw] border-b-2 border-r-2 border-[#54ECFF]"
            />

            {/* Layer 1: MISSION COMPLETE (Gold, Large, High-Contrast Display Font) */}
            <motion.p
              data-mission05-complete-title="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.1, ease: 'easeOut' }}
              className="font-black uppercase tracking-[0.26em] text-[#FFE08A]"
              style={{
                fontFamily: 'var(--font-tech), var(--font-display)',
                fontSize: '2.3cqw',
                lineHeight: 1.15,
                textShadow:
                  '0 0 1.4cqw rgba(255, 214, 102, 0.78), 0 0 0.45cqw rgba(255, 248, 220, 0.92)',
              }}
            >
              MISSION COMPLETE
            </motion.p>

            {/* Subtle Luminous Gold-Cyan Tech Divider Line */}
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.35, ease: 'easeOut' }}
              className="my-[0.65cqw] h-[1.5px] w-[32cqw]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(0, 229, 255, 0.85) 22%, rgba(255, 224, 138, 0.96) 50%, rgba(0, 229, 255, 0.85) 78%, transparent 100%)',
              }}
            />

            {/* Layer 2: Primary Celebratory Message (Most Prominent Chinese Headline for Back-Row Projector Visibility) */}
            <motion.h2
              data-mission05-complete-congrats="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.55, ease: 'easeOut' }}
              className="font-black tracking-[0.14em] text-[#FFFFFF] whitespace-nowrap"
              style={{
                fontSize: '2.4cqw',
                lineHeight: 1.28,
                textShadow:
                  '0 0 1.5cqw rgba(0, 229, 255, 0.72), 0 0 0.6cqw rgba(255, 232, 163, 0.55), 0 2px 12px rgba(0, 0, 0, 0.85)',
              }}
            >
              恭喜！全體特務成功完成任務！
            </motion.h2>

            {/* Layer 3: Authorization Confirmation (White / Light Cyan) */}
            <motion.p
              data-mission05-complete-primary="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 1.05, ease: 'easeOut' }}
              className="mt-[0.6cqw] font-bold tracking-[0.22em] text-[#DDFBFF]"
              style={{
                fontSize: '1.58cqw',
                lineHeight: 1.32,
                textShadow:
                  '0 0 1.0cqw rgba(0, 229, 255, 0.55), 0 2px 8px rgba(0, 0, 0, 0.82)',
              }}
            >
              最高權限授權成功
            </motion.p>

            {/* Layer 4: Secondary Welcome Message (Smaller, Crisp & Easy to Read) */}
            <motion.p
              data-mission05-complete-secondary="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 1.45, ease: 'easeOut' }}
              className="mt-[0.3cqw] font-semibold tracking-[0.2em] text-[#9EEFFF]"
              style={{
                fontSize: '1.24cqw',
                lineHeight: 1.35,
                textShadow: '0 1px 8px rgba(0, 0, 0, 0.85)',
              }}
            >
              歡迎進入高米研究基地核心區
            </motion.p>
          </div>

          {/* Exact Same Composited Student GOMY ID Card Fading In Below Plaque + Subtle Gold & Cyan Celebratory Particles */}
          {completedIdCard && (
            <motion.div
              data-mission05-final-idcard-wrap="true"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.78,
                delay: ID_CARD_FADE_IN_DELAY_SEC,
                ease: 'easeOut',
              }}
              className="relative flex items-center justify-center"
              style={{
                width: '28.5cqw',
                aspectRatio: `${completedIdCard.width} / ${completedIdCard.height}`,
              }}
            >
              {/* Soft Luminous Gold & Cyan Halo Behind ID Card */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-[10%] z-0 rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(255, 224, 138, 0.22) 0%, rgba(0, 224, 255, 0.2) 45%, transparent 74%)',
                  filter: 'blur(0.8cqw)',
                }}
              />

              {/* Subtle Gold & Cyan Celebratory Particles Radiating Outward Around ID Card Perimeter */}
              <div
                aria-hidden="true"
                data-mission05-celebration-particles="true"
                className="pointer-events-none absolute inset-0 z-0 overflow-visible"
              >
                {CARD_CELEBRATION_PARTICLES.map((p) => (
                  <span
                    key={p.id}
                    className="animate-hq-m5-celebrate-particle absolute rounded-full"
                    style={
                      {
                        left: `${p.startXPct}%`,
                        top: `${p.startYPct}%`,
                        width: `${p.sizeCqw}cqw`,
                        height: `${p.sizeCqw}cqw`,
                        backgroundColor:
                          p.tone === 'gold' ? '#FFE49E' : '#7AF8FF',
                        boxShadow:
                          p.tone === 'gold'
                            ? '0 0 0.75cqw rgba(255, 214, 102, 0.95)'
                            : '0 0 0.75cqw rgba(0, 229, 255, 0.95)',
                        '--m5-px': `${p.dxCqw}cqw`,
                        '--m5-py': `${p.dyCqw}cqw`,
                        '--m5-pdur': `${p.durationSec}s`,
                        '--m5-pdelay': `${p.delaySec}s`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>

              {/* Exact Same Composited Student ID Card (Original 1536x1024 Ratio, Zero Stretching/Clipping) */}
              <img
                src={completedIdCard.blobUrl}
                alt="GOMY 特務識別證（正式通關紀念）"
                data-mission05-final-idcard-img="true"
                draggable={false}
                className="relative z-10 h-full w-full object-contain"
                style={{
                  filter:
                    'drop-shadow(0 0.9cqw 2.4cqw rgba(0, 0, 0, 0.85)) drop-shadow(0 0 1.4cqw rgba(0, 224, 255, 0.42))',
                }}
              />
            </motion.div>
          )}
        </motion.div>
      )}
    </div>
  );
}
