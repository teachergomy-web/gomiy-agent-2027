import { motion } from 'motion/react';
import {
  MISSION_05_ASSETS,
  MISSION_05_HINT_NOTES,
} from '../../../config/mission05Data';
import type { GradeLevel } from '../../../types/game';

interface Mission05HintNoteProps {
  difficulty: GradeLevel;
  /** True only on first entry to fullScene; returning from keypadZoom shows note without replaying entrance */
  shouldAnimateEntrance: boolean;
  onEntranceComplete: () => void;
}

/**
 * Hand-held torn-edge password hint note anchored to the bottom-left of the 16:9 core door scene.
 * - Stage 3 further enlarges the HTML dark-ink text ~1.5-1.65x over Stage 2 so back-row classroom
 *   students can effortlessly read every digit and math operator on a projector while preserving
 *   full hand/watch/paper visibility and staying well clear of the right-wall keypad.
 */
export function Mission05HintNote({
  difficulty,
  shouldAnimateEntrance,
  onEntranceComplete,
}: Mission05HintNoteProps) {
  const note = MISSION_05_HINT_NOTES[difficulty];
  const isAdvanced = difficulty === 'advanced';

  return (
    <motion.aside
      aria-label="密碼提示紙條"
      data-mission05-hint-note="true"
      data-difficulty={difficulty}
      data-animated-entrance={shouldAnimateEntrance ? 'playing' : 'settled'}
      initial={
        shouldAnimateEntrance
          ? { x: '-16%', y: '104%', opacity: 0 }
          : false
      }
      animate={{ x: '0%', y: '0%', opacity: 1 }}
      transition={
        shouldAnimateEntrance
          ? {
              duration: 0.92,
              delay: 0.32,
              ease: [0.22, 1, 0.36, 1],
            }
          : { duration: 0 }
      }
      onAnimationComplete={() => {
        if (shouldAnimateEntrance) {
          onEntranceComplete();
        }
      }}
      className="pointer-events-none absolute z-20 select-none"
      style={{
        left: '-1.8%',
        bottom: '-11.5%',
        width: '54%',
        aspectRatio: '1146 / 1373',
      }}
    >
      {/* Original untouched transparent hand + sleeve + torn-edge blank paper PNG */}
      <img
        src={MISSION_05_ASSETS.handheldHintNote}
        alt="手持撕邊空白筆記紙"
        draggable={false}
        className="h-full w-full object-contain"
        style={{
          filter:
            'drop-shadow(0 1.2cqw 2.1cqw rgba(2, 8, 18, 0.76)) drop-shadow(0 0.25cqw 0.55cqw rgba(0, 0, 0, 0.55))',
        }}
      />

      {/* High-Visibility Enlarged Dark-Ink HTML Text Layer Aligned Inside the Ruled Paper Area */}
      <div
        data-hint-note-text-layer="true"
        className="absolute flex flex-col items-center justify-center"
        style={{
          left: '38.4%',
          right: '12.6%',
          top: '13.2%',
          bottom: '29.8%',
          transform: 'rotate(-3.1deg)',
          transformOrigin: 'center center',
        }}
      >
        <ul
          className={`flex h-full w-full flex-col items-center justify-evenly ${
            isAdvanced ? 'py-[1.0cqw]' : 'py-[1.6cqw]'
          }`}
        >
          {note.lines.map((line) => (
            <li
              key={line}
              className="w-full text-center font-bold text-[#101722] whitespace-nowrap leading-none tabular-nums"
              style={{
                fontFamily: isAdvanced
                  ? 'var(--font-hand-en), var(--font-display)'
                  : 'var(--font-hand-en), var(--font-hand-zh)',
                fontSize: isAdvanced ? '3.22cqw' : '6.6cqw',
                letterSpacing: isAdvanced ? '-0.02em' : '0.05em',
                wordSpacing: isAdvanced ? '-0.14em' : '0.02em',
                textShadow: '0 0.06cqw 0 rgba(255, 250, 240, 0.45)',
              }}
            >
              {line}
            </li>
          ))}
        </ul>
      </div>
    </motion.aside>
  );
}
