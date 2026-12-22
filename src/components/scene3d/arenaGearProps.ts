/**
 * Wave 28 — Arena Armory gear, actually worn.
 *
 * `attachArenaGear(rig, weapon)` adds the visible prop meshes for a piece of
 * arena gear to a built humanoid/beast rig. Weapon-shaped gear (gladius,
 * trident, falx, goad, caestus, rubber chicken, pacifier scepter) is handled by
 * the weapon-kind override in CombatArena3D; this module adds the props the
 * weapon system has no mesh for: the chicken, the stola, the diaper, the pram,
 * the collar, the thorn crown, the manacles, the laurel and the net.
 *
 * Everything is parented to an existing animated rig part (right arm, head,
 * torso, pelvis) so the gear moves with the body. Each group is named
 * `arena_gear_<id>` and carries `userData.gearId`; calling twice is a no-op.
 */
import * as THREE from 'three';
import type { ArticulatedActorRig } from './rigFactory';
import type { ArenaWeaponDef, ArenaWeaponId } from '../../game/types';

const GEAR_PREFIX = 'arena_gear_';

function material(
  color: number,
  options: { metal?: number; rough?: number; emissive?: number; glow?: number; double?: boolean } = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    metalness: options.metal ?? 0.2,
    roughness: options.rough ?? 0.6,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.glow ?? 0,
    side: options.double ? THREE.DoubleSide : THREE.FrontSide,
  });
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

const YELLOW = 0xf2cf3a;
const RED = 0xc0392b;
const ORANGE = 0xe67e22;
const GOLD = 0xd4a44a;
const GOLD_BRIGHT = 0xffd66b;
const IRON = 0x4a4f57;
const LAVENDER = 0xd9b8f0;
const BABY_WHITE = 0xf2efe6;
const BABY_PINK = 0xf4b6c2;
const CYAN = 0x3ee8d2;
const RUST = 0x7a3b2e;
const ROPE = 0x6b5a45;

function addLaurel(group: THREE.Object3D, s: number): void {
  const gold = material(GOLD_BRIGHT, { metal: 0.85, rough: 0.25, emissive: 0xb07a1a, glow: 0.35 });
  addMesh(group, new THREE.TorusGeometry(0.15 * s, 0.02 * s, 8, 18, Math.PI * 1.45), gold, [0, 0.2 * s, 0], [Math.PI / 2 - 0.18, 0, Math.PI * 0.72]);
  const gemMat = material(0xff3b30, { metal: 0.2, rough: 0.2, emissive: 0xff3b30, glow: 0.6 });
  addMesh(group, new THREE.SphereGeometry(0.026 * s, 8, 8), gemMat, [0, 0.205 * s, 0.15 * s]);
}

function addChicken(group: THREE.Object3D, s: number): void {
  const yellow = material(YELLOW, { rough: 0.55 });
  const red = material(RED, { rough: 0.6 });
  const orange = material(ORANGE, { rough: 0.4 });
  const black = material(0x111111, { rough: 0.4 });
  const body = addMesh(group, new THREE.SphereGeometry(0.115 * s, 12, 10), yellow, [0, 0.1 * s, 0]);
  body.scale.set(1.05, 1.15, 0.9);
  addMesh(group, new THREE.CylinderGeometry(0.045 * s, 0.055 * s, 0.13 * s, 8), yellow, [0, 0.22 * s, 0]);
  addMesh(group, new THREE.SphereGeometry(0.075 * s, 12, 10), yellow, [0, 0.31 * s, 0.01 * s]);
  // comb
  addMesh(group, new THREE.BoxGeometry(0.02 * s, 0.06 * s, 0.07 * s), red, [0, 0.385 * s, 0]);
  addMesh(group, new THREE.BoxGeometry(0.02 * s, 0.045 * s, 0.055 * s), red, [0.015 * s, 0.38 * s, 0.04 * s], [0, 0, -0.3]);
  addMesh(group, new THREE.BoxGeometry(0.02 * s, 0.045 * s, 0.055 * s), red, [-0.015 * s, 0.38 * s, 0.04 * s], [0, 0, 0.3]);
  // beak & eyes
  addMesh(group, new THREE.ConeGeometry(0.028 * s, 0.07 * s, 8), orange, [0, 0.305 * s, 0.095 * s], [Math.PI / 2, 0, 0]);
  addMesh(group, new THREE.SphereGeometry(0.013 * s, 6, 6), black, [0.035 * s, 0.335 * s, 0.06 * s]);
  addMesh(group, new THREE.SphereGeometry(0.013 * s, 6, 6), black, [-0.035 * s, 0.335 * s, 0.06 * s]);
  // legs
  const legL = addMesh(group, new THREE.CylinderGeometry(0.011 * s, 0.011 * s, 0.1 * s, 6), orange, [0.035 * s, -0.02 * s, 0]);
  legL.rotation.z = 0.12;
  const legR = addMesh(group, new THREE.CylinderGeometry(0.011 * s, 0.011 * s, 0.1 * s, 6), orange, [-0.035 * s, -0.02 * s, 0]);
  legR.rotation.z = -0.12;
  // tail
  addMesh(group, new THREE.ConeGeometry(0.035 * s, 0.12 * s, 6), red, [0, 0.15 * s, -0.11 * s], [-0.8, 0, 0]);
}

