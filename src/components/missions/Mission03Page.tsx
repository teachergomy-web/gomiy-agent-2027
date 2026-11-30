import type { CSSProperties } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Home,
  KeyRound,
  Radio,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { GRADE_OPTIONS, MISSION_REGISTRY } from '../../config/gameConfig';
import {
  MISSION_03_CLUE_LETTER,
  MISSION_03_SENTENCES,
} from '../../config/mission03Data';
import type { GradeLevel } from '../../types/game';
import { soundEngine } from '../../utils/soundEngine';
import { ZhuyinKeyboard } from './ZhuyinKeyboard';

interface Mission03PageProps {
  selectedGrade: GradeLevel | null;
  onBackToMissionHub: () => void;
  onBackHome: () => void;
}

type DecodePhase = 'editing' | 'dissolving' | 'emerging' | 'confirmed';

const MISSION = MISSION_REGISTRY[2];

/** Subtle holographic micro-particle vectors emitted per dissolving syllable tile */
const DISSOLVE_PARTICLES = [
  { top: '22%', left: '28%', px: '22px', py: '-16px', delay: 20, gold: false },
  { top: '48%', left: '58%', px: '30px', py: '-8px', delay: 75, gold: true },
  { top: '70%', left: '34%', px: '24px', py: '-22px', delay: 110, gold: false },
  { top: '34%', left: '72%', px: '34px', py: '-18px', delay: 145, gold: true },
] as const;

const DISSOLVE_STAGGER_MS = 72;
const DISSOLVE_DURATION_MS = 560;
const EMERGE_STAGGER_MS = 95;
const EMERGE_DURATION_MS = 480;

function getSlotKey(sentenceId: string, blankIndex: number): string {
  return `${sentenceId}:${blankIndex}`;
}

/**
 * MISSION 03｜秘密通訊：注音訊息修復
 * Displays one transmission at a time in a compact single-row vertical Taiwanese
 * Zhuyin frame (2nd/3rd/4th tones on the right, neutral tone ˙ centered above), paired
 * with a permanently visible 37-key standard-order Zhuyin keyboard docked cleanly below
 * for 16:9 landscape tablets.
 */
