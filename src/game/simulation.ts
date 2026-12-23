import { INITIAL_TRAIL_LENGTH, LEVELS, TRAIL_GROWTH_PER_NODE } from './levels';
import type {
  AnchoredTail,
  ArcDeck,
  DeckRect,
  LevelDef,
  MechanismState,
  PlateState,
  PolarityGroup,
  SimEvent,
  SimState,
  SlopeDeck,
  Vec2,
  Vec3,
  WallBox,
} from './types';

export const PLAYER_RADIUS = 0.42;
export const PLAYER_MAX_SPEED = 6.2;
export const PLAYER_ACCEL = 18.0;
export const PLAYER_DECEL = 14.0;
export const PLAYER_TURN_RATE = 9.5;
export const MAX_STEP_HEIGHT = 0.78;
export const TIME_SLOW_FACTOR = 3;
export const TIME_SLOW_DURATION = 10;
export const TIME_SLOW_COOLDOWN = 30;
const TRAIL_SAMPLE_STEP = 0.08;
const COLLECT_RADIUS = 0.92;
const VERTICAL_TRIGGER_TOL = 0.9;
const SEVERED_SEGMENT_LENGTH = 1.9;
const SEVERED_SAMPLE_COUNT = 22;
const VOID_FALL_DURATION = 0.68;
const TWO_PI = Math.PI * 2;

export interface InputVector {
  x: number;
  z: number;
  mag: number;
}

export function normalizeAngle(a: number): number {
  let res = a;
  while (res > Math.PI) res -= TWO_PI;
  while (res < -Math.PI) res += TWO_PI;
  return res;
}

function seedTrailHistory(x: number, y: number, z: number, angle: number, length: number) {
  const history = [];
  const backX = -Math.cos(angle);
  const backZ = -Math.sin(angle);
  const steps = Math.max(16, Math.ceil(length / 0.1));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const backDist = (1 - t) * length;
    history.push({
      x: x + backX * backDist,
      y,
      z: z + backZ * backDist,
      dist: t * length,
    });
  }
  return history;
}

export function createInitialSimState(levelIndex: number): SimState {
  const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
  const level = LEVELS[safeIndex];
  const spawnY = level.spawn.y ?? 0;

  const plates = new Map<string, PlateState>();
  for (const p of level.plates) {
    plates.set(p.id, { id: p.id, mechanismId: p.mechanismId, pressed: false });
  }

  const mechanisms = new Map<string, MechanismState>();
  for (const m of level.mechanisms) {
    const totalPlates = level.plates.filter((p) => p.mechanismId === m.id).length;
    mechanisms.set(m.id, {
      id: m.id,
      progress: 0,
      latched: false,
      activePlates: 0,
      totalPlates,
    });
  }

  const switchCooldowns = new Map<string, number>();
  for (const sw of level.switches ?? []) {
    switchCooldowns.set(sw.id, 0);
  }

  const history = seedTrailHistory(
    level.spawn.x,
    spawnY,
    level.spawn.z,
    level.spawnAngle,
    INITIAL_TRAIL_LENGTH,
  );

  return {
    levelIndex: safeIndex,
    elapsed: 0,
    x: level.spawn.x,
    y: spawnY,
    z: level.spawn.z,
    angle: level.spawnAngle,
    pitchAngle: 0,
    speed: 0,
    bankAngle: 0,
    attachedNodes: 0,
    trailLength: INITIAL_TRAIL_LENGTH,
    targetTrailLength: INITIAL_TRAIL_LENGTH,
    growthPulse: 0,
    history,
    totalDistance: INITIAL_TRAIL_LENGTH,
    collectedIds: new Set<string>(),
    anchoredTails: [],
    plates,
    mechanisms,
    togglePolarity: 0,
    switchCooldowns,
    portalCooldown: 0,
    timeSlowRemaining: 0,
    timeSlowCooldown: 0,
    falling: false,
    fallTimer: 0,
    fallY: spawnY,
    falls: 0,
    cleared: false,
    hitstop: 0,
  };
}

/** Reset dynamic run state upon void fall while keeping elapsed time, fall counter & time-slow timers */
function resetAfterVoidFall(state: SimState): void {
  const fresh = createInitialSimState(state.levelIndex);
  const prevElapsed = state.elapsed;
  const prevFalls = state.falls;
  const prevSlowRem = state.timeSlowRemaining;
  const prevSlowCd = state.timeSlowCooldown;
  Object.assign(state, fresh);
  state.elapsed = prevElapsed;
  state.falls = prevFalls;
  state.timeSlowRemaining = prevSlowRem;
  state.timeSlowCooldown = prevSlowCd;
}

/** Activate 3x Time Dilation (10s duration, 30s cooldown) in Act III Gothic Heights */
export function activateTimeSlow(state: SimState): SimEvent | null {
  const level = LEVELS[state.levelIndex];
  if (!level?.allowTimeSlow || state.cleared || state.falling) {
    return null;
  }
  if (state.timeSlowRemaining > 0 || state.timeSlowCooldown > 0) {
    return null;
  }
  state.timeSlowRemaining = TIME_SLOW_DURATION;
  return {
    type: 'time_slow_on',
    x: state.x,
    y: state.y,
    z: state.z,
  };
}

export function isPolarityActive(state: SimState, group?: PolarityGroup): boolean {
  if (!group) return true;
  return group === (state.togglePolarity === 0 ? 'A' : 'B');
}

