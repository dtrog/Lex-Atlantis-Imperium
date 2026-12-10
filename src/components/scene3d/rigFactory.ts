import * as THREE from 'three';

export type VisualThemeId =
  | 'imperial_gold'
  | 'cyber_cyan'
  | 'crimson_siege'
  | 'obsidian_eclipse';

export type HeroGender = 'male' | 'female';

export type RigWeaponKind =
  | 'sword'
  | 'trident'
  | 'halberd'
  | 'axe'
  | 'scroll'
  | 'staff'
  | 'none';

export type CrestStyle = 'laurel' | 'diadem' | 'plume' | 'horns' | 'none';

export type HumanoidArchetype =
  | 'sovereign'
  | 'imperator'
  | 'praetorian'
  | 'citadel_sentinel'
  | 'councillor'
  | 'citizen'
  | 'shadow_agent'
  | 'markus'
  | 'spouse'
  | 'heir'
  | 'murmillo'
  | 'retiarius'
  | 'rival_hologram'
  | 'infiltrator'
  | 'barbarian_warlord'
  | 'barbarian_raider'
  | 'justiciar'
  | 'sentinel'
  | 'logician'
  | 'examinator'
  | 'speculatrix'
  | 'genitrix';

export type BeastArchetype =
  | 'arena_lion'
  | 'household_hound'
  | 'panther'
  | 'dire_wolf';

