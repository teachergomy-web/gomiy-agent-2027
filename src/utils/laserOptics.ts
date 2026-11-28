export type BeamDirection = 'U' | 'D' | 'L' | 'R';

/**
 * Double-sided 45° optical mirror orientation:
 * - '/' reflects: R <-> U, L <-> D
 * - '\' reflects: R <-> D, L <-> U
 * Every 90° click cleanly toggles between '/' and '\'.
 */
export type MirrorOrientation = '/' | '\\';

export interface GridPos {
  row: number;
  col: number;
}

export interface MirrorSpec {
  id: string;
  row: number;
  col: number;
  initialOrientation: MirrorOrientation;
}

export interface LaserLevelDefinition {
  id: string;
  difficulty: 'basic' | 'advanced';
  rows: number;
  cols: number;
  emitter: GridPos;
  emitterDir: BeamDirection;
  target: GridPos;
  obstacles: readonly GridPos[];
  mirrors: readonly MirrorSpec[];
}

export interface BeamPoint {
  /** Normalized grid-space X (cell center is col + 0.5) */
  x: number;
  /** Normalized grid-space Y (cell center is row + 0.5) */
  y: number;
}

export interface BeamSegment {
  from: BeamPoint;
  to: BeamPoint;
  dir: BeamDirection;
}

export type BeamTerminationReason =
  | 'target'
  | 'obstacle'
  | 'emitter'
  | 'boundary'
  | 'loop';

export interface LaserTraceResult {
  points: BeamPoint[];
  segments: BeamSegment[];
  hitTarget: boolean;
  reason: BeamTerminationReason;
  reflectionCount: number;
  hitMirrorIds: string[];
  /** Cell coordinates where the beam terminated (if blocked by obstacle/emitter/target) */
  terminalCell: GridPos | null;
  /** Empty cells crossed both horizontally and vertically by the beam */
  crossingCells: GridPos[];
}

export interface LaserLevelVerification {
  valid: boolean;
  errors: string[];
  initialSolved: boolean;
  solvable: boolean;
  solutionCount: number;
  minFlipsToSolve: number;
  minReflectionsAmongSolutions: number;
  maxReflectionsAmongOptimalFlips: number;
  bestSolutionHasCrossing: boolean;
  bestSolutionReflections: number;
  sampleSolutionOrientations: MirrorOrientation[] | null;
  /** Distinct obstacle cells adjacent to target that block reachable decoy beams */
  nearTargetBlockedObstacles: string[];
}

const DIR_DELTA: Record<BeamDirection, { dr: number; dc: number }> = {
  U: { dr: -1, dc: 0 },
  D: { dr: 1, dc: 0 },
  L: { dr: 0, dc: -1 },
  R: { dr: 0, dc: 1 },
};

/**
 * Pure optical reflection law for a 45° plane mirror.
 */
export function reflectDirection(
  incoming: BeamDirection,
  orientation: MirrorOrientation,
): BeamDirection {
  if (orientation === '/') {
    switch (incoming) {
      case 'R':
        return 'U';
      case 'U':
        return 'R';
      case 'L':
        return 'D';
      case 'D':
        return 'L';
    }
  } else {
    switch (incoming) {
      case 'R':
        return 'D';
      case 'D':
        return 'R';
      case 'L':
        return 'U';
      case 'U':
        return 'L';
    }
  }
}

export function toggleMirrorOrientation(
  orientation: MirrorOrientation,
): MirrorOrientation {
  return orientation === '/' ? '\\' : '/';
}

/**
 * Computes the real-time optical trajectory of the laser beam from the emitter,
 * bouncing across any mirrors encountered according to their live orientations.
 * Works on both square and rectangular (rows x cols) optical chambers.
 * Never checks any hardcoded solution; `hitTarget` is true ONLY if the beam
 * physically reaches the target cell.
 */
