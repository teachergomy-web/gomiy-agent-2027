import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Home,
  KeyRound,
  Lock,
  RotateCcw,
  Smartphone,
  X,
} from 'lucide-react';
import { GRADE_OPTIONS, MISSION_REGISTRY } from '../../config/gameConfig';
import {
  MISSION_04_BUNKER_BACKDROP,
  MISSION_04_CLUE_LETTER,
  MISSION_04_QUESTIONS,
  shuffleImageOptions,
  type Mission04ImageOption,
  type Mission04Question,
} from '../../config/mission04Data';
import type { GradeLevel } from '../../types/game';
import {
  MorseRadioPlayer,
  buildMorseTimeline,
  type MorsePlaybackFrame,
  type MorsePlaybackPhase,
  type MorsePlaybackSpeed,
} from '../../utils/morseAudioEngine';
import { soundEngine } from '../../utils/soundEngine';
import { BasicQ1NotebookReveal } from './BasicQ1NotebookReveal';
import { Mission04IntelBoard } from './GlossaryPictogram';
import { Mission04PendantLamp } from './Mission04PendantLamp';
import {
  VintageRadioConsole,
  type RadioPlaybackStatus,
} from './VintageRadioConsole';

interface Mission04PageProps {
  selectedGrade: GradeLevel | null;
  onBackToMissionHub: () => void;
  onBackHome: () => void;
}

const MISSION = MISSION_REGISTRY[3];

/**
 * MISSION 04｜摩斯密碼解密 (SECRET COMMUNICATION ROOM)
 * Uses the user-provided 16:9 underground intelligence room image as the true
 * scene canvas, with every interactive element locked to exact 16:9 percentage
 * coordinates and container-query (`cqw`) proportions so background and controls
 * scale together with zero drift across all screen sizes.
 */
