import * as THREE from 'three';

/** Per-heir colour stories and weapons. The base sculpt is shared; this pass
 * makes siblings read as individuals and replaces the old hand scroll with
 * a real weapon parented to the skinned hand bone. */
export type HeirWeaponKind = 'glaive' | 'sabre' | 'trident' | 'longsword' | 'mace' | 'spear';
export interface HeirWardrobeStyle {
  id: string; title: string; coat: number; coatLight: number; coatDark: number;
  sash: number; linen: number; hair: number; hairDark: number;
  metal: number; metalDark: number; accent: number; accentGlow: number;
  weapon: HeirWeaponKind; weaponName: string;
}

export const HEIR_WARDROBE_STYLES: readonly HeirWardrobeStyle[] = [
  { id: 'tidebound', title: 'Tidebound Teal', coat: 0x168596, coatLight: 0x37a3ad, coatDark: 0x0b3441, sash: 0xa4383e, linen: 0xb5a58a, hair: 0x4b3b2e, hairDark: 0x2b2018, metal: 0xe7c67e, metalDark: 0x7a653e, accent: 0x55e6ea, accentGlow: 0x2ccbd6, weapon: 'glaive', weaponName: 'Tideglass Glaive' },
  { id: 'emberbloom', title: 'Emberbloom Red', coat: 0x9a403a, coatLight: 0xb95d50, coatDark: 0x481b1d, sash: 0xd0a24d, linen: 0xdec7a5, hair: 0x54221c, hairDark: 0x2b120f, metal: 0xf1c17d, metalDark: 0x7c583c, accent: 0xff9f72, accentGlow: 0xff6b42, weapon: 'sabre', weaponName: 'Ember Sabre' },
  { id: 'jadewarden', title: 'Jade Warden Green', coat: 0x2a7650, coatLight: 0x4a9765, coatDark: 0x123a2b, sash: 0xb4463d, linen: 0xc9c29e, hair: 0xd9cfb3, hairDark: 0x978c72, metal: 0xe3dfc8, metalDark: 0x7c7967, accent: 0x72ffcf, accentGlow: 0x35e7a0, weapon: 'trident', weaponName: 'Jadefall Trident' },
  { id: 'nocturne', title: 'Nocturne Blue', coat: 0x365295, coatLight: 0x5a72b0, coatDark: 0x17244c, sash: 0x9f3044, linen: 0xd0d5e2, hair: 0x1d1b25, hairDark: 0x0e0d13, metal: 0xdbe7f4, metalDark: 0x5f7187, accent: 0x83dfff, accentGlow: 0x4ec8ff, weapon: 'longsword', weaponName: 'Nocturne Longsword' },
  { id: 'sundown', title: 'Sundown Ochre', coat: 0x936727, coatLight: 0xb58a3d, coatDark: 0x442d14, sash: 0x226f7c, linen: 0xe4d3aa, hair: 0x3c2a1e, hairDark: 0x20150f, metal: 0xf4d38c, metalDark: 0x806434, accent: 0xffe183, accentGlow: 0xffbb3c, weapon: 'mace', weaponName: 'Sundial Mace' },
  { id: 'wisteria', title: 'Wisteria Violet', coat: 0x653b73, coatLight: 0x815196, coatDark: 0x2e1c3c, sash: 0xb69656, linen: 0xd7cce0, hair: 0x2a1b2a, hairDark: 0x160e18, metal: 0xe5d4e8, metalDark: 0x6f6276, accent: 0xe895ff, accentGlow: 0xc16ffa, weapon: 'glaive', weaponName: 'Violet Vigil' },
  { id: 'rosecourt', title: 'Rose Court', coat: 0xa04460, coatLight: 0xbb6176, coatDark: 0x4b1d2e, sash: 0xddd0b4, linen: 0xead9cc, hair: 0x3b201c, hairDark: 0x21110f, metal: 0xeec28a, metalDark: 0x785b45, accent: 0xffb1ce, accentGlow: 0xff7db0, weapon: 'spear', weaponName: 'Rosethorn Spear' },
  { id: 'ashsilver', title: 'Ash and Silver', coat: 0x57616d, coatLight: 0x78828f, coatDark: 0x29303a, sash: 0xc84e4e, linen: 0xd2d2d2, hair: 0xc4c5c2, hairDark: 0x777a7d, metal: 0xe4edf7, metalDark: 0x697583, accent: 0xa8e6ff, accentGlow: 0x6cd6ff, weapon: 'spear', weaponName: 'Silver Oath' },
];

