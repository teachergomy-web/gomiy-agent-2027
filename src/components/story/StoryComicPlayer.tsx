import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ChevronRight, SkipForward } from 'lucide-react';
import {
  COMIC_IMAGE_ASSETS,
  COMIC_PANEL_DWELL_MS,
  type ComicPanelSpec,
  type ComicSlantDirection,
  type ComicStoryConfig,
} from '../../config/storyComicData';
import { soundEngine } from '../../utils/soundEngine';

type ImageLoadStatus = 'loading' | 'loaded' | 'missing';

/** In-memory cache of decoded comic artwork URLs so re-entries fade in immediately with zero flicker. */
const decodedComicImageCache = new Map<string, 'loaded' | 'missing'>();
const pendingComicLoads = new Map<string, Promise<'loaded' | 'missing'>>();

function loadAndDecodeComicImage(src: string): Promise<'loaded' | 'missing'> {
  const cached = decodedComicImageCache.get(src);
  if (cached) return Promise.resolve(cached);

  const existing = pendingComicLoads.get(src);
  if (existing) return existing;

  const promise = new Promise<'loaded' | 'missing'>((resolve) => {
    if (typeof window === 'undefined') {
      resolve('missing');
      return;
    }

    const img = new window.Image();
    img.referrerPolicy = 'no-referrer';

    const finish = (status: 'loaded' | 'missing') => {
      decodedComicImageCache.set(src, status);
      pendingComicLoads.delete(src);
      resolve(status);
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => finish('loaded')).catch(() => finish('loaded'));
      } else {
        finish('loaded');
      }
    };
    img.onerror = () => finish('missing');
    img.src = src;
  });

  pendingComicLoads.set(src, promise);
  return promise;
}

/**
 * Warm-preloads uploaded formal comic artwork in the background so entering
 * the Prologue or Mission 01 fades directly into decoded comic images with zero wait.
 */
export function warmPreloadComicImages(): void {
  if (typeof window === 'undefined') return;
  for (const src of Object.values(COMIC_IMAGE_ASSETS)) {
    if (src.startsWith('/assets/aistudio/')) {
      void loadAndDecodeComicImage(src);
    }
  }
}

interface StoryComicPlayerProps {
  story: ComicStoryConfig;
  onComplete: () => void;
  onBack?: () => void;
  backLabel?: string;
}

/**
 * Parallel-top-and-bottom trapezoid clip polygons (100x100 coordinate space):
 * - 'right' (panels 1 & 3): slanted right (/), top wider & shifted right -> bottom narrower & shifted left
 * - 'left'  (panels 2 & 4): slanted left  (\), top narrower & shifted left -> bottom wider & shifted right
 * Preserves an unobstructed 80% horizontal x 100% vertical central safe zone so faces & key props are never clipped.
 */
const TRAPEZOID_POLYGONS: Readonly<
  Record<ComicSlantDirection, { css: string; svgPoints: string }>
> = {
  right: {
    css: 'polygon(6% 0%, 100% 0%, 86% 100%, 0% 100%)',
    svgPoints: '6,0.5 99.5,0.5 86,99.5 0.5,99.5',
  },
  left: {
    css: 'polygon(0% 0%, 86% 0%, 100% 100%, 6% 100%)',
    svgPoints: '0.5,0.5 86,0.5 99.5,99.5 6,99.5',
  },
};

interface ComicPanelCardProps {
  panel: ComicPanelSpec;
  imageStatus: ImageLoadStatus;
  isRevealed: boolean;
  isActive: boolean;
  isAllComplete: boolean;
}