function addPacifierScepter(group: THREE.Object3D, s: number): void {
  const gold = material(GOLD, { metal: 0.8, rough: 0.28 });
  const pink = material(BABY_PINK, { rough: 0.5 });
  const cyan = material(CYAN, { metal: 0.4, rough: 0.2, emissive: CYAN, glow: 0.5 });
  addMesh(group, new THREE.CylinderGeometry(0.024 * s, 0.03 * s, 0.92 * s, 8), gold, [0, 0.44 * s, 0]);
  addMesh(group, new THREE.SphereGeometry(0.045 * s, 10, 8), gold, [0, 0.01 * s, 0]);
  // guard disc
  addMesh(group, new THREE.CylinderGeometry(0.155 * s, 0.155 * s, 0.035 * s, 18), cyan, [0, 0.9 * s, 0]);
  addMesh(group, new THREE.TorusGeometry(0.155 * s, 0.025 * s, 8, 22), gold, [0, 0.9 * s, 0], [Math.PI / 2, 0, 0]);
  // nipple bulb
  addMesh(group, new THREE.SphereGeometry(0.085 * s, 12, 10), pink, [0, 0.99 * s, 0]);
  addMesh(group, new THREE.TorusGeometry(0.085 * s, 0.022 * s, 8, 18), cyan, [0, 0.93 * s, 0], [Math.PI / 2, 0, 0]);
}

function addDiaper(group: THREE.Object3D, s: number): void {
  const white = material(BABY_WHITE, { rough: 0.85, metal: 0 });
  const gold = material(GOLD, { metal: 0.7, rough: 0.3 });
  const puff = addMesh(group, new THREE.SphereGeometry(0.24 * s, 14, 12), white, [0, -0.02 * s, 0.02 * s]);
  puff.scale.set(1.02, 0.8, 0.92);
  addMesh(group, new THREE.TorusGeometry(0.21 * s, 0.032 * s, 8, 20), gold, [0, 0.11 * s, 0.01 * s], [Math.PI / 2, 0, 0]);
  // pin
  addMesh(group, new THREE.BoxGeometry(0.05 * s, 0.05 * s, 0.02 * s), gold, [0, 0.055 * s, 0.225 * s]);
}

function addPram(group: THREE.Object3D, s: number): void {
  const gold = material(GOLD, { metal: 0.78, rough: 0.3 });
  const goldDark = material(0x9b7a2e, { metal: 0.7, rough: 0.35 });
  const rubber = material(0x1d1d22, { rough: 0.9, metal: 0.05 });
  const ivory = material(BABY_WHITE, { rough: 0.5 });
  // body
  addMesh(group, new THREE.BoxGeometry(0.44 * s, 0.2 * s, 0.32 * s), gold, [0, 0.44 * s, 0]);
  addMesh(group, new THREE.BoxGeometry(0.36 * s, 0.06 * s, 0.26 * s), ivory, [0, 0.55 * s, 0.01 * s]);
  // hood
  addMesh(group, new THREE.SphereGeometry(0.2 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), goldDark, [0, 0.58 * s, -0.1 * s], [0.35, 0, 0]);
  // wheels
  for (const wx of [-0.17 * s, 0.17 * s]) {
    for (const wz of [-0.14 * s, 0.14 * s]) {
      addMesh(group, new THREE.CylinderGeometry(0.115 * s, 0.115 * s, 0.045 * s, 14), rubber, [wx, 0.115 * s, wz], [0, 0, Math.PI / 2]);
      addMesh(group, new THREE.SphereGeometry(0.045 * s, 8, 8), gold, [wx + (wx > 0 ? 0.028 * s : -0.028 * s), 0.115 * s, wz]);
    }
  }
  // handle
  addMesh(group, new THREE.CylinderGeometry(0.016 * s, 0.016 * s, 0.42 * s, 8), gold, [0.19 * s, 0.66 * s, -0.2 * s], [0.55, 0, 0.32]);
  addMesh(group, new THREE.CylinderGeometry(0.016 * s, 0.016 * s, 0.42 * s, 8), gold, [-0.19 * s, 0.66 * s, -0.2 * s], [0.55, 0, -0.32]);
  addMesh(group, new THREE.CylinderGeometry(0.018 * s, 0.018 * s, 0.44 * s, 8), goldDark, [0, 0.84 * s, -0.31 * s], [0, 0, Math.PI / 2]);
}

