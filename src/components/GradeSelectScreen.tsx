import { ArrowLeft, CheckCircle2, ChevronRight } from 'lucide-react';
import { GRADE_OPTIONS } from '../config/gameConfig';
import type { GradeLevel } from '../types/game';
import { GradeCard } from './GradeCard';

interface GradeSelectScreenProps {
  selectedGrade: GradeLevel | null;
  onSelectGrade: (grade: GradeLevel) => void;
  onConfirmMission: () => void;
  onBackHome: () => void;
}

export function GradeSelectScreen({
  selectedGrade,
  onSelectGrade,
  onConfirmMission,
  onBackHome,
}: GradeSelectScreenProps) {
  const selectedOption =
    GRADE_OPTIONS.find((item) => item.id === selectedGrade) ?? null;
  const isReady = selectedOption !== null;

  return (
    <section
      aria-label="選擇特務年級"
      className="animate-hq-enter relative flex h-full w-full flex-col justify-between"
    >
      {/* Top Navigation Row: Return to Home Button (Left Safe Touch Zone) */}
      <div className="flex items-center justify-start pr-32">
        <button
          type="button"
          onClick={onBackHome}
          className="hq-metallic-surface group inline-flex min-h-[48px] items-center gap-2.5 border border-[#00D9F5]/35 px-5 py-2.5 text-sm sm:text-base font-medium tracking-[0.12em] text-[#E4F2FC] transition-all duration-200 hover:border-[#00D9F5] hover:text-white hover:shadow-[0_0_20px_rgba(0,217,245,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071426] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft
            aria-hidden="true"
            className="h-4 w-4 sm:h-5 sm:w-5 text-[#00D9F5] transition-transform duration-200 group-hover:-translate-x-1"
          />
          <span>返回首頁</span>
        </button>
      </div>

      {/* Center Content: Title + Two Large Agent Tier Cards */}
      <div className="my-auto flex flex-col items-center py-4 sm:py-5">
        <header className="mb-6 text-center sm:mb-8">
          <h2
            className="font-black tracking-[0.2em] text-[#F5FAFF] pl-[0.2em] drop-shadow-[0_4px_18px_rgba(0,0,0,0.75)]"
            style={{ fontSize: 'clamp(1.85rem, 3.6vw, 2.85rem)' }}
          >
            選擇特務身分
          </h2>
          <div className="mt-2.5 flex items-center justify-center gap-4">
            <span
              aria-hidden="true"
              className="h-px w-8 bg-[#00D9F5]/45 sm:w-14"
            />
            <p
              className="text-xs sm:text-sm tracking-[0.32em] text-[#00D9F5]/85 pl-[0.32em]"
              style={{ fontFamily: 'var(--font-tech)' }}
            >
              AGENT CLEARANCE SELECTION
            </p>
            <span
              aria-hidden="true"
              className="h-px w-8 bg-[#00D9F5]/45 sm:w-14"
            />
          </div>
        </header>

        {/* Two Large Touch-Friendly Agent Tier Buttons */}
        <div
          role="group"
          aria-label="特務身分選項"
          className="grid w-full max-w-3xl grid-cols-1 gap-6 md:grid-cols-2 lg:gap-10"
        >
          {GRADE_OPTIONS.map((option) => (
            <GradeCard
              key={option.id}
              option={option}
              isSelected={selectedGrade === option.id}
              onSelect={onSelectGrade}
            />
          ))}
        </div>
      </div>

      {/* Bottom Status Line + Prominent Confirm Action Button */}
      <footer className="flex flex-col items-center justify-center gap-3.5 text-center pb-1">
        <div className="flex min-h-[28px] items-center justify-center">
          {selectedOption ? (
            <p
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm sm:text-base tracking-[0.12em] text-[#FFF8E7]"
            >
              <CheckCircle2
                aria-hidden="true"
                className="h-4 w-4 sm:h-5 sm:w-5 text-[#E6C167] shrink-0"
              />
              <span className="text-[#C7DAEB]">已鎖定身分</span>
              <span aria-hidden="true" className="text-[#E6C167]/60">
                ／
              </span>
              <strong className="font-bold text-[#E6C167]">
                {selectedOption.label}
              </strong>
              <span
                className="text-xs sm:text-sm font-semibold tracking-[0.18em] text-[#E6C167]/85 tabular-nums"
                style={{ fontFamily: 'var(--font-tech)' }}
              >
                ({selectedOption.englishCode})
              </span>
            </p>
          ) : (
            <p className="text-sm sm:text-base tracking-[0.16em] text-[#9AB8D1]">
              請點擊選擇初階特務或進階特務，鎖定特務身分
            </p>
          )}
        </div>

        {/* Confirm Identity & Enter Mission Button */}
        <button
          type="button"
          disabled={!isReady}
          onClick={onConfirmMission}
          aria-disabled={!isReady}
          className={`hq-chamfer group relative inline-flex min-h-[60px] sm:min-h-[66px] min-w-[280px] sm:min-w-[350px] items-center justify-center gap-3 overflow-hidden px-10 py-3.5 text-lg sm:text-xl font-bold tracking-[0.18em] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E7] focus-visible:ring-offset-4 focus-visible:ring-offset-[#071426] ${
            isReady
              ? 'border-2 border-[#E6C167] bg-gradient-to-b from-[#3A311D]/95 via-[#1C324B]/95 to-[#0D2138]/95 text-[#FFF8E7] shadow-[0_0_30px_rgba(230,193,103,0.38),inset_0_1px_0_rgba(255,248,231,0.45)] hover:-translate-y-0.5 hover:border-[#FFF8E7] hover:shadow-[0_0_44px_rgba(230,193,103,0.58),inset_0_1px_0_rgba(255,248,231,0.6)] active:translate-y-0 active:scale-[0.985] cursor-pointer'
              : 'border border-[#3D556E]/45 bg-[#0C1D31]/75 text-[#647D96] shadow-none cursor-not-allowed opacity-70'
          }`}
        >
          {isReady && (
            <>
              <span
                aria-hidden="true"
                className="animate-hq-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#E6C167]/30 to-transparent"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[#FFF8E7]/80 to-transparent"
              />
            </>
          )}
          <span className="relative z-10 pl-[0.18em]">確認身分・進入任務</span>
          <ChevronRight
            aria-hidden="true"
            className={`relative z-10 h-5 w-5 sm:h-6 sm:w-6 transition-transform duration-200 ${
              isReady
                ? 'text-[#E6C167] group-hover:translate-x-1.5'
                : 'text-[#526B84]'
            }`}
          />
        </button>
      </footer>
    </section>
  );
}