export interface HumanoidRigOptions {
  archetype?: HumanoidArchetype;
  cloakColor?: number;
  armorColor?: number;
  skinColor?: number;
  haloColor?: number;
  weaponColor?: number;
  weaponEmissive?: number;
  scale?: number;
  gender?: HeroGender;
  visualTheme?: VisualThemeId;
  hasHoloHalo?: boolean;
  isHologram?: boolean;
  weaponKind?: RigWeaponKind;
  hasShield?: boolean;
  crestStyle?: CrestStyle;
  doctrineFocus?: 'Martial' | 'Jurisprudence' | 'Intrigue' | 'Commerce' | string;
  madchenEnrolled?: boolean;
  mood?: string;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export interface BeastRigOptions {
  archetype?: BeastArchetype;
  furColor?: number;
  bardingColor?: number;
  eyeColor?: number;
  scale?: number;
  hasMane?: boolean;
  hasSaddle?: boolean;
  isHologram?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Per-mutation glow for radioactive/spliced stock. */
  emissiveColor?: number;
  emissiveIntensity?: number;
  /** Monstrous/cross-bred horns. */
  hasHorns?: boolean;
  hornColor?: number;
  /** Distinct mane colour (defaults to barding). */
  maneColor?: number;
}

export interface ArticulatedRigParts {
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cloak?: THREE.Group;
  shield?: THREE.Group;
  weapon?: THREE.Group;
  halo?: THREE.Object3D;
  tail?: THREE.Group;
  /** Ordered [FrontLeft, FrontRight, BackLeft, BackRight] */
  beastLegs?: [THREE.Group, THREE.Group, THREE.Group, THREE.Group];
}

export interface MaterialRestSnapshot {
  emissive: THREE.Color;
  emissiveIntensity: number;
  color: THREE.Color;
  opacity: number;
  transparent: boolean;
}

export interface ArticulatedActorRig {
  kind: 'humanoid' | 'beast';
  scale: number;
  basePelvisY: number;
  isHologram: boolean;
  root: THREE.Group;
  parts: ArticulatedRigParts;
  materials: THREE.Material[];
  baseEmissive: Map<THREE.Material, THREE.Color>;
  baseMaterialState: Map<THREE.Material, MaterialRestSnapshot>;
  dispose(): void;
}

export const THEME_RIG_PALETTES: Record<
  VisualThemeId,
  { cloak: number; armor: number; halo: number; accent: number }
> = {
  imperial_gold: {
    cloak: 0xa8202c,
    armor: 0xf2c45a,
    halo: 0x3ee8d2,
    accent: 0xff9442,
  },
  cyber_cyan: {
    cloak: 0x143844,
    armor: 0x5be3d0,
    halo: 0x3ee8d2,
    accent: 0x8fa7ff,
  },
  crimson_siege: {
    cloak: 0x8f1822,
    armor: 0xe0b04e,
    halo: 0xff6e42,
    accent: 0xff7b32,
  },
  obsidian_eclipse: {
    cloak: 0x221630,
    armor: 0xc792e8,
    halo: 0xc792e8,
    accent: 0x3ee8d2,
  },
};

export interface HumanoidPresetConfig {
  cloakColor: number;
  armorColor: number;
  skinColor?: number;
  haloColor?: number;
  scale: number;
  hasHoloHalo: boolean;
  isHologram: boolean;
  weaponKind: RigWeaponKind;
  hasShield: boolean;
  crestStyle: CrestStyle;
  defaultGender?: HeroGender;
}

export const HUMANOID_ARCHETYPE_PRESETS: Record<
  HumanoidArchetype,
  HumanoidPresetConfig
> = {
  sovereign: {
    cloakColor: 0xa8202c,
    armorColor: 0xf2c45a,
    scale: 1.08,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'sword',
    hasShield: false,
    crestStyle: 'laurel',
  },
  imperator: {
    cloakColor: 0x9e1f28,
    armorColor: 0xe6b854,
    scale: 1.15,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'halberd',
    hasShield: false,
    crestStyle: 'laurel',
  },
  praetorian: {
    cloakColor: 0x5c1920,
    armorColor: 0xb08a42,
    scale: 1.0,
    hasHoloHalo: false,
    isHologram: false,
    weaponKind: 'halberd',
    hasShield: true,
    crestStyle: 'plume',
  },
  citadel_sentinel: {
    cloakColor: 0x5c1920,
    armorColor: 0xd4a44a,
    scale: 0.86,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'halberd',
    hasShield: true,
    crestStyle: 'plume',
  },
  councillor: {
    cloakColor: 0x18343a,
    armorColor: 0xd4a44a,
    scale: 0.98,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'scroll',
    hasShield: false,
    crestStyle: 'laurel',
  },
  citizen: {
    cloakColor: 0x1d3b42,
    armorColor: 0xc89b54,
    scale: 0.96,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'scroll',
    hasShield: false,
    crestStyle: 'none',
  },
  shadow_agent: {
    cloakColor: 0x3b1f4a,
    armorColor: 0xd4a44a,
    scale: 0.98,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'scroll',
    hasShield: false,
    crestStyle: 'none',
  },
  markus: {
    cloakColor: 0x1a1524,
    armorColor: 0xc89b54,
    scale: 1.02,
    hasHoloHalo: false,
    isHologram: false,
    weaponKind: 'scroll',
    hasShield: false,
    crestStyle: 'none',
  },
  spouse: {
    cloakColor: 0x8f2938,
    armorColor: 0xf0c469,
    scale: 0.98,
    hasHoloHalo: false,
    isHologram: false,
    weaponKind: 'scroll',
    hasShield: false,
    crestStyle: 'diadem',
    defaultGender: 'female',
  },
  heir: {
    cloakColor: 0x244854,
    armorColor: 0xe0b04e,
    scale: 0.68,
    hasHoloHalo: false,
    isHologram: false,
    weaponKind: 'scroll',
    hasShield: false,
    crestStyle: 'none',
  },
  murmillo: {
    cloakColor: 0x8e2525,
    armorColor: 0xd4a44a,
    scale: 1.05,
    hasHoloHalo: false,
    isHologram: false,
    weaponKind: 'sword',
    hasShield: true,
    crestStyle: 'plume',
  },
  retiarius: {
    cloakColor: 0x163840,
    armorColor: 0xc89b54,
    scale: 1.02,
    hasHoloHalo: false,
    isHologram: false,
    weaponKind: 'trident',
    hasShield: false,
    crestStyle: 'none',
  },
  rival_hologram: {
    cloakColor: 0x8b68f0,
    armorColor: 0x8b68f0,
    scale: 1.02,
    hasHoloHalo: false,
    isHologram: true,
    weaponKind: 'scroll',
    hasShield: false,
    crestStyle: 'laurel',
  },
  infiltrator: {
    cloakColor: 0x4a1622,
    armorColor: 0xc93b3b,
    scale: 0.86,
    hasHoloHalo: false,
    isHologram: true,
    weaponKind: 'axe',
    hasShield: false,
    crestStyle: 'horns',
  },
  barbarian_warlord: {
    cloakColor: 0x3b261d,
    armorColor: 0x8c3b2b,
    scale: 1.22,
    hasHoloHalo: false,
    isHologram: false,
    weaponKind: 'axe',
    hasShield: true,
    crestStyle: 'horns',
  },
  barbarian_raider: {
    cloakColor: 0x2e221d,
    armorColor: 0x6e473b,
    scale: 1.04,
    hasHoloHalo: false,
    isHologram: false,
    weaponKind: 'axe',
    hasShield: false,
    crestStyle: 'horns',
  },
  justiciar: {
    cloakColor: 0x164a46,
    armorColor: 0xe6b854,
    haloColor: 0x3ee8d2,
    scale: 1.0,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'scroll',
    hasShield: false,
    crestStyle: 'laurel',
  },
  sentinel: {
    cloakColor: 0x6e1820,
    armorColor: 0xc89b54,
    haloColor: 0xff6e42,
    scale: 1.04,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'sword',
    hasShield: true,
    crestStyle: 'plume',
  },
  logician: {
    cloakColor: 0x182b4d,
    armorColor: 0x9bb2e8,
    haloColor: 0x74a5e6,
    scale: 1.0,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'staff',
    hasShield: false,
    crestStyle: 'laurel',
  },
  examinator: {
    cloakColor: 0x4d141c,
    armorColor: 0xd4a44a,
    skinColor: 0x2a2630,
    haloColor: 0x3ee8d2,
    scale: 1.06,
    hasHoloHalo: false,
    isHologram: false,
    weaponKind: 'halberd',
    hasShield: true,
    crestStyle: 'plume',
  },
  speculatrix: {
    cloakColor: 0x261436,
    armorColor: 0xc792e8,
    haloColor: 0xb778d6,
    scale: 0.98,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'staff',
    hasShield: false,
    crestStyle: 'diadem',
    defaultGender: 'female',
  },
  genitrix: {
    cloakColor: 0x7a1c30,
    armorColor: 0xf2c45a,
    haloColor: 0x3ee8d2,
    scale: 1.0,
    hasHoloHalo: true,
    isHologram: false,
    weaponKind: 'scroll',
    hasShield: false,
    crestStyle: 'diadem',
    defaultGender: 'female',
  },
};

export interface BeastPresetConfig {
  furColor: number;
  bardingColor: number;
  eyeColor: number;
  scale: number;
  hasMane: boolean;
  hasSaddle: boolean;
}

export const BEAST_ARCHETYPE_PRESETS: Record<BeastArchetype, BeastPresetConfig> = {
  arena_lion: {
    furColor: 0xb8843e,
    bardingColor: 0xd4a44a,
    eyeColor: 0xff9442,
    scale: 1.05,
    hasMane: true,
    hasSaddle: true,
  },
  household_hound: {
    furColor: 0x5c4636,
    bardingColor: 0xd4a44a,
    eyeColor: 0x3ee8d2,
    scale: 0.85,
    hasMane: false,
    hasSaddle: true,
  },
  panther: {
    furColor: 0x1e1d26,
    bardingColor: 0x8b68f0,
    eyeColor: 0xc792e8,
    scale: 0.95,
    hasMane: false,
    hasSaddle: true,
  },
  dire_wolf: {
    furColor: 0x6c727f,
    bardingColor: 0x8c3b2b,
    eyeColor: 0x3ee8d2,
    scale: 1.0,
    hasMane: true,
    hasSaddle: false,
  },
};

function registerMaterialsAndCreateDispose(
  root: THREE.Group,
  castShadow: boolean,
  receiveShadow: boolean,
): {
  materials: THREE.Material[];
  baseEmissive: Map<THREE.Material, THREE.Color>;
  baseMaterialState: Map<THREE.Material, MaterialRestSnapshot>;
  dispose: () => void;
} {
  const matSet = new Set<THREE.Material>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = castShadow;
      obj.receiveShadow = receiveShadow;
      const m = obj.material;
      if (Array.isArray(m)) {
        for (const item of m) matSet.add(item);
      } else if (m) {
        matSet.add(m);
      }
    }
  });

  const materials = Array.from(matSet);
  const baseEmissive = new Map<THREE.Material, THREE.Color>();
  const baseMaterialState = new Map<THREE.Material, MaterialRestSnapshot>();

  for (const mat of materials) {
    if (mat instanceof THREE.MeshStandardMaterial) {
      const emissiveClone = mat.emissive.clone();
      baseEmissive.set(mat, emissiveClone);
      baseMaterialState.set(mat, {
        emissive: emissiveClone.clone(),
        emissiveIntensity: mat.emissiveIntensity,
        color: mat.color.clone(),
        opacity: mat.opacity,
        transparent: mat.transparent,
      });
    } else {
      const colorProp = (mat as THREE.MeshBasicMaterial).color;
      const zeroEmissive = new THREE.Color(0x000000);
      baseEmissive.set(mat, zeroEmissive);
      baseMaterialState.set(mat, {
        emissive: zeroEmissive.clone(),
        emissiveIntensity: 0,
        color: colorProp ? colorProp.clone() : new THREE.Color(0xffffff),
        opacity: mat.opacity,
        transparent: mat.transparent,
      });
    }
  }

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    const geometries = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>(materials);
    const textures = new Set<THREE.Texture>();

    root.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.Points ||
        obj instanceof THREE.Line
      ) {
        if (obj.geometry) geometries.add(obj.geometry);
        const m = obj.material;
        if (Array.isArray(m)) {
          for (const item of m) mats.add(item);
        } else if (m) {
          mats.add(m);
        }
      }
    });

    for (const mat of mats) {
      const std = mat as THREE.MeshStandardMaterial;
      if (std.map) textures.add(std.map);
      if (std.emissiveMap) textures.add(std.emissiveMap);
      if (std.alphaMap) textures.add(std.alphaMap);
      if (std.roughnessMap) textures.add(std.roughnessMap);
      if (std.metalnessMap) textures.add(std.metalnessMap);
      mat.dispose();
    }
    for (const tex of textures) tex.dispose();
    for (const geo of geometries) geo.dispose();
  };

  return { materials, baseEmissive, baseMaterialState, dispose };
}

