import * as THREE from 'three';

export type VfxElementTheme =
  | 'physical'
  | 'pyro'
  | 'cryo'
  | 'volt'
  | 'void'
  | 'aether'
  | 'imperial';

export type VfxElementKind = VfxElementTheme;

export type VfxKind =
  | 'slash'
  | 'projectile'
  | 'hitBurst'
  | 'shockwave'
  | 'callout'
  | 'clashSparks'
  | 'groundDust'
  | 'bloodMist'
  | 'holoGlyph';

export const VFX_ELEMENT_COLORS: Record<VfxElementTheme, number> = {
  physical: 0xf5dba0,
  pyro: 0xff6e2e,
  cryo: 0x5c9ce6,
  volt: 0x3ee8d2,
  void: 0xa864f0,
  aether: 0x62e6cb,
  imperial: 0xe0b04e,
};

// Particle budgets per spawn call (power is clamped to 0.2..4 by the spawn methods).
const CLASH_SPARK_MIN_COUNT = 8;
const CLASH_SPARK_MAX_COUNT = 18;
const CLASH_CORE_MIN_COUNT = 12;
const CLASH_CORE_MAX_COUNT = 22;
const CLASH_FAN_MIN_COUNT = 6;
const CLASH_FAN_MAX_COUNT = 14;
const DUST_MIN_COUNT = 6;
const DUST_MAX_COUNT = 12;
const BLOOD_MIN_COUNT = 10;
const BLOOD_MAX_COUNT = 24;
/** Persistent blood decals live outside the timed VFX pool and never expire. */
const BLOOD_POOL_MAX_COUNT = 28;
const BLOOD_POOL_FALLBACK_COLOR = 0x5a0d16;

const DUST_COLOR = 0xd8c39a;
const BLOOD_COLOR = 0x8f2430;

// Immersive-cast woodcut sprite maps (optional): the procedural canvas puffs
// above stay as the fallback until a sprite loads, and forever in headless tests.
const CAST_VFX_SPRITE_BASE = '/textures/immersive-vfx/';
const CAST_DUST_SPRITE_OPACITY = 0.45;
const CAST_BLOOD_SPRITE_TINT = 0x65101b;
const CAST_SLASH_SPRITE_SIZE = 1.44;

export interface CombatVfxManagerOptions {
  maxActive?: number;
  createCalloutTexture?: (
    text: string,
    colorHex: string,
  ) => THREE.Texture | null;
}

export type Vec3Input = THREE.Vector3 | readonly [number, number, number];

export interface SlashArcOptions {
  origin: Vec3Input;
  directionYaw?: number;
  element?: VfxElementTheme;
  color?: number;
  scale?: number;
  duration?: number;
}

export interface ProjectileOptions {
  from: Vec3Input;
  to: Vec3Input;
  element?: VfxElementTheme;
  color?: number;
  speed?: number;
  arcHeight?: number;
  duration?: number;
  spawnHitBurstOnImpact?: boolean;
  onImpact?: () => void;
}

export interface HitBurstOptions {
  position: Vec3Input;
  element?: VfxElementTheme;
  color?: number;
  count?: number;
  speed?: number;
  duration?: number;
}

export interface ShockwaveRingOptions {
  position: Vec3Input;
  element?: VfxElementTheme;
  color?: number;
  maxRadius?: number;
  duration?: number;
}

export interface FloatingCalloutOptions {
  position: Vec3Input;
  text: string;
  color?: string;
  duration?: number;
  riseDistance?: number;
  scale?: number;
}

export interface ClashSparksOptions {
  position: Vec3Input;
  element?: VfxElementTheme;
  /** 0.2..4 — scales spark count, speed and flash size. Defaults to 1. */
  power?: number;
  /** Optional spray bias, typically the attacker's weapon travel direction. */
  direction?: THREE.Vector3;
}

export interface WeaponClashOptions {
  position: Vec3Input;
  elementA?: VfxElementTheme;
  elementB?: VfxElementTheme;
  /** 0.2..4 — scales spark counts, fan speed and ring radius. Defaults to 1. */
  power?: number;
}

export interface GroundDustOptions {
  position: Vec3Input;
  /** Outward puff radius in world units (0.2..8, default 1.3). */
  radius?: number;
}

export interface BloodMistOptions {
  position: Vec3Input;
  /** 0.2..4 — scales droplet count and spray speed. Defaults to 1. */
  power?: number;
}

export interface BloodPoolOptions {
  /** World position on the sand. The pool renders just above this y. */
  position: Vec3Input;
  /** 0.2..4 — pool diameter in world units (default 1). */
  scale?: number;
}

export interface HoloGlyphPulseOptions {
  position: Vec3Input;
  /** Overrides the default cyan rune/ring tint. */
  color?: number;
}

export interface VfxManagerStats {
  activeCount: number;
  activeByType: Record<VfxKind, number>;
  /** Persistent blood decals (not part of activeCount / activeByType). */
  bloodPoolCount: number;
  disposedResources: number;
  isDisposed: boolean;
}

/** Persistent blood-pool decal (not an ActiveVfxEntry: it never expires). */
interface BloodPoolEntry {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  material: THREE.MeshBasicMaterial;
  texture: THREE.Texture | null;
}

