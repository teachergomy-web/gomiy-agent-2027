import { MISSION_05_ASSETS } from '../../../config/mission05Data';
import type { GradeLevel } from '../../../types/game';
import { Mission05HintNote } from './Mission05HintNote';

interface CoreDoorFullSceneProps {
  difficulty: GradeLevel;
  shouldAnimateNoteEntrance: boolean;
  isTransitioning: boolean;
  onNoteEntranceComplete: () => void;
  onOpenKeypadZoom: () => void;
}

/**
 * MISSION 05 Stage 2 Full Core Door Scene (`fullScene`):
 * - Uniformly zooms the 16:9 core door scene (~1.24x with right-weighted origin) so the agent
 *   feels standing close in front of the heavy metallic door with zero image stretching,
 *   while keeping the right metallic bulkhead and mounted keypad prominently visible & tappable.
 * - Mounts the transparent cyan keypad inside the same scaled bulkhead space so perspective
 *   and wall alignment stay locked at every viewport size.
 * - Keeps the enlarged foreground hand-held hint note cleanly on the left (`0%..47%`),
 *   completely clear of the right-wall keypad (`84%..97%`).
 */
export function CoreDoorFullScene({
  difficulty,
  shouldAnimateNoteEntrance,
  isTransitioning,
  onNoteEntranceComplete,
  onOpenKeypadZoom,
}: CoreDoorFullSceneProps) {
  return (
    <div
      data-mission05-scene="fullScene"
      className="relative h-full w-full overflow-hidden select-none"
    >
      {/* Close-Up Core Door + Right-Wall Keypad Layer (Uniform 1.24x Scale, Zero Stretching) */}
      <div
        data-mission05-door-layer="true"
        className="absolute inset-0 h-full w-full"
        style={{
          transform: 'scale(1.24)',
          transformOrigin: '76% 45%',
        }}
      >
        {/* Closed High-Security Metallic Core Door Full-Scene Background */}
        <img
          src={MISSION_05_ASSETS.coreDoorClosed}
          alt="高米研究基地核心門關閉場景"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        />

        {/* Right-Wall Mounted Security Keypad + Transparent Interactive Hotspot */}
        <button
          type="button"
          data-mission05-keypad-hotspot="true"
          disabled={isTransitioning}
          onClick={onOpenKeypadZoom}
          aria-label="點擊核心門右側密碼鎖，切換至密碼鎖放大畫面"
          title="點擊操作密碼鎖"
          className="group absolute z-10 block cursor-pointer bg-transparent p-0 focus-visible:outline-none disabled:cursor-default"
          style={{
            left: '82.6%',
            top: '39.2%',
            width: '10.6%',
            aspectRatio: '1536 / 1024',
          }}
        >
          {/* Subtle Cyan Wall Activation Halo on Hover / Focus */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[8%] rounded-[0.8cqw] opacity-35 transition-opacity duration-300 group-hover:opacity-95 group-focus-visible:opacity-100"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(0, 217, 245, 0.34) 0%, rgba(0, 217, 245, 0.08) 58%, transparent 80%)',
            }}
          />

          {/* Crisp Corner Focus Reticle (Appears Cleanly on Hover / Keyboard Focus) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[5%] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            <span className="absolute left-0 top-0 h-[1.1cqw] w-[1.1cqw] border-l-2 border-t-2 border-[#00E5FF]" />
            <span className="absolute right-0 top-0 h-[1.1cqw] w-[1.1cqw] border-r-2 border-t-2 border-[#00E5FF]" />
            <span className="absolute bottom-0 left-0 h-[1.1cqw] w-[1.1cqw] border-b-2 border-l-2 border-[#00E5FF]" />
            <span className="absolute bottom-0 right-0 h-[1.1cqw] w-[1.1cqw] border-b-2 border-r-2 border-[#00E5FF]" />
          </span>

          {/* Original Transparent Wall Keypad Panel PNG Mounted Naturally onto the Bulkhead */}
          <img
            src={MISSION_05_ASSETS.wallKeypadPanel}
            alt="核心門電子密碼與臉部辨識門禁鎖"
            draggable={false}
            className="pointer-events-none relative h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.035] group-active:scale-[0.985]"
            style={{
              filter:
                'drop-shadow(0 0.55cqw 0.9cqw rgba(0, 0, 0, 0.88)) drop-shadow(0 0 0.55cqw rgba(0, 217, 245, 0.38))',
            }}
          />
        </button>
      </div>

      {/* Foreground Enlarged Hand-Held Torn-Edge Password Hint Note (Left Side, Clear of Keypad) */}
      <Mission05HintNote
        difficulty={difficulty}
        shouldAnimateEntrance={shouldAnimateNoteEntrance}
        onEntranceComplete={onNoteEntranceComplete}
      />
    </div>
  );
}
