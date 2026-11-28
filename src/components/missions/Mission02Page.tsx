import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Home,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { GRADE_OPTIONS, MISSION_REGISTRY } from '../../config/gameConfig';
import { MISSION_02_LEVELS } from '../../config/mission02Data';
import type { GradeLevel } from '../../types/game';
import {
  type MirrorOrientation,
  toggleMirrorOrientation,
  traceLaserBeam,
} from '../../utils/laserOptics';
import { soundEngine } from '../../utils/soundEngine';
import { LaserReflectionBoard } from './LaserReflectionBoard';

interface Mission02PageProps {
  selectedGrade: GradeLevel | null;
  onBackToMissionHub: () => void;
  onBackHome: () => void;
}

const MISSION = MISSION_REGISTRY[1];

/**
 * MISSION 02｜雷射反射破解
 * Full-viewport 16:9 classroom-projector & tablet optical reflection mission.
 *
 * - Minimizes vertical/horizontal dead whitespace so the optical board is maximally
 *   enlarged and immediately legible from the back of the classroom without scrolling.
 * - Displays 「防護系統破解成功！」 when the laser beam physically reaches the target.
 * - Bottom-right 「公布本關線索」 button lets the teacher manually reveal Mission 02's
 *   classified clue (英文代號 E) with animation & chime, persisting until map switch or exit.
 * - Clicking 「切換地圖」 cycles independently through the 3 maps of the active tier,
 *   clearing success/reveal state and resetting all mirrors to initial orientations.
 */
