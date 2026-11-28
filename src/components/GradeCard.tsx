import { Check, ShieldCheck } from 'lucide-react';
import type { GradeOption } from '../types/game';
import { RankInsignia } from './RankInsignia';

interface GradeCardProps {
  option: GradeOption;
  isSelected: boolean;
  onSelect: (gradeId: GradeOption['id']) => void;
}

export function GradeCard({ option, isSelected, onSelect }: GradeCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(option.id)}
      aria-pressed={isSelected}
      className={`group relative flex min-h-[235px] sm:min-h-[265px] lg:min-h-[296px] w-full flex-col items-center justify-between overflow-hidden px-6 py-7 sm:px-7 sm:py-8 text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D9F5] focus-visible:ring-offset-4 focus-visible:ring-offset-[#071426] active:scale-[0.985] cursor-pointer ${
        isSelected
          ? 'hq-metallic-selected -translate-y-1 border-2 border-[#E6C167] shadow-[0_0_38px_rgba(230,193,103,0.34),inset_0_1px_0_rgba(255,248,231,0.4)]'
          : 'hq-metallic-surface border border-[#00D9F5]/30 shadow-[0_12px_32px_rgba(4,12,24,0.55)] hover:-translate-y-1 hover:border-[#00D9F5]/80 hover:shadow-[0_0_28px_rgba(0,217,245,0.22)]'
      }`}
    >
      {/* Precision Tactical Corner Marks */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 border-l-2 border-t-2 transition-colors duration-200 ${
          isSelected
            ? 'border-[#FFF8E7]'
            : 'border-[#00D9F5]/45 group-hover:border-[#00D9F5]'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 border-r-2 border-t-2 transition-colors duration-200 ${
          isSelected
            ? 'border-[#FFF8E7]'
            : 'border-[#00D9F5]/45 group-hover:border-[#00D9F5]'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 border-b-2 border-l-2 transition-colors duration-200 ${
          isSelected
            ? 'border-[#E6C167]'
            : 'border-[#00D9F5]/35 group-hover:border-[#00D9F5]'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 border-b-2 border-r-2 transition-colors duration-200 ${
          isSelected
            ? 'border-[#E6C167]'
            : 'border-[#00D9F5]/35 group-hover:border-[#00D9F5]'
        }`}
      />

      {/* Top Luminous Accent Hairline */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-10 top-0 h-[2px] transition-opacity duration-200 ${
          isSelected
            ? 'bg-gradient-to-r from-transparent via-[#FFF8E7] to-transparent opacity-100'
            : 'bg-gradient-to-r from-transparent via-[#00D9F5]/75 to-transparent opacity-0 group-hover:opacity-100'
        }`}
      />

      {/* Top Section: Geometric Spy Rank Insignia */}
      <div className="flex flex-col items-center">
        <RankInsignia tier={option.rankTier} selected={isSelected} />
      </div>

      {/* Middle Section: Primary Agent Tier Title (No Grade Span Labels) */}
      <div className="my-4 flex flex-col items-center">
        <h3
          className={`text-3xl sm:text-4xl font-black tracking-[0.16em] pl-[0.16em] transition-colors duration-200 ${
            isSelected ? 'text-[#FFF8E7]' : 'text-[#F2F7FC] group-hover:text-white'
          }`}
        >
          {option.label}
        </h3>
      </div>

      {/* Bottom Section: Gold Clearance Mark when Selected / Quiet Code when Unselected */}
      <div
        className={`w-full border-t pt-4 transition-colors duration-200 ${
          isSelected ? 'border-[#E6C167]/45' : 'border-[#00D9F5]/18'
        }`}
      >
        {isSelected ? (
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-center justify-center gap-2 text-xs sm:text-sm text-[#E6C167]">
              <ShieldCheck
                aria-hidden="true"
                className="h-4 w-4 text-[#E6C167] shrink-0"
              />
              <span
                className="font-semibold tracking-[0.2em] tabular-nums"
                style={{ fontFamily: 'var(--font-tech)' }}
              >
                {option.englishCode}
              </span>
              <span aria-hidden="true" className="text-[#E6C167]/50">
                ·
              </span>
              <span className="inline-flex items-center gap-1 font-bold tracking-[0.12em] text-[#FFF8E7]">
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-[#E6C167]" />
                已選取
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <span
              className="text-xs sm:text-sm font-semibold tracking-[0.24em] text-[#7FB0D1] group-hover:text-[#00D9F5] transition-colors duration-200 tabular-nums"
              style={{ fontFamily: 'var(--font-tech)' }}
            >
              {option.englishCode}
            </span>
          </div>
        )}
      </div>
    </button>
  );
}