export function Mission04Page({
  selectedGrade,
  onBackToMissionHub,
  onBackHome,
}: Mission04PageProps) {
  const difficulty: GradeLevel = selectedGrade ?? 'basic';
  const tierOption =
    GRADE_OPTIONS.find((item) => item.id === difficulty) ?? GRADE_OPTIONS[0];
  const questions = MISSION_04_QUESTIONS[difficulty];

  const usesNotebookPhotoReveal = useCallback(
    (question: Mission04Question): boolean =>
      question.difficulty === 'basic' ||
      question.id === 'm4-adv-q1' ||
      question.id === 'm4-adv-q2' ||
      question.id === 'm4-adv-q3',
    [],
  );

  const getQuestionOptions = useCallback(
    (question: Mission04Question): Mission04ImageOption[] =>
      usesNotebookPhotoReveal(question)
        ? [...question.options]
        : shuffleImageOptions(question.options),
    [usesNotebookPhotoReveal],
  );

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [shuffledOptions, setShuffledOptions] = useState<Mission04ImageOption[]>(
    () =>
      questions[0].difficulty === 'basic' || questions[0].id === 'm4-adv-q1'
        ? [...questions[0].options]
        : shuffleImageOptions(questions[0].options),
  );
  const [restartSeed, setRestartSeed] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [wrongOptionId, setWrongOptionId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [clueModalOpen, setClueModalOpen] = useState<boolean>(false);
  const [dismissPortraitNotice, setDismissPortraitNotice] =
    useState<boolean>(false);

  // Radio playback state strictly synchronized with MorseRadioPlayer
  const [radioStatus, setRadioStatus] = useState<RadioPlaybackStatus>('idle');
  const [radioPhase, setRadioPhase] = useState<MorsePlaybackPhase>('idle');
  const [radioProgress, setRadioProgress] = useState<number>(0);
  const [radioElapsedMs, setRadioElapsedMs] = useState<number>(0);
  const [radioToneActive, setRadioToneActive] = useState<boolean>(false);
  const [radioActiveKind, setRadioActiveKind] = useState<'dot' | 'dash' | null>(
    null,
  );
  const [radioSignalLevel, setRadioSignalLevel] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<MorsePlaybackSpeed>(1);

  const playerRef = useRef<MorseRadioPlayer | null>(null);

  if (!playerRef.current) {
    playerRef.current = new MorseRadioPlayer();
  }

  const currentQuestion = questions[currentIndex] ?? questions[0];
  const currentTimeline = useMemo(
    () => buildMorseTimeline(currentQuestion.correctWords, playbackSpeed),
    [currentQuestion.correctWords, playbackSpeed],
  );

  const solvedSet = useMemo(() => new Set(solvedIds), [solvedIds]);
  const isCurrentSolved = solvedSet.has(currentQuestion.id);
  const allCompleted = solvedIds.length === questions.length;
  const hasNextQuestion = currentIndex < questions.length - 1;

  const stopAndResetRadio = useCallback(() => {
    playerRef.current?.stop();
    setRadioStatus('idle');
    setRadioPhase('idle');
    setRadioProgress(0);
    setRadioElapsedMs(0);
    setRadioToneActive(false);
    setRadioActiveKind(null);
    setRadioSignalLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      playerRef.current?.stop();
    };
  }, []);

  // Immediately stop and reset radio audio whenever switching questions
  useEffect(() => {
    stopAndResetRadio();
  }, [currentIndex, stopAndResetRadio]);

  // Reset entire mission cleanly if global difficulty tier changes upstream
  useEffect(() => {
    stopAndResetRadio();
    setCurrentIndex(0);
    setShuffledOptions(getQuestionOptions(questions[0]));
    setSelectedOptionId(null);
    setWrongOptionId(null);
    setErrorBanner(null);
    setSolvedIds([]);
    setClueModalOpen(false);
  }, [difficulty, questions, stopAndResetRadio, getQuestionOptions]);

  const createRadioCallbacks = useCallback(
    () => ({
      onFrame: (frame: MorsePlaybackFrame) => {
        playerRef.current?.setMuted(!soundEngine.isEnabled());
        setRadioPhase(frame.phase);
        setRadioProgress(frame.progress);
        setRadioElapsedMs(frame.elapsedMs);
        setRadioToneActive(frame.isToneActive);
        setRadioActiveKind(frame.activeKind);
        setRadioSignalLevel(frame.signalLevel);
      },
      onComplete: (completedTotalDurationMs: number) => {
        setRadioStatus('completed');
        setRadioPhase('completed');
        setRadioProgress(1);
        setRadioElapsedMs(completedTotalDurationMs);
        setRadioToneActive(false);
        setRadioActiveKind(null);
        setRadioSignalLevel(0);
      },
    }),
    [],
  );

  const handlePlayMorse = useCallback(() => {
    const player = playerRef.current;
    if (!player || player.isPlaying()) {
      return;
    }

    const callbacks = createRadioCallbacks();

    // If currently paused, resume seamlessly from exact paused position (static or Morse)
    if (player.isPaused()) {
      const resumed = player.resume(soundEngine.isEnabled(), callbacks);
      if (resumed) {
        setRadioStatus('playing');
      }
      return;
    }

    setRadioStatus('playing');
    setRadioPhase('static');
    setRadioProgress(0);
    setRadioElapsedMs(0);
    setRadioToneActive(false);
    setRadioActiveKind(null);
    setRadioSignalLevel(0);

    player.play(
      currentQuestion.correctWords,
      soundEngine.isEnabled(),
      callbacks,
      0,
      playbackSpeed,
    );
  }, [createRadioCallbacks, currentQuestion.correctWords, playbackSpeed]);

  const handlePauseMorse = useCallback(() => {
    const player = playerRef.current;
    if (!player || !player.isPlaying()) {
      return;
    }
    if (player.pause()) {
      // Freeze exact progress, timestamp, phase, and waveform state in place
      setRadioStatus('paused');
    }
  }, []);

  const handleReplayMorse = useCallback(() => {
    const player = playerRef.current;
    if (!player) {
      return;
    }

    player.stop();
    setRadioStatus('playing');
    setRadioPhase('static');
    setRadioProgress(0);
    setRadioElapsedMs(0);
    setRadioToneActive(false);
    setRadioActiveKind(null);
    setRadioSignalLevel(0);

    player.play(
      currentQuestion.correctWords,
      soundEngine.isEnabled(),
      createRadioCallbacks(),
      0,
      playbackSpeed,
    );
  }, [createRadioCallbacks, currentQuestion.correctWords, playbackSpeed]);

  const handleChangePlaybackSpeed = useCallback(
    (nextSpeed: MorsePlaybackSpeed) => {
      if (nextSpeed === playbackSpeed) return;
      soundEngine.playKeyTap();
      setPlaybackSpeed(nextSpeed);

      const player = playerRef.current;
      if (player) {
        player.setSpeed(nextSpeed, soundEngine.isEnabled(), createRadioCallbacks());
      }

      if (radioStatus === 'completed') {
        const nextTimeline = buildMorseTimeline(
          currentQuestion.correctWords,
          nextSpeed,
        );
        setRadioElapsedMs(nextTimeline.totalDurationMs);
      }
    },
    [
      createRadioCallbacks,
      currentQuestion.correctWords,
      playbackSpeed,
      radioStatus,
    ],
  );

  const handleSelectOption = useCallback(
    (optionId: string) => {
      if (isCurrentSolved) return;
      soundEngine.playKeyTap();
      setSelectedOptionId(optionId);
      setWrongOptionId(null);
      setErrorBanner(null);
    },
    [isCurrentSolved],
  );

  const handleConfirmAnswer = useCallback(() => {
    if (isCurrentSolved || !selectedOptionId) return;

    const chosen = shuffledOptions.find((opt) => opt.id === selectedOptionId);
    if (!chosen) return;

    if (chosen.isCorrect) {
      stopAndResetRadio();
      const nextSolvedCount = solvedIds.includes(currentQuestion.id)
        ? solvedIds.length
        : solvedIds.length + 1;

      if (!solvedIds.includes(currentQuestion.id)) {
        setSolvedIds((prev) => [...prev, currentQuestion.id]);
      }

      setWrongOptionId(null);
      setErrorBanner(null);

      if (nextSolvedCount === questions.length) {
        soundEngine.playMissionSuccess();
      } else {
        soundEngine.playSentenceDecoded();
      }
    } else {
      soundEngine.playAlert();
      setWrongOptionId(chosen.id);
      setErrorBanner(
        usesNotebookPhotoReveal(currentQuestion)
          ? '情報不符，請重新確認'
          : '情報照片與密碼內容不符，請重新聆聽或核對單字後再試一次',
      );
    }
  }, [
    currentQuestion,
    isCurrentSolved,
    questions.length,
    selectedOptionId,
    shuffledOptions,
    solvedIds,
    stopAndResetRadio,
    usesNotebookPhotoReveal,
  ]);

  const handleNextQuestion = useCallback(() => {
    if (!hasNextQuestion) return;
    soundEngine.playStepChange();
    stopAndResetRadio();

    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    setShuffledOptions(getQuestionOptions(questions[nextIdx]));
    setSelectedOptionId(null);
    setWrongOptionId(null);
    setErrorBanner(null);
  }, [
    currentIndex,
    getQuestionOptions,
    hasNextQuestion,
    questions,
    stopAndResetRadio,
  ]);

  const handleRestart = useCallback(() => {
    soundEngine.playStepChange();
    stopAndResetRadio();
    setCurrentIndex(0);
    setShuffledOptions(getQuestionOptions(questions[0]));
    setRestartSeed((prev) => prev + 1);
    setSelectedOptionId(null);
    setWrongOptionId(null);
    setErrorBanner(null);
    setSolvedIds([]);
    setClueModalOpen(false);
  }, [getQuestionOptions, questions, stopAndResetRadio]);

  const handleBackToHubSafe = useCallback(() => {
    stopAndResetRadio();
    onBackToMissionHub();
  }, [onBackToMissionHub, stopAndResetRadio]);

  const handleBackHomeSafe = useCallback(() => {
    stopAndResetRadio();
    onBackHome();
  }, [onBackHome, stopAndResetRadio]);

  const handleRevealClue = useCallback(() => {
    if (!allCompleted) return;
    soundEngine.playClueReveal();
    setClueModalOpen(true);
  }, [allCompleted]);

  return (
    <section
      aria-labelledby="mission-04-heading"
      className="animate-hq-enter relative flex h-full min-h-0 w-full flex-col justify-between gap-1.5 overflow-hidden"
    >
      {/* Slim Top Navigation Bar (Preserves Existing Hub / Restart / Home / Sound Alignment) */}
      <header className="relative z-30 flex flex-wrap items-center justify-between gap-2 pr-14 sm:pr-32 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleBackToHubSafe}
            className="hq-metallic-surface group inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 border border-[#00D9F5]/35 px-2.5 sm:px-3 py-1 text-xs sm:text-sm font-medium tracking-wider text-[#D5E9F8] transition-all duration-200 hover:border-[#00D9F5]/85 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft
              aria-hidden="true"
              className="h-3.5 w-3.5 text-[#00D9F5] transition-transform duration-200 group-hover:-translate-x-0.5"
            />
            <span>返回任務選單</span>
          </button>

          <button
            type="button"
            onClick={handleRestart}
            className="hq-metallic-surface group inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 border border-[#00D9F5]/30 px-2.5 sm:px-3 py-1 text-xs sm:text-sm font-medium tracking-wider text-[#C6DFF3] transition-all duration-200 hover:border-[#E6C167]/80 hover:text-[#FFF8E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw
              aria-hidden="true"
              className="h-3.5 w-3.5 text-[#E6C167] transition-transform duration-300 group-hover:-rotate-90"
            />
            <span>重新開始</span>
          </button>

          <button
            type="button"
            onClick={handleBackHomeSafe}
            className="hq-metallic-surface group inline-flex min-h-[34px] sm:min-h-[36px] items-center gap-1.5 border border-[#00D9F5]/25 px-2.5 sm:px-3 py-1 text-xs sm:text-sm font-medium tracking-wider text-[#A7C4DD] transition-all duration-200 hover:border-[#00D9F5]/75 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Home aria-hidden="true" className="h-3.5 w-3.5 text-[#7BDFF2]" />
            <span className="hidden md:inline">返回首頁</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden lg:flex items-baseline gap-2.5">
            <span
              className="text-xs font-bold tracking-[0.2em] text-[#00D9F5]"
              style={{ fontFamily: 'var(--font-tech)' }}
            >
              {MISSION.code} · {MISSION.englishSubtitle}
            </span>
            <h1
              id="mission-04-heading"
              className="text-base xl:text-lg font-black tracking-[0.14em] text-[#FFF8E7]"
            >
              {MISSION.title}
            </h1>
          </div>
          <h1
            id="mission-04-heading-compact"
            className="lg:hidden text-sm font-black tracking-[0.12em] text-[#FFF8E7]"
          >
            {MISSION.code}｜{MISSION.title}
          </h1>
          <span className="border border-[#E6C167]/65 bg-[#E6C167]/15 px-2.5 py-0.5 text-xs sm:text-sm font-bold tracking-[0.14em] text-[#F5DC93] whitespace-nowrap">
            {tierOption.label}
          </span>
        </div>
      </header>

      {/* =====================================================================
          SYNCHRONIZED 16:9 SCENE VIEWPORT (SINGLE CLEAN BACKGROUND IMAGE ONLY)
         ===================================================================== */}
      <div
        className="relative z-20 flex flex-1 min-h-0 w-full items-center justify-center overflow-hidden"
        style={{ containerType: 'size' }}
      >
        <div
          className="relative overflow-hidden bg-[#050A12] shadow-[0_18px_46px_rgba(0,0,0,0.85)]"
          style={{
            width: 'min(100cqw, calc(100cqh * 1671 / 941))',
            height: 'min(100cqh, calc(100cqw * 941 / 1671))',
            containerType: 'size',
          }}
        >
          {/* Single Clean 16:9 Underground Intelligence Room Background */}
          <img
            src={MISSION_04_BUNKER_BACKDROP}
            alt="地下情報室場景（左側摩斯密碼對照表、右側英文單字情報板與木質桌面）"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
          />

          {/* Right-Wall Handwritten Vocabulary Notes (Transparent ink directly on right parchment) */}
          <Mission04IntelBoard difficulty={difficulty} />

          {/* Desk-Centered Tablet-Touch-Friendly Independent Vintage Radio Console */}
          <VintageRadioConsole
            status={radioStatus}
            phase={radioPhase}
            progress={radioProgress}
            elapsedMs={radioElapsedMs}
            totalDurationMs={currentTimeline.totalDurationMs}
            isToneActive={radioToneActive}
            activeKind={radioActiveKind}
            signalLevel={radioSignalLevel}
            playbackSpeed={playbackSpeed}
            onPlay={handlePlayMorse}
            onPause={handlePauseMorse}
            onReplay={handleReplayMorse}
            onChangeSpeed={handleChangePlaybackSpeed}
          />

          {/* Persistent Thick 3D Tabletop Leather Notebook (always present in Basic & Advanced & all questions;
              photo reveal interaction active for Basic Q1–Q3 & Advanced Q1–Q3) */}
          <BasicQ1NotebookReveal
            key={`m4-desk-notebook-${difficulty}-${restartSeed}`}
            canRevealPhotos={usesNotebookPhotoReveal(currentQuestion)}
            questionOrder={currentQuestion.order}
            options={shuffledOptions}
            selectedOptionId={selectedOptionId}
            wrongOptionId={wrongOptionId}
            errorBanner={errorBanner}
            isCurrentSolved={isCurrentSolved}
            hasNextQuestion={hasNextQuestion}
            allCompleted={allCompleted}
            onSelectOption={handleSelectOption}
            onConfirmAnswer={handleConfirmAnswer}
            onNextQuestion={handleNextQuestion}
            onRevealClue={handleRevealClue}
          />

          {/* Existing Overhead Pendant Lamp Lighting Animation (Entrance Flicker + Subtle Ambient Fluctuations) */}
          <Mission04PendantLamp />

          {/* Classified Clue Reveal Panel (Matches Mission 02 Visual Style; Displays Code Letter B) */}
          {clueModalOpen && allCompleted && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="本關機密線索"
              data-mission04-clue-modal="true"
              className="animate-hq-success absolute inset-0 z-40 flex items-center justify-center bg-[#040D1A]/78 p-4 backdrop-blur-sm"
            >
              <div className="hq-chamfer relative flex w-full max-w-lg flex-col items-center gap-5 border-2 border-[#E6C167] bg-gradient-to-b from-[#17304D]/96 via-[#0C2038]/98 to-[#071426]/98 px-8 py-7 sm:px-12 sm:py-9 text-center shadow-[0_0_60px_rgba(230,193,103,0.38),inset_0_1px_0_rgba(255,248,231,0.45)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-14 top-0 h-0.5 bg-gradient-to-r from-transparent via-[#FFF8E7]/75 to-transparent"
                />

                <button
                  type="button"
                  onClick={() => setClueModalOpen(false)}
                  aria-label="關閉線索視窗"
                  className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center border border-[#E6C167]/40 bg-[#081526] text-[#D8E9F8] transition-colors hover:border-[#E6C167] hover:text-white cursor-pointer"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>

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
                    data-mission04-clue-letter="true"
                    className="hq-gold-text text-7xl sm:text-8xl lg:text-9xl font-black leading-none"
                    style={{ fontFamily: 'var(--font-tech)' }}
                  >
                    {MISSION_04_CLUE_LETTER}
                  </span>
                </div>

                <p className="text-sm sm:text-base tracking-[0.14em] text-[#9AB8D1]">
                  請記錄本關線索，完成後可點選上方「返回任務選單」繼續下一關
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Slim Bottom Footer: Mission Progress + Corner Teacher Clue Reveal Control */}
      <footer className="relative z-30 flex min-h-[34px] shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#00D9F5]/20 pt-1">
        <div className="flex items-center gap-3 text-xs sm:text-sm tracking-[0.12em] text-[#B8D4EA]">
          <span>
            進度：第{' '}
            <strong
              className="text-sm sm:text-base font-bold text-[#FFF8E7]"
              style={{ fontFamily: 'var(--font-tech)' }}
            >
              {currentIndex + 1} / {questions.length}
            </strong>{' '}
            題
          </span>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {questions.map((q, idx) => {
              const solved = solvedSet.has(q.id);
              const active = idx === currentIndex;
              return (
                <span
                  key={q.id}
                  className={`h-2 transition-all duration-200 ${
                    solved
                      ? 'w-6 bg-[#E6C167] shadow-[0_0_8px_rgba(230,193,103,0.6)]'
                      : active
                        ? 'w-6 bg-[#00D9F5] shadow-[0_0_8px_rgba(0,217,245,0.6)]'
                        : 'w-4 bg-[#1E3A58]'
                  }`}
                />
              );
            })}
          </div>
          <span className="hidden sm:inline text-[#8CB0CE]">
            已破解 {solvedIds.length} / {questions.length}
          </span>
        </div>

        {/* Bottom-Right Corner: Teacher Manual Clue Reveal (Unlocked ONLY After All 3 Completed) */}
        <div className="ml-auto flex items-center gap-2.5 shrink-0">
          <span className="text-[11px] sm:text-xs tracking-[0.08em] text-[#89AAC6] whitespace-nowrap">
            全班挑戰完成後，老師再公布線索
          </span>

          {allCompleted ? (
            <button
              type="button"
              onClick={handleRevealClue}
              className="hq-metallic-surface group inline-flex min-h-[32px] items-center gap-1.5 border-2 border-[#E6C167] px-3.5 py-0.5 text-xs sm:text-sm font-bold tracking-[0.12em] text-[#FFF8E7] shadow-[0_0_18px_rgba(230,193,103,0.34)] transition-all duration-200 hover:border-[#FFF8E7] hover:shadow-[0_0_24px_rgba(230,193,103,0.52)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6C167] active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <KeyRound
                aria-hidden="true"
                className="h-3.5 w-3.5 text-[#E6C167]"
              />
              <span>公布本關線索</span>
            </button>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex min-h-[32px] items-center gap-1.5 border border-[#2A4966] bg-[#091829]/85 px-3 py-0.5 text-xs font-semibold tracking-[0.1em] text-[#66849F] whitespace-nowrap shrink-0 cursor-not-allowed"
            >
              <Lock aria-hidden="true" className="h-3.5 w-3.5" />
              <span>完成 3 題後解鎖</span>
            </button>
          )}
        </div>
      </footer>

      {/* Portrait Mobile Orientation Guard */}
      {!dismissPortraitNotice && (
        <div
          role="dialog"
          aria-label="建議橫向瀏覽提示"
          className="hidden max-md:portrait:flex absolute inset-0 z-50 flex-col items-center justify-center gap-4 bg-[#050E1A]/96 px-6 text-center backdrop-blur-md"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#00D9F5]/70 bg-[#0B2238] shadow-[0_0_24px_rgba(0,217,245,0.3)]">
            <Smartphone
              aria-hidden="true"
              className="h-7 w-7 rotate-90 text-[#00D9F5]"
            />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-black tracking-[0.16em] text-[#FFF8E7]">
              請將裝置轉為橫向畫面
            </h2>
            <p className="max-w-xs text-sm leading-relaxed text-[#A7C4DD]">
              本關為 16:9 地下情報室場景，使用平板或手機橫向操作，可保持背景與互動元件精準對齊並清楚閱讀線索。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissPortraitNotice(true)}
            className="mt-1 border border-[#00D9F5]/55 bg-[#0C243C] px-4 py-2 text-xs font-bold tracking-[0.14em] text-[#D8F3FF] hover:border-[#E6C167] cursor-pointer"
          >
            仍要於目前畫面檢視
          </button>
        </div>
      )}
    </section>
  );
}
