// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  buildArenaStadium,
  crowdWaveStrength,
  CROWD_WAVE_DURATION,
} from '../components/scene3d/arenaEnvironment';
import type { CrowdWaveKind } from '../components/scene3d/arenaEnvironment';

function snapshot(stadium: ReturnType<typeof buildArenaStadium>) {
  const state = stadium.getCrowdWaveState?.();
  assert.ok(state, 'built stadium exposes its live crowd-wave sample');
  return { ...state };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the laugh is a choppy out-and-back lap; the cheer keeps one broad rising-band lap', () => {
  for (const kind of ['cheer', 'laugh'] as CrowdWaveKind[]) {
    assert.equal(crowdWaveStrength(kind, 0, 0.3), 0);
    assert.equal(crowdWaveStrength(kind, 1, 0.3), 0);
    for (let i = 0; i <= 80; i += 1) {
      const strength = crowdWaveStrength(kind, i / 80, ((i * 0.173) % 1 + 1) % 1);
      assert.ok(strength >= 0 && strength <= 1, 'normalised bounded strength');
    }
  }
  assert.ok(crowdWaveStrength('cheer', 0.5, 0.5) > 0.999, 'the ola is at full height at the far side halfway through');
  assert.ok(crowdWaveStrength('laugh', 0.5, 0) > 0.95, 'mockery doubles back to its start half-way through');
  assert.ok(crowdWaveStrength('laugh', 0.25, 0.5) > 0.4, 'mockery reaches the far side before the half-way beat');
  assert.equal(crowdWaveStrength('cheer', 0.5, 0), 0, 'the calm ola is not simultaneously on both sides');
  assert.ok(crowdWaveStrength('laugh', 0.34, 0.28) < crowdWaveStrength('cheer', 0.34, 0.28) + 0.01, 'laugh amplitude stays within the designed lift budget');
}],
  ['the real instanced crowd lifts heads and arms for both reactions, with different peaks, then settles', () => {
  const scene = new THREE.Scene();
  const stadium = buildArenaStadium(scene, { lowFidelity: true, reducedMotion: false, crowdFervor: 0.5 });
  try {
    stadium.update(0.2, 0.2);
    assert.equal(snapshot(stadium).active, false, 'no crowd wave before the thumb');
    assert.equal(snapshot(stadium).liftedSeats, 0);
    const arms = stadium.root.getObjectByName('arena_crowd_arms');
    assert.ok(arms instanceof THREE.InstancedMesh, 'the crowd has its instanced raised arms');
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    const position = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const peakFor = (kind: CrowdWaveKind) => {
      stadium.triggerCrowdWave?.(kind);
      let peak = 0;
      let mostLifted = 0;
      let mostArms = 0;
      let sawActive = false;
      let elbowPeak = 0;
      for (let i = 0; i < 40; i += 1) {
        stadium.update(0.1, 0.4 + i * 0.1);
        const state = snapshot(stadium);
        if (state.active) {
          sawActive = true;
          assert.equal(state.kind, kind);
          peak = Math.max(peak, state.peakLift);
          mostLifted = Math.max(mostLifted, state.liftedSeats);
          mostArms = Math.max(mostArms, state.raisedArms);
        }
        arms.getMatrixAt(0, matrix);
        matrix.decompose(position, quat, scale);
        elbowPeak = Math.max(elbowPeak, scale.y);
      }
      assert.equal(sawActive, true, `${kind} became active`);
      assert.equal(snapshot(stadium).active, false, `${kind} naturally expires after ${CROWD_WAVE_DURATION}s`);
      assert.ok(mostLifted > 0, `${kind} moved real spectator bodies`);
      assert.ok(mostArms > 0, `${kind} raised real spectator arms`);
      assert.ok(peak > 0.05 && peak <= 0.36, `${kind} lift is measurable and bounded`);
      assert.ok(elbowPeak > 0.1, 'the raised arm instance was actually scaled above zero');
      return { peak, mostLifted, mostArms };
    };
    const laugh = peakFor('laugh');
    const cheer = peakFor('cheer');
    assert.ok(laugh.peak < cheer.peak, `the mocking laugh is lower than the full-height cheer (${laugh.peak.toFixed(3)} < ${cheer.peak.toFixed(3)})`);
    assert.ok(cheer.peak > 0.33, 'the cheer reaches its full designed crest');
  } finally {
    stadium.dispose();
  }
}],
  ['reduced motion refuses both verdict crowd reactions', () => {
  const scene = new THREE.Scene();
  const stadium = buildArenaStadium(scene, { lowFidelity: true, reducedMotion: true });
  try {
    for (const kind of ['cheer', 'laugh'] as CrowdWaveKind[]) {
      stadium.triggerCrowdWave?.(kind);
      stadium.update(0.1, 0.1);
      const state = snapshot(stadium);
      assert.equal(state.active, false);
      assert.equal(state.liftedSeats, 0);
      assert.equal(state.raisedArms, 0);
      assert.equal(state.peakLift, 0);
    }
  } finally {
    stadium.dispose();
  }
}],
];



test('arenaCrowdReaction.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaCrowdReaction.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
