// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { TORTURE_TECHNIQUES } from './tortureEngine';
import {
  buildArticulatedHumanoid,
  createActorAnimController,
} from '../components/scene3d';
import { buildTortureStage } from '../components/TortureStage3D';
import {
  advanceTortureSequence,
  attackVariantForDevice,
  cameraForShot,
  clearRigRestCache,
  createTortureSequenceState,
  poseExaminerAtDevice,
  posePrisonerInRig,
} from '../components/TortureSequenceTimeline';
import {
  techniqueById,
  techniqueNarration,
  techniqueSceneConfig,
} from '../components/tortureSceneConfig';

function assertFiniteTransforms(root: THREE.Object3D, label: string) {
  root.traverse((obj) => {
    for (const v of [
      obj.position.x,
      obj.position.y,
      obj.position.z,
      obj.rotation.x,
      obj.rotation.y,
      obj.rotation.z,
      obj.scale.x,
      obj.scale.y,
      obj.scale.z,
    ]) {
      assert.ok(Number.isFinite(v), `${label}: non-finite transform on ${obj.name}: ${v}`);
    }
  });
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['every torture technique has a complete, finite scene config', () => {
  assert.equal(TORTURE_TECHNIQUES.length, 10);
  for (const technique of TORTURE_TECHNIQUES) {
    const cfg = techniqueSceneConfig(technique.id);
    assert.ok(techniqueById(technique.id), `${technique.id} must resolve`);
    for (const value of [
      cfg.intensity,
      cfg.spinSpeed,
      cfg.spinAmplitude,
      cfg.breakDelay,
      cfg.pulseInterval,
      cfg.prisonerPos.x,
      cfg.prisonerPos.z,
      cfg.prisonerFacing,
      cfg.prisonerHeight,
      cfg.prisonerPitch,
      cfg.examinerPos.x,
      cfg.examinerPos.z,
      cfg.examinerFacing,
      cfg.lightBoost,
    ]) {
      assert.ok(Number.isFinite(value), `${technique.id}: config value must be finite`);
    }
    assert.ok(cfg.intensity > 0 && cfg.intensity <= 1, `${technique.id}: intensity range`);
    assert.ok(cfg.breakDelay > 0, `${technique.id}: breakDelay`);
    assert.ok(cfg.pulseInterval > 0, `${technique.id}: pulseInterval`);
    assert.ok(cfg.caption.length > 0, `${technique.id}: caption`);
    assert.ok(cfg.confessionCaption.length > 0, `${technique.id}: confessionCaption`);

    // Narration beats are ordered presentation -> warning -> process ->
    // breaking -> confession and never blank.
    const beats = [0, 0.2, 0.5, 0.85, 1].map((p) => techniqueNarration(cfg, p));
    assert.deepEqual(
      beats.map((b) => b.beat),
      ['presentation', 'warning', 'process', 'breaking', 'confession'],
      `${technique.id}: narration beat order`,
    );
    for (const beat of beats) assert.ok(beat.caption.length > 0);
  }

  // Unknown ids fall back to the safe base staging instead of throwing.
  const fallback = techniqueSceneConfig('__unknown_technique__');
  assert.equal(fallback.device, 'table');
  assert.equal(techniqueNarration(fallback, Number.NaN).beat, 'presentation');
}],
  ['device techniques stage the prisoner onto their device geometry', () => {
  const cases: Array<{
    id: string;
    device: string;
    devicePos: [number, number, number];
    expectedHeight: number;
    checkLegs: (rig: ReturnType<typeof buildArticulatedHumanoid>) => boolean;
  }> = [
    {
      id: 'iron_chair',
      device: 'chair',
      devicePos: [2.0, 0, 0.6],
      expectedHeight: 0.58,
      // Seated: thighs flexed forward.
      checkLegs: (rig) => rig.parts.leftLeg.rotation.x < -0.8 && rig.parts.rightLeg.rotation.x < -0.8,
    },
    {
      id: 'the_wheel',
      device: 'wheel',
      devicePos: [2.0, 0, 0.6],
      expectedHeight: 1.15,
      // Bound overhead: arms raised.
      checkLegs: (rig) => rig.parts.leftArm.rotation.x < -1.8 && rig.parts.rightArm.rotation.x < -1.8,
    },
    {
      id: 'kubark_debility',
      device: 'rack',
      devicePos: [3.4, 0, 1.4],
      expectedHeight: 0.92,
      // Laid out: root pitched onto the board, arms spread.
      checkLegs: (rig) =>
        Math.abs(rig.root.rotation.x - (Math.PI / 2 - 0.12)) < 1e-6 &&
        rig.parts.leftArm.rotation.z > 0.5 &&
        rig.parts.rightArm.rotation.z < -0.5,
    },
  ];

  for (const c of cases) {
    const cfg = techniqueSceneConfig(c.id);
    assert.equal(cfg.device, c.device, `${c.id}: device`);
    assert.deepEqual([cfg.prisonerPos.x, 0, cfg.prisonerPos.z], c.devicePos, `${c.id}: prisoner pos`);
    assert.equal(cfg.prisonerHeight, c.expectedHeight, `${c.id}: prisoner height`);

    const rig = buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.96 });
    const ctrl = createActorAnimController(rig, { phaseOffset: 0.7 });
    ctrl.update(0.03, 1.0, false);
    posePrisonerInRig(rig, cfg, { progress: 0.5, wheelAngle: 0.4, reducedMotion: false });
    assert.ok(c.checkLegs(rig), `${c.id}: device pose applied`);
    assertFiniteTransforms(rig.root, c.id);
    clearRigRestCache(rig);
    rig.dispose();
  }
}],
  ['wheel prisoner stays locked to the rim angle', () => {
  const cfg = techniqueSceneConfig('the_wheel');
  const rigA = buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.96 });
  const rigB = buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.96 });
  posePrisonerInRig(rigA, cfg, { progress: 0, wheelAngle: 0, reducedMotion: false });
  posePrisonerInRig(rigB, cfg, { progress: 0, wheelAngle: Math.PI / 2, reducedMotion: false });
  assert.ok(
    Math.abs(rigB.root.rotation.x - rigA.root.rotation.x - (Math.PI / 2) * 0.9) < 1e-6,
    'prisoner pitch must track the wheel rim angle',
  );
  clearRigRestCache(rigA);
  clearRigRestCache(rigB);
  rigA.dispose();
  rigB.dispose();
}],
  ['sequence timeline advances, clamps dt, and breaks on cue', () => {
  const cfg = techniqueSceneConfig('the_wheel');
  const state = createTortureSequenceState(1000);
  let now = 1000;
  let seq = advanceTortureSequence(state, now, cfg);
  assert.equal(seq.phase, 'approach');
  assert.equal(seq.progress, 0);

  now += 2000; // clamped to 0.05 s per call regardless of the gap
  seq = advanceTortureSequence(state, now, cfg);
  assert.ok(seq.elapsed <= 0.05 + 1e-9, `dt must clamp, got ${seq.elapsed}`);

  // Walk the remaining breakDelay in clamped steps.
  let guard = 0;
  while (!seq.isBroken && guard < 600) {
    now += 50;
    seq = advanceTortureSequence(state, now, cfg);
    guard += 1;
  }
  assert.ok(seq.isBroken, 'sequence must break');
  assert.equal(seq.phase, 'broken');
  assert.ok(state.brokenAt !== null && state.brokenAt > 0);

  // NaN timestamps never poison the clock.
  const nanSeq = advanceTortureSequence(state, Number.NaN, cfg);
  assert.ok(Number.isFinite(nanSeq.elapsed));

  // Attack variants are device-appropriate.
  assert.equal(attackVariantForDevice('wheel'), 'slam');
  assert.equal(attackVariantForDevice('rack'), 'thrust');
  assert.equal(attackVariantForDevice('coil'), 'cast');
  assert.equal(attackVariantForDevice('table'), 'slash');
}],
  ['posing after the animator preserves hit recoil and defeat collapse', () => {
  const cfg = techniqueSceneConfig('iron_chair');
  const rig = buildArticulatedHumanoid({ archetype: 'barbarian_raider', scale: 0.96 });
  const ctrl = createActorAnimController(rig, { phaseOffset: 0.7 });

  // Drive a hit, then pose: the recoil delta must survive on top of rest.
  ctrl.setState('hit', { hitColor: cfg.hitColor, duration: 0.36, returnTo: 'idle' });
  ctrl.update(0.04, 0.1, false);
  const torsoAfterHit = rig.parts.torso.rotation.x;
  posePrisonerInRig(rig, cfg, { progress: 0.2, reducedMotion: false });
  assert.ok(
    rig.parts.torso.rotation.x < torsoAfterHit,
    'device pose must add to (not erase) hit recoil',
  );
  // Rest cache must not be poisoned by posing: a second pose is stable.
  const armAfterFirst = rig.parts.leftArm.rotation.x;
  ctrl.update(0.03, 0.2, false);
  posePrisonerInRig(rig, cfg, { progress: 0.2, reducedMotion: false });
  assert.ok(Number.isFinite(rig.parts.leftArm.rotation.x));
  assert.ok(Math.abs(rig.parts.leftArm.rotation.x - armAfterFirst) < 0.6);

  // Defeat collapse survives posing.
  ctrl.setState('defeat');
  for (let i = 0; i < 20; i += 1) ctrl.update(0.04, 1 + i * 0.04, false);
  const pelvisZAfterDefeat = rig.parts.pelvis.rotation.z;
  posePrisonerInRig(rig, cfg, { progress: 1, reducedMotion: false });
  assert.equal(rig.parts.pelvis.rotation.z, pelvisZAfterDefeat, 'defeat collapse must survive posing');

  clearRigRestCache(rig);
  rig.dispose();
}],
  ['examiner walks to the operating handle and stays finite', () => {
  const cfg = techniqueSceneConfig('kubark_debility');
  const rig = buildArticulatedHumanoid({ archetype: 'praetorian', scale: 1.06 });
  const ctrl = createActorAnimController(rig, { phaseOffset: 0.2 });
  ctrl.update(0.03, 0, false);
  poseExaminerAtDevice(rig, cfg, 0, false);
  const startX = rig.root.position.x;
  ctrl.update(0.03, 2.0, false);
  poseExaminerAtDevice(rig, cfg, 2.0, false);
  assert.ok(Math.abs(rig.root.position.x - cfg.examinerPos.x) < 1e-6, 'examiner reaches handle');
  assert.ok(startX < cfg.examinerPos.x, 'examiner approaches from stage-left');
  assertFiniteTransforms(rig.root, 'examiner');
  clearRigRestCache(rig);
  rig.dispose();
}],
  ['camera shots are finite, framed on the prisoner, and reduced-motion still', () => {
  const cfg = techniqueSceneConfig('mirror_soul');
  for (const shot of ['wide', 'process', 'close', 'low', 'overhead'] as const) {
    const normal = cameraForShot(shot, cfg.prisonerPos, 1.5, 0.5, false);
    const calm = cameraForShot(shot, cfg.prisonerPos, 1.5, 0.5, true);
    for (const v of [normal.position, normal.lookAt, calm.position, calm.lookAt]) {
      assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z), `${shot}: finite`);
    }
    assert.ok(normal.position.distanceTo(normal.lookAt) > 1.5, `${shot}: camera stands off`);
    // Reduced motion removes the lateral drift term.
    assert.ok(
      Math.abs(calm.position.x - normal.position.x) <= 0.18 + 1e-9,
      `${shot}: reduced motion only removes drift`,
    );
  }
}],
  ['torture stage builds all devices, animates only the active one, and disposes cleanly', () => {
  const stage = buildTortureStage();
  const wheelCfg = techniqueSceneConfig('the_wheel');
  const rackCfg = techniqueSceneConfig('kubark_debility');

  // Wheel spins only while active; switching devices resets the rim.
  const angleStart = stage.wheelAngle;
  stage.update(0.05, 0.1, 0.1, wheelCfg, { isolateActiveDevice: true });
  assert.ok(stage.wheelAngle > angleStart, 'wheel angle advances while active');
  const midAngle = stage.wheelAngle;
  stage.update(0.05, 0.2, 0.2, rackCfg, { isolateActiveDevice: true });
  assert.equal(stage.wheelAngle, 0, 'device switch resets the wheel rim');
  assert.ok(stage.wheelRim.rotation.z === 0);
  void midAngle;

  // Rack board creeps with progress.
  stage.update(0.05, 0.3, 0.8, rackCfg, { isolateActiveDevice: true });
  assert.ok(stage.rackTop.position.x > 0.05, 'rack top creeps under load');

  // Two stages never share disposables/materials.
  const other = buildTortureStage();
  assert.notEqual(stage.chairStrapMat, other.chairStrapMat);

  stage.dispose();
  stage.dispose();
  other.dispose();
  assertFiniteTransforms(stage.group, 'stage');
}],
];








test('torture3dScene.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'torture3dScene.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