export function isMechanismOpen(state: SimState, mechanismId?: string): boolean {
  if (!mechanismId) return true;
  const m = state.mechanisms.get(mechanismId);
  if (!m) return true;
  return m.latched || m.progress >= 0.7;
}

export function isDeckActive(deck: DeckRect, state: SimState): boolean {
  if (deck.mechanismId && !isMechanismOpen(state, deck.mechanismId)) {
    return false;
  }
  if (deck.polarityGroup && !isPolarityActive(state, deck.polarityGroup)) {
    return false;
  }
  return true;
}

export function isArcActive(arc: ArcDeck, state: SimState): boolean {
  if (arc.mechanismId && !isMechanismOpen(state, arc.mechanismId)) {
    return false;
  }
  if (arc.polarityGroup && !isPolarityActive(state, arc.polarityGroup)) {
    return false;
  }
  return true;
}

export function isSlopeActive(slope: SlopeDeck, state: SimState): boolean {
  if (slope.mechanismId && !isMechanismOpen(state, slope.mechanismId)) {
    return false;
  }
  if (slope.polarityGroup && !isPolarityActive(state, slope.polarityGroup)) {
    return false;
  }
  return true;
}

export function isWallOpen(wall: WallBox, state: SimState): boolean {
  if (wall.mechanismId) {
    return isMechanismOpen(state, wall.mechanismId);
  }
  if (wall.polarityGroup) {
    return isPolarityActive(state, wall.polarityGroup);
  }
  return false;
}

const DECK_EDGE_MARGIN = 0.26;
const PROBE_DIAG = DECK_EDGE_MARGIN * 0.7071;
const WALKABLE_PROBES: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [DECK_EDGE_MARGIN, 0],
  [-DECK_EDGE_MARGIN, 0],
  [0, DECK_EDGE_MARGIN],
  [0, -DECK_EDGE_MARGIN],
  [PROBE_DIAG, PROBE_DIAG],
  [-PROBE_DIAG, PROBE_DIAG],
  [PROBE_DIAG, -PROBE_DIAG],
  [-PROBE_DIAG, -PROBE_DIAG],
];

export function isPointInsideDeck(x: number, z: number, deck: DeckRect, margin = 0): boolean {
  const hw = Math.max(0.05, deck.w * 0.5 - margin);
  const hd = Math.max(0.05, deck.d * 0.5 - margin);
  return Math.abs(x - deck.x) <= hw && Math.abs(z - deck.z) <= hd;
}

/** Exact annular-sector containment test for curved circular arc skyways */
export function isPointInsideArc(
  x: number,
  z: number,
  arc: ArcDeck,
  extraLip = 0,
): boolean {
  const dx = x - arc.cx;
  const dz = z - arc.cz;
  const dist = Math.hypot(dx, dz);
  const halfW = arc.width * 0.5 + extraLip;
  if (dist < arc.radius - halfW || dist > arc.radius + halfW) {
    return false;
  }

  const sweep = arc.endAngle - arc.startAngle;
  if (sweep >= TWO_PI - 1e-4) {
    return true;
  }

  const angle = Math.atan2(dz, dx);
  const rel = (((angle - arc.startAngle) % TWO_PI) + TWO_PI) % TWO_PI;
  const angTol = extraLip > 0 ? extraLip / Math.max(0.5, arc.radius) : 0;
  return rel <= sweep + angTol || TWO_PI - rel <= angTol;
}

/** Compute exact surface elevation on an inclined SlopeDeck, or null if outside footprint */
export function getSlopeElevation(
  x: number,
  z: number,
  slope: SlopeDeck,
  extraLip = 0,
): number | null {
  const hw = slope.w * 0.5 + extraLip;
  const hd = slope.d * 0.5 + extraLip;
  if (Math.abs(x - slope.x) > hw || Math.abs(z - slope.z) > hd) {
    return null;
  }

  let t = 0;
  if (slope.ascendDir === '+x') {
    t = (x - (slope.x - slope.w * 0.5)) / Math.max(0.01, slope.w);
  } else if (slope.ascendDir === '-x') {
    t = (slope.x + slope.w * 0.5 - x) / Math.max(0.01, slope.w);
  } else if (slope.ascendDir === '+z') {
    t = (z - (slope.z - slope.d * 0.5)) / Math.max(0.01, slope.d);
  } else {
    t = (slope.z + slope.d * 0.5 - z) / Math.max(0.01, slope.d);
  }
  const clamped = Math.max(0, Math.min(1, t));
  return slope.yLow + (slope.yHigh - slope.yLow) * clamped;
}

/**
 * Find the walkable surface elevation Y reachable at (x, z) from currentY within MAX_STEP_HEIGHT.
 * Picks the HIGHEST reachable surface within the current elevation band so overlapping ramp feet
 * immediately lift the arrow onto the slope instead of trapping it underneath on the flat deck,
 * while keeping true 3D multi-tier overpasses (>= 1.8u vertical gap) cleanly separated!
 */
