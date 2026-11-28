import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import {
  getMissionComicStory,
  MISSION_BRIEFING_GUIDES,
  type BriefingMissionId,
} from '../../config/storyComicData';
import type { GradeLevel } from '../../types/game';
import { soundEngine } from '../../utils/soundEngine';
import { StoryComicPlayer } from './StoryComicPlayer';

type BriefingPhase = 'comic' | 'guide' | 'playing';

/**
 * Exposes whether the player has finished the mission briefing gate and clicked
 * Start Mission (`phase === 'playing'`). Defaults to `true` when rendered standalone.
 */
const MissionBriefingGameplayContext = createContext<boolean>(true);

export function useMissionGameplayActive(): boolean {
  return useContext(MissionBriefingGameplayContext);
}

interface MissionBriefingGateProps {
  missionId: BriefingMissionId;
  selectedGrade?: GradeLevel | null;
  onBackToMissionHub: () => void;
  children: ReactNode;
}

/**
 * Non-invasive Mission Briefing Gate wrapping each Mission 1-5 page.
 *
 * Flow guaranteed on EVERY entry (first entry & every re-entry):
 *   1. 'comic'   -> Plays that mission's 4-panel staggered trapezoidal story comic -> 「下一頁」
 *   2. 'guide'   -> Large centered deep-blue translucent sci-fi briefing panel over the mission's
 *                   own real game scene (darkened & blurred) -> 「開始任務」
 *   3. 'playing' -> Briefing overlay fades out smoothly, revealing the untouched interactive game.
 *
 * Preserves 100% of each mission's existing rules, answers, data, and state with zero duplication.
 */
