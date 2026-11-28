import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Home,
  ShieldCheck,
} from 'lucide-react';
import { GRADE_OPTIONS, MISSION_REGISTRY } from '../config/gameConfig';
import type { GradeLevel, MissionId } from '../types/game';

interface MissionHubScreenProps {
  selectedGrade: GradeLevel | null;
  selectedMissionId: MissionId | null;
  onSelectMission: (missionId: MissionId) => void;
  onStartSelectedMission: () => void;
  onBackToGradeSelect: () => void;
  onBackHome: () => void;
}

/**
 * Mission Briefing Hub (特務任務簡報) displaying MISSION 01 - MISSION 05
 * selectable cards and the 確認任務・開始挑戰 launch button while preserving
 * both the agent's grade clearance and selected mission.
 */
export function MissionHubScreen({
  selectedGrade,
  selectedMissionId,
  onSelectMission,
  onStartSelectedMission,
  onBackToGradeSelect,
  onBackHome,
}: MissionHubScreenProps) {
  const selectedGradeOption =
    GRADE_OPTIONS.find((item) => item.id === selectedGrade) ?? null;

  const selectedMission =
    MISSION_REGISTRY.find((item) => item.id === selectedMissionId) ?? null;
  const isReady = selectedMission !== null;

  return (
    <section
      aria-label="特務任務簡報"
      className="animate-hq-enter relative flex h-full w-full flex-col justify-between"
    >
      {/* Top Navigation Row: Back to Grade Select + Back to Home */}
      <div className="flex flex-wrap items-center justify-start gap-3 pr-32">
        <button
          type="button"
          onClick={onBackToGradeSelect}
          className="hq-metallic-surface group inline-flex min-h-[48px] items-center gap-2.5 border border-[#00D9F5]/35 px-5 py-2.5 text-sm sm:text-base font-medium tracking-[0.12em] text-[#E4F2FC] transition-all duration-200 hover:border-[#00D9F5] hover:text-white hover:shadow-[0_0_20px_rgba(0,217,245,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071426] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft
            aria-hidden="true"
            className="h-4 w-4 sm:h-5 sm:w-5 text-[#00D9F5] transition-transform duration-200 group-hover:-translate-x-1"
          />
          <span>返回身分選擇</span>
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="hq-metallic-surface group inline-flex min-h-[48px] items-center gap-2 border border-[#00D9F5]/25 px-4 py-2.5 text-sm sm:text-base font-medium tracking-[0.12em] text-[#C6DEF0] transition-all duration-200 hover:border-[#00D9F5]/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071426] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Home
            aria-hidden="true"
            className="h-4 w-4 text-[#00D9F5]/85 transition-transform duration-200 group-hover:scale-105"
          />
          <span>返回首頁</span>
        </button>
      </div>

      {/* Center Content: Title + Preserved Identity + Five Mission Entry Slots */}
      <div className="my-auto flex flex-col items-center py-3 sm:py-4">
        <header className="mb-5 text-center sm:mb-7">
          <h2
            className="font-black tracking-[0.2em] text-[#F5FAFF] pl-[0.2em] drop-shadow-[0_4px_18px_rgba(0,0,0,0.75)]"
            style={{ fontSize: 'clamp(1.85rem, 3.6vw, 2.85rem)' }}
          >
            特務任務簡報
          </h2>
          <div className="mt-2 flex items-center justify-center gap-4">
            <span
              aria-hidden="true"
              className="h-px w-8 bg-[#00D9F5]/45 sm:w-14"
            />
            <p
              className="text-xs sm:text-sm tracking-[0.32em] text-[#00D9F5]/85 pl-[0.32em]"
              style={{ fontFamily: 'var(--font-tech)' }}
            >
              MISSION BRIEFING DIRECTORY
            </p>
            <span
              aria-hidden="true"
              className="h-px w-8 bg-[#00D9F5]/45 sm:w-14"
            />
          </div>

          {selectedGradeOption && (
            <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm sm:text-base tracking-[0.14em] text-[#FFF8E7]">
              <ShieldCheck
                aria-hidden="true"
                className="h-4 w-4 text-[#E6C167] shrink-0"
              />
              <span className="text-[#A8C5DE]">特務身分</span>
              <span aria-hidden="true" className="text-[#E6C167]/60">
                ／
              </span>
              <strong className="font-bold text-[#E6C167]">
                {selectedGradeOption.label}
              </strong>
              <span
                className="text-xs sm:text-sm font-semibold tracking-[0.18em] text-[#E6C167]/85 tabular-nums"
                style={{ fontFamily: 'var(--font-tech)' }}
              >
                ({selectedGradeOption.englishCode})
              </span>
            </p>
          )}
        </header>

        {/* Five Mission Entry Cards (MISSION 01 - MISSION 05) */}
        <div
          role="group"
          aria-label="任務入口列表"
          className="grid w-full max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5"
        >
          {MISSION_REGISTRY.map((mission) => {
            const isActive = selectedMissionId === mission.id;
            const orderText = String(mission.order).padStart(2, '0');

            return (
              <button
                key={mission.id}
                type="button"
                onClick={() => onSelectMission(mission.id)}
                aria-pressed={isActive}
                className={`group relative flex min-h-[188px] lg:min-h-[228px] w-full flex-col items-center justify-between overflow-hidden px-4 py-6 text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] focus-visible:ring-offset-4 focus-visible:ring-offset-[#071426] active:scale-[0.985] cursor-pointer ${
                  isActive
                    ? 'hq-metallic-selected -translate-y-1 border-2 border-[#E6C167] shadow-[0_0_32px_rgba(230,193,103,0.34),inset_0_1px_0_rgba(255,248,231,0.38)]'
                    : 'hq-metallic-surface border border-[#00D9F5]/30 shadow-[0_12px_28px_rgba(4,12,24,0.52)] hover:-translate-y-1 hover:border-[#00D9F5]/85 hover:shadow-[0_0_26px_rgba(0,217,245,0.22)]'
                }`}
              >
                {/* Precision Corner Brackets */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-2 top-2 h-3 w-3 border-l-2 border-t-2 transition-colors duration-200 ${
                    isActive
                      ? 'border-[#FFF8E7]'
                      : 'border-[#00D9F5]/45 group-hover:border-[#00D9F5]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute right-2 top-2 h-3 w-3 border-r-2 border-t-2 transition-colors duration-200 ${
                    isActive
                      ? 'border-[#FFF8E7]'
                      : 'border-[#00D9F5]/45 group-hover:border-[#00D9F5]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b-2 border-l-2 transition-colors duration-200 ${
                    isActive
                      ? 'border-[#E6C167]'
                      : 'border-[#00D9F5]/35 group-hover:border-[#00D9F5]'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-2 right-2 h-3 w-3 border-b-2 border-r-2 transition-colors duration-200 ${
                    isActive
                      ? 'border-[#E6C167]'
                      : 'border-[#00D9F5]/35 group-hover:border-[#00D9F5]'
                  }`}
                />

                {/* Top Mission Code */}
                <span
                  className={`text-xs sm:text-sm font-bold tracking-[0.24em] tabular-nums transition-colors duration-200 ${
                    isActive
                      ? 'text-[#E6C167]'
                      : 'text-[#00D9F5]/90 group-hover:text-[#00D9F5]'
                  }`}
                  style={{ fontFamily: 'var(--font-tech)' }}
                >
                  {mission.code}
                </span>

                {/* Center Large Index + Official Title */}
                <div className="my-2.5 flex flex-col items-center">
                  <span
                    className={`text-4xl lg:text-5xl font-bold tracking-[0.08em] tabular-nums transition-colors duration-200 ${
                      isActive
                        ? 'hq-gold-text'
                        : 'text-[#F2F7FC] group-hover:text-white'
                    }`}
                    style={{ fontFamily: 'var(--font-tech)' }}
                  >
                    {orderText}
                  </span>
                  <h3
                    className={`mt-2 text-base sm:text-lg font-bold tracking-[0.12em] pl-[0.12em] whitespace-nowrap transition-colors duration-200 ${
                      isActive ? 'text-[#FFF8E7]' : 'text-[#DCEBF7]'
                    }`}
                  >
                    {mission.title}
                  </h3>
                </div>

                {/* Bottom Divider & Selection Indicator */}
                <div
                  className={`flex w-full items-center justify-center gap-1 border-t pt-3 text-xs tracking-[0.16em] transition-colors duration-200 ${
                    isActive
                      ? 'border-[#E6C167]/45 font-bold text-[#FFF8E7]'
                      : 'border-[#00D9F5]/18 text-[#8DB0CB] group-hover:text-[#00D9F5]'
                  }`}
                >
                  {isActive ? (
                    <>
                      <Check
                        aria-hidden="true"
                        className="h-3.5 w-3.5 text-[#E6C167]"
                      />
                      <span>已選取</span>
                    </>
                  ) : (
                    <>
                      <span>點選此任務</span>
                      <ChevronRight
                        aria-hidden="true"
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      />
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Selected Mission Status + Confirm Mission Button */}
      <footer className="flex flex-col items-center justify-center gap-3.5 text-center pb-1">
        <div className="flex min-h-[28px] items-center justify-center">
          {selectedMission ? (
            <p
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm sm:text-base tracking-[0.14em] text-[#FFF8E7]"
            >
              <CheckCircle2
                aria-hidden="true"
                className="h-4 w-4 sm:h-5 sm:w-5 text-[#E6C167] shrink-0"
              />
              <span className="text-[#C7DAEB]">已選取任務</span>
              <span aria-hidden="true" className="text-[#E6C167]/60">
                ／
              </span>
              <span
                className="font-bold tracking-[0.2em] text-[#E6C167] tabular-nums"
                style={{ fontFamily: 'var(--font-tech)' }}
              >
                {selectedMission.code}
              </span>
              <span aria-hidden="true" className="text-[#E6C167]/60">
                ｜
              </span>
              <strong className="font-bold text-[#FFF8E7]">
                {selectedMission.title}
              </strong>
            </p>
          ) : (
            <p className="text-sm sm:text-base tracking-[0.16em] text-[#9AB8D1]">
              請點選上方任務卡片，鎖定挑戰目標
            </p>
          )}
        </div>

        {/* Confirm Mission & Start Challenge Button */}
        <button
          type="button"
          disabled={!isReady}
          onClick={onStartSelectedMission}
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
          <span className="relative z-10 pl-[0.18em]">確認任務・開始挑戰</span>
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