export function Mission02Page({
  selectedGrade,
  onBackToMissionHub,
  onBackHome,
}: Mission02PageProps) {
  const difficulty: GradeLevel = selectedGrade ?? 'basic';
  const tierOption =
    GRADE_OPTIONS.find((item) => item.id === difficulty) ?? GRADE_OPTIONS[0];
  const levelPool = MISSION_02_LEVELS[difficulty];

  const [mapIndex, setMapIndex] = useState<number>(0);
  const currentLevel = levelPool[mapIndex % levelPool.length];

  const [orientations, setOrientations] = useState<MirrorOrientation[]>(() =>
    currentLevel.mirrors.map((m) => m.initialOrientation),
  );
  const [rotationSteps, setRotationSteps] = useState<number[]>(() =>
    currentLevel.mirrors.map(() => 0),
  );
  const [clueRevealed, setClueRevealed] = useState<boolean>(false);

  // Reset map index, mirror orientations, and clue reveal state if difficulty changes upstream
  useEffect(() => {
    const firstLevel = MISSION_02_LEVELS[difficulty][0];
    setMapIndex(0);
    setOrientations(firstLevel.mirrors.map((m) => m.initialOrientation));
    setRotationSteps(firstLevel.mirrors.map(() => 0));
    setClueRevealed(false);
  }, [difficulty]);

  // Real-time optical ray trace based solely on current mirror orientations
  const trace = useMemo(
    () => traceLaserBeam(currentLevel, orientations),
    [currentLevel, orientations],
  );

  // Play victory fanfare strictly on rising edge (not solved -> solved)
  const prevSolvedRef = useRef<boolean>(false);
  useEffect(() => {
    if (trace.hitTarget && !prevSolvedRef.current) {
      soundEngine.playMissionSuccess();
    }
    prevSolvedRef.current = trace.hitTarget;
  }, [trace.hitTarget]);

  const handleRotateMirror = useCallback((mirrorIndex: number) => {
    soundEngine.playMirrorRotate();
    setOrientations((prev) =>
      prev.map((ori, idx) =>
        idx === mirrorIndex ? toggleMirrorOrientation(ori) : ori,
      ),
    );
    setRotationSteps((prev) =>
      prev.map((step, idx) => (idx === mirrorIndex ? step + 1 : step)),
    );
  }, []);

  /**
   * Teacher-only manual trigger to unveil Mission 02's classified clue (英文代號 E).
   * Teacher decides when the entire class has finished challenging.
   */
  const handleRevealClue = useCallback(() => {
    if (clueRevealed) return;
    soundEngine.playClueReveal();
    setClueRevealed(true);
  }, [clueRevealed]);

  /**
   * Cycles strictly through the active difficulty's 3 maps: 1 -> 2 -> 3 -> 1,
   * clearing success state and clue reveal, restoring next map's initial orientations.
   */
  const handleSwitchMap = useCallback(() => {
    soundEngine.playStepChange();
    const nextIdx = (mapIndex + 1) % levelPool.length;
    const nextLevel = levelPool[nextIdx];
    prevSolvedRef.current = false;
    setClueRevealed(false);
    setMapIndex(nextIdx);
    setOrientations(nextLevel.mirrors.map((m) => m.initialOrientation));
    setRotationSteps(nextLevel.mirrors.map(() => 0));
  }, [levelPool, mapIndex]);

  return (
    <section
      aria-label={`${MISSION.code}｜${MISSION.title}`}
      className="animate-hq-enter relative flex h-full min-h-0 w-full flex-col justify-between gap-1.5 sm:gap-2 overflow-hidden"
    >
      {/* Compact Top Bar: Fixed & Fully Visible Navigation + 「切換地圖」 + Mission Header */}
      <header className="relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 pr-28 sm:pr-32">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToMissionHub}
            className="hq-metallic-surface group inline-flex min-h-[40px] sm:min-h-[42px] items-center gap-1.5 border border-[#00D9F5]/35 px-3 sm:px-3.5 py-1.5 text-sm sm:text-base font-medium tracking-[0.08em] text-[#E4F2FC] transition-all duration-200 hover:border-[#00D9F5] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft
              aria-hidden="true"
              className="h-4 w-4 text-[#00D9F5] transition-transform duration-200 group-hover:-translate-x-1"
            />
            <span>返回任務選單</span>
          </button>

          <button
            type="button"
            onClick={handleSwitchMap}
            className="hq-metallic-surface group inline-flex min-h-[40px] sm:min-h-[42px] items-center gap-1.5 border border-[#E6C167]/60 px-3.5 sm:px-4 py-1.5 text-sm sm:text-base font-bold tracking-[0.1em] text-[#FFF8E7] transition-all duration-200 hover:border-[#E6C167] hover:shadow-[0_0_20px_rgba(230,193,103,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              aria-hidden="true"
              className="h-4 w-4 text-[#E6C167] transition-transform duration-300 group-hover:rotate-180"
            />
            <span>切換地圖</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="hq-metallic-surface group hidden sm:inline-flex min-h-[40px] sm:min-h-[42px] items-center gap-1.5 border border-[#00D9F5]/20 px-3 py-1.5 text-sm font-medium tracking-[0.08em] text-[#A8C5DE] transition-all duration-200 hover:border-[#00D9F5]/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Home aria-hidden="true" className="h-4 w-4 text-[#00D9F5]/80" />
            <span>返回首頁</span>
          </button>
        </div>

        {/* Clean Unboxed Mission Identifier (No Map Numbers or A/B/C Labels) */}
        <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5 text-right">
          <span
            className="text-xs sm:text-sm font-bold tracking-[0.2em] text-[#00D9F5]"
            style={{ fontFamily: 'var(--font-tech)' }}
          >
            {MISSION.code}
          </span>
          <span aria-hidden="true" className="text-[#00D9F5]/45">
            ｜
          </span>
          <h1 className="text-base sm:text-lg lg:text-xl font-black tracking-[0.12em] text-[#F5FAFF] whitespace-nowrap">
            {MISSION.title}
          </h1>
          <span aria-hidden="true" className="hidden md:inline text-[#E6C167]/50">
            ·
          </span>
          <span className="hidden md:inline text-sm sm:text-base font-bold tracking-[0.1em] text-[#E6C167] whitespace-nowrap">
            {tierOption.label}
          </span>
        </div>
      </header>

      {/* Dedicated Status & Success Banner Row (Never Clipped, Never Overlaps Board) */}
      <div className="relative z-20 flex min-h-[46px] sm:min-h-[50px] shrink-0 w-full items-center justify-center">
        {trace.hitTarget ? (
          <div
            role="status"
            aria-live="assertive"
            className="animate-hq-success relative flex w-full max-w-3xl flex-wrap items-center justify-center gap-3 overflow-hidden border-2 border-[#E6C167] bg-gradient-to-r from-[#3A311D]/94 via-[#1E3A57]/94 to-[#362C19]/94 px-5 py-1.5 shadow-[0_0_30px_rgba(230,193,103,0.42)]"
          >
            <span
              aria-hidden="true"
              className="animate-hq-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#FFF8E7]/28 to-transparent"
            />
            <div className="relative z-10 flex items-center gap-2">
              <CheckCircle2
                aria-hidden="true"
                className="h-5 w-5 sm:h-6 sm:w-6 shrink-0 text-[#E6C167]"
              />
              <span className="hq-gold-text text-lg sm:text-xl lg:text-2xl font-black tracking-[0.16em] whitespace-nowrap">
                防護系統破解成功！
              </span>
            </div>
            <button
              type="button"
              onClick={handleSwitchMap}
              className="hq-metallic-surface group relative z-10 inline-flex min-h-[34px] items-center gap-1.5 border border-[#E6C167]/75 bg-[#0C2138]/90 px-3.5 py-1 text-xs sm:text-sm font-bold tracking-[0.1em] text-[#FFF8E7] transition-all duration-200 hover:border-[#FFF8E7] hover:shadow-[0_0_16px_rgba(230,193,103,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E7] active:scale-[0.97] whitespace-nowrap cursor-pointer"
            >
              <RefreshCw
                aria-hidden="true"
                className="h-3.5 w-3.5 text-[#E6C167] transition-transform duration-300 group-hover:rotate-180"
              />
              <span>下一隊・切換地圖</span>
            </button>
          </div>
        ) : (
          <p className="text-center text-sm sm:text-base lg:text-lg font-medium tracking-[0.14em] text-[#B8D4EA]">
            點擊場上鏡片旋轉 90°，將雷射光束反射至金色終點
          </p>
        )}
      </div>

      {/* Maximally Enlarged Auto-Scaling Optical Board Stage */}
      <div className="relative flex w-full min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden">
        <LaserReflectionBoard
          key={currentLevel.id}
          level={currentLevel}
          orientations={orientations}
          rotationSteps={rotationSteps}
          trace={trace}
          onRotateMirror={handleRotateMirror}
        />

        {/* Teacher-Triggered Classified Clue Reveal Panel (Only English Letter E; Persists Until Map Switch or Exit) */}
        {clueRevealed && (
          <div
            role="dialog"
            aria-modal="false"
            aria-label="本關機密線索"
            className="animate-hq-success absolute inset-0 z-20 flex items-center justify-center bg-[#040D1A]/78 p-4 backdrop-blur-sm"
          >
            <div className="hq-chamfer relative flex w-full max-w-lg flex-col items-center gap-5 border-2 border-[#E6C167] bg-gradient-to-b from-[#17304D]/96 via-[#0C2038]/98 to-[#071426]/98 px-8 py-7 sm:px-12 sm:py-9 text-center shadow-[0_0_60px_rgba(230,193,103,0.38),inset_0_1px_0_rgba(255,248,231,0.45)]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-14 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#FFF8E7]/75 to-transparent"
              />

              <div className="flex flex-col items-center gap-1.5">
                <span
                  className="text-xs sm:text-sm font-bold tracking-[0.28em] text-[#00D9F5]"
                  style={{ fontFamily: 'var(--font-tech)' }}
                >
                  CLASSIFIED INTEL UNLOCKED
                </span>
                <h2 className="hq-gold-text text-2xl sm:text-3xl lg:text-4xl font-black tracking-[0.2em]">
                  本關機密線索
                </h2>
              </div>

              <div className="flex w-full max-w-xs flex-col items-center justify-center gap-2.5 border border-[#E6C167]/65 bg-[#071426]/90 px-8 py-6 sm:py-7 shadow-[inset_0_0_28px_rgba(230,193,103,0.16)]">
                <span className="text-base sm:text-lg font-bold tracking-[0.2em] text-[#A8C5DE]">
                  英文代號
                </span>
                <span
                  className="hq-gold-text text-7xl sm:text-8xl lg:text-9xl font-black leading-none"
                  style={{ fontFamily: 'var(--font-tech)' }}
                >
                  E
                </span>
              </div>

              <p className="text-sm sm:text-base tracking-[0.14em] text-[#9AB8D1]">
                請記錄本關線索，完成後可點選上方「切換地圖」或「返回任務選單」
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Row: Enlarged Optical Legend + Bottom-Right Teacher Clue Reveal Entry */}
      <footer className="relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pt-0.5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm sm:text-base font-medium tracking-[0.12em] text-[#B8D4EA]">
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 border border-[#FF5C3D] bg-[#FF4E2E]/50 shadow-[0_0_8px_#FF4E2E]"
            />
            <span>雷射發射器</span>
          </span>
          <span aria-hidden="true" className="text-[#00D9F5]/35">
            ·
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-5 -rotate-45 bg-[#8CEBFF] shadow-[0_0_7px_#00D9F5]"
            />
            <span>可旋轉鏡片</span>
          </span>
          <span aria-hidden="true" className="text-[#00D9F5]/35">
            ·
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 border border-[#467199] bg-[#142940]"
            />
            <span>實體障礙</span>
          </span>
          <span aria-hidden="true" className="text-[#00D9F5]/35">
            ·
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center border border-[#E6C167] bg-[#E6C167]/25 text-xs font-black text-[#FFF8E7]">
              終
            </span>
            <span>目標終點</span>
          </span>
        </div>

        {/* Bottom-Right Teacher Manual Clue Reveal Control */}
        <div className="ml-auto flex items-center gap-2.5 shrink-0">
          <span className="text-xs tracking-[0.08em] text-[#84A4BF] whitespace-nowrap">
            全班挑戰完成後，老師再公布線索
          </span>
          <button
            type="button"
            onClick={handleRevealClue}
            disabled={clueRevealed}
            className={`hq-metallic-surface group inline-flex min-h-[36px] items-center gap-1.5 border px-3.5 py-1 text-xs sm:text-sm font-bold tracking-[0.1em] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] ${
              clueRevealed
                ? 'border-[#E6C167]/30 text-[#8EA6BC] opacity-70 cursor-default'
                : 'border-[#E6C167]/55 text-[#FFF8E7] hover:border-[#E6C167] hover:shadow-[0_0_16px_rgba(230,193,103,0.3)] active:scale-[0.97] cursor-pointer'
            }`}
          >
            <KeyRound
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 text-[#E6C167]"
            />
            <span>公布本關線索</span>
          </button>
        </div>
      </footer>
    </section>
  );
}
