import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_TRAIL_LENGTH, LEVELS, TRAIL_GROWTH_PER_NODE } from './levels';
import {
  TIME_SLOW_COOLDOWN,
  TIME_SLOW_DURATION,
  activateTimeSlow,
  createInitialSimState,
  getMaxTrailLengthForLevel,
  getReachableSurfaceY,
  isBlockedBySolidObstacle,
  isPointInsideArc,
  isPointWalkable,
  recallTails,
  sampleTrailPoints,
  severTail,
  stepSimulation,
} from './simulation';

test('initial state starts with short arrow trail and survives idle without input', () => {
  const sim = createInitialSimState(0);
  assert.equal(sim.trailLength, INITIAL_TRAIL_LENGTH);
  assert.equal(sim.targetTrailLength, INITIAL_TRAIL_LENGTH);
  assert.equal(sim.cleared, false);

  const startX = sim.x;
  const startZ = sim.z;

  for (let i = 0; i < 180; i++) {
    stepSimulation(sim, { x: 0, z: 0, mag: 0 }, 1 / 60);
  }

  assert.equal(sim.cleared, false);
  assert.equal(sim.x, startX);
  assert.equal(sim.z, startZ);
});

test('omnidirectional steering moves arrow and records continuous trail history', () => {
  const sim = createInitialSimState(0);
  const startX = sim.x;
  const startZ = sim.z;

  const dir = Math.SQRT1_2;
  for (let i = 0; i < 48; i++) {
    stepSimulation(sim, { x: dir, z: -dir, mag: 1 }, 1 / 60);
  }

  assert.ok(sim.x > startX + 0.5, 'arrow moved east');
  assert.ok(sim.z < startZ - 0.5, 'arrow moved north');

  const pts = sampleTrailPoints(sim, 12);
  assert.equal(pts.length, 12);
  assert.ok(Math.hypot(pts[0].x - sim.x, pts[0].z - sim.z) < 0.05, 'trail starts at head');
  const tailSpan = Math.hypot(pts[11].x - pts[0].x, pts[11].z - pts[0].z);
  assert.ok(tailSpan > 1.0, 'trail extends behind arrow');
});

test('collecting Modulor Nodes progressively lengthens the vector trail', () => {
  const sim = createInitialSimState(0);
  const level = LEVELS[0];
  const node = level.collectibles[0];

  sim.x = node.x + 0.5;
  sim.z = node.z;
  sim.angle = Math.PI;
  const events = stepSimulation(sim, { x: -1, z: 0, mag: 1 }, 1 / 60);

  assert.ok(
    events.some((e) => e.type === 'collect'),
    'collect event emitted',
  );
  assert.equal(sim.collectedIds.size, 1);
  assert.equal(sim.attachedNodes, 1);
  assert.equal(
    sim.targetTrailLength,
    INITIAL_TRAIL_LENGTH + TRAIL_GROWTH_PER_NODE,
  );

  for (let i = 0; i < 60; i++) {
    stepSimulation(sim, { x: 0, z: 0, mag: 0 }, 1 / 60);
  }
  assert.ok(
    Math.abs(sim.trailLength - sim.targetTrailLength) < 1e-4,
    'trail length animates smoothly to new target',
  );
});

