import {
  type LaserLevelDefinition,
  validateLaserLevelStructure,
} from '../utils/laserOptics';
import type { GradeLevel } from '../types/game';

/**
 * MISSION 02｜雷射反射破解 — Upgraded 6-Map Optical Level Registry
 *
 * - Basic (初階特務): Elevated to the former Advanced standard — 3 distinct 9x9
 *   optical chambers, each with 10 rotatable mirrors, 7 solid armor obstacles,
 *   7 required consecutive reflections, multiple perpendicular beam crossings,
 *   and 5 flips from initial state.
 * - Advanced (進階特務): Next-tier wide rectangular 10x14 optical chambers —
 *   3 distinct maps, each with 16 rotatable mirrors, 11 solid armor obstacles,
 *   10 required consecutive reflections, rich beam self-crossings, 7 flips from
 *   initial state, and 3 distinct deceptive near-miss branches blocked by solid
 *   armor obstacles directly adjacent to the target.
 *
 * Every map is verified programmatically via real ray-tracing.
 * No fixed answer key is ever used at runtime to determine success.
 */

const BASIC_LEVELS: readonly LaserLevelDefinition[] = [
  // Basic Map 1 (9x9): Emitter shoots RIGHT -> figure-8 optical weave with 4 perpendicular crossings (7 reflections)
  {
    id: 'basic-map-1',
    difficulty: 'basic',
    rows: 9,
    cols: 9,
    emitter: { row: 4, col: 0 },
    emitterDir: 'R',
    target: { row: 6, col: 1 },
    obstacles: [
      { row: 2, col: 4 },
      { row: 5, col: 4 },
      { row: 6, col: 4 },
      { row: 0, col: 3 },
      { row: 2, col: 6 },
      { row: 5, col: 6 },
      { row: 8, col: 1 },
    ],
    mirrors: [
      { id: 'b1-m1', row: 4, col: 5, initialOrientation: '\\' },
      { id: 'b1-m2', row: 1, col: 5, initialOrientation: '\\' },
      { id: 'b1-m3', row: 1, col: 2, initialOrientation: '\\' },
      { id: 'b1-m4', row: 7, col: 2, initialOrientation: '/' },
      { id: 'b1-m5', row: 7, col: 7, initialOrientation: '\\' },
      { id: 'b1-m6', row: 3, col: 7, initialOrientation: '\\' },
      { id: 'b1-m7', row: 3, col: 1, initialOrientation: '\\' },
      { id: 'b1-m8', row: 8, col: 5, initialOrientation: '\\' },
      { id: 'b1-m9', row: 1, col: 8, initialOrientation: '\\' },
      { id: 'b1-m10', row: 7, col: 0, initialOrientation: '/' },
    ],
  },

  // Basic Map 2 (9x9): Emitter shoots UP -> sweeping outer loop & 4 perpendicular crossings (7 reflections)
  {
    id: 'basic-map-2',
    difficulty: 'basic',
    rows: 9,
    cols: 9,
    emitter: { row: 8, col: 6 },
    emitterDir: 'U',
    target: { row: 7, col: 7 },
    obstacles: [
      { row: 4, col: 0 },
      { row: 4, col: 4 },
      { row: 4, col: 5 },
      { row: 1, col: 5 },
      { row: 5, col: 4 },
      { row: 3, col: 7 },
      { row: 8, col: 4 },
    ],
    mirrors: [
      { id: 'b2-m1', row: 2, col: 6, initialOrientation: '/' },
      { id: 'b2-m2', row: 2, col: 1, initialOrientation: '/' },
      { id: 'b2-m3', row: 6, col: 1, initialOrientation: '/' },
      { id: 'b2-m4', row: 6, col: 8, initialOrientation: '/' },
      { id: 'b2-m5', row: 0, col: 8, initialOrientation: '/' },
      { id: 'b2-m6', row: 0, col: 3, initialOrientation: '\\' },
      { id: 'b2-m7', row: 7, col: 3, initialOrientation: '/' },
      { id: 'b2-m8', row: 6, col: 0, initialOrientation: '\\' },
      { id: 'b2-m9', row: 8, col: 8, initialOrientation: '/' },
      { id: 'b2-m10', row: 7, col: 0, initialOrientation: '/' },
    ],
  },

  // Basic Map 3 (9x9): Emitter shoots DOWN -> interwoven double-cross to left-edge target (7 reflections)
  {
    id: 'basic-map-3',
    difficulty: 'basic',
    rows: 9,
    cols: 9,
    emitter: { row: 0, col: 2 },
    emitterDir: 'D',
    target: { row: 3, col: 0 },
    obstacles: [
      { row: 4, col: 0 },
      { row: 7, col: 5 },
      { row: 0, col: 3 },
      { row: 2, col: 1 },
      { row: 6, col: 1 },
      { row: 6, col: 8 },
      { row: 4, col: 8 },
    ],
    mirrors: [
      { id: 'b3-m1', row: 5, col: 2, initialOrientation: '\\' },
      { id: 'b3-m2', row: 5, col: 7, initialOrientation: '\\' },
      { id: 'b3-m3', row: 1, col: 7, initialOrientation: '/' },
      { id: 'b3-m4', row: 1, col: 4, initialOrientation: '\\' },
      { id: 'b3-m5', row: 8, col: 4, initialOrientation: '\\' },
      { id: 'b3-m6', row: 8, col: 6, initialOrientation: '\\' },
      { id: 'b3-m7', row: 3, col: 6, initialOrientation: '/' },
      { id: 'b3-m8', row: 5, col: 0, initialOrientation: '\\' },
      { id: 'b3-m9', row: 7, col: 7, initialOrientation: '\\' },
      { id: 'b3-m10', row: 0, col: 4, initialOrientation: '\\' },
    ],
  },
];

