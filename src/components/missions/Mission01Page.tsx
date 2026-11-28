import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Home,
  RotateCcw,
  ShieldCheck,
  X,
  ZoomIn,
} from 'lucide-react';
import { GRADE_OPTIONS, MISSION_REGISTRY } from '../../config/gameConfig';
import { MISSION_01_DATASETS } from '../../config/mission01Data';
import type { GradeLevel, Mission01Agent } from '../../types/game';
import { soundEngine } from '../../utils/soundEngine';

interface Mission01PageProps {
  selectedGrade: GradeLevel | null;
  onMissionComplete: (letterCode: string) => void;
  onBackToMissionHub: () => void;
  onBackHome: () => void;
}

const MISSION = MISSION_REGISTRY[0];

/**
 * MISSION 01｜特務身分認證
 * Teacher-operated classroom observation & group discussion deduction mission supporting
 * 初階特務 (10 agents A-J, 3 sequential conditions, final letter C) and
 * 進階特務 (15 agents A-O, 4 sequential conditions, final letter C).
 * All agents remain clearly displayed without dimming or elimination; on the final
 * condition, the class selects one candidate and confirms identity.
 */
export function Mission01Page({
  selectedGrade,
  onMissionComplete,
  onBackToMissionHub,
  onBackHome,
}: Mission01PageProps) {
  const difficulty: GradeLevel = selectedGrade ?? 'basic';
  const dataset = MISSION_01_DATASETS[difficulty];
  const tierOption =
    GRADE_OPTIONS.find((item) => item.id === difficulty) ?? GRADE_OPTIONS[0];

  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [mismatchMessage, setMismatchMessage] = useState<string | null>(null);
  const [inspectAgent, setInspectAgent] = useState<Mission01Agent | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Reset mission cleanly if difficulty tier changes from upstream selection
  useEffect(() => {
    setSelectedCode(null);
    setStepIndex(0);
    setIsCompleted(false);
    setMismatchMessage(null);
    setInspectAgent(null);
  }, [difficulty]);

  // Close zoom inspect modal on Escape key
  useEffect(() => {
    if (!inspectAgent) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setInspectAgent(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inspectAgent]);

  const currentCondition = dataset.conditions[stepIndex];
  const isFirstCondition = stepIndex === 0;
  const isLastCondition = stepIndex === dataset.conditions.length - 1;
  const canConfirmIdentity = isLastCondition && selectedCode !== null;

  const confirmedAgent = useMemo(
    () =>
      dataset.agents.find((agent) => agent.code === dataset.answerCode) ??
      dataset.agents[0],
    [dataset.agents, dataset.answerCode],
  );

  const handleSelectAgent = useCallback(
    (code: string) => {
      if (!isLastCondition) return;
      setMismatchMessage(null);
      setSelectedCode(code);
      soundEngine.playKeyTap();
    },
    [isLastCondition],
  );

  const handlePrevCondition = useCallback(() => {
    setMismatchMessage(null);
    setStepIndex((prev) => {
      if (prev <= 0) return 0;
      soundEngine.playStepChange();
      return prev - 1;
    });
  }, []);

  const handleNextCondition = useCallback(() => {
    setMismatchMessage(null);
    setStepIndex((prev) => {
      if (prev >= dataset.conditions.length - 1) return prev;
      soundEngine.playStepChange();
      return prev + 1;
    });
  }, [dataset.conditions.length]);

  const handleConfirmIdentity = useCallback(() => {
    if (!canConfirmIdentity || !selectedCode) return;

    if (selectedCode !== dataset.answerCode) {
      soundEngine.playAlert();
      setMismatchMessage(
        `代號 ${selectedCode} 不符合所有條件，請重新討論並選擇。`,
      );
      return;
    }

    soundEngine.playMissionSuccess();
    setMismatchMessage(null);
    setInspectAgent(null);
    setIsCompleted(true);
    // Preserve raw English letter code ('C') for MISSION 05 conversion
    onMissionComplete(selectedCode);
  }, [canConfirmIdentity, selectedCode, dataset.answerCode, onMissionComplete]);

  const handleRestart = useCallback(() => {
    soundEngine.playStepChange();
    setSelectedCode(null);
    setStepIndex(0);
    setIsCompleted(false);
    setMismatchMessage(null);
    setInspectAgent(null);
  }, []);

  const isAdvanced = difficulty === 'advanced';

  return (
    <section
      aria-label={`${MISSION.code}｜${MISSION.title}`}
      className="animate-hq-enter relative flex h-full min-h-0 w-full flex-col justify-between gap-1.5 sm:gap-2 overflow-hidden"
    >
      {/* Compact Top Bar: Navigation + Mission Title + Restart (Aligned with Sound Toggle) */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 pr-28 sm:pr-32">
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
            onClick={handleRestart}
            className="hq-metallic-surface group inline-flex min-h-[40px] sm:min-h-[42px] items-center gap-1.5 border border-[#00D9F5]/25 px-3 sm:px-3.5 py-1.5 text-sm sm:text-base font-medium tracking-[0.08em] text-[#C6DEF0] transition-all duration-200 hover:border-[#E6C167]/80 hover:text-[#FFF8E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw
              aria-hidden="true"
              className="h-4 w-4 text-[#E6C167] transition-transform duration-300 group-hover:-rotate-90"
            />
            <span>重新開始</span>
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

        {/* Clean Unboxed Mission Identifier & Tier */}
        <div className="flex items-center gap-2 text-right">
          <span
            className="text-xs sm:text-sm font-bold tracking-[0.2em] text-[#00D9F5] tabular-nums"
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

      {/* Main Content Area: Either Active Deduction Board or Mission Completed Reveal */}
      {isCompleted ? (
        <div className="animate-hq-success my-auto flex flex-1 items-center justify-center py-4">
          <div className="hq-metallic-selected relative flex w-full max-w-4xl flex-col items-center gap-7 border-2 border-[#E6C167] px-7 py-8 sm:px-12 sm:py-10 md:flex-row md:gap-10 shadow-[0_0_52px_rgba(230,193,103,0.3),inset_0_1px_0_rgba(255,248,231,0.45)]">
            {/* Precision Gold Corner Brackets */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-3 h-5 w-5 border-l-2 border-t-2 border-[#FFF8E7]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-3 h-5 w-5 border-r-2 border-t-2 border-[#FFF8E7]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-3 h-5 w-5 border-b-2 border-l-2 border-[#E6C167]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 border-b-2 border-r-2 border-[#E6C167]"
            />

            {/* Final Agent Large 3D Portrait */}
            <div className="relative shrink-0">
              <div className="relative h-56 w-56 sm:h-64 sm:w-64 lg:h-72 lg:w-72 overflow-hidden border-2 border-[#E6C167] bg-[#071426] shadow-[0_0_36px_rgba(230,193,103,0.38)]">
                {!failedImages[confirmedAgent.code] ? (
                  <img
                    src={confirmedAgent.image}
                    alt={`最終確認特務代號 ${confirmedAgent.code}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [confirmedAgent.code]: true,
                      }))
                    }
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#102C49]">
                    <span
                      className="text-7xl font-bold text-[#E6C167]"
                      style={{ fontFamily: 'var(--font-tech)' }}
                    >
                      {confirmedAgent.code}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Confirmation Details & Raw Letter Code */}
            <div className="flex flex-1 flex-col items-center text-center md:items-start md:text-left">
              <div className="flex items-center gap-2 text-[#E6C167]">
                <ShieldCheck aria-hidden="true" className="h-6 w-6 shrink-0" />
                <span
                  className="text-sm font-bold tracking-[0.28em]"
                  style={{ fontFamily: 'var(--font-tech)' }}
                >
                  IDENTITY VERIFIED
                </span>
              </div>

              <h2
                className="hq-gold-text mt-2 font-black tracking-[0.16em]"
                style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.75rem)' }}
              >
                特務身分確認成功
              </h2>

              <div className="mt-5 flex items-baseline gap-5 border-y border-[#E6C167]/35 py-4 w-full justify-center md:justify-start">
                <span className="text-base sm:text-lg font-medium tracking-[0.18em] text-[#C7DAEB]">
                  確認代號
                </span>
                <span
                  className="text-6xl sm:text-7xl font-black leading-none text-[#FFF8E7] drop-shadow-[0_0_24px_rgba(230,193,103,0.55)]"
                  style={{ fontFamily: 'var(--font-tech)' }}
                >
                  {confirmedAgent.code}
                </span>
              </div>

              <p className="mt-3.5 text-sm sm:text-base tracking-[0.12em] text-[#B8D2E8]">
                請記住英文字母代號「
                <strong className="font-bold text-[#E6C167]">
                  {confirmedAgent.code}
                </strong>
                」，將於最終關卡進行情報解碼。
              </p>

              {/* Post-Completion Controls */}
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5 md:justify-start">
                <button
                  type="button"
                  onClick={onBackToMissionHub}
                  className="hq-chamfer group relative inline-flex min-h-[56px] items-center justify-center gap-2.5 overflow-hidden border-2 border-[#E6C167] bg-gradient-to-b from-[#3A311D]/95 via-[#1C324B]/95 to-[#0D2138]/95 px-8 py-3 text-base sm:text-lg font-bold tracking-[0.16em] text-[#FFF8E7] shadow-[0_0_28px_rgba(230,193,103,0.38)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FFF8E7] active:scale-[0.985] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>返回任務中心</span>
                  <ChevronRight
                    aria-hidden="true"
                    className="h-5 w-5 text-[#E6C167] transition-transform duration-200 group-hover:translate-x-1"
                  />
                </button>

                <button
                  type="button"
                  onClick={handleRestart}
                  className="hq-metallic-surface inline-flex min-h-[56px] items-center justify-center gap-2 border border-[#00D9F5]/35 px-6 py-3 text-base font-medium tracking-[0.14em] text-[#DCEBF7] transition-all duration-200 hover:border-[#00D9F5] hover:text-white active:scale-[0.985] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw aria-hidden="true" className="h-4 w-4 text-[#00D9F5]" />
                  <span>重新開始</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Compact Sequential Filter Condition Panel (High Legibility, Low Vertical Overhead) */}
          <div className="hq-metallic-surface relative flex shrink-0 flex-col gap-2 border border-[#00D9F5]/35 px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-[#00D9F5]/65 to-transparent"
            />

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs sm:text-sm">
                <span
                  className="font-bold tracking-[0.2em] text-[#00D9F5] tabular-nums"
                  style={{ fontFamily: 'var(--font-tech)' }}
                >
                  STEP {currentCondition.step} / {dataset.conditions.length}
                </span>
                <span aria-hidden="true" className="text-[#00D9F5]/40">
                  ·
                </span>
                <span className="font-bold tracking-[0.14em] text-[#E6C167]">
                  {currentCondition.phaseTitle}
                </span>
              </div>
              <p className="mt-0.5 text-base sm:text-lg lg:text-xl font-bold tracking-[0.05em] text-[#FFF8E7] leading-snug">
                {currentCondition.prompt}
              </p>
            </div>

            {/* Manual Condition Step Buttons (Never Alters Lit/Dimmed State) */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isFirstCondition}
                onClick={handlePrevCondition}
                className={`inline-flex min-h-[40px] items-center gap-1.5 border px-3.5 py-1.5 text-sm font-medium tracking-[0.08em] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] ${
                  isFirstCondition
                    ? 'border-[#2B435C]/45 bg-[#0A1A2D]/60 text-[#556E87] cursor-not-allowed'
                    : 'border-[#00D9F5]/40 bg-[#102C49]/85 text-[#E4F2FC] hover:border-[#00D9F5] hover:text-white active:scale-[0.98] cursor-pointer'
                }`}
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                <span>上一個條件</span>
              </button>

              <button
                type="button"
                disabled={isLastCondition}
                onClick={handleNextCondition}
                className={`inline-flex min-h-[40px] items-center gap-1.5 border px-3.5 py-1.5 text-sm font-bold tracking-[0.08em] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] ${
                  isLastCondition
                    ? 'border-[#2B435C]/45 bg-[#0A1A2D]/60 text-[#556E87] cursor-not-allowed'
                    : 'border-[#00D9F5] bg-[#13385C]/95 text-[#FFF8E7] shadow-[0_0_18px_rgba(0,217,245,0.22)] hover:bg-[#194775] hover:shadow-[0_0_24px_rgba(0,217,245,0.4)] active:scale-[0.98] cursor-pointer'
                }`}
              >
                <span>下一個條件</span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 text-[#00D9F5]" />
              </button>
            </div>
          </div>

          {/* Enlarged Fixed-Position Suspect Roster Grid (Basic 5x2 = 10, Advanced 5x3 = 15) */}
          <div
            role="group"
            aria-label={`特務名單（共 ${dataset.agents.length} 位）`}
            className={`grid flex-1 min-h-0 w-full ${
              isAdvanced
                ? 'grid-cols-3 sm:grid-cols-5 grid-rows-5 sm:grid-rows-3 gap-1.5 lg:gap-2'
                : 'grid-cols-2 sm:grid-cols-5 grid-rows-5 sm:grid-rows-2 gap-2 lg:gap-2.5'
            }`}
          >
            {dataset.agents.map((agent) => {
              const isSelected = isLastCondition && selectedCode === agent.code;

              return (
                <div
                  key={agent.code}
                  className={`relative h-full min-h-0 overflow-hidden transition-all duration-200 ${
                    isSelected
                      ? 'border-2 border-[#E6C167] bg-[#162C42]/95 shadow-[0_0_28px_rgba(230,193,103,0.48),inset_0_0_0_1px_rgba(255,248,231,0.45)]'
                      : isLastCondition
                        ? 'border border-[#00D9F5]/45 bg-[#0A1C32]/90 shadow-[0_8px_20px_rgba(4,12,24,0.5)] hover:border-[#00D9F5]'
                        : 'border border-[#00D9F5]/45 bg-[#0A1C32]/90 shadow-[0_8px_20px_rgba(4,12,24,0.5)]'
                  }`}
                >
                  {/* Clear Gold Corner Accents When Selected in Final Step */}
                  {isSelected && (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1.5 top-1.5 z-10 h-3.5 w-3.5 border-l-2 border-t-2 border-[#FFF8E7]"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-1.5 top-1.5 z-10 h-3.5 w-3.5 border-r-2 border-t-2 border-[#FFF8E7]"
                      />
                    </>
                  )}

                  {/* Full-Card Container (Selectable Only on Final Step; All Portraits Always Displayed Normally) */}
                  <button
                    type="button"
                    disabled={!isLastCondition}
                    onClick={() => handleSelectAgent(agent.code)}
                    aria-pressed={isLastCondition ? isSelected : undefined}
                    aria-label={
                      isLastCondition
                        ? `特務代號 ${agent.code}${isSelected ? '，已選擇' : '，點擊選擇'}`
                        : `特務代號 ${agent.code}`
                    }
                    className={`group flex h-full w-full flex-col items-stretch text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E6C167] ${
                      isLastCondition ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    {/* Maximally Enlarged Portrait Area (Full Width on 5x2; 1.15:1 Zero-Clip Framing on 5x3) */}
                    <div className="relative flex flex-1 min-h-0 w-full items-center justify-center overflow-hidden bg-[#05101F]">
                      {!failedImages[agent.code] ? (
                        <div
                          className={`relative overflow-hidden ${
                            isAdvanced
                              ? 'h-full aspect-[1.15/1] max-w-full'
                              : 'h-full w-full'
                          }`}
                        >
                          <img
                            src={agent.image}
                            alt={`特務 ${agent.code}`}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({
                                ...prev,
                                [agent.code]: true,
                              }))
                            }
                            className={`h-full w-full object-cover object-top transition-transform duration-200 ${
                              isLastCondition ? 'group-hover:scale-[1.03]' : ''
                            }`}
                          />
                        </div>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <span
                            className="text-3xl font-bold text-[#7EA6C4]"
                            style={{ fontFamily: 'var(--font-tech)' }}
                          >
                            {agent.code}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Crisp Compact Code Strip Below Portrait */}
                    <div
                      className={`flex shrink-0 items-center justify-between border-t transition-colors duration-200 ${
                        isAdvanced
                          ? 'px-2.5 py-1 pr-9'
                          : 'px-3 py-1.5 pr-10'
                      } ${
                        isSelected
                          ? 'border-[#E6C167]/70 bg-[#2A291C]/85'
                          : 'border-[#00D9F5]/25 bg-[#0C223A]/95'
                      }`}
                    >
                      <span
                        className={`font-black leading-none tracking-[0.06em] tabular-nums transition-colors duration-200 ${
                          isAdvanced
                            ? 'text-lg sm:text-xl lg:text-2xl'
                            : 'text-xl sm:text-2xl lg:text-[26px]'
                        } ${isSelected ? 'text-[#FFF8E7]' : 'text-[#F5FAFF]'}`}
                        style={{ fontFamily: 'var(--font-tech)' }}
                      >
                        {agent.code}
                      </span>

                      <span
                        className={`min-h-[1rem] text-xs font-bold tracking-[0.12em] whitespace-nowrap ${
                          isSelected ? 'text-[#E6C167]' : 'text-transparent'
                        }`}
                      >
                        {isSelected ? '已選擇' : ''}
                      </span>
                    </div>
                  </button>

                  {/* Discreet Projector Magnifier Button (Always Available for Detail Observation) */}
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setInspectAgent(agent);
                    }}
                    aria-label={`放大檢視特務 ${agent.code}`}
                    title={`放大檢視特務 ${agent.code}`}
                    className={`absolute bottom-1 right-1 z-10 flex items-center justify-center border border-[#00D9F5]/35 bg-[#071426]/88 text-[#9CC7E3] transition-colors duration-150 hover:border-[#00D9F5] hover:text-[#FFF8E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] cursor-pointer ${
                      isAdvanced ? 'h-6 w-6 sm:h-7 sm:w-7' : 'h-7 w-7 sm:h-8 sm:w-8'
                    }`}
                  >
                    <ZoomIn aria-hidden="true" className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Compact Bottom Bar: Observation Guidance / Final Selection Prompt + Confirm Identity Button */}
          <footer className="flex min-h-[46px] shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[#00D9F5]/20 pt-1.5">
            <div className="flex flex-1 min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
              {isLastCondition ? (
                <p className="text-sm sm:text-base lg:text-lg font-bold tracking-[0.1em] text-[#FFF8E7]">
                  請討論並選出你們認為符合所有條件的特務。
                </p>
              ) : (
                <p className="text-sm sm:text-base tracking-[0.1em] text-[#9AB8D1]">
                  請仔細觀察所有特務特徵並記住條件，點擊卡片右下角放大鏡可查看細節。
                </p>
              )}

              {/* Inline Brief Mismatch Feedback (Never Reveals the Correct Agent) */}
              {mismatchMessage && (
                <p
                  role="alert"
                  className="flex items-center gap-2 text-sm sm:text-base font-bold tracking-[0.08em] text-[#FF8C96]"
                >
                  <AlertTriangle
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-[#E34250]"
                  />
                  <span>{mismatchMessage}</span>
                </p>
              )}
            </div>

            {/* Confirm Identity Button: Shown on Final Step; Disabled Until an Agent Is Selected */}
            <div className="flex items-center justify-end min-w-[180px] shrink-0">
              {isLastCondition && (
                <button
                  type="button"
                  disabled={!canConfirmIdentity}
                  onClick={handleConfirmIdentity}
                  className={`hq-chamfer group relative inline-flex min-h-[44px] items-center justify-center gap-2 overflow-hidden border-2 px-6 py-1.5 text-base sm:text-lg font-bold tracking-[0.16em] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] ${
                    canConfirmIdentity
                      ? 'border-[#E6C167] bg-gradient-to-b from-[#3A311D]/95 via-[#1C324B]/95 to-[#0D2138]/95 text-[#FFF8E7] shadow-[0_0_28px_rgba(230,193,103,0.42),inset_0_1px_0_rgba(255,248,231,0.48)] hover:-translate-y-0.5 hover:border-[#FFF8E7] hover:shadow-[0_0_40px_rgba(230,193,103,0.6)] active:scale-[0.985] cursor-pointer'
                      : 'border-[#2B435C]/65 bg-[#0A1A2D]/75 text-[#5D7791] cursor-not-allowed'
                  }`}
                >
                  {canConfirmIdentity && (
                    <span
                      aria-hidden="true"
                      className="animate-hq-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#E6C167]/30 to-transparent"
                    />
                  )}
                  <ShieldCheck
                    aria-hidden="true"
                    className={`relative z-10 h-5 w-5 ${
                      canConfirmIdentity ? 'text-[#E6C167]' : 'text-[#4F6882]'
                    }`}
                  />
                  <span className="relative z-10">確認特務身分</span>
                </button>
              )}
            </div>
          </footer>
        </>
      )}

      {/* Clean Projector Portrait Zoom Modal (Visual Inspection Only — Zero Spoilers) */}
      {inspectAgent && !isCompleted && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`特務代號 ${inspectAgent.code} 放大檢視`}
          onClick={() => setInspectAgent(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040B14]/82 p-6 backdrop-blur-sm"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="hq-metallic-surface relative flex flex-col items-center border-2 border-[#00D9F5]/70 p-5 sm:p-6 shadow-[0_0_48px_rgba(0,217,245,0.28)]"
          >
            <div className="mb-3 flex w-full items-center justify-between gap-6">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium tracking-[0.16em] text-[#9AB8D1]">
                  特務代號
                </span>
                <span
                  className="text-3xl font-black text-[#FFF8E7]"
                  style={{ fontFamily: 'var(--font-tech)' }}
                >
                  {inspectAgent.code}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setInspectAgent(null)}
                aria-label="關閉放大視窗"
                className="flex h-10 w-10 items-center justify-center border border-[#00D9F5]/40 bg-[#0A1E36] text-[#DCEBF7] transition-colors hover:border-[#00D9F5] hover:text-white cursor-pointer"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <div className="h-[min(65vh,460px)] w-[min(65vh,460px)] max-w-[82vw] overflow-hidden border border-[#00D9F5]/40 bg-[#071426]">
              <img
                src={inspectAgent.image}
                alt={`特務 ${inspectAgent.code} 放大圖`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