test('Act II severTail anchors ribbon on Hold Plate so arrow can leave and cross held bridge, and recallTails restores length', () => {
  const sim = createInitialSimState(4); // Chapter V: Loggia di Firenze
  const level = LEVELS[4];
  const holdPlate = level.plates[0];

  sim.collectedIds.add(level.collectibles[0].id);
  sim.attachedNodes = 1;
  sim.targetTrailLength = INITIAL_TRAIL_LENGTH + TRAIL_GROWTH_PER_NODE;
  sim.trailLength = sim.targetTrailLength;

  sim.x = holdPlate.x;
  sim.z = holdPlate.z;
  sim.history.push({ x: sim.x, y: 0, z: sim.z, dist: sim.totalDistance + 0.5 });
  sim.totalDistance += 0.5;

  const ev = severTail(sim);
  assert.ok(ev && ev.type === 'tail_sever', 'tail_sever event emitted');
  assert.equal(sim.anchoredTails.length, 1);
  assert.equal(sim.attachedNodes, 0);

  sim.x = 0;
  sim.z = 2.0;
  sim.angle = -Math.PI / 2;

  for (let i = 0; i < 30; i++) {
    stepSimulation(sim, { x: 0, z: 0, mag: 0 }, 1 / 60);
  }

  assert.equal(sim.plates.get(holdPlate.id)?.pressed, true, 'anchored tail holds plate down remotely');
  assert.equal(isPointWalkable(0, -1.1, level, sim), true, 'held bridge stays raised and walkable');

  for (let i = 0; i < 180; i++) {
    stepSimulation(sim, { x: 0, z: -1, mag: 1 }, 1 / 60);
    if (sim.cleared) break;
  }
  assert.equal(sim.cleared, true, 'arrow crossed held bridge into sanctuary goal');

  const sim2 = createInitialSimState(5);
  sim2.collectedIds.add(LEVELS[5].collectibles[0].id);
  sim2.collectedIds.add(LEVELS[5].collectibles[1].id);
  sim2.attachedNodes = 2;
  sim2.trailLength = INITIAL_TRAIL_LENGTH + 2 * TRAIL_GROWTH_PER_NODE;
  sim2.targetTrailLength = sim2.trailLength;
  severTail(sim2);
  assert.equal(sim2.attachedNodes, 1);
  assert.equal(sim2.anchoredTails.length, 1);

  const recEv = recallTails(sim2);
  assert.ok(recEv && recEv.type === 'tail_recall');
  assert.equal(sim2.anchoredTails.length, 0);
  assert.equal(sim2.attachedNodes, 2);
});

test('Act II Villa Rotonda allows two separate anchored tails on West and East Hold Plates simultaneously', () => {
  const sim = createInitialSimState(7); // Chapter VIII
  const level = LEVELS[7];
  const [westPlate, eastPlate] = level.plates;

  sim.collectedIds.add(level.collectibles[0].id);
  sim.collectedIds.add(level.collectibles[1].id);
  sim.attachedNodes = 2;
  sim.trailLength = INITIAL_TRAIL_LENGTH + 2 * TRAIL_GROWTH_PER_NODE;
  sim.targetTrailLength = sim.trailLength;

  sim.x = westPlate.x;
  sim.z = westPlate.z;
  sim.history.push({ x: sim.x, y: 0, z: sim.z, dist: sim.totalDistance + 0.5 });
  sim.totalDistance += 0.5;
  assert.ok(severTail(sim));

  sim.x = eastPlate.x;
  sim.z = eastPlate.z;
  sim.history.push({ x: sim.x, y: 0, z: sim.z, dist: sim.totalDistance + 0.5 });
  sim.totalDistance += 0.5;
  assert.ok(severTail(sim));

  assert.equal(sim.anchoredTails.length, 2);

  sim.x = 0;
  sim.z = -2.8;
  for (let i = 0; i < 40; i++) {
    stepSimulation(sim, { x: 0, z: 0, mag: 0 }, 1 / 60);
  }
  assert.equal(isPointWalkable(0, -5.2, level, sim), true, 'dual-tail held bridge is walkable');
});

test('Act II Polarity Switch toggles A/B bridges and Portals warp arrow while preserving anchored tails', () => {
  const simSw = createInitialSimState(6);
  const lvlSw = LEVELS[6];
  const sw = lvlSw.switches![0];
  assert.equal(simSw.togglePolarity, 0);
  assert.equal(isPointWalkable(-4.8, 2.4, lvlSw, simSw), true, 'Polarity A west bridge starts open');
  assert.equal(isPointWalkable(4.8, 2.4, lvlSw, simSw), false, 'Polarity B east bridge starts closed');

  simSw.x = sw.x;
  simSw.z = sw.z;
  const swEvents = stepSimulation(simSw, { x: 0, z: 0, mag: 0 }, 1 / 60);
  assert.ok(swEvents.some((e) => e.type === 'switch_toggle'));
  assert.equal(simSw.togglePolarity, 1);
  assert.equal(isPointWalkable(-4.8, 2.4, lvlSw, simSw), false, 'Polarity A closes after flip');
  assert.equal(isPointWalkable(4.8, 2.4, lvlSw, simSw), true, 'Polarity B opens after flip');

  const simPt = createInitialSimState(8);
  const lvlPt = LEVELS[8];
  const portalA = lvlPt.portals![0];
  const portalB = lvlPt.portals![1];

  simPt.x = portalA.x;
  simPt.z = portalA.z;
  const ptEvents = stepSimulation(simPt, { x: 0, z: 0, mag: 0 }, 1 / 60);
  assert.ok(ptEvents.some((e) => e.type === 'portal_warp'), 'portal warp triggered');
  assert.ok(
    Math.hypot(
      simPt.x - (portalB.x + portalB.exitOffset.x),
      simPt.z - (portalB.z + portalB.exitOffset.z),
    ) < 0.25,
    'arrow emerged cleanly at destination portal',
  );
});

