import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  KeyRound,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  MISSION_04_BASIC_Q1_JOURNAL_IMAGE,
  type Mission04ImageOption,
} from '../../config/mission04Data';
import { soundEngine } from '../../utils/soundEngine';

export type NotebookRevealStage = 'closed' | 'animating' | 'selecting';

export const BASIC_Q1_PHOTO_LABELS = ['A', 'B', 'C'] as const;

/** Total continuous reveal choreography duration (ms) */
export const REVEAL_TOTAL_MS = 2480;

/** Delay (ms) after answering correctly before showing the centered Next Question button */
export const NEXT_BUTTON_DELAY_MS = 2000;

interface BasicQ1NotebookRevealProps {
  /** True for questions enabled with the notebook reveal flow (Basic Q1–Q3); false otherwise */
  canRevealPhotos: boolean;
  /** Question number (1-based) used for dossier labels and cleanly resetting stage on switch */
  questionOrder?: number;
  /** Strictly ordered left-to-right [A, B, C] independent evidence photo options */
  options: readonly Mission04ImageOption[];
  selectedOptionId: string | null;
  wrongOptionId: string | null;
  errorBanner: string | null;
  isCurrentSolved: boolean;
  hasNextQuestion: boolean;
  allCompleted?: boolean;
  onSelectOption: (optionId: string) => void;
  onConfirmAnswer: () => void;
  onNextQuestion: () => void;
  onRevealClue?: () => void;
}

const PHOTO_REST_ANGLES = [-2.0, 0.7, 1.9] as const;
const PHOTO_START_X_CQW = [31, 0, -31] as const;
const PHOTO_EXTRACT_WINDOWS: readonly [number, number][] = [
  [1040, 1960],
  [1240, 2160],
  [1440, 2360],
];
const LABEL_TILTS = [-6, -4, -5] as const;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export interface RevealAnimationFrame {
  readonly backdropOpacity: number;
  readonly backdropBlurPx: number;
  readonly bookX: number;
  readonly bookY: number;
  readonly bookScale: number;
  readonly bookRotateX: number;
  readonly bookRotateZ: number;
  readonly bookOpacity: number;
  /** Leather front cover opening angle in degrees (0 = closed, -122 = fully opened) */
  readonly coverOpenDeg: number;
  /** Inner parchment page visibility (0..1) */
  readonly pagesOpacity: number;
  readonly photos: readonly {
    readonly xCqw: number;
    readonly yCqh: number;
    readonly scale: number;
    readonly rotateDeg: number;
    readonly opacity: number;
    readonly blurPx: number;
  }[];
  /** True only after all 3 photos have stopped moving in their A/B/C positions */
  readonly settled: boolean;
  readonly uiChromeOpacity: number;
}

/**
 * Deterministic, continuous reveal choreography evaluator (0ms .. REVEAL_TOTAL_MS):
 *  1. 0..540ms   : Backdrop smoothly blurs & dims; leather journal lifts from flat desk to focal area
 *  2. 520..1080ms: Leather cover swings open around spine hinge, revealing warm cream inner pages
 *  3. 1040..2360ms: Photos A, B, C smoothly pull out from the open right page along natural curved
 *                   arcs, gently rotating & enlarging into their left-to-right A/B/C slots
 *  4. 1680..2260ms: Open notebook recedes & fades out cleanly while photos finish settling
 *  5. 2360..2480ms: Photos come to a full stop -> A/B/C labels & selection controls appear cleanly
 */