export function heirWardrobeStyleAt(index: number): HeirWardrobeStyle {
  const span = HEIR_WARDROBE_STYLES.length;
  const safe = Number.isFinite(index) ? Math.abs(Math.trunc(index)) : 0;
  return HEIR_WARDROBE_STYLES[safe % span];
}

type ColorKey = 'coat' | 'coatLight' | 'coatDark' | 'sash' | 'linen' | 'hair' | 'hairDark' | 'metal' | 'metalDark' | 'accent' | 'accentGlow';
type Recolor = { color: ColorKey; emissive?: boolean };
const FEMALE_RECOLOR: Record<string, Recolor> = {
  'MAT-HFE-TealCourtSilk': { color: 'coat' }, 'MAT-HFE-TealShadow': { color: 'coatDark' },
  'MAT-HFE-IvoryLinen': { color: 'linen' }, 'MAT-HFE-CrimsonSash': { color: 'sash' },
  'MAT-MA-VGD-HairBraid': { color: 'hair' }, 'MAT-MA-VGD-HairDark': { color: 'hairDark' },
  'MAT-MA-VGD-GoldBright': { color: 'metal' }, 'MAT-MA-VGD-GoldBraid': { color: 'metal' },
  'MAT-MA-VGD-GoldShadow': { color: 'metalDark' },
  'MAT-MA-VGD-HoloCyanBright': { color: 'accent', emissive: true }, 'MAT-MA-VGD-HoloCyanDim': { color: 'accentGlow', emissive: true },
  'MAT-MA-VGD-HoloCyan': { color: 'accent', emissive: true },
};
const MALE_RECOLOR: Record<string, Recolor> = {
  'MAT-CH-CTZ-Charcoal': { color: 'coat' }, 'MAT-CH-CTZ-CharcoalWorn': { color: 'coatLight' },
  'MAT-CH-CTZ-CharcoalDark': { color: 'coatDark' }, 'MAT-CH-CTZ-Crimson': { color: 'sash' },
  'MAT-CH-CTZ-Hair': { color: 'hair' }, 'MAT-CH-CTZ-Gold': { color: 'metal' },
  'MAT-CH-CTZ-GoldDeep': { color: 'metalDark' }, 'MAT-HFE-MaleCodexCyan': { color: 'accent', emissive: true },
};

function recoloredMaterial(source: THREE.Material, style: HeirWardrobeStyle, recolor: Record<string, Recolor>): THREE.Material {
  const spec = recolor[source.name];
  if (!spec) return source;
  const mat = source.clone() as THREE.MeshStandardMaterial;
  mat.color.setHex(style[spec.color]);
  if (spec.emissive) { mat.emissive.setHex(spec.color === 'accentGlow' ? style.accentGlow : style.accent); mat.emissiveIntensity = 1.3; }
  return mat;
}