export function Mission03Page({
  selectedGrade,
  onBackToMissionHub,
  onBackHome,
}: Mission03PageProps) {
  const difficulty: GradeLevel = selectedGrade ?? 'basic';
  const tierOption =
    GRADE_OPTIONS.find((item) => item.id === difficulty) ?? GRADE_OPTIONS[0];
  const sentences = MISSION_03_SENTENCES[difficulty];

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [errorSlots, setErrorSlots] = useState<Record<string, boolean>>({});
  const [decodedIds, setDecodedIds] = useState<string[]>([]);
  const [activeBlankIndex, setActiveBlankIndex] = useState<number | null>(null);
  const [decodePhase, setDecodePhase] = useState<DecodePhase>('editing');
  const [clueRevealed, setClueRevealed] = useState<boolean>(false);

  const timersRef = useRef<number[]>([]);

  const clearPhaseTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  // Cleanup any pending animation timers on unmount
  useEffect(() => {
    return () => clearPhaseTimers();
  }, [clearPhaseTimers]);

  // Reset all state cleanly when difficulty changes upstream
  useEffect(() => {
    clearPhaseTimers();
    setCurrentIndex(0);
    setAnswers({});
    setErrorSlots({});
    setDecodedIds([]);
    setActiveBlankIndex(null);
    setDecodePhase('editing');
    setClueRevealed(false);
  }, [difficulty, clearPhaseTimers]);

  const currentSentence = sentences[currentIndex] ?? sentences[0];
  const decodedSet = useMemo(() => new Set(decodedIds), [decodedIds]);
  const allDecoded = decodedIds.length === sentences.length;
  const hasNextMessage = currentIndex < sentences.length - 1;

  const currentSentenceErrors = useMemo(() => {
    let count = 0;
    for (let i = 0; i < currentSentence.expectedBlanks.length; i += 1) {
      if (errorSlots[getSlotKey(currentSentence.id, i)]) {
        count += 1;
      }
    }
    return count;
  }, [currentSentence, errorSlots]);

  const answerChars = useMemo(
    () => Array.from(currentSentence.answerText),
    [currentSentence.answerText],
  );

  const handleSelectSlot = useCallback(
    (blankIndex: number) => {
      if (decodePhase !== 'editing') return;
      soundEngine.playKeyTap();
      setActiveBlankIndex(blankIndex);
    },
    [decodePhase],
  );

  const handleSelectSymbol = useCallback(
    (symbol: string) => {
      if (decodePhase !== 'editing' || activeBlankIndex === null) return;
      const key = getSlotKey(currentSentence.id, activeBlankIndex);
      soundEngine.playKeyTap();
      setAnswers((prev) => ({
        ...prev,
        [key]: symbol,
      }));
      // Stop red blinking on this slot once re-selected; wait for next 「解碼」 check
      setErrorSlots((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    },
    [activeBlankIndex, currentSentence.id, decodePhase],
  );

  const handleClearSlot = useCallback(() => {
    if (decodePhase !== 'editing' || activeBlankIndex === null) return;
    const key = getSlotKey(currentSentence.id, activeBlankIndex);
    soundEngine.playKeyTap();
    setAnswers((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setErrorSlots((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, [activeBlankIndex, currentSentence.id, decodePhase]);

  const handleDecodeCurrent = useCallback(() => {
    if (decodePhase !== 'editing') return;

    // Immediately cancel all selection highlight glow upon clicking 「解碼」
    setActiveBlankIndex(null);

    const wrongKeys: string[] = [];
    for (let i = 0; i < currentSentence.expectedBlanks.length; i += 1) {
      const key = getSlotKey(currentSentence.id, i);
      if (answers[key] !== currentSentence.expectedBlanks[i]) {
        wrongKeys.push(key);
      }
    }

    if (wrongKeys.length > 0) {
      soundEngine.playAlert();
      setErrorSlots((prev) => {
        const next = { ...prev };
        for (let i = 0; i < currentSentence.expectedBlanks.length; i += 1) {
          delete next[getSlotKey(currentSentence.id, i)];
        }
        for (const key of wrongKeys) {
          next[key] = true;
        }
        return next;
      });
      return;
    }

    // All blanks match exact expected symbols -> launch 3-phase decode transition
    clearPhaseTimers();
    setErrorSlots({});
    soundEngine.playStepChange();
    setDecodePhase('dissolving');

    const totalDissolveMs =
      Math.max(0, currentSentence.syllables.length - 1) * DISSOLVE_STAGGER_MS +
      DISSOLVE_DURATION_MS;
    const chars = Array.from(currentSentence.answerText);
    const totalEmergeMs =
      Math.max(0, chars.length - 1) * EMERGE_STAGGER_MS + EMERGE_DURATION_MS;

    const sentenceId = currentSentence.id;
    const isFinalSentence = currentIndex === sentences.length - 1;

    // Phase 2: Begin left-to-right Chinese character emergence after Zhuyin dissolves
    const emergeTimer = window.setTimeout(() => {
      setDecodePhase('emerging');
    }, totalDissolveMs);

    // Phase 3: Confirm decode, play success audio, reveal next-message button or final completion
    const confirmTimer = window.setTimeout(() => {
      setDecodePhase('confirmed');
      setDecodedIds((prev) =>
        prev.includes(sentenceId) ? prev : [...prev, sentenceId],
      );
      if (isFinalSentence) {
        soundEngine.playMissionSuccess();
      } else {
        soundEngine.playSentenceDecoded();
      }
    }, totalDissolveMs + totalEmergeMs);

    timersRef.current = [emergeTimer, confirmTimer];
  }, [
    answers,
    clearPhaseTimers,
    currentIndex,
    currentSentence,
    decodePhase,
    sentences.length,
  ]);

  const handleNextMessage = useCallback(() => {
    if (!hasNextMessage || decodePhase !== 'confirmed') return;
    clearPhaseTimers();
    soundEngine.playStepChange();
    setCurrentIndex((prev) => Math.min(sentences.length - 1, prev + 1));
    setActiveBlankIndex(null);
    setErrorSlots({});
    setDecodePhase('editing');
  }, [clearPhaseTimers, decodePhase, hasNextMessage, sentences.length]);

  const handleRevealClue = useCallback(() => {
    if (!allDecoded || clueRevealed) return;
    soundEngine.playClueReveal();
    setActiveBlankIndex(null);
    setClueRevealed(true);
  }, [allDecoded, clueRevealed]);

  const handleRestart = useCallback(() => {
    clearPhaseTimers();
    soundEngine.playStepChange();
    setCurrentIndex(0);
    setAnswers({});
    setErrorSlots({});
    setDecodedIds([]);
    setActiveBlankIndex(null);
    setDecodePhase('editing');
    setClueRevealed(false);
  }, [clearPhaseTimers]);

  const activeSlotKey =
    activeBlankIndex !== null
      ? getSlotKey(currentSentence.id, activeBlankIndex)
      : null;

  const activeKeyboardLabel =
    decodePhase === 'editing' && activeBlankIndex !== null
      ? `${currentSentence.label} · 第 ${activeBlankIndex + 1} 格`
      : null;

  return (
    <section
      aria-label={`${MISSION.code}｜${MISSION.title}`}
      className="animate-hq-enter relative flex h-full min-h-0 w-full flex-col justify-between gap-1.5 overflow-hidden"
    >
      {/* Compact Top Bar: Navigation + Restart + Mission Title (Aligned with Global Sound Toggle) */}
      <header className="relative z-30 flex shrink-0 flex-wrap items-center justify-between gap-2 pr-28 sm:pr-32">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToMissionHub}
            className="hq-metallic-surface group inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 border border-[#00D9F5]/35 px-3 py-1 text-sm font-medium tracking-[0.08em] text-[#E4F2FC] transition-all duration-200 hover:border-[#00D9F5] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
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
            className="hq-metallic-surface group inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 border border-[#00D9F5]/25 px-3 py-1 text-sm font-medium tracking-[0.08em] text-[#C6DEF0] transition-all duration-200 hover:border-[#E6C167]/80 hover:text-[#FFF8E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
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
            className="hq-metallic-surface group hidden sm:inline-flex min-h-[38px] sm:min-h-[40px] items-center gap-1.5 border border-[#00D9F5]/20 px-3 py-1 text-sm font-medium tracking-[0.08em] text-[#A8C5DE] transition-all duration-200 hover:border-[#00D9F5]/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Home aria-hidden="true" className="h-4 w-4 text-[#00D9F5]/80" />
            <span>返回首頁</span>
          </button>
        </div>

        {/* Clean Unboxed Mission Identifier & Tier */}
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

      {/* Compact Status / Final Completion Banner */}
      <div className="relative z-20 flex min-h-[30px] sm:min-h-[34px] shrink-0 w-full items-center justify-center">
        {allDecoded ? (
          <div
            role="status"
            aria-live="assertive"
            className="animate-hq-success relative flex w-full max-w-2xl items-center justify-center gap-2.5 overflow-hidden border-2 border-[#E6C167] bg-gradient-to-r from-[#3A311D]/94 via-[#1E3A57]/94 to-[#362C19]/94 px-5 py-1 shadow-[0_0_26px_rgba(230,193,103,0.42)]"
          >
            <span
              aria-hidden="true"
              className="animate-hq-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#FFF8E7]/28 to-transparent"
            />
            <CheckCircle2
              aria-hidden="true"
              className="relative z-10 h-5 w-5 shrink-0 text-[#E6C167]"
            />
            <span className="hq-gold-text relative z-10 text-base sm:text-xl font-black tracking-[0.18em] whitespace-nowrap">
              通訊修復成功！
            </span>
          </div>
        ) : (
          <p className="text-center text-xs sm:text-sm lg:text-base font-medium tracking-[0.12em] text-[#B8D4EA]">
            點選缺漏的注音空格，從下方鍵盤填入正確注音後按下「解碼」驗證本則訊息
          </p>
        )}
      </div>

      {/* Tablet-Landscape 16:9 Balanced Workspace: Compact Single-Line Message Card + Always-Visible Bottom Keyboard */}
      <div className="relative flex flex-1 min-h-0 w-full flex-col justify-evenly gap-2 overflow-hidden">
        {/* Top Zone: Compact Full-Width Single-Message Card */}
        <div className="flex w-full max-w-[1260px] mx-auto shrink-0 flex-col items-stretch">
          <article
            key={currentSentence.id}
            aria-label={`訊息 ${currentIndex + 1}／${sentences.length}：${currentSentence.label}`}
            className={`relative flex w-full flex-col justify-between gap-2 sm:gap-2.5 border px-4 py-2.5 sm:px-5 sm:py-3 lg:px-6 lg:py-3.5 transition-colors duration-300 ${
              decodePhase === 'confirmed'
                ? 'hq-metallic-selected border-2 border-[#E6C167] shadow-[0_0_32px_rgba(230,193,103,0.28),inset_0_1px_0_rgba(255,248,231,0.35)]'
                : currentSentenceErrors > 0
                  ? 'hq-metallic-surface border-2 border-[#E34250]/70 shadow-[0_0_22px_rgba(227,66,80,0.2)]'
                  : 'hq-metallic-surface border-2 border-[#00D9F5]/45 shadow-[0_10px_28px_rgba(4,12,24,0.5)]'
            }`}
          >
            {/* Precision Corner Accents */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-1.5 top-1.5 h-3.5 w-3.5 border-l-2 border-t-2 ${
                decodePhase === 'confirmed' ? 'border-[#FFF8E7]' : 'border-[#00D9F5]/75'
              }`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute right-1.5 top-1.5 h-3.5 w-3.5 border-r-2 border-t-2 ${
                decodePhase === 'confirmed' ? 'border-[#FFF8E7]' : 'border-[#00D9F5]/75'
              }`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-1.5 left-1.5 h-3.5 w-3.5 border-b-2 border-l-2 ${
                decodePhase === 'confirmed' ? 'border-[#E6C167]' : 'border-[#00D9F5]/45'
              }`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-1.5 right-1.5 h-3.5 w-3.5 border-b-2 border-r-2 ${
                decodePhase === 'confirmed' ? 'border-[#E6C167]' : 'border-[#00D9F5]/45'
              }`}
            />

            {/* Compact Card Header: Signal Label + Progress Indicator (訊息 X／3) */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#00D9F5]/20 pb-1.5">
              <div className="flex items-center gap-2">
                <Radio
                  aria-hidden="true"
                  className={`h-4 w-4 sm:h-5 sm:w-5 shrink-0 ${
                    decodePhase === 'confirmed'
                      ? 'text-[#E6C167]'
                      : currentSentenceErrors > 0
                        ? 'text-[#FF6B78]'
                        : 'text-[#00D9F5]'
                  }`}
                />
                <span
                  className={`text-sm sm:text-base font-bold tracking-[0.16em] ${
                    decodePhase === 'confirmed' ? 'text-[#E6C167]' : 'text-[#8CDCF0]'
                  }`}
                  style={{ fontFamily: 'var(--font-tech)' }}
                >
                  {currentSentence.label}
                </span>
                <span aria-hidden="true" className="text-[#00D9F5]/40">
                  ｜
                </span>
                <span className="text-sm sm:text-base font-bold tracking-[0.12em] text-[#F2F8FF]">
                  訊息 {currentIndex + 1}／{sentences.length}
                </span>
              </div>

              {/* 3-Step Sequential Progress Badges */}
              <div
                aria-label={`目前進度：第 ${currentIndex + 1} 則，共 ${sentences.length} 則`}
                className="flex items-center gap-1.5"
              >
                {sentences.map((item, idx) => {
                  const isDone = decodedSet.has(item.id);
                  const isCurrent = idx === currentIndex;
                  return (
                    <span
                      key={item.id}
                      className={`inline-flex h-6 items-center gap-1 border px-2 text-xs font-bold tracking-[0.1em] ${
                        isDone
                          ? 'border-[#E6C167]/80 bg-[#362C17]/90 text-[#FFF8E7]'
                          : isCurrent
                            ? 'border-[#00D9F5] bg-[#103659]/90 text-[#9DF2FF]'
                            : 'border-[#2B435C]/65 bg-[#09182B]/70 text-[#607B95]'
                      }`}
                      style={{ fontFamily: 'var(--font-tech)' }}
                    >
                      <span>0{item.order}</span>
                      {isDone && (
                        <CheckCircle2
                          aria-hidden="true"
                          className="h-3 w-3 text-[#E6C167]"
                        />
                      )}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Compact Single-Row Display Stage: Tight Vertical Zhuyin Boxes OR Emerging Chinese Sentence */}
            <div className="flex min-h-[116px] sm:min-h-[124px] lg:min-h-[136px] w-full flex-col items-center justify-center py-0.5">
              {decodePhase === 'editing' || decodePhase === 'dissolving' ? (
                <div className="flex w-full flex-wrap sm:flex-nowrap items-center justify-center gap-x-1.5 gap-y-2 sm:gap-x-1.5 md:gap-x-2 lg:gap-x-2.5">
                  {currentSentence.syllables.map((syllable, sylIdx) => {
                    const isDissolving = decodePhase === 'dissolving';
                    const dissolveDelayMs = sylIdx * DISSOLVE_STAGGER_MS;
                    const isNeutralTone = syllable.toneChar === '˙';

                    return (
                      <div
                        key={sylIdx}
                        style={
                          isDissolving
                            ? { animationDelay: `${dissolveDelayMs}ms` }
                            : undefined
                        }
                        className={`relative inline-flex shrink-0 items-center rounded-sm border border-[#00D9F5]/28 bg-[#07182C]/82 px-1.5 py-1 sm:px-2 sm:py-1.5 shadow-[inset_0_1px_0_rgba(0,217,245,0.12)] ${
                          syllable.hasWordBreakAfter
                            ? 'mr-1 sm:mr-1.5 md:mr-2 lg:mr-2.5'
                            : ''
                        } ${isDissolving ? 'animate-hq-zhuyin-dissolve' : ''}`}
                      >
                        {/* Subtle Holographic Tech Particles During Phase 1 Dissolve */}
                        {isDissolving &&
                          DISSOLVE_PARTICLES.map((p, pIdx) => (
                            <span
                              key={pIdx}
                              aria-hidden="true"
                              style={
                                {
                                  top: p.top,
                                  left: p.left,
                                  animationDelay: `${dissolveDelayMs + p.delay}ms`,
                                  '--px': p.px,
                                  '--py': p.py,
                                } as CSSProperties
                              }
                              className={`animate-hq-particle-drift pointer-events-none absolute z-20 h-1.5 w-1.5 rounded-full ${
                                p.gold
                                  ? 'bg-[#E6C167] shadow-[0_0_8px_#E6C167]'
                                  : 'bg-[#5CEBFF] shadow-[0_0_8px_#00D9F5]'
                              }`}
                            />
                          ))}

                        {/* Vertical Phonetic Column: Optional Neutral Tone (˙) Above + 聲母 -> 介音 -> 韻母 */}
                        <div className="flex flex-col items-center justify-center gap-0.5 leading-none">
                          {isNeutralTone && (
                            <span
                              aria-label="輕聲"
                              data-zhuyin-neutral-tone="true"
                              className="flex h-[14px] sm:h-[16px] lg:h-[18px] w-[25px] sm:w-[27px] lg:w-[31px] items-center justify-center text-[19px] sm:text-[21px] lg:text-[23px] font-black leading-none text-[#8CEBFF] select-none"
                            >
                              {syllable.toneChar}
                            </span>
                          )}
                          {syllable.phoneticTokens.map((token, tokIdx) => {
                            if (token.type === 'static') {
                              return (
                                <span
                                  key={tokIdx}
                                  className="flex h-[25px] w-[25px] sm:h-[27px] sm:w-[27px] lg:h-[31px] lg:w-[31px] items-center justify-center text-[19px] sm:text-[21px] lg:text-[24px] font-bold leading-none text-[#F2F8FF] select-none"
                                >
                                  {token.char}
                                </span>
                              );
                            }

                            const key = getSlotKey(
                              currentSentence.id,
                              token.blankIndex,
                            );
                            const value = answers[key];
                            const isSelected =
                              decodePhase === 'editing' &&
                              activeBlankIndex === token.blankIndex;
                            const isError =
                              decodePhase === 'editing' &&
                              Boolean(errorSlots[key]);

                            return (
                              <button
                                key={tokIdx}
                                type="button"
                                disabled={decodePhase !== 'editing'}
                                onClick={() => handleSelectSlot(token.blankIndex)}
                                aria-label={`${currentSentence.label} 第 ${token.blankIndex + 1} 個空格${
                                  value ? `，目前填入 ${value}` : '，尚未填入'
                                }${isError ? '，答案錯誤' : ''}`}
                                aria-pressed={isSelected}
                                className={`flex h-7 w-7 sm:h-8 sm:w-8 lg:h-9 lg:w-9 items-center justify-center rounded-sm border-2 text-[19px] sm:text-[21px] lg:text-[24px] font-black leading-none transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] active:scale-[0.94] ${
                                  decodePhase === 'editing'
                                    ? 'cursor-pointer'
                                    : 'cursor-default'
                                } ${
                                  isError
                                    ? 'animate-hq-error-blink border-[#FF4D5E] bg-[#4D121D]/95 text-[#FFD6DA]'
                                    : isSelected
                                      ? 'border-[#E6C167] bg-[#3E331B]/95 text-[#FFF8E7] shadow-[0_0_16px_rgba(230,193,103,0.55)]'
                                      : value
                                        ? 'border-[#3C6E96] bg-[#0D2744]/95 text-[#F2F8FF] hover:border-[#00D9F5] hover:text-white'
                                        : 'border-dashed border-[#00D9F5]/85 bg-[#081C33]/92 text-[#00D9F5]/85 hover:border-[#E6C167] hover:bg-[#102E4F] hover:text-[#FFF8E7]'
                                }`}
                              >
                                {value ?? '□'}
                              </button>
                            );
                          })}
                        </div>

                        {/* Right-Side Tone Column (ˊ / ˇ / ˋ Strictly to the Right; Neutral Tone ˙ Renders Above) */}
                        {syllable.toneChar && !isNeutralTone && (
                          <span className="ml-0.5 flex w-3.5 sm:w-4 lg:w-[18px] items-center justify-center self-center text-[19px] sm:text-[21px] lg:text-[23px] font-black leading-none text-[#8CEBFF] select-none">
                            {syllable.toneChar}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Phase 2 (Left-to-Right Chinese Character Emerge) & Phase 3 (Confirmed Sharp Text) */
                <div className="flex flex-col items-center justify-center gap-3 px-2 text-center">
                  <p
                    aria-live="polite"
                    className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1.5 text-2xl sm:text-3xl lg:text-4xl font-black tracking-[0.12em] text-[#FFF8E7]"
                  >
                    {answerChars.map((ch, idx) => (
                      <span
                        key={`${currentSentence.id}-char-${idx}`}
                        style={
                          decodePhase === 'emerging'
                            ? { animationDelay: `${idx * EMERGE_STAGGER_MS}ms` }
                            : undefined
                        }
                        className={`inline-block ${
                          decodePhase === 'emerging'
                            ? 'animate-hq-char-emerge'
                            : 'text-[#FFF8E7] drop-shadow-[0_0_14px_rgba(230,193,103,0.34)]'
                        }`}
                      >
                        {ch}
                      </span>
                    ))}
                  </p>

                  {/* Phase 3 Confirmation Status */}
                  {decodePhase === 'confirmed' && (
                    <div
                      role="status"
                      className="animate-hq-success inline-flex items-center gap-2 border border-[#E6C167]/75 bg-[#2F2614]/90 px-4 py-1 text-sm sm:text-base font-black tracking-[0.18em] text-[#E6C167] shadow-[0_0_24px_rgba(230,193,103,0.28)]"
                    >
                      <ShieldCheck aria-hidden="true" className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                      <span>訊息破解成功！</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Compact Card Bottom Action Row: Feedback + Decode / Next Message Button */}
            <div className="flex min-h-[42px] flex-wrap items-center justify-between gap-2.5 border-t border-[#00D9F5]/20 pt-2">
              <div className="flex-1 min-w-0">
                {decodePhase === 'editing' && currentSentenceErrors > 0 && (
                  <p
                    role="alert"
                    className="text-xs sm:text-sm font-bold tracking-[0.08em] text-[#FF8C96]"
                  >
                    有 {currentSentenceErrors} 處注音錯誤（紅色閃爍），請點擊該格重新選擇後再次解碼
                  </p>
                )}
                {decodePhase === 'editing' && currentSentenceErrors === 0 && (
                  <p className="text-xs sm:text-sm tracking-[0.08em] text-[#8FB0CC]">
                    點擊青藍色虛線空格填寫注音，已填入的空格也可隨時再次點擊修改
                  </p>
                )}
                {decodePhase === 'dissolving' && (
                  <p className="text-xs sm:text-sm font-bold tracking-[0.14em] text-[#7BDDF2]">
                    注音驗證正確，正在還原機密訊息……
                  </p>
                )}
                {decodePhase === 'emerging' && (
                  <p className="text-xs sm:text-sm font-bold tracking-[0.14em] text-[#E6C167]">
                    機密訊號解碼中……
                  </p>
                )}
                {decodePhase === 'confirmed' && (
                  <p className="text-xs sm:text-sm tracking-[0.1em] text-[#B8D4EA]">
                    {hasNextMessage
                      ? `第 ${currentIndex + 1} 則通訊已完成修復，可進入下一則訊息`
                      : '三則秘密通訊已全數破解完成！'}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center justify-end">
                {decodePhase === 'editing' && (
                  <button
                    type="button"
                    onClick={handleDecodeCurrent}
                    className="hq-chamfer group inline-flex min-h-[40px] items-center justify-center gap-2 border-2 border-[#00D9F5] bg-gradient-to-b from-[#16466F]/95 via-[#103456]/95 to-[#0A223B]/95 px-7 py-1 text-sm sm:text-base font-bold tracking-[0.2em] text-[#FFF8E7] shadow-[0_0_18px_rgba(0,217,245,0.28)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E6C167] hover:shadow-[0_0_24px_rgba(230,193,103,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] active:scale-[0.97] whitespace-nowrap cursor-pointer"
                  >
                    <span>解碼</span>
                  </button>
                )}

                {decodePhase === 'confirmed' && hasNextMessage && (
                  <button
                    type="button"
                    onClick={handleNextMessage}
                    className="hq-chamfer group relative inline-flex min-h-[40px] items-center justify-center gap-2 overflow-hidden border-2 border-[#E6C167] bg-gradient-to-b from-[#3A311D]/95 via-[#1C324B]/95 to-[#0D2138]/95 px-6 py-1 text-sm sm:text-base font-bold tracking-[0.16em] text-[#FFF8E7] shadow-[0_0_24px_rgba(230,193,103,0.38)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FFF8E7] hover:shadow-[0_0_32px_rgba(230,193,103,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] active:scale-[0.97] whitespace-nowrap cursor-pointer"
                  >
                    <span>進入下一則訊息</span>
                    <ChevronRight
                      aria-hidden="true"
                      className="h-4 w-4 sm:h-5 sm:w-5 text-[#E6C167] transition-transform duration-200 group-hover:translate-x-1"
                    />
                  </button>
                )}
              </div>
            </div>
          </article>
        </div>

        {/* Bottom Zone: Permanently Visible 37-Key Zhuyin Keyboard (Never Hidden, Never Clipped) */}
        <ZhuyinKeyboard
          activeLabel={activeKeyboardLabel}
          currentValue={activeSlotKey ? answers[activeSlotKey] : undefined}
          isInteractive={decodePhase === 'editing'}
          onSelectSymbol={handleSelectSymbol}
          onClearSlot={handleClearSlot}
        />

        {/* Teacher-Triggered Classified Clue Reveal Overlay (English Letter H Only; Persists Until Back or Restart) */}
        {clueRevealed && (
          <div
            role="dialog"
            aria-modal="false"
            aria-label="本關機密線索"
            className="animate-hq-success absolute inset-0 z-40 flex items-center justify-center bg-[#040D1A]/80 p-4 backdrop-blur-sm"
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
                  {MISSION_03_CLUE_LETTER}
                </span>
              </div>

              <p className="text-sm sm:text-base tracking-[0.14em] text-[#9AB8D1]">
                請記錄本關線索，完成後可點選上方「返回任務選單」或「重新開始」
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Compact Bottom Footer: Overall Progress + Teacher Clue Reveal Control (Unlocked Only After All 3 Decoded) */}
      <footer className="relative z-30 flex min-h-[36px] shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#00D9F5]/20 pt-1">
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 text-xs sm:text-sm tracking-[0.12em] text-[#B8D4EA]"
        >
          <span>
            訊息 {currentIndex + 1}／{sentences.length}
          </span>
          <span aria-hidden="true" className="text-[#00D9F5]/35">
            ·
          </span>
          <span>
            已破解：
            <strong
              className="mx-1 text-base sm:text-lg font-bold text-[#00D9F5] tabular-nums"
              style={{ fontFamily: 'var(--font-tech)' }}
            >
              {decodedIds.length} / {sentences.length}
            </strong>
          </span>
        </div>

        {/* Bottom-Right Teacher Clue Reveal Control (Strictly Unlocked After All 3 Decoded) */}
        <div className="ml-auto flex items-center gap-2.5 shrink-0">
          {allDecoded ? (
            <>
              <span className="text-xs tracking-[0.08em] text-[#A6C4DC] whitespace-nowrap">
                三則通訊已全數修復，老師可公布本關線索
              </span>
              <button
                type="button"
                onClick={handleRevealClue}
                disabled={clueRevealed}
                className={`hq-metallic-surface group inline-flex min-h-[34px] items-center gap-1.5 border px-3.5 py-0.5 text-xs sm:text-sm font-bold tracking-[0.12em] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] ${
                  clueRevealed
                    ? 'border-[#E6C167]/30 text-[#8EA6BC] opacity-70 cursor-default'
                    : 'border-2 border-[#E6C167] text-[#FFF8E7] shadow-[0_0_18px_rgba(230,193,103,0.32)] hover:border-[#FFF8E7] hover:shadow-[0_0_24px_rgba(230,193,103,0.5)] active:scale-[0.97] cursor-pointer'
                }`}
              >
                <KeyRound
                  aria-hidden="true"
                  className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#E6C167]"
                />
                <span>公布本關線索</span>
              </button>
            </>
          ) : (
            <span className="text-xs tracking-[0.08em] text-[#6E8BA5] whitespace-nowrap">
              完成全部三則訊息後，將開放老師公布本關線索
            </span>
          )}
        </div>
      </footer>
    </section>
  );
}