function ComicPanelCard({
  panel,
  imageStatus,
  isRevealed,
  isActive,
  isAllComplete,
}: ComicPanelCardProps) {
  const imageSrc = COMIC_IMAGE_ASSETS[panel.slotId];
  const shape = TRAPEZOID_POLYGONS[panel.slant];
  const verticalStagger =
    panel.slant === 'right' ? '-translate-y-[0.45cqw]' : 'translate-y-[0.45cqw]';

  // Keep card completely invisible while artwork is still loading so the placeholder never flashes
  const isVisible = isRevealed && imageStatus !== 'loading';
  const targetOpacity = !isVisible ? 0 : isActive || isAllComplete ? 1 : 0.72;
  const targetScale = !isVisible ? 0.96 : isActive ? 1.015 : 1;

  const borderStroke = isActive
    ? '#6CF7FF'
    : isAllComplete
      ? 'rgba(108, 247, 255, 0.72)'
      : 'rgba(130, 198, 232, 0.45)';

  return (
    <motion.div
      data-comic-panel={panel.panelNumber}
      data-comic-slot={panel.slotId}
      data-comic-slant={panel.slant}
      data-comic-revealed={isVisible ? 'true' : 'false'}
      data-comic-active={isActive ? 'true' : 'false'}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{
        opacity: targetOpacity,
        scale: targetScale,
      }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className={`relative h-full w-full will-change-transform ${verticalStagger}`}
      style={{
        filter: isActive
          ? 'drop-shadow(0 0.8cqw 2cqw rgba(0, 0, 0, 0.72)) drop-shadow(0 0 1.2cqw rgba(0, 217, 245, 0.35))'
          : 'drop-shadow(0 0.6cqw 1.4cqw rgba(0, 0, 0, 0.62))',
      }}
    >
      {/* Clipped Trapezoid Media Viewport */}
      <div
        className="relative h-full w-full overflow-hidden bg-[#0B1A2E]"
        style={{
          clipPath: shape.css,
        }}
      >
        {/* Formal Comic Artwork (Rendered Directly Once Decoded, Zero Placeholder Flash) */}
        {imageStatus === 'loaded' && (
          <img
            src={imageSrc}
            alt={panel.alt}
            referrerPolicy="no-referrer"
            draggable={false}
            className="h-full w-full object-cover"
            style={{
              objectPosition: panel.objectPosition ?? '50% 38%',
            }}
          />
        )}

        {/* Neutral Placeholder (Shown Strictly When Artwork File Does Not Exist Yet, Never While Loading) */}
        {imageStatus === 'missing' && (
          <div
            data-comic-placeholder={panel.slotId}
            className="absolute inset-0 flex flex-col items-center justify-center px-[14%] text-center select-none"
            style={{
              background:
                'linear-gradient(155deg, rgba(16, 36, 61, 0.96) 0%, rgba(10, 24, 44, 0.98) 58%, rgba(7, 17, 32, 1) 100%)',
            }}
          >
            {/* Subtle Architectural Grid Pattern */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(0, 217, 245, 0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 217, 245, 0.16) 1px, transparent 1px)',
                backgroundSize: '18% 12%',
              }}
            />

            <span
              className="relative z-10 font-bold tracking-[0.22em] text-[#7DDDF2]/80 tabular-nums"
              style={{
                fontFamily: 'var(--font-tech)',
                fontSize: '1.15cqw',
              }}
            >
              0{panel.panelNumber}
            </span>

            <p
              className="relative z-10 mt-[0.55cqw] font-bold tracking-[0.12em] text-[#DCEEFB]"
              style={{ fontSize: '1.22cqw', lineHeight: 1.4 }}
            >
              {panel.sceneTitle}
            </p>

            <span
              className="relative z-10 mt-[0.5cqw] tracking-[0.1em] text-[#7D9BB8] tabular-nums"
              style={{
                fontFamily: 'var(--font-tech)',
                fontSize: '0.82cqw',
              }}
            >
              {panel.slotId}
            </span>
          </div>
        )}

        {/* Subtle Top Specular Edge Highlight Inside Panel */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[12%]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, transparent 100%)',
          }}
        />
      </div>

      {/* Crisp Parallel-Edge Trapezoid Comic Border Frame (Never Clipped on Slanted Sides) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      >
        <polygon
          points={shape.svgPoints}
          fill="none"
          stroke={borderStroke}
          strokeWidth={isActive ? 2.4 : 1.5}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="miter"
        />
      </svg>
    </motion.div>
  );
}

/**
 * Shared 16:9 Horizontal Staggered Trapezoidal Comic Strip Player.
 * Used identically by both the Prologue and all 5 Mission background briefings.
 *
 * Behavior guarantees:
 * - Renders 4 alternating right/left slanted parallel-edge trapezoids in a continuous horizontal strip.
 * - Reveals 1 panel at a time (~2.6s dwell per panel), keeping prior panels visible in sequence.
 * - Synchronizes subtitle fade-out / fade-in directly beneath the horizontal comic strip.
 * - Strictly hides the Next CTA button until all 4 panels have finished playing (zero premature skip).
 * - Zero voiceover narration, zero speech bubbles, zero text baked into images.
 */
export function StoryComicPlayer({
  story,
  onComplete,
  onBack,
  backLabel,
}: StoryComicPlayerProps) {
  const [slotStatuses, setSlotStatuses] = useState<
    Record<string, ImageLoadStatus>
  >(() => {
    const initial: Record<string, ImageLoadStatus> = {};
    for (const panel of story.panels) {
      const src = COMIC_IMAGE_ASSETS[panel.slotId];
      initial[panel.slotId] = decodedComicImageCache.get(src) ?? 'loading';
    }
    return initial;
  });
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const timersRef = useRef<number[]>([]);

  // Preload and decode all panel images for the active story immediately
  useEffect(() => {
    let cancelled = false;
    const nextInitial: Record<string, ImageLoadStatus> = {};
    for (const panel of story.panels) {
      const src = COMIC_IMAGE_ASSETS[panel.slotId];
      nextInitial[panel.slotId] = decodedComicImageCache.get(src) ?? 'loading';
    }
    setSlotStatuses(nextInitial);
    setActiveIndex(0);
    setIsFinished(false);

    for (const panel of story.panels) {
      const src = COMIC_IMAGE_ASSETS[panel.slotId];
      if (decodedComicImageCache.has(src)) continue;
      void loadAndDecodeComicImage(src).then((status) => {
        if (cancelled) return;
        setSlotStatuses((prev) =>
          prev[panel.slotId] === status
            ? prev
            : { ...prev, [panel.slotId]: status },
        );
      });
    }

    return () => {
      cancelled = true;
    };
  }, [story]);

  const firstSlotId = story.panels[0]?.slotId;
  const isFirstPanelReady = firstSlotId
    ? (slotStatuses[firstSlotId] ?? 'loading') !== 'loading'
    : true;

  // Start sequential panel timer only once Panel 1 artwork is decoded and ready to fade in
  useEffect(() => {
    if (!isFirstPanelReady || typeof window === 'undefined') return;

    const clearScheduled = () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };

    clearScheduled();

    const totalPanels = story.panels.length;
    for (let idx = 1; idx < totalPanels; idx += 1) {
      const timerId = window.setTimeout(() => {
        setActiveIndex(idx);
        soundEngine.playStepChange();
      }, idx * COMIC_PANEL_DWELL_MS);
      timersRef.current.push(timerId);
    }

    const finishTimer = window.setTimeout(() => {
      setIsFinished(true);
      soundEngine.playSelectGrade();
    }, totalPanels * COMIC_PANEL_DWELL_MS);
    timersRef.current.push(finishTimer);

    return clearScheduled;
  }, [isFirstPanelReady, story.id, story.panels.length]);

  const currentPanel = story.panels[activeIndex] ?? story.panels[0];

  const handleAdvance = () => {
    if (!isFinished) return;
    soundEngine.playStartMission();
    onComplete();
  };

  const handleSkip = () => {
    if (typeof window !== 'undefined') {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    }
    soundEngine.playStartMission();
    onComplete();
  };

  return (
    <section
      aria-label={story.title}
      data-story-comic-id={story.id}
      data-story-comic-active-index={activeIndex}
      data-story-comic-finished={isFinished ? 'true' : 'false'}
      className="relative flex h-full w-full flex-col items-center justify-between px-[3.2cqw] py-[2.4cqw] select-none"
    >
      {/* Top Row: Optional Back Button (Left) + Clean Chapter Title (Center) */}
      <header className="relative flex w-full items-center justify-center min-h-[3.8cqw]">
        {onBack && backLabel && (
          <div className="absolute left-0 top-1/2 -translate-y-1/2">
            <button
              type="button"
              onClick={onBack}
              className="hq-metallic-surface group inline-flex min-h-[42px] items-center gap-[0.55cqw] border border-[#00D9F5]/35 px-[1.35cqw] py-[0.5cqw] text-[1.12cqw] font-medium tracking-[0.1em] text-[#D8ECF9] transition-all duration-200 hover:border-[#00D9F5] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.98] whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft
                aria-hidden="true"
                className="h-[1.25cqw] w-[1.25cqw] text-[#00D9F5] transition-transform duration-200 group-hover:-translate-x-0.5"
              />
              <span>{backLabel}</span>
            </button>
          </div>
        )}

        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-[1cqw]">
            <span
              aria-hidden="true"
              className="h-px w-[3.2cqw] bg-gradient-to-r from-transparent to-[#00D9F5]/75"
            />
            <span
              className="font-semibold tracking-[0.3em] text-[#6EEBFF]/90 pl-[0.3em]"
              style={{
                fontFamily: 'var(--font-tech)',
                fontSize: '0.95cqw',
              }}
            >
              {story.chapterCode}
            </span>
            <span
              aria-hidden="true"
              className="h-px w-[3.2cqw] bg-gradient-to-l from-transparent to-[#00D9F5]/75"
            />
          </div>
          <h1
            className="mt-[0.3cqw] font-black tracking-[0.16em] text-[#F4FAFF] pl-[0.16em] drop-shadow-[0_3px_14px_rgba(0,0,0,0.85)]"
            style={{ fontSize: '2.15cqw', lineHeight: 1.25 }}
          >
            {story.title}
          </h1>
        </div>

        {/* Top-Right SKIP Button (Positioned Clear of Global Sound Control Across All Viewports) */}
        <div className="absolute right-[max(10.8cqw,136px)] top-1/2 -translate-y-1/2">
          <button
            type="button"
            data-comic-skip-button="true"
            onClick={handleSkip}
            aria-label="跳過漫畫"
            className="hq-metallic-surface group inline-flex min-h-[42px] items-center gap-[0.5cqw] border border-[#00D9F5]/45 px-[1.35cqw] py-[0.5cqw] text-[1.12cqw] font-bold tracking-[0.18em] text-[#E6F6FF] transition-all duration-200 hover:border-[#00D9F5] hover:bg-[#133558]/90 hover:text-white hover:shadow-[0_0_18px_rgba(0,217,245,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.98] whitespace-nowrap cursor-pointer"
            style={{ fontFamily: 'var(--font-tech)' }}
          >
            <span className="pl-[0.18em]">SKIP</span>
            <SkipForward
              aria-hidden="true"
              className="h-[1.2cqw] w-[1.2cqw] text-[#00D9F5] transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </button>
        </div>
      </header>

      {/* Center Hero: Continuous Horizontal Alternating Trapezoid Comic Strip */}
      <div
        data-comic-strip="horizontal-trapezoid"
        className={`my-auto flex w-full items-center justify-center py-[1cqw] ${
          story.panels.length === 3 ? 'max-w-[74cqw]' : 'max-w-[94cqw]'
        }`}
      >
        <div
          className={`grid w-full ${
            story.panels.length === 3
              ? 'grid-cols-3 gap-[1.8cqw]'
              : 'grid-cols-4 gap-[0.9cqw]'
          }`}
          style={{ height: story.panels.length === 3 ? '30.5cqw' : '28.5cqw' }}
        >
          {story.panels.map((panel, idx) => (
            <ComicPanelCard
              key={panel.slotId}
              panel={panel}
              imageStatus={slotStatuses[panel.slotId] ?? 'loading'}
              isRevealed={isFirstPanelReady && idx <= activeIndex}
              isActive={isFirstPanelReady && !isFinished && idx === activeIndex}
              isAllComplete={isFinished}
            />
          ))}
        </div>
      </div>

      {/* Bottom Area: Synced Fade-Out/Fade-In Subtitle + End-of-Sequence Next Button */}
      <footer className="flex w-full max-w-[82cqw] flex-col items-center gap-[1.35cqw] text-center">
        {/* Clean Centered Traditional Chinese Subtitle Box */}
        <div
          role="status"
          aria-live="polite"
          data-comic-subtitle-container="true"
          className="flex min-h-[5.4cqw] w-full items-center justify-center border-y border-[#00D9F5]/28 bg-[#051224]/78 px-[2.6cqw] py-[0.95cqw] backdrop-blur-sm"
        >
          <AnimatePresence mode="wait">
            {isFirstPanelReady && (
              <motion.p
                key={currentPanel.slotId}
                data-comic-subtitle-text="true"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
                className="font-bold tracking-[0.1em] text-[#F5FBFF] text-balance"
                style={{
                  fontSize: '1.68cqw',
                  lineHeight: 1.48,
                  textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)',
                }}
              >
                {currentPanel.subtitle}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Action Row: Strictly Hidden During Playback; Appears Only After All 4 Panels Finish */}
        <div className="flex min-h-[4.6cqw] items-center justify-center">
          <AnimatePresence>
            {isFinished && (
              <motion.button
                key="comic-next-button"
                type="button"
                data-comic-next-button="true"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                onClick={handleAdvance}
                className="hq-chamfer group relative inline-flex min-h-[50px] min-w-[16cqw] items-center justify-center gap-[0.65cqw] overflow-hidden border-2 border-[#00D9F5] bg-[#102C49]/95 px-[2.8cqw] py-[0.75cqw] text-[1.48cqw] font-bold tracking-[0.2em] text-white shadow-[0_0_28px_rgba(0,217,245,0.4),inset_0_1px_0_rgba(255,255,255,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#7DF9FF] hover:bg-[#153D64] hover:shadow-[0_0_38px_rgba(0,229,255,0.62)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E7] active:scale-[0.98] whitespace-nowrap cursor-pointer"
              >
                <span className="pl-[0.2em]">{story.nextButtonLabel}</span>
                <ChevronRight
                  aria-hidden="true"
                  className="h-[1.6cqw] w-[1.6cqw] text-[#5CF4FF] transition-transform duration-200 group-hover:translate-x-1"
                />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </footer>
    </section>
  );
}