function addMesh(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z); parent.add(mesh); return mesh;
}
function extrudedBlade(shape: THREE.Shape, depth: number, mat: THREE.Material, y: number): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2, curveSegments: 18, steps: 1 });
  geo.translate(0, 0, -depth / 2);
  const mesh = new THREE.Mesh(geo, mat); mesh.position.y = y; return mesh;
}
function createHeirWeapon(kind: HeirWeaponKind, style: HeirWardrobeStyle): THREE.Group {
  const group = new THREE.Group();
  group.name = 'heir_weapon';
  group.userData.heirWeapon = true;
  group.userData.heirWeaponKind = kind;
  group.userData.heirWeaponName = style.weaponName;
  const steel = new THREE.MeshStandardMaterial({ color: style.metal, metalness: 0.86, roughness: 0.26, flatShading: true });
  const inlay = new THREE.MeshStandardMaterial({ color: style.metalDark, metalness: 0.72, roughness: 0.34, flatShading: true });
  const grip = new THREE.MeshStandardMaterial({ color: style.hairDark, roughness: 0.64, metalness: 0.02 });
  const cloth = new THREE.MeshStandardMaterial({ color: style.sash, roughness: 0.75, side: THREE.DoubleSide });
  const glow = new THREE.MeshStandardMaterial({ color: style.accent, emissive: style.accentGlow, emissiveIntensity: 1.35, roughness: 0.25, metalness: 0.2 });
  const stone = new THREE.MeshStandardMaterial({ color: style.coatDark, roughness: 0.52, metalness: 0.1 });
  const bit = (geo: THREE.BufferGeometry, mat: THREE.Material, y = 0, x = 0, z = 0) => addMesh(group, geo, mat, x, y, z);
  const gem = (y: number, x = 0) => bit(new THREE.OctahedronGeometry(0.027, 0), glow, y, x, 0.028);
  const collar = (y: number, r = 0.036) => bit(new THREE.CylinderGeometry(r, r, 0.04, 10), inlay, y);
  if (kind === 'glaive') {
    bit(new THREE.CylinderGeometry(0.018, 0.023, 1.5, 9), stone, 0.52);
    collar(-0.19); collar(0.96, 0.031); collar(1.245, 0.042);
    const shape = new THREE.Shape();
    shape.moveTo(-0.018, 0); shape.lineTo(0.075, 0.04); shape.quadraticCurveTo(0.235, 0.26, 0.15, 0.55);
    shape.quadraticCurveTo(0.115, 0.67, 0.04, 0.70); shape.lineTo(-0.018, 0.59); shape.lineTo(0.052, 0.42);
    shape.lineTo(0.035, 0.24); shape.lineTo(0.012, 0.05); shape.closePath();
    const blade = extrudedBlade(shape, 0.026, steel, 1.26); group.add(blade);
    gem(1.33); bit(new THREE.BoxGeometry(0.008, 0.36, 0.03), inlay, 1.45, 0.06);
    bit(new THREE.ConeGeometry(0.045, 0.16, 5), cloth, 1.18, 0.075);
  } else if (kind === 'sabre') {
    bit(new THREE.CylinderGeometry(0.024, 0.028, 0.27, 9), grip, -0.025);
    bit(new THREE.SphereGeometry(0.039, 12, 8), inlay, -0.165);
    bit(new THREE.BoxGeometry(0.235, 0.034, 0.053), inlay, 0.135);
    bit(new THREE.TorusGeometry(0.067, 0.011, 6, 14, Math.PI * 1.35), inlay, 0.15, -0.005).rotation.y = Math.PI / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-0.022, 0); shape.lineTo(0.052, 0.031); shape.quadraticCurveTo(0.075, 0.24, 0.17, 0.54);
    shape.lineTo(0.192, 0.70); shape.lineTo(0.12, 0.78); shape.quadraticCurveTo(0.055, 0.42, 0.018, 0.24);
    shape.lineTo(-0.006, 0.055); shape.closePath();
    group.add(extrudedBlade(shape, 0.026, steel, 0.17)); gem(0.205);
    bit(new THREE.BoxGeometry(0.008, 0.3, 0.03), inlay, 0.5, 0.085);
  } else if (kind === 'longsword') {
    bit(new THREE.CylinderGeometry(0.023, 0.028, 0.25, 9), grip, -0.01);
    bit(new THREE.SphereGeometry(0.038, 12, 8), inlay, -0.158);
    bit(new THREE.BoxGeometry(0.28, 0.038, 0.058), inlay, 0.14);
    for (const side of [-1, 1]) bit(new THREE.SphereGeometry(0.028, 10, 6), steel, 0.14, side * 0.145);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.015); shape.lineTo(0.061, 0.13); shape.lineTo(0.046, 0.88); shape.lineTo(0, 1.0);
    shape.lineTo(-0.046, 0.88); shape.lineTo(-0.061, 0.13); shape.closePath();
    group.add(extrudedBlade(shape, 0.032, steel, 0.18)); gem(0.235);
    bit(new THREE.BoxGeometry(0.011, 0.52, 0.036), inlay, 0.62);
  } else if (kind === 'trident') {
    bit(new THREE.CylinderGeometry(0.019, 0.024, 1.5, 9), stone, 0.51);
    collar(-0.19); collar(1.24, 0.045);
    bit(new THREE.BoxGeometry(0.3, 0.045, 0.05), inlay, 1.28);
    for (const x of [-0.125, 0, 0.125]) {
      bit(new THREE.CylinderGeometry(0.013, 0.017, 0.3, 7), steel, 1.46, x);
      bit(new THREE.ConeGeometry(0.043, 0.19, 7), steel, 1.70 + (x === 0 ? 0.055 : 0));
    }
    gem(1.32); bit(new THREE.ConeGeometry(0.042, 0.15, 5), cloth, 1.16, 0.07);
  } else if (kind === 'mace') {
    bit(new THREE.CylinderGeometry(0.02, 0.025, 1.1, 9), stone, 0.45);
    collar(-0.07); collar(0.77, 0.036);
    bit(new THREE.IcosahedronGeometry(0.105, 1), steel, 0.94);
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < 6; i += 1) {
      const a = i * Math.PI / 3; const d = new THREE.Vector3(Math.cos(a), 0.25, Math.sin(a)).normalize();
      const spike = bit(new THREE.ConeGeometry(0.032, 0.14, 5), inlay, 0.94 + d.y * 0.11, d.x * 0.11, d.z * 0.11);
      spike.quaternion.setFromUnitVectors(up, d);
    }
    bit(new THREE.ConeGeometry(0.041, 0.16, 6), steel, 1.10); gem(0.96, 0.108);
  } else {
    bit(new THREE.CylinderGeometry(0.018, 0.023, 1.68, 9), stone, 0.58);
    collar(-0.22); collar(1.37, 0.041);
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.quadraticCurveTo(0.075, 0.08, 0.063, 0.18); shape.lineTo(0, 0.44);
    shape.lineTo(-0.063, 0.18); shape.quadraticCurveTo(-0.075, 0.08, 0, 0); shape.closePath();
    group.add(extrudedBlade(shape, 0.024, steel, 1.38)); gem(1.435);
    bit(new THREE.PlaneGeometry(0.15, 0.28, 1, 1).translate(0.076, 0, 0) as THREE.BufferGeometry, cloth, 1.18, 0.018, 0);
    bit(new THREE.BoxGeometry(0.012, 0.31, 0.012), inlay, 1.18, 0.0, 0);
  }
  return group;
}