interface ActiveVfxBase {
  kind: VfxKind;
  object: THREE.Object3D;
  elapsed: number;
  duration: number;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

interface SlashVfxEntry extends ActiveVfxBase {
  kind: 'slash';
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  baseYaw: number;
  baseScale: number;
  baseOpacity: number;
}

interface ProjectileVfxEntry extends ActiveVfxBase {
  kind: 'projectile';
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
  trailLine: THREE.Line;
  trailMat: THREE.LineBasicMaterial;
  trailPositions: Float32Array;
  trailAttr: THREE.BufferAttribute;
  fromX: number;
  fromY: number;
  fromZ: number;
  toX: number;
  toY: number;
  toZ: number;
  arcHeight: number;
  impactFired: boolean;
  spawnHitBurstOnImpact: boolean;
  element: VfxElementTheme;
  colorHex: number;
  onImpact?: () => void;
}

interface HitBurstVfxEntry extends ActiveVfxBase {
  kind: 'hitBurst';
  points: THREE.Points;
  material: THREE.PointsMaterial;
  posAttr: THREE.BufferAttribute;
  positions: Float32Array;
  velocities: Float32Array;
  count: number;
}

interface ShockwaveVfxEntry extends ActiveVfxBase {
  kind: 'shockwave';
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  maxScale: number;
}

interface CalloutVfxEntry extends ActiveVfxBase {
  kind: 'callout';
  sprite: THREE.Sprite;
  material: THREE.SpriteMaterial;
  startY: number;
  riseDistance: number;
}

interface SparkParticleEntry extends ActiveVfxBase {
  kind: 'clashSparks';
  group: THREE.Group;
  points: THREE.Points;
  pointsMat: THREE.PointsMaterial;
  posAttr: THREE.BufferAttribute;
  positions: Float32Array;
  velocities: Float32Array;
  count: number;
  gravity: number;
  drag: number;
  flashSprite: THREE.Sprite | null;
  flashMat: THREE.SpriteMaterial | null;
  flashScale: number;
}

interface SoftParticleEntry extends ActiveVfxBase {
  kind: 'groundDust' | 'bloodMist';
  points: THREE.Points;
  pointsMat: THREE.PointsMaterial;
  posAttr: THREE.BufferAttribute;
  positions: Float32Array;
  velocities: Float32Array;
  count: number;
  gravity: number;
  drag: number;
  baseSize: number;
  sizeGrowth: number;
  startOpacity: number;
  fadePower: number;
  floorY: number;
}

interface HoloGlyphVfxEntry extends ActiveVfxBase {
  kind: 'holoGlyph';
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  ringMaxScale: number;
  glyphMesh: THREE.Mesh;
  glyphMat: THREE.MeshBasicMaterial;
  glyphMaxScale: number;
}

type ActiveVfxEntry =
  | SlashVfxEntry
  | ProjectileVfxEntry
  | HitBurstVfxEntry
  | ShockwaveVfxEntry
  | CalloutVfxEntry
  | SparkParticleEntry
  | SoftParticleEntry
  | HoloGlyphVfxEntry;

interface SparkBurstParams {
  position: THREE.Vector3;
  colorA: number;
  /** Negative disables the second colour (single-tone burst). */
  colorB: number;
  count: number;
  speed: number;
  duration: number;
  gravity: number;
  size: number;
  /** Flat, horizontal-biased fan instead of a full sphere burst. */
  fan: boolean;
  direction?: THREE.Vector3;
  /** <= 0 skips the impact flash sprite. */
  flashScale: number;
  flashColor: number;
}

function finiteOr(val: number | undefined, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function clampOr(
  val: number | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  return Math.min(max, Math.max(min, finiteOr(val, fallback)));
}

function clampCount(count: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(count)));
}

function assignVec3(target: THREE.Vector3, input: Vec3Input): THREE.Vector3 {
  const x = input instanceof THREE.Vector3 ? input.x : input[0];
  const y = input instanceof THREE.Vector3 ? input.y : input[1];
  const z = input instanceof THREE.Vector3 ? input.z : input[2];
  return target.set(
    Number.isFinite(x) ? x : 0,
    Number.isFinite(y) ? y : 0,
    Number.isFinite(z) ? z : 0,
  );
}