export function evaluateNotebookRevealFrame(elapsedMs: number): RevealAnimationFrame {
  const t = Math.max(0, Math.min(REVEAL_TOTAL_MS, elapsedMs));

  // Backdrop blur & soft dim
  const bgT = easeOutCubic(t / 560);
  const backdropOpacity = lerp(0, 0.76, bgT);
  const backdropBlurPx = lerp(0, 6.5, bgT);

  // Notebook glide from flat desk spot (right bottom) -> focal center-left, then gently recede
  const liftT = easeInOutCubic(t / 560);
  const recedeT = easeInOutCubic((t - 1680) / 560);

  const bookX = lerp(32, -6, liftT) + lerp(0, -14, recedeT);
  const bookY = lerp(30, 2, liftT) + lerp(0, 12, recedeT);
  const bookScale = lerp(0.62, 1.0, liftT) * lerp(1, 0.86, recedeT);
  const bookRotateX = lerp(8, 0, liftT);
  const bookRotateZ = lerp(0, -1.5, liftT) + lerp(0, -4, recedeT);
  const bookOpacity = 1 - recedeT;

  // Leather cover 3D swing open (500ms -> 1080ms)
  const coverT = easeInOutCubic((t - 500) / 580);
  const coverOpenDeg = lerp(0, -124, coverT);
  const pagesOpacity = clamp01((t - 560) / 260) * bookOpacity;

  // 3 independent evidence photos extracting smoothly out of the open right page
  const photos = ([0, 1, 2] as const).map((idx) => {
    const [winStart, winEnd] = PHOTO_EXTRACT_WINDOWS[idx];
    const startX = PHOTO_START_X_CQW[idx];
    const startY = 2; // centered on open right page
    const restRot = PHOTO_REST_ANGLES[idx];

    // Before extraction starts: neatly stacked inside the open right page (visible once cover passes ~55deg)
    if (t <= winStart) {
      const revealInsidePage = clamp01((t - 760) / 240);
      return {
        xCqw: startX,
        yCqh: startY + idx * 0.4,
        scale: 0.42,
        rotateDeg: 7 - idx * 1.4,
        opacity: revealInsidePage,
        blurPx: 0.8,
      };
    }

    // Continuous quadratic Bézier pull-out arc from right page -> outward pull -> final A/B/C slot
    const rawU = clamp01((t - winStart) / (winEnd - winStart));
    const u = easeInOutCubic(rawU);

    // Control point pulls the photograph cleanly out to the right edge of the open page & lifts gently
    const ctrlX = startX + 15;
    const ctrlY = startY - 9;

    const inv = 1 - u;
    const xCqw = inv * inv * startX + 2 * inv * u * ctrlX + u * u * 0;
    const yCqh = inv * inv * startY + 2 * inv * u * ctrlY + u * u * 0;

    // Gentle paper scale-up & natural rotational flourish settling into final resting angle
    const scale = lerp(0.42, 1.0, easeOutCubic(rawU));
    const midTwist = idx === 0 ? -6 : idx === 1 ? 4 : 7;
    const startRot = 7 - idx * 1.4;
    const rotateDeg =
      inv * inv * startRot + 2 * inv * u * midTwist + u * u * restRot;
    const blurPx = lerp(1.1, 0, easeOutCubic(rawU));

    return {
      xCqw,
      yCqh,
      scale,
      rotateDeg,
      opacity: 1,
      blurPx,
    };
  });

  const settled = t >= REVEAL_TOTAL_MS;
  const uiChromeOpacity = easeOutCubic((t - 2240) / 240);

  return {
    backdropOpacity,
    backdropBlurPx,
    bookX,
    bookY,
    bookScale,
    bookRotateX,
    bookRotateZ,
    bookOpacity,
    coverOpenDeg,
    pagesOpacity,
    photos,
    settled,
    uiChromeOpacity,
  };
}

/**
 * MISSION 04 Persistent Tabletop Leather Notebook + Basic Q1 Continuous Photo Reveal UI.
 *
 * - Always present on the wooden desk from entry across BOTH Basic & Advanced modes and ALL questions,
 *   completely independent of radio playback state.
 * - Rendered flat on the wooden tabletop using realistic 3D oblique perspective (cover facing up,
 *   TOP SECRET clearly legible, grounded contact shadow, clear of the central vintage radio).
 * - Only Basic Q1 (`canRevealPhotos === true`) activates the click-to-reveal sequence:
 *   blur/dim room -> lift & open leather cover -> reveal warm pages -> pull photos A/B/C smoothly
 *   out of the pages along curved trajectories to center -> stop & present clean A/B/C selection.
 */
