interface RankInsigniaProps {
  tier: 1 | 2 | 3;
  selected: boolean;
}

/**
 * Clean geometric spy agency clearance insignia for each grade tier.
 * Avoids cartoon iconography; shifts seamlessly from cyan/steel to warm gold on selection.
 */
export function RankInsignia({ tier, selected }: RankInsigniaProps) {
  const primaryStroke = selected ? '#E6C167' : '#00D9F5';
  const accentFill = selected ? '#FFF8E7' : '#B8E9F7';

  return (
    <svg
      viewBox="0 0 64 64"
      className={`h-14 w-14 sm:h-16 sm:w-16 transition-transform duration-200 ${
        selected ? 'scale-105' : ''
      }`}
      fill="none"
      aria-hidden="true"
    >
      {/* Outer Hexagonal Intelligence Shield */}
      <polygon
        points="32,4 56,17 56,47 32,60 8,47 8,17"
        stroke={primaryStroke}
        strokeWidth={selected ? '2' : '1.5'}
        strokeOpacity={selected ? '0.95' : '0.65'}
        fill={selected ? 'rgba(230, 193, 103, 0.12)' : 'rgba(0, 217, 245, 0.06)'}
      />

      {/* Inner Precision Frame */}
      <polygon
        points="32,10 50,20 50,44 32,54 14,44 14,20"
        stroke={primaryStroke}
        strokeWidth="0.9"
        strokeOpacity={selected ? '0.55' : '0.3'}
      />

      {/* Tier-specific Chevron / Emblem Geometry */}
      {tier === 1 && (
        <path
          d="M22 36L32 25L42 36"
          stroke={accentFill}
          strokeWidth="2.8"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      )}

      {tier === 2 && (
        <>
          <path
            d="M22 31L32 21L42 31"
            stroke={accentFill}
            strokeWidth="2.6"
            strokeLinecap="square"
          />
          <path
            d="M22 41L32 31L42 41"
            stroke={primaryStroke}
            strokeWidth="2.6"
            strokeLinecap="square"
          />
        </>
      )}

      {tier === 3 && (
        <>
          <path
            d="M22 28L32 19L42 28"
            stroke={accentFill}
            strokeWidth="2.5"
            strokeLinecap="square"
          />
          <path
            d="M22 36.5L32 27.5L42 36.5"
            stroke={accentFill}
            strokeWidth="2.5"
            strokeLinecap="square"
          />
          <path
            d="M22 45L32 36L42 45"
            stroke={primaryStroke}
            strokeWidth="2.5"
            strokeLinecap="square"
          />
        </>
      )}
    </svg>
  );
}