export function getReachableSurfaceY(
  x: number,
  z: number,
  currentY: number,
  level: LevelDef,
  state: SimState,
  extraLip = 0,
): number | null {
  let bestY: number | null = null;

  for (const deck of level.decks) {
    if (!isDeckActive(deck, state)) continue;
    if (!isPointInsideDeck(x, z, deck, -extraLip)) continue;
    const sy = deck.y ?? 0;
    if (Math.abs(sy - currentY) <= MAX_STEP_HEIGHT) {
      if (bestY === null || sy > bestY) {
        bestY = sy;
      }
    }
  }

  if (level.arcs) {
    for (const arc of level.arcs) {
      if (!isArcActive(arc, state)) continue;
      if (!isPointInsideArc(x, z, arc, extraLip)) continue;
      const sy = arc.y ?? 0;
      if (Math.abs(sy - currentY) <= MAX_STEP_HEIGHT) {
        if (bestY === null || sy > bestY) {
          bestY = sy;
        }
      }
    }
  }

  if (level.slopes) {
    for (const slope of level.slopes) {
      if (!isSlopeActive(slope, state)) continue;
      const sy = getSlopeElevation(x, z, slope, extraLip);
      if (sy === null) continue;
      if (Math.abs(sy - currentY) <= MAX_STEP_HEIGHT) {
        if (bestY === null || sy > bestY) {
          bestY = sy;
        }
      }
    }
  }

  return bestY;
}

/**
 * Compute the exact geometric pitch angle along headingAngle on the active SlopeDeck
 * under (x, z, y). Returns 0 on flat decks so the arrow stays flush with ramps even when stopped!
 */
export function getSlopePitchForHeading(
  x: number,
  z: number,
  currentY: number,
  headingAngle: number,
  level: LevelDef,
  state: SimState,
): number {
  if (!level.slopes) return 0;
  for (const slope of level.slopes) {
    if (!isSlopeActive(slope, state)) continue;
    const sy = getSlopeElevation(x, z, slope, 0.12);
    if (sy === null) continue;
    if (Math.abs(sy - currentY) > 0.35) continue;

    // Ignore exact flat endpoints if arrow is already resting on the flat upper/lower deck
    const rise = slope.yHigh - slope.yLow;
    if (rise <= 0.01) continue;
    if (sy >= slope.yHigh - 0.02 || sy <= slope.yLow + 0.02) {
      // Check if heading pushes into the slope or flat onto terrace
      const isX = slope.ascendDir === '+x' || slope.ascendDir === '-x';
      const run = Math.max(0.1, isX ? slope.w : slope.d);
      const slopeAngle = Math.atan2(rise, run);
      const ascendRad =
        slope.ascendDir === '+x'
          ? 0
          : slope.ascendDir === '-x'
            ? Math.PI
            : slope.ascendDir === '+z'
              ? Math.PI / 2
              : -Math.PI / 2;
      return Math.max(-0.52, Math.min(0.52, slopeAngle * Math.cos(headingAngle - ascendRad) * 0.65));
    }

    const isX = slope.ascendDir === '+x' || slope.ascendDir === '-x';
    const run = Math.max(0.1, isX ? slope.w : slope.d);
    const slopeAngle = Math.atan2(rise, run);
    const ascendRad =
      slope.ascendDir === '+x'
        ? 0
        : slope.ascendDir === '-x'
          ? Math.PI
          : slope.ascendDir === '+z'
            ? Math.PI / 2
            : -Math.PI / 2;
    return Math.max(-0.55, Math.min(0.55, slopeAngle * Math.cos(headingAngle - ascendRad)));
  }
  return 0;
}

export function isRawPointOnAnyActiveSurface(
  x: number,
  z: number,
  level: LevelDef,
  state: SimState,
  extraLip = 0,
  refY?: number,
): boolean {
  const cy = refY ?? state.y;
  return getReachableSurfaceY(x, z, cy, level, state, extraLip) !== null;
}

export function isPointWalkable(
  x: number,
  z: number,
  level: LevelDef,
  state: SimState,
  refY?: number,
): boolean {
  const cy = refY ?? state.y;
  if (level.voidFall) {
    return getReachableSurfaceY(x, z, cy, level, state, 0.05) !== null;
  }

  // First ensure center has a reachable surface (and get its exact elevation for slope probes)
  const centerY = getReachableSurfaceY(x, z, cy, level, state, 0);
  if (centerY === null) return false;

  for (let i = 1; i < WALKABLE_PROBES.length; i++) {
    const ox = WALKABLE_PROBES[i][0];
    const oz = WALKABLE_PROBES[i][1];
    if (getReachableSurfaceY(x + ox, z + oz, centerY, level, state, 0) === null) {
      return false;
    }
  }
  return true;
}

