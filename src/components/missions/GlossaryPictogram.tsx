import type { BasicPictogramId } from '../../config/mission04Data';
import type { GradeLevel } from '../../types/game';

interface GlossaryPictogramProps {
  id: BasicPictogramId;
  className?: string;
}

export type BasicBoardWordId =
  | 'BLACK'
  | 'BLUE'
  | 'BOOK'
  | 'BOX'
  | 'CLOCK'
  | 'GOLD'
  | 'IN'
  | 'KEY'
  | 'RED'
  | 'ROOM'
  | 'TABLE';

export interface BasicIntelNoteEntry {
  word: BasicBoardWordId;
  zh: string;
  zhColor: string;
  underlineColor: string;
  underlineVariant: 0 | 1 | 2 | 3;
  tiltDeg: number;
}

export interface AdvancedIntelNoteEntry {
  word: string;
  zh: string;
  zhColor: string;
  underlineColor: string;
  underlineVariant: 0 | 1 | 2 | 3;
  tiltDeg: number;
  circled?: boolean;
}

/**
 * MISSION 04 Basic Tier Vocabulary Notes — exactly 11 words in strict A–Z order.
 * Shared across all questions without switching per question.
 */
export const MISSION_04_BASIC_BOARD_ENTRIES: readonly BasicIntelNoteEntry[] = [
  {
    word: 'BLACK',
    zh: '黑色',
    zhColor: '#27272A',
    underlineColor: '#3F3F46',
    underlineVariant: 0,
    tiltDeg: -0.45,
  },
  {
    word: 'BLUE',
    zh: '藍色',
    zhColor: '#1C4E9C',
    underlineColor: '#235A8C',
    underlineVariant: 1,
    tiltDeg: 0.35,
  },
  {
    word: 'BOOK',
    zh: '書本',
    zhColor: '#22457A',
    underlineColor: '#6C2B63',
    underlineVariant: 2,
    tiltDeg: -0.35,
  },
  {
    word: 'BOX',
    zh: '箱子',
    zhColor: '#7A3E18',
    underlineColor: '#8B4A1E',
    underlineVariant: 3,
    tiltDeg: 0.4,
  },
  {
    word: 'CLOCK',
    zh: '時鐘',
    zhColor: '#1E5266',
    underlineColor: '#24586B',
    underlineVariant: 0,
    tiltDeg: -0.4,
  },
  {
    word: 'GOLD',
    zh: '金色',
    zhColor: '#8A5208',
    underlineColor: '#A16207',
    underlineVariant: 1,
    tiltDeg: 0.35,
  },
  {
    word: 'IN',
    zh: '裡面',
    zhColor: '#21543D',
    underlineColor: '#256046',
    underlineVariant: 2,
    tiltDeg: -0.4,
  },
  {
    word: 'KEY',
    zh: '鑰匙',
    zhColor: '#7C4D0E',
    underlineColor: '#6C2B63',
    underlineVariant: 3,
    tiltDeg: 0.4,
  },
  {
    word: 'RED',
    zh: '紅色',
    zhColor: '#A61E24',
    underlineColor: '#9E2430',
    underlineVariant: 0,
    tiltDeg: -0.35,
  },
  {
    word: 'ROOM',
    zh: '房間',
    zhColor: '#2C3E7A',
    underlineColor: '#3B4B85',
    underlineVariant: 1,
    tiltDeg: 0.4,
  },
  {
    word: 'TABLE',
    zh: '桌子',
    zhColor: '#783B17',
    underlineColor: '#8A491E',
    underlineVariant: 2,
    tiltDeg: -0.35,
  },
] as const;

/**
 * MISSION 04 Advanced Tier Vocabulary Notes — exactly 11 words in strict A–Z order.
 * Text-only handwritten notebook style (strictly ZERO illustrations).
 */