test('Act III curved ArcDeck geometry and open-edge void fall + respawn physics work accurately', () => {
  const ch12 = LEVELS[11]; // Chapter XII: Arc-Boutant Gothique
  const westArc = ch12.arcs![0];

  assert.equal(isPointInsideArc(-4.2, 3.0, westArc), true, 'west arc apex is walkable');
  assert.equal(isPointInsideArc(0, 3.0, westArc), false, 'abyss center inside arc is void');
  assert.equal(isPointInsideArc(4.2, 3.0, westArc), false, 'opposite east side outside sweep is void');

  const sim = createInitialSimState(11);
  sim.angle = 0;
  let sawFall = false;
  let sawRespawn = false;

  for (let i = 0; i < 160; i++) {
    const evs = stepSimulation(sim, { x: 1, z: 0, mag: 1 }, 1 / 60);
    if (evs.some((e) => e.type === 'void_fall')) sawFall = true;
    if (evs.some((e) => e.type === 'void_respawn')) {
      sawRespawn = true;
      break;
    }
  }

  assert.equal(sawFall, true, 'stepping off Act III ledge emits void_fall');
  assert.equal(sawRespawn, true, 'after plunge animation, player respawns cleanly at spawn');
  assert.equal(sim.falls, 1, 'fall counter increments and persists across respawn');
  assert.equal(sim.falling, false, 'respawned player is no longer falling');
  assert.ok(
    Math.hypot(sim.x - ch12.spawn.x, sim.z - ch12.spawn.z) < 0.05,
    'respawn returns arrow to chapter spawn',
  );
});

test('Act III 3x Time-Slow runs 10s, slows movement 3x, enters 30s cooldown, and re-enables cleanly', () => {
  const simNormal = createInitialSimState(11);
  const simSlow = createInitialSimState(11);

  const actEv = activateTimeSlow(simSlow);
  assert.ok(actEv && actEv.type === 'time_slow_on', 'time_slow_on emitted on Act III');
  assert.equal(simSlow.timeSlowRemaining, TIME_SLOW_DURATION);
  assert.equal(activateTimeSlow(simSlow), null, 'cannot double-activate while active');

  // Clear brief shatter hitstop and compare steady-state straight-line displacement at max cruise speed
  simSlow.hitstop = 0;
  simNormal.angle = -Math.PI / 2;
  simSlow.angle = -Math.PI / 2;
  simNormal.speed = 6.2;
  simSlow.speed = 6.2;
  for (let i = 0; i < 12; i++) {
    stepSimulation(simNormal, { x: 0, z: -1, mag: 1 }, 1 / 60);
    stepSimulation(simSlow, { x: 0, z: -1, mag: 1 }, 1 / 60);
  }
  const distNormal = Math.abs(simNormal.z - LEVELS[11].spawn.z);
  const distSlow = Math.abs(simSlow.z - LEVELS[11].spawn.z);
  const ratio = distNormal / Math.max(1e-4, distSlow);
  assert.ok(ratio > 2.95 && ratio < 3.05, `Time-Slow reduces travel speed 3x (actual ${ratio.toFixed(2)}x)`);

  // Advance remaining ~9.6 real seconds -> emits time_slow_off and enters 30s cooldown
  let sawOff = false;
  for (let i = 0; i < 600; i++) {
    const evs = stepSimulation(simSlow, { x: 0, z: 0, mag: 0 }, 1 / 60);
    if (evs.some((e) => e.type === 'time_slow_off')) {
      sawOff = true;
      break;
    }
  }
  assert.equal(sawOff, true, 'time_slow_off emitted after 10s');
  assert.equal(simSlow.timeSlowRemaining, 0);
  assert.ok(simSlow.timeSlowCooldown > TIME_SLOW_COOLDOWN - 0.1, '30s cooldown starts immediately');
  assert.equal(activateTimeSlow(simSlow), null, 'blocked during cooldown');

  // Advance 30.1 real seconds -> cooldown finishes and Time-Slow can be activated again
  for (let i = 0; i < 1810; i++) {
    stepSimulation(simSlow, { x: 0, z: 0, mag: 0 }, 1 / 60);
  }
  assert.equal(simSlow.timeSlowCooldown, 0, 'cooldown reaches 0 after 30s');
  assert.ok(activateTimeSlow(simSlow)?.type === 'time_slow_on', 're-activates cleanly after 30s');

  // Non-Act-III level cannot activate Time-Slow
  const simAct1 = createInitialSimState(0);
  assert.equal(activateTimeSlow(simAct1), null, 'Act I does not enable Time-Slow');
});