function clampToNearestActiveDeck(
  x: number,
  z: number,
  refY: number,
  level: LevelDef,
  state: SimState,
): Vec2 {
  let bestX = x;
  let bestZ = z;
  let bestDistSq = Infinity;

  for (const deck of level.decks) {
    if (!isDeckActive(deck, state)) continue;
    if (Math.abs((deck.y ?? 0) - refY) > MAX_STEP_HEIGHT + 0.35) continue;
    const hw = Math.max(0.05, deck.w * 0.5 - DECK_EDGE_MARGIN);
    const hd = Math.max(0.05, deck.d * 0.5 - DECK_EDGE_MARGIN);
    const cx = Math.max(deck.x - hw, Math.min(deck.x + hw, x));
    const cz = Math.max(deck.z - hd, Math.min(deck.z + hd, z));
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }

  for (const slope of level.slopes ?? []) {
    if (!isSlopeActive(slope, state)) continue;
    if (refY < slope.yLow - MAX_STEP_HEIGHT || refY > slope.yHigh + MAX_STEP_HEIGHT) continue;
    const hw = Math.max(0.05, slope.w * 0.5 - DECK_EDGE_MARGIN);
    const hd = Math.max(0.05, slope.d * 0.5 - DECK_EDGE_MARGIN);
    const cx = Math.max(slope.x - hw, Math.min(slope.x + hw, x));
    const cz = Math.max(slope.z - hd, Math.min(slope.z + hd, z));
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }

  for (const arc of level.arcs ?? []) {
    if (!isArcActive(arc, state)) continue;
    if (Math.abs((arc.y ?? 0) - refY) > MAX_STEP_HEIGHT + 0.35) continue;
    const dxA = x - arc.cx;
    const dzA = z - arc.cz;
    const dist = Math.hypot(dxA, dzA) || 1e-4;
    const halfW = Math.max(0.05, arc.width * 0.5 - DECK_EDGE_MARGIN);
    const clampedR = Math.max(arc.radius - halfW, Math.min(arc.radius + halfW, dist));
    let ang = Math.atan2(dzA, dxA);
    const sweep = arc.endAngle - arc.startAngle;
    if (sweep < TWO_PI - 1e-4) {
      const rel = (((ang - arc.startAngle) % TWO_PI) + TWO_PI) % TWO_PI;
      if (rel > sweep) {
        const distToStart = TWO_PI - rel;
        const distToEnd = rel - sweep;
        ang = distToStart < distToEnd ? arc.startAngle : arc.endAngle;
      }
    }
    const cx = arc.cx + Math.cos(ang) * clampedR;
    const cz = arc.cz + Math.sin(ang) * clampedR;
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestX = cx;
      bestZ = cz;
    }
  }
  return { x: bestX, z: bestZ };
}

function resolveCircleVsBox(x: number, z: number, radius: number, wall: WallBox): Vec2 {
  const hw = wall.w * 0.5;
  const hd = wall.d * 0.5;
  const minX = wall.x - hw;
  const maxX = wall.x + hw;
  const minZ = wall.z - hd;
  const maxZ = wall.z + hd;

  const closestX = Math.max(minX, Math.min(maxX, x));
  const closestZ = Math.max(minZ, Math.min(maxZ, z));
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z };
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return {
      x: x + (dx / dist) * push,
      z: z + (dz / dist) * push,
    };
  }

  const penLeft = Math.abs(x - minX);
  const penRight = Math.abs(maxX - x);
  const penTop = Math.abs(z - minZ);
  const penBottom = Math.abs(maxZ - z);
  const minPen = Math.min(penLeft, penRight, penTop, penBottom);

  if (minPen === penLeft) return { x: minX - radius, z };
  if (minPen === penRight) return { x: maxX + radius, z };
  if (minPen === penTop) return { x, z: minZ - radius };
  return { x, z: maxZ + radius };
}

function resolveSolidObstacles(
  x: number,
  z: number,
  currentY: number,
  level: LevelDef,
  state: SimState,
): Vec2 {
  let rx = x;
  let rz = z;
  for (let pass = 0; pass < 2; pass++) {
    for (const wall of level.walls) {
      if (isWallOpen(wall, state)) {
        continue;
      }
      const wBaseY = wall.baseY ?? 0;
      // Elevation-aware: upper-tier walls do not block lower tunnels passing underneath
      if (currentY < wBaseY - 0.55 || currentY > wBaseY + wall.h - 0.1) {
        continue;
      }
      const pushed = resolveCircleVsBox(rx, rz, PLAYER_RADIUS, wall);
      rx = pushed.x;
      rz = pushed.z;
    }

    for (const pillar of level.pillars) {
      if (!pillar.solid) continue;
      const pBaseY = pillar.y ?? 0;
      if (currentY < pBaseY - 0.55 || currentY > pBaseY + pillar.height - 0.1) {
        continue;
      }
      const dx = rx - pillar.x;
      const dz = rz - pillar.z;
      const minDist = PLAYER_RADIUS + pillar.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDist * minDist && dSq > 1e-8) {
        const d = Math.sqrt(dSq);
        const push = minDist - d;
        rx += (dx / d) * push;
        rz += (dz / d) * push;
      }
    }
  }
  return { x: rx, z: rz };
}

/** Check whether a player circle at (x, currentY, z) penetrates any closed solid wall or solid pillar */
export function isBlockedBySolidObstacle(
  x: number,
  z: number,
  currentY: number,
  level: LevelDef,
  state: SimState,
  tolerance = 0.02,
): boolean {
  const minR = Math.max(0.05, PLAYER_RADIUS - tolerance);
  for (const wall of level.walls) {
    if (isWallOpen(wall, state)) continue;
    const wBaseY = wall.baseY ?? 0;
    if (currentY < wBaseY - 0.55 || currentY > wBaseY + wall.h - 0.1) continue;
    const hw = wall.w * 0.5;
    const hd = wall.d * 0.5;
    const cx = Math.max(wall.x - hw, Math.min(wall.x + hw, x));
    const cz = Math.max(wall.z - hd, Math.min(wall.z + hd, z));
    if (Math.hypot(x - cx, z - cz) < minR) return true;
  }
  for (const pillar of level.pillars) {
    if (!pillar.solid) continue;
    const pBaseY = pillar.y ?? 0;
    if (currentY < pBaseY - 0.55 || currentY > pBaseY + pillar.height - 0.1) continue;
    if (Math.hypot(x - pillar.x, z - pillar.z) < minR + pillar.radius) return true;
  }
  return false;
}