function buildCanvasCalloutTexture(
  text: string,
  colorHex: string,
): THREE.Texture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(11, 14, 21, 0.84)';
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 3;

  const x = 10;
  const y = 8;
  const w = canvas.width - 20;
  const h = canvas.height - 16;
  const r = 12;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = 'bold 26px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colorHex;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1, w - 16);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function seededUnit(seed: number): () => number {
  let state = (Math.floor(Number.isFinite(seed) ? seed : 0) >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Deterministic blood-splat alpha texture for one persistent pool. Returns
 * null outside a DOM or when the 2D context throws/returns null so the pool
 * falls back to a flat dark-red irregular disc.
 */
function buildBloodPoolTexture(variant: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const rand = seededUnit(variant * 7919 + 0x51a7);
    ctx.clearRect(0, 0, 128, 128);

    // Central pool: layered radial blotches, never pure red (reads as blood
    // on sun-baked sand rather than neon).
    const cx = 60 + rand() * 8;
    const cy = 62 + rand() * 6;
    const mainR = 30 + rand() * 10;
    const core = ctx.createRadialGradient(cx, cy, 2, cx, cy, mainR);
    core.addColorStop(0, 'rgba(104, 12, 22, 0.96)');
    core.addColorStop(0.55, 'rgba(88, 10, 19, 0.9)');
    core.addColorStop(0.86, 'rgba(72, 8, 15, 0.55)');
    core.addColorStop(1, 'rgba(60, 6, 13, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.ellipse(cx, cy, mainR * (0.92 + rand() * 0.2), mainR * (0.8 + rand() * 0.2), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    // Satellite spatters and a few darker pooled centres.
    const satellites = 5 + Math.floor(rand() * 5);
    for (let i = 0; i < satellites; i += 1) {
      const angle = rand() * Math.PI * 2;
      const dist = mainR * (0.55 + rand() * 0.95);
      const radius = 2 + rand() * (4 + mainR * 0.16);
      const sx = cx + Math.cos(angle) * dist;
      const sy = cy + Math.sin(angle) * dist;
      const blot = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
      blot.addColorStop(0, 'rgba(96, 11, 20, 0.92)');
      blot.addColorStop(0.7, 'rgba(78, 8, 16, 0.8)');
      blot.addColorStop(1, 'rgba(64, 6, 13, 0)');
      ctx.fillStyle = blot;
      ctx.beginPath();
      ctx.ellipse(sx, sy, radius * (0.8 + rand() * 0.5), radius * (0.65 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  } catch {
    return null;
  }
}

function buildSoftPuffTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.42, 'rgba(255, 255, 255, 0.55)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function buildRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = 64;
  const cy = 64;
  const outer = 54;
  const inner = 30;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 4;

  // Hex seal
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * outer;
    const y = cy + Math.sin(angle) * outer;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  // Interlocking triangle rune
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * inner;
    const y = cy + Math.sin(angle) * inner;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  // Radial tick marks
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * (outer + 1), cy + Math.sin(angle) * (outer + 1));
    ctx.lineTo(cx + Math.cos(angle) * (outer + 6), cy + Math.sin(angle) * (outer + 6));
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export class CombatVfxManager {
  private readonly scene: THREE.Scene;
  private readonly maxActive: number;
  private readonly options: CombatVfxManagerOptions;

  // Shared immutable geometries disposed once in manager.dispose()
  private readonly slashGeo: THREE.TorusGeometry;
  private readonly projectileCoreGeo: THREE.OctahedronGeometry;
  private readonly shockwaveGeo: THREE.RingGeometry;
  private readonly thinRingGeo: THREE.RingGeometry;
  private readonly glyphPlaneGeo: THREE.PlaneGeometry;
  // Shared soft-particle textures (impact flash, dust puff, holo rune). Null when headless.
  private readonly softPuffTexture: THREE.Texture | null;
  private readonly runeTexture: THREE.Texture | null;
  /** Woodcut sprite maps replacing the canvas puffs once loaded; null falls back. */
  private castDustTexture: THREE.Texture | null = null;
  private castBloodTexture: THREE.Texture | null = null;
  private castSlashTexture: THREE.Texture | null = null;
  private castSlashGeometry: THREE.PlaneGeometry | null = null;

  private readonly activeEffects: ActiveVfxEntry[] = [];
  private readonly trackedGeometries = new Set<THREE.BufferGeometry>();
  private readonly trackedMaterials = new Set<THREE.Material>();
  private readonly trackedTextures = new Set<THREE.Texture>();
  private readonly bloodPools: BloodPoolEntry[] = [];
  private bloodPoolSequence = 0;

  // Pre-allocated scratch vectors & pending impact buffer (zero per-frame heap allocations)
  private readonly scratchVecA = new THREE.Vector3();
  private readonly scratchVecB = new THREE.Vector3();
  private readonly scratchColor = new THREE.Color();
  private readonly scratchColor2 = new THREE.Color();
  private readonly pendingImpacts: Array<{
    onImpact?: () => void;
    spawnBurst: boolean;
    x: number;
    y: number;
    z: number;
    element: VfxElementTheme;
    colorHex: number;
  }> = [];
  private pendingImpactCount = 0;

  private disposedResources = 0;
  private disposed = false;

  constructor(scene: THREE.Scene, options: CombatVfxManagerOptions = {}) {
    this.scene = scene;
    this.maxActive = Math.min(
      512,
      Math.max(1, Math.floor(finiteOr(options.maxActive, 48))),
    );
    this.options = options;

    // Verdict slash: a thin tapered crescent, not a thick glowing hula-hoop.
    // The shared torus carries a vertex-colour ramp along its arc so both tips
    // fade to nothing while the belly of the arc stays bright (additive RGB).
    this.slashGeo = new THREE.TorusGeometry(0.62, 0.022, 10, 48, Math.PI * 0.72);
    const slashUv = this.slashGeo.getAttribute('uv');
    const slashTaper = new Float32Array(slashUv.count * 3);
    for (let i = 0; i < slashUv.count; i++) {
      const u = Math.min(1, Math.max(0, slashUv.getX(i)));
      const ramp = Math.pow(Math.sin(Math.PI * u), 0.65);
      slashTaper[i * 3] = ramp;
      slashTaper[i * 3 + 1] = ramp;
      slashTaper[i * 3 + 2] = ramp;
    }
    this.slashGeo.setAttribute('color', new THREE.BufferAttribute(slashTaper, 3));
    this.projectileCoreGeo = new THREE.OctahedronGeometry(0.14, 0);
    this.shockwaveGeo = new THREE.RingGeometry(0.46, 0.52, 40);
    this.thinRingGeo = new THREE.RingGeometry(0.86, 1, 40);
    this.glyphPlaneGeo = new THREE.PlaneGeometry(1, 1);
    this.softPuffTexture = buildSoftPuffTexture();
    this.runeTexture = buildRuneTexture();
    this.requestCastSpriteTextures();
  }

  /**
   * Load the optional immersive-cast woodcut sprites. Failure (or a headless
   * node document) silently keeps the procedural canvas textures.
   */
  private requestCastSpriteTextures(): void {
    if (typeof document === 'undefined' || typeof Image === 'undefined') return;
    if (typeof document.createElementNS !== 'function') return;
    const loader = new THREE.TextureLoader();
    const request = (file: string, accept: (texture: THREE.Texture) => void) => {
      try {
        loader.load(
          CAST_VFX_SPRITE_BASE + file,
          (texture) => {
            if (this.disposed) {
              texture.dispose();
              return;
            }
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.wrapS = THREE.ClampToEdgeWrapping;
            texture.wrapT = THREE.ClampToEdgeWrapping;
            accept(texture);
          },
          undefined,
          () => {
            // Keep the canvas fallback.
          },
        );
      } catch {
        // Keep the canvas fallback.
      }
    };
    request('vfx_dust_256.png', (texture) => {
      this.castDustTexture = texture;
    });
    request('vfx_blood_mist_256.png', (texture) => {
      this.castBloodTexture = texture;
    });
    request('vfx_slash_512.png', (texture) => {
      this.castSlashTexture = texture;
      this.castSlashGeometry = new THREE.PlaneGeometry(
        CAST_SLASH_SPRITE_SIZE,
        CAST_SLASH_SPRITE_SIZE,
      );
    });
  }

  private resolveColor(element?: VfxElementTheme, color?: number): number {
    if (typeof color === 'number' && Number.isFinite(color)) return color;
    return VFX_ELEMENT_COLORS[element ?? 'imperial'];
  }

  private disposeEntry(entry: ActiveVfxEntry): void {
    this.scene.remove(entry.object);
    for (let i = 0; i < entry.geometries.length; i++) {
      const geo = entry.geometries[i];
      this.trackedGeometries.delete(geo);
      geo.dispose();
      this.disposedResources++;
    }
    for (let i = 0; i < entry.materials.length; i++) {
      const mat = entry.materials[i];
      this.trackedMaterials.delete(mat);
      mat.dispose();
      this.disposedResources++;
    }
    for (let i = 0; i < entry.textures.length; i++) {
      const tex = entry.textures[i];
      this.trackedTextures.delete(tex);
      tex.dispose();
      this.disposedResources++;
    }
  }

  private registerEntry(entry: ActiveVfxEntry): void {
    while (this.activeEffects.length >= this.maxActive) {
      const oldest = this.activeEffects.shift();
      if (oldest) this.disposeEntry(oldest);
    }
    for (let i = 0; i < entry.geometries.length; i++) {
      this.trackedGeometries.add(entry.geometries[i]);
    }
    for (let i = 0; i < entry.materials.length; i++) {
      this.trackedMaterials.add(entry.materials[i]);
    }
    for (let i = 0; i < entry.textures.length; i++) {
      this.trackedTextures.add(entry.textures[i]);
    }
    this.activeEffects.push(entry);
    this.scene.add(entry.object);
  }

  private disposeBloodPool(pool: BloodPoolEntry): void {
    this.scene.remove(pool.mesh);
    pool.geometry.dispose();
    this.disposedResources++;
    pool.material.dispose();
    this.disposedResources++;
    if (pool.texture) {
      pool.texture.dispose();
      this.disposedResources++;
    }
  }

  /**
   * Persistent flat blood decal on the sand. Pools are kept in their own
   * 28-entry ring (oldest recycled first) and are untouched by the timed-VFX
   * cap and update loop. Deterministic per-spawn-index shape/rotation/texture
   * variation keeps repeated pools from reading as identical stamps.
   */
  spawnBloodPool(opts: BloodPoolOptions): void {
    if (this.disposed) return;
    const position = assignVec3(this.scratchVecA, opts.position);
    // t54: the ring holds more decals and each reads a third larger, so the
    // sand keeps a record of the bout.
    const scale = clampOr(opts.scale, 1, 0.2, 4) * 1.35;

    while (this.bloodPools.length >= BLOOD_POOL_MAX_COUNT) {
      const oldest = this.bloodPools.shift();
      if (oldest) this.disposeBloodPool(oldest);
    }

    const index = this.bloodPoolSequence++;
    const rand = seededUnit(index * 2654435761 + 0x9e3779b9);

    const geometry = new THREE.CircleGeometry(0.5, 18);
    // Irregular outline: deterministic harmonic distortion by pool index.
    const phaseA = rand() * Math.PI * 2;
    const phaseB = rand() * Math.PI * 2;
    const phaseC = rand() * Math.PI * 2;
    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 1; i < posAttr.count; i += 1) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const angle = Math.atan2(y, x);
      const radiusScale =
        1 +
        Math.sin(angle * 3 + phaseA) * 0.16 +
        Math.sin(angle * 5 + phaseB) * 0.09 +
        Math.sin(angle * 7 + phaseC) * 0.045;
      posAttr.setXY(i, x * radiusScale, y * radiusScale);
    }
    posAttr.needsUpdate = true;
    geometry.computeBoundingSphere();

    const texture = buildBloodPoolTexture(index);
    const material = new THREE.MeshBasicMaterial({
      color: texture ? 0xffffff : BLOOD_POOL_FALLBACK_COLOR,
      map: texture,
      transparent: true,
      opacity: 0.9,
      blending: THREE.NormalBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'vfx_blood_pool';
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = rand() * Math.PI * 2;
    mesh.position.set(
      position.x,
      position.y + 0.02 + (index % 4) * 0.0008,
      position.z,
    );
    const stretch = 0.86 + rand() * 0.28;
    mesh.scale.set(scale * stretch, scale * (1.9 - stretch), 1);
    mesh.renderOrder = 2;
    this.scene.add(mesh);

    this.bloodPools.push({ mesh, geometry, material, texture });
  }

  /** Number of live persistent blood pools (capped at 28). */
  getBloodPoolCount(): number {
    return this.bloodPools.length;
  }

  spawnSlashArc(opts: SlashArcOptions): void {
    if (this.disposed) return;
    const color = this.resolveColor(opts.element, opts.color);
    const baseScale = Math.min(10, Math.max(0.2, finiteOr(opts.scale, 1.0)));
    const baseYaw = finiteOr(opts.directionYaw, 0);
    const duration = Math.min(30, Math.max(0.05, finiteOr(opts.duration, 0.32)));
    const baseOpacity = 0.42;
    // Once loaded, the woodcut crescent is a 1.44 m additive quad tinted by the
    // element colour. The vertex-coloured torus remains the fallback.
    const slashSprite = this.castSlashTexture;
    const slashSpriteGeo = this.castSlashGeometry;

    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: baseOpacity,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      map: slashSprite,
      vertexColors: !slashSprite,
    });

    const mesh = new THREE.Mesh(
      slashSprite && slashSpriteGeo ? slashSpriteGeo : this.slashGeo,
      material,
    );
    mesh.name = 'vfx_slash_arc';
    assignVec3(mesh.position, opts.origin);
    mesh.rotation.set(Math.PI * 0.42, baseYaw - 0.9, 0.25);
    mesh.scale.setScalar(baseScale);

    this.registerEntry({
      kind: 'slash',
      object: mesh,
      elapsed: 0,
      duration,
      geometries: [],
      materials: [material],
      textures: [],
      mesh,
      material,
      baseYaw,
      baseScale,
      baseOpacity,
    });
  }

  spawnProjectile(opts: ProjectileOptions): void {
    if (this.disposed) return;
    const element = opts.element ?? 'volt';
    const color = this.resolveColor(element, opts.color);
    const from = assignVec3(this.scratchVecA, opts.from);
    const to = assignVec3(this.scratchVecB, opts.to);
    const dist = from.distanceTo(to);
    const speed = Math.min(200, Math.max(0.5, finiteOr(opts.speed, 14)));
    const autoDuration = Math.min(30, Math.max(0.14, dist / speed));
    const duration = Math.min(
      30,
      Math.max(0.06, finiteOr(opts.duration, autoDuration)),
    );
    const arcHeight = Math.min(20, Math.max(-20, finiteOr(opts.arcHeight, 0.35)));

    const group = new THREE.Group();
    group.name = 'vfx_projectile';
    group.position.copy(from);

    const coreMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(this.projectileCoreGeo, coreMat);
    group.add(coreMesh);

    const trailPositions = new Float32Array(6 * 3);
    for (let i = 0; i < 6; i++) {
      trailPositions[i * 3] = from.x;
      trailPositions[i * 3 + 1] = from.y;
      trailPositions[i * 3 + 2] = from.z;
    }
    const trailGeo = new THREE.BufferGeometry();
    const trailAttr = new THREE.BufferAttribute(trailPositions, 3);
    trailGeo.setAttribute('position', trailAttr);

    const trailMat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    // Keep trail in world space inside group by offsetting group or keeping group at origin:
    // Simpler: move coreMesh inside group while group stays at (0,0,0), so trailLine uses world coords directly!
    group.position.set(0, 0, 0);
    coreMesh.position.copy(from);
    group.add(trailLine);

    this.registerEntry({
      kind: 'projectile',
      object: group,
      elapsed: 0,
      duration,
      geometries: [trailGeo],
      materials: [coreMat, trailMat],
      textures: [],
      group,
      coreMesh,
      coreMat,
      trailLine,
      trailMat,
      trailPositions,
      trailAttr,
      fromX: from.x,
      fromY: from.y,
      fromZ: from.z,
      toX: to.x,
      toY: to.y,
      toZ: to.z,
      arcHeight,
      impactFired: false,
      spawnHitBurstOnImpact: Boolean(opts.spawnHitBurstOnImpact),
      element,
      colorHex: color,
      onImpact: opts.onImpact,
    });
  }

  spawnHitBurst(opts: HitBurstOptions): void {
    if (this.disposed) return;
    const color = this.resolveColor(opts.element, opts.color);
    const count = Math.max(
      4,
      Math.min(64, Math.floor(finiteOr(opts.count, 18))),
    );
    const speed = Math.min(100, Math.max(0.2, finiteOr(opts.speed, 3.4)));
    const duration = Math.min(30, Math.max(0.05, finiteOr(opts.duration, 0.45)));
    const origin = assignVec3(this.scratchVecA, opts.position);

    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      positions[idx] = origin.x;
      positions[idx + 1] = origin.y;
      positions[idx + 2] = origin.z;

      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.37;
      const elev = 0.25 + ((i * 7) % 10) * 0.085;
      const spd = speed * (0.55 + ((i * 13) % 10) * 0.06);
      velocities[idx] = Math.cos(angle) * spd;
      velocities[idx + 1] = elev * spd;
      velocities[idx + 2] = Math.sin(angle) * spd;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);

    const material = new THREE.PointsMaterial({
      color,
      size: 0.10,
      map: this.softPuffTexture,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geo, material);
    points.name = 'vfx_hit_burst';

    this.registerEntry({
      kind: 'hitBurst',
      object: points,
      elapsed: 0,
      duration,
      geometries: [geo],
      materials: [material],
      textures: [],
      points,
      material,
      posAttr,
      positions,
      velocities,
      count,
    });
  }

  spawnShockwaveRing(opts: ShockwaveRingOptions): void {
    if (this.disposed) return;
    const color = this.resolveColor(opts.element, opts.color);
    const maxRadius = Math.min(
      50,
      Math.max(0.4, finiteOr(opts.maxRadius, 2.2)),
    );
    const duration = Math.min(30, Math.max(0.05, finiteOr(opts.duration, 0.48)));

    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(this.shockwaveGeo, material);
    mesh.name = 'vfx_shockwave_ring';
    assignVec3(mesh.position, opts.position);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.setScalar(0.5);

    this.registerEntry({
      kind: 'shockwave',
      object: mesh,
      elapsed: 0,
      duration,
      geometries: [],
      materials: [material],
      textures: [],
      mesh,
      material,
      maxScale: maxRadius / 0.52,
    });
  }

  spawnClashSparks(opts: ClashSparksOptions): void {
    if (this.disposed) return;
    const power = clampOr(opts.power, 1, 0.2, 4);
    const color = this.resolveColor(opts.element, undefined);
    const count = clampCount(
      8 + 6 * power,
      CLASH_SPARK_MIN_COUNT,
      CLASH_SPARK_MAX_COUNT,
    );
    const position = assignVec3(this.scratchVecA, opts.position);

    this.emitSparkBurst({
      position,
      colorA: color,
      colorB: -1,
      count,
      speed: 2.4 + 2.6 * power,
      duration: clampOr(0.35 + 0.1 * power, 0.5, 0.35, 0.7),
      gravity: 6.5,
      size: 0.2 + 0.05 * power,
      fan: false,
      direction: opts.direction,
      flashScale: 0.75 + 0.3 * power,
      flashColor: color,
    });
  }

  spawnWeaponClash(opts: WeaponClashOptions): void {
    if (this.disposed) return;
    const power = clampOr(opts.power, 1, 0.2, 4);
    const colorA = VFX_ELEMENT_COLORS[opts.elementA ?? 'physical'];
    const colorB = VFX_ELEMENT_COLORS[opts.elementB ?? 'volt'];
    const position = assignVec3(this.scratchVecA, opts.position);

    // One interleaved two-tone spark buffer + one thin horizontal fan buffer,
    // both produced by the shared spark primitive (no duplicate buffer code).
    this.emitSparkBurst({
      position,
      colorA,
      colorB,
      count: clampCount(
        12 + 7 * power,
        CLASH_CORE_MIN_COUNT,
        CLASH_CORE_MAX_COUNT,
      ),
      speed: 3.2 + 2.8 * power,
      duration: clampOr(0.4 + 0.08 * power, 0.5, 0.4, 0.7),
      gravity: 5.8,
      size: 0.22 + 0.04 * power,
      fan: false,
      flashScale: 0.9 + 0.35 * power,
      flashColor: colorA,
    });

    this.emitSparkBurst({
      position,
      colorA,
      colorB,
      count: clampCount(
        6 + 4 * power,
        CLASH_FAN_MIN_COUNT,
        CLASH_FAN_MAX_COUNT,
      ),
      speed: 4.4 + 2.2 * power,
      duration: clampOr(0.28 + 0.05 * power, 0.35, 0.28, 0.5),
      gravity: 3.2,
      size: 0.16,
      fan: true,
      flashScale: 0,
      flashColor: colorB,
    });

    this.spawnShockwaveRing({
      position,
      color: colorB,
      maxRadius: 0.8 + 0.7 * power,
      duration: clampOr(0.3 + 0.05 * power, 0.35, 0.3, 0.5),
    });
  }

  spawnGroundDust(opts: GroundDustOptions): void {
    if (this.disposed) return;
    const radius = clampOr(opts.radius, 1.3, 0.2, 8);
    const count = clampCount(
      5 + radius * 2.5,
      DUST_MIN_COUNT,
      DUST_MAX_COUNT,
    );
    const position = assignVec3(this.scratchVecA, opts.position);
    const ox = position.x;
    const oy = position.y;
    const oz = position.z;

    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const spread = 0.9 + radius * 0.55;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.42;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const offset = radius * (0.12 + Math.random() * 0.2);
      positions[idx] = ox + cos * offset;
      positions[idx + 1] = oy + 0.05 + Math.random() * 0.12;
      positions[idx + 2] = oz + sin * offset;

      const spd = spread * (0.6 + Math.random() * 0.6);
      velocities[idx] = cos * spd;
      velocities[idx + 1] = 0.35 + Math.random() * 0.45;
      velocities[idx + 2] = sin * spd;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);

    const dustSprite = this.castDustTexture;
    const dustPeakOpacity = dustSprite ? CAST_DUST_SPRITE_OPACITY : 0.5;
    const material = new THREE.PointsMaterial({
      color: DUST_COLOR,
      size: 0.45 + radius * 0.15,
      map: dustSprite ?? this.softPuffTexture,
      transparent: true,
      opacity: dustPeakOpacity,
      blending: THREE.NormalBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geo, material);
    points.name = 'vfx_ground_dust';

    this.registerEntry({
      kind: 'groundDust',
      object: points,
      elapsed: 0,
      duration: 0.9,
      geometries: [geo],
      materials: [material],
      textures: [],
      points,
      pointsMat: material,
      posAttr,
      positions,
      velocities,
      count,
      gravity: 0.6,
      drag: 1.4,
      baseSize: 0.45 + radius * 0.15,
      sizeGrowth: 1.8,
      startOpacity: dustPeakOpacity,
      fadePower: 1.6,
      floorY: oy + 0.02,
    });
  }

  spawnBloodMist(opts: BloodMistOptions): void {
    if (this.disposed) return;
    const power = clampOr(opts.power, 1, 0.2, 4);
    const count = clampCount(
      8 + 8 * power,
      BLOOD_MIN_COUNT,
      BLOOD_MAX_COUNT,
    );
    const position = assignVec3(this.scratchVecA, opts.position);
    const ox = position.x;
    const oy = position.y;
    const oz = position.z;

    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const speed = 1.6 + 1.2 * power;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const angle = Math.random() * Math.PI * 2;
      const elev = 0.2 + Math.random() * 0.9;
      const spd = speed * (0.5 + Math.random() * 0.7);
      positions[idx] = ox;
      positions[idx + 1] = oy;
      positions[idx + 2] = oz;
      velocities[idx] = Math.cos(angle) * spd;
      velocities[idx + 1] = elev * spd;
      velocities[idx + 2] = Math.sin(angle) * spd;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);

    const bloodSprite = this.castBloodTexture;
    const material = new THREE.PointsMaterial({
      color: bloodSprite ? CAST_BLOOD_SPRITE_TINT : BLOOD_COLOR,
      size: 0.16 + 0.025 * power,
      map: bloodSprite ?? this.softPuffTexture,
      transparent: true,
      opacity: 0.78,
      blending: THREE.NormalBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geo, material);
    points.name = 'vfx_blood_mist';

    this.registerEntry({
      kind: 'bloodMist',
      object: points,
      elapsed: 0,
      // t54: the mist hangs longer and spreads wider so blows read from the stands.
      duration: clampOr(0.62 + 0.16 * power, 0.85, 0.62, 1.1),
      geometries: [geo],
      materials: [material],
      textures: [],
      points,
      pointsMat: material,
      posAttr,
      positions,
      velocities,
      count,
      gravity: 7.5,
      drag: 0.35,
      baseSize: 0.16 + 0.025 * power,
      sizeGrowth: 0.7,
      startOpacity: 0.78,
      fadePower: 1.2,
      floorY: -1e9,
    });
  }

  spawnHoloGlyphPulse(opts: HoloGlyphPulseOptions): void {
    if (this.disposed) return;
    const color = this.resolveColor('volt', opts.color);
    const duration = 0.6;
    const position = assignVec3(this.scratchVecA, opts.position);

    const ringMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(this.thinRingGeo, ringMat);
    ringMesh.name = 'vfx_holo_glyph_ring';
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(position.x, position.y + 0.02, position.z);
    ringMesh.scale.setScalar(0.4);

    const glyphMat = new THREE.MeshBasicMaterial({
      color,
      map: this.runeTexture,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const glyphMesh = new THREE.Mesh(this.glyphPlaneGeo, glyphMat);
    glyphMesh.name = 'vfx_holo_glyph_rune';
    glyphMesh.rotation.x = -Math.PI / 2;
    glyphMesh.rotation.z = Math.random() * Math.PI * 2;
    glyphMesh.position.set(position.x, position.y + 0.03, position.z);
    glyphMesh.scale.setScalar(0.6);

    const group = new THREE.Group();
    group.name = 'vfx_holo_glyph_pulse';
    group.add(ringMesh);
    group.add(glyphMesh);

    this.registerEntry({
      kind: 'holoGlyph',
      object: group,
      elapsed: 0,
      duration,
      geometries: [],
      materials: [ringMat, glyphMat],
      textures: [],
      ringMesh,
      ringMat,
      ringMaxScale: 1.7,
      glyphMesh,
      glyphMat,
      glyphMaxScale: 1.5,
    });
  }

  private emitSparkBurst(params: SparkBurstParams): void {
    const duration = Math.min(30, Math.max(0.05, params.duration));
    const count = Math.max(1, Math.floor(params.count));
    const ox = Number.isFinite(params.position.x) ? params.position.x : 0;
    const oy = Number.isFinite(params.position.y) ? params.position.y : 0;
    const oz = Number.isFinite(params.position.z) ? params.position.z : 0;
    const speed = Math.max(0.05, params.speed);
    const gravity = Number.isFinite(params.gravity) ? params.gravity : 6;
    const size = Math.max(0.02, params.size);
    const direction = params.direction;

    let dirX = 0;
    let dirY = 0;
    let dirZ = 0;
    let hasDirection = false;
    let baseAngle = 0;
    if (direction) {
      const len = Math.hypot(direction.x, direction.y, direction.z);
      if (len > 1e-4) {
        dirX = direction.x / len;
        dirY = direction.y / len;
        dirZ = direction.z / len;
        hasDirection = true;
        baseAngle = Math.atan2(dirZ, dirX);
      }
    }

    const twoTone = params.colorB >= 0 && params.colorB !== params.colorA;
    this.scratchColor.setHex(params.colorA);
    const ar = this.scratchColor.r;
    const ag = this.scratchColor.g;
    const ab = this.scratchColor.b;
    let br = ar;
    let bg = ag;
    let bb = ab;
    if (twoTone) {
      this.scratchColor2.setHex(params.colorB);
      br = this.scratchColor2.r;
      bg = this.scratchColor2.g;
      bb = this.scratchColor2.b;
    }

    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      positions[idx] = ox;
      positions[idx + 1] = oy;
      positions[idx + 2] = oz;

      const angle = params.fan
        ? baseAngle + (Math.random() - 0.5) * 1.9
        : Math.random() * Math.PI * 2;
      const elev = params.fan
        ? 0.02 + Math.random() * 0.12
        : 0.15 + Math.random() * 0.85;
      const spd = speed * (0.45 + Math.random() * 0.75);

      let vx = Math.cos(angle) * spd;
      let vy = elev * spd;
      let vz = Math.sin(angle) * spd;
      if (hasDirection) {
        vx += dirX * speed * 0.85;
        vy += dirY * speed * 0.85;
        vz += dirZ * speed * 0.85;
      }
      velocities[idx] = vx;
      velocities[idx + 1] = vy;
      velocities[idx + 2] = vz;

      const useB = twoTone && i % 2 === 1;
      colors[idx] = useB ? br : ar;
      colors[idx + 1] = useB ? bg : ag;
      colors[idx + 2] = useB ? bb : ab;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pointsMat = new THREE.PointsMaterial({
      size,
      map: this.softPuffTexture,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexColors: true,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geo, pointsMat);
    points.name = 'vfx_clash_sparks';

    const group = new THREE.Group();
    group.name = 'vfx_clash_spark_burst';
    group.add(points);

    let flashSprite: THREE.Sprite | null = null;
    let flashMat: THREE.SpriteMaterial | null = null;
    const flashScale = Math.max(0, params.flashScale);
    if (flashScale > 0) {
      flashMat = new THREE.SpriteMaterial({
        map: this.softPuffTexture,
        color: params.flashColor,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      flashSprite = new THREE.Sprite(flashMat);
      flashSprite.name = 'vfx_clash_flash';
      flashSprite.position.set(ox, oy, oz);
      flashSprite.scale.set(flashScale, flashScale, 1);
      group.add(flashSprite);
    }

    this.registerEntry({
      kind: 'clashSparks',
      object: group,
      elapsed: 0,
      duration,
      geometries: [geo],
      materials: flashMat ? [pointsMat, flashMat] : [pointsMat],
      textures: [],
      group,
      points,
      pointsMat,
      posAttr,
      positions,
      velocities,
      count,
      gravity,
      drag: 0.6,
      flashSprite,
      flashMat,
      flashScale,
    });
  }

  spawnFloatingCallout(opts: FloatingCalloutOptions): void {
    if (this.disposed) return;
    const colorHex = opts.color ?? '#F5DBA0';
    const duration = Math.min(30, Math.max(0.1, finiteOr(opts.duration, 0.9)));
    const riseDistance = Math.min(
      20,
      Math.max(-20, finiteOr(opts.riseDistance, 0.85)),
    );
    const scale = Math.min(10, Math.max(0.2, finiteOr(opts.scale, 1.0)));
    const pos = assignVec3(this.scratchVecA, opts.position);

    const texture =
      this.options.createCalloutTexture?.(opts.text, colorHex) ??
      buildCanvasCalloutTexture(opts.text, colorHex);

    this.scratchColor.set(colorHex);
    const material = new THREE.SpriteMaterial({
      map: texture ?? null,
      color: texture ? 0xffffff : this.scratchColor.getHex(),
      transparent: true,
      opacity: 1.0,
      depthWrite: false,
      depthTest: false,
    });

    const sprite = new THREE.Sprite(material);
    sprite.name = 'vfx_floating_callout';
    sprite.position.copy(pos);
    sprite.scale.set(1.65 * scale, 0.44 * scale, 1);
    sprite.renderOrder = 12;

    this.registerEntry({
      kind: 'callout',
      object: sprite,
      elapsed: 0,
      duration,
      geometries: [],
      materials: [material],
      textures: texture ? [texture] : [],
      sprite,
      material,
      startY: pos.y,
      riseDistance,
    });
  }

  private queueImpact(
    onImpact: (() => void) | undefined,
    spawnBurst: boolean,
    x: number,
    y: number,
    z: number,
    element: VfxElementTheme,
    colorHex: number,
  ): void {
    const idx = this.pendingImpactCount++;
    if (idx < this.pendingImpacts.length) {
      const slot = this.pendingImpacts[idx];
      slot.onImpact = onImpact;
      slot.spawnBurst = spawnBurst;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.element = element;
      slot.colorHex = colorHex;
    } else {
      this.pendingImpacts.push({
        onImpact,
        spawnBurst,
        x,
        y,
        z,
        element,
        colorHex,
      });
    }
  }

  update(dt: number, reducedMotion = false): void {
    if (this.disposed) return;
    const clampedDt = Math.min(0.05, Math.max(0, Number.isFinite(dt) ? dt : 0));
    const motionAmp = reducedMotion ? 0.5 : 1.0;
    this.pendingImpactCount = 0;

    for (let i = this.activeEffects.length - 1; i >= 0; i--) {
      const entry = this.activeEffects[i];
      entry.elapsed += clampedDt;
      const p = Math.min(1, entry.elapsed / Math.max(0.001, entry.duration));

      if (entry.kind === 'slash') {
        entry.mesh.rotation.y =
          entry.baseYaw + (-0.9 + 1.8 * p) * motionAmp;
        entry.mesh.scale.setScalar(entry.baseScale * (0.85 + 0.22 * p));
        entry.material.opacity = Math.max(
          0,
          entry.baseOpacity * Math.pow(1 - p, 1.6),
        );
      } else if (entry.kind === 'projectile') {
        const px =
          entry.fromX + (entry.toX - entry.fromX) * p;
        const py =
          entry.fromY +
          (entry.toY - entry.fromY) * p +
          Math.sin(p * Math.PI) * entry.arcHeight * motionAmp;
        const pz =
          entry.fromZ + (entry.toZ - entry.fromZ) * p;

        entry.coreMesh.position.set(px, py, pz);
        entry.coreMesh.rotation.y += clampedDt * 8 * motionAmp;
        entry.coreMesh.rotation.x += clampedDt * 5 * motionAmp;

        for (let k = 0; k < 6; k++) {
          const tailP = Math.max(0, p - (5 - k) * 0.045);
          const idx = k * 3;
          entry.trailPositions[idx] =
            entry.fromX + (entry.toX - entry.fromX) * tailP;
          entry.trailPositions[idx + 1] =
            entry.fromY +
            (entry.toY - entry.fromY) * tailP +
            Math.sin(tailP * Math.PI) * entry.arcHeight * motionAmp;
          entry.trailPositions[idx + 2] =
            entry.fromZ + (entry.toZ - entry.fromZ) * tailP;
        }
        entry.trailAttr.needsUpdate = true;

        if (p >= 1 && !entry.impactFired) {
          entry.impactFired = true;
          this.queueImpact(
            entry.onImpact,
            entry.spawnHitBurstOnImpact,
            entry.toX,
            entry.toY,
            entry.toZ,
            entry.element,
            entry.colorHex,
          );
        }
      } else if (entry.kind === 'hitBurst') {
        for (let k = 0; k < entry.count; k++) {
          const idx = k * 3;
          entry.velocities[idx + 1] -= 4.2 * clampedDt * motionAmp;
          entry.positions[idx] += entry.velocities[idx] * clampedDt * motionAmp;
          entry.positions[idx + 1] +=
            entry.velocities[idx + 1] * clampedDt * motionAmp;
          entry.positions[idx + 2] +=
            entry.velocities[idx + 2] * clampedDt * motionAmp;
        }
        entry.posAttr.needsUpdate = true;
        entry.material.opacity = Math.max(0, 1 - p);
      } else if (entry.kind === 'shockwave') {
        const s = 0.5 + (entry.maxScale - 0.5) * p;
        entry.mesh.scale.setScalar(s);
        entry.material.opacity = Math.max(0, 0.6 * Math.pow(1 - p, 1.8));
      } else if (entry.kind === 'callout') {
        const rise = entry.riseDistance * (reducedMotion ? 0.35 : 1.0);
        entry.sprite.position.y = entry.startY + rise * p;
        entry.material.opacity = Math.max(0, p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3);
      } else if (entry.kind === 'clashSparks') {
        const drag = 1 - Math.min(0.9, entry.drag * clampedDt);
        for (let k = 0; k < entry.count; k++) {
          const idx = k * 3;
          entry.velocities[idx] *= drag;
          entry.velocities[idx + 1] =
            (entry.velocities[idx + 1] - entry.gravity * clampedDt * motionAmp) *
            drag;
          entry.velocities[idx + 2] *= drag;
          entry.positions[idx] += entry.velocities[idx] * clampedDt * motionAmp;
          entry.positions[idx + 1] +=
            entry.velocities[idx + 1] * clampedDt * motionAmp;
          entry.positions[idx + 2] +=
            entry.velocities[idx + 2] * clampedDt * motionAmp;
        }
        entry.posAttr.needsUpdate = true;
        entry.pointsMat.opacity = Math.max(0, 1 - p);
        if (entry.flashSprite && entry.flashMat) {
          const flashP = Math.min(1, p * 2.4);
          const flashScale = entry.flashScale * (0.55 + 0.9 * flashP);
          entry.flashSprite.scale.set(flashScale, flashScale, 1);
          entry.flashMat.opacity = Math.max(
            0,
            0.95 * (1 - flashP) * (1 - flashP),
          );
        }
      } else if (entry.kind === 'groundDust' || entry.kind === 'bloodMist') {
        const drag = 1 - Math.min(0.9, entry.drag * clampedDt);
        for (let k = 0; k < entry.count; k++) {
          const idx = k * 3;
          entry.velocities[idx] *= drag;
          entry.velocities[idx + 1] =
            (entry.velocities[idx + 1] - entry.gravity * clampedDt) * drag;
          entry.velocities[idx + 2] *= drag;
          entry.positions[idx] += entry.velocities[idx] * clampedDt * motionAmp;
          entry.positions[idx + 1] +=
            entry.velocities[idx + 1] * clampedDt * motionAmp;
          entry.positions[idx + 2] +=
            entry.velocities[idx + 2] * clampedDt * motionAmp;
          if (entry.positions[idx + 1] < entry.floorY) {
            entry.positions[idx + 1] = entry.floorY;
            entry.velocities[idx + 1] = 0;
          }
        }
        entry.posAttr.needsUpdate = true;
        entry.pointsMat.size =
          entry.baseSize * (1 + entry.sizeGrowth * p);
        entry.pointsMat.opacity = Math.max(
          0,
          entry.startOpacity * Math.pow(1 - p, entry.fadePower),
        );
      } else if (entry.kind === 'holoGlyph') {
        const ringScale = 0.4 + (entry.ringMaxScale - 0.4) * p;
        entry.ringMesh.scale.setScalar(ringScale);
        entry.ringMat.opacity = Math.max(0, 0.9 * (1 - p));
        const glyphP = Math.min(1, p * 3);
        entry.glyphMesh.scale.setScalar(
          0.6 + (entry.glyphMaxScale - 0.6) * glyphP,
        );
        entry.glyphMesh.rotation.z += clampedDt * 0.8 * motionAmp;
        entry.glyphMat.opacity = Math.max(0, 0.85 * (1 - glyphP));
      }

      if (entry.elapsed >= entry.duration) {
        this.disposeEntry(entry);
        this.activeEffects.splice(i, 1);
      }
    }

    for (let i = 0; i < this.pendingImpactCount; i++) {
      const impact = this.pendingImpacts[i];
      impact.onImpact?.();
      if (impact.spawnBurst && !this.disposed) {
        this.scratchVecA.set(impact.x, impact.y, impact.z);
        this.spawnHitBurst({
          position: this.scratchVecA,
          element: impact.element,
          color: impact.colorHex,
        });
      }
      impact.onImpact = undefined;
    }
    this.pendingImpactCount = 0;
  }

  getActiveCount(): number {
    return this.activeEffects.length;
  }

  /** Retire transient hit rings, runes and callouts at once for a clean cinematic
   * cut. Persistent ground pools are decals and intentionally stay put. */
  clearTransient(): void {
    if (this.disposed) return;
    while (this.activeEffects.length > 0) {
      const entry = this.activeEffects.pop();
      if (entry) this.disposeEntry(entry);
    }
    for (let i = 0; i < this.pendingImpactCount; i++) {
      this.pendingImpacts[i].onImpact = undefined;
    }
    this.pendingImpactCount = 0;
  }

  getStats(): VfxManagerStats {
    const activeByType: Record<VfxKind, number> = {
      slash: 0,
      projectile: 0,
      hitBurst: 0,
      shockwave: 0,
      callout: 0,
      clashSparks: 0,
      groundDust: 0,
      bloodMist: 0,
      holoGlyph: 0,
    };
    for (let i = 0; i < this.activeEffects.length; i++) {
      activeByType[this.activeEffects[i].kind]++;
    }
    return {
      activeCount: this.activeEffects.length,
      activeByType,
      bloodPoolCount: this.bloodPools.length,
      disposedResources: this.disposedResources,
      isDisposed: this.disposed,
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    while (this.activeEffects.length > 0) {
      const entry = this.activeEffects.pop();
      if (entry) this.disposeEntry(entry);
    }

    while (this.bloodPools.length > 0) {
      const pool = this.bloodPools.pop();
      if (pool) this.disposeBloodPool(pool);
    }

    for (const geo of this.trackedGeometries) {
      geo.dispose();
      this.disposedResources++;
    }
    this.trackedGeometries.clear();

    for (const mat of this.trackedMaterials) {
      mat.dispose();
      this.disposedResources++;
    }
    this.trackedMaterials.clear();

    for (const tex of this.trackedTextures) {
      tex.dispose();
      this.disposedResources++;
    }
    this.trackedTextures.clear();

    this.slashGeo.dispose();
    this.projectileCoreGeo.dispose();
    this.shockwaveGeo.dispose();
    this.thinRingGeo.dispose();
    this.glyphPlaneGeo.dispose();
    this.disposedResources += 5;
    if (this.softPuffTexture) {
      this.softPuffTexture.dispose();
      this.disposedResources++;
    }
    if (this.runeTexture) {
      this.runeTexture.dispose();
      this.disposedResources++;
    }
    if (this.castSlashGeometry) {
      this.castSlashGeometry.dispose();
      this.disposedResources++;
      this.castSlashGeometry = null;
    }
    for (const spriteTexture of [
      this.castDustTexture,
      this.castBloodTexture,
      this.castSlashTexture,
    ]) {
      if (spriteTexture) {
        spriteTexture.dispose();
        this.disposedResources++;
      }
    }
    this.castDustTexture = null;
    this.castBloodTexture = null;
    this.castSlashTexture = null;
  }
}
