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
  /** Multiplies weapon dimensions only (never the arm/body); clamped to [0.4, 1.9] so long hafts stay above the floor. */
  weaponScale?: number;
  /** Overrides the weapon's accent colour (blade / energy / crystal / blade glow). */
  weaponAccent?: number;
  /** Scales emissive and flame/energy effect strength; 0 disables additive glows. */
  weaponGlow?: number;
  /** Overrides the scutum painted-panel accent colour. */
  shieldAccent?: number;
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
  /** Wave 43 — monstrous / experimental phenotype geometry. */
  hornCount?: number;
  extraEyes?: number;
  spikes?: boolean;
  tusks?: boolean;
  bonePlates?: boolean;
  mandibles?: boolean;
  /** 0..1 lopsided growth applied to head, eye and horn symmetry. */
  asymmetry?: number;
  strainId?: string;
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
  /** Named 'weapon_tip'; sits at the striking tip of the weapon for VFX/anim sampling. */
  weaponTip?: THREE.Object3D;
  halo?: THREE.Object3D;
  /** Mädchen vanguard details (only when the heir is enrolled). */
  madchenSash?: THREE.Group;
  madchenBraid?: THREE.Group;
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

/** Feet-to-crown height of a playable humanoid rig at scale 1. */
export const HUMANOID_RIG_HEIGHT = 1.28;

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

interface WeaponBuildOptions {
  s: number;
  armorMat: THREE.MeshStandardMaterial;
  weaponColorOverride?: number;
  weaponEmissiveOverride?: number;
  themeAccent?: number;
  isHologram: boolean;
  holoMat?: THREE.MeshStandardMaterial;
  weaponScale: number;
  weaponAccent?: number;
  weaponGlow: number;
}

interface WeaponBuildResult {
  group: THREE.Group;
  tip: THREE.Object3D;
}

function sanitizeColor(value: number | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.max(0, Math.min(0xffffff, Math.round(value)));
}

function clampFinite(
  value: number | undefined,
  min: number,
  max: number,
  fallback: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/**
 * Builds a low-poly curved band (annular sector) standing upright:
 * +Y is height, +Z is the tangential width and -X is the convex face.
 * Used for the scutum body/rim/panel so every piece shares the same curve.
 */
function buildScutumBandGeometry(
  radius: number,
  thickness: number,
  halfAngle: number,
  height: number,
  segments = 10,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const a0 = Math.PI - halfAngle;
  const a1 = Math.PI + halfAngle;
  for (let i = 0; i <= segments; i += 1) {
    const a = a0 + ((a1 - a0) * i) / segments;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const inner = radius - thickness;
  for (let i = 0; i <= segments; i += 1) {
    const a = a1 - ((a1 - a0) * i) / segments;
    shape.lineTo(Math.cos(a) * inner, Math.sin(a) * inner);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geometry.translate(0, 0, -height / 2);
  geometry.rotateX(Math.PI / 2);
  geometry.translate(radius, 0, 0);
  return geometry;
}

/**
 * Roman scutum: curved body, gold rim bands, painted emissive panel,
 * central gold boss, corner studs and an inner grip bar.
 * All dimensions derive from the rig scale `s`.
 */
function buildScutumShield(
  s: number,
  armorMat: THREE.MeshStandardMaterial,
  shieldAccent: number | undefined,
  themeAccent: number | undefined,
  isHologram: boolean,
  holoMat?: THREE.MeshStandardMaterial,
): THREE.Group {
  const shield = new THREE.Group();
  shield.name = 'shield';
  shield.position.set(-0.07 * s, -0.22 * s, 0.08 * s);

  const hologramMat = isHologram ? holoMat : undefined;
  const accent =
    sanitizeColor(shieldAccent) ?? sanitizeColor(themeAccent) ?? 0xff9442;
  const bodyMat =
    hologramMat ??
    new THREE.MeshStandardMaterial({
      color: 0x6f4b26,
      roughness: 0.56,
      metalness: 0.34,
      side: THREE.DoubleSide,
    });
  const panelMat =
    hologramMat ??
    new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.45,
      roughness: 0.48,
      metalness: 0.3,
      side: THREE.DoubleSide,
    });

  const radius = 0.26 * s;
  const halfAngle = 0.72;
  const height = 0.5 * s;
  const thickness = 0.032 * s;

  const body = new THREE.Mesh(
    buildScutumBandGeometry(radius, thickness, halfAngle, height, 10),
    bodyMat,
  );
  shield.add(body);

  const rimHeight = 0.036 * s;
  for (const sy of [-1, 1]) {
    const rim = new THREE.Mesh(
      buildScutumBandGeometry(
        radius + 0.008 * s,
        thickness + 0.01 * s,
        halfAngle + 0.02,
        rimHeight,
        10,
      ),
      armorMat,
    );
    rim.position.y = sy * (height / 2 - rimHeight / 2);
    shield.add(rim);
  }

  const edgeX = radius * (1 - Math.cos(halfAngle)) + 0.012 * s;
  const edgeZ = radius * Math.sin(halfAngle);
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(0.05 * s, height + 0.012 * s, 0.042 * s),
      armorMat,
    );
    edge.position.set(edgeX, 0, side * edgeZ);
    edge.rotation.y = Math.PI + side * halfAngle;
    shield.add(edge);
  }

  const panel = new THREE.Mesh(
    buildScutumBandGeometry(radius, 0.01 * s, halfAngle * 0.78, height * 0.6, 8),
    panelMat,
  );
  panel.position.x = -0.008 * s;
  shield.add(panel);

  const boss = new THREE.Mesh(
    new THREE.SphereGeometry(0.078 * s, 10, 8),
    armorMat,
  );
  boss.scale.set(0.45, 1, 1);
  boss.position.x = -0.028 * s;
  shield.add(boss);

  const bossRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.088 * s, 0.012 * s, 6, 16),
    armorMat,
  );
  bossRing.rotation.y = Math.PI / 2;
  bossRing.position.x = -0.012 * s;
  shield.add(bossRing);

  for (const sy of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const stud = new THREE.Mesh(
        new THREE.SphereGeometry(0.018 * s, 6, 5),
        armorMat,
      );
      stud.position.set(
        edgeX * 0.82,
        sy * (height / 2 - 0.06 * s),
        sz * edgeZ * 0.78,
      );
      shield.add(stud);
    }
  }

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.04 * s, 0.036 * s, 0.22 * s),
    bodyMat,
  );
  handle.position.set(0.06 * s, -0.02 * s, 0);
  shield.add(handle);

  return shield;
}