export function resolvePosition(
  prevX: number,
  prevZ: number,
  candX: number,
  candZ: number,
  level: LevelDef,
  state: SimState,
): Vec2 {
  if (level.voidFall) {
    return resolveSolidObstacles(candX, candZ, state.y, level, state);
  }

  let x = candX;
  let z = candZ;
  const refY = state.y;

  if (!isPointWalkable(x, z, level, state, refY)) {
    const slideXOk = isPointWalkable(x, prevZ, level, state, refY);
    const slideZOk = isPointWalkable(prevX, z, level, state, refY);
    if (slideXOk && !slideZOk) {
      z = prevZ;
    } else if (slideZOk && !slideXOk) {
      x = prevX;
    } else if (slideXOk && slideZOk) {
      const dxX = Math.abs(x - prevX);
      const dzZ = Math.abs(z - prevZ);
      if (dxX >= dzZ) z = prevZ;
      else x = prevX;
    } else if (isPointWalkable(prevX, prevZ, level, state, refY)) {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 6; i++) {
        const mid = (lo + hi) * 0.5;
        const mx = prevX + (x - prevX) * mid;
        const mz = prevZ + (z - prevZ) * mid;
        if (isPointWalkable(mx, mz, level, state, refY)) lo = mid;
        else hi = mid;
      }
      x = prevX + (x - prevX) * lo;
      z = prevZ + (z - prevZ) * lo;
    } else {
      const clamped = clampToNearestActiveDeck(x, z, refY, level, state);
      x = clamped.x;
      z = clamped.z;
    }
  }

  const afterObs = resolveSolidObstacles(x, z, refY, level, state);
  x = afterObs.x;
  z = afterObs.z;

  if (!isPointWalkable(x, z, level, state, refY)) {
    const clamped = clampToNearestActiveDeck(x, z, refY, level, state);
    x = clamped.x;
    z = clamped.z;
  }

  return { x, z };
}

/**
 * Sample N evenly spaced 3D points along the active trail from head (index 0) to tail tip (index count-1).
 */
export function sampleTrailPoints(
  state: SimState,
  count: number,
  customLength?: number,
): Vec3[] {
  const out: Vec3[] = [];
  const hist = state.history;
  if (hist.length === 0 || count <= 0) return out;

  const headDist = hist[hist.length - 1].dist;
  const reqLen = customLength ?? state.trailLength;
  const maxSpan = Math.min(reqLen, headDist - hist[0].dist);

  let hIdx = hist.length - 1;
  for (let i = 0; i < count; i++) {
    const frac = count === 1 ? 0 : i / (count - 1);
    const targetDist = headDist - frac * maxSpan;

    while (hIdx > 0 && hist[hIdx - 1].dist > targetDist) {
      hIdx--;
    }

    if (hIdx === 0) {
      out.push({ x: hist[0].x, y: hist[0].y, z: hist[0].z });
    } else {
      const a = hist[hIdx - 1];
      const b = hist[hIdx];
      const segLen = b.dist - a.dist;
      const t = segLen > 1e-6 ? Math.max(0, Math.min(1, (targetDist - a.dist) / segLen)) : 1;
      out.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        z: a.z + (b.z - a.z) * t,
      });
    }
  }

  return out;
}

/**
 * Sever 1 extra tail segment and leave it anchored right where the arrow & its trailing ribbon sit.
 */
export function severTail(state: SimState): SimEvent | null {
  const level = LEVELS[state.levelIndex];
  if (!level?.allowSever || state.cleared || state.falling || state.attachedNodes <= 0) {
    return null;
  }

  const dropLength = Math.min(state.trailLength, SEVERED_SEGMENT_LENGTH);
  const points = sampleTrailPoints(state, SEVERED_SAMPLE_COUNT, dropLength);
  if (points.length < 2) return null;

  const anchored: AnchoredTail = {
    id: `anc-${state.anchoredTails.length + 1}-${Math.round(state.elapsed * 1000)}`,
    points,
    anchorPos: { x: state.x, y: state.y, z: state.z },
    nodesCost: 1,
  };
  state.anchoredTails.push(anchored);

  state.attachedNodes = Math.max(0, state.attachedNodes - 1);
  state.targetTrailLength =
    INITIAL_TRAIL_LENGTH + state.attachedNodes * TRAIL_GROWTH_PER_NODE;
  state.trailLength = Math.min(state.trailLength, state.targetTrailLength);
  state.growthPulse = 0.75;
  state.hitstop = 0.03;

  return {
    type: 'tail_sever',
    x: state.x,
    y: state.y,
    z: state.z,
    count: state.anchoredTails.length,
  };
}

/**
 * Recall all anchored severed tails back to the arrow, restoring full collected trail length!
 */
export function recallTails(state: SimState): SimEvent | null {
  if (state.cleared || state.falling || state.anchoredTails.length === 0) {
    return null;
  }

  const recalledCount = state.anchoredTails.length;
  state.anchoredTails = [];
  state.attachedNodes = state.collectedIds.size;
  state.targetTrailLength =
    INITIAL_TRAIL_LENGTH + state.attachedNodes * TRAIL_GROWTH_PER_NODE;
  state.growthPulse = 1.0;

  return {
    type: 'tail_recall',
    x: state.x,
    y: state.y,
    z: state.z,
    count: recalledCount,
  };
}

