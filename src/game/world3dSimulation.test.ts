// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  THEME_RIG_PALETTES,
  buildArticulatedHumanoid,
  createActorAnimController,
  type VisualThemeId,
} from '../components/scene3d';
import {
  ARENA_CENTER_WORLD,
  ArenaDuelSimulator,
  BarbarianFrontierSimulator,
  HEIR_ATTACK_DURATION,
  NpcCrowdController,
  SOVEREIGN_BOUNDS,
  computeCitizenPatrolPose,
  computeHeirCourtyardPose,
  computeHouseholdHoundPatrolPose,
  computeSoftwareGlCooldownMs,
  computeSovereignStep,
  computeSpousePatrolPose,
  computeStructuralSceneKey,
  isStraightWalkable,
  isWalkableWorldPoint,
  isSoftwareWebGLRendererName,
  resolveCitizenArchetype,
  resolveSovereignRigOptions,
  routeWalkTarget,
  shouldThrottleSoftwareFrame,
} from '../components/world3d';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';

const TEST_PROFILE = {
  name: 'Aurelia Vance',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'justiciar' as const,
  sigilId: 'aquila' as const,
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['computeStructuralSceneKey ignores volatile campaign fields and reacts to structural changes', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const keyBase = computeStructuralSceneKey(base, 'Civis Aspirans');

  // Volatile mutations must NOT change structural key
  const volatileMutated = {
    ...base,
    dinarii: base.dinarii + 9999,
    dominance: 87,
    cycle: base.cycle + 12,
    ethicalScore: -44,
    polityTick: base.polityTick + 50,
    xp: base.xp + 500,
    level: base.level + 3,
    stats: { ...base.stats, schemesExecuted: base.stats.schemesExecuted + 7 },
  };
  assert.equal(
    computeStructuralSceneKey(volatileMutated, 'Civis Aspirans'),
    keyBase,
  );

  // Structural mutations MUST change structural key
  assert.notEqual(
    computeStructuralSceneKey({ ...base, visualTheme: 'cyber_cyan' }, 'Civis Aspirans'),
    keyBase,
  );
  assert.notEqual(
    computeStructuralSceneKey(
      { ...base, profile: { ...base.profile, gender: 'male' } },
      'Civis Aspirans',
    ),
    keyBase,
  );
  assert.notEqual(
    computeStructuralSceneKey(base, 'Consiliarius Legalis'),
    keyBase,
  );
  assert.notEqual(
    computeStructuralSceneKey({ ...base, gladiatorWins: base.gladiatorWins + 1 }, 'Civis Aspirans'),
    keyBase,
  );
  assert.notEqual(
    computeStructuralSceneKey(
      {
        ...base,
        rivalFactions: base.rivalFactions.map((r, i) =>
          i === 0 ? { ...r, disenfranchised: !r.disenfranchised } : r,
        ),
      },
      'Civis Aspirans',
    ),
    keyBase,
  );
}],
  ['computeStructuralSceneKey ignores an influence-only rival mutation (label repaints in place)', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const keyBase = computeStructuralSceneKey(base, 'Civis Aspirans');
  const mutated = {
    ...base,
    rivalFactions: base.rivalFactions.map((r, i) =>
      i === 0 ? { ...r, influence: Math.min(100, r.influence + 3) } : r,
    ),
  };
  assert.notEqual(
    mutated.rivalFactions[0].influence,
    base.rivalFactions[0].influence,
    'the fixture must actually move rival influence',
  );
  assert.equal(
    computeStructuralSceneKey(mutated, 'Civis Aspirans'),
    keyBase,
  );
}],
  ['computeStructuralSceneKey follows the living roll across one advanceGlobalCycle; influence stays volatile and a disenfranchised flip still changes it', () => {
  const base = createInitialCampaign(TEST_PROFILE);
  const keyBase = computeStructuralSceneKey(base, 'Civis Aspirans');
  const advanced = advanceGlobalCycle(base);
  assert.notEqual(
    advanced.rivalFactions[0].influence,
    base.rivalFactions[0].influence,
    'one cycle must move rival influence (the volatile field this key excludes)',
  );
  const keyAdvanced = computeStructuralSceneKey(advanced, 'Civis Aspirans');
  assert.ok(
    advanced.autonomousAgents.length <= base.autonomousAgents.length,
    'the cull can only shrink the living roll',
  );
  if (advanced.autonomousAgents.length !== base.autonomousAgents.length) {
    // Wave 201 — the Imperator's cull takes citizens off the roll each cycle.
    // The dead must lose their rigs, so a changed roll SHOULD rebuild the cast.
    assert.notEqual(keyAdvanced, keyBase, 'the cull changes the roll and therefore the key');
  } else {
    assert.equal(keyAdvanced, keyBase, 'a cycle that leaves the roll intact never rebuilds the cast');
  }
  // What stays volatile: an influence-only move on the SAME living roll.
  const influenceShifted = {
    ...advanced,
    rivalFactions: advanced.rivalFactions.map((r, i) =>
      i === 0 ? { ...r, influence: Math.min(100, r.influence + 3) } : r,
    ),
  };
  assert.equal(computeStructuralSceneKey(influenceShifted, 'Civis Aspirans'), keyAdvanced);
  const flipped = {
    ...advanced,
    rivalFactions: advanced.rivalFactions.map((r, i) =>
      i === 0 ? { ...r, disenfranchised: !r.disenfranchised } : r,
    ),
  };
  assert.notEqual(
    computeStructuralSceneKey(flipped, 'Civis Aspirans'),
    keyAdvanced,
  );
}],
  ['resolveSovereignRigOptions & resolveCitizenArchetype map genders, themes, and citizen roles accurately', () => {
  const themes = Object.keys(THEME_RIG_PALETTES) as VisualThemeId[];
  for (const visualTheme of themes) {
    for (const gender of ['male', 'female'] as const) {
      const camp = {
        ...createInitialCampaign({ ...TEST_PROFILE, gender }),
        visualTheme,
      };
      const opts = resolveSovereignRigOptions(camp, true, false);
      assert.equal(opts.archetype, 'sovereign');
      assert.equal(opts.gender, gender);
      assert.equal(opts.visualTheme, visualTheme);
      assert.equal(opts.castShadow, true);
      assert.equal(opts.receiveShadow, false);
      const rig = buildArticulatedHumanoid(opts);
      assert.equal(rig.kind, 'humanoid');
      assert.ok(rig.parts.halo);
      rig.dispose();
    }
  }

  assert.equal(resolveCitizenArchetype('custos_umbrae'), 'shadow_agent');
  assert.equal(resolveCitizenArchetype('consiliarius_legalis'), 'councillor');
  assert.equal(resolveCitizenArchetype('consiliarius_ethicorum'), 'councillor');
  assert.equal(resolveCitizenArchetype('consiliarius_integritatis'), 'councillor');
  assert.equal(resolveCitizenArchetype('legifer'), 'councillor');
  assert.equal(resolveCitizenArchetype('civis_merchant'), 'citizen');
  assert.equal(resolveCitizenArchetype('civis_gladiator'), 'citizen');
  assert.equal(resolveCitizenArchetype('vetting_agent'), 'citizen');
}],
  ['computeSovereignStep enforces bounds, acropolis elevation, WASD/target locomotion, and NaN dt safety', () => {
  // WASD north toward Palace Acropolis
  let x = 0;
  let z = -1.5;
  let yaw = 0;
  for (let i = 0; i < 10; i++) {
    const step = computeSovereignStep({
      x,
      z,
      targetX: 5,
      targetZ: 5,
      yaw,
      pressedKeys: new Set(['w']),
      dt: 0.05,
    });
    x = step.x;
    z = step.z;
    yaw = step.yaw;
    assert.equal(step.moving, true);
    assert.equal(step.targetX, null);
    assert.equal(step.targetZ, null);
  }
  const onPlinth = computeSovereignStep({
    x,
    z,
    targetX: null,
    targetZ: null,
    yaw,
    pressedKeys: new Set(),
    dt: 0.05,
  });
  assert.equal(onPlinth.onAcropolis, true);
  assert.equal(onPlinth.y, 1.1);
  assert.equal(onPlinth.moving, false);

  // Bounds clamping
  const clamped = computeSovereignStep({
    x: -50,
    z: -99,
    targetX: null,
    targetZ: null,
    yaw: 0,
    pressedKeys: new Set(['a', 'w']),
    dt: Number.NaN,
  });
  assert.ok(clamped.x >= SOVEREIGN_BOUNDS.minX && clamped.x <= SOVEREIGN_BOUNDS.maxX);
  assert.ok(clamped.z >= SOVEREIGN_BOUNDS.minZ && clamped.z <= SOVEREIGN_BOUNDS.maxZ);
  assert.equal(clamped.y, 0.02);

  // Click-to-walk arrival
  let walk = computeSovereignStep({
    x: 0,
    z: 0,
    targetX: 0.5,
    targetZ: 0,
    yaw: 0,
    pressedKeys: new Set(),
    dt: 0.05,
  });
  assert.equal(walk.moving, true);
  for (let i = 0; i < 6; i++) {
    walk = computeSovereignStep({
      x: walk.x,
      z: walk.z,
      targetX: walk.targetX,
      targetZ: walk.targetZ,
      yaw: walk.yaw,
      pressedKeys: new Set(),
      dt: 0.05,
    });
  }
  assert.equal(walk.moving, false);
  assert.equal(walk.targetX, null);
}],
  ['walkable land mask rejects ocean corners and keeps WASD on the shore', () => {
  assert.equal(isWalkableWorldPoint(0, 1), true, 'main island centre');
  assert.equal(isWalkableWorldPoint(0, -16.2), true, 'Civic Quarter centre');
  assert.equal(isWalkableWorldPoint(21.5, 2), true, 'Asylum Isle centre');
  assert.equal(isWalkableWorldPoint(16.4, 2), true, 'east bridge deck');
  assert.equal(isWalkableWorldPoint(0, -11.2), true, 'north bridge deck');
  assert.equal(isWalkableWorldPoint(27.5, 8), false, 'east ocean corner');
  assert.equal(isWalkableWorldPoint(27.5, 14), false, 'south-east ocean corner');
  assert.equal(isWalkableWorldPoint(27.5, -24), false, 'north-east ocean corner');
  assert.equal(isWalkableWorldPoint(Number.NaN, 1), false, 'NaN is not land');

  // Hold D from the main island: the old rectangle allowed (27.5, 8) in open
  // water. The mask now slides along the shoreline and stops on land.
  let shore = { x: 10, z: 8 };
  for (let i = 0; i < 400; i += 1) {
    const step = computeSovereignStep({
      x: shore.x,
      z: shore.z,
      targetX: null,
      targetZ: null,
      yaw: 0,
      pressedKeys: new Set(['d']),
      dt: 0.05,
    });
    assert.equal(isWalkableWorldPoint(step.x, step.z), true, `sample ${i} stayed on land`);
    shore = { x: step.x, z: step.z };
  }
  assert.ok(shore.x < 27.5, 'held D cannot reach the rectangular ocean corner');
}],
  ['bridge-routed click walking stays on land and reaches Asylum Isle', () => {
  const route = routeWalkTarget(8, 9, 21.5, 2);
  assert.ok(route.length >= 2, 'a cross-water click uses at least one bridge gate');
  assert.deepEqual(route[route.length - 1], { x: 21.5, z: 2 }, 'route ends at the clicked tile');

  let from = { x: 8, z: 9 };
  for (const [i, waypoint] of route.entries()) {
    assert.equal(
      isStraightWalkable(from.x, from.z, waypoint.x, waypoint.z),
      true,
      `leg ${i} stays on land`,
    );
    from = waypoint;
  }

  // Walk the route through the real step function; no frame may enter water.
  let pos = { x: 8, z: 9 };
  for (const waypoint of route) {
    for (let frame = 0; frame < 900; frame += 1) {
      const step = computeSovereignStep({
        x: pos.x,
        z: pos.z,
        targetX: waypoint.x,
        targetZ: waypoint.z,
        yaw: 0,
        pressedKeys: new Set(),
        dt: 0.05,
      });
      assert.equal(isWalkableWorldPoint(step.x, step.z), true, `frame ${frame} on land`);
      pos = { x: step.x, z: step.z };
      if (step.targetX === null && step.targetZ === null) break;
    }
  }
  assert.ok(Math.hypot(pos.x - 21.5, pos.z - 2) < 0.2, 'arrives at Asylum Isle');

  // Direct same-island clicks stay a single waypoint; a water target is refused.
  assert.deepEqual(routeWalkTarget(0, 1, 5, 5), [{ x: 5, z: 5 }]);
  assert.deepEqual(routeWalkTarget(0, 1, 27.5, 8), []);

  // A raw cross-water target handed to the step function may slide along the
  // shore and find a land-only path, but no frame may ever enter water.
  let raw = { x: 8, z: 9 };
  for (let i = 0; i < 300; i += 1) {
    const step = computeSovereignStep({
      x: raw.x,
      z: raw.z,
      targetX: 21.5,
      targetZ: 2,
      yaw: 0,
      pressedKeys: new Set(),
      dt: 0.05,
    });
    assert.equal(isWalkableWorldPoint(step.x, step.z), true, `raw target frame ${i} on land`);
    raw = { x: step.x, z: step.z };
    if (step.targetX === null && step.targetZ === null) break;
  }
  assert.equal(isWalkableWorldPoint(raw.x, raw.z), true, 'raw target never teleports into water');
}],
  ['ArenaDuelSimulator cycles through idle, move, attack, hit, defeat, and recover with typed VFX cues', () => {
  const sim = new ArenaDuelSimulator();
  const seenStates = new Map<string, Set<string>>([
    ['murmillo', new Set()],
    ['retiarius', new Set()],
    ['arenaLion', new Set()],
  ]);
  const seenVfxKinds = new Set<string>();

  // Simulate ~18 seconds (> 2 full bouts so murmillo, retiarius, and lion all attack/hit/defeat)
  for (let i = 0; i < 360; i++) {
    const cues = sim.step(0.05);
    for (const actor of sim.getActors()) {
      seenStates.get(actor.id)?.add(actor.state);
      assert.ok(Number.isFinite(actor.x) && Number.isFinite(actor.z) && Number.isFinite(actor.yaw));
    }
    for (const cue of cues) {
      seenVfxKinds.add(cue.kind);
      const coords =
        cue.kind === 'slashArc'
          ? cue.origin
          : cue.kind === 'projectile'
            ? cue.from
            : cue.position;
      assert.ok(coords.every((n) => Number.isFinite(n)));
      assert.ok(Math.hypot(coords[0] - ARENA_CENTER_WORLD[0], coords[2] - ARENA_CENTER_WORLD[2]) < 5);
    }
  }

  for (const id of ['murmillo', 'retiarius', 'arenaLion']) {
    const states = seenStates.get(id)!;
    assert.ok(states.has('idle'), `${id} should enter idle`);
    assert.ok(states.has('move'), `${id} should enter move`);
    assert.ok(states.has('attack'), `${id} should enter attack`);
    assert.ok(states.has('defeat'), `${id} should enter defeat across bouts`);
  }
  assert.ok(seenStates.get('murmillo')!.has('hit'));
  assert.ok(seenStates.get('retiarius')!.has('hit'));
  assert.ok(sim.getBoutCount() >= 2);
  assert.ok(seenVfxKinds.has('slashArc'));
  assert.ok(seenVfxKinds.has('projectile'));
  assert.ok(seenVfxKinds.has('hitBurst'));
  assert.ok(seenVfxKinds.has('shockwaveRing'));
  assert.ok(seenVfxKinds.has('callout'));

  const clashCues = sim.triggerClash();
  assert.ok(clashCues.length >= 2);
  assert.equal(sim.murmillo.state, 'attack');
  assert.equal(sim.retiarius.state, 'hit');
}],
  ['BarbarianFrontierSimulator patrols bounded terrain without combat states', () => {
  const sim = new BarbarianFrontierSimulator();
  const ambientSeen = new Set<string>();

  for (let i = 0; i < 160; i++) {
    const cues = sim.step(0.05);
    assert.equal(cues.length, 0, 'the frontier emits no combat VFX');
    for (const actor of sim.getActors()) {
      ambientSeen.add(actor.state);
      assert.ok(actor.x >= -2.65 && actor.x <= 2.65);
      assert.ok(actor.z >= -2.65 && actor.z <= 0.65);
      assert.ok(actor.state === 'move' || actor.state === 'idle');
    }
  }
  assert.ok(ambientSeen.has('move'));
  assert.ok(ambientSeen.has('idle'));
}],
  ['NpcCrowdController & patrol helpers keep Curia citizens, heirs, and household hound bounded and animated', () => {
  const crowd = new NpcCrowdController(7, 4);
  const citizenStates = new Set<string>();
  const houndStates = new Set<string>();
  const heirStates = new Set<string>();

  for (let step = 0; step < 240; step++) {
    const t = step * 0.08;
    crowd.update(t, 7, [true, false, true, false]);

    for (let i = 0; i < 7; i++) {
      const c = crowd.citizenPoses[i];
      citizenStates.add(c.state);
      const dist = Math.hypot(c.x - (-10.2), c.z - (-3.5));
      assert.ok(dist >= 2.8 && dist <= 3.4, `citizen ${i} out of Curia ring: ${dist}`);
    }

    const hd = crowd.houndPose;
    houndStates.add(hd.state);
    const hdDist = Math.hypot(hd.x - (-8.0), hd.z - 10.55);
    assert.ok(Math.abs(hdDist - 1.2) < 0.05, `hound drifted from the south-terrace household orbit: ${hdDist}`);

    heirStates.add(crowd.heirPoses[0].state);
  }

  assert.ok(citizenStates.has('idle') && citizenStates.has('move'));
  assert.ok(houndStates.has('idle') && houndStates.has('move'));
  assert.ok(heirStates.has('attack'), 'martial heir should perform periodic sword practice');

  // Verify direct pure helpers return finite poses
  const cDirect = computeCitizenPatrolPose({ index: 2, elapsed: 3.1 });
  const hDirect = computeHeirCourtyardPose(0, 0.2, true);
  const dDirect = computeHouseholdHoundPatrolPose(1.5);
  assert.ok(Number.isFinite(cDirect.yaw));
  assert.equal(hDirect.state, 'attack');
  assert.ok(Number.isFinite(dDirect.x));
}],
  ['NpcCrowdController frame-0 seeding places citizens, spouse, heirs, and hound at valid patrol positions away from origin', () => {
  const crowd = new NpcCrowdController(7, 4);
  crowd.update(0, 5, [true, false]);

  for (let i = 0; i < 5; i++) {
    const c = crowd.citizenPoses[i];
    assert.ok(Math.hypot(c.x, c.z) > 5, `citizen ${i} should not spawn at (0,0,0)`);
    assert.ok(Number.isFinite(c.yaw));
    assert.ok(c.state === 'idle' || c.state === 'move');
  }

  assert.ok(Math.hypot(crowd.spousePose.x, crowd.spousePose.z) > 5, 'spouse should not spawn at (0,0,0)');
  assert.ok(Number.isFinite(crowd.spousePose.yaw));

  assert.ok(Math.hypot(crowd.heirPoses[0].x, crowd.heirPoses[0].z) > 5, 'martial heir should not spawn at (0,0,0)');
  assert.equal(crowd.heirPoses[0].state, 'attack');
  assert.equal(crowd.heirPoses[0].attackVariant, 'slash');

  assert.ok(Math.hypot(crowd.heirPoses[1].x, crowd.heirPoses[1].z) > 5, 'scholar heir should not spawn at (0,0,0)');
  assert.notEqual(crowd.heirPoses[1].state, 'attack');

  assert.ok(Math.hypot(crowd.houndPose.x, crowd.houndPose.z) > 5, 'hound should not spawn at (0,0,0)');
  assert.ok(Number.isFinite(crowd.houndPose.yaw));
}],
  ['computeHeirCourtyardPose attack window matches HEIR_ATTACK_DURATION without double-triggering ActorAnimController', () => {
  // Measure continuous attack window length at index 0
  const dt = 0.01;
  let attackTicks = 0;
  for (let i = 0; i < 200; i++) {
    const pose = computeHeirCourtyardPose(0, i * dt, true);
    if (pose.state === 'attack') {
      attackTicks += 1;
    } else {
      break;
    }
  }
  const measuredWindowSec = attackTicks * dt;
  assert.ok(
    Math.abs(measuredWindowSec - HEIR_ATTACK_DURATION) <= dt + 1e-6,
    `expected attack window ~${HEIR_ATTACK_DURATION}s, got ${measuredWindowSec}s`,
  );

  // Simulate ImperiumWorld3DView heir controller driving across a full 7s cycle
  const rig = buildArticulatedHumanoid({ archetype: 'heir', scale: 0.68, weaponKind: 'sword' });
  const ctrl = createActorAnimController(rig);
  let wasAttacking = false;
  let attackTriggerCount = 0;

  for (let step = 0; step < 350; step++) {
    const elapsed = step * 0.02;
    const pose = computeHeirCourtyardPose(0, elapsed, true);
    if (pose.state === 'attack') {
      if (!wasAttacking) {
        ctrl.setState('attack', {
          variant: pose.attackVariant ?? 'slash',
          duration: HEIR_ATTACK_DURATION,
        });
        wasAttacking = true;
        attackTriggerCount += 1;
      }
    } else {
      wasAttacking = false;
      if (ctrl.getState() !== 'attack') {
        ctrl.setState(pose.state);
      }
    }
    ctrl.update(0.02, elapsed);
  }

  assert.equal(
    attackTriggerCount,
    2,
    '7s simulation across ~6.92s cycle should trigger exactly 2 practice swings (1 per window)',
  );
  rig.dispose();
}],
  ['isSoftwareWebGLRendererName detects software rasterizers from gl.RENDERER or UNMASKED_RENDERER_WEBGL', () => {
  assert.equal(isSoftwareWebGLRendererName('Google SwiftShader'), true);
  assert.equal(isSoftwareWebGLRendererName('llvmpipe (LLVM 15.0.7, 256 bits)'), true);
  assert.equal(isSoftwareWebGLRendererName('softpipe'), true);
  assert.equal(isSoftwareWebGLRendererName('Microsoft Basic Render Driver'), true);
  assert.equal(isSoftwareWebGLRendererName('WebKit WebGL Software'), true);

  assert.equal(isSoftwareWebGLRendererName('ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro, Unspecified Version)'), false);
  assert.equal(isSoftwareWebGLRendererName('NVIDIA GeForce RTX 4090'), false);
  assert.equal(isSoftwareWebGLRendererName(''), false);
}],
  ['shouldThrottleSoftwareFrame enforces post-render adaptive cooldown only under software WebGL', () => {
  // Hardware GPUs are never throttled regardless of render duration or elapsed time
  assert.equal(shouldThrottleSoftwareFrame(1000, 1000, 120, false), false);
  assert.equal(shouldThrottleSoftwareFrame(1010, 1000, 80, false), false);

  // Software WebGL enforces at least 80ms cooldown for fast renders (e.g. 12ms -> max(80, 15) = 80ms)
  assert.equal(shouldThrottleSoftwareFrame(1000, 1000, 12, true), true);
  assert.equal(shouldThrottleSoftwareFrame(1079.9, 1000, 12, true), true);
  assert.equal(shouldThrottleSoftwareFrame(1080, 1000, 12, true), false);

  // Software WebGL scales cooldown to 1.25x render duration on slow frames (e.g. 100ms -> 125ms cooldown)
  assert.equal(shouldThrottleSoftwareFrame(1090, 1000, 100, true), true);
  assert.equal(shouldThrottleSoftwareFrame(1124.9, 1000, 100, true), true);
  assert.equal(shouldThrottleSoftwareFrame(1125, 1000, 100, true), false);
  assert.equal(shouldThrottleSoftwareFrame(1140, 1000, 100, true), false);

  // Caps cooldown at 220ms even after an initial shader-compilation spike (e.g. 1500ms)
  assert.equal(shouldThrottleSoftwareFrame(1219.9, 1000, 1500, true), true);
  assert.equal(shouldThrottleSoftwareFrame(1220, 1000, 1500, true), false);

  // Handles clock skew & non-finite values safely without freezing
  assert.equal(shouldThrottleSoftwareFrame(995, 1000, 20, true), true);
  assert.equal(shouldThrottleSoftwareFrame(Number.NaN, 1000, 20, true), false);
  assert.equal(shouldThrottleSoftwareFrame(1010, Number.NaN, 20, true), false);
}],
  ['computeSoftwareGlCooldownMs enforces minimum 80ms floor, 1.25x scaling, and 220ms cap', () => {
  assert.equal(computeSoftwareGlCooldownMs(0), 80);
  assert.equal(computeSoftwareGlCooldownMs(-10), 80);
  assert.equal(computeSoftwareGlCooldownMs(Number.NaN), 80);
  assert.equal(computeSoftwareGlCooldownMs(20), 80);
  assert.equal(computeSoftwareGlCooldownMs(64), 80);
  assert.equal(computeSoftwareGlCooldownMs(80), 100);
  assert.equal(computeSoftwareGlCooldownMs(100), 125);
  assert.equal(computeSoftwareGlCooldownMs(160), 200);
  assert.equal(computeSoftwareGlCooldownMs(1500), 220);
}],
  ['the Domus household terrace sits in the open, faces south visitors at ease, and stays clear of the villa footprints', () => {
  for (let index = 0; index < 4; index += 1) {
    const pose = computeHeirCourtyardPose(index, 0, false);
    const homeX = -9.05 + index * 1.02;
    assert.ok(Math.abs(pose.x - homeX) < 0.24, 'heir stays on their terrace plot');
    if (index === 2) assert.ok(homeX + 0.22 < -6.6, 'the middle heir stays left of the terrace pillar in the Domus portrait');
    assert.ok(pose.z > 10.25 && pose.z < 11.0, 'heir stands south of the villa wall, not inside it');
    if (pose.state === 'idle') assert.equal(pose.yaw, 0, 'idle heirs face the south courtyard visitor');
  }
  const spouse = computeSpousePatrolPose(0);
  assert.ok(spouse.x > -8.4 && spouse.x < -6.8 && spouse.z > 10.2 && spouse.z < 11.0, 'spouse patrols the open household terrace');
  const hound = computeHouseholdHoundPatrolPose(0);
  assert.ok(hound.z > 9.3, 'hound patrols the terrace rather than the villa interior');
}],
  ['five-child households stand in a wide single row under the family camera instead of dropping the fifth heir at the old four-slot cap', () => {
  const crowd = new NpcCrowdController(7, 8);
  const flags = [true, false, true, false, false];
  crowd.update(2.4, 7, flags);
  const poses = crowd.heirPoses.slice(0, flags.length);
  assert.equal(poses.length, 5, 'three daughters and two sons all get a live pose');
  assert.equal(new Set(poses.map((pose) => pose.x.toFixed(2))).size, 5, 'no child is stacked on another child');
  assert.ok(poses[4].z - poses[0].z > 2.4, 'the wider portrait fans the children across the camera, not into depth');
  for (let index = 1; index < poses.length; index += 1) {
    assert.ok(poses[index].x > poses[index - 1].x, 'children stand left to right in the same order as their roster rows');
  }
  for (const pose of poses) {
    assert.ok(pose.x < -5.0, 'every child stays inside the wider family frame');
    assert.ok(pose.z > 8.5 && pose.z < 12.2, 'every child stands on the open terrace, not inside the villa');
    assert.equal(pose.yaw, 0, 'the large-family portrait keeps everyone facing the visitor');
  }
  assert.ok(crowd.heirPoses[0].x < crowd.heirPoses[1].x && crowd.heirPoses[1].x < crowd.heirPoses[2].x);
  assert.ok(crowd.heirPoses[4].x < -5.5, 'the fifth child also stays in the wider camera frame');
  assert.ok(crowd.spousePose.x < -10.2, 'the matriarch stands clear to the left of the five-child fan');
}],
];


















test('world3dSimulation.test.ts — 17 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'world3dSimulation.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