function addCollar(group: THREE.Object3D, s: number): void {
  const dark = material(0x23272e, { metal: 0.8, rough: 0.3 });
  const cyan = material(CYAN, { metal: 0.2, rough: 0.2, emissive: CYAN, glow: 0.9 });
  addMesh(group, new THREE.TorusGeometry(0.155 * s, 0.03 * s, 10, 24), dark, [0, 0.36 * s, 0.005 * s], [Math.PI / 2, 0, 0]);
  for (const x of [-0.07 * s, 0, 0.07 * s]) {
    addMesh(group, new THREE.SphereGeometry(0.018 * s, 8, 8), cyan, [x, 0.36 * s, 0.155 * s]);
  }
  addMesh(group, new THREE.BoxGeometry(0.07 * s, 0.05 * s, 0.035 * s), dark, [0, 0.345 * s, 0.17 * s]);
}

function addThornCrown(group: THREE.Object3D, s: number): void {
  const rust = material(RUST, { metal: 0.5, rough: 0.65 });
  const red = material(0x8e1b1b, { rough: 0.5, emissive: 0x3a0808, glow: 0.3 });
  addMesh(group, new THREE.TorusGeometry(0.14 * s, 0.013 * s, 6, 20), rust, [0, 0.2 * s, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2;
    const spike = new THREE.Group();
    spike.rotation.y = angle;
    addMesh(spike, new THREE.ConeGeometry(0.016 * s, 0.075 * s, 6), rust, [0, 0.215 * s, 0.14 * s], [Math.PI / 2, 0, 0]);
    group.add(spike);
  }
  for (const angle of [0.4, 2.6, 4.6]) {
    addMesh(group, new THREE.SphereGeometry(0.018 * s, 6, 6), red, [Math.cos(angle) * 0.14 * s, 0.225 * s, Math.sin(angle) * 0.14 * s]);
  }
}

function addManacles(group: THREE.Object3D, s: number): void {
  const gold = material(GOLD, { metal: 0.85, rough: 0.25 });
  addMesh(group, new THREE.TorusGeometry(0.06 * s, 0.021 * s, 8, 16), gold, [0, -0.39 * s, 0.06 * s], [Math.PI / 2, 0, 0]);
}

function addNet(group: THREE.Object3D, s: number): void {
  const rope = material(ROPE, { rough: 0.9, metal: 0.05 });
  addMesh(group, new THREE.TorusGeometry(0.085 * s, 0.018 * s, 6, 16), rope, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addMesh(group, new THREE.TorusGeometry(0.065 * s, 0.016 * s, 6, 16), rope, [0, 0.02 * s, 0.015 * s], [Math.PI / 2, 0.4, 0]);
  addMesh(group, new THREE.TorusGeometry(0.05 * s, 0.014 * s, 6, 16), rope, [0, 0.04 * s, 0.03 * s], [Math.PI / 2, 0.8, 0]);
}

function addDress(group: THREE.Object3D, s: number): void {
  const cloth = material(LAVENDER, { rough: 0.8, metal: 0.02, double: true });
  const trim = material(0xf7e6ff, { rough: 0.6, metal: 0.05 });
  addMesh(group, new THREE.CylinderGeometry(0.16 * s, 0.35 * s, 0.64 * s, 14, 1, true), cloth, [0, -0.25 * s, 0]);
  addMesh(group, new THREE.TorusGeometry(0.35 * s, 0.03 * s, 8, 20), trim, [0, -0.57 * s, 0], [Math.PI / 2, 0, 0]);
  addMesh(group, new THREE.TorusGeometry(0.165 * s, 0.022 * s, 8, 20), trim, [0, 0.065 * s, 0], [Math.PI / 2, 0, 0]);
}

function addCaestus(group: THREE.Object3D, s: number): void {
  const iron = material(IRON, { metal: 0.8, rough: 0.35 });
  const bronze = material(0xb08a42, { metal: 0.7, rough: 0.3 });
  const fist = addMesh(group, new THREE.BoxGeometry(0.13 * s, 0.16 * s, 0.15 * s), iron, [0, 0.02 * s, 0]);
  fist.rotation.x = 0.1;
  for (const [sx, sy] of [[-0.035, 0.05], [0.035, 0.05], [-0.035, -0.02], [0.035, -0.02]]) {
    addMesh(group, new THREE.SphereGeometry(0.018 * s, 6, 6), bronze, [sx * s, sy * s, 0.085 * s]);
  }
  addMesh(group, new THREE.TorusGeometry(0.062 * s, 0.018 * s, 6, 14), bronze, [0, 0.1 * s, 0], [Math.PI / 2, 0, 0]);
}

function addCapAndBells(group: THREE.Object3D, s: number): void {
  const motleyA = material(0x7a2a8c, { rough: 0.7, metal: 0.05 });
  const motleyB = material(0xd9a441, { rough: 0.6, metal: 0.1 });
  const brass = material(GOLD_BRIGHT, { metal: 0.85, rough: 0.22, emissive: 0xb07a1a, glow: 0.25 });
  // Soft motley hood fitted over the cranium with two flopping points.
  const hood = addMesh(group, new THREE.SphereGeometry(0.175 * s, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), motleyA, [0, 0.19 * s, 0.02 * s]);
  hood.scale.set(1.0, 0.95, 1.02);
  addMesh(group, new THREE.TorusGeometry(0.165 * s, 0.024 * s, 8, 20), motleyB, [0, 0.15 * s, 0.02 * s], [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1] as const) {
    const point = addMesh(group, new THREE.ConeGeometry(0.055 * s, 0.24 * s, 8), side < 0 ? motleyA : motleyB, [side * 0.15 * s, 0.28 * s, -0.02 * s], [0.1, 0, side * -0.72]);
    point.scale.z = 0.86;
    addMesh(group, new THREE.SphereGeometry(0.034 * s, 8, 8), brass, [side * 0.245 * s, 0.185 * s, 0.0]);
  }
  for (const x of [-0.11 * s, 0.11 * s, 0]) {
    addMesh(group, new THREE.SphereGeometry(0.025 * s, 8, 8), brass, [x, 0.165 * s, 0.155 * s]);
  }
}

function addWoodenRudis(group: THREE.Object3D, s: number): void {
  const wood = material(0x9a6a3a, { rough: 0.82, metal: 0.02 });
  const woodDark = material(0x5e3d20, { rough: 0.85, metal: 0.02 });
  const leather = material(0x3a2a1e, { rough: 0.9, metal: 0.02 });
  // Carved training blade: blunt rounded tip, crossguard, wrapped grip.
  const blade = addMesh(group, new THREE.BoxGeometry(0.075 * s, 0.5 * s, 0.026 * s), wood, [0, 0.33 * s, 0]);
  blade.rotation.z = 0.02;
  addMesh(group, new THREE.SphereGeometry(0.04 * s, 8, 8), wood, [0, 0.585 * s, 0]);
  addMesh(group, new THREE.BoxGeometry(0.19 * s, 0.035 * s, 0.045 * s), woodDark, [0, 0.075 * s, 0]);
  addMesh(group, new THREE.CylinderGeometry(0.024 * s, 0.027 * s, 0.16 * s, 8), leather, [0, -0.02 * s, 0]);
  addMesh(group, new THREE.SphereGeometry(0.036 * s, 8, 8), woodDark, [0, -0.105 * s, 0]);
  // Tally notches painted down the flat.
  for (let i = 0; i < 3; i += 1) {
    addMesh(group, new THREE.BoxGeometry(0.045 * s, 0.012 * s, 0.03 * s), woodDark, [0, (0.2 + i * 0.1) * s, 0]);
  }
}

/**
 * Attach the visible prop(s) for a piece of arena gear to a built rig. Returns
 * true when something was added (or was already present). Weapon-shaped gear
 * with no prop mesh of its own (gladius, falx, goad) is a no-op here — the
 * weapon-kind override draws it.
 */
function addArenaGearGeometry(group: THREE.Object3D, id: ArenaWeaponId, s: number): boolean {
  switch (id) {
    case 'rubber_chicken':
      addChicken(group, s);
      return true;
    case 'man_dress':
      addDress(group, s);
      return true;
    case 'pacifier_scepter':
      addPacifierScepter(group, s);
      return true;
    case 'diaper_of_shame':
      addDiaper(group, s);
      return true;
    case 'pram_of_the_fallen':
      addPram(group, s);
      return true;
    case 'shock_collar':
      addCollar(group, s);
      return true;
    case 'thorn_crown':
      addThornCrown(group, s);
      return true;
    case 'gilded_manacles':
      addManacles(group, s);
      return true;
    case 'laurel_dominator':
      addLaurel(group, s);
      return true;
    case 'caestus':
      addCaestus(group, s);
      return true;
    case 'cap_and_bells':
      addCapAndBells(group, s);
      return true;
    case 'wooden_rudis':
      addWoodenRudis(group, s);
      return true;
    case 'trident_net':
      addNet(group, s);
      return true;
    default:
      return false;
  }
}

/** Build a standalone arena-gear prop for the high-resolution amphitheatre
 * mob. Unlike attachArenaGear it has no rig anchors; the caller positions the
 * returned group (chicken, crown, collar, etc.) at the desired point. */
export function createArenaGearProp(id: ArenaWeaponId, scale = 1): THREE.Group | null {
  const group = new THREE.Group();
  group.name = `${GEAR_PREFIX}${id}`;
  group.userData.gearId = id;
  if (!addArenaGearGeometry(group, id, scale)) return null;
  return group;
}

export function attachArenaGear(rig: ArticulatedActorRig, weapon: ArenaWeaponDef): boolean {
  if (!rig || !weapon) return false;
  const name = `${GEAR_PREFIX}${weapon.id}`;
  if (rig.root.getObjectByName(name)) return true;
  const s = rig.scale;
  const isBeast = rig.kind === 'beast';
  const group = new THREE.Group();
  group.name = name;
  group.userData.gearId = weapon.id;

  const handAnchored = ['rubber_chicken', 'pacifier_scepter', 'caestus', 'gilded_manacles', 'wooden_rudis'];
  const headAnchored = ['laurel_dominator', 'thorn_crown', 'cap_and_bells'];
  const torsoAnchored = ['shock_collar', 'man_dress', 'diaper_of_shame', 'trident_net'];
  let parent: THREE.Object3D = rig.parts.rightArm;
  let position: [number, number, number] = [0, -0.36 * s, 0.06 * s];

  if (handAnchored.includes(weapon.id)) {
    parent = isBeast ? rig.parts.head : rig.parts.rightArm;
    position = isBeast
      ? [0, 0.12 * s, 0.1 * s]
      : weapon.id === 'gilded_manacles'
        ? [0, 0, 0]
        : [0, -0.36 * s, 0.06 * s];
  } else if (headAnchored.includes(weapon.id)) {
    parent = rig.parts.head;
    position = [0, 0, 0];
  } else if (weapon.id === 'pram_of_the_fallen') {
    parent = rig.root;
    position = [-0.58 * s, 0, 0.12 * s];
  } else if (torsoAnchored.includes(weapon.id)) {
    parent = isBeast ? rig.parts.torso : rig.parts.torso;
    position = [0, 0, 0];
  } else {
    // Weapon-shaped gear with its own weapon mesh (gladius/trident/falx/goad).
    return false;
  }

  if (!addArenaGearGeometry(group, weapon.id, s)) return false;
  if (weapon.id === 'trident_net') position = [0.26 * s, 0.55 * s, 0.02 * s];
  group.position.set(position[0], position[1], position[2]);
  parent.add(group);
  // Two-handed gear gets its prop on the other wrist too.
  if ((weapon.id === 'gilded_manacles' || weapon.id === 'caestus') && !isBeast && rig.parts.leftArm) {
    const other = new THREE.Group();
    other.name = `${name}_left`;
    other.userData.gearId = weapon.id;
    if (weapon.id === 'gilded_manacles') addManacles(other, s);
    else addCaestus(other, s);
    other.position.set(
      0,
      weapon.id === 'gilded_manacles' ? 0 : -0.36 * s,
      weapon.id === 'gilded_manacles' ? 0 : 0.06 * s
    );
    rig.parts.leftArm.add(other);
  }
  return true;
}

/** Exposed for tests: the gear ids that add a prop mesh via `attachArenaGear`. */
export const ARENA_GEAR_PROP_IDS: ReadonlyArray<ArenaWeaponId> = [
  'rubber_chicken',
  'man_dress',
  'pacifier_scepter',
  'diaper_of_shame',
  'pram_of_the_fallen',
  'shock_collar',
  'thorn_crown',
  'gilded_manacles',
  'laurel_dominator',
  'caestus',
  'trident_net',
  'cap_and_bells',
  'wooden_rudis',
];