export function BasicQ1NotebookReveal({
  canRevealPhotos,
  questionOrder = 1,
  options,
  selectedOptionId,
  wrongOptionId,
  errorBanner,
  isCurrentSolved,
  hasNextQuestion,
  allCompleted = false,
  onSelectOption,
  onConfirmAnswer,
  onNextQuestion,
  onRevealClue,
}: BasicQ1NotebookRevealProps) {
  const [stage, setStage] = useState<NotebookRevealStage>('closed');
  const [showNextButton, setShowNextButton] = useState<boolean>(false);
  const [animFrame, setAnimFrame] = useState<RevealAnimationFrame>(() =>
    evaluateNotebookRevealFrame(0),
  );
  const rafRef = useRef<number | null>(null);

  const stopAnimationLoop = useCallback(() => {
    if (rafRef.current !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopAnimationLoop();
    };
  }, [stopAnimationLoop]);

  // Reset overlay back to the closed desk notebook whenever switching to a new question
  useEffect(() => {
    stopAnimationLoop();
    setStage('closed');
    setShowNextButton(false);
  }, [questionOrder, stopAnimationLoop]);

  // Show the centered gold-black action button (~2s after answering correctly, no auto-advance):
  // - "進入下一題" for Q1 & Q2
  // - "公布本關線索" after solving the final question (Q3)
  const canShowCenterAction =
    isCurrentSolved &&
    (hasNextQuestion || Boolean(allCompleted && onRevealClue));

  useEffect(() => {
    if (!canShowCenterAction) {
      setShowNextButton(false);
      return;
    }
    if (typeof window === 'undefined') return;
    const timerId = window.setTimeout(() => {
      setShowNextButton(true);
    }, NEXT_BUTTON_DELAY_MS);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [canShowCenterAction]);

  // If difficulty or question switches away from Basic Q1 while open, return seamlessly to closed desk state
  useEffect(() => {
    if (!canRevealPhotos && stage !== 'closed') {
      stopAnimationLoop();
      setStage('closed');
    }
  }, [canRevealPhotos, stage, stopAnimationLoop]);

  const handleOpenNotebook = useCallback(() => {
    if (!canRevealPhotos || stage !== 'closed') return;
    soundEngine.playStepChange();
    stopAnimationLoop();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setAnimFrame(evaluateNotebookRevealFrame(REVEAL_TOTAL_MS));
      setStage('selecting');
      return;
    }

    setAnimFrame(evaluateNotebookRevealFrame(0));
    setStage('animating');

    const startTs =
      typeof performance !== 'undefined' ? performance.now() : Date.now();

    const tick = () => {
      const now =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsed = Math.max(0, now - startTs);
      const next = evaluateNotebookRevealFrame(elapsed);
      setAnimFrame(next);

      if (elapsed >= REVEAL_TOTAL_MS) {
        rafRef.current = null;
        setStage('selecting');
        return;
      }

      if (typeof window !== 'undefined') {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    if (typeof window !== 'undefined') {
      rafRef.current = window.requestAnimationFrame(tick);
    }
  }, [canRevealPhotos, stage, stopAnimationLoop]);

  const handleCloseOverlay = useCallback(() => {
    stopAnimationLoop();
    soundEngine.playKeyTap();
    setStage('closed');
  }, [stopAnimationLoop]);

  const isOverlayActive = canRevealPhotos && stage !== 'closed';
  const canInteractWithPhotos = stage === 'selecting';
  const deskNotebookVisible = !isOverlayActive;

  return (
    <>
      {/* =====================================================================
          1. PERSISTENT THICK 3D TABLETOP LEATHER NOTEBOOK (~1.45x Enlarged)
             Always visible from entering M4 across Basic & Advanced & all questions,
             preserving its natural oblique 3D book thickness & clear of the central radio.
         ===================================================================== */}
      {deskNotebookVisible && (
        <div
          data-desk-notebook="present"
          data-notebook-interactive={canRevealPhotos ? 'true' : 'false'}
          data-notebook-stage="closed"
          className="pointer-events-none absolute z-[24] select-none"
          style={{
            left: '71.8%',
            bottom: '0.6%',
            width: '28.8%',
            aspectRatio: '1536 / 1024',
          }}
        >
          {/* Grounded tabletop contact shadow hugging the thick leather book base */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full"
            style={{
              left: '14%',
              bottom: '1.5%',
              width: '72%',
              height: '24%',
              background:
                'radial-gradient(ellipse at 50% 56%, rgba(0, 0, 0, 0.9) 0%, rgba(0, 0, 0, 0.54) 58%, transparent 84%)',
              filter: 'blur(0.75cqw)',
              transform: 'rotate(7deg)',
            }}
          />

          {canRevealPhotos ? (
            <button
              type="button"
              onClick={handleOpenNotebook}
              aria-label="點擊打開機密皮革筆記本，檢視三張情報照片"
              title="點擊翻開機密筆記本"
              className="pointer-events-auto group absolute inset-x-[10%] inset-y-[2%] block cursor-pointer bg-transparent p-0 transition-transform duration-300 hover:-translate-y-[0.45cqw] hover:scale-[1.035] focus-visible:outline-none active:scale-[0.98]"
            >
              <img
                src={MISSION_04_BASIC_Q1_JOURNAL_IMAGE}
                alt="平放在桌面上的復古厚實皮革機密筆記本，夾頁露出一角情報照片"
                draggable={false}
                className="pointer-events-none h-full w-full object-contain transition-[filter] duration-300 group-hover:brightness-[1.07]"
                style={{
                  filter:
                    'drop-shadow(0 0.75cqw 1.15cqw rgba(0, 0, 0, 0.82)) drop-shadow(0 0 0.65cqw rgba(230, 193, 103, 0.28))',
                }}
              />
            </button>
          ) : (
            <div
              aria-label="平放在桌面上的復古厚實皮革機密筆記本"
              className="pointer-events-none absolute inset-x-[10%] inset-y-[2%]"
            >
              <img
                src={MISSION_04_BASIC_Q1_JOURNAL_IMAGE}
                alt="平放在桌面上的復古厚實皮革機密筆記本"
                draggable={false}
                className="h-full w-full object-contain"
                style={{
                  filter: 'drop-shadow(0 0.75cqw 1.15cqw rgba(0, 0, 0, 0.82))',
                }}
              />
            </div>
          )}

          {/* Subtle warm brass cue label strictly for Basic Q1 interactive desk entry */}
          {canRevealPhotos && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[2%] left-[49%] -translate-x-1/2 rounded-[0.25cqw] border border-[#E6C167]/70 bg-[#140E09]/90 px-[0.8cqw] py-[0.2cqw] text-[0.98cqw] font-bold tracking-[0.12em] text-[#FCE6B0] shadow-[0_4px_14px_rgba(0,0,0,0.82)] whitespace-nowrap"
            >
              {isCurrentSolved ? '檢視情報照片' : '翻開機密筆記本'}
            </span>
          )}
        </div>
      )}

      {/* Preload the 3 original transparent portrait photos when Basic Q1 is active */}
      {canRevealPhotos && (
        <div className="hidden" aria-hidden="true">
          {options.map((opt) => (
            <img key={opt.id} src={opt.imageUrl} alt="" />
          ))}
        </div>
      )}

      {/* =====================================================================
          2. BASIC Q1 CONTINUOUS NOTEBOOK OPENING + PHOTO EXTRACTION + SELECTION
         ===================================================================== */}
      {isOverlayActive && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="機密情報照片選擇介面"
          data-notebook-stage={stage}
          className="absolute inset-0 z-[35] flex flex-col justify-between overflow-hidden px-[2.6cqw] pb-[2.1cqw] pt-[1.8cqw] select-none"
          style={{
            backgroundColor: `rgba(5, 8, 14, ${animFrame.backdropOpacity.toFixed(3)})`,
            backdropFilter: `blur(${animFrame.backdropBlurPx.toFixed(2)}px)`,
            WebkitBackdropFilter: `blur(${animFrame.backdropBlurPx.toFixed(2)}px)`,
          }}
        >
          {/* 3D Hinged Leather Notebook Opening Assembly (present during reveal, fades cleanly away) */}
          {animFrame.bookOpacity > 0.01 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
              style={{ opacity: animFrame.bookOpacity }}
            >
              <div
                className="relative"
                style={{
                  width: '46cqw',
                  aspectRatio: '1536 / 1024',
                  transform: `translate3d(${animFrame.bookX.toFixed(2)}cqw, ${animFrame.bookY.toFixed(2)}cqh, 0) perspective(1100px) rotateX(${animFrame.bookRotateX.toFixed(2)}deg) rotateZ(${animFrame.bookRotateZ.toFixed(2)}deg) scale(${animFrame.bookScale.toFixed(3)})`,
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Warm tungsten backlight behind the opened journal */}
                <div
                  className="absolute inset-[12%] rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255, 224, 148, 0.32) 0%, rgba(230, 175, 78, 0.1) 54%, transparent 76%)',
                    opacity: animFrame.pagesOpacity,
                  }}
                />

                {/* Back leather base + open cream vintage parchment inner pages */}
                <div
                  className="absolute overflow-hidden rounded-[0.9cqw] border-[0.22cqw] border-[#5D3618]"
                  style={{
                    left: '26.2%',
                    top: '4.5%',
                    width: '48.2%',
                    height: '90.8%',
                    opacity: animFrame.pagesOpacity,
                    background:
                      'linear-gradient(90deg, #9C7B4B 0%, #D9C093 6%, #F3E5C5 16%, #EFE0BE 88%, #D8C094 97%, #8B693E 100%)',
                    boxShadow:
                      'inset 0.9cqw 0 1.4cqw rgba(48, 28, 10, 0.34), 0 1.2cqw 2.4cqw rgba(0, 0, 0, 0.78)',
                  }}
                >
                  {/* Faint hand-ruled notebook lines & vintage paper grain */}
                  <div
                    className="absolute inset-x-[7%] inset-y-[9%]"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(to bottom, transparent 0px, transparent 1.45cqw, rgba(112, 82, 46, 0.17) 1.45cqw, rgba(112, 82, 46, 0.17) 1.54cqw)',
                    }}
                  />
                  {/* Subtle stacked page edge thickness on right */}
                  <div
                    className="absolute inset-y-[2%] right-0 w-[1.1cqw]"
                    style={{
                      background:
                        'repeating-linear-gradient(to right, #DFC79C 0px, #B89866 0.18cqw, #F2E3C2 0.34cqw)',
                    }}
                  />
                  {/* Subtle stamped header on inner page */}
                  <span
                    className="absolute left-[11%] top-[6.5%] text-[0.95cqw] font-bold tracking-[0.22em] text-[#7D3226]/55"
                    style={{ fontFamily: 'var(--font-tech)' }}
                  >
                    CLASSIFIED DOSSIER · Q{questionOrder}
                  </span>
                </div>

                {/* Front Original Untouched Leather Cover swinging open smoothly around left spine */}
                <div
                  className="absolute inset-0"
                  style={{
                    transformOrigin: '26.8% 50%',
                    transform: `rotateY(${animFrame.coverOpenDeg.toFixed(2)}deg)`,
                    transformStyle: 'preserve-3d',
                  }}
                >
                  <img
                    src={MISSION_04_BASIC_Q1_JOURNAL_IMAGE}
                    alt=""
                    draggable={false}
                    className="h-full w-full object-contain"
                    style={{
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      filter:
                        'drop-shadow(0 1.2cqw 2.2cqw rgba(0, 0, 0, 0.85))',
                    }}
                  />
                  {/* Inner leather reverse side visible once cover swings open beyond 90 deg */}
                  <div
                    className="absolute rounded-[0.9cqw] border-[0.22cqw] border-[#4A2911]"
                    style={{
                      left: '26.2%',
                      top: '4.5%',
                      width: '48.2%',
                      height: '90.8%',
                      transform: 'rotateY(180deg)',
                      backfaceVisibility: 'hidden',
                      WebkitBackfaceVisibility: 'hidden',
                      background:
                        'linear-gradient(125deg, #4C2B14 0%, #6A3E1E 45%, #3C200E 100%)',
                      boxShadow: 'inset 0 0 1.6cqw rgba(0, 0, 0, 0.55)',
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Top Bar: Restrained instruction + return to bunker button (appears after photos settle) */}
          <div
            className="relative z-20 flex items-center justify-between gap-[1.5cqw] shrink-0"
            style={{
              opacity: animFrame.uiChromeOpacity,
              pointerEvents: canInteractWithPhotos ? 'auto' : 'none',
            }}
          >
            <div className="flex items-center gap-[0.9cqw]">
              <span
                className="border border-[#E6C167]/65 bg-[#1B150E]/90 px-[0.8cqw] py-[0.22cqw] text-[1.0cqw] font-bold tracking-[0.16em] text-[#F7DC96]"
                style={{ fontFamily: 'var(--font-tech)' }}
              >
                INTEL EVIDENCE · Q{questionOrder}
              </span>
              <h2 className="text-[1.35cqw] font-bold tracking-[0.12em] text-[#FFF6DF] drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
                請根據摩斯密碼內容，選出正確的情報照片
              </h2>
            </div>

            {!isCurrentSolved && (
              <button
                type="button"
                onClick={handleCloseOverlay}
                className="inline-flex items-center gap-[0.45cqw] border border-[#C79C57]/60 bg-[#17120D]/90 px-[1.0cqw] py-[0.35cqw] text-[1.02cqw] font-bold tracking-[0.1em] text-[#F3DDA8] transition-colors hover:border-[#FFE7A3] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] cursor-pointer whitespace-nowrap"
              >
                <X aria-hidden="true" className="h-[1.15cqw] w-[1.15cqw]" />
                <span>返回通訊室</span>
              </button>
            )}
          </div>

          {/* Main 16:9 Horizontal Trio of Independent Portrait Evidence Photos (A, B, C)
              Continuously animated from inside the open pages to final resting slots with ZERO jump */}
          <div className="relative z-20 flex flex-1 min-h-0 items-center justify-center py-[0.6cqw]">
            <div className="grid h-full max-h-full w-full grid-cols-3 items-center justify-items-center gap-[2.4cqw] px-[1.2cqw]">
              {options.slice(0, 3).map((option, idx) => {
                const label = BASIC_Q1_PHOTO_LABELS[idx] ?? String(idx + 1);
                const isSelected = selectedOptionId === option.id;
                const isWrong = wrongOptionId === option.id;
                const isSolvedCorrect = isCurrentSolved && option.isCorrect;
                const restAngle = PHOTO_REST_ANGLES[idx] ?? 0;
                const pFrame = animFrame.photos[idx] ?? {
                  xCqw: 0,
                  yCqh: 0,
                  scale: 1,
                  rotateDeg: restAngle,
                  opacity: 1,
                  blurPx: 0,
                };

                const photoShadowFilter = isSolvedCorrect
                  ? 'drop-shadow(0 0 0.7cqw rgba(255, 224, 122, 0.98)) drop-shadow(0 0 2.0cqw rgba(230, 193, 103, 0.78)) drop-shadow(0 1.4cqw 2.4cqw rgba(0, 0, 0, 0.88))'
                  : isWrong
                    ? 'drop-shadow(0 0 0.65cqw rgba(239, 68, 68, 0.92)) drop-shadow(0 0 1.6cqw rgba(227, 66, 80, 0.58)) drop-shadow(0 1.2cqw 2.0cqw rgba(0, 0, 0, 0.85))'
                    : isSelected
                      ? 'drop-shadow(0 0 0.6cqw rgba(255, 226, 132, 0.96)) drop-shadow(0 0 1.75cqw rgba(0, 217, 245, 0.62)) drop-shadow(0 1.4cqw 2.4cqw rgba(0, 0, 0, 0.9))'
                      : 'drop-shadow(0 1.1cqw 1.9cqw rgba(0, 0, 0, 0.82))';

                const activeTransform = canInteractWithPhotos
                  ? isSelected || isSolvedCorrect
                    ? `translate3d(0, -0.55cqw, 0) scale(1.04) rotate(${(restAngle * 0.35).toFixed(2)}deg)`
                    : `translate3d(0, 0, 0) scale(1) rotate(${restAngle}deg)`
                  : `translate3d(${pFrame.xCqw.toFixed(2)}cqw, ${pFrame.yCqh.toFixed(2)}cqh, 0) scale(${pFrame.scale.toFixed(3)}) rotate(${pFrame.rotateDeg.toFixed(2)}deg)`;

                return (
                  <div
                    key={option.id}
                    className="flex h-full max-h-full w-full items-center justify-center"
                    style={{
                      opacity: canInteractWithPhotos ? 1 : pFrame.opacity,
                      filter:
                        !canInteractWithPhotos && pFrame.blurPx > 0.05
                          ? `blur(${pFrame.blurPx.toFixed(2)}px)`
                          : undefined,
                    }}
                  >
                    <button
                      type="button"
                      data-photo-label={label}
                      data-photo-selected={isSelected ? 'true' : 'false'}
                      disabled={!canInteractWithPhotos || isCurrentSolved}
                      onClick={() => onSelectOption(option.id)}
                      aria-pressed={isSelected}
                      aria-label={`選擇情報照片 ${label}`}
                      className={`group relative flex h-[96%] max-h-full w-auto max-w-full items-center justify-center bg-transparent p-0 focus-visible:outline-none ${
                        isWrong ? 'animate-hq-wrong-shake' : ''
                      } ${
                        !canInteractWithPhotos
                          ? 'cursor-default'
                          : isCurrentSolved
                            ? isSolvedCorrect
                              ? 'cursor-default'
                              : 'opacity-45 cursor-default'
                            : 'cursor-pointer hover:scale-[1.035]'
                      }`}
                      style={{
                        aspectRatio: '3 / 4',
                        transform: activeTransform,
                        transition: canInteractWithPhotos
                          ? 'transform 220ms ease-out, opacity 220ms ease-out'
                          : 'none',
                      }}
                    >
                      {/* Untouched independent transparent-background portrait photo PNG */}
                      <img
                        src={option.imageUrl}
                        alt={option.alt}
                        draggable={false}
                        className="pointer-events-none h-full w-full object-contain"
                        style={{
                          filter: photoShadowFilter,
                          transition: canInteractWithPhotos
                            ? 'filter 200ms ease-out'
                            : 'none',
                        }}
                      />

                      {/* Independent Red Handwritten A / B / C Label Layer (revealed cleanly once settled) */}
                      <span
                        aria-hidden="true"
                        data-handwritten-label={label}
                        className="pointer-events-none absolute font-black leading-none select-none"
                        style={{
                          left: '11.5%',
                          top: '7.5%',
                          fontFamily: 'var(--font-hand-en)',
                          fontSize: '3.6cqw',
                          color: '#C81E1E',
                          opacity: canInteractWithPhotos
                            ? 1
                            : animFrame.uiChromeOpacity,
                          transform: `rotate(${LABEL_TILTS[idx] ?? -5}deg)`,
                          textShadow:
                            '0 1px 0 rgba(255, 249, 236, 0.92), 0 0 0.55cqw rgba(255, 246, 224, 0.78), 0 0.16cqw 0.32cqw rgba(0, 0, 0, 0.45)',
                        }}
                      >
                        {label}
                      </span>

                      {/* Crisp Golden/Cyan Corner Selection Reticle (no solid rectangle background) */}
                      {canInteractWithPhotos &&
                        (isSelected || isSolvedCorrect) && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-[0.55cqw]"
                          >
                            <span
                              className={`absolute left-0 top-0 h-[1.9cqw] w-[1.9cqw] border-l-[3px] border-t-[3px] ${
                                isSolvedCorrect
                                  ? 'border-[#FFE07A]'
                                  : 'border-[#00E5FF]'
                              }`}
                            />
                            <span
                              className={`absolute right-0 top-0 h-[1.9cqw] w-[1.9cqw] border-r-[3px] border-t-[3px] ${
                                isSolvedCorrect
                                  ? 'border-[#FFE07A]'
                                  : 'border-[#00E5FF]'
                              }`}
                            />
                            <span
                              className={`absolute bottom-0 left-0 h-[1.9cqw] w-[1.9cqw] border-b-[3px] border-l-[3px] ${
                                isSolvedCorrect
                                  ? 'border-[#FFE07A]'
                                  : 'border-[#00E5FF]'
                              }`}
                            />
                            <span
                              className={`absolute bottom-0 right-0 h-[1.9cqw] w-[1.9cqw] border-b-[3px] border-r-[3px] ${
                                isSolvedCorrect
                                  ? 'border-[#FFE07A]'
                                  : 'border-[#00E5FF]'
                              }`}
                            />
                          </div>
                        )}

                      {/* Verified Success Stamp Overlay on Correct Photo B */}
                      {isSolvedCorrect && (
                        <div className="animate-hq-verified-pop pointer-events-none absolute bottom-[8%] left-1/2 -translate-x-1/2 inline-flex items-center gap-[0.45cqw] border-2 border-[#FFE07A] bg-[#161007]/92 px-[1.15cqw] py-[0.35cqw] text-[1.2cqw] font-black tracking-[0.16em] text-[#FFE89E] shadow-[0_0_24px_rgba(230,193,103,0.65)] whitespace-nowrap">
                          <ShieldCheck
                            aria-hidden="true"
                            className="h-[1.35cqw] w-[1.35cqw] text-[#FFE07A]"
                          />
                          <span>情報辨識成功</span>
                        </div>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Confirmation & Feedback Control Bar */}
          <div
            className="relative z-20 flex min-h-[4.4cqw] items-center justify-between gap-[1.6cqw] shrink-0"
            style={{
              opacity: animFrame.uiChromeOpacity,
              pointerEvents: canInteractWithPhotos ? 'auto' : 'none',
            }}
          >
            <div
              role="status"
              aria-live="polite"
              className="flex min-w-0 flex-1 items-center gap-[0.65cqw] text-[1.22cqw]"
            >
              {errorBanner ? (
                <p className="inline-flex items-center gap-[0.55cqw] border border-[#E34250]/75 bg-[#2A0B11]/92 px-[1.15cqw] py-[0.45cqw] font-bold tracking-[0.1em] text-[#FF99A3] shadow-[0_0_18px_rgba(227,66,80,0.32)]">
                  <AlertTriangle
                    aria-hidden="true"
                    className="h-[1.35cqw] w-[1.35cqw] shrink-0 text-[#FF5A68]"
                  />
                  <span>{errorBanner}</span>
                </p>
              ) : isCurrentSolved ? (
                <p className="inline-flex items-center gap-[0.55cqw] border border-[#E6C167]/80 bg-[#1B1408]/92 px-[1.2cqw] py-[0.45cqw] font-bold tracking-[0.12em] text-[#FFE8A3] shadow-[0_0_22px_rgba(230,193,103,0.35)]">
                  <CheckCircle2
                    aria-hidden="true"
                    className="h-[1.35cqw] w-[1.35cqw] shrink-0 text-[#4ADE80]"
                  />
                  <span>
                    {hasNextQuestion
                      ? '情報辨識成功！準備進入下一題任務'
                      : '情報辨識成功！三道通訊任務已全數破解'}
                  </span>
                </p>
              ) : selectedOptionId ? (
                <p className="font-semibold tracking-[0.1em] text-[#D8F2FF]">
                  已選取照片{' '}
                  <strong className="text-[#FFE07A]">
                    {BASIC_Q1_PHOTO_LABELS[
                      options.findIndex((o) => o.id === selectedOptionId)
                    ] ?? ''}
                  </strong>
                  ，可切換其他照片或點擊「確認情報」
                </p>
              ) : (
                <p className="tracking-[0.08em] text-[#E6D5B3]">
                  點擊上方 A、B、C 其中一張情報照片進行選取
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-[0.9cqw]">
              {!isCurrentSolved && (
                <button
                  type="button"
                  onClick={onConfirmAnswer}
                  disabled={!selectedOptionId}
                  className={`hq-chamfer inline-flex items-center justify-center border-2 px-[2.2cqw] py-[0.6cqw] text-[1.25cqw] font-black tracking-[0.16em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] whitespace-nowrap ${
                    selectedOptionId
                      ? 'border-[#00E5FF] bg-gradient-to-b from-[#174E7A] via-[#10365A] to-[#0A223B] text-[#FFF8E7] shadow-[0_0_22px_rgba(0,229,255,0.42)] hover:border-[#FFE07A] hover:-translate-y-0.5 active:scale-[0.97] cursor-pointer'
                      : 'border-[#544A3E]/70 bg-[#1D1914]/85 text-[#857A6D] cursor-not-allowed'
                  }`}
                >
                  <span>確認情報</span>
                </button>
              )}
            </div>
          </div>

          {/* Centered Large Gold-Black Action Button (~2s after answering correctly):
              - "進入下一題" for Q1 & Q2
              - "公布本關線索" after solving the final Q3 */}
          {canShowCenterAction && showNextButton && (
            <div
              data-centered-next-container="true"
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-[24cqw] w-[42cqw] rounded-full"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(6, 5, 4, 0.78) 0%, rgba(6, 5, 4, 0.42) 48%, transparent 76%)',
                }}
              />
              {hasNextQuestion ? (
                <button
                  type="button"
                  data-centered-next-btn="true"
                  onClick={onNextQuestion}
                  className="animate-hq-success hq-chamfer pointer-events-auto group relative inline-flex items-center justify-center gap-[0.8cqw] border-[2.5px] border-[#E6C167] bg-gradient-to-b from-[#3E3013] via-[#1B150B] to-[#0D0A06] px-[3.8cqw] py-[1.25cqw] text-[2.0cqw] font-black tracking-[0.2em] text-[#FFF6DC] shadow-[0_0_42px_rgba(230,193,103,0.68),0_14px_34px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,245,214,0.5)] transition-all duration-200 hover:-translate-y-[0.25cqw] hover:scale-[1.035] hover:border-[#FFF4D2] hover:shadow-[0_0_54px_rgba(255,224,132,0.86),0_16px_38px_rgba(0,0,0,0.9)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF4D2] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  <span className="hq-gold-text">進入下一題</span>
                  <ChevronRight
                    aria-hidden="true"
                    className="h-[2.15cqw] w-[2.15cqw] text-[#FFE082] transition-transform duration-200 group-hover:translate-x-[0.35cqw]"
                  />
                </button>
              ) : (
                <button
                  type="button"
                  data-centered-clue-btn="true"
                  onClick={onRevealClue}
                  className="animate-hq-success hq-chamfer pointer-events-auto group relative inline-flex items-center justify-center gap-[0.8cqw] border-[2.5px] border-[#E6C167] bg-gradient-to-b from-[#3E3013] via-[#1B150B] to-[#0D0A06] px-[3.8cqw] py-[1.25cqw] text-[2.0cqw] font-black tracking-[0.2em] text-[#FFF6DC] shadow-[0_0_42px_rgba(230,193,103,0.68),0_14px_34px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,245,214,0.5)] transition-all duration-200 hover:-translate-y-[0.25cqw] hover:scale-[1.035] hover:border-[#FFF4D2] hover:shadow-[0_0_54px_rgba(255,224,132,0.86),0_16px_38px_rgba(0,0,0,0.9)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF4D2] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                >
                  <KeyRound
                    aria-hidden="true"
                    className="h-[2.05cqw] w-[2.05cqw] text-[#FFE082] transition-transform duration-200 group-hover:scale-110"
                  />
                  <span className="hq-gold-text">公布本關線索</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