test('Act IV Slope elevation climb, ramp-overlap anti-sink, stationary pitch, 4 distinct styles & permanent Time-Slow work accurately', () => {
  // Chapter XVIII: Basilica Ramp climb from y=0 to y=1.8
  const simRamp = createInitialSimState(17);
  assert.equal(simRamp.y, 0);

  for (let i = 0; i < 240; i++) {
    stepSimulation(simRamp, { x: 0, z: -1, mag: 1 }, 1 / 60);
    if (simRamp.y >= 1.75) break;
  }
  assert.ok(simRamp.y > 1.7, `arrow climbed Act IV ramp to upper terrace (y=${simRamp.y.toFixed(2)})`);

  // Mid-slope stationary pitch check: stopping while facing uphill keeps positive nose-up pitch (never stabs into ramp!)
  const simMid = createInitialSimState(17);
  simMid.x = 0;
  simMid.z = 1.65; // midpoint of s18-main (-z ascending, yLow=0, yHigh=1.8)
  simMid.y = 0.9;
  simMid.angle = -Math.PI / 2; // facing uphill (-z)
  for (let i = 0; i < 30; i++) {
    stepSimulation(simMid, { x: 0, z: 0, mag: 0 }, 1 / 60);
  }
  assert.ok(
    simMid.pitchAngle > 0.25,
    `stationary uphill arrow stays tilted parallel to slope (pitch=${simMid.pitchAngle.toFixed(3)})`,
  );

  // Chapter XIX: Ramp-foot overlap zone (b19-north-lo y=0 overlaps s19-west-up ascending +z from z=-5.8 to -1.0)
  // Highest-reachable logic must lift hero ONTO the ramp instead of trapping at y=0 underneath!
  const ch19 = LEVELS[18];
  const simOver = createInitialSimState(18);
  const rampFootY = getReachableSurfaceY(-6.0, -5.0, 0, ch19, simOver);
  assert.ok(
    rampFootY !== null && rampFootY > 0.3,
    `ramp-foot overlap lifts hero onto ramp (y=${rampFootY}) instead of sinking at y=0`,
  );

  // True 3D Overpass/Underpass vertical separation at (0, 0) remains intact (gap 2.2 > MAX_STEP_HEIGHT)
  const lowY = getReachableSurfaceY(0, 0, 0, ch19, simOver);
  const highY = getReachableSurfaceY(0, 0, 2.2, ch19, simOver);
  assert.equal(lowY, 0, 'ground-level arrow stays on y=0 underpass beneath viaduct');
  assert.equal(highY, 2.2, 'elevated arrow stays on y=2.2 viaduct above underpass');

  // All 10 Act IV chapters permanently keep Time-Slow & Sever enabled and span all 4 requested styles!
  const act4Levels = LEVELS.filter((l) => l.act === 4);
  assert.equal(act4Levels.length, 10);
  const act4Themes = new Set(act4Levels.map((l) => l.theme));
  for (const requiredTheme of ['early_christian', 'roman', 'romanesque', 'byzantine'] as const) {
    assert.ok(act4Themes.has(requiredTheme), `Act IV includes distinct architectural theme "${requiredTheme}"`);
  }
  for (const lvl of act4Levels) {
    assert.equal(lvl.allowSever, true, `${lvl.id} keeps allowSever active`);
    assert.equal(lvl.allowTimeSlow, true, `${lvl.id} keeps allowTimeSlow active`);
    const s = createInitialSimState(lvl.index);
    assert.ok(activateTimeSlow(s)?.type === 'time_slow_on', `${lvl.id} activates 3x Time-Slow cleanly`);
  }
});