export const MISSION_04_ADVANCED_BOARD_ENTRIES: readonly AdvancedIntelNoteEntry[] = [
  {
    word: 'BAG',
    zh: '包包',
    zhColor: '#4A2B6B',
    underlineColor: '#6C2B63',
    underlineVariant: 0,
    tiltDeg: -0.4,
  },
  {
    word: 'BLACK',
    zh: '黑色',
    zhColor: '#27272A',
    underlineColor: '#3F3F46',
    underlineVariant: 1,
    tiltDeg: 0.35,
  },
  {
    word: 'BOX',
    zh: '箱子',
    zhColor: '#7A3E18',
    underlineColor: '#8B4A1E',
    underlineVariant: 2,
    tiltDeg: -0.35,
  },
  {
    word: 'COINS',
    zh: '硬幣',
    zhColor: '#854D0E',
    underlineColor: '#9B5816',
    underlineVariant: 3,
    tiltDeg: 0.4,
  },
  {
    word: 'CRATE',
    zh: '木箱',
    zhColor: '#7C3E18',
    underlineColor: '#6C2B63',
    underlineVariant: 0,
    tiltDeg: -0.4,
  },
  {
    word: 'DESK',
    zh: '書桌',
    zhColor: '#22457A',
    underlineColor: '#235A8C',
    underlineVariant: 1,
    tiltDeg: 0.35,
  },
  {
    word: 'GOLD',
    zh: '金色',
    zhColor: '#8A5208',
    underlineColor: '#A16207',
    underlineVariant: 2,
    tiltDeg: -0.4,
  },
  {
    word: 'GREEN',
    zh: '綠色',
    zhColor: '#1E5B37',
    underlineColor: '#236640',
    underlineVariant: 3,
    tiltDeg: 0.4,
  },
  {
    word: 'IN',
    zh: '裡面',
    zhColor: '#1D4E89',
    underlineColor: '#2A5B8C',
    underlineVariant: 0,
    tiltDeg: -0.35,
    circled: true,
  },
  {
    word: 'KNIFE',
    zh: '刀子',
    zhColor: '#8F242C',
    underlineColor: '#9B2935',
    underlineVariant: 1,
    tiltDeg: 0.4,
  },
  {
    word: 'UNDER',
    zh: '下方',
    zhColor: '#1E5266',
    underlineColor: '#24586B',
    underlineVariant: 2,
    tiltDeg: -0.35,
    circled: true,
  },
] as const;

/**
 * Flowing colored marker underline inspired by hand-written student notes.
 */
function HandDrawnUnderline({
  color,
  variant,
}: {
  color: string;
  variant: 0 | 1 | 2 | 3;
}) {
  const paths: Record<0 | 1 | 2 | 3, string> = {
    0: 'M 4 10.5 C 48 5.2, 114 12.2, 168 7.8 C 194 6.0, 212 7.2, 234 5.6',
    1: 'M 5 8.8 C 56 12.6, 122 5.4, 178 9.2 C 202 10.4, 218 8.2, 235 6.8',
    2: 'M 4 9.6 C 44 6.4, 96 7.4, 148 10.4 C 186 12.2, 214 8.0, 234 6.4',
    3: 'M 6 10.8 C 62 7.4, 124 6.2, 182 9.8 C 206 11.0, 222 8.4, 235 6.8',
  };

  return (
    <svg
      viewBox="0 0 240 16"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none block h-[0.54cqw] w-full overflow-visible"
    >
      <path
        d={paths[variant]}
        fill="none"
        stroke={color}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
      <path
        d={paths[variant]}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.45"
        transform="translate(1.2, 1.4)"
      />
    </svg>
  );
}

/**
 * Hand-sketched pen & colored-pencil notebook doodles for all 11 Basic words.
 * Organic student-sketch linework with colored-pencil hatching strokes.
 */