/**
 * Check if any point along the arrow, its active trail, OR any anchored severed tail covers (tx, ty, tz).
 */
export function isTrailCoveringPoint(
  state: SimState,
  tx: number,
  tz: number,
  radius: number,
  ty = 0,
): boolean {
  const rSq = radius * radius;

  // 1. Arrow head
  if (Math.abs(state.y - ty) <= VERTICAL_TRIGGER_TOL) {
    const headDx = state.x - tx;
    const headDz = state.z - tz;
    if (headDx * headDx + headDz * headDz <= rSq) return true;
  }

  // 2. Anchored severed tails left on the floor
  for (const anc of state.anchoredTails) {
    for (let i = 0; i < anc.points.length; i++) {
      const p = anc.points[i];
      if (Math.abs(p.y - ty) > VERTICAL_TRIGGER_TOL) continue;
      const dx = p.x - tx;
      const dz = p.z - tz;
      if (dx * dx + dz * dz <= rSq) return true;
    }
  }

  // 3. Active attached trail samples
  const hist = state.history;
  if (hist.length === 0) return false;

  const headDist = hist[hist.length - 1].dist;
  const minDist = headDist - state.trailLength;

  for (let i = hist.length - 1; i >= 0; i--) {
    const s = hist[i];
    if (s.dist < minDist) {
      if (i + 1 < hist.length) {
        const next = hist[i + 1];
        const segLen = next.dist - s.dist;
        const t = segLen > 1e-6 ? (minDist - s.dist) / segLen : 1;
        const ex = s.x + (next.x - s.x) * t;
        const ey = s.y + (next.y - s.y) * t;
        const ez = s.z + (next.z - s.z) * t;
        if (Math.abs(ey - ty) <= VERTICAL_TRIGGER_TOL) {
          const dx = ex - tx;
          const dz = ez - tz;
          if (dx * dx + dz * dz <= rSq) return true;
        }
      }
      break;
    }
    if (Math.abs(s.y - ty) > VERTICAL_TRIGGER_TOL) continue;
    const dx = s.x - tx;
    const dz = s.z - tz;
    if (dx * dx + dz * dz <= rSq) return true;
  }

  return false;
}