export function MissionBriefingGate({
  missionId,
  selectedGrade = null,
  onBackToMissionHub,
  children,
}: MissionBriefingGateProps) {
  const [phase, setPhase] = useState<BriefingPhase>('comic');

  const comicStory = useMemo(
    () => getMissionComicStory(missionId, selectedGrade),
    [missionId, selectedGrade],
  );
  const guide = MISSION_BRIEFING_GUIDES[missionId];

  const handleComicComplete = useCallback(() => {
    if (comicStory.skipBriefingGuide) {
      setPhase('playing');
      return;
    }
    setPhase('guide');
  }, [comicStory.skipBriefingGuide]);

  const handleStartGameplay = useCallback(() => {
    soundEngine.playStartMission();
    setPhase('playing');
  }, []);

  const isBriefingActive = phase !== 'playing';

  return (
    <div
      data-mission-briefing-gate={missionId}
      data-mission-briefing-phase={phase}
      className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden"
    >
      {/* Underlying Real Mission Scene (Clearly Darkened & Blurred Behind Briefing, Restored on Start) */}
      <div
        aria-hidden={isBriefingActive}
        className={`relative flex h-full min-h-0 w-full flex-1 flex-col justify-between overflow-hidden transition-[filter] duration-500 ease-out ${
          isBriefingActive ? 'pointer-events-none select-none' : ''
        }`}
        style={{
          filter:
            phase === 'comic'
              ? 'blur(10px) brightness(0.24)'
              : phase === 'guide'
                ? 'blur(6px) brightness(0.38)'
                : 'none',
        }}
      >
        <MissionBriefingGameplayContext.Provider value={!isBriefingActive}>
          {children}
        </MissionBriefingGameplayContext.Provider>
      </div>

      {/* Full-Stage Briefing Overlay (Sits Below Global z-50 Sound Toggle, Covers All Mission Chrome) */}
      <AnimatePresence>
        {isBriefingActive && (
          <motion.div
            key="mission-briefing-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
            className="fixed inset-0 z-40 flex items-center justify-center overflow-hidden"
            style={{
              backgroundColor:
                phase === 'comic'
                  ? 'rgba(4, 12, 24, 0.84)'
                  : 'rgba(4, 12, 24, 0.56)',
              backdropFilter: phase === 'comic' ? 'blur(8px)' : 'blur(6px)',
              containerType: 'size',
            }}
          >
            {/* Locked 16:9 Landscape Briefing Stage for Tablets & Classroom Projectors */}
            <div
              className="relative overflow-hidden"
              style={{
                width: 'min(100cqw, calc(100cqh * 16 / 9))',
                height: 'min(100cqh, calc(100cqw * 9 / 16))',
                containerType: 'size',
              }}
            >
              <AnimatePresence mode="wait">
                {phase === 'comic' ? (
                  <motion.div
                    key="briefing-comic"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    className="h-full w-full"
                  >
                    <StoryComicPlayer
                      story={comicStory}
                      onComplete={handleComicComplete}
                      onBack={onBackToMissionHub}
                      backLabel="返回任務選單"
                    />
                  </motion.div>
                ) : (
                  <motion.section
                    key="briefing-guide"
                    aria-label={`${guide.displayName} 玩法與目標說明`}
                    data-mission-briefing-guide={missionId}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="relative flex h-full w-full flex-col items-center justify-center px-[4cqw] py-[2.8cqw] select-none"
                  >
                    {/* Top-Left Return to Mission Hub Button */}
                    <div className="absolute left-[3.2cqw] top-[2.4cqw]">
                      <button
                        type="button"
                        onClick={onBackToMissionHub}
                        className="hq-metallic-surface group inline-flex min-h-[42px] items-center gap-[0.55cqw] border border-[#00D9F5]/35 px-[1.35cqw] py-[0.5cqw] text-[1.12cqw] font-medium tracking-[0.1em] text-[#D8ECF9] transition-all duration-200 hover:border-[#00D9F5] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                      >
                        <ArrowLeft
                          aria-hidden="true"
                          className="h-[1.25cqw] w-[1.25cqw] text-[#00D9F5] transition-transform duration-200 group-hover:-translate-x-0.5"
                        />
                        <span>返回任務選單</span>
                      </button>
                    </div>

                    {/* Large Centered Deep-Blue Translucent Sci-Fi Briefing Panel */}
                    <div className="relative flex w-full max-w-[68cqw] flex-col items-center border-2 border-[#3CE4FF]/65 bg-[#06182F]/88 px-[4.6cqw] py-[3.2cqw] shadow-[0_1.6cqw_4.5cqw_rgba(0,0,0,0.78),0_0_3.2cqw_rgba(0,217,245,0.26),inset_0_0_2.4cqw_rgba(0,217,245,0.1)] backdrop-blur-md">
                      {/* Precision Metallic Corner Accents */}
                      <span
                        aria-hidden="true"
                        className="absolute -left-[2px] -top-[2px] h-[1.5cqw] w-[1.5cqw] border-l-2 border-t-2 border-[#FFE08A]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -right-[2px] -top-[2px] h-[1.5cqw] w-[1.5cqw] border-r-2 border-t-2 border-[#FFE08A]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-[2px] -left-[2px] h-[1.5cqw] w-[1.5cqw] border-b-2 border-l-2 border-[#54ECFF]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-[2px] -right-[2px] h-[1.5cqw] w-[1.5cqw] border-b-2 border-r-2 border-[#54ECFF]"
                      />

                      {/* Mission Kicker & Title */}
                      <p
                        className="font-semibold tracking-[0.28em] text-[#6AEBFF] pl-[0.28em]"
                        style={{
                          fontFamily: 'var(--font-tech)',
                          fontSize: '1.05cqw',
                        }}
                      >
                        {guide.customHeading
                          ? `${guide.missionCode}｜${guide.displayName.replace(/^任務\d+｜/, '')}`
                          : guide.missionCode}
                      </p>

                      <h1
                        data-mission-guide-title="true"
                        className="mt-[0.45cqw] text-center font-black tracking-[0.14em] text-[#FFFFFF] pl-[0.14em] drop-shadow-[0_2px_12px_rgba(0,217,245,0.35)]"
                        style={{ fontSize: '2.55cqw', lineHeight: 1.25 }}
                      >
                        {guide.customHeading ?? guide.displayName}
                      </h1>

                      {/* Luminous Divider */}
                      <div
                        aria-hidden="true"
                        className="my-[1.8cqw] h-[1.5px] w-full"
                        style={{
                          background:
                            'linear-gradient(90deg, transparent 0%, rgba(0, 217, 245, 0.72) 20%, rgba(255, 224, 138, 0.85) 50%, rgba(0, 217, 245, 0.72) 80%, transparent 100%)',
                        }}
                      />

                      {/* Clear Classroom-Friendly Briefing Body */}
                      {guide.customDescription ? (
                        <div className="flex w-full items-center justify-center py-[1.2cqw] text-center">
                          <p
                            data-mission-guide-description="true"
                            className="max-w-[54cqw] font-bold tracking-[0.08em] text-[#F2F9FF] text-balance"
                            style={{ fontSize: '1.92cqw', lineHeight: 1.75 }}
                          >
                            {guide.customDescription}
                          </p>
                        </div>
                      ) : (
                        <div className="flex w-full flex-col gap-[1.8cqw] text-left">
                          <div className="space-y-[0.55cqw]">
                            <h2
                              className="font-bold tracking-[0.18em] text-[#6CF4FF]"
                              style={{ fontSize: '1.38cqw' }}
                            >
                              任務玩法
                            </h2>
                            <p
                              data-mission-guide-howto="true"
                              className="font-medium tracking-[0.06em] text-[#EDF7FF]"
                              style={{ fontSize: '1.58cqw', lineHeight: 1.65 }}
                            >
                              {guide.howToPlay}
                            </p>
                          </div>

                          <div className="h-px w-full bg-[#00D9F5]/20" />

                          <div className="space-y-[0.55cqw]">
                            <h2
                              className="font-bold tracking-[0.18em] text-[#FFE08A]"
                              style={{ fontSize: '1.38cqw' }}
                            >
                              成功目標
                            </h2>
                            <p
                              data-mission-guide-goal="true"
                              className="font-bold tracking-[0.06em] text-[#FFF9E6]"
                              style={{ fontSize: '1.62cqw', lineHeight: 1.6 }}
                            >
                              {guide.successGoal}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Prominent Start Mission Button */}
                      <div className="mt-[2.6cqw] flex items-center justify-center">
                        <button
                          type="button"
                          data-mission-start-game="true"
                          onClick={handleStartGameplay}
                          className="hq-chamfer group relative inline-flex min-h-[54px] min-w-[20cqw] items-center justify-center gap-[0.7cqw] overflow-hidden border-2 border-[#E6C167] bg-gradient-to-b from-[#3A311D]/95 via-[#1C324B]/95 to-[#0D2138]/95 px-[3.2cqw] py-[0.9cqw] text-[1.58cqw] font-bold tracking-[0.22em] text-[#FFF8E7] shadow-[0_0_30px_rgba(230,193,103,0.42),inset_0_1px_0_rgba(255,248,231,0.45)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FFF8E7] hover:shadow-[0_0_44px_rgba(230,193,103,0.62)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E7] active:scale-[0.98] whitespace-nowrap cursor-pointer"
                        >
                          <span
                            aria-hidden="true"
                            className="animate-hq-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#E6C167]/30 to-transparent"
                          />
                          <span className="relative z-10 pl-[0.22em]">
                            {guide.startButtonLabel ?? '開始任務'}
                          </span>
                          <ChevronRight
                            aria-hidden="true"
                            className="relative z-10 h-[1.7cqw] w-[1.7cqw] text-[#FFE08A] transition-transform duration-200 group-hover:translate-x-1"
                          />
                        </button>
                      </div>
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
