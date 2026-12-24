// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  ARENA_CAMERA_ANCHORS,
  BOX_SPOT_ABSENT_INTENSITY,
  BOX_SPOT_PRESENT_INTENSITY,
  BOX_SPOT_REACTION_PULSE,
  IMPERATOR_OBJECT_NAME,
  IMPERATOR_REACTION_DURATION,
  IMPERATOR_RIG_SCALE,
  PRAETORIAN_OBJECT_NAMES,
  PRAETORIAN_RIG_SCALE,
  buildArenaStadium,
  type ArenaStadiumHandle,
  type ImperatorReaction,
} from '../components/scene3d/arenaEnvironment';

const IMPERATOR_REST = { x: 0, y: 6.24, z: 1.45 };
const PRAETORIAN_REST = [
  { x: -2.6, y: 6.24, z: 1.32 },
  { x: 2.6, y: 6.24, z: 1.32 },
];
// The box sits at z = -14; its pedestal/floor/canopy span these local bounds.
const BOX_WORLD = {
  minX: -4.3,
  maxX: 4.3,
  minZ: -14 - 2.3,
  maxZ: -14 + 2.3,
  floorY: 5.24,
  roofY: 9.68,
};

function build(opts: Parameters<typeof buildArenaStadium>[1] = {}): {
  scene: THREE.Scene;
  arena: ArenaStadiumHandle;
} {
  const scene = new THREE.Scene();
  const arena = buildArenaStadium(scene, opts);
  return { scene, arena };
}

function requireObject(node: THREE.Object3D, name: string): THREE.Object3D {
  const obj = node.getObjectByName(name);
  assert.ok(obj, `expected named object ${name}`);
  return obj;
}

function worldPosition(obj: THREE.Object3D): THREE.Vector3 {
  obj.updateWorldMatrix(true, false);
  return obj.getWorldPosition(new THREE.Vector3());
}

function allFinite(obj: THREE.Object3D): boolean {
  let finite = true;
  obj.traverse((node) => {
    const p = node.position;
    const r = node.rotation;
    const s = node.scale;
    if (
      !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z) ||
      !Number.isFinite(r.x) || !Number.isFinite(r.y) || !Number.isFinite(r.z) ||
      !Number.isFinite(s.x) || !Number.isFinite(s.y) || !Number.isFinite(s.z)
    ) {
      finite = false;
    }
  });
  return finite;
}

function collectLights(root: THREE.Object3D): THREE.Light[] {
  const lights: THREE.Light[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Light) lights.push(o);
  });
  return lights;
}