export function traceLaserBeam(
  level: LaserLevelDefinition,
  orientations: readonly MirrorOrientation[],
): LaserTraceResult {
  const { rows, cols, emitter, emitterDir, target, obstacles, mirrors } = level;

  const obstacleSet = new Set<string>(
    obstacles.map((o) => `${o.row},${o.col}`),
  );
  const mirrorMap = new Map<
    string,
    { id: string; orientation: MirrorOrientation }
  >();
  mirrors.forEach((m, idx) => {
    mirrorMap.set(`${m.row},${m.col}`, {
      id: m.id,
      orientation: orientations[idx] ?? m.initialOrientation,
    });
  });

  // Start the visual beam at the muzzle face of the emitter housing
  const startDelta = DIR_DELTA[emitterDir];
  const startPoint: BeamPoint = {
    x: emitter.col + 0.5 + startDelta.dc * 0.34,
    y: emitter.row + 0.5 + startDelta.dr * 0.34,
  };

  const points: BeamPoint[] = [startPoint];
  const segments: BeamSegment[] = [];
  const hitMirrorIds: string[] = [];
  const visitedStates = new Set<string>();
  const cellAxes = new Map<string, Set<'H' | 'V'>>();

  let currRow = emitter.row;
  let currCol = emitter.col;
  let currDir: BeamDirection = emitterDir;
  let segStart: BeamPoint = startPoint;
  let reflectionCount = 0;
  let reason: BeamTerminationReason = 'boundary';
  let hitTarget = false;
  let terminalCell: GridPos | null = null;

  const maxSteps = rows * cols * 4 + 16;

  for (let step = 0; step < maxSteps; step++) {
    const { dr, dc } = DIR_DELTA[currDir];
    const nextRow = currRow + dr;
    const nextCol = currCol + dc;

    // 1. Out of bounds -> beam exits the optical chamber cleanly to the edge
    if (nextRow < 0 || nextRow >= rows || nextCol < 0 || nextCol >= cols) {
      const edgePoint: BeamPoint = {
        x: currCol + 0.5 + dc * 0.5,
        y: currRow + 0.5 + dr * 0.5,
      };
      points.push(edgePoint);
      segments.push({ from: segStart, to: edgePoint, dir: currDir });
      reason = 'boundary';
      terminalCell = null;
      break;
    }

    const key = `${nextRow},${nextCol}`;

    // 2. Beam hits solid obstacle -> terminates right against the armor face
    if (obstacleSet.has(key)) {
      const impactPoint: BeamPoint = {
        x: nextCol + 0.5 - dc * 0.44,
        y: nextRow + 0.5 - dr * 0.44,
      };
      points.push(impactPoint);
      segments.push({ from: segStart, to: impactPoint, dir: currDir });
      reason = 'obstacle';
      terminalCell = { row: nextRow, col: nextCol };
      break;
    }

    // 3. Beam re-enters emitter housing -> terminates on emitter casing
    if (nextRow === emitter.row && nextCol === emitter.col) {
      const impactPoint: BeamPoint = {
        x: nextCol + 0.5 - dc * 0.38,
        y: nextRow + 0.5 - dr * 0.38,
      };
      points.push(impactPoint);
      segments.push({ from: segStart, to: impactPoint, dir: currDir });
      reason = 'emitter';
      terminalCell = { row: nextRow, col: nextCol };
      break;
    }

    // 4. Beam hits the designated target receptor -> SUCCESS
    if (nextRow === target.row && nextCol === target.col) {
      const targetCenter: BeamPoint = {
        x: nextCol + 0.5,
        y: nextRow + 0.5,
      };
      points.push(targetCenter);
      segments.push({ from: segStart, to: targetCenter, dir: currDir });
      reason = 'target';
      hitTarget = true;
      terminalCell = { row: nextRow, col: nextCol };
      break;
    }

    // 5. Loop detection on (row, col, incomingDir)
    const stateKey = `${nextRow},${nextCol},${currDir}`;
    if (visitedStates.has(stateKey)) {
      const loopPoint: BeamPoint = {
        x: nextCol + 0.5,
        y: nextRow + 0.5,
      };
      points.push(loopPoint);
      segments.push({ from: segStart, to: loopPoint, dir: currDir });
      reason = 'loop';
      terminalCell = { row: nextRow, col: nextCol };
      break;
    }
    visitedStates.add(stateKey);

    // 6. Beam encounters a rotatable mirror -> reflect according to actual angle
    const mirror = mirrorMap.get(key);
    if (mirror) {
      const mirrorCenter: BeamPoint = {
        x: nextCol + 0.5,
        y: nextRow + 0.5,
      };
      points.push(mirrorCenter);
      segments.push({ from: segStart, to: mirrorCenter, dir: currDir });
      segStart = mirrorCenter;
      reflectionCount += 1;
      hitMirrorIds.push(mirror.id);
      currDir = reflectDirection(currDir, mirror.orientation);
      currRow = nextRow;
      currCol = nextCol;
      continue;
    }

    // 7. Empty chamber cell -> record axis for crossing detection & continue straight
    const axis: 'H' | 'V' = currDir === 'L' || currDir === 'R' ? 'H' : 'V';
    let axes = cellAxes.get(key);
    if (!axes) {
      axes = new Set();
      cellAxes.set(key, axes);
    }
    axes.add(axis);

    currRow = nextRow;
    currCol = nextCol;
  }

  const crossingCells: GridPos[] = [];
  cellAxes.forEach((axes, key) => {
    if (axes.has('H') && axes.has('V')) {
      const [r, c] = key.split(',').map(Number);
      crossingCells.push({ row: r, col: c });
    }
  });

  return {
    points,
    segments,
    hitTarget,
    reason,
    reflectionCount,
    hitMirrorIds,
    terminalCell,
    crossingCells,
  };
}

