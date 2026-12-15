/**
 * Wave 30 — visible arena wounds.
 *
 * `attachArenaWound(rig, woundId)` dresses a built humanoid/beast rig with the
 * bandage, splint or patch for a persistent wound. The props are parented to
 * animated rig parts, named `arena_wound_<id>` (idempotent), and disposed with
 * the rig like any gear prop.
 */
import * as THREE from 'three';
import type { ArticulatedActorRig } from './rigFactory';
import type { ArenaWoundId } from '../../game/types';

const WOUND_PREFIX = 'arena_wound_';
const BANDAGE = 0xece4d2;
const BANDAGE_SHADE = 0xcfc4ac;
const BLOOD = 0x8f1f22;
const BRUISE = 0x3d2c52;
const IRON = 0x1c1b1e;
const WOOD = 0x7a5a34;

function material(color: number, rough = 0.8, metal = 0.05): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
}

function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  mat: THREE.Material,
  position: [number, number, number],
  rotation?: [number, number, number]
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

/** Three overlapping white wraps around a limb/torso (torus rings on the y axis). */
function addWrapRings(
  group: THREE.Object3D,
  s: number,
  radius: number,
  tube: number,
  ys: number[]
): void {
  const mat = material(BANDAGE, 0.9, 0.0);
  const shade = material(BANDAGE_SHADE, 0.9, 0.0);
  ys.forEach((y, index) => {
    addMesh(
      group,
      new THREE.TorusGeometry(radius * s, tube * s, 8, 20),
      index % 2 === 0 ? mat : shade,
      [0, y * s, 0],
      [Math.PI / 2, 0, 0]
    );
  });
}

function addBrowWound(group: THREE.Object3D, s: number): void {
  const blood = material(BLOOD, 0.7, 0.0);
  const bandage = material(BANDAGE, 0.9, 0.0);
  addMesh(group, new THREE.BoxGeometry(0.115 * s, 0.016 * s, 0.02 * s), blood, [0.028 * s, 0.24 * s, 0.128 * s], [0, 0, -0.2]);
  addMesh(group, new THREE.BoxGeometry(0.1 * s, 0.05 * s, 0.025 * s), bandage, [0.01 * s, 0.3 * s, 0.09 * s], [0.25, 0, 0]);
}

function addBlackEye(group: THREE.Object3D, s: number): void {
  const bruise = material(BRUISE, 0.75, 0);
  const swelling = material(0x4b3a5e, 0.6, 0);
  const patch = addMesh(group, new THREE.SphereGeometry(0.052 * s, 10, 8), bruise, [0.06 * s, 0.155 * s, 0.115 * s]);
  patch.scale.set(1, 0.95, 0.45);
  addMesh(group, new THREE.SphereGeometry(0.032 * s, 8, 6), swelling, [0.062 * s, 0.135 * s, 0.13 * s]);
}

function addBandagedEye(group: THREE.Object3D, s: number): void {
  const patchMat = material(IRON, 0.7, 0.1);
  const strapMat = material(0x2b2620, 0.85, 0.05);
  const patch = addMesh(group, new THREE.CylinderGeometry(0.055 * s, 0.055 * s, 0.02 * s, 14), patchMat, [0.058 * s, 0.15 * s, 0.13 * s], [Math.PI / 2, 0, 0]);
  patch.scale.set(1, 1, 1.25);
  addMesh(group, new THREE.TorusGeometry(0.146 * s, 0.012 * s, 6, 22), strapMat, [0, 0.16 * s, 0.01 * s], [Math.PI / 2 - 0.16, 0, 0.18]);
}

function addBandagedArm(group: THREE.Object3D, s: number): void {
  addWrapRings(group, s, 0.1, 0.026, [-0.17, -0.24, -0.31]);
  addMesh(group, new THREE.BoxGeometry(0.05 * s, 0.06 * s, 0.03 * s), material(BANDAGE_SHADE, 0.9, 0), [0.1 * s, -0.24 * s, 0.02 * s], [0, 0, 0.3]);
}

function addRibWrap(group: THREE.Object3D, s: number): void {
  const bandage = material(BANDAGE, 0.92, 0.0);
  const shade = material(BANDAGE_SHADE, 0.92, 0.0);
  [0.03, 0.1, 0.17, 0.24].forEach((y, index) => {
    addMesh(
      group,
      new THREE.TorusGeometry((0.235 - index * 0.004) * s, 0.036 * s, 8, 22),
      index % 2 === 0 ? bandage : shade,
      [0, y * s, 0],
      [Math.PI / 2, 0, 0]
    );
  });
  addMesh(group, new THREE.BoxGeometry(0.07 * s, 0.05 * s, 0.02 * s), material(BLOOD, 0.8, 0), [0.12 * s, 0.09 * s, 0.23 * s]);
}