function countChildren(root: THREE.Object3D): number {
  let n = 0;
  root.traverse(() => {
    n += 1;
  });
  return n;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['ARENA_CAMERA_ANCHORS exports the Wave 10 camera contract', () => {
  assert.deepEqual(ARENA_CAMERA_ANCHORS, {
    imperator: { position: [0, 8.6, -3.6], target: [0, 7.25, -14.0], fov: 36 },
    crowd: { position: [-11.5, 10.2, 7.0], target: [0.5, 4.8, -6.0], fov: 58 },
    inset: { width: 284, height: 152, margin: 12 },
  });
  // Tuple semantics the UI relies on: three finite position/target components.
  for (const shot of [ARENA_CAMERA_ANCHORS.imperator, ARENA_CAMERA_ANCHORS.crowd]) {
    assert.equal(shot.position.length, 3);
    assert.equal(shot.target.length, 3);
    assert.ok(shot.fov > 0);
  }
  assert.equal(
    IMPERATOR_REACTION_DURATION >= 1.2 && IMPERATOR_REACTION_DURATION <= 1.8,
    true,
    'reaction beat stays inside the spec window',
  );
}],
  ['the Imperial box holds a visible Imperator and two Praetorian guards facing the sand', () => {
  const { scene, arena } = build({ imperatorPresent: true, crowdFervor: 0.6 });

  const imperator = requireObject(arena.root, IMPERATOR_OBJECT_NAME);
  const guards = PRAETORIAN_OBJECT_NAMES.map((name) => requireObject(arena.root, name));
  assert.equal(new Set([imperator, ...guards]).size, 3, 'three distinct rigs');

  // Imperator: red-and-gold articulated ruler, no weapon/shield, 1.26 scale.
  assert.equal(IMPERATOR_RIG_SCALE, 1.26);
  assert.equal(imperator.userData.rigKind, 'humanoid');
  assert.equal(imperator.userData.rigScale, IMPERATOR_RIG_SCALE);
  assert.ok(imperator.getObjectByName('torso'), 'imperator has a torso');
  assert.ok(imperator.getObjectByName('head'), 'imperator has a head');
  assert.ok(imperator.getObjectByName('cloak'), 'imperator wears a cloak');
  assert.equal(imperator.getObjectByName('weapon_arm'), undefined, 'empty hands (no weapon)');
  assert.equal(imperator.getObjectByName('shield'), undefined, 'no shield');
  let imperatorMeshes = 0;
  imperator.traverse((o) => {
    if (o instanceof THREE.Mesh) imperatorMeshes += 1;
  });
  assert.ok(imperatorMeshes >= 10, `imperator is a visible multi-part rig (${imperatorMeshes})`);

  // Guards: praetorian rigs at 1.05 scale with halberd + shield.
  assert.equal(PRAETORIAN_RIG_SCALE, 1.05);
  for (const [i, guard] of guards.entries()) {
    assert.equal(guard.userData.rigKind, 'humanoid');
    assert.equal(guard.userData.rigScale, PRAETORIAN_RIG_SCALE);
    assert.ok(guard.getObjectByName('weapon_arm'), `guard ${i} has a halberd`);
    assert.ok(guard.getObjectByName('shield'), `guard ${i} has a shield`);
    assert.ok(guard.getObjectByName('torso'));
    assert.ok(guard.getObjectByName('head'));
  }

  // Positions inside the Imperial box, above the floor and under the canopy.
  const expected = [IMPERATOR_REST, ...PRAETORIAN_REST];
  [imperator, ...guards].forEach((rig, i) => {
    const p = worldPosition(rig);
    assert.ok(Math.abs(p.x - expected[i].x) < 1e-6, `rig ${i} x`);
    assert.ok(Math.abs(p.y - expected[i].y) < 1e-6, `rig ${i} y`);
    assert.ok(Math.abs(p.z - (-14 + expected[i].z)) < 1e-6, `rig ${i} z`);
    assert.ok(p.x > BOX_WORLD.minX && p.x < BOX_WORLD.maxX, `rig ${i} inside box x`);
    assert.ok(p.z > BOX_WORLD.minZ && p.z < BOX_WORLD.maxZ, `rig ${i} inside box z`);
    assert.ok(p.y > BOX_WORLD.floorY && p.y < BOX_WORLD.roofY, `rig ${i} between floor and canopy`);
  });
  // Imperator centred, guards symmetric and clearly flanking him.
  const ip = worldPosition(imperator);
  const gp = guards.map(worldPosition);
  assert.equal(ip.x, 0);
  assert.ok(Math.sign(gp[0].x) === -1 && Math.sign(gp[1].x) === 1, 'guards flank left/right');
  assert.ok(Math.abs(gp[0].x + gp[1].x) < 1e-6, 'guards mirror around the Imperator');
  assert.ok(Math.abs(gp[0].x - ip.x) > 2, 'guards are clearly separated from the Imperator');

  // All three face the sand (+Z in world space).
  for (const rig of [imperator, ...guards]) {
    const dir = rig.getWorldDirection(new THREE.Vector3());
    assert.ok(dir.z > 0.999, `rig faces the sand, got z=${dir.z}`);
  }

  // The raised dais grounds them without replacing the floor.
  const dais = requireObject(arena.root, 'arena_imperial_dais');
  dais.updateWorldMatrix(true, false);
  const daisBox = new THREE.Box3().setFromObject(dais);
  assert.ok(Math.abs(daisBox.max.y - 6.24) < 1e-6, 'dais top sits exactly at the rig rest height');

  // Existing imperial set dressing is still there.
  for (const name of ['arena_imperator_holo', 'arena_box_spot']) {
    requireObject(arena.root, name);
  }
  // The existing box spotlight pool covers all three heads (no new light).
  const boxSpot = requireObject(arena.root, 'arena_box_spot') as THREE.SpotLight;
  boxSpot.updateWorldMatrix(true, true);
  const spotOrigin = boxSpot.getWorldPosition(new THREE.Vector3());
  const spotAxis = boxSpot.target
    .getWorldPosition(new THREE.Vector3())
    .sub(spotOrigin)
    .normalize();
  for (const rig of [imperator, ...guards]) {
    const headPos = worldPosition(requireObject(rig, 'head'));
    const toHead = headPos.sub(spotOrigin).normalize();
    assert.ok(
      spotAxis.angleTo(toHead) < boxSpot.angle,
      `${rig.name} stands inside the box spotlight cone`,
    );
  }

  // No new lights: 2 brazier points + the pre-existing box spotlight only.
  const lights = collectLights(scene);
  assert.equal(lights.length, 3);
  assert.equal(lights.filter((l) => l instanceof THREE.SpotLight).length, 1);
  assert.equal(requireObject(arena.root, 'arena_box_spot'), lights.find((l) => l instanceof THREE.SpotLight));
  arena.dispose();
}],
  ['the closer Imperator shot fills the frame in the centre with no occluding set piece', () => {
  const { arena } = build({ imperatorPresent: true });
  arena.root.updateMatrixWorld(true);
  const anchor = ARENA_CAMERA_ANCHORS.imperator;
  const cam = new THREE.PerspectiveCamera(
    anchor.fov,
    ARENA_CAMERA_ANCHORS.inset.width / ARENA_CAMERA_ANCHORS.inset.height,
    0.1,
    200,
  );
  cam.position.set(...anchor.position);
  cam.lookAt(new THREE.Vector3(...anchor.target));
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();

  const raycaster = new THREE.Raycaster();
  const rigs = [
    requireObject(arena.root, IMPERATOR_OBJECT_NAME),
    ...PRAETORIAN_OBJECT_NAMES.map((name) => requireObject(arena.root, name)),
  ];
  const ndcXs: number[] = [];
  const heightFractions: number[] = [];
  for (const [rigIndex, rig] of rigs.entries()) {
    const box = new THREE.Box3().setFromObject(rig);
    const center = box.getCenter(new THREE.Vector3());
    const dir = center.clone().sub(cam.position);
    const distance = dir.length();
    dir.normalize();
    raycaster.set(cam.position, dir);
    const hits = raycaster.intersectObject(arena.root, true);
    assert.ok(hits.length > 0, 'the camera ray reaches the set');
    // The closest surface along the sightline must belong to this rig — the
    // throne, banner, holo ring, balusters or dais must not cover the centre.
    let owner: THREE.Object3D | null = hits[0].object;
    let ownedByRig = false;
    while (owner) {
      if (owner === rig) {
        ownedByRig = true;
        break;
      }
      owner = owner.parent;
    }
    assert.ok(
      ownedByRig && hits[0].distance <= distance,
      `sightline to ${rig.name} is unobstructed by the box set (first hit ${hits[0].object.name || hits[0].object.parent?.name} at ${hits[0].distance.toFixed(2)} vs ${distance.toFixed(2)})`,
    );

    const ndc = center.clone().project(cam);
    ndcXs.push(ndc.x);
    // The closer camera pushes the guards out toward the edges, but both still
    // sit in the central 60% of the width with the whole rig inside the frame.
    assert.ok(
      Math.abs(ndc.x) < 0.6,
      `${rig.name} inside the centre region horizontally (ndc.x ${ndc.x.toFixed(3)})`,
    );
    assert.ok(Math.abs(ndc.y) < 0.5, `${rig.name} near the vertical middle of the shot (ndc.y ${ndc.y.toFixed(3)})`);
    for (const x of [box.min.x, box.max.x]) {
      for (const y of [box.min.y, box.max.y]) {
        for (const z of [box.min.z, box.max.z]) {
          const corner = new THREE.Vector3(x, y, z).project(cam);
          assert.ok(
            Math.abs(corner.x) < 0.75 && Math.abs(corner.y) < 0.75,
            `${rig.name} stays completely inside the frame`,
          );
        }
      }
    }
    // Wave 10: the Wave 9 shot measured 21.3% (Imperator) / 18.5% (guards);
    // the closer anchor must grow them to at least 28% / 24% of frame height.
    const top = box.max.y;
    const bottom = box.min.y;
    const topNdc = new THREE.Vector3(center.x, top, center.z).project(cam).y;
    const bottomNdc = new THREE.Vector3(center.x, bottom, center.z).project(cam).y;
    const heightFraction = Math.abs(topNdc - bottomNdc) / 2;
    heightFractions.push(heightFraction);
    const minHeightFraction = rigIndex === 0 ? 0.28 : 0.24;
    assert.ok(
      heightFraction >= minHeightFraction,
      `${rig.name} fills more of the frame (${(heightFraction * 100).toFixed(1)}% of height)`,
    );
  }
  assert.ok(ndcXs[0] === 0 || Math.abs(ndcXs[0]) < 0.02, 'Imperator is horizontally centred');
  assert.ok(ndcXs[1] < -0.35 && ndcXs[2] > 0.35, 'guards frame him on both sides');
  assert.ok(
    heightFractions[0] > 0.3 && heightFractions[1] > 0.25 && heightFractions[2] > 0.25,
    `actual Wave 10 heights: ${heightFractions.map((h) => `${(h * 100).toFixed(1)}%`).join(' / ')}`,
  );

  // Camera safety: inside the bowl, above the sand/podium and well clear of
  // all set geometry (no inside-the-mesh viewpoint or near-plane clipping).
  const [camX, camY, camZ] = anchor.position;
  assert.ok(camY > 2.0, 'camera is above the sand and podium');
  assert.ok(Math.hypot(camX, camZ) < 9.6, 'camera sits inside the bowl radius');
  // Exact nearest point-to-triangle distance over the set and every crowd
  // instance. This is strictly stronger than the old 512-ray Fibonacci sweep
  // (no surface anywhere within 2 m of the camera, not just along sampled
  // directions) and avoids 512 full-scene raycasts (~0.5 s per run).
  const triangle = new THREE.Triangle();
  const closestPoint = new THREE.Vector3();
  const cornerA = new THREE.Vector3();
  const cornerB = new THREE.Vector3();
  const cornerC = new THREE.Vector3();
  const instanceWorld = new THREE.Matrix4();
  const meshWorld = new THREE.Matrix4();
  const bounds = new THREE.Sphere();
  const instanceCenter = new THREE.Vector3();
  let closestSurface = Infinity;
  let closestName = '';
  const checkGeometrySurface = (
    geometry: THREE.BufferGeometry,
    matrixWorld: THREE.Matrix4,
    name: string,
  ): void => {
    const position = geometry.getAttribute('position');
    if (!position) return;
    const index = geometry.getIndex();
    const count = index ? index.count : position.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const ia = index ? index.getX(i) : i;
      const ib = index ? index.getX(i + 1) : i + 1;
      const ic = index ? index.getX(i + 2) : i + 2;
      cornerA.fromBufferAttribute(position, ia).applyMatrix4(matrixWorld);
      cornerB.fromBufferAttribute(position, ib).applyMatrix4(matrixWorld);
      cornerC.fromBufferAttribute(position, ic).applyMatrix4(matrixWorld);
      triangle.set(cornerA, cornerB, cornerC);
      triangle.closestPointToPoint(cam.position, closestPoint);
      const distance = closestPoint.distanceTo(cam.position);
      if (distance < closestSurface) {
        closestSurface = distance;
        closestName = name;
      }
    }
  };
  arena.root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const geometry = node.geometry as THREE.BufferGeometry;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const sphere = geometry.boundingSphere;
    if (!sphere) return;
    if (node instanceof THREE.InstancedMesh) {
      for (let i = 0; i < node.count; i += 1) {
        node.getMatrixAt(i, instanceWorld);
        meshWorld.multiplyMatrices(node.matrixWorld, instanceWorld);
        instanceCenter.copy(sphere.center).applyMatrix4(meshWorld);
        const radius = sphere.radius * meshWorld.getMaxScaleOnAxis();
        if (instanceCenter.distanceTo(cam.position) - radius >= closestSurface) continue;
        checkGeometrySurface(geometry, meshWorld, node.name || node.parent?.name || node.type);
      }
      return;
    }
    bounds.copy(sphere).applyMatrix4(node.matrixWorld);
    if (bounds.center.distanceTo(cam.position) - bounds.radius >= closestSurface) return;
    checkGeometrySurface(geometry, node.matrixWorld, node.name || node.parent?.name || node.type);
  });
  assert.ok(
    closestSurface > 2,
    `camera is outside all geometry (nearest surface ${closestSurface.toFixed(2)} at ${closestName})`,
  );
  raycaster.set(cam.position, cam.getWorldDirection(new THREE.Vector3()));
  const firstFrameHit = raycaster.intersectObject(arena.root, true)[0];
  assert.ok(
    !firstFrameHit || firstFrameHit.distance > 2,
    'the forward sightline does not start inside or next to set geometry',
  );

  // The closer crop keeps both the box canopy and the far crowd in frame.
  let canopy: THREE.Mesh | undefined;
  arena.root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || node instanceof THREE.InstancedMesh) return;
    const params = (node.geometry as THREE.BoxGeometry).parameters;
    if (
      params &&
      Math.abs(params.width - 9.2) < 1e-6 &&
      Math.abs(params.height - 0.24) < 1e-6 &&
      Math.abs(params.depth - 5.4) < 1e-6
    ) {
      canopy = node;
    }
  });
  assert.ok(canopy, 'the Imperial box canopy mesh is still present');
  canopy.updateWorldMatrix(true, false);
  const canopyCenter = canopy.getWorldPosition(new THREE.Vector3()).project(cam);
  assert.ok(
    Math.abs(canopyCenter.x) < 1 && Math.abs(canopyCenter.y) < 1 && canopyCenter.z < 1,
    `the box canopy stays in frame (ndc ${canopyCenter.x.toFixed(2)}, ${canopyCenter.y.toFixed(2)})`,
  );
  const instanced: THREE.InstancedMesh[] = [];
  arena.root.traverse((node) => {
    if (node instanceof THREE.InstancedMesh) instanced.push(node);
  });
  instanced.sort((a, b) => b.count - a.count);
  assert.ok(instanced[0].count > 1000 && instanced[1].count > 1000, 'the two crowd meshes are the largest instanced sets');
  let visibleCrowd = 0;
  const matrix = new THREE.Matrix4();
  for (const mesh of instanced.slice(0, 2)) {
    mesh.updateWorldMatrix(true, false);
    for (let i = 0; i < mesh.instanceMatrix.count; i += 1) {
      matrix.fromArray(mesh.instanceMatrix.array as Float32Array, i * 16);
      const p = new THREE.Vector3().setFromMatrixPosition(matrix).applyMatrix4(mesh.matrixWorld).project(cam);
      if (Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z < 1) visibleCrowd += 1;
    }
  }
  assert.ok(visibleCrowd >= 60, `the far crowd remains in the closer shot (${visibleCrowd} visible instance points)`);
  arena.dispose();
}],
  ['the box spotlight uses the brighter present baseline, dims when absent, and keeps 3 lights', () => {
  assert.equal(BOX_SPOT_PRESENT_INTENSITY, 165);
  assert.equal(BOX_SPOT_ABSENT_INTENSITY, 42);
  assert.equal(BOX_SPOT_REACTION_PULSE, 85);

  const present = build({ imperatorPresent: true });
  const presentSpot = requireObject(present.arena.root, 'arena_box_spot') as THREE.SpotLight;
  assert.equal(presentSpot.intensity, BOX_SPOT_PRESENT_INTENSITY, 'present baseline starts at 165');
  assert.equal(presentSpot.angle, 0.68, 'widened cone covers both Praetorians');
  present.arena.update(1 / 60, 0.016);
  assert.ok(Math.abs(presentSpot.intensity - BOX_SPOT_PRESENT_INTENSITY) < 1e-6, 'idle present baseline stays 165');
  assert.equal(collectLights(present.scene).length, 3, 'still exactly 3 lights');

  // Reaction pulse remains additive on the brighter baseline, then returns.
  present.arena.triggerImperatorReaction('approve');
  let peak = presentSpot.intensity;
  for (let i = 0; i < 48; i += 1) {
    present.arena.update(1 / 60, 0.1 + i / 60);
    peak = Math.max(peak, presentSpot.intensity);
  }
  assert.ok(peak > BOX_SPOT_PRESENT_INTENSITY + 20, 'reaction pulse still brightens the spot');
  assert.ok(peak <= BOX_SPOT_PRESENT_INTENSITY + BOX_SPOT_REACTION_PULSE + 1e-6, 'pulse stays bounded');
  for (let i = 0; i < 120; i += 1) present.arena.update(1 / 60, 3 + i / 60);
  assert.ok(Math.abs(presentSpot.intensity - BOX_SPOT_PRESENT_INTENSITY) < 1e-3, 'spot returns to 165 after the beat');
  present.arena.dispose();

  const absent = build({ imperatorPresent: false });
  const absentSpot = requireObject(absent.arena.root, 'arena_box_spot') as THREE.SpotLight;
  assert.ok(
    absentSpot.intensity >= 42 && absentSpot.intensity <= 48,
    `absent baseline stays dim (${absentSpot.intensity})`,
  );
  absent.arena.update(1 / 60, 0.016);
  assert.ok(
    absentSpot.intensity >= 42 && absentSpot.intensity <= 48,
    `absent idle baseline stays dim (${absentSpot.intensity})`,
  );
  absent.arena.setImperatorPresent(true);
  assert.equal(absentSpot.intensity, BOX_SPOT_PRESENT_INTENSITY, 'presence toggles up to 165');
  absent.arena.setImperatorPresent(false);
  assert.ok(
    absentSpot.intensity >= 42 && absentSpot.intensity <= 48,
    'absence dims back to the 42-48 baseline',
  );
  assert.equal(collectLights(absent.scene).length, 3, 'no new lights on the absent path');
  absent.arena.dispose();
}],
  ['imperator and guards idle-animate through the shared animator without per-frame allocations', () => {
  const { arena } = build();
  const imperator = requireObject(arena.root, IMPERATOR_OBJECT_NAME);
  const arm = requireObject(imperator, 'right_arm');
  const guard = requireObject(arena.root, PRAETORIAN_OBJECT_NAMES[0]);
  const guardArm = requireObject(guard, 'right_arm');
  const holo = requireObject(arena.root, 'arena_imperator_holo');

  const startImperator = arm.rotation.x;
  const startGuard = guardArm.rotation.x;
  const startChildren = countChildren(arena.root);
  const startHoloGeometry = (holo as THREE.Mesh).geometry;
  let sawImperatorMove = false;
  let sawGuardMove = false;
  for (let i = 1; i <= 90; i += 1) {
    arena.update(1 / 60, i / 60);
    if (Math.abs(arm.rotation.x - startImperator) > 1e-4) sawImperatorMove = true;
    if (Math.abs(guardArm.rotation.x - startGuard) > 1e-4) sawGuardMove = true;
    assert.ok(allFinite(arena.root), 'no NaN in the rig transforms');
  }
  assert.ok(sawImperatorMove, 'Imperator idle sways (alive, not a mannequin)');
  assert.ok(sawGuardMove, 'Praetorian idles in place');
  assert.equal(countChildren(arena.root), startChildren, 'idle adds no objects');
  assert.equal((holo as THREE.Mesh).geometry, startHoloGeometry, 'no per-frame geometry churn');
  arena.dispose();
}],
  ['triggerImperatorReaction plays bounded, distinct beats and returns to idle', () => {
  const { arena } = build({ imperatorPresent: true });
  const imperator = requireObject(arena.root, IMPERATOR_OBJECT_NAME);
  const arm = requireObject(imperator, 'right_arm');
  const holo = requireObject(arena.root, 'arena_imperator_holo') as THREE.Mesh;
  const spot = requireObject(arena.root, 'arena_box_spot') as THREE.SpotLight;

  // Settle idle and record the baseline.
  for (let i = 0; i < 30; i += 1) arena.update(1 / 60, i / 60);
  const baseY = imperator.position.y;
  const baseSpot = spot.intensity;
  const baseHoloScale = holo.scale.x;

  // --- approve: cheer hop (rig rises) + arm animation + holo/spot pulse ---
  arena.triggerImperatorReaction('approve');
  let maxHop = baseY;
  let maxSpot = baseSpot;
  let maxHoloScale = baseHoloScale;
  let sawArmChange = false;
  const armRest = arm.rotation.x;
  for (let i = 0; i < 96; i += 1) {
    arena.update(1 / 60, 1 + i / 60);
    maxHop = Math.max(maxHop, imperator.position.y);
    maxSpot = Math.max(maxSpot, spot.intensity);
    maxHoloScale = Math.max(maxHoloScale, holo.scale.x);
    if (Math.abs(arm.rotation.x - armRest) > 0.01) sawArmChange = true;
    assert.ok(allFinite(arena.root), 'approve keeps rig transforms finite');
  }
  assert.ok(maxHop > baseY + 0.05, `approve visibly lifts the Imperator (${maxHop - baseY})`);
  assert.ok(maxSpot > baseSpot + 20, 'approve pulses the existing box spotlight');
  assert.ok(maxHoloScale > baseHoloScale + 0.1, 'approve pulses the holo ring');
  assert.ok(sawArmChange, 'approve drives the arm through the animator');
  assert.ok(imperator.rotation.x <= 1e-9, 'approve rocks back (negative pitch)');
  // Back to idle after the beat: root planted, spot + holo at baseline again.
  for (let i = 0; i < 60; i += 1) arena.update(1 / 60, 3 + i / 60);
  assert.ok(Math.abs(imperator.position.y - baseY) < 1e-9, 'root height returns to idle');
  assert.ok(Math.abs(imperator.position.x - IMPERATOR_REST.x) < 1e-9);
  assert.ok(Math.abs(imperator.rotation.x) < 1e-9, 'lean returns to idle');
  assert.ok(Math.abs(spot.intensity - baseSpot) < 1e-3, 'spot returns to its idle intensity');
  assert.ok(Math.abs(holo.scale.x - 1) < 1e-9, 'holo scale returns to idle');

  // --- rage: leans in and stomp-shakes (x offset), no hop ---
  arena.triggerImperatorReaction('rage');
  let maxRagePitch = 0;
  let maxRageDx = 0;
  let maxRageY = imperator.position.y;
  for (let i = 0; i < 30; i += 1) {
    arena.update(1 / 60, 5 + i / 60);
    maxRagePitch = Math.max(maxRagePitch, imperator.rotation.x);
    maxRageDx = Math.max(maxRageDx, Math.abs(imperator.position.x - IMPERATOR_REST.x));
    maxRageY = Math.max(maxRageY, imperator.position.y);
    assert.ok(allFinite(arena.root));
  }
  assert.ok(maxRagePitch > 0.03, `rage leans forward (${maxRagePitch})`);
  assert.ok(maxRageDx > 0.005, `rage shakes sideways (${maxRageDx})`);
  assert.ok(maxRageY <= baseY + 1e-9, 'rage never hops like approve');

  // --- latest wins: an approve mid-rage switches sign immediately ---
  arena.triggerImperatorReaction('approve');
  arena.update(1 / 60, 6);
  assert.ok(imperator.rotation.x < 0, 'latest trigger (approve) overrides the running rage');
  arena.triggerImperatorReaction('rage');
  arena.update(1 / 60, 6.02);
  assert.ok(imperator.rotation.x > 0, 'latest trigger (rage) overrides approve');

  // --- awe: rocks back further and rises slightly ---
  arena.triggerImperatorReaction('awe');
  let maxAwePitch = 0;
  let maxAweY = imperator.position.y;
  for (let i = 0; i < 40; i += 1) {
    arena.update(1 / 60, 7 + i / 60);
    maxAwePitch = Math.max(maxAwePitch, -imperator.rotation.x);
    maxAweY = Math.max(maxAweY, imperator.position.y);
    assert.ok(allFinite(arena.root));
  }
  assert.ok(maxAwePitch > 0.06, `awe rocks back strongly (${maxAwePitch})`);
  assert.ok(maxAweY > baseY + 0.01, 'awe lifts slightly onto the heels');

  // Bounded: after the beat everything is back on idle.
  for (let i = 0; i < 120; i += 1) arena.update(1 / 60, 9 + i / 60);
  assert.deepEqual(
    [imperator.position.x, imperator.position.y, imperator.position.z],
    [IMPERATOR_REST.x, IMPERATOR_REST.y, IMPERATOR_REST.z],
    'reaction settles back exactly onto the rest spot',
  );
  assert.equal(imperator.rotation.x, 0);
  assert.ok(Math.abs(spot.intensity - baseSpot) < 1e-3);
  assert.ok(allFinite(arena.root));

  // Repeated / invalid triggers are safe and latest still wins.
  const seen: ImperatorReaction[] = ['approve', 'rage', 'awe'];
  for (let i = 0; i < 60; i += 1) {
    arena.triggerImperatorReaction(seen[i % 3]);
    arena.update(0.016, 11 + i * 0.016);
    assert.ok(allFinite(arena.root), `repeated triggers stay finite on frame ${i}`);
  }
  // @ts-expect-error deliberately invalid kind at runtime
  arena.triggerImperatorReaction('nope');
  arena.update(0.016, 12);
  assert.ok(allFinite(arena.root), 'unknown reaction kinds are ignored safely');
  assert.ok(collectLights(arena.root).length === 3, 'reactions add no lights');

  arena.dispose();
  const childrenAfterDispose = countChildren(arena.root);
  // After dispose every entry point (new and old) stays inert.
  arena.triggerImperatorReaction('approve');
  arena.update(0.016, 13);
  arena.triggerVictoryPulse();
  assert.equal(countChildren(arena.root), childrenAfterDispose, 'post-dispose triggers add nothing');
  assert.equal(allFinite(arena.root), true);
}],
  ['low-fidelity build keeps the court present and reactions safe', () => {
  const { scene, arena } = build({ lowFidelity: true, reducedMotion: true });
  const imperator = requireObject(arena.root, IMPERATOR_OBJECT_NAME);
  const guards = PRAETORIAN_OBJECT_NAMES.map((name) => requireObject(arena.root, name));
  assert.equal(imperator.userData.rigScale, IMPERATOR_RIG_SCALE);
  guards.forEach((g) => assert.equal(g.userData.rigScale, PRAETORIAN_RIG_SCALE));
  assert.ok(guards.every((g) => g.getObjectByName('weapon_arm') && g.getObjectByName('shield')));
  // Software path: rigs never cast shadows (same figures, cheaper lighting).
  let casting = 0;
  for (const rig of [imperator, ...guards]) {
    rig.traverse((o) => {
      if (o instanceof THREE.Mesh && o.castShadow) casting += 1;
    });
  }
  assert.equal(casting, 0, 'low-fidelity rigs cast no shadows');

  for (const kind of ['approve', 'rage', 'awe'] as const) {
    arena.triggerImperatorReaction(kind);
    for (let i = 0; i < 30; i += 1) {
      arena.update(0.016, i * 0.016);
      assert.ok(allFinite(arena.root), `low-fidelity ${kind} stays finite`);
    }
  }
  arena.dispose();
  arena.dispose();
  assert.equal(scene.children.length, 0);
  arena.triggerImperatorReaction('awe');
  assert.doesNotThrow(() => arena.update(0.016, 1));
}],
  ['disposing the arena releases the Imperial court geometries and materials exactly once', () => {
  const { scene, arena } = build({ imperatorPresent: true });
  const rigs = [
    requireObject(arena.root, IMPERATOR_OBJECT_NAME),
    ...PRAETORIAN_OBJECT_NAMES.map((name) => requireObject(arena.root, name)),
  ];
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  for (const rig of rigs) {
    rig.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        geometries.add(o.geometry);
        const m = o.material;
        if (Array.isArray(m)) m.forEach((entry) => materials.add(entry));
        else materials.add(m);
      }
    });
  }
  assert.ok(geometries.size > 40, `court owns many geometries (${geometries.size})`);
  assert.ok(materials.size > 5, `court owns materials (${materials.size})`);

  const geometryDisposals = new Map<THREE.BufferGeometry, number>();
  for (const geo of geometries) {
    geometryDisposals.set(geo, 0);
    const original = geo.dispose.bind(geo);
    geo.dispose = () => {
      geometryDisposals.set(geo, (geometryDisposals.get(geo) ?? 0) + 1);
      original();
    };
  }
  const materialDisposals = new Map<THREE.Material, number>();
  for (const mat of materials) {
    materialDisposals.set(mat, 0);
    const original = mat.dispose.bind(mat);
    mat.dispose = () => {
      materialDisposals.set(mat, (materialDisposals.get(mat) ?? 0) + 1);
      original();
    };
  }

  arena.triggerImperatorReaction('approve');
  arena.dispose();
  arena.dispose();

  for (const [geo, count] of geometryDisposals) {
    assert.equal(count, 1, 'each court geometry is disposed exactly once');
    assert.equal(geo.id >= 0, true);
  }
  for (const [mat, count] of materialDisposals) {
    assert.equal(count, 1, 'each court material is disposed exactly once');
    assert.equal(mat.id >= 0, true);
  }
  assert.equal(scene.children.length, 0, 'the arena root is detached from the scene');
  assert.equal(arena.root.parent, null);
  assert.equal(arena.root.getObjectByName(IMPERATOR_OBJECT_NAME), rigs[0], 'disposed rigs are only reachable via the detached root');
  // New court objects after dispose must not leak into the scene.
  arena.update(0.016, 1);
  arena.triggerImperatorReaction('rage');
  arena.update(0.016, 2);
  assert.equal(scene.children.length, 0);
}],
];








test('arenaImperator.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaImperator.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
