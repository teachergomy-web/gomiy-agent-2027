import { ChevronRight } from 'lucide-react';

interface HomeScreenProps {
  onStartMission: () => void;
}

export function HomeScreen({ onStartMission }: HomeScreenProps) {
  return (
    <section
      aria-label="遊戲首頁"
      className="animate-hq-enter flex flex-col items-center justify-center text-center px-4 py-8"
    >
      {/* Subtle Architectural Crest Line Above Title */}
      <div
        aria-hidden="true"
        className="mb-6 flex items-center justify-center gap-3 sm:mb-8"
      >
        <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#00D9F5]/75 sm:w-20" />
        <span className="h-1.5 w-6 bg-[#E34250]/90 shadow-[0_0_12px_rgba(227,66,80,0.65)]" />
        <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#00D9F5]/75 sm:w-20" />
      </div>

      {/* Large Main Title */}
      <h1
        className="hq-hero-title font-black tracking-[0.18em] leading-tight select-none text-balance pl-[0.18em]"
        style={{ fontSize: 'clamp(3.25rem, 7.6vw, 6.5rem)' }}
      >
        終極特務
      </h1>

      {/* Secondary Title Directly Below */}
      <div className="mt-4 flex items-center justify-center gap-4 sm:mt-5 sm:gap-6">
        <span
          aria-hidden="true"
          className="hidden h-px w-10 bg-[#00D9F5]/45 sm:block md:w-16"
        />
        <p
          className="font-bold tracking-[0.34em] text-[#F2F7FC] pl-[0.34em] drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)]"
          style={{ fontSize: 'clamp(1.25rem, 2.5vw, 2.1rem)' }}
        >
          最高機密行動
        </p>
        <span
          aria-hidden="true"
          className="hidden h-px w-10 bg-[#00D9F5]/45 sm:block md:w-16"
        />
      </div>

      {/* Decorative English Subtitle (Unboxed Typography) */}
      <p
        className="mt-3 tracking-[0.42em] text-[#00D9F5]/85 pl-[0.42em] select-none"
        style={{
          fontFamily: 'var(--font-tech)',
          fontSize: 'clamp(0.8rem, 1.25vw, 1.05rem)',
        }}
      >
        TOP SECRET OPERATION
      </p>

      {/* Prominent Touch-Friendly START MISSION Button */}
      <div className="mt-12 sm:mt-14 lg:mt-16">
        <button
          type="button"
          onClick={onStartMission}
          className="hq-chamfer group relative inline-flex min-h-[68px] min-w-[270px] sm:min-h-[76px] sm:min-w-[330px] items-center justify-center gap-3 overflow-hidden border-2 border-[#00D9F5] bg-[#102C49]/90 px-12 py-4 text-[#FFF8E7] shadow-[0_0_32px_rgba(0,217,245,0.28),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#153B61] hover:shadow-[0_0_46px_rgba(0,217,245,0.52),inset_0_1px_0_rgba(255,255,255,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8E7] focus-visible:ring-offset-4 focus-visible:ring-offset-[#071426] active:translate-y-0 active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {/* Specular Light Sweep Overlay */}
          <span
            aria-hidden="true"
            className="animate-hq-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#00D9F5]/30 to-transparent"
          />

          {/* Subtle Inner Edge Highlight */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#FFF8E7]/70 to-transparent"
          />

          <span
            className="relative z-10 text-xl sm:text-2xl font-bold tracking-[0.22em] pl-[0.22em] text-white"
            style={{ fontFamily: 'var(--font-tech)' }}
          >
            START MISSION
          </span>

          <ChevronRight
            aria-hidden="true"
            className="relative z-10 h-6 w-6 text-[#00D9F5] transition-transform duration-200 group-hover:translate-x-1.5"
          />
        </button>
      </div>
    </section>
  );
}