export function HandDrawnWordSketch({
  id,
  className = 'h-full w-full',
}: {
  id: BasicBoardWordId;
  className?: string;
}) {
  switch (id) {
    case 'BLACK':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          {/* Hand-scribbled charcoal-black colored-pencil swatch */}
          <path
            d="M14 21 C17 11, 46 10, 51 19 C56 27, 51 40, 38 42 C24 44, 11 38, 14 21 Z"
            fill="#18181B"
            fillOpacity="0.34"
          />
          <path
            d="M15 23 L25 13 L16 30 L34 12 L20 37 L43 14 L26 40 L49 18 L34 41 L51 25 L42 40"
            stroke="#18181B"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.92"
          />
          <path
            d="M18 20 L30 14 L19 32 L39 15 L24 38 L47 20 L35 39"
            stroke="#3F3F46"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.68"
          />
          <path
            d="M13.5 22 C17 11.5, 46 10, 51 19 C56.5 27.5, 50.5 40.5, 37.5 42.5 C23 44.5, 10.5 38, 13.5 22 Z"
            stroke="#09090B"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'BLUE':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          {/* Hand-colored cobalt blue crayon/colored-pencil scribble patch */}
          <path
            d="M14 20 C17 11, 45 9, 51 18 C56 26, 52 40, 39 42 C24 44, 11 39, 12 27 Z"
            fill="#2563EB"
            fillOpacity="0.32"
          />
          <path
            d="M15 22 L24 13 L16 29 L33 12 L19 36 L42 13 L25 40 L49 17 L33 41 L51 24 L42 40"
            stroke="#1D4ED8"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.88"
          />
          <path
            d="M18 19 L29 14 L18 32 L38 14 L23 38 L47 19 L34 39"
            stroke="#3B82F6"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.72"
          />
          <path
            d="M13 22 C16 11.5, 45 9.5, 51 18.5 C56.5 27, 51 40.5, 37.5 42.5 C23 44.5, 10.5 38.5, 13 22 Z"
            stroke="#1E293B"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'BOOK':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          {/* Slightly tilted hand-sketched hardcover book with pages & bookmark */}
          <path
            d="M16 10 L46 8 L48 39 L18 42 Z"
            fill="#3B82F6"
            fillOpacity="0.58"
          />
          {/* Colored-pencil cover hatching */}
          <path
            d="M21 15 L41 13 M22 22 L43 20 M23 30 L42 28"
            stroke="#1D4ED8"
            strokeWidth="2"
            strokeLinecap="round"
            strokeOpacity="0.58"
          />
          {/* Book spine strip */}
          <path
            d="M15.5 10.5 L22 10 L24 41.5 L17.5 42 Z"
            fill="#1E3A8A"
            fillOpacity="0.62"
          />
          {/* Cream page thickness at bottom */}
          <path
            d="M18 42 L48 39 L47 44.5 L18.5 47 Z"
            fill="#FFFDF5"
            fillOpacity="0.92"
            stroke="#241C16"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Cover title rectangle & bookmark */}
          <path
            d="M27 16.5 L42 15.5 L42.5 22 L27.5 23 Z"
            fill="#FEF3C7"
            fillOpacity="0.9"
            stroke="#241C16"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M36 42.5 L36.5 50 L39.5 47.5 L42.5 50 L42 42"
            fill="#DC2626"
            fillOpacity="0.82"
            stroke="#241C16"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Sketchy ink outline */}
          <path
            d="M15.5 10.5 L46.2 8.2 L48.2 39.2 L18 42.2 Z M22 10.2 L24 41.4"
            stroke="#241C16"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'BOX':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          <path d="M14 19 L32 27 L32 45 L14 37 Z" fill="#C88B47" fillOpacity="0.72" />
          <path d="M32 27 L50 19 L50 37 L32 45 Z" fill="#A66B2C" fillOpacity="0.72" />
          <path d="M14 19 L32 11 L50 19 L32 27 Z" fill="#E3B372" fillOpacity="0.78" />
          <path
            d="M17 24 L27 32 M17 31 L29 40 M36 31 L47 24 M36 39 L47 32"
            stroke="#7C4716"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
          <path
            d="M14 19.5 L31.8 27.2 L50 19.2 M14 19.5 L14.4 37.2 L32 45.2 L49.8 36.8 L50 19.2 M31.8 27.2 L32 45.2"
            stroke="#241C16"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14 19.5 L8.5 14 L26 7.5 L32 12 M50 19.2 L55.5 13.8 L38 7.5 L32 12"
            stroke="#241C16"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M23 15 L40 22.5"
            stroke="#6B3D14"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeDasharray="3.5 2.5"
          />
        </svg>
      );

    case 'CLOCK':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          {/* Vintage alarm clock top bells & tiny feet */}
          <path
            d="M17 14 C14 9, 21 5, 25 9.5 M47 14 C50 9, 43 5, 39 9.5"
            fill="#F59E0B"
            fillOpacity="0.62"
            stroke="#241C16"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M21 43 L17.5 47.5 M43 43 L46.5 47.5"
            stroke="#241C16"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Colored-pencil rim + bright cream clock face */}
          <circle
            cx="32"
            cy="27.5"
            r="17"
            fill="#38BDF8"
            fillOpacity="0.52"
            stroke="#241C16"
            strokeWidth="2.3"
          />
          <circle
            cx="32"
            cy="27.5"
            r="13.2"
            fill="#FFFDF5"
            fillOpacity="0.94"
            stroke="#241C16"
            strokeWidth="1.6"
          />
          {/* 12 / 3 / 6 / 9 hand-inked ticks */}
          <path
            d="M32 16.5 L32 19 M32 36 L32 38.5 M21 27.5 L23.5 27.5 M40.5 27.5 L43 27.5"
            stroke="#334155"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Clock hands pointing cleanly at 3:00 */}
          <path
            d="M32 27.5 L32 19.2 M32 27.5 L39.2 27.5"
            stroke="#1E293B"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="32" cy="27.5" r="2" fill="#DC2626" />
        </svg>
      );

    case 'GOLD':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          <path
            d="M7 42 L12 31 L29 31 L33 42 Z"
            fill="#F59E0B"
            fillOpacity="0.72"
            stroke="#241C16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M31 42 L35 31 L52 31 L57 42 Z"
            fill="#EAB308"
            fillOpacity="0.74"
            stroke="#241C16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M18.5 31 L23.5 19.5 L40.5 19.5 L45.5 31 Z"
            fill="#FDE047"
            fillOpacity="0.82"
            stroke="#241C16"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M24 22 L21 29 M31 22 L28 29 M38 22 L35 29 M14 33 L11 40 M23 33 L20 40 M38 33 L35 40 M47 33 L44 40"
            stroke="#B45309"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.68"
          />
          <path
            d="M32 5 L32 14 M27.5 9.5 L36.5 9.5 M14 14 L14 20 M11 17 L17 17 M50 13 L50 19 M47 16 L53 16"
            stroke="#A16207"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'IN':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          {/* Open U-box with warm kraft pencil fill */}
          <path
            d="M14 25 L50 25 L48 45 L16 45 Z"
            fill="#D49B54"
            fillOpacity="0.45"
          />
          <path
            d="M14 24.5 L15.5 45 L48.5 45 L50 24.5"
            stroke="#241C16"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Vivid red sketched ball clearly INSIDE the box */}
          <circle
            cx="32"
            cy="35.5"
            r="7"
            fill="#EF4444"
            fillOpacity="0.72"
            stroke="#241C16"
            strokeWidth="2.1"
          />
          <path
            d="M28 33 L33 38 M31 31 L36 36"
            stroke="#991B1B"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
          {/* Hand-drawn red/cobalt downward arrow pointing INSIDE */}
          <path
            d="M32 5.5 L32 23 M25.5 16.5 L32 23.5 L38.5 16.5"
            stroke="#1D4ED8"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'KEY':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          <g transform="rotate(-14 32 26)">
            <circle
              cx="19"
              cy="26"
              r="10.5"
              fill="#F59E0B"
              fillOpacity="0.56"
              stroke="#241C16"
              strokeWidth="2.3"
            />
            <circle
              cx="17.5"
              cy="26"
              r="4.2"
              fill="#F6D99F"
              stroke="#241C16"
              strokeWidth="2"
            />
            <path
              d="M29.5 23.6 L55 23.6 L55 28.4 L51 28.4 L51 35.5 L46.5 35.5 L46.5 28.4 L42.5 28.4 L42.5 33.8 L38.2 33.8 L38.2 28.4 L29.5 28.4 Z"
              fill="#EAB308"
              fillOpacity="0.7"
              stroke="#241C16"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M32 26 L52 26 M12 20 L25 32"
              stroke="#92400E"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.65"
            />
          </g>
        </svg>
      );

    case 'RED':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          <path
            d="M14 21 C18 11, 46 10, 51 19 C56 27, 51 40, 38 42 C24 44, 11 38, 14 21 Z"
            fill="#DC2626"
            fillOpacity="0.32"
          />
          <path
            d="M15 23 L25 13 L16 30 L34 12 L20 37 L43 14 L26 40 L49 18 L34 41 L51 25 L42 40"
            stroke="#DC2626"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.88"
          />
          <path
            d="M18 20 L30 14 L19 32 L39 15 L24 38 L47 20 L35 39"
            stroke="#EF4444"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.72"
          />
          <path
            d="M13.5 22 C17 11.5, 46 10, 51 19 C56.5 27.5, 50.5 40.5, 37.5 42.5 C23 44.5, 10.5 38, 13.5 22 Z"
            stroke="#2A1618"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'ROOM':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          {/* Interior room perspective: left wall, right wall, wood floor */}
          <path d="M10 10 L32 16 L32 37 L10 43 Z" fill="#93C5FD" fillOpacity="0.45" />
          <path d="M54 10 L32 16 L32 37 L54 43 Z" fill="#BFDBFE" fillOpacity="0.42" />
          <path d="M10 43 L32 37 L54 43 L32 48 Z" fill="#C98A42" fillOpacity="0.58" />
          {/* Sketched window on left wall */}
          <path
            d="M14.5 18 L25.5 20.5 L25.5 30.5 L14.5 30 Z"
            fill="#FFFDF5"
            fillOpacity="0.88"
            stroke="#241C16"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M20 19.2 L20 30.2 M14.5 24.5 L25.5 25.5"
            stroke="#241C16"
            strokeWidth="1.5"
          />
          {/* Sketched door on right wall with knob */}
          <path
            d="M39 22 L48.5 19.8 L48.5 41 L39 38.6 Z"
            fill="#B47233"
            fillOpacity="0.72"
            stroke="#241C16"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <circle cx="46" cy="31" r="1.4" fill="#241C16" />
          {/* Room corner & floor lines */}
          <path
            d="M10 10 L32 16 L54 10 M10 10 L10 43 L32 37 L54 43 L54 10 M32 16 L32 37"
            stroke="#241C16"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'TABLE':
      return (
        <svg viewBox="0 0 64 52" className={className} fill="none" aria-hidden="true">
          {/* Wooden tabletop with slight perspective & warm brown pencil shading */}
          <path
            d="M11 16 L53 16 L58 24 L6 24 Z"
            fill="#C98743"
            fillOpacity="0.76"
            stroke="#241C16"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M6 24 L58 24 L58 28 L6 28 Z"
            fill="#9E6227"
            fillOpacity="0.78"
            stroke="#241C16"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Wood grain colored-pencil strokes */}
          <path
            d="M16 20 L46 20 M21 18.2 L38 18.2"
            stroke="#783B17"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeOpacity="0.62"
          />
          {/* 4 sturdy sketched table legs (front two longer, back two shorter) */}
          <path
            d="M11 28 L10.5 46 M53 28 L53.5 46 M19 28 L19 40.5 M45 28 L45 40.5"
            stroke="#241C16"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