test('Act V Ancient Wonders has 6 large northward synthesis levels (2 Greek, 2 Egyptian, 2 Ancient Rome) preserving all mechanics', () => {
  const act5Levels = LEVELS.filter((l) => l.act === 5);
  assert.equal(act5Levels.length, 6, 'Act V has exactly 6 grand synthesis chapters');

  const themeCounts = new Map<string, number>();
  for (const lvl of act5Levels) {
    themeCounts.set(lvl.theme, (themeCounts.get(lvl.theme) ?? 0) + 1);
    assert.equal(lvl.allowSever, true, `${lvl.id} preserves Sever/Recall`);
    assert.equal(lvl.allowTimeSlow, true, `${lvl.id} preserves 3x Time-Slow`);
    assert.ok(
      lvl.bounds.maxZ - lvl.bounds.minZ >= 40,
      `${lvl.id} spans large northward map (depth=${lvl.bounds.maxZ - lvl.bounds.minZ})`,
    );
    assert.ok(
      (lvl.goal.y ?? 0) >= 4.5,
      `${lvl.id} ascends tall multi-tier architecture (goalY=${lvl.goal.y})`,
    );
    const s = createInitialSimState(lvl.index);
    assert.ok(
      activateTimeSlow(s)?.type === 'time_slow_on',
      `${lvl.id} activates 3x Time-Slow cleanly`,
    );
  }

  assert.equal(themeCounts.get('greek'), 2, '2 Ancient Greek chapters');
  assert.equal(themeCounts.get('egyptian'), 2, '2 Ancient Egyptian chapters');
  assert.equal(themeCounts.get('ancient_rome'), 2, '2 Ancient Imperial Rome chapters');
});