/** Attach the style to a high-res clone and mount its real weapon on handR. */
export function applyHeirWardrobe(ownerRoot: THREE.Object3D, modelId: string, styleIndex = 0): HeirWardrobeStyle | null {
  if (modelId !== 'heir_female' && modelId !== 'heir_male') return null;
  const clone = ownerRoot.getObjectByName('hires_cast_override');
  if (!clone || clone.userData.heirWardrobeApplied) return null;
  const style = heirWardrobeStyleAt(styleIndex);
  const palette = modelId === 'heir_female' ? FEMALE_RECOLOR : MALE_RECOLOR;
  const cache = new Map<THREE.Material, THREE.Material>();
  clone.traverse((item) => {
    const mesh = item as THREE.Mesh;
    if (!mesh.isMesh) return;
    const swap = (mat: THREE.Material) => {
      const found = cache.get(mat); if (found) return found;
      const next = recoloredMaterial(mat, style, palette); cache.set(mat, next); return next;
    };
    if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(swap);
    else if (mesh.material) mesh.material = swap(mesh.material);
  });
  ownerRoot.updateWorldMatrix(true, true);
  const hand = clone.getObjectByName('handR');
  if (hand) {
    const grip = new THREE.Vector3();
    hand.getWorldPosition(grip);
    const weapon = createHeirWeapon(style.weapon, style);
    weapon.position.copy(grip);
    weapon.quaternion.identity();
    hand.attach(weapon);
    clone.userData.heirWeapon = style.weapon;
    clone.userData.heirWeaponName = style.weaponName;
  }
  clone.userData.heirWardrobeApplied = style.id;
  clone.userData.heirWardrobeTitle = style.title;
  clone.userData.heirWardrobeIndex = styleIndex;
  return style;
}