function buildWeaponGroup(
  weaponKind: RigWeaponKind,
  s: number,
  armorMat: THREE.MeshStandardMaterial,
  weaponColorOverride?: number,
  weaponEmissiveOverride?: number,
  themeAccent?: number,
  isHologram = false,
  holoMat?: THREE.MeshStandardMaterial,
): THREE.Group | undefined {
  if (weaponKind === 'none') return undefined;

  const weapGroup = new THREE.Group();
  weapGroup.name = 'weapon_arm';
  weapGroup.position.set(0, -0.36 * s, 0.06 * s);

  const makeWeaponMat = (
    defaultColor: number,
    defaultEmissive: number,
    emissiveIntensity: number,
    roughness = 0.28,
    metalness = 0.72,
  ) => {
    if (isHologram && holoMat) return holoMat;
    return new THREE.MeshStandardMaterial({
      color: weaponColorOverride ?? defaultColor,
      emissive: weaponEmissiveOverride ?? defaultEmissive,
      emissiveIntensity,
      roughness,
      metalness,
    });
  };

  if (weaponKind === 'sword') {
    const bladeMat = makeWeaponMat(
      themeAccent ?? 0xff9442,
      weaponEmissiveOverride ?? 0xe8531e,
      1.3,
      0.24,
      0.7,
    );
    const hilt = new THREE.Mesh(
      new THREE.BoxGeometry(0.14 * s, 0.03 * s, 0.09 * s),
      armorMat,
    );
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.04 * s, 0.56 * s, 0.07 * s),
      bladeMat,
    );
    blade.position.set(0, 0.25 * s, 0);
    weapGroup.add(hilt, blade);
    weapGroup.rotation.x = Math.PI * 0.32;
  } else if (weaponKind === 'trident') {
    const tipMat = makeWeaponMat(0x3ee8d2, 0x22ccb8, 1.4, 0.2, 0.75);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02 * s, 0.02 * s, 0.92 * s, 6),
      armorMat,
    );
    shaft.position.set(0, 0.28 * s, 0);
    const crossbar = new THREE.Mesh(
      new THREE.BoxGeometry(0.2 * s, 0.03 * s, 0.03 * s),
      tipMat,
    );
    crossbar.position.set(0, 0.72 * s, 0);
    weapGroup.add(shaft, crossbar);
    for (const px of [-0.08, 0, 0.08]) {
      const prong = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012 * s, 0.008 * s, 0.18 * s, 5),
        tipMat,
      );
      prong.position.set(px * s, 0.82 * s, 0);
      weapGroup.add(prong);
    }
    weapGroup.rotation.x = 0.5;
  } else if (weaponKind === 'halberd') {
    const bladeMat = makeWeaponMat(0xd4a44a, 0x3a2a10, 0.25, 0.3, 0.85);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022 * s, 0.025 * s, 1.08 * s, 6),
      armorMat,
    );
    pole.position.set(0, 0.28 * s, 0);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.04 * s, 0.24 * s, 0.22 * s),
      bladeMat,
    );
    blade.position.set(0, 0.72 * s, 0.06 * s);
    const spearTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.045 * s, 0.16 * s, 4),
      bladeMat,
    );
    spearTip.position.set(0, 0.9 * s, 0);
    weapGroup.add(pole, blade, spearTip);
    weapGroup.rotation.x = 0.18;
  } else if (weaponKind === 'axe') {
    const bladeMat = makeWeaponMat(0xf0643b, 0xb82e14, 0.95, 0.3, 0.78);
    const haft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024 * s, 0.028 * s, 1.0 * s, 6),
      armorMat,
    );
    haft.position.set(0, 0.28 * s, 0);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.05 * s, 0.26 * s, 0.24 * s),
      bladeMat,
    );
    blade.position.set(0, 0.68 * s, 0.08 * s);
    weapGroup.add(haft, blade);
    weapGroup.rotation.x = 0.25;
  } else if (weaponKind === 'scroll') {
    const scrollMat = makeWeaponMat(0x7ce0c9, 0x2aa892, 1.0, 0.25, 0.35);
    const scrollMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048 * s, 0.048 * s, 0.28 * s, 8),
      scrollMat,
    );
    scrollMesh.rotation.z = Math.PI / 2;
    scrollMesh.position.set(0, 0, 0.02 * s);
    weapGroup.add(scrollMesh);
  } else if (weaponKind === 'staff') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022 * s, 0.024 * s, 1.06 * s, 8),
      armorMat,
    );
    shaft.position.set(0, 0.28 * s, 0);
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.045 * s, 0.014 * s, 6, 12),
      armorMat,
    );
    collar.position.set(0, 0.78 * s, 0);
    collar.rotation.x = Math.PI / 2;
    const crystalMat = makeWeaponMat(
      themeAccent ?? 0x3ee8d2,
      weaponEmissiveOverride ?? 0x3ee8d2,
      1.5,
      0.16,
      0.3,
    );
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085 * s, 0),
      crystalMat,
    );
    crystal.position.set(0, 0.89 * s, 0);
    weapGroup.add(shaft, collar, crystal);
    weapGroup.rotation.x = 0.16;
  }

  return weapGroup;
}

