// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { ARENA_WEAPONS, getArenaWeapon } from './arenaGear';
import { ARENA_GEAR_PROP_IDS, attachArenaGear } from '../components/scene3d/arenaGearProps';
import type { ArticulatedActorRig } from '../components/scene3d/rigFactory';

/** A minimal humanoid-shaped rig: only the parts the prop builder touches. */
function fakeRig(kind: 'humanoid' | 'beast' = 'humanoid'): ArticulatedActorRig {
  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  const torso = new THREE.Group();
  const head = new THREE.Group();
  const leftArm = new THREE.Group();
  const rightArm = new THREE.Group();
  root.add(pelvis, torso, head, leftArm, rightArm);
  return {
    kind,
    scale: 1,
    basePelvisY: 0.5,
    isHologram: false,
    root,
    parts: { pelvis, torso, head, leftArm, rightArm, leftLeg: new THREE.Group(), rightLeg: new THREE.Group() },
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
  ['every prop-bearing arena gear builds a named gear group with real meshes', () => {
  for (const id of ARENA_GEAR_PROP_IDS) {
    const weapon = getArenaWeapon(id);
    assert.ok(weapon, `${id} exists in the arena gear table`);
    const rig = fakeRig();
    assert.equal(attachArenaGear(rig, weapon!), true, `${id} attaches`);
    const group = rig.root.getObjectByName(`arena_gear_${id}`);
    assert.ok(group, `${id} group is named for idempotence`);
    assert.equal(group?.userData.gearId, id);
    assert.ok(meshCount(group!) >= 1, `${id} draws visible geometry (${meshCount(group!)} meshes)`);

    // Idempotent: the second call keeps one group.
    assert.equal(attachArenaGear(rig, weapon!), true);
    let groups = 0;
    rig.root.traverse((child) => {
      if (child.name === `arena_gear_${id}`) groups += 1;
    });
    assert.equal(groups, 1, `${id} is not attached twice`);
  }
}],
  ['weapon-only arena gear is left to the weapon override, not a prop', () => {
  for (const id of ['gladius', 'falx', 'beast_goad'] as const) {
    const rig = fakeRig();
    assert.equal(attachArenaGear(rig, getArenaWeapon(id)!), false, `${id} has no separate prop`);
    assert.equal(rig.root.getObjectByName(`arena_gear_${id}`), undefined);
  }
}],
  ['two-handed gear adds its prop to both arms', () => {
  for (const id of ['gilded_manacles', 'caestus'] as const) {
    const rig = fakeRig();
    const weapon = getArenaWeapon(id)!;
    attachArenaGear(rig, weapon);
    let onLeft = 0;
    let onRight = 0;
    rig.parts.leftArm.traverse((child) => {
      if (child instanceof THREE.Mesh) onLeft += 1;
    });
    rig.parts.rightArm.traverse((child) => {
      if (child instanceof THREE.Mesh) onRight += 1;
    });
    assert.ok(onLeft > 0 && onRight > 0, `${id} shows on both wrists (${onLeft}/${onRight})`);
  }
}],
  ['beast rigs also receive the prop mesh', () => {
  const rig = fakeRig('beast');
  const chicken = getArenaWeapon('rubber_chicken')!;
  assert.equal(attachArenaGear(rig, chicken), true);
  assert.ok(rig.root.getObjectByName('arena_gear_rubber_chicken'));
}],
  ['all sixteen arena weapons are either props or weapon-kind overrides', () => {
  assert.equal(ARENA_WEAPONS.length, 16);
  const props = new Set<string>(ARENA_GEAR_PROP_IDS);
  const weaponOnly = new Set(['gladius', 'falx', 'beast_goad']);
  for (const weapon of ARENA_WEAPONS) {
    assert.ok(
      props.has(weapon.id) || weaponOnly.has(weapon.id),
      `${weapon.id} has a visible treatment`
    );
  }
}],
];





test('arenaGearProps.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaGearProps.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
