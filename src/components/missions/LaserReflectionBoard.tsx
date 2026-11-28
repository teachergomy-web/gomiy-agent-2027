import { useEffect, useId, useRef, useState } from 'react';
import type {
  BeamDirection,
  LaserLevelDefinition,
  LaserTraceResult,
  MirrorOrientation,
} from '../../utils/laserOptics';

interface LaserReflectionBoardProps {
  level: LaserLevelDefinition;
  orientations: readonly MirrorOrientation[];
  rotationSteps: readonly number[];
  trace: LaserTraceResult;
  onRotateMirror: (mirrorIndex: number) => void;
}

const CELL = 80;
const FRAME_PAD = 12;

const EMITTER_ANGLE: Record<BeamDirection, number> = {
  R: 0,
  D: 90,
  L: 180,
  U: 270,
};

/**
 * Interactive top-down SVG optical bench for MISSION 02｜雷射反射破解.
 *
 * Dynamically measures the live available stage container via ResizeObserver
 * and renders the SVG at exact proportional pixel dimensions matching the
 * grid's aspect ratio (9x9 Basic or 10x14 Advanced), guaranteeing:
 * - Complete visibility inside any browser viewport with zero scrolling
 * - Zero stretching or distortion
 * - Exact 1:1 pointer hit-testing alignment on all mirrors across all screen sizes
 */