export function buildArticulatedHumanoid(
  options: HumanoidRigOptions = {},
): ArticulatedActorRig {
  const preset = options.archetype
    ? HUMANOID_ARCHETYPE_PRESETS[options.archetype]
    : undefined;
  const themePalette = options.visualTheme
    ? THEME_RIG_PALETTES[options.visualTheme]
    : undefined;

  const useThemeForBaseColors =
    Boolean(themePalette) &&
    (!options.archetype || options.archetype === 'sovereign');

  const gender: HeroGender =
    options.gender ??
    (options.archetype === 'heir' && options.madchenEnrolled ? 'female' : undefined) ??
    preset?.defaultGender ??
    'male';
  const rawScale =
    typeof options.scale === 'number' && Number.isFinite(options.scale)
      ? options.scale
      : (preset?.scale ?? 1.0);
  const s = Math.min(4.0, Math.max(0.25, rawScale));
  const isHologram = options.isHologram ?? preset?.isHologram ?? false;

  // Archetype-specific contextual overrides (spouse gender/mood, heir focus/Mädchen)
  let derivedHolo = preset?.hasHoloHalo ?? false;
  let derivedWeapon: RigWeaponKind = preset?.weaponKind ?? 'none';
  let derivedCrest: CrestStyle = preset?.crestStyle ?? 'none';
  let derivedCloak: number | undefined;
  let derivedArmor: number | undefined;
  let derivedHaloColor: number | undefined = preset?.haloColor;

  if (options.archetype === 'sovereign') {
    derivedCrest = gender === 'female' ? 'diadem' : 'laurel';
  } else if (options.archetype === 'spouse') {
    if (gender === 'male') {
      derivedCrest = 'laurel';
      derivedCloak = 0x3a1c28;
      derivedArmor = 0xe0b04e;
    } else {
      derivedCrest = 'diadem';
      derivedCloak = 0x8f2938;
      derivedArmor = 0xf0c469;
    }
    const mood = (options.mood || '').toLowerCase();
    if (mood === 'vengeful' || mood === 'resentful') {
      derivedHolo = true;
      derivedHaloColor = 0xe8483c;
      derivedCloak = gender === 'male' ? 0x4c1218 : 0x741422;
    } else if (mood === 'restless') {
      derivedHolo = true;
      derivedHaloColor = 0xff9442;
    } else if (mood === 'broken') {
      derivedCloak = 0x443c4a;
      derivedArmor = 0x8e8068;
      derivedHolo = false;
    } else if (mood === 'content') {
      derivedHolo = true;
      derivedHaloColor = 0xf2c45a;
    }
  } else if (options.archetype === 'heir') {
    if (options.madchenEnrolled) {
      derivedWeapon = 'halberd';
      derivedCrest = 'diadem';
      derivedCloak = 0xa8202c;
      derivedArmor = 0xf2c45a;
      derivedHaloColor = 0xff9442;
      derivedHolo = true;
    } else {
      switch (options.doctrineFocus) {
        case 'Martial':
          derivedWeapon = 'sword';
          derivedCrest = 'plume';
          derivedCloak = 0x8f1e26;
          derivedArmor = 0xe8b84e;
          break;
        case 'Jurisprudence':
          derivedWeapon = 'scroll';
          derivedCrest = 'laurel';
          derivedCloak = 0x16444a;
          derivedArmor = 0x5be3d0;
          derivedHaloColor = 0x3ee8d2;
          derivedHolo = true;
          break;
        case 'Intrigue':
          derivedWeapon = 'staff';
          derivedCrest = gender === 'female' ? 'diadem' : 'none';
          derivedCloak = 0x241432;
          derivedArmor = 0xc792e8;
          derivedHaloColor = 0xb778d6;
          derivedHolo = true;
          break;
        case 'Commerce':
          derivedWeapon = 'scroll';
          derivedCrest = 'laurel';
          derivedCloak = 0x543618;
          derivedArmor = 0xf2c45a;
          derivedHaloColor = 0xf2c45a;
          break;
        default:
          derivedCrest = gender === 'female' ? 'diadem' : 'none';
          derivedWeapon = 'scroll';
          break;
      }
    }
  }

  const hasHoloHalo = options.hasHoloHalo ?? derivedHolo;
  const weaponKind: RigWeaponKind = options.weaponKind ?? derivedWeapon;
  const hasShield = options.hasShield ?? preset?.hasShield ?? false;
  const crestStyle: CrestStyle = options.crestStyle ?? derivedCrest;

  const cloakColor =
    options.cloakColor ??
    (useThemeForBaseColors ? themePalette?.cloak : undefined) ??
    derivedCloak ??
    preset?.cloakColor ??
    0xa8202c;
  const armorColor =
    options.armorColor ??
    (useThemeForBaseColors ? themePalette?.armor : undefined) ??
    derivedArmor ??
    preset?.armorColor ??
    0xf2c45a;
  const skinColor = options.skinColor ?? preset?.skinColor ?? 0xd8b89a;
  const haloColor =
    options.haloColor ??
    themePalette?.halo ??
    derivedHaloColor ??
    0x3ee8d2;

  const castShadow = Boolean(options.castShadow);
  const receiveShadow = Boolean(options.receiveShadow);

  // Per-rig isolated materials
  let bodyMat: THREE.MeshStandardMaterial;
  let cloakMat: THREE.MeshStandardMaterial;
  let armorMat: THREE.MeshStandardMaterial;
  let skinMat: THREE.MeshStandardMaterial;

  if (isHologram) {
    bodyMat = new THREE.MeshStandardMaterial({
      color: cloakColor,
      emissive: cloakColor,
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 0.72,
      roughness: 0.2,
      metalness: 0.15,
    });
    cloakMat = new THREE.MeshStandardMaterial({
      color: cloakColor,
      emissive: cloakColor,
      emissiveIntensity: 1.15,
      transparent: true,
      opacity: 0.68,
      roughness: 0.2,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });
    armorMat = bodyMat;
    skinMat = bodyMat;
  } else {
    bodyMat = new THREE.MeshStandardMaterial({
      color: cloakColor,
      roughness: 0.62,
      metalness: 0.22,
    });
    cloakMat = new THREE.MeshStandardMaterial({
      color: cloakColor,
      roughness: 0.64,
      metalness: 0.18,
      side: THREE.DoubleSide,
    });
    armorMat = new THREE.MeshStandardMaterial({
      color: armorColor,
      roughness: 0.34,
      metalness: 0.82,
    });
    skinMat = new THREE.MeshStandardMaterial({
      color: skinColor,
      roughness: 0.65,
      metalness: 0.08,
    });
  }

  const basePelvisY = 0.5 * s;
  const root = new THREE.Group();
  root.name = 'actor_root';
  root.userData.rigKind = 'humanoid';
  root.userData.basePelvisY = basePelvisY;
  root.userData.rigScale = s;

  // Pelvis pivot (y = 0.50 * s)
  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, basePelvisY, 0);
  root.add(pelvis);

  const hipTasset = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * s, 0.21 * s, 0.14 * s, 8),
    armorMat,
  );
  hipTasset.name = 'hip_tasset';
  hipTasset.position.set(0, 0.02 * s, 0);
  pelvis.add(hipTasset);

  // Legs (pivot at hip y = 0.50 * s -> boot bottom at y = 0.000)
  const buildLeg = (name: string, xOffset: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.name = name;
    legGroup.position.set(xOffset, 0, 0);

    const legMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075 * s, 0.058 * s, 0.42 * s, 8),
      bodyMat,
    );
    legMesh.position.set(0, -0.21 * s, 0);

    const bootMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.11 * s, 0.08 * s, 0.17 * s),
      armorMat,
    );
    bootMesh.position.set(0, -0.46 * s, 0.03 * s);

    legGroup.add(legMesh, bootMesh);
    return legGroup;
  };

  const leftLeg = buildLeg('left_leg', -0.11 * s);
  const rightLeg = buildLeg('right_leg', 0.11 * s);
  pelvis.add(leftLeg, rightLeg);

  // Torso (waist pivot at y = 0.56 * s)
  const torso = new THREE.Group();
  torso.name = 'torso';
  torso.position.set(0, 0.06 * s, 0);
  pelvis.add(torso);

  const topR = (gender === 'female' ? 0.195 : 0.22) * s;
  const botR = (gender === 'female' ? 0.15 : 0.17) * s;
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(topR, botR, 0.42 * s, 8),
    bodyMat,
  );
  chest.name = 'chest';
  chest.position.set(0, 0.21 * s, 0);
  torso.add(chest);

  const chestPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 1.03, botR * 0.98, 0.24 * s, 8),
    armorMat,
  );
  chestPlate.name = 'chest_plate';
  chestPlate.position.set(0, 0.28 * s, 0.01 * s);
  torso.add(chestPlate);

  // Cloak pivot behind shoulders
  const cloak = new THREE.Group();
  cloak.name = 'cloak';
  cloak.position.set(0, 0.36 * s, -0.02 * s);
  const capeMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.16 * s,
      0.26 * s,
      0.6 * s,
      6,
      1,
      true,
      Math.PI * 0.6,
      Math.PI * 0.8,
    ),
    cloakMat,
  );
  capeMesh.position.set(0, -0.3 * s, 0);
  cloak.add(capeMesh);
  torso.add(cloak);

  // Arms
  const shoulderX = (gender === 'female' ? 0.215 : 0.24) * s;
  const pauldronR =
    (options.archetype === 'sovereign' && gender === 'male'
      ? 0.095 * 1.12
      : gender === 'female'
        ? 0.075
        : 0.09) * s;

  const buildArm = (name: string, xPos: number): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.name = name;
    armGroup.position.set(xPos, 0.36 * s, 0);

    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(pauldronR, 8, 6),
      armorMat,
    );
    pauldron.position.set(0, 0.02 * s, 0);

    const armMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058 * s, 0.048 * s, 0.36 * s, 8),
      bodyMat,
    );
    armMesh.position.set(0, -0.18 * s, 0);

    const handMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.055 * s, 8, 6),
      skinMat,
    );
    handMesh.position.set(0, -0.37 * s, 0);

    armGroup.add(pauldron, armMesh, handMesh);
    return armGroup;
  };

  const leftArm = buildArm('left_arm', -shoulderX);
  const rightArm = buildArm('right_arm', shoulderX);
  torso.add(leftArm, rightArm);

  let shield: THREE.Group | undefined;
  if (hasShield) {
    shield = new THREE.Group();
    shield.name = 'shield';
    shield.position.set(-0.07 * s, -0.22 * s, 0.08 * s);

    const shieldPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.05 * s, 0.48 * s, 0.34 * s),
      armorMat,
    );
    const boss = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06 * s, 0.06 * s, 0.07 * s, 8),
      bodyMat,
    );
    boss.rotation.z = Math.PI / 2;
    shield.add(shieldPlate, boss);
    leftArm.add(shield);
  }

  const weapon = buildWeaponGroup(
    weaponKind,
    s,
    armorMat,
    options.weaponColor,
    options.weaponEmissive,
    themePalette?.accent,
    isHologram,
    bodyMat,
  );
  if (weapon) {
    rightArm.add(weapon);
  }

  // Head pivot (neck at y = 1.00 * s)
  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, 0.44 * s, 0);
  torso.add(head);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.14 * s, 10, 10),
    skinMat,
  );
  cranium.name = 'cranium';
  cranium.position.set(0, 0.14 * s, 0);
  head.add(cranium);

  if (crestStyle === 'laurel') {
    const laurel = new THREE.Mesh(
      new THREE.TorusGeometry(0.145 * s, 0.018 * s, 6, 16, Math.PI * 1.4),
      armorMat,
    );
    laurel.position.set(0, 0.19 * s, 0);
    laurel.rotation.x = Math.PI / 2 - 0.18;
    laurel.rotation.z = Math.PI * 0.8;
    head.add(laurel);
  } else if (crestStyle === 'diadem') {
    const diadem = new THREE.Mesh(
      new THREE.TorusGeometry(0.142 * s, 0.016 * s, 6, 16, Math.PI),
      armorMat,
    );
    diadem.position.set(0, 0.2 * s, 0.02 * s);
    diadem.rotation.x = Math.PI / 2 - 0.25;
    const jewelMat = isHologram
      ? bodyMat
      : new THREE.MeshStandardMaterial({
          color: haloColor,
          emissive: haloColor,
          emissiveIntensity: 1.25,
          roughness: 0.18,
          metalness: 0.3,
        });
    const jewel = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.032 * s, 0),
      jewelMat,
    );
    jewel.position.set(0, 0.22 * s, 0.13 * s);
    head.add(diadem, jewel);
  } else if (crestStyle === 'plume') {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.146 * s, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      armorMat,
    );
    helm.position.set(0, 0.14 * s, 0);
    const plume = new THREE.Mesh(
      new THREE.BoxGeometry(0.045 * s, 0.14 * s, 0.24 * s),
      cloakMat,
    );
    plume.position.set(0, 0.27 * s, -0.02 * s);
    head.add(helm, plume);
  } else if (crestStyle === 'horns') {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.145 * s, 8, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      armorMat,
    );
    helm.position.set(0, 0.14 * s, 0);
    head.add(helm);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.032 * s, 0.16 * s, 6),
        armorMat,
      );
      horn.position.set(side * 0.12 * s, 0.24 * s, 0);
      horn.rotation.z = -side * 0.55;
      head.add(horn);
    }
  }

  let halo: THREE.Object3D | undefined;
  if (hasHoloHalo) {
    const haloMat = new THREE.MeshStandardMaterial({
      color: haloColor,
      emissive: haloColor,
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.2,
    });
    const haloMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.24 * s, 0.016 * s, 6, 24),
      haloMat,
    );
    haloMesh.name = 'halo';
    haloMesh.position.set(0, 0.24 * s, -0.05 * s);
    head.add(haloMesh);
    halo = haloMesh;
  }

  const { materials, baseEmissive, baseMaterialState, dispose } =
    registerMaterialsAndCreateDispose(root, castShadow, receiveShadow);

  return {
    kind: 'humanoid',
    scale: s,
    basePelvisY,
    isHologram,
    root,
    parts: {
      pelvis,
      torso,
      head,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      cloak,
      shield,
      weapon,
      halo,
    },
    materials,
    baseEmissive,
    baseMaterialState,
    dispose,
  };
}