test('all 33 levels (Acts I-V) have valid spawns, solvable multi-plate spans, and 3D continuous paths to goal', () => {
  assert.equal(
    LEVELS.length,
    33,
    '4 Corbusier + 7 Renaissance + 6 Gothic + 10 Romanesque-Byzantine + 6 Ancient Wonders = 33 total levels',
  );
  const step = 0.35;

  for (const level of LEVELS) {
    const sim = createInitialSimState(level.index);
    const spawnY = level.spawn.y ?? 0;
    assert.ok(
      getReachableSurfaceY(level.spawn.x, level.spawn.z, spawnY, level, sim) !== null,
      `Level ${level.id} spawn (${level.spawn.x}, ${spawnY}, ${level.spawn.z}) must be walkable`,
    );

    const maxTrail = getMaxTrailLengthForLevel(level);
    for (const mech of level.mechanisms) {
      const mPlates = level.plates.filter((p) => p.mechanismId === mech.id);
      if (mech.latchOnComplete && mPlates.length >= 2) {
        let chainLen = 0;
        for (let i = 1; i < mPlates.length; i++) {
          chainLen += Math.hypot(
            mPlates[i].x - mPlates[i - 1].x,
            mPlates[i].z - mPlates[i - 1].z,
          );
        }
        const edgeToEdge = chainLen - (mPlates[0].radius + mPlates[mPlates.length - 1].radius);
        assert.ok(
          edgeToEdge > INITIAL_TRAIL_LENGTH,
          `Level ${level.id} mech ${mech.id} edge-to-edge (${edgeToEdge.toFixed(2)}) > initial trail`,
        );
        assert.ok(
          edgeToEdge + 0.8 < maxTrail,
          `Level ${level.id} mech ${mech.id} edge-to-edge (${edgeToEdge.toFixed(2)}) < max trail (${maxTrail.toFixed(2)})`,
        );
      }
    }

    // Open all mechanisms to verify full 3D topological connectivity across decks, arcs, slopes & portals
    for (const m of sim.mechanisms.values()) {
      m.latched = true;
      m.progress = 1;
    }

    const polaritiesToTest: Array<0 | 1> =
      level.switches && level.switches.length > 0 ? [0, 1] : [0];

    const yBucket = (y: number) => Math.round(y * 4); // 0.25u vertical buckets for 3D overpass separation
    const toKey = (ix: number, iz: number, yb: number) => `${ix},${iz},${yb}`;
    const startIx = Math.round(level.spawn.x / step);
    const startIz = Math.round(level.spawn.z / step);
    const startYb = yBucket(spawnY);
    const queue: Array<[number, number, number]> = [[startIx, startIz, spawnY]];
    const visited = new Set<string>([toKey(startIx, startIz, startYb)]);
    const visitedPts: Array<[number, number, number]> = [
      [startIx * step, startIz * step, spawnY],
    ];

    const goalY = level.goal.y ?? 0;

    while (queue.length > 0) {
      const [cx, cz, cy] = queue.shift()!;
      const wx = cx * step;
      const wz = cz * step;

      for (const p of level.portals ?? []) {
        const py = p.y ?? 0;
        if (Math.hypot(wx - p.x, wz - p.z) <= p.radius + 0.35 && Math.abs(cy - py) <= 0.75) {
          const target = level.portals!.find((tp) => tp.id === p.targetId);
          if (target) {
            const ty = target.y ?? 0;
            const tx = Math.round((target.x + target.exitOffset.x) / step);
            const tz = Math.round((target.z + target.exitOffset.z) / step);
            const tk = toKey(tx, tz, yBucket(ty));
            if (!visited.has(tk)) {
              visited.add(tk);
              queue.push([tx, tz, ty]);
              visitedPts.push([tx * step, tz * step, ty]);
            }
          }
        }
      }

      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = cx + dx;
        const nz = cz + dz;
        const nwx = nx * step;
        const nwz = nz * step;
        if (
          nwx < level.bounds.minX ||
          nwx > level.bounds.maxX ||
          nwz < level.bounds.minZ ||
          nwz > level.bounds.maxZ
        ) {
          continue;
        }
        for (const pol of polaritiesToTest) {
          sim.togglePolarity = pol;
          if (!isPointWalkable(nwx, nwz, level, sim, cy)) continue;
          const ny = getReachableSurfaceY(nwx, nwz, cy, level, sim);
          if (ny === null) continue;
          if (isBlockedBySolidObstacle(nwx, nwz, ny, level, sim)) continue;
          const key = toKey(nx, nz, yBucket(ny));
          if (!visited.has(key)) {
            visited.add(key);
            queue.push([nx, nz, ny]);
            visitedPts.push([nwx, nwz, ny]);
          }
        }
      }
    }

    const canReach = (tx: number, tz: number, ty: number, tol: number) =>
      visitedPts.some(
        ([vx, vz, vy]) => Math.hypot(vx - tx, vz - tz) <= tol && Math.abs(vy - ty) <= 0.85,
      );

    assert.equal(
      canReach(level.goal.x, level.goal.z, goalY, level.goal.radius + 0.25),
      true,
      `Level ${level.id} must have a collision-free 3D walkable path from spawn to goal`,
    );
    for (const c of level.collectibles) {
      assert.equal(
        canReach(c.x, c.z, c.y ?? 0, 0.92),
        true,
        `Level ${level.id} collectible ${c.id} must be reachable without wall blockage`,
      );
    }
    for (const p of level.plates) {
      assert.equal(
        canReach(p.x, p.z, p.y ?? 0, p.radius + 0.3),
        true,
        `Level ${level.id} plate ${p.id} must be reachable without wall blockage`,
      );
    }
    for (const sw of level.switches ?? []) {
      assert.equal(
        canReach(sw.x, sw.z, sw.y ?? 0, sw.radius + 0.3),
        true,
        `Level ${level.id} switch ${sw.id} must be reachable without wall blockage`,
      );
    }
  }
});