function buildWeaponGroup(
  weaponKind: RigWeaponKind,
  options: WeaponBuildOptions,
): WeaponBuildResult | undefined {
  if (weaponKind === 'none') return undefined;

  const { s, armorMat, isHologram, holoMat } = options;
  const u = s * clampFinite(options.weaponScale, 0.4, 1.9, 1);
  const glow = clampFinite(options.weaponGlow, 0, 2.5, 1);
  const weaponColorOverride = sanitizeColor(options.weaponColorOverride);
  const weaponEmissiveOverride = sanitizeColor(options.weaponEmissiveOverride);
  const themeAccent = sanitizeColor(options.themeAccent);
  const weaponAccent = sanitizeColor(options.weaponAccent);
  const hologramMat = isHologram ? holoMat : undefined;

  const weapGroup = new THREE.Group();
  weapGroup.name = 'weapon_arm';
  weapGroup.position.set(0, -0.36 * s, 0.06 * s);

  // Tip anchor sits inside the weapon group so it follows every pose.
  const tip = new THREE.Object3D();
  tip.name = 'weapon_tip';
  weapGroup.add(tip);

  const weaponMat = (
    defaultColor: number,
    defaultEmissive: number,
    emissiveIntensity: number,
    roughness = 0.28,
    metalness = 0.72,
    side: THREE.Side = THREE.FrontSide,
  ): THREE.MeshStandardMaterial => {
    if (hologramMat) return hologramMat;
    return new THREE.MeshStandardMaterial({
      color: weaponColorOverride ?? defaultColor,
      emissive: weaponEmissiveOverride ?? defaultEmissive,
      emissiveIntensity,
      roughness,
      metalness,
      side,
    });
  };

  const leatherMat = (): THREE.MeshStandardMaterial => {
    if (hologramMat) return hologramMat;
    return new THREE.MeshStandardMaterial({
      color: weaponColorOverride ?? 0x33231a,
      roughness: 0.86,
      metalness: 0.06,
    });
  };

  const woodMat = (): THREE.MeshStandardMaterial => {
    if (hologramMat) return hologramMat;
    return new THREE.MeshStandardMaterial({
      color: weaponColorOverride ?? 0x5a3c22,
      roughness: 0.62,
      metalness: 0.28,
    });
  };

  const glowMat = (
    color: number,
    opacity: number,
  ): THREE.Material => {
    if (hologramMat) return hologramMat;
    return new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  };

  // Extrudes a 2D shape in base units, scales to `u`, then optionally yaws it
  // so blade flats face local +X (towards the combat camera after rig yaw).
  const extrudeShape = (
    shape: THREE.Shape,
    depth: number,
    rotationY = 0,
    curveSegments = 6,
  ): THREE.BufferGeometry => {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments,
    });
    geometry.translate(0, 0, -depth / 2);
    geometry.scale(u, u, u);
    if (rotationY !== 0) geometry.rotateY(rotationY);
    return geometry;
  };

  if (weaponKind === 'sword') {
    const accent = weaponAccent ?? themeAccent ?? 0xff9442;
    const bladeMat = weaponMat(
      accent,
      weaponEmissiveOverride ?? 0xd8400f,
      0.85 + glow * 0.35,
      0.24,
      0.72,
      THREE.DoubleSide,
    );
    const fullerMat = weaponMat(0xffd9a8, 0xff8a2a, 1.1 + glow * 0.35, 0.2, 0.6);

    // Tapered leaf blade (gladius) built from a 2D outline.
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.lineTo(0.018, 0.03);
    bladeShape.lineTo(0.04, 0.12);
    bladeShape.lineTo(0.036, 0.34);
    bladeShape.lineTo(0.01, 0.545);
    bladeShape.lineTo(0, 0.6);
    bladeShape.lineTo(-0.01, 0.545);
    bladeShape.lineTo(-0.036, 0.34);
    bladeShape.lineTo(-0.04, 0.12);
    bladeShape.lineTo(-0.018, 0.03);
    bladeShape.closePath();

    const blade = new THREE.Mesh(
      extrudeShape(bladeShape, 0.024, -Math.PI / 2),
      bladeMat,
    );
    blade.position.set(0, 0.04 * u, 0);

    const fuller = new THREE.Mesh(
      new THREE.BoxGeometry(0.02 * u, 0.44 * u, 0.016 * u),
      fullerMat,
    );
    fuller.position.set(0, 0.32 * u, 0);

    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(0.06 * u, 0.042 * u, 0.17 * u),
      armorMat,
    );
    guard.position.set(0, 0.02 * u, 0);

    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019 * u, 0.021 * u, 0.18 * u, 8),
      leatherMat(),
    );
    grip.position.set(0, -0.1 * u, 0);

    const pommel = new THREE.Mesh(
      new THREE.SphereGeometry(0.032 * u, 8, 6),
      armorMat,
    );
    pommel.scale.set(1, 0.8, 1);
    pommel.position.set(0, -0.205 * u, 0);

    weapGroup.add(blade, fuller, guard, grip, pommel);

    for (let i = 0; i < 3; i += 1) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.021 * u, 0.004 * u, 5, 8),
        armorMat,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, (-0.16 + i * 0.06) * u, 0);
      weapGroup.add(ring);
    }

    if (glow > 0.01) {
      const flameMat = glowMat(0xffa347, 0.3 + glow * 0.18);
      for (let i = 0; i < 4; i += 1) {
        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.032 * u, (0.21 - i * 0.018) * u, 5),
          flameMat,
        );
        flame.position.set(
          (i % 2 === 0 ? 1 : -1) * 0.02 * u,
          (0.2 + i * 0.12) * u,
          (i % 2 === 0 ? -1 : 1) * 0.03 * u,
        );
        flame.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.24;
        flame.rotation.x = (i % 2 === 0 ? 1 : -1) * 0.16;
        weapGroup.add(flame);
      }
    }

    weapGroup.rotation.x = Math.PI * 0.32;
    tip.position.set(0, 0.64 * u, 0);
  } else if (weaponKind === 'trident') {
    const accent = weaponAccent ?? 0x3ee8d2;
    const energyMat = weaponMat(
      accent,
      weaponEmissiveOverride ?? 0x22ccb8,
      1.25 + glow * 0.55,
      0.2,
      0.75,
    );
    const shaftMat = weaponMat(0x39434d, 0x061018, 0.25, 0.42, 0.72);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018 * u, 0.022 * u, 1 * u, 7),
      shaftMat,
    );
    shaft.position.set(0, 0.28 * u, 0);
    weapGroup.add(shaft);

    for (const bandY of [-0.14, 0.14, 0.46]) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026 * u, 0.026 * u, 0.03 * u, 8),
        armorMat,
      );
      band.position.set(0, bandY * u, 0);
      weapGroup.add(band);
    }

    for (const side of [-1, 1]) {
      const langet = new THREE.Mesh(
        new THREE.BoxGeometry(0.014 * u, 0.2 * u, 0.03 * u),
        armorMat,
      );
      langet.position.set(side * 0.024 * u, 0.62 * u, 0);
      weapGroup.add(langet);
    }

    const crossbar = new THREE.Mesh(
      new THREE.BoxGeometry(0.26 * u, 0.028 * u, 0.034 * u),
      armorMat,
    );
    crossbar.position.set(0, 0.66 * u, 0);
    weapGroup.add(crossbar);

    const prongSpecs = [
      { x: 0, y: 0.79, height: 0.22, tilt: 0 },
      { x: 0.105, y: 0.8, height: 0.22, tilt: -0.16 },
      { x: -0.105, y: 0.8, height: 0.22, tilt: 0.16 },
    ];
    for (const spec of prongSpecs) {
      const prong = new THREE.Mesh(
        new THREE.ConeGeometry(0.02 * u, spec.height * u, 5),
        energyMat,
      );
      prong.position.set(spec.x * u, spec.y * u, 0);
      prong.rotation.z = spec.tilt;
      weapGroup.add(prong);

      const barb = new THREE.Mesh(
        new THREE.ConeGeometry(0.014 * u, 0.075 * u, 5),
        energyMat,
      );
      barb.position.set(
        spec.x * u + Math.sign(spec.x) * 0.012 * u,
        (spec.y - spec.height / 2 - 0.024) * u,
        0,
      );
      barb.rotation.z = Math.PI + spec.tilt * 1.4;
      weapGroup.add(barb);
    }

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012 * u, 0.012 * u, 0.34 * u, 6),
      energyMat,
    );
    core.position.set(0, 0.86 * u, 0);
    weapGroup.add(core);

    for (const coilY of [0.52, 0.6]) {
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.046 * u, 0.008 * u, 5, 12),
        energyMat,
      );
      coil.rotation.x = Math.PI / 2;
      coil.position.set(0, coilY * u, 0);
      weapGroup.add(coil);
    }

    weapGroup.rotation.x = 0.5;
    tip.position.set(0, 1.03 * u, 0);
  } else if (weaponKind === 'halberd') {
    const accent = weaponAccent ?? 0xd4a44a;
    const headMat = weaponMat(
      accent,
      weaponEmissiveOverride ?? 0x3a2a10,
      0.3,
      0.3,
      0.85,
    );

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019 * u, 0.023 * u, 1.06 * u, 7),
      woodMat(),
    );
    pole.position.set(0, 0.28 * u, 0);
    weapGroup.add(pole);

    for (const side of [-1, 1]) {
      const langet = new THREE.Mesh(
        new THREE.BoxGeometry(0.012 * u, 0.24 * u, 0.036 * u),
        armorMat,
      );
      langet.position.set(side * 0.023 * u, 0.64 * u, 0);
      weapGroup.add(langet);
    }

    for (const ringY of [-0.1, 0]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.026 * u, 0.005 * u, 5, 8),
        armorMat,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, ringY * u, 0);
      weapGroup.add(ring);
    }

    const socket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03 * u, 0.03 * u, 0.07 * u, 8),
      armorMat,
    );
    socket.position.set(0, 0.78 * u, 0);
    weapGroup.add(socket);

    // Crescent halberd head extruded as a 2D silhouette.
    const headShape = new THREE.Shape();
    headShape.moveTo(0.015, -0.12);
    headShape.quadraticCurveTo(0.2, -0.17, 0.25, 0);
    headShape.quadraticCurveTo(0.2, 0.17, 0.015, 0.12);
    headShape.quadraticCurveTo(0.09, 0, 0.015, -0.12);
    const axeHead = new THREE.Mesh(
      extrudeShape(headShape, 0.03, -Math.PI / 2),
      headMat,
    );
    axeHead.position.set(0, 0.69 * u, 0);
    weapGroup.add(axeHead);

    const hook = new THREE.Mesh(
      new THREE.ConeGeometry(0.024 * u, 0.14 * u, 5),
      headMat,
    );
    hook.position.set(0, 0.72 * u, -0.09 * u);
    hook.rotation.x = -Math.PI / 2;
    weapGroup.add(hook);

    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.022 * u, 0.2 * u, 5),
      headMat,
    );
    spike.position.set(0, 0.93 * u, 0);
    weapGroup.add(spike);

    const butt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026 * u, 0.03 * u, 0.06 * u, 7),
      armorMat,
    );
    butt.position.set(0, -0.26 * u, 0);
    weapGroup.add(butt);

    weapGroup.rotation.x = 0.18;
    tip.position.set(0, 1.03 * u, 0);
  } else if (weaponKind === 'axe') {
    const accent = weaponAccent ?? 0xf0643b;
    const bladeMat = weaponMat(
      accent,
      weaponEmissiveOverride ?? 0xb82e14,
      0.55,
      0.3,
      0.78,
    );

    const haft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02 * u, 0.024 * u, 0.86 * u, 7),
      woodMat(),
    );
    haft.position.set(0, 0.2 * u, 0);
    weapGroup.add(haft);

    const wrapMat = leatherMat();
    for (let i = 0; i < 3; i += 1) {
      const wrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.025 * u, 0.005 * u, 5, 8),
        wrapMat,
      );
      wrap.rotation.x = Math.PI / 2;
      wrap.position.set(0, (-0.15 + i * 0.06) * u, 0);
      weapGroup.add(wrap);
    }

    // Bearded single-bit axe head (long lower beard, swept cutting edge).
    const headShape = new THREE.Shape();
    headShape.moveTo(0.01, 0.16);
    headShape.quadraticCurveTo(0.16, 0.2, 0.21, 0.08);
    headShape.quadraticCurveTo(0.17, -0.04, 0.12, -0.22);
    headShape.quadraticCurveTo(0.05, -0.16, 0.01, -0.08);
    headShape.closePath();
    const blade = new THREE.Mesh(
      extrudeShape(headShape, 0.032, -Math.PI / 2),
      bladeMat,
    );
    blade.position.set(0, 0.46 * u, 0);
    weapGroup.add(blade);

    for (const rivetY of [0.36, 0.45, 0.54]) {
      const rivet = new THREE.Mesh(
        new THREE.SphereGeometry(0.014 * u, 6, 5),
        armorMat,
      );
      rivet.position.set(-0.017 * u, rivetY * u, 0.04 * u);
      weapGroup.add(rivet);
    }

    const rearSpike = new THREE.Mesh(
      new THREE.ConeGeometry(0.024 * u, 0.14 * u, 5),
      bladeMat,
    );
    rearSpike.position.set(0, 0.48 * u, -0.09 * u);
    rearSpike.rotation.x = -Math.PI / 2;
    weapGroup.add(rearSpike);

    const pommel = new THREE.Mesh(
      new THREE.SphereGeometry(0.03 * u, 8, 6),
      armorMat,
    );
    pommel.position.set(0, -0.24 * u, 0);
    weapGroup.add(pommel);

    weapGroup.rotation.x = 0.25;
    tip.position.set(0, 0.54 * u, 0.21 * u);
  } else if (weaponKind === 'scroll') {
    const parchmentMat = weaponMat(
      0xdff4ea,
      weaponEmissiveOverride ?? 0x2aa892,
      0.6 + glow * 0.25,
      0.38,
      0.22,
      THREE.DoubleSide,
    );
    const waxMat = weaponMat(0xb0342c, 0x3a0806, 0.2, 0.55, 0.1);

    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05 * u, 0.05 * u, 0.34 * u, 10),
      parchmentMat,
    );
    roll.rotation.x = Math.PI / 2;
    weapGroup.add(roll);

    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.052 * u, 0.008 * u, 5, 10),
        armorMat,
      );
      ring.position.set(0, 0, side * 0.17 * u);
      weapGroup.add(ring);
    }

    const sheet = new THREE.Mesh(
      new THREE.BoxGeometry(0.008 * u, 0.18 * u, 0.2 * u),
      parchmentMat,
    );
    sheet.position.set(-0.004 * u, -0.14 * u, 0.02 * u);
    weapGroup.add(sheet);

    const seal = new THREE.Mesh(
      new THREE.SphereGeometry(0.03 * u, 8, 6),
      waxMat,
    );
    seal.scale.set(0.45, 1, 1);
    seal.position.set(-0.018 * u, -0.12 * u, 0.02 * u);
    weapGroup.add(seal);

    const ribbonA = new THREE.Mesh(
      new THREE.BoxGeometry(0.006 * u, 0.12 * u, 0.024 * u),
      waxMat,
    );
    ribbonA.position.set(-0.02 * u, -0.13 * u, 0.02 * u);
    weapGroup.add(ribbonA);

    const ribbonB = new THREE.Mesh(
      new THREE.BoxGeometry(0.006 * u, 0.024 * u, 0.14 * u),
      waxMat,
    );
    ribbonB.position.set(-0.02 * u, -0.13 * u, 0.02 * u);
    weapGroup.add(ribbonB);

    tip.position.set(0, 0, 0.2 * u);
  } else if (weaponKind === 'staff') {
    const accent = weaponAccent ?? themeAccent ?? 0x3ee8d2;
    const crystalMat = weaponMat(
      accent,
      weaponEmissiveOverride ?? accent,
      1.4 + glow * 0.5,
      0.16,
      0.3,
    );

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017 * u, 0.02 * u, 1.04 * u, 8),
      woodMat(),
    );
    shaft.position.set(0, 0.26 * u, 0);
    weapGroup.add(shaft);

    for (const collarY of [0.42, 0.52, 0.62]) {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.026 * u, 0.005 * u, 5, 8),
        armorMat,
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.set(0, collarY * u, 0);
      weapGroup.add(collar);
    }

    // Latticed shaft bands.
    for (let i = 0; i < 4; i += 1) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.01 * u, 0.16 * u, 0.01 * u),
        armorMat,
      );
      strip.position.set(
        (i % 2 === 0 ? 1 : -1) * 0.022 * u,
        (0.16 + i * 0.1) * u,
        (i < 2 ? 1 : -1) * 0.017 * u,
      );
      strip.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.55;
      strip.rotation.x = (i < 2 ? 1 : -1) * 0.25;
      weapGroup.add(strip);
    }

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.ConeGeometry(0.04 * u, 0.14 * u, 4),
        armorMat,
      );
      wing.position.set(0, 0.8 * u, side * 0.06 * u);
      wing.rotation.x = side * 1.1;
      weapGroup.add(wing);
    }

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075 * u, 0),
      crystalMat,
    );
    crystal.position.set(0, 0.88 * u, 0);
    crystal.scale.set(0.8, 1.3, 0.8);
    weapGroup.add(crystal);

    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.085 * u, 8, 6),
      glowMat(accent, 0.16 + glow * 0.1),
    );
    aura.position.set(0, 0.88 * u, 0);
    aura.scale.set(1, 1.35, 1);
    weapGroup.add(aura);

    weapGroup.rotation.x = 0.16;
    tip.position.set(0, 0.98 * u, 0);
  }

  return { group: weapGroup, tip };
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
      derivedCloak = 0x14161f;
      derivedArmor = 0xf2c45a;
      derivedHaloColor = 0x7ce0c9;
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
  const weaponScale = clampFinite(options.weaponScale, 0.4, 1.9, 1);
  const weaponGlow = clampFinite(options.weaponGlow, 0, 2.5, 1);
  const weaponAccent = sanitizeColor(options.weaponAccent);
  const shieldAccent = sanitizeColor(options.shieldAccent);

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

  // Mädchen vanguard: a crimson sash over the ink-black coat. The silhouette
  // keeps the halberd + diadem from the ivory order; the sash is the field mark.
  let madchenSash: THREE.Group | undefined;
  if (options.archetype === 'heir' && options.madchenEnrolled) {
    madchenSash = new THREE.Group();
    madchenSash.name = 'madchen_sash';
    const sashMat = new THREE.MeshStandardMaterial({
      color: 0x8e1c28,
      roughness: 0.48,
      metalness: 0.25,
    });
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.062 * s, 0.72 * s, 0.026 * s),
      sashMat,
    );
    band.position.set(0, 0.2 * s, 0.205 * s);
    band.rotation.z = -0.66;
    const clasp = new THREE.Mesh(
      new THREE.SphereGeometry(0.05 * s, 8, 6),
      sashMat,
    );
    clasp.position.set(-0.235 * s, 0.44 * s, 0.18 * s);
    madchenSash.add(band, clasp);
    torso.add(madchenSash);
  }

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
    shield = buildScutumShield(
      s,
      armorMat,
      shieldAccent,
      themePalette?.accent,
      isHologram,
      bodyMat,
    );
    leftArm.add(shield);
  }

  const weaponResult = buildWeaponGroup(weaponKind, {
    s,
    armorMat,
    weaponColorOverride: options.weaponColor,
    weaponEmissiveOverride: options.weaponEmissive,
    themeAccent: themePalette?.accent,
    isHologram,
    holoMat: bodyMat,
    weaponScale,
    weaponAccent,
    weaponGlow,
  });
  const weapon = weaponResult?.group;
  if (weaponResult) {
    rightArm.add(weaponResult.group);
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

  // Bone-white braid behind the head, a second read at long distance.
  let madchenBraid: THREE.Group | undefined;
  if (options.archetype === 'heir' && options.madchenEnrolled) {
    madchenBraid = new THREE.Group();
    madchenBraid.name = 'madchen_braid';
    const braidMat = new THREE.MeshStandardMaterial({
      color: 0xd8d2c2,
      roughness: 0.72,
      metalness: 0.04,
    });
    for (let i = 0; i < 5; i += 1) {
      const segment = new THREE.Mesh(
        new THREE.SphereGeometry((0.06 - i * 0.006) * s, 8, 6),
        braidMat,
      );
      segment.position.set(0, (0.04 - i * 0.13) * s, (-0.15 - i * 0.012) * s);
      segment.scale.set(0.82, 1.18, 0.82);
      madchenBraid.add(segment);
    }
    head.add(madchenBraid);
  }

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
      weaponTip: weaponResult?.tip,
      halo,
      madchenSash,
      madchenBraid,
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
  const asymmetry = Math.min(
    1,
    Math.max(0, typeof options.asymmetry === 'number' && Number.isFinite(options.asymmetry) ? options.asymmetry : 0),
  );
  const hornCount = Math.max(
    0,
    Math.min(
      6,
      Math.floor(
        typeof options.hornCount === 'number' && Number.isFinite(options.hornCount)
          ? options.hornCount
          : hasHorns
            ? 2
            : 0,
      ),
    ),
  );
  const extraEyes = Math.max(
    0,
    Math.min(
      8,
      Math.floor(
        typeof options.extraEyes === 'number' && Number.isFinite(options.extraEyes) ? options.extraEyes : 0,
      ),
    ),
  );
  const hasSpikes = options.spikes === true;
  const hasTusks = options.tusks === true;
  const hasBonePlates = options.bonePlates === true;
  const hasMandibles = options.mandibles === true;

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
        roughness: 0.64,
        metalness: 0.12,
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
        metalness: 0.72,
      });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: eyeColor,
    emissiveIntensity: 1.5,
    roughness: 0.18,
    metalness: 0.1,
  });

  const hornMat = new THREE.MeshStandardMaterial({
    color: hornColor,
    roughness: 0.34,
    metalness: 0.5,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xdcd2b8,
    roughness: 0.5,
    metalness: 0.2,
  });
  const clawMat = new THREE.MeshStandardMaterial({
    color: 0xf0e8d2,
    roughness: 0.38,
    metalness: 0.25,
  });
  const spikeMat = new THREE.MeshStandardMaterial({
    color: 0x4a4038,
    roughness: 0.42,
    metalness: 0.45,
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: 0x1b1418,
    roughness: 0.45,
    metalness: 0.15,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x07050a,
    roughness: 0.25,
    metalness: 0.1,
  });
  const earInnerMat = new THREE.MeshStandardMaterial({
    color: 0x5c3038,
    roughness: 0.7,
    metalness: 0.05,
  });
  const glowMat =
    !isHologram && emissiveColor !== undefined
      ? new THREE.MeshStandardMaterial({
          color: emissiveColor,
          emissive: emissiveColor,
          emissiveIntensity: Math.max(0.6, emissiveIntensity + 0.4),
          roughness: 0.3,
          metalness: 0.2,
        })
      : null;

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

  // Local helper: all positions/scales are written in rig-scale units.
  const add = (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: [number, number, number],
    rotation?: [number, number, number],
    scale?: [number, number, number],
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0] * s, position[1] * s, position[2] * s);
    if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
    parent.add(mesh);
    return mesh;
  };

  // Sculpted barrel torso: chest, haunch and neck instead of a plain box.
  const body = add(
    torso,
    new THREE.SphereGeometry(0.5 * s, 18, 14),
    furMat,
    [0, 0.02, 0],
    undefined,
    [0.42, 0.34, 0.78],
  );
  body.name = 'body';
  if (asymmetry > 0) torso.rotation.z = asymmetry * 0.025;
  const chest = add(
    torso,
    new THREE.SphereGeometry(0.5 * s, 14, 10),
    furMat,
    [0, 0.03, 0.2],
    undefined,
    [0.36, 0.32, 0.34],
  );
  chest.name = 'chest';
  const haunch = add(
    torso,
    new THREE.SphereGeometry(0.5 * s, 14, 10),
    furMat,
    [0, 0.03, -0.22],
    undefined,
    [0.38, 0.32, 0.36],
  );
  haunch.name = 'haunch';
  const neck = add(
    torso,
    new THREE.CylinderGeometry(0.115 * s, 0.15 * s, 0.18 * s, 12),
    furMat,
    [0, 0.055, 0.315],
    [Math.PI / 2 - 0.12, 0, 0],
  );
  neck.name = 'neck';

  if (hasSaddle) {
    const saddle = add(
      torso,
      new THREE.BoxGeometry(0.38 * s, 0.12 * s, 0.34 * s),
      bardingMat,
      [0, 0.145, 0],
    );
    saddle.name = 'saddle';
    const pad = add(
      torso,
      new THREE.BoxGeometry(0.4 * s, 0.025 * s, 0.37 * s),
      bardingMat,
      [0, 0.088, 0],
    );
    pad.name = 'saddle_pad';
  }

  if (hasMane) {
    const maneMat =
      maneColor !== undefined
        ? new THREE.MeshStandardMaterial({ color: maneColor, roughness: 0.5, metalness: 0.35 })
        : bardingMat;
    const mane = add(
      torso,
      new THREE.TorusGeometry(0.185 * s, 0.055 * s, 10, 24),
      maneMat,
      [0, 0.112, 0.315],
      [0.12, 0, 0],
    );
    mane.name = 'mane';
    const ruff = add(
      torso,
      new THREE.TorusGeometry(0.155 * s, 0.045 * s, 8, 20),
      maneMat,
      [0, 0.085, 0.255],
      [0.2, 0, 0],
    );
    ruff.name = 'mane_ruff';
  }

  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(asymmetry * 0.035 * s, 0.12 * s, 0.36 * s);
  if (asymmetry > 0) head.rotation.z = -asymmetry * 0.055;
  torso.add(head);

  const cranium = add(
    head,
    new THREE.SphereGeometry(0.18 * s, 16, 12),
    furMat,
    [0, 0.04, 0.08],
    undefined,
    [1, 0.94, 1.02],
  );
  cranium.name = 'cranium';

  const brow = add(
    head,
    new THREE.BoxGeometry(0.24 * s, 0.055 * s, 0.11 * s),
    furMat,
    [0, 0.1, 0.155],
    [0.22, 0, 0],
  );
  brow.name = 'brow';

  for (const side of [-1, 1] as const) {
    const cheek = add(
      head,
      new THREE.SphereGeometry(0.09 * s, 10, 8),
      furMat,
      [side * 0.105, -0.01, 0.14],
      undefined,
      [1, 0.8, 0.9],
    );
    cheek.name = 'cheek';
  }

  const snout = add(
    head,
    new THREE.CylinderGeometry(0.06 * s, 0.095 * s, 0.21 * s, 12),
    furMat,
    [0, -0.012, 0.2],
    [Math.PI / 2, 0, 0],
  );
  snout.name = 'snout';

  add(
    head,
    new THREE.SphereGeometry(0.07 * s, 10, 8),
    furMat,
    [0, 0.018, 0.245],
    undefined,
    [1.15, 0.75, 1.15],
  );
  add(
    head,
    new THREE.SphereGeometry(0.075 * s, 10, 8),
    furMat,
    [0, -0.068, 0.185],
    undefined,
    [1.1, 0.55, 1.2],
  );
  const nose = add(
    head,
    new THREE.SphereGeometry(0.04 * s, 10, 8),
    noseMat,
    [0, 0.03, 0.3],
    undefined,
    [1.1, 0.8, 0.8],
  );
  nose.name = 'nose';

  for (const side of [-1, 1] as const) {
    const ear = add(
      head,
      new THREE.ConeGeometry(0.058 * s, 0.15 * s, 6),
      furMat,
      [side * 0.12, 0.185, 0.03],
      [-0.12, 0, side * -0.34],
    );
    ear.name = 'ear';
    add(
      head,
      new THREE.ConeGeometry(0.032 * s, 0.1 * s, 5),
      earInnerMat,
      [side * 0.116, 0.178, 0.052],
      [-0.12, 0, side * -0.34],
    );

    const eyeScale = side === 1 ? 1 + asymmetry * 0.35 : 1 - asymmetry * 0.18;
    const eye = add(
      head,
      new THREE.SphereGeometry(0.03 * s * eyeScale, 10, 8),
      eyeMat,
      [side * 0.078, 0.078, 0.2],
    );
    eye.name = 'eye';
    add(
      head,
      new THREE.SphereGeometry(0.013 * s * eyeScale, 8, 6),
      pupilMat,
      [side * 0.078, 0.078, 0.223],
      undefined,
      [0.55, 1.5, 0.5],
    );
  }

  // Extra eyes climb the brow in pairs for the void-touched strains.
  for (let i = 0; i < extraEyes; i += 1) {
    const pair = Math.floor(i / 2) + 1;
    const side = i % 2 === 0 ? -1 : 1;
    const ex = side * Math.max(0.022, 0.082 - pair * 0.018);
    const ey = 0.112 + pair * 0.035;
    const ez = 0.185 - pair * 0.025;
    const extra = add(
      head,
      new THREE.SphereGeometry(Math.max(0.016, 0.026 - pair * 0.002) * s, 8, 6),
      eyeMat,
      [ex, ey, ez],
    );
    extra.name = 'extra_eye';
  }

  const addHornPair = (
    x: number,
    y: number,
    z: number,
    tiltZ: number,
    tiltX: number,
    radius: number,
    height: number,
  ) => {
    for (const side of [-1, 1] as const) {
      const lengthBoost = 1 + (side === 1 ? asymmetry * 0.35 : -asymmetry * 0.15);
      const horn = add(
        head,
        new THREE.ConeGeometry(radius * s, height * lengthBoost * s, 8),
        hornMat,
        [side * x, y, z],
        [tiltX, 0, side * tiltZ],
      );
      horn.name = 'horn';
    }
  };
  if (hornCount >= 2) addHornPair(0.082, 0.195, 0.055, 0.5, -0.12, 0.046, 0.26);
  if (hornCount >= 4) addHornPair(0.14, 0.135, 0.01, 1.02, -0.05, 0.036, 0.19);
  if (hornCount >= 6) addHornPair(0.045, 0.235, 0.035, 0.14, -0.2, 0.032, 0.17);
  if (hornCount % 2 === 1) {
    const browHorn = add(
      head,
      new THREE.ConeGeometry(0.04 * s, 0.19 * s, 8),
      hornMat,
      [0, 0.215, 0.225],
      [0.32, 0, 0],
    );
    browHorn.name = 'horn';
  }

  if (hasBonePlates) {
    const browPlate = add(
      head,
      new THREE.BoxGeometry(0.215 * s, 0.034 * s, 0.115 * s),
      boneMat,
      [0, 0.115, 0.16],
      [0.18, 0, 0],
    );
    browPlate.name = 'brow_plate';
    for (let i = 0; i < 4; i += 1) {
      const plate = add(
        torso,
        new THREE.BoxGeometry((0.28 - i * 0.025) * s, 0.035 * s, 0.125 * s),
        boneMat,
        [0, 0.192 - i * 0.006, 0.2 - i * 0.13],
        [-0.06, 0, 0],
      );
      plate.name = 'bone_plate';
    }
    for (const side of [-1, 1] as const) {
      const shoulder = add(
        torso,
        new THREE.SphereGeometry(0.1 * s, 10, 8),
        boneMat,
        [side * 0.155, 0.075, 0.155],
        [0, 0, 0],
        [0.56, 0.95, 0.9],
      );
      shoulder.name = 'shoulder_plate';
    }
  }

  if (hasSpikes) {
    for (let i = 0; i < 5; i += 1) {
      const spike = add(
        torso,
        new THREE.ConeGeometry(0.03 * s, 0.105 * s, 6),
        spikeMat,
        [0, 0.205 - Math.abs(i - 1.5) * 0.008, 0.26 - i * 0.135],
        [-0.18, 0, 0],
      );
      spike.name = 'spine_spike';
    }
    for (const side of [-1, 1] as const) {
      const spike = add(
        torso,
        new THREE.ConeGeometry(0.032 * s, 0.12 * s, 6),
        spikeMat,
        [side * 0.155, 0.105, 0.17],
        [-0.1, 0, side * -0.95],
      );
      spike.name = 'shoulder_spike';
    }
  }

  if (hasTusks) {
    for (const side of [-1, 1] as const) {
      const tusk = add(
        head,
        new THREE.ConeGeometry(0.028 * s, 0.17 * s, 8),
        clawMat,
        [side * 0.065, -0.075, 0.245],
        [1.1, 0, side * -0.22],
      );
      tusk.name = 'tusk';
    }
  }

  if (hasMandibles) {
    for (const side of [-1, 1] as const) {
      const base = add(
        head,
        new THREE.BoxGeometry(0.032 * s, 0.032 * s, 0.13 * s),
        hornMat,
        [side * 0.07, -0.075, 0.245],
        [0.12, side * -0.42, 0],
      );
      base.name = 'mandible';
      const tip = add(
        head,
        new THREE.ConeGeometry(0.02 * s, 0.09 * s, 6),
        hornMat,
        [side * 0.1, -0.085, 0.315],
        [0.5, side * 0.65, 0],
      );
      tip.name = 'mandible_tip';
    }
  }

  if (glowMat) {
    for (const side of [-1, 1] as const) {
      add(
        torso,
        new THREE.TorusGeometry(0.17 * s, 0.009 * s, 5, 16, Math.PI * 1.15),
        glowMat,
        [side * 0.13, 0.035, 0.02],
        [0.15, Math.PI / 2, side * 0.2],
      );
      add(
        head,
        new THREE.TorusGeometry(0.09 * s, 0.006 * s, 5, 12, Math.PI),
        glowMat,
        [side * 0.095, 0.1, 0.1],
        [0.2, Math.PI / 2, side * 0.4],
      );
    }
    add(
      torso,
      new THREE.BoxGeometry(0.018 * s, 0.012 * s, 0.52 * s),
      glowMat,
      [0, 0.186, 0],
    );
  }

  const tail = new THREE.Group();
  tail.name = 'tail';
  tail.position.set(0, 0.08 * s, -0.35 * s);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.05 * s, -0.14 * s),
    new THREE.Vector3(0, 0.015 * s, -0.27 * s),
    new THREE.Vector3(0, 0.085 * s, -0.39 * s),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.034 * s, 6, false), furMat);
  tailMesh.name = 'tail_mesh';
  tail.add(tailMesh);
  const tailTuft = add(
    tail,
    new THREE.ConeGeometry(0.05 * s, 0.14 * s, 7),
    furMat,
    [0, 0.13, -0.43],
    [Math.PI / 2 + 0.3, 0, 0],
  );
  tailTuft.name = 'tail_tuft';
  torso.add(tail);

  const buildBeastLeg = (name: string, x: number, z: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.name = name;
    legGroup.position.set(x, -0.02 * s, z);

    add(
      legGroup,
      new THREE.SphereGeometry(0.085 * s, 10, 8),
      furMat,
      [0, -0.055, 0],
      undefined,
      [0.85, 1.05, 0.95],
    );

    const legMesh = add(
      legGroup,
      new THREE.CylinderGeometry(0.052 * s, 0.04 * s, 0.26 * s, 10),
      furMat,
      [0, -0.13, 0],
    );
    legMesh.name = `${name}_leg`;

    const pawMesh = add(
      legGroup,
      new THREE.BoxGeometry(0.1 * s, 0.05 * s, 0.13 * s),
      bardingMat,
      [0, -0.275, 0.025],
    );
    pawMesh.name = `${name}_paw`;

    for (const dx of [-0.03, 0, 0.03]) {
      const claw = add(
        legGroup,
        new THREE.ConeGeometry(0.014 * s, 0.07 * s, 5),
        clawMat,
        [dx, -0.281, 0.1],
        [Math.PI / 2, 0, 0],
      );
      claw.name = `${name}_claw`;
    }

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