export function buildArticulatedBeast(
  options: BeastRigOptions = {},
): ArticulatedActorRig {
  const preset = options.archetype
    ? BEAST_ARCHETYPE_PRESETS[options.archetype]
    : undefined;

  const rawScale =
    typeof options.scale === 'number' && Number.isFinite(options.scale)
      ? options.scale
      : (preset?.scale ?? 1.0);
  const s = Math.min(4.0, Math.max(0.25, rawScale));
  const furColor = options.furColor ?? preset?.furColor ?? 0xb8843e;
  const bardingColor = options.bardingColor ?? preset?.bardingColor ?? 0xd4a44a;
  const eyeColor = options.eyeColor ?? preset?.eyeColor ?? 0xff9442;
  const hasMane = options.hasMane ?? preset?.hasMane ?? false;
  const hasSaddle = options.hasSaddle ?? preset?.hasSaddle ?? true;
  const isHologram = options.isHologram ?? false;
  const castShadow = Boolean(options.castShadow);
  const receiveShadow = Boolean(options.receiveShadow);
  const emissiveColor = options.emissiveColor;
  const emissiveIntensity = options.emissiveIntensity ?? 0.6;
  const hasHorns = options.hasHorns ?? false;
  const hornColor = options.hornColor ?? 0xd8d4cc;
  const maneColor = options.maneColor;

  const furMat = isHologram
    ? new THREE.MeshStandardMaterial({
        color: furColor,
        emissive: furColor,
        emissiveIntensity: 1.1,
        transparent: true,
        opacity: 0.72,
        roughness: 0.22,
        metalness: 0.15,
      })
    : new THREE.MeshStandardMaterial({
        color: furColor,
        roughness: 0.68,
        metalness: 0.15,
      });
  if (!isHologram && emissiveColor !== undefined) {
    furMat.emissive = new THREE.Color(emissiveColor);
    furMat.emissiveIntensity = emissiveIntensity;
  }

  const bardingMat = isHologram
    ? furMat
    : new THREE.MeshStandardMaterial({
        color: bardingColor,
        roughness: 0.36,
        metalness: 0.8,
      });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: eyeColor,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });

  const basePelvisY = 0.32 * s;
  const root = new THREE.Group();
  root.name = 'beast_root';
  root.userData.rigKind = 'beast';
  root.userData.basePelvisY = basePelvisY;
  root.userData.rigScale = s;

  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, basePelvisY, 0);
  root.add(pelvis);

  const torso = new THREE.Group();
  torso.name = 'torso';
  pelvis.add(torso);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.34 * s, 0.28 * s, 0.72 * s),
    furMat,
  );
  body.name = 'body';
  body.position.set(0, 0.02 * s, 0);
  torso.add(body);

  if (hasSaddle) {
    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.37 * s, 0.13 * s, 0.34 * s),
      bardingMat,
    );
    saddle.name = 'saddle';
    saddle.position.set(0, 0.12 * s, 0);
    torso.add(saddle);
  }

  if (hasMane) {
    const maneMat = maneColor !== undefined
      ? new THREE.MeshStandardMaterial({ color: maneColor, roughness: 0.5, metalness: 0.4 })
      : bardingMat;
    const mane = new THREE.Mesh(
      new THREE.TorusGeometry(0.18 * s, 0.065 * s, 6, 12),
      maneMat,
    );
    mane.name = 'mane';
    mane.position.set(0, 0.11 * s, 0.31 * s);
    torso.add(mane);
  }

  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, 0.12 * s, 0.36 * s);
  torso.add(head);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.17 * s, 8, 8),
    furMat,
  );
  cranium.position.set(0, 0.04 * s, 0.08 * s);

  const snout = new THREE.Mesh(
    new THREE.BoxGeometry(0.14 * s, 0.11 * s, 0.16 * s),
    furMat,
  );
  snout.position.set(0, -0.01 * s, 0.2 * s);
  head.add(cranium, snout);

  if (hasHorns) {
    const hornMat = new THREE.MeshStandardMaterial({ color: hornColor, roughness: 0.35, metalness: 0.55 });
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04 * s, 0.22 * s, 5), hornMat);
      horn.position.set(side * 0.09 * s, 0.2 * s, 0.04 * s);
      horn.rotation.z = side * -0.45;
      head.add(horn);
    }
  }

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(
      new THREE.ConeGeometry(0.045 * s, 0.1 * s, 4),
      furMat,
    );
    ear.position.set(side * 0.1 * s, 0.18 * s, 0.06 * s);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.024 * s, 6, 6),
      eyeMat,
    );
    eye.position.set(side * 0.07 * s, 0.08 * s, 0.21 * s);
    head.add(ear, eye);
  }

  const tail = new THREE.Group();
  tail.name = 'tail';
  tail.position.set(0, 0.08 * s, -0.35 * s);
  const tailMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025 * s, 0.018 * s, 0.38 * s, 6),
    furMat,
  );
  tailMesh.position.set(0, 0.08 * s, -0.14 * s);
  tailMesh.rotation.x = -0.65;
  tail.add(tailMesh);
  torso.add(tail);

  const buildBeastLeg = (name: string, x: number, z: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.name = name;
    legGroup.position.set(x, -0.02 * s, z);

    const legMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05 * s, 0.04 * s, 0.25 * s, 6),
      furMat,
    );
    legMesh.position.set(0, -0.125 * s, 0);

    const pawMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.095 * s, 0.05 * s, 0.12 * s),
      bardingMat,
    );
    pawMesh.position.set(0, -0.275 * s, 0.02 * s);

    legGroup.add(legMesh, pawMesh);
    pelvis.add(legGroup);
    return legGroup;
  };

  const flLeg = buildBeastLeg('leg_fl', -0.12 * s, 0.24 * s);
  const frLeg = buildBeastLeg('leg_fr', 0.12 * s, 0.24 * s);
  const blLeg = buildBeastLeg('leg_bl', -0.12 * s, -0.24 * s);
  const brLeg = buildBeastLeg('leg_br', 0.12 * s, -0.24 * s);

  const { materials, baseEmissive, baseMaterialState, dispose } =
    registerMaterialsAndCreateDispose(root, castShadow, receiveShadow);

  return {
    kind: 'beast',
    scale: s,
    basePelvisY,
    isHologram,
    root,
    parts: {
      pelvis,
      torso,
      head,
      leftArm: flLeg,
      rightArm: frLeg,
      leftLeg: blLeg,
      rightLeg: brLeg,
      tail,
      beastLegs: [flLeg, frLeg, blLeg, brLeg],
    },
    materials,
    baseEmissive,
    baseMaterialState,
    dispose,
  };
}