const ADVANCED_LEVELS: readonly LaserLevelDefinition[] = [
  // Advanced Map 1 (10x14) — Theme: Multi-Direction Reflection Branching Hub
  // 18 real reachable mirrors arranged across collinear multi-mirror rails (rows 1,4,5,7,8; cols 3,8,12),
  // deep multi-bounce branching trees in every quadrant, 10 reflections to solve, and 3 shielded near-miss traps.
  {
    id: 'advanced-map-1',
    difficulty: 'advanced',
    rows: 10,
    cols: 14,
    emitter: { row: 4, col: 0 },
    emitterDir: 'R',
    target: { row: 5, col: 12 },
    obstacles: [
      // Shielding blocks guarding 3 non-entry sides of Target (5,12)
      { row: 4, col: 12 },
      { row: 6, col: 12 },
      { row: 5, col: 11 },
      // Structural optical baffles shaping multi-branch routes and preventing shortcuts
      { row: 0, col: 4 },
      { row: 3, col: 5 },
      { row: 3, col: 7 },
      { row: 6, col: 4 },
      { row: 6, col: 9 },
      { row: 3, col: 11 },
      { row: 9, col: 2 },
      { row: 9, col: 9 },
    ],
    mirrors: [
      // 10-mirror primary reflection route (initial beam bounces down into far bottom edge (10,6), away from Target (5,12))
      { id: 'a1-m1', row: 4, col: 3, initialOrientation: '\\' },
      { id: 'a1-m2', row: 1, col: 3, initialOrientation: '\\' },
      { id: 'a1-m3', row: 1, col: 8, initialOrientation: '/' },
      { id: 'a1-m4', row: 7, col: 8, initialOrientation: '\\' },
      { id: 'a1-m5', row: 7, col: 2, initialOrientation: '\\' },
      { id: 'a1-m6', row: 2, col: 2, initialOrientation: '/' },
      { id: 'a1-m7', row: 2, col: 10, initialOrientation: '/' },
      { id: 'a1-m8', row: 8, col: 10, initialOrientation: '/' },
      { id: 'a1-m9', row: 8, col: 13, initialOrientation: '/' },
      { id: 'a1-m10', row: 5, col: 13, initialOrientation: '/' },
      // 8 real active collinear branch mirrors forming deep multi-way reflection trees & near-miss shield attacks
      { id: 'a1-b1', row: 8, col: 3, initialOrientation: '\\' },
      { id: 'a1-b2', row: 0, col: 12, initialOrientation: '\\' },
      { id: 'a1-b3', row: 8, col: 6, initialOrientation: '\\' },
      { id: 'a1-b4', row: 4, col: 6, initialOrientation: '/' },
      { id: 'a1-b5', row: 1, col: 1, initialOrientation: '/' },
      { id: 'a1-b6', row: 5, col: 1, initialOrientation: '\\' },
      { id: 'a1-b7', row: 7, col: 12, initialOrientation: '/' },
      { id: 'a1-b8', row: 0, col: 8, initialOrientation: '/' },
    ],
  },

  // Advanced Map 2 (10x14) — Theme: Heavy Near-Target Armored Vault Interference
  // Target (3,3) is fortified by multi-layered armor shields with 18 real collinear mirrors feeding
  // deceptive assault corridors from above, left, and right that all slam into vault obstacles 1 cell away.
  {
    id: 'advanced-map-2',
    difficulty: 'advanced',
    rows: 10,
    cols: 14,
    emitter: { row: 9, col: 11 },
    emitterDir: 'U',
    target: { row: 3, col: 3 },
    obstacles: [
      // Fortified armor vault shielding 3 non-entry sides of Target (3,3)
      { row: 2, col: 3 },
      { row: 3, col: 2 },
      { row: 3, col: 4 },
      // Outer vault baffles and anti-shortcut dividers
      { row: 0, col: 8 },
      { row: 1, col: 10 },
      { row: 1, col: 0 },
      { row: 5, col: 0 },
      { row: 4, col: 5 },
      { row: 5, col: 6 },
      { row: 7, col: 5 },
      { row: 4, col: 10 },
      { row: 7, col: 12 },
      { row: 9, col: 6 },
    ],
    mirrors: [
      // 10-mirror primary reflection route (initial beam bounces into top-right baffle (1,10), far from Target (3,3))
      { id: 'a2-m1', row: 2, col: 11, initialOrientation: '/' },
      { id: 'a2-m2', row: 2, col: 7, initialOrientation: '\\' },
      { id: 'a2-m3', row: 8, col: 7, initialOrientation: '/' },
      { id: 'a2-m4', row: 8, col: 13, initialOrientation: '/' },
      { id: 'a2-m5', row: 0, col: 13, initialOrientation: '\\' },
      { id: 'a2-m6', row: 0, col: 9, initialOrientation: '\\' },
      { id: 'a2-m7', row: 6, col: 9, initialOrientation: '\\' },
      { id: 'a2-m8', row: 6, col: 1, initialOrientation: '\\' },
      { id: 'a2-m9', row: 9, col: 1, initialOrientation: '\\' },
      { id: 'a2-m10', row: 9, col: 3, initialOrientation: '\\' },
      // 8 real collinear mirrors driving multi-sided deceptive assaults on the (3,3) armored vault
      { id: 'a2-b1', row: 0, col: 7, initialOrientation: '\\' },
      { id: 'a2-b2', row: 0, col: 3, initialOrientation: '/' },
      { id: 'a2-b3', row: 6, col: 12, initialOrientation: '/' },
      { id: 'a2-b4', row: 3, col: 12, initialOrientation: '\\' },
      { id: 'a2-b5', row: 3, col: 1, initialOrientation: '/' },
      { id: 'a2-b6', row: 3, col: 0, initialOrientation: '/' },
      { id: 'a2-b7', row: 2, col: 12, initialOrientation: '/' },
      { id: 'a2-b8', row: 1, col: 12, initialOrientation: '\\' },
    ],
  },

  // Advanced Map 3 (10x14) — Theme: Grand Synthesis (Multi-Branching + Interwoven Crossings + Shield Traps)
  // 18 real collinear mirrors across dense crossing lanes (rows 2,6,7,8,9; cols 0,7,8,10,12),
  // combining deep perpendicular self-crossings, alternate multi-bounce sub-trees, and 3 shielded near-miss traps.
  {
    id: 'advanced-map-3',
    difficulty: 'advanced',
    rows: 10,
    cols: 14,
    emitter: { row: 0, col: 4 },
    emitterDir: 'D',
    target: { row: 7, col: 10 },
    obstacles: [
      // Three active shield blocks guarding non-entry sides of Target (7,10)
      { row: 7, col: 9 },
      { row: 8, col: 10 },
      { row: 7, col: 11 },
      // Structural optical baffles creating dead-end branches and blocking shortcuts
      { row: 3, col: 5 },
      { row: 4, col: 3 },
      { row: 9, col: 3 },
      { row: 4, col: 6 },
      { row: 4, col: 10 },
      { row: 3, col: 11 },
      { row: 0, col: 9 },
      { row: 6, col: 13 },
    ],
    mirrors: [
      // 10-mirror primary reflection route (initial beam bounces into upper-left baffle (3,5), far from Target (7,10))
      { id: 'a3-m1', row: 6, col: 4, initialOrientation: '/' },
      { id: 'a3-m2', row: 6, col: 8, initialOrientation: '\\' },
      { id: 'a3-m3', row: 2, col: 8, initialOrientation: '/' },
      { id: 'a3-m4', row: 2, col: 1, initialOrientation: '/' },
      { id: 'a3-m5', row: 8, col: 1, initialOrientation: '\\' },
      { id: 'a3-m6', row: 8, col: 7, initialOrientation: '\\' },
      { id: 'a3-m7', row: 1, col: 7, initialOrientation: '\\' },
      { id: 'a3-m8', row: 1, col: 13, initialOrientation: '/' },
      { id: 'a3-m9', row: 5, col: 13, initialOrientation: '/' },
      { id: 'a3-m10', row: 5, col: 10, initialOrientation: '\\' },
      // 8 real collinear mirrors weaving crossing branches & multi-angle target-shield assaults
      { id: 'a3-b1', row: 6, col: 0, initialOrientation: '\\' },
      { id: 'a3-b2', row: 3, col: 0, initialOrientation: '/' },
      { id: 'a3-b3', row: 7, col: 8, initialOrientation: '\\' },
      { id: 'a3-b4', row: 7, col: 3, initialOrientation: '\\' },
      { id: 'a3-b5', row: 9, col: 7, initialOrientation: '\\' },
      { id: 'a3-b6', row: 9, col: 10, initialOrientation: '/' },
      { id: 'a3-b7', row: 2, col: 12, initialOrientation: '\\' },
      { id: 'a3-b8', row: 7, col: 12, initialOrientation: '/' },
    ],
  },
];

// Fast structural check on module load
[...BASIC_LEVELS, ...ADVANCED_LEVELS].forEach((level) => {
  const errors = validateLaserLevelStructure(level);
  if (errors.length > 0) {
    throw new Error(`Invalid laser level ${level.id}: ${errors.join('; ')}`);
  }
});

export const MISSION_02_LEVELS: Record<
  GradeLevel,
  readonly LaserLevelDefinition[]
> = {
  basic: BASIC_LEVELS,
  advanced: ADVANCED_LEVELS,
};