function addGoredShoulder(group: THREE.Object3D, s: number): void {
  const pad = material(BANDAGE, 0.9, 0);
  const blood = material(BLOOD, 0.75, 0);
  const wrap = addMesh(group, new THREE.SphereGeometry(0.115 * s, 12, 10), pad, [0, 0.0, 0.02 * s]);
  wrap.scale.set(1.15, 0.85, 1.05);
  addMesh(group, new THREE.SphereGeometry(0.06 * s, 8, 8), blood, [0.03 * s, 0.045 * s, 0.085 * s]);
  addMesh(group, new THREE.TorusGeometry(0.1 * s, 0.022 * s, 8, 18), material(BANDAGE_SHADE, 0.9, 0), [0, -0.11 * s, 0], [Math.PI / 2, 0, 0]);
}

function addLegSplint(group: THREE.Object3D, s: number): void {
  const wood = material(WOOD, 0.8, 0.05);
  const bandage = material(BANDAGE, 0.9, 0);
  // Two wooden slats down the front/side of the leg with linen bindings.
  [-0.095, 0.095].forEach((x) => {
    addMesh(group, new THREE.BoxGeometry(0.035 * s, 0.42 * s, 0.045 * s), wood, [x * s, -0.27 * s, 0.055 * s]);
  });
  [-0.11, -0.24, -0.37].forEach((y, index) => {
    addMesh(group, new THREE.TorusGeometry(0.105 * s, 0.022 * s, 8, 18), bandage, [0, y * s, 0], [Math.PI / 2, 0, 0]);
    if (index === 1) {
      addMesh(group, new THREE.BoxGeometry(0.26 * s, 0.026 * s, 0.026 * s), material(BANDAGE_SHADE, 0.9, 0), [0, y * s, 0.085 * s]);
    }
  });
}

function addKnuckleWrap(group: THREE.Object3D, s: number): void {
  const bandage = material(BANDAGE, 0.9, 0);
  const shade = material(BANDAGE_SHADE, 0.9, 0);
  addMesh(group, new THREE.TorusGeometry(0.062 * s, 0.024 * s, 8, 16), bandage, [0, 0.02 * s, 0], [Math.PI / 2, 0, 0]);
  const fist = addMesh(group, new THREE.BoxGeometry(0.145 * s, 0.13 * s, 0.16 * s), shade, [0, 0.075 * s, 0.005 * s]);
  fist.scale.set(1, 1, 1);
  addMesh(group, new THREE.BoxGeometry(0.15 * s, 0.03 * s, 0.165 * s), bandage, [0, 0.115 * s, 0.005 * s]);
  addMesh(group, new THREE.BoxGeometry(0.15 * s, 0.03 * s, 0.165 * s), bandage, [0, 0.03 * s, 0.005 * s]);
}

/**
 * Attach one visible wound to a rig. Returns true when the prop exists after
 * the call (including "already attached"); unknown ids return false.
 */
export function attachArenaWound(rig: ArticulatedActorRig, woundId: ArenaWoundId): boolean {
  if (!rig || !woundId) return false;
  const name = `${WOUND_PREFIX}${woundId}`;
  if (rig.root.getObjectByName(name)) return true;
  const s = rig.scale;
  const isBeast = rig.kind === 'beast';
  const group = new THREE.Group();
  group.name = name;
  group.userData.woundId = woundId;

  let parent: THREE.Object3D;
  let position: [number, number, number];

  if (isBeast) {
    parent = rig.parts.head;
    position = [0, 0.08 * s, 0.08 * s];
  } else {
    switch (woundId) {
      case 'split_brow':
      case 'black_eye':
      case 'bandaged_eye':
        parent = rig.parts.head;
        position = [0, 0, 0];
        break;
      case 'bandaged_arm':
        parent = rig.parts.rightArm;
        position = [0, 0, 0];
        break;
      case 'knuckle_wrap':
        parent = rig.parts.rightArm;
        position = [0, -0.36 * s, 0.06 * s];
        break;
      case 'rib_wrap':
        parent = rig.parts.torso;
        position = [0, 0, 0];
        break;
      case 'gored_shoulder':
        parent = rig.parts.leftArm;
        position = [0, 0.04 * s, 0.02 * s];
        break;
      case 'leg_splint':
        parent = rig.parts.rightLeg;
        position = [0, 0, 0];
        break;
      default:
        return false;
    }
  }

  switch (woundId) {
    case 'split_brow':
      addBrowWound(group, s);
      break;
    case 'black_eye':
      addBlackEye(group, s);
      break;
    case 'bandaged_eye':
      addBandagedEye(group, s);
      break;
    case 'bandaged_arm':
      addBandagedArm(group, s);
      break;
    case 'rib_wrap':
      addRibWrap(group, s);
      break;
    case 'gored_shoulder':
      addGoredShoulder(group, s);
      break;
    case 'leg_splint':
      addLegSplint(group, s);
      break;
    case 'knuckle_wrap':
      addKnuckleWrap(group, s);
      break;
    default:
      return false;
  }
  group.position.set(position[0], position[1], position[2]);
  parent.add(group);
  return true;
}

export const ARENA_WOUND_PROP_IDS: ReadonlyArray<ArenaWoundId> = [
  'split_brow',
  'black_eye',
  'bandaged_arm',
  'rib_wrap',
  'gored_shoulder',
  'leg_splint',
  'knuckle_wrap',
  'bandaged_eye',
];