/**
 * MISSION 04 Right-Wall Handwritten Intelligence Vocabulary Board.
 * Renders cleanly inside the warm parchment inner frame with NO board header,
 * maximizing space for all 11 alphabetical vocabulary entries.
 */
export function Mission04IntelBoard({
  difficulty,
}: {
  difficulty: GradeLevel;
}) {
  const isBasic = difficulty === 'basic';

  // Split 11 entries cleanly: 6 in left column (1–6), 5 in right column (7–11)
  const basicLeft = MISSION_04_BASIC_BOARD_ENTRIES.slice(0, 6);
  const basicRight = MISSION_04_BASIC_BOARD_ENTRIES.slice(6, 11);

  const advLeft = MISSION_04_ADVANCED_BOARD_ENTRIES.slice(0, 6);
  const advRight = MISSION_04_ADVANCED_BOARD_ENTRIES.slice(6, 11);

  return (
    <aside
      aria-label={
        isBasic
          ? '初階特務英文單字情報筆記（11 個單字）'
          : '進階特務英文單字情報筆記（11 個單字）'
      }
      className="pointer-events-none absolute z-10 flex flex-col select-none"
      style={{
        left: '55.6%',
        top: '15.8%',
        width: '38.4%',
        height: '41.2%',
        padding: '0.7cqw 1.25cqw 0.65cqw 1.3cqw',
        mixBlendMode: 'multiply',
      }}
    >
      {isBasic ? (
        <div className="relative grid h-full w-full grid-cols-2 gap-x-[1.3cqw]">
          {/* Faint hand-drawn vertical center notebook crease line */}
          <svg
            viewBox="0 0 10 400"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[0.25cqw] left-1/2 top-[0.2cqw] w-[0.4cqw] -translate-x-1/2"
          >
            <path
              d="M 5 4 C 3.5 110, 6.8 245, 4.6 396"
              fill="none"
              stroke="#6B4E2E"
              strokeWidth="1.6"
              strokeDasharray="6 7"
              strokeOpacity="0.34"
            />
          </svg>

          {[basicLeft, basicRight].map((colEntries, colIdx) => (
            <ol
              key={colIdx}
              className="grid h-full grid-rows-6 gap-y-[0.08cqw]"
            >
              {colEntries.map((entry) => (
                <li
                  key={entry.word}
                  className="flex flex-col justify-center"
                  style={{ transform: `rotate(${entry.tiltDeg}deg)` }}
                >
                  <div className="flex items-center justify-between gap-[0.3cqw] px-[0.12cqw]">
                    {/* Left: Primary handwritten English + colored-pen Chinese right beside */}
                    <div className="flex min-w-0 items-baseline gap-[0.42cqw]">
                      <span
                        className="font-bold leading-none tracking-[0.03em] text-[#1A1613] whitespace-nowrap"
                        style={{
                          fontFamily: 'var(--font-hand-en)',
                          fontSize: '1.98cqw',
                        }}
                      >
                        {entry.word}
                      </span>
                      <span
                        className="font-bold leading-none whitespace-nowrap"
                        style={{
                          fontFamily: 'var(--font-hand-zh)',
                          fontSize: '1.18cqw',
                          color: entry.zhColor,
                        }}
                      >
                        {entry.zh}
                      </span>
                    </div>

                    {/* Right: Organic hand-sketched colored-pencil doodle */}
                    <div className="h-[2.55cqw] w-[3.05cqw] shrink-0">
                      <HandDrawnWordSketch id={entry.word} />
                    </div>
                  </div>

                  {/* Flowing colored marker underline */}
                  <div className="-mt-[0.14cqw] pr-[0.25cqw]">
                    <HandDrawnUnderline
                      color={entry.underlineColor}
                      variant={entry.underlineVariant}
                    />
                  </div>
                </li>
              ))}
            </ol>
          ))}
        </div>
      ) : (
        <div className="relative grid h-full w-full grid-cols-2 gap-x-[1.5cqw]">
          {/* Faint hand-drawn vertical center notebook crease line */}
          <svg
            viewBox="0 0 10 400"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[0.25cqw] left-1/2 top-[0.2cqw] w-[0.4cqw] -translate-x-1/2"
          >
            <path
              d="M 5 4 C 6.6 120, 3.6 250, 5.2 396"
              fill="none"
              stroke="#6B4E2E"
              strokeWidth="1.6"
              strokeDasharray="6 7"
              strokeOpacity="0.34"
            />
          </svg>

          {[advLeft, advRight].map((colEntries, colIdx) => (
            <ol
              key={colIdx}
              className="grid h-full grid-rows-6 gap-y-[0.08cqw]"
            >
              {colEntries.map((entry) => (
                <li
                  key={entry.word}
                  className="flex flex-col justify-center"
                  style={{ transform: `rotate(${entry.tiltDeg}deg)` }}
                >
                  <div className="flex items-baseline gap-[0.6cqw] px-[0.25cqw] pb-[0.06cqw]">
                    {/* Primary handwritten English word */}
                    <div className="relative inline-flex items-baseline">
                      {entry.circled && (
                        <svg
                          viewBox="0 0 140 52"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-x-[0.42cqw] -inset-y-[0.14cqw] h-[calc(100%+0.28cqw)] w-[calc(100%+0.84cqw)] overflow-visible"
                        >
                          <path
                            d="M18 9 C52 2, 118 4, 132 22 C139 36, 108 48, 66 47 C22 46, 3 36, 8 20 C11 11, 24 7, 40 6"
                            fill="none"
                            stroke="#A62A2A"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeOpacity="0.6"
                          />
                        </svg>
                      )}
                      <span
                        className="relative font-bold leading-none tracking-[0.035em] text-[#1A1613] whitespace-nowrap"
                        style={{
                          fontFamily: 'var(--font-hand-en)',
                          fontSize: '2.18cqw',
                        }}
                      >
                        {entry.word}
                      </span>
                    </div>

                    {/* Handwritten Chinese translation right beside English */}
                    <span
                      className="font-bold leading-none whitespace-nowrap"
                      style={{
                        fontFamily: 'var(--font-hand-zh)',
                        fontSize: '1.34cqw',
                        color: entry.zhColor,
                      }}
                    >
                      {entry.zh}
                    </span>
                  </div>

                  {/* Flowing colored marker underline */}
                  <div className="pr-[0.25cqw]">
                    <HandDrawnUnderline
                      color={entry.underlineColor}
                      variant={entry.underlineVariant}
                    />
                  </div>
                </li>
              ))}
            </ol>
          ))}
        </div>
      )}
    </aside>
  );
}

/**
 * Legacy pictogram helper preserved for compatibility with existing MISSION 04 assets.
 */
export function GlossaryPictogram({
  id,
  className = 'h-10 w-10',
}: GlossaryPictogramProps) {
  switch (id) {
    case 'BLACK':
    case 'BLUE':
    case 'BOOK':
    case 'BOX':
    case 'CLOCK':
    case 'GOLD':
    case 'IN':
    case 'KEY':
    case 'RED':
    case 'ROOM':
    case 'TABLE':
      return <HandDrawnWordSketch id={id} className={className} />;
    default:
      return null;
  }
}