/**
 * Fast structural sanity check suitable for zero-lag module load validation.
 */
export function validateLaserLevelStructure(
  level: LaserLevelDefinition,
): string[] {
  const errors: string[] = [];
  const { rows, cols, emitter, target, obstacles, mirrors } = level;

  const inBounds = (p: GridPos) =>
    p.row >= 0 && p.row < rows && p.col >= 0 && p.col < cols;

  const occupied = new Map<string, string>();
  const registerCell = (p: GridPos, label: string) => {
    if (!inBounds(p)) {
      errors.push(`${label} (${p.row},${p.col}) out of bounds`);
      return;
    }
    const key = `${p.row},${p.col}`;
    if (occupied.has(key)) {
      errors.push(
        `Cell (${p.row},${p.col}) collision between ${occupied.get(key)} and ${label}`,
      );
    } else {
      occupied.set(key, label);
    }
  };

  registerCell(emitter, 'emitter');
  registerCell(target, 'target');
  obstacles.forEach((o, i) => registerCell(o, `obstacle-${i}`));
  mirrors.forEach((m) => registerCell(m, `mirror-${m.id}`));

  const initialOrientations = mirrors.map((m) => m.initialOrientation);
  const initialTrace = traceLaserBeam(level, initialOrientations);
  if (initialTrace.hitTarget) {
    errors.push('Initial mirror configuration already hits the target');
  }

  return errors;
}

/**
 * Exhaustive programmatic verifier for a laser reflection level.
 * Confirms structural validity, initial unsolved state, solvability via real
 * ray tracing, minimum flips required, reflection depth, beam crossings, and
 * reachable deceptive routes blocked by obstacles adjacent to the target.
 */
export function verifyLaserLevel(
  level: LaserLevelDefinition,
): LaserLevelVerification {
  const errors = validateLaserLevelStructure(level);
  const { target, mirrors } = level;

  const initialOrientations = mirrors.map((m) => m.initialOrientation);
  const initialSolved = traceLaserBeam(level, initialOrientations).hitTarget;

  const mirrorCount = mirrors.length;
  const totalCombos = 1 << mirrorCount;
  let solutionCount = 0;
  let minFlipsToSolve = Infinity;
  let minReflectionsAmongSolutions = Infinity;
  let maxReflectionsAmongOptimalFlips = 0;
  let bestSolutionHasCrossing = false;
  let bestSolutionReflections = 0;
  let sampleSolutionOrientations: MirrorOrientation[] | null = null;
  const nearTargetBlockedObstacles = new Set<string>();

  for (let mask = 0; mask < totalCombos; mask++) {
    const candidate: MirrorOrientation[] = new Array(mirrorCount);
    let flips = 0;
    for (let i = 0; i < mirrorCount; i++) {
      const flip = (mask & (1 << i)) !== 0;
      if (flip) flips++;
      candidate[i] = flip
        ? toggleMirrorOrientation(initialOrientations[i])
        : initialOrientations[i];
    }

    const trace = traceLaserBeam(level, candidate);
    if (trace.hitTarget) {
      solutionCount++;
      if (trace.reflectionCount < minReflectionsAmongSolutions) {
        minReflectionsAmongSolutions = trace.reflectionCount;
      }
      if (
        flips < minFlipsToSolve ||
        (flips === minFlipsToSolve &&
          trace.reflectionCount > maxReflectionsAmongOptimalFlips)
      ) {
        minFlipsToSolve = flips;
        maxReflectionsAmongOptimalFlips = trace.reflectionCount;
        bestSolutionHasCrossing = trace.crossingCells.length > 0;
        bestSolutionReflections = trace.reflectionCount;
        sampleSolutionOrientations = candidate;
      }
    } else if (trace.reason === 'obstacle' && trace.terminalCell) {
      const distToTarget =
        Math.abs(trace.terminalCell.row - target.row) +
        Math.abs(trace.terminalCell.col - target.col);
      if (distToTarget === 1) {
        nearTargetBlockedObstacles.add(
          `${trace.terminalCell.row},${trace.terminalCell.col}`,
        );
      }
    }
  }

  if (solutionCount === 0) {
    errors.push('No mirror configuration can guide the laser to the target');
  }

  return {
    valid: errors.length === 0,
    errors,
    initialSolved,
    solvable: solutionCount > 0,
    solutionCount,
    minFlipsToSolve: solutionCount > 0 ? minFlipsToSolve : -1,
    minReflectionsAmongSolutions:
      solutionCount > 0 ? minReflectionsAmongSolutions : -1,
    maxReflectionsAmongOptimalFlips,
    bestSolutionHasCrossing,
    bestSolutionReflections,
    sampleSolutionOrientations,
    nearTargetBlockedObstacles: Array.from(nearTargetBlockedObstacles).sort(),
  };
}