export function LaserReflectionBoard({
  level,
  orientations,
  rotationSteps,
  trace,
  onRotateMirror,
}: LaserReflectionBoardProps) {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerSize, setContainerSize] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setContainerSize((prev) => {
        const w = Math.floor(rect.width);
        const h = Math.floor(rect.height);
        if (prev.width === w && prev.height === h) return prev;
        return { width: w, height: h };
      });
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const boardW = level.cols * CELL;
  const boardH = level.rows * CELL;
  const totalViewW = boardW + FRAME_PAD * 2;
  const totalViewH = boardH + FRAME_PAD * 2;
  const aspect = totalViewW / totalViewH;

  // Compute exact largest proportional width & height that fits cleanly inside the live stage box
  let fittedWidth: number | undefined;
  let fittedHeight: number | undefined;
  if (containerSize.width > 0 && containerSize.height > 0) {
    let w = containerSize.width;
    let h = w / aspect;
    if (h > containerSize.height) {
      h = containerSize.height;
      w = h * aspect;
    }
    fittedWidth = Math.max(120, Math.floor(w));
    fittedHeight = Math.max(120, Math.floor(h));
  }

  const hitMirrorSet = new Set(trace.hitMirrorIds);

  const polylinePoints = trace.points
    .map((pt) => `${(pt.x * CELL).toFixed(2)},${(pt.y * CELL).toFixed(2)}`)
    .join(' ');

  const lastPoint = trace.points[trace.points.length - 1];
  const emitterCx = (level.emitter.col + 0.5) * CELL;
  const emitterCy = (level.emitter.row + 0.5) * CELL;
  const targetCx = (level.target.col + 0.5) * CELL;
  const targetCy = (level.target.row + 0.5) * CELL;

  const frameStroke = trace.hitTarget ? '#E6C167' : '#00D9F5';

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full min-h-0 min-w-0 items-center justify-center overflow-hidden"
    >
      <svg
        role="group"
        aria-label="雷射反射破解光學盤面"
        width={fittedWidth}
        height={fittedHeight}
        viewBox={`${-FRAME_PAD} ${-FRAME_PAD} ${totalViewW} ${totalViewH}`}
        preserveAspectRatio="xMidYMid meet"
        className={`block max-h-full max-w-full select-none drop-shadow-[0_0_24px_rgba(0,217,245,0.16)] ${
          fittedWidth === undefined ? 'h-full w-full' : ''
        }`}
        shapeRendering="geometricPrecision"
      >
        <defs>
          {/* Chamber Floor Surface */}
          <radialGradient id={`${uid}-chamber-bg`} cx="50%" cy="50%" r="72%">
            <stop offset="0%" stopColor="#0E2642" />
            <stop offset="58%" stopColor="#091B31" />
            <stop offset="100%" stopColor="#05101F" />
          </radialGradient>

          {/* Armor Obstacle Fill */}
          <linearGradient id={`${uid}-obstacle-fill`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1D3652" />
            <stop offset="50%" stopColor="#102338" />
            <stop offset="100%" stopColor="#091525" />
          </linearGradient>

          {/* Obstacle Diagonal Armor Ribbing */}
          <pattern
            id={`${uid}-obstacle-ribs`}
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="12"
              stroke="#467199"
              strokeOpacity="0.24"
              strokeWidth="2"
            />
          </pattern>

          {/* Mirror Tech-Glass Reflective Blade Gradient */}
          <linearGradient id={`${uid}-mirror-glass`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EBFBFF" />
            <stop offset="35%" stopColor="#7EE9FF" />
            <stop offset="65%" stopColor="#D7F6FF" />
            <stop offset="100%" stopColor="#45BEE0" />
          </linearGradient>

          {/* Mirror Metallic Mount Ring */}
          <linearGradient id={`${uid}-mirror-rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B6991" />
            <stop offset="50%" stopColor="#1B3957" />
            <stop offset="100%" stopColor="#2B5277" />
          </linearGradient>

          {/* Emitter Metallic Body */}
          <linearGradient id={`${uid}-emitter-body`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2E5173" />
            <stop offset="55%" stopColor="#162E47" />
            <stop offset="100%" stopColor="#0D1E32" />
          </linearGradient>

          {/* Target Standby & Ignited Gradients */}
          <radialGradient id={`${uid}-target-idle`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#E6C167" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#9A782E" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#1C2838" stopOpacity="0.88" />
          </radialGradient>

          <radialGradient id={`${uid}-target-lit`} cx="50%" cy="50%" r="58%">
            <stop offset="0%" stopColor="#FFFDF5" stopOpacity="1" />
            <stop offset="35%" stopColor="#FFE189" stopOpacity="0.95" />
            <stop offset="72%" stopColor="#E6B242" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#FF7B2E" stopOpacity="0.15" />
          </radialGradient>

          {/* Reflection Spark Radial Glow */}
          <radialGradient id={`${uid}-spark`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF8EE" stopOpacity="1" />
            <stop offset="40%" stopColor="#FF6B3D" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#FF2A2A" stopOpacity="0" />
          </radialGradient>

          {/* Intense Red-Orange Laser Glow Filter */}
          <filter
            id={`${uid}-laser-glow`}
            x="-30%"
            y="-30%"
            width="160%"
            height="160%"
          >
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Target Victory Radiance Filter */}
          <filter
            id={`${uid}-gold-glow`}
            x="-55%"
            y="-55%"
            width="210%"
            height="210%"
          >
            <feGaussianBlur stdDeviation="6.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Outer Architectural Chamber Housing & Precision Corner Brackets */}
        <rect
          x={-FRAME_PAD + 2}
          y={-FRAME_PAD + 2}
          width={boardW + (FRAME_PAD - 2) * 2}
          height={boardH + (FRAME_PAD - 2) * 2}
          fill="#050E1B"
          stroke={frameStroke}
          strokeOpacity={trace.hitTarget ? '0.95' : '0.45'}
          strokeWidth={trace.hitTarget ? '3.5' : '2.5'}
        />
        <g stroke={frameStroke} strokeWidth="3.5" fill="none">
          <polyline points={`${-FRAME_PAD + 2},16 ${-FRAME_PAD + 2},${-FRAME_PAD + 2} 16,${-FRAME_PAD + 2}`} />
          <polyline points={`${boardW - 16},${-FRAME_PAD + 2} ${boardW + FRAME_PAD - 2},${-FRAME_PAD + 2} ${boardW + FRAME_PAD - 2},16`} />
          <polyline points={`${-FRAME_PAD + 2},${boardH - 16} ${-FRAME_PAD + 2},${boardH + FRAME_PAD - 2} 16,${boardH + FRAME_PAD - 2}`} />
          <polyline points={`${boardW - 16},${boardH + FRAME_PAD - 2} ${boardW + FRAME_PAD - 2},${boardH + FRAME_PAD - 2} ${boardW + FRAME_PAD - 2},${boardH - 16}`} />
        </g>

        {/* Layer 1: Deep Navy Optical Chamber Base */}
        <rect
          x="0"
          y="0"
          width={boardW}
          height={boardH}
          fill={`url(#${uid}-chamber-bg)`}
        />

        {/* Layer 2: Precision Tactical Optical Grid Lines */}
        <g stroke="#2B6799" strokeOpacity="0.24" strokeWidth="1.2">
          {Array.from({ length: level.cols + 1 }).map((_, c) => {
            const x = c * CELL;
            return <line key={`gc-${c}`} x1={x} y1={0} x2={x} y2={boardH} />;
          })}
          {Array.from({ length: level.rows + 1 }).map((_, r) => {
            const y = r * CELL;
            return <line key={`gr-${r}`} x1={0} y1={y} x2={boardW} y2={y} />;
          })}
        </g>

        {/* Subtle Center Calibration Dots for Effortless Long-Range Alignment */}
        <g fill="#4FA7D6" fillOpacity="0.16">
          {Array.from({ length: level.rows }).map((_, r) =>
            Array.from({ length: level.cols }).map((__, c) => (
              <circle
                key={`cal-${r}-${c}`}
                cx={c * CELL + CELL / 2}
                cy={r * CELL + CELL / 2}
                r="1.9"
              />
            )),
          )}
        </g>

        {/* Layer 3: Solid Armored Obstacles */}
        <g>
          {level.obstacles.map((obs, idx) => {
            const x = obs.col * CELL + 6;
            const y = obs.row * CELL + 6;
            const size = CELL - 12;
            return (
              <g key={`obs-${idx}`}>
                <rect
                  x={x}
                  y={y}
                  width={size}
                  height={size}
                  rx="4"
                  fill={`url(#${uid}-obstacle-fill)`}
                  stroke="#3A638D"
                  strokeWidth="2.2"
                />
                <rect
                  x={x + 4}
                  y={y + 4}
                  width={size - 8}
                  height={size - 8}
                  rx="2"
                  fill={`url(#${uid}-obstacle-ribs)`}
                  stroke="#07121F"
                  strokeWidth="1.5"
                />
                {/* Armored corner rivets */}
                <circle cx={x + 9} cy={y + 9} r="2.2" fill="#5D8AB5" />
                <circle cx={x + size - 9} cy={y + 9} r="2.2" fill="#5D8AB5" />
                <circle cx={x + 9} cy={y + size - 9} r="2.2" fill="#5D8AB5" />
                <circle
                  cx={x + size - 9}
                  cy={y + size - 9}
                  r="2.2"
                  fill="#5D8AB5"
                />
                {/* Center steel X-brace */}
                <line
                  x1={x + 18}
                  y1={y + 18}
                  x2={x + size - 18}
                  y2={y + size - 18}
                  stroke="#3E678F"
                  strokeOpacity="0.6"
                  strokeWidth="2"
                />
                <line
                  x1={x + size - 18}
                  y1={y + 18}
                  x2={x + 18}
                  y2={y + size - 18}
                  stroke="#3E678F"
                  strokeOpacity="0.6"
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </g>

        {/* Layer 4: Live Red-Orange Glowing Laser Beam Trajectory */}
        {trace.points.length >= 2 && (
          <g className="pointer-events-none">
            {/* Wide atmospheric crimson-orange glow */}
            <polyline
              points={polylinePoints}
              fill="none"
              stroke="#FF3E24"
              strokeOpacity="0.34"
              strokeWidth="15"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#${uid}-laser-glow)`}
            />
            {/* Primary blazing red-orange optical beam */}
            <polyline
              points={polylinePoints}
              fill="none"
              stroke="#FF3A2D"
              strokeWidth="6.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#${uid}-laser-glow)`}
            />
            {/* Scorching white-orange core filament */}
            <polyline
              points={polylinePoints}
              fill="none"
              stroke="#FFF2E2"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Directional animated photon flow so beam travel direction is unmistakably clear */}
            <polyline
              points={polylinePoints}
              fill="none"
              stroke="#FFD59E"
              strokeOpacity="0.88"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="10 26"
              className="animate-hq-laser-flow"
            />

            {/* Subtle optical bloom at perpendicular beam crossings */}
            {trace.crossingCells.map((cell, idx) => (
              <circle
                key={`cross-${idx}`}
                cx={(cell.col + 0.5) * CELL}
                cy={(cell.row + 0.5) * CELL}
                r="10"
                fill={`url(#${uid}-spark)`}
                opacity="0.55"
              />
            ))}

            {/* Impact spark when beam hits a solid obstacle or emitter housing */}
            {(trace.reason === 'obstacle' || trace.reason === 'emitter') &&
              lastPoint && (
                <circle
                  cx={lastPoint.x * CELL}
                  cy={lastPoint.y * CELL}
                  r="12"
                  fill={`url(#${uid}-spark)`}
                />
              )}
          </g>
        )}

        {/* Layer 5: Laser Emitter Cannon */}
        <g transform={`translate(${emitterCx}, ${emitterCy})`}>
          <rect
            x="-31"
            y="-31"
            width="62"
            height="62"
            rx="8"
            fill={`url(#${uid}-emitter-body)`}
            stroke="#FF5C3D"
            strokeOpacity="0.72"
            strokeWidth="2.2"
          />
          <g transform={`rotate(${EMITTER_ANGLE[level.emitterDir]})`}>
            <rect
              x="6"
              y="-12"
              width="24"
              height="24"
              rx="2"
              fill="#1E3B5A"
              stroke="#8CC0E3"
              strokeWidth="1.6"
            />
            <rect
              x="26"
              y="-7"
              width="6"
              height="14"
              rx="1.5"
              fill="#FF4A2B"
              filter={`url(#${uid}-laser-glow)`}
            />
            <rect x="28" y="-3.5" width="4" height="7" fill="#FFF3E0" />
            <polygon points="-2,-9 11,0 -2,9" fill="#FF6B42" opacity="0.92" />
          </g>
          <circle
            cx="0"
            cy="0"
            r="10"
            fill="#281216"
            stroke="#FF5C3D"
            strokeWidth="2"
          />
          <circle
            cx="0"
            cy="0"
            r="5.5"
            fill="#FF4E2E"
            filter={`url(#${uid}-laser-glow)`}
          />
          <circle cx="0" cy="0" r="2.4" fill="#FFF7EC" />
        </g>

        {/* Layer 6: Designated Optical Target Receptor (終點) */}
        <g transform={`translate(${targetCx}, ${targetCy})`}>
          {trace.hitTarget && (
            <>
              <circle
                cx="0"
                cy="0"
                r="36"
                fill="#E6C167"
                fillOpacity="0.26"
                filter={`url(#${uid}-gold-glow)`}
              />
              <circle
                cx="0"
                cy="0"
                r="31"
                fill="none"
                stroke="#FFF0B8"
                strokeWidth="3"
                className="animate-hq-target-ring origin-[0px_0px]"
              />
            </>
          )}

          <polygon
            points="-22,-31 22,-31 31,-22 31,22 22,31 -22,31 -31,22 -31,-22"
            fill={
              trace.hitTarget
                ? `url(#${uid}-target-lit)`
                : `url(#${uid}-target-idle)`
            }
            stroke={trace.hitTarget ? '#FFF5D1' : '#E6C167'}
            strokeWidth={trace.hitTarget ? '3.2' : '2.4'}
            filter={trace.hitTarget ? `url(#${uid}-gold-glow)` : undefined}
          />

          <circle
            cx="0"
            cy="0"
            r="22"
            fill="none"
            stroke={trace.hitTarget ? '#FFF8E7' : '#E6C167'}
            strokeOpacity={trace.hitTarget ? '0.95' : '0.68'}
            strokeWidth="1.8"
            strokeDasharray={trace.hitTarget ? undefined : '6 4'}
          />

          <g
            stroke={trace.hitTarget ? '#FFF8E7' : '#E6C167'}
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <line x1="0" y1="-29" x2="0" y2="-23" />
            <line x1="0" y1="23" x2="0" y2="29" />
            <line x1="-29" y1="0" x2="-23" y2="0" />
            <line x1="23" y1="0" x2="29" y2="0" />
          </g>

          <text
            x="0"
            y="1"
            textAnchor="middle"
            dominantBaseline="central"
            fill={trace.hitTarget ? '#2A1803' : '#FFF8E7'}
            fontWeight="900"
            fontSize="24"
            fontFamily="var(--font-display)"
          >
            終
          </text>
        </g>

        {/* Layer 7: Interactive Rotatable Optical Mirrors */}
        <g>
          {level.mirrors.map((mirror, index) => {
            const cx = (mirror.col + 0.5) * CELL;
            const cy = (mirror.row + 0.5) * CELL;
            const baseAngle = mirror.initialOrientation === '/' ? 0 : 90;
            const cumulativeDeg = baseAngle + (rotationSteps[index] ?? 0) * 90;
            const currentOrientation =
              orientations[index] ?? mirror.initialOrientation;
            const isLit = hitMirrorSet.has(mirror.id);

            return (
              <g
                key={mirror.id}
                role="button"
                tabIndex={0}
                aria-label={`可旋轉鏡片，目前角度 ${
                  currentOrientation === '/' ? '右斜 45 度' : '左斜 135 度'
                }，點擊旋轉 90 度`}
                onClick={() => onRotateMirror(index)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onRotateMirror(index);
                  }
                }}
                transform={`translate(${cx}, ${cy})`}
                className="group cursor-pointer focus:outline-none"
              >
                {/* Full-cell generous hit target for classroom tablets & touchscreens */}
                <rect
                  x={-CELL / 2}
                  y={-CELL / 2}
                  width={CELL}
                  height={CELL}
                  fill="transparent"
                />

                {/* Interactive hover/focus halo */}
                <circle
                  cx="0"
                  cy="0"
                  r="33"
                  className="fill-[#00D9F5]/[0.06] stroke-[#00D9F5]/30 transition-colors duration-150 group-hover:fill-[#00D9F5]/20 group-hover:stroke-[#00D9F5]/95 group-focus-visible:stroke-[#00D9F5]"
                  strokeWidth="1.5"
                />

                {/* Metallic Rotary Gimbal Base Ring */}
                <circle
                  cx="0"
                  cy="0"
                  r="27"
                  fill="#0C2138"
                  fillOpacity="0.72"
                  stroke={`url(#${uid}-mirror-rim)`}
                  strokeWidth="2.5"
                />

                {/* Four 90-degree cardinal indexing ticks on outer gimbal */}
                <g stroke="#5EA9D1" strokeOpacity="0.55" strokeWidth="1.6">
                  <line x1="0" y1="-27" x2="0" y2="-22" />
                  <line x1="0" y1="22" x2="0" y2="27" />
                  <line x1="-27" y1="0" x2="-22" y2="0" />
                  <line x1="22" y1="0" x2="27" y2="0" />
                </g>

                {/* Rotating Optical Mirror Blade (smooth cumulative 90° clockwise animation around local 0,0) */}
                <g
                  className="origin-[0px_0px] transition-transform duration-200 ease-out"
                  style={{ transform: `rotate(${cumulativeDeg}deg)` }}
                >
                  <line
                    x1="-25"
                    y1="25"
                    x2="25"
                    y2="-25"
                    stroke="#0A1B2E"
                    strokeWidth="13"
                    strokeLinecap="round"
                  />
                  <line
                    x1="-25"
                    y1="25"
                    x2="25"
                    y2="-25"
                    stroke={isLit ? '#9CF3FF' : '#58B9DC'}
                    strokeWidth="10.5"
                    strokeLinecap="round"
                  />
                  <line
                    x1="-24"
                    y1="24"
                    x2="24"
                    y2="-24"
                    stroke={`url(#${uid}-mirror-glass)`}
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <line
                    x1="-21"
                    y1="21"
                    x2="21"
                    y2="-21"
                    stroke="#FFFFFF"
                    strokeOpacity="0.92"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="-24"
                    cy="24"
                    r="3.8"
                    fill="#163554"
                    stroke="#8ADDF5"
                    strokeWidth="1.4"
                  />
                  <circle
                    cx="24"
                    cy="-24"
                    r="3.8"
                    fill="#163554"
                    stroke="#8ADDF5"
                    strokeWidth="1.4"
                  />
                  <circle
                    cx="0"
                    cy="0"
                    r="4.2"
                    fill="#0E253D"
                    stroke="#A6E9FA"
                    strokeWidth="1.5"
                  />
                </g>

                {/* Live laser reflection flare when beam hits this mirror */}
                {isLit && (
                  <circle
                    cx="0"
                    cy="0"
                    r="12"
                    fill={`url(#${uid}-spark)`}
                    className="pointer-events-none"
                  />
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}