export function stepSimulation(
  state: SimState,
  input: InputVector,
  rawDt: number,
): SimEvent[] {
  const events: SimEvent[] = [];
  const realDt = Math.min(Math.max(rawDt, 0), 0.05);
  if (state.cleared) return events;

  // Real-time countdown for Act III 3x Time-Slow (10s duration, 30s cooldown)
  const isTimeSlow = state.timeSlowRemaining > 0;
  if (isTimeSlow) {
    state.timeSlowRemaining = Math.max(0, state.timeSlowRemaining - realDt);
    if (state.timeSlowRemaining <= 0) {
      state.timeSlowCooldown = TIME_SLOW_COOLDOWN;
      events.push({
        type: 'time_slow_off',
        x: state.x,
        y: state.y,
        z: state.z,
      });
    }
  } else if (state.timeSlowCooldown > 0) {
    state.timeSlowCooldown = Math.max(0, state.timeSlowCooldown - realDt);
  }

  // Dilated physics timestep (3x slower during Time-Slow!)
  const dt = isTimeSlow ? realDt / TIME_SLOW_FACTOR : realDt;

  if (state.hitstop > 0) {
    state.hitstop = Math.max(0, state.hitstop - realDt);
    return events;
  }

  const level = LEVELS[state.levelIndex];
  state.elapsed += realDt;

  // Handle plunging into the Gothic abyssal void
  if (state.falling) {
    state.fallTimer += dt;
    state.fallY -= (6.2 + state.fallTimer * 26.0) * dt;
    state.x += Math.cos(state.angle) * state.speed * 0.28 * dt;
    state.z += Math.sin(state.angle) * state.speed * 0.28 * dt;
    if (state.fallTimer >= VOID_FALL_DURATION) {
      resetAfterVoidFall(state);
      events.push({
        type: 'void_respawn',
        x: state.x,
        y: state.y,
        z: state.z,
      });
    }
    return events;
  }

  if (state.portalCooldown > 0) {
    state.portalCooldown = Math.max(0, state.portalCooldown - dt);
  }

  // 1. Omnidirectional snake-like steering & velocity (with subtle slope grade feel!)
  let angularVelocity = 0;
  if (input.mag > 0.08) {
    const desiredAngle = Math.atan2(input.z, input.x);
    const diff = normalizeAngle(desiredAngle - state.angle);
    const maxTurn = PLAYER_TURN_RATE * dt;
    const appliedTurn = Math.max(-maxTurn, Math.min(maxTurn, diff));
    state.angle = normalizeAngle(state.angle + appliedTurn);
    angularVelocity = appliedTurn / Math.max(dt, 1e-4);

    const alignmentFactor = Math.max(0.55, Math.cos(diff * 0.65));
    // Uphill feels weighted (0.86x), downhill gives smooth architectural glide (1.22x)
    const gradeMultiplier = Math.max(0.84, Math.min(1.24, 1 - state.pitchAngle * 0.45));
    const targetSpeed =
      PLAYER_MAX_SPEED * Math.min(1, input.mag) * alignmentFactor * gradeMultiplier;
    const accelRate = targetSpeed >= state.speed ? PLAYER_ACCEL : PLAYER_DECEL;
    state.speed += (targetSpeed - state.speed) * Math.min(1, accelRate * dt);
  } else {
    state.speed = Math.max(0, state.speed - PLAYER_DECEL * dt);
  }

  const targetBank = Math.max(-0.32, Math.min(0.32, -angularVelocity * 0.045));
  state.bankAngle += (targetBank - state.bankAngle) * Math.min(1, 10 * dt);

  // 2. Advance position (sliding guardrail on Act I/II/IV; open abyssal edges on Act III!)
  const prevX = state.x;
  const prevY = state.y;
  const prevZ = state.z;
  const candX = prevX + Math.cos(state.angle) * state.speed * dt;
  const candZ = prevZ + Math.sin(state.angle) * state.speed * dt;

  const resolved = resolvePosition(prevX, prevZ, candX, candZ, level, state);
  state.x = resolved.x;
  state.z = resolved.z;

  // 2b. Resolve continuous 3D surface height Y (decks, arcs, slopes) & check void fall!
  const nextSurfaceY = getReachableSurfaceY(
    state.x,
    state.z,
    prevY,
    level,
    state,
    level.voidFall ? 0.05 : 0.08,
  );
  if (level.voidFall && nextSurfaceY === null) {
    state.falling = true;
    state.fallTimer = 0;
    state.fallY = state.y;
    state.falls += 1;
    events.push({
      type: 'void_fall',
      x: state.x,
      y: state.y,
      z: state.z,
      count: state.falls,
    });
    return events;
  }

  if (nextSurfaceY !== null) {
    state.y = nextSurfaceY;
  }

  const movedDx = state.x - prevX;
  const movedDy = state.y - prevY;
  const movedDz = state.z - prevZ;
  const horizDist = Math.hypot(movedDx, movedDz);
  const movedDist = Math.hypot(horizDist, movedDy);

  // Smoothly align arrow pitch with actual ramp surface slope (even when paused mid-ramp!)
  const geomPitch = getSlopePitchForHeading(
    state.x,
    state.z,
    state.y,
    state.angle,
    level,
    state,
  );
  const targetPitch =
    Math.abs(geomPitch) > 0.01
      ? geomPitch
      : horizDist > 1e-4
        ? Math.max(-0.5, Math.min(0.5, Math.atan2(movedDy, horizDist)))
        : 0;
  state.pitchAngle += (targetPitch - state.pitchAngle) * Math.min(1, 16 * dt);

  // 3. Record 3D trail history arc-length samples
  if (movedDist > 1e-5) {
    state.totalDistance += movedDist;
    const last = state.history[state.history.length - 1];
    if (!last || state.totalDistance - last.dist >= TRAIL_SAMPLE_STEP) {
      state.history.push({ x: state.x, y: state.y, z: state.z, dist: state.totalDistance });
    } else {
      last.x = state.x;
      last.y = state.y;
      last.z = state.z;
      last.dist = state.totalDistance;
    }

    const maxKeepDist = Math.max(state.targetTrailLength, getMaxTrailLengthForLevel(level)) + 4.0;
    while (
      state.history.length > 4 &&
      state.totalDistance - state.history[1].dist > maxKeepDist
    ) {
      state.history.shift();
    }
  }

  // 4. Smoothly interpolate current trailLength toward targetTrailLength
  if (state.trailLength < state.targetTrailLength) {
    state.trailLength = Math.min(state.targetTrailLength, state.trailLength + 2.8 * dt);
  } else if (state.trailLength > state.targetTrailLength) {
    state.trailLength = Math.max(state.targetTrailLength, state.trailLength - 4.2 * dt);
  }
  if (state.growthPulse > 0) {
    state.growthPulse = Math.max(0, state.growthPulse - dt * 1.4);
  }

  // 5. Check Modulor Node collectibles (elevation-aware!)
  for (const node of level.collectibles) {
    if (state.collectedIds.has(node.id)) continue;
    const nodeY = node.y ?? 0;
    if (Math.abs(state.y - nodeY) > VERTICAL_TRIGGER_TOL) continue;
    const dx = state.x - node.x;
    const dz = state.z - node.z;
    if (dx * dx + dz * dz <= COLLECT_RADIUS * COLLECT_RADIUS) {
      state.collectedIds.add(node.id);
      state.attachedNodes += 1;
      state.targetTrailLength =
        INITIAL_TRAIL_LENGTH + state.attachedNodes * TRAIL_GROWTH_PER_NODE;
      state.growthPulse = 1.0;
      state.hitstop = 0.035;
      events.push({
        type: 'collect',
        x: node.x,
        y: nodeY,
        z: node.z,
        count: state.collectedIds.size,
        total: level.collectibles.length,
      });
    }
  }

  // 6. Check Bronze Polarity Toggle Switches (elevation-aware, edge-triggered on step)
  for (const sw of level.switches ?? []) {
    const cd = state.switchCooldowns.get(sw.id) ?? 0;
    const swY = sw.y ?? 0;
    const dx = state.x - sw.x;
    const dz = state.z - sw.z;
    const inside =
      Math.abs(state.y - swY) <= VERTICAL_TRIGGER_TOL &&
      dx * dx + dz * dz <= sw.radius * sw.radius;

    if (inside && cd <= 0) {
      state.togglePolarity = state.togglePolarity === 0 ? 1 : 0;
      state.switchCooldowns.set(sw.id, 1.0);
      state.hitstop = 0.035;
      events.push({
        type: 'switch_toggle',
        x: sw.x,
        y: swY,
        z: sw.z,
        polarity: state.togglePolarity,
      });
    } else if (!inside && cd > 0) {
      state.switchCooldowns.set(sw.id, Math.max(0, cd - dt * 3.0));
    }
  }

  // 7. Check Paired Portal Archways (supports cross-elevation vertical warping!)
  if (state.portalCooldown <= 0 && level.portals && level.portals.length > 0) {
    for (const portal of level.portals) {
      const pY = portal.y ?? 0;
      if (Math.abs(state.y - pY) > VERTICAL_TRIGGER_TOL) continue;
      const dx = state.x - portal.x;
      const dz = state.z - portal.z;
      if (dx * dx + dz * dz <= portal.radius * portal.radius) {
        const target = level.portals.find((p) => p.id === portal.targetId);
        if (target) {
          const targetY = target.y ?? 0;
          state.x = target.x + target.exitOffset.x;
          state.y = targetY;
          state.z = target.z + target.exitOffset.z;
          state.angle = target.exitAngle;
          state.pitchAngle = 0;
          state.portalCooldown = 0.75;
          state.history = seedTrailHistory(
            state.x,
            state.y,
            state.z,
            state.angle,
            Math.max(INITIAL_TRAIL_LENGTH, state.trailLength),
          );
          state.totalDistance = Math.max(INITIAL_TRAIL_LENGTH, state.trailLength);
          state.hitstop = 0.04;
          events.push({
            type: 'portal_warp',
            x: state.x,
            y: state.y,
            z: state.z,
          });
          break;
        }
      }
    }
  }

  // 8. Evaluate Resonance & Hold Plates (elevation-aware!)
  for (const plateDef of level.plates) {
    const pState = state.plates.get(plateDef.id);
    if (!pState) continue;
    const plateY = plateDef.y ?? 0;
    const wasPressed = pState.pressed;
    const nowPressed = isTrailCoveringPoint(
      state,
      plateDef.x,
      plateDef.z,
      plateDef.radius + 0.14,
      plateY,
    );
    pState.pressed = nowPressed;
    if (nowPressed && !wasPressed) {
      events.push({
        type: 'plate_on',
        x: plateDef.x,
        y: plateY,
        z: plateDef.z,
        mechanismId: plateDef.mechanismId,
      });
    } else if (!nowPressed && wasPressed) {
      events.push({
        type: 'plate_off',
        x: plateDef.x,
        y: plateY,
        z: plateDef.z,
        mechanismId: plateDef.mechanismId,
      });
    }
  }

  // 9. Update Mechanisms (Latching & Hold Bridges / Gates / Dynamic Ramps)
  for (const mechDef of level.mechanisms) {
    const mState = state.mechanisms.get(mechDef.id);
    if (!mState) continue;

    let activeCount = 0;
    for (const p of state.plates.values()) {
      if (p.mechanismId === mechDef.id && p.pressed) {
        activeCount++;
      }
    }
    mState.activePlates = activeCount;

    if (mState.latched) {
      mState.progress = 1;
      continue;
    }

    const wasOpen = mState.progress >= 0.7;
    const allCovered = activeCount >= mState.totalPlates && mState.totalPlates > 0;
    if (allCovered) {
      mState.progress = Math.min(
        1,
        mState.progress + dt / Math.max(0.1, mechDef.chargeSeconds),
      );
      if (mState.progress >= 1 && mechDef.latchOnComplete) {
        mState.latched = true;
        state.hitstop = 0.05;
        events.push({
          type: 'mechanism_open',
          x: state.x,
          y: state.y,
          z: state.z,
          mechanismId: mechDef.id,
        });
      } else if (!mechDef.latchOnComplete && !wasOpen && mState.progress >= 0.7) {
        events.push({
          type: 'mechanism_open',
          x: state.x,
          y: state.y,
          z: state.z,
          mechanismId: mechDef.id,
        });
      }
    } else {
      mState.progress = Math.max(0, mState.progress - dt * 1.35);
      if (!mechDef.latchOnComplete && wasOpen && mState.progress < 0.7) {
        events.push({
          type: 'mechanism_close',
          x: state.x,
          y: state.y,
          z: state.z,
          mechanismId: mechDef.id,
        });
      }
    }
  }

  // 10. Check Sanctuary Goal completion (elevation-aware!)
  const goalY = level.goal.y ?? 0;
  if (Math.abs(state.y - goalY) <= VERTICAL_TRIGGER_TOL) {
    const goalDx = state.x - level.goal.x;
    const goalDz = state.z - level.goal.z;
    if (goalDx * goalDx + goalDz * goalDz <= level.goal.radius * level.goal.radius) {
      state.cleared = true;
      events.push({
        type: 'level_clear',
        x: level.goal.x,
        y: goalY,
        z: level.goal.z,
      });
    }
  }

  return events;
}

export function getMaxTrailLengthForLevel(level: LevelDef): number {
  return INITIAL_TRAIL_LENGTH + level.collectibles.length * TRAIL_GROWTH_PER_NODE;
}
