// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { ARENA_WOUNDS } from './arenaWounds';
import {
  ARENA_WOUND_PROP_IDS,
  attachArenaWound,
} from '../components/scene3d/arenaWoundProps';
import type { ArticulatedActorRig } from '../components/scene3d/rigFactory';

function fakeRig(kind: 'humanoid' | 'beast' = 'humanoid'): ArticulatedActorRig {
  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  const torso = new THREE.Group();
  const head = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  const leftLeg = new THREE.Group();
  const rightLeg = new THREE.Group();
  root.add(pelvis, torso, head, leftArm, rightArm, leftLeg, rightLeg);
  return {
    kind,
    scale: 1,
    basePelvisY: 0.5,
    isHologram: false,
    root,
    parts: { pelvis, torso, head, leftArm, rightArm, leftLeg, rightLeg },
    materials: [],
    baseEmissive: new Map(),
    baseMaterialState: new Map(),
    dispose: () => {},
  } as unknown as ArticulatedActorRig;
}

function meshCount(object: THREE.Object3D): number {
  let count = 0;
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) count += 1;
  });
  return count;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['every arena wound has a visible prop with real geometry', () => {
  assert.equal(ARENA_WOUND_PROP_IDS.length, ARENA_WOUNDS.length, 'one prop per wound');
  for (const wound of ARENA_WOUNDS) {
    assert.ok(ARENA_WOUND_PROP_IDS.includes(wound.id), `${wound.id} has a prop id`);
    const rig = fakeRig();
    assert.equal(attachArenaWound(rig, wound.id), true, `${wound.id} attaches`);
    const group = rig.root.getObjectByName(`arena_wound_${wound.id}`);
    assert.ok(group, `${wound.id} creates its named group`);
    assert.equal(group?.userData.woundId, wound.id);
    assert.ok(meshCount(group!) >= 2, `${wound.id} draws visible geometry (${meshCount(group!)} meshes)`);

    // Idempotent: attaching twice never doubles the wound.
    assert.equal(attachArenaWound(rig, wound.id), true);
    let groups = 0;
    rig.root.traverse((child) => {
      if (child.name === `arena_wound_${wound.id}`) groups += 1;
    });
    assert.equal(groups, 1, `${wound.id} is attached once`);
  }
}],
  ['wound props sit on the animated body part they describe', () => {
  const brow = fakeRig();
  attachArenaWound(brow, 'split_brow');
  assert.ok(brow.parts.head.getObjectByName('arena_wound_split_brow'), 'brow wound on the head');

  const ribs = fakeRig();
  attachArenaWound(ribs, 'rib_wrap');
  assert.ok(ribs.parts.torso.getObjectByName('arena_wound_rib_wrap'), 'rib wrap on the torso');

  const leg = fakeRig();
  attachArenaWound(leg, 'leg_splint');
  assert.ok(leg.parts.rightLeg.getObjectByName('arena_wound_leg_splint'), 'splint on the leg');

  const arm = fakeRig();
  attachArenaWound(arm, 'bandaged_arm');
  assert.ok(arm.parts.rightArm.getObjectByName('arena_wound_bandaged_arm'), 'bandage on the arm');

  const knuckles = fakeRig();
  attachArenaWound(knuckles, 'knuckle_wrap');
  assert.ok(knuckles.parts.rightArm.getObjectByName('arena_wound_knuckle_wrap'), 'wrap on the hand');
}],
  ['beast rigs also receive a wound prop; unknown ids are refused', () => {
  const rig = fakeRig('beast');
  assert.equal(attachArenaWound(rig, 'gored_shoulder'), true);
  assert.ok(rig.root.getObjectByName('arena_wound_gored_shoulder'));
  assert.equal(attachArenaWound(rig, 'not_a_wound' as never), false);
}],
];



test('arenaWoundProps.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaWoundProps.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
