/**
 * Amphitheatrum Atlantidis — the enriched spectacle bowl.
 *
 * A self-contained Three.js builder for the arena set piece: a stepped cavea
 * wrapped by an arcaded outer wall, gothic cathedral cluster, giant gilded gate
 * columns, hanging banners and pennants, bronze braziers, a packed instanced
 * crowd and the cyan holographic ritual hovering over the sand.
 *
 * The sky carries the signature blood-red annular eclipse: a ~26 degree
 * elevation disc centred behind the main gate at (0, 23.8, -48.6), with a
 * 15-unit corona and an 11-unit disc. It is framed by the cinematic spectacle
 * camera (top edge ~42 degrees) and oscillates ±11 degrees around the -Z
 * azimuth on a ~5 minute period instead of orbiting out of frame.
 *
 * Usage (the integrator owns the scene lifecycle):
 *   const arena = buildArenaStadium(scene, { imperatorPresent, reducedMotion, lowFidelity });
 *   arena.update(dt, elapsed);
 *   arena.setCrowdFervor(0.8);
 *   arena.triggerVictoryPulse();
 *   arena.dispose();
 *
 * Everything is procedural: primitives plus small CanvasTextures (256px max),
 * shared materials and InstancedMesh for repeated detail. No React, no
 * post-processing, no external assets and no npm dependencies. The module has
 * no side effects at import time; canvas access is guarded inside the builder.
 */
import * as THREE from 'three';
import { buildArticulatedHumanoid } from './rigFactory';
import type { ArticulatedActorRig } from './rigFactory';
import { createActorAnimController } from './actorAnimator';
import type { ActorAnimController, AttackVariant } from './actorAnimator';

export type ImperatorReaction = 'approve' | 'rage' | 'awe';

/** Cheer is the broad victory ola; laugh is a choppier, bucking lap for mockery. */
export type CrowdWaveKind = 'cheer' | 'laugh';

/** Per-frame snapshot of the instanced crowd's current verdict reaction. */
export interface CrowdWaveState {
  kind: CrowdWaveKind;
  active: boolean;
  progress: number;
  /** Spectator bodies actually lifted by the wave this frame. */
  liftedSeats: number;
  /** Wave-driven raised arms this frame (before any victory-pulse roar). */
  raisedArms: number;
  /** Highest world-unit wave lift among the seats this frame. */
  peakLift: number;
}

/**
 * Shared camera anchors for the Wave 9 Imperator / Crowd presets and the
 * Imperial Box picture-in-picture inset. The UI imports these directly so the
 * full-stage Imperator shot and the inset always agree.
 */
export const ARENA_CAMERA_ANCHORS = {
  /**
   * Main-stage Imperator shot (Wave 10): a close hero framing from inside the
   * bowl, above the sand and clear of all set geometry. The Imperator and both
   * Praetorians fill ~28-32% of the frame height (up from ~19-21%) while the
   * box canopy and the far crowd tiers stay in frame.
   */
  imperator: {
    position: [0, 8.6, -3.6] as const,
    target: [0, 7.25, -14.0] as const,
    fov: 36,
  },
  /** Seat-level crowd view across the cavea toward the far tiers/box. */
  crowd: {
    position: [-11.5, 10.2, 7.0] as const,
    target: [0.5, 4.8, -6.0] as const,
    fov: 58,
  },
  /** Inset frame size (CSS pixels); same camera as `imperator`, aspect 1.868. */
  inset: { width: 284, height: 152, margin: 12 },
} as const;

export interface ArenaStadiumOptions {
  imperatorPresent?: boolean;
  reducedMotion?: boolean;
  /** Software-WebGL path: fewer arches/crowd, no shadows, simpler sky. */
  lowFidelity?: boolean;
  /** 0..1 crowd energy driving bob amplitude/speed and banner sway. */
  crowdFervor?: number;
  /** Generated artworks for the hanging cloth banners, cycled across the rows. */
  bannerArtUrls?: string[];
  /**
   * Immersive-cast crowd seats: how many ring anchors are offered to the host
   * for recognisable skinned spectators (attached via the handle's
   * `getCrowdCastSlots`). 0 keeps the classic instanced-post mob only.
   */
  crowdCastSeats?: number;
}

export interface ArenaStadiumHandle {
  root: THREE.Group;
  update(dt: number, elapsed: number): void;
  dispose(): void;
  setImperatorPresent(present: boolean): void;
  setCrowdFervor(fervor: number): void;
  /** Cinema control: 0 removes the hovering holographic seal and rune hoops; 1 restores the full ritual. */
  setRitualLevel?(level: number): void;
  triggerVictoryPulse(): void;
  /**
   * Play a short (1.6 s) Imperator reaction beat — approve / rage / awe —
   * then settle back to idle. Latest call wins; inert before mount and after
   * dispose. The guards keep their own idle.
   */
  triggerImperatorReaction(kind: ImperatorReaction): void;
  /**
   * Wave 23 — the "ola": a rising band of the mob sweeps once around the
   * cavea for CROWD_WAVE_DURATION seconds. `laugh` is a choppier back-and-forth
   * wave with a shoulder shake; the default `cheer` preserves the original lap.
   * Ignored under reduced motion; a new call restarts the lap; inert before
   * mount and after dispose. Optional so older handles and test doubles stay valid.
   */
  triggerCrowdWave?(kind?: CrowdWaveKind): void;
  /** Read-only live sample of the instanced crowd's wave motion for diagnostics. */
  getCrowdWaveState?(): CrowdWaveState;
  /**
   * Victory laurel shower: instanced rose and gold petals drift down over the
   * sand for LAUREL_SHOWER_DURATION seconds. Optional so older handles stay
   * valid; a new call restarts the shower; inert after dispose.
   */
  triggerLaurelShower?(): void;
  /**
   * Ring anchors reserved for recognisable skinned cast spectators. The host
   * library attaches a rigged clone per anchor (attachHighResClone) and drives
   * its idle animation; each anchor rides the same fervor bob and ola lift as
   * the neighbouring instanced mob seat. Anchors stay invisible until the host
   * reveals them, so software-WebGL callers can simply pass a smaller budget.
   */
  getCrowdCastSlots?(): ReadonlyArray<{ group: THREE.Group; baseY: number }>;
}

const TAU = Math.PI * 2;

/** Camera-flash sprite budget (full / software-WebGL low-fidelity). */
export const CROWD_FLASH_COUNT = 24;
export const CROWD_FLASH_COUNT_LOW_FIDELITY = 12;
/** Drifting sand-mote budget (full / low-fidelity half count). */
export const SAND_MOTE_COUNT = 64;
export const SAND_MOTE_COUNT_LOW_FIDELITY = 32;
/** Wave 23 — duration of the crowd "ola" lap, in seconds. */
export const CROWD_WAVE_DURATION = 2.6;
/** Laurel shower: instanced petals on full fidelity / the software-WebGL path. */
export const LAUREL_PETAL_COUNT = 140;
export const LAUREL_PETAL_COUNT_LOW_FIDELITY = 48;
/** How long the victory petal shower lasts, in seconds. */
export const LAUREL_SHOWER_DURATION = 7;
/** Fraction of the ring the rising band spans at once (0..1 of a full lap). */
const CROWD_WAVE_BAND = 0.16;
/** Peak world-unit lift at the crest of the wave. */
const CROWD_WAVE_LIFT = 0.36;
/** Mockery's lower, jittering wave keeps its bounces readable without becoming a calm ola. */
const CROWD_LAUGH_LIFT = 0.29;

/**
 * Normalised (0..1) strength of one spectator seat in the current wave. Cheer
 * makes one uninterrupted rising-band lap around the cavea. Laugh sends the
 * band out to the far side and back in two choppy, beat-punctuated sweeps.
 * Pure and allocation-free so both the instanced crowd and its tests share it.
 */
export function crowdWaveStrength(kind: CrowdWaveKind, progress: number, waveAngle: number): number {
  const p = Math.min(1, Math.max(0, progress));
  if (p <= 0 || p >= 1) return 0;
  const angle = ((waveAngle % 1) + 1) % 1;
  if (kind === 'laugh') {
    // 0 -> 1 -> 0 over the full reaction: the rib of laughter runs one way,
    // then answers itself back along the cavea instead of a single stately lap.
    const sweep = 0.5 - 0.5 * Math.cos(p * TAU);
    let d = Math.abs(angle - sweep);
    if (d > 0.5) d = 1 - d;
    const band = Math.max(0, 1 - d / 0.115);
    const envelope = Math.pow(Math.sin(p * Math.PI), 0.55);
    const beat = 0.56 + 0.44 * Math.pow(0.5 + 0.5 * Math.cos(p * TAU * 8), 2);
    return band * band * envelope * beat;
  }
  let d = Math.abs(angle - p);
  if (d > 0.5) d = 1 - d;
  const band = Math.max(0, 1 - d / CROWD_WAVE_BAND);
  return band * band * Math.sin(p * Math.PI);
}

/** Duration (seconds) of an Imperator reaction beat. */
export const IMPERATOR_REACTION_DURATION = 1.6;

/** Animated rig scales and named objects for the Imperial court. */
export const IMPERATOR_RIG_SCALE = 1.26;
export const PRAETORIAN_RIG_SCALE = 1.05;
/** Existing box spotlight baselines, with the reaction pulse added on top. */
export const BOX_SPOT_PRESENT_INTENSITY = 165;
export const BOX_SPOT_ABSENT_INTENSITY = 42;
export const BOX_SPOT_REACTION_PULSE = 85;
export const IMPERATOR_OBJECT_NAME = 'arena_imperator';
export const PRAETORIAN_OBJECT_NAMES = [
  'arena_praetorian_left',
  'arena_praetorian_right',
] as const;

/**
 * Pure camera-flash envelope. `cycle` is a (fractional) cycle position; the
 * flash occupies the start of each cycle, then fades out. Higher `fervor`
 * makes flashes last longer (bigger duty cycle) and burn brighter; reduced
 * motion shortens/dims them. Always returns a finite value in [0, 1].
 */
export function crowdFlashIntensity(
  cycle: number,
  fervor = 0.5,
  reducedMotion = false,
): number {
  if (!Number.isFinite(cycle)) return 0;
  const energy = Number.isFinite(fervor) ? clamp01(fervor) : 0.5;
  const c = cycle - Math.floor(cycle);
  const duty = (0.035 + 0.075 * energy) * (reducedMotion ? 0.7 : 1);
  if (c >= duty) return 0;
  const t = 1 - c / duty;
  return t * t * (0.5 + 0.5 * energy);
}

/** Pure motion-rate multiplier for the drifting sand/dust layer. */
export function sandMoteMotionScale(reducedMotion: boolean): number {
  return reducedMotion ? 0.3 : 1;
}

const SAND_RADIUS = 9.6;
const PODIUM_RADIUS = 9.6;
const PODIUM_HEIGHT = 1.4;
const PODIUM_THICKNESS = 0.62;
const TIER_COUNT = 6;
const TIER_RISE = 0.75;
const TIER_DEPTH = 1.3;
const CAVEA_START_RADIUS = 10.2;
const CAVEA_START_Y = 1.4;
const ARCADE_RADIUS = 18.3;
const ARCADE_BASE_Y = 6.1;
const ARCADE_HEIGHT = 5.0;
const BOX_ANGLE = Math.PI * 1.5;
const MAIN_GATE_ANGLE = Math.PI * 1.5;

const clamp01 = (value: number): number => (value < 0 ? 0 : value > 1 ? 1 : value);

/** Normalised signed angular distance a-b in (-PI, PI]. */
function angleDelta(a: number, b: number): number {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

/** Yaw so that a model's local +Z axis faces the arena centre at `angle`. */
function yawToCentre(angle: number): number {
  return Math.atan2(-Math.cos(angle), -Math.sin(angle));
}

/** Small deterministic RNG so the procedural textures are stable per build. */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Build a small canvas texture. Returns null outside a DOM (SSR/tests) or if
 * the 2D context is unavailable, so callers can fall back to flat colours.
 */
function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeat = false,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    draw(ctx, width, height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    texture.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    texture.anisotropy = 1;
    texture.needsUpdate = true;
    return texture;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Procedural canvases (all <= 256px, drawn once at build time)
// ---------------------------------------------------------------------------

function drawFlashTexture(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.28, 'rgba(255, 248, 224, 0.92)');
  gradient.addColorStop(0.55, 'rgba(255, 224, 160, 0.28)');
  gradient.addColorStop(1, 'rgba(255, 214, 140, 0)');
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}

function drawStoneTexture(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rand = seededRandom(0x51a7);
  ctx.fillStyle = '#5e574d';
  ctx.fillRect(0, 0, w, h);

  const rows = 8;
  const cols = 6;
  const rowH = h / rows;
  const colW = w / cols;
  for (let r = 0; r < rows; r += 1) {
    const shift = (r % 2) * (colW / 2);
    for (let c = -1; c <= cols; c += 1) {
      const shade = 0.7 + rand() * 0.42;
      const rr = Math.round(118 * shade);
      const gg = Math.round(108 * shade);
      const bb = Math.round(96 * shade);
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fillRect(c * colW + shift + 1.5, r * rowH + 1.5, colW - 3, rowH - 3);
    }
  }

  ctx.strokeStyle = 'rgba(24,20,17,0.55)';
  ctx.lineWidth = 2;
  for (let r = 0; r <= rows; r += 1) {
    ctx.beginPath();
    ctx.moveTo(0, r * rowH);
    ctx.lineTo(w, r * rowH);
    ctx.stroke();
  }
  for (let r = 0; r < rows; r += 1) {
    const shift = (r % 2) * (colW / 2);
    for (let c = 0; c <= cols; c += 1) {
      const x = c * colW + shift;
      ctx.beginPath();
      ctx.moveTo(x, r * rowH);
      ctx.lineTo(x, (r + 1) * rowH);
      ctx.stroke();
    }
  }

  for (let i = 0; i < 420; i += 1) {
    const a = 0.03 + rand() * 0.09;
    ctx.fillStyle = rand() > 0.5 ? `rgba(228,220,203,${a})` : `rgba(14,11,9,${a})`;
    const s = 1 + rand() * 2.4;
    ctx.fillRect(rand() * w, rand() * h, s, s);
  }

  ctx.strokeStyle = 'rgba(20,16,14,0.32)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i += 1) {
    let x = rand() * w;
    let y = rand() * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 0; j < 4; j += 1) {
      x += (rand() - 0.5) * 24;
      y += (rand() - 0.5) * 24;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawSandTexture(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rand = seededRandom(0x2f19);
  const base = ctx.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, '#9a8561');
  base.addColorStop(0.45, '#917c58');
  base.addColorStop(1, '#836e4e');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Soft mottling / raked sand patches.
  for (let i = 0; i < 90; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 6 + rand() * 26;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() > 0.5;
    g.addColorStop(0, light ? 'rgba(206,192,160,0.13)' : 'rgba(78,60,38,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // Drag marks and sweeping scuff arcs left by the bouts.
  for (let i = 0; i < 22; i += 1) {
    const x0 = rand() * w;
    const y0 = rand() * h;
    ctx.strokeStyle = rand() > 0.4 ? 'rgba(88,66,40,0.42)' : 'rgba(196,174,136,0.3)';
    ctx.lineWidth = 1 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(
      x0 + (rand() - 0.5) * 90,
      y0 + (rand() - 0.5) * 90,
      x0 + (rand() - 0.5) * 140,
      y0 + (rand() - 0.5) * 140,
      x0 + (rand() - 0.5) * 190,
      y0 + (rand() - 0.5) * 190,
    );
    ctx.stroke();
  }

  // Fine grain.
  for (let i = 0; i < 1500; i += 1) {
    const a = 0.04 + rand() * 0.1;
    ctx.fillStyle = rand() > 0.5 ? `rgba(235,220,188,${a})` : `rgba(48,34,20,${a})`;
    ctx.fillRect(rand() * w, rand() * h, 1, 1);
  }

  // Slightly darker rim so the sand meets the podium organically.
  const vignette = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.52);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(30,20,10,0.5)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

function drawBannerTexture(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rand = seededRandom(0x77e1);
  const cloth = ctx.createLinearGradient(0, 0, 0, h);
  cloth.addColorStop(0, '#821523');
  cloth.addColorStop(0.5, '#6b101c');
  cloth.addColorStop(1, '#430a12');
  ctx.fillStyle = cloth;
  ctx.fillRect(0, 0, w, h);

  // Fabric folds.
  for (let i = 0; i < 12; i += 1) {
    const x = (i / 12) * w + rand() * 4;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.1)' : 'rgba(255,190,190,0.045)';
    ctx.fillRect(x, 0, 2 + rand() * 4, h);
  }

  // Woven grain.
  for (let i = 0; i < 500; i += 1) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,180,160,0.035)';
    ctx.fillRect(rand() * w, rand() * h, 1, 1 + rand() * 2);
  }

  // Gold trim border.
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 4;
  ctx.shadowColor = 'rgba(201,162,74,0.75)';
  ctx.shadowBlur = 4;
  ctx.strokeRect(7, 7, w - 14, h - 14);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(90,64,24,0.9)';
  ctx.lineWidth = 1;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Emblem: gilded laurel ring around a gladius.
  const cx = w / 2;
  const cy = h * 0.42;
  ctx.strokeStyle = '#d8b45c';
  ctx.lineWidth = 2;
  ctx.shadowColor = 'rgba(216,180,92,0.6)';
  ctx.shadowBlur = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 27, 0, TAU);
  ctx.stroke();
  for (let i = 0; i < 9; i += 1) {
    const a = 0.15 * Math.PI + (i / 8) * 0.4 * Math.PI;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * 27, cy + Math.sin(a) * 27, 4.5, 2, a, 0, TAU);
    ctx.stroke();
  }
  // Blade.
  ctx.fillStyle = '#d8b45c';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 20);
  ctx.lineTo(cx + 3.4, cy - 8);
  ctx.lineTo(cx + 3.4, cy + 12);
  ctx.lineTo(cx - 3.4, cy + 12);
  ctx.lineTo(cx - 3.4, cy - 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 9, cy + 12, 18, 3);
  ctx.fillRect(cx - 1.6, cy + 15, 3.2, 8);
  ctx.shadowBlur = 0;

  // Bottom fringe.
  ctx.fillStyle = 'rgba(30,6,9,0.55)';
  for (let i = 0; i < 10; i += 1) {
    const x = (i / 10) * w;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + w / 20, h - 10);
    ctx.lineTo(x + w / 10, h);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSkyTexture(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rand = seededRandom(0x3b0d);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#080b16');
  sky.addColorStop(0.34, '#111527');
  sky.addColorStop(0.58, '#1f2134');
  sky.addColorStop(0.76, '#3a2329');
  sky.addColorStop(1, '#141019');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Heavy cloud bank, widest near the horizon (lower half of the canvas).
  const blobs = 44;
  for (let i = 0; i < blobs; i += 1) {
    const x = rand() * w;
    const y = 4 + rand() * h * 0.72;
    const r = 9 + rand() * 30;
    const reddish = rand() < 0.3;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, reddish ? 'rgba(104,38,42,0.5)' : 'rgba(52,60,82,0.5)');
    g.addColorStop(0.65, reddish ? 'rgba(62,22,26,0.26)' : 'rgba(28,34,50,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    // Draw wrapped so the equirect seam stays invisible.
    for (const dx of [-w, 0, w]) {
      ctx.beginPath();
      ctx.arc(x + dx, y, r, 0, TAU);
      ctx.fill();
    }
  }

  // Moonlit cloud rims to give the deck a painted, volumetric look.
  for (let i = 0; i < 18; i += 1) {
    const x = rand() * w;
    const y = 2 + rand() * h * 0.5;
    const r = 6 + rand() * 18;
    const g = ctx.createRadialGradient(x, y, r * 0.45, x, y, r);
    g.addColorStop(0, 'rgba(136,150,178,0.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    for (const dx of [-w, 0, w]) {
      ctx.beginPath();
      ctx.arc(x + dx, y, r, 0, TAU);
      ctx.fill();
    }
  }

  // Faint red backlight bleeding through the cloud deck.
  for (let i = 0; i < 8; i += 1) {
    const x = rand() * w;
    const y = 6 + rand() * h * 0.5;
    const r = 16 + rand() * 36;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(132,32,24,0.22)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  // Horizon haze.
  const haze = ctx.createLinearGradient(0, h * 0.54, 0, h * 0.94);
  haze.addColorStop(0, 'rgba(84,32,28,0)');
  haze.addColorStop(0.55, 'rgba(92,36,26,0.16)');
  haze.addColorStop(1, 'rgba(10,8,12,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, h * 0.5, w, h * 0.46);
}

function drawEclipseTexture(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  const outer = w / 2;

  const glow = ctx.createRadialGradient(cx, cy, outer * 0.55, cx, cy, outer);
  glow.addColorStop(0, 'rgba(150,32,20,0.6)');
  glow.addColorStop(0.42, 'rgba(96,18,12,0.32)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, outer, 0, TAU);
  ctx.fill();

  // Dark lunar disc.
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, outer * 0.63);
  core.addColorStop(0, '#050304');
  core.addColorStop(0.78, '#0a0506');
  core.addColorStop(0.96, '#170708');
  core.addColorStop(1, 'rgba(20,8,8,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, outer * 0.65, 0, TAU);
  ctx.fill();

  // Blood-red annular ring.
  ctx.strokeStyle = '#ff5a30';
  ctx.lineWidth = 6;
  ctx.shadowColor = '#ff3a18';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(cx, cy, outer * 0.64, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = '#ffd0a4';
  ctx.lineWidth = 1.8;
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, outer * 0.615, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawCoronaTexture(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const cx = w / 2;
  const cy = h / 2;
  const outer = w / 2;

  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, outer);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.48, 'rgba(0,0,0,0)');
  g.addColorStop(0.58, 'rgba(255,86,40,0.42)');
  g.addColorStop(0.63, 'rgba(255,150,90,0.5)');
  g.addColorStop(0.7, 'rgba(170,36,20,0.26)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, outer, 0, TAU);
  ctx.fill();

  // Ragged coronal streamers.
  ctx.strokeStyle = 'rgba(255,120,70,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 32; i += 1) {
    const a = (i / 32) * TAU + 0.11;
    const inner = outer * (0.66 + (i % 3) * 0.01);
    const length = outer * (0.07 + ((i * 7) % 5) * 0.018);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * (inner + length), cy + Math.sin(a) * (inner + length));
    ctx.stroke();
  }
}

function drawGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rand: () => number): void {
  const strokes = 2 + Math.floor(rand() * 3);
  ctx.beginPath();
  for (let s = 0; s < strokes; s += 1) {
    const a = rand() * TAU;
    const len = size * (0.45 + rand() * 0.6);
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
  }
  ctx.stroke();
}

function drawHoloSealTexture(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rand = seededRandom(0x1ea5);
  const cx = w / 2;
  const cy = h / 2;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(126,255,240,0.92)';
  ctx.shadowColor = 'rgba(62,232,210,0.9)';
  ctx.shadowBlur = 9;

  const circles: Array<[number, number]> = [
    [118, 2],
    [101, 1.2],
    [84, 1.4],
    [62, 1],
    [34, 1.8],
  ];
  for (const [r, lw] of circles) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.stroke();
  }

  // Radial ticks.
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 64; i += 1) {
    const a = (i / 64) * TAU;
    const inner = i % 4 === 0 ? 101 : 108;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 117, cy + Math.sin(a) * 117);
    ctx.stroke();
  }

  // Runic band.
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 28; i += 1) {
    const a = (i / 28) * TAU;
    drawGlyph(ctx, cx + Math.cos(a) * 92, cy + Math.sin(a) * 92, 7, rand);
  }

  // Broken outer arcs.
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    const start = (i / 8) * TAU + 0.05;
    ctx.beginPath();
    ctx.arc(cx, cy, 124, start, start + 0.42);
    ctx.stroke();
  }

  // Inner hexagram and alchemical heart.
  ctx.lineWidth = 1.4;
  for (let tri = 0; tri < 2; tri += 1) {
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * TAU + tri * Math.PI;
      const x = cx + Math.cos(a) * 30;
      const y = cy + Math.sin(a) * 30;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy - 26);
  ctx.lineTo(cx, cy + 26);
  ctx.moveTo(cx - 26, cy);
  ctx.lineTo(cx + 26, cy);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawHoloRingTexture(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const rand = seededRandom(0x5c3a);
  const cx = w / 2;
  const cy = h / 2;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(118,250,236,0.9)';
  ctx.shadowColor = 'rgba(62,232,210,0.95)';
  ctx.shadowBlur = 10;

  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 104, 0, TAU);
  ctx.stroke();

  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, TAU);
  ctx.stroke();

  ctx.lineWidth = 1.2;
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * TAU;
    const inner = i % 6 === 0 ? 104 : 108;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 113, cy + Math.sin(a) * 113);
    ctx.stroke();
  }

  ctx.lineWidth = 1.3;
  for (let i = 0; i < 20; i += 1) {
    const a = (i / 20) * TAU;
    drawGlyph(ctx, cx + Math.cos(a) * 88, cy + Math.sin(a) * 88, 6.5, rand);
  }

  // Dashed inner orbit.
  ctx.lineWidth = 1;
  for (let i = 0; i < 18; i += 1) {
    const start = (i / 18) * TAU;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, start, start + 0.12);
    ctx.stroke();
  }

  // Single bright beacon node, like the reference glyph rings.
  ctx.fillStyle = 'rgba(190,255,250,0.95)';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(0.7) * 104, cy + Math.sin(0.7) * 104, 3.6, 0, TAU);
  ctx.fill();
  ctx.shadowBlur = 0;
}

/** Panel with a pointed-arch opening cut from its bottom edge. */
function makeArchGeometry(
  width: number,
  height: number,
  openingWidth: number,
  openingHeight: number,
  springLine: number,
  depth: number,
): THREE.ExtrudeGeometry {
  const halfOpen = openingWidth / 2;
  const rise = Math.max(0.2, openingHeight - springLine);
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(-halfOpen, 0);
  shape.lineTo(-halfOpen, springLine);
  shape.quadraticCurveTo(-halfOpen, springLine + rise * 0.62, 0, openingHeight);
  shape.quadraticCurveTo(halfOpen, springLine + rise * 0.62, halfOpen, springLine);
  shape.lineTo(halfOpen, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 5,
    steps: 1,
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/** Fluted column shaft: a cylinder with 12 shallow scallops around the rim. */
function makeFlutedColumnGeometry(radiusTop: number, radiusBottom: number, height: number): THREE.CylinderGeometry {
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 28, 1, true);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const radius = Math.sqrt(x * x + z * z);
    if (radius < 0.0001) continue;
    const angle = Math.atan2(z, x);
    const flute = 1 + Math.cos(angle * 12) * 0.035;
    position.setX(i, x * flute);
    position.setZ(i, z * flute);
  }
  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

interface GateSpec {
  angle: number;
  width: number;
  height: number;
  openingWidth: number;
  openingHeight: number;
  springLine: number;
  halfAngle: number;
  main: boolean;
}

// ---------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------

export function buildArenaStadium(
  scene: THREE.Scene,
  opts: ArenaStadiumOptions = {},
): ArenaStadiumHandle {
  const lowFidelity = opts.lowFidelity === true;
  const reducedMotion = opts.reducedMotion === true;
  let crowdFervor = clamp01(opts.crowdFervor ?? 0.5);
  const crowdCastSeats = opts.crowdCastSeats ?? 0;
  let imperatorPresent = opts.imperatorPresent === true;
  let disposed = false;

  const root = new THREE.Group();
  root.name = 'arena_stadium';
  scene.add(root);

  const textures: THREE.Texture[] = [];
  const texture = (
    width: number,
    height: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    repeat = false,
  ): THREE.CanvasTexture | null => {
    const tex = createCanvasTexture(width, height, draw, repeat);
    if (tex) textures.push(tex);
    return tex;
  };

  const scratch = new THREE.Object3D();
  const scratchColor = new THREE.Color();

  // -------------------------------------------------------------------------
  // Textures & shared materials
  // -------------------------------------------------------------------------
  const stoneTexture = texture(256, 256, drawStoneTexture, true);
  const caveaTexture = stoneTexture ? stoneTexture.clone() : null;
  if (caveaTexture) {
    caveaTexture.wrapS = THREE.RepeatWrapping;
    caveaTexture.wrapT = THREE.RepeatWrapping;
    caveaTexture.repeat.set(30, 4);
    caveaTexture.needsUpdate = true;
    textures.push(caveaTexture);
  }
  const podiumTexture = stoneTexture ? stoneTexture.clone() : null;
  if (podiumTexture) {
    podiumTexture.wrapS = THREE.RepeatWrapping;
    podiumTexture.wrapT = THREE.RepeatWrapping;
    podiumTexture.repeat.set(6, 1);
    podiumTexture.needsUpdate = true;
    textures.push(podiumTexture);
  }

  const sandTexture = texture(256, 256, drawSandTexture);
  const bannerTexture = texture(128, 256, drawBannerTexture);
  const skyTexture = lowFidelity ? null : texture(256, 128, drawSkyTexture, true);
  const eclipseTexture = lowFidelity ? null : texture(256, 256, drawEclipseTexture);
  const coronaTexture = lowFidelity ? null : texture(256, 256, drawCoronaTexture);
  const sealTexture = texture(256, 256, drawHoloSealTexture);
  const holoRingTexture = texture(256, 256, drawHoloRingTexture);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: stoneTexture ? 0xd8ccb6 : 0x776e60,
    map: stoneTexture,
    roughness: 0.94,
    metalness: 0.03,
    emissive: 0x0d0b09,
    emissiveIntensity: 0.85,
    side: THREE.DoubleSide,
  });
  const caveaMat = new THREE.MeshStandardMaterial({
    color: caveaTexture ? 0xb8aa93 : 0x6f6558,
    map: caveaTexture,
    roughness: 0.96,
    metalness: 0.02,
    emissive: 0x080706,
    emissiveIntensity: 0.72,
    side: THREE.DoubleSide,
  });
  const podiumMat = new THREE.MeshStandardMaterial({
    color: podiumTexture ? 0xc4b69e : 0x776c5c,
    map: podiumTexture,
    roughness: 0.94,
    metalness: 0.03,
    emissive: 0x0a0908,
    emissiveIntensity: 0.72,
    side: THREE.DoubleSide,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x2c272e, roughness: 0.95, metalness: 0.02 });
  const tunnelMat = new THREE.MeshBasicMaterial({ color: 0x07060b, side: THREE.BackSide });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd8a84a,
    roughness: 0.3,
    metalness: 0.82,
    emissive: 0x2a1704,
    emissiveIntensity: 0.45,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2c, roughness: 0.45, metalness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2b2831, roughness: 0.5, metalness: 0.82 });
  const sandMat = new THREE.MeshStandardMaterial({
    color: sandTexture ? 0xe3d8c4 : 0xa0855a,
    map: sandTexture,
    roughness: 0.99,
    metalness: 0,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: bannerTexture ? 0xffffff : 0x5c0e18,
    map: bannerTexture,
    roughness: 0.86,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  // Hanging cloth: a vertex shader ripple pinned at the top edge and growing to
  // the hem, plus a slight lateral curl. Shared by the painted fallback and the
  // generated artworks so wind behaves the same whichever map is attached.
  const bannerWind = { time: { value: 0 }, strength: { value: 1 } };
  const makeBannerWindMaterial = (map: THREE.Texture | null): THREE.MeshStandardMaterial => {
    const mat = new THREE.MeshStandardMaterial({
      color: map ? 0xffffff : 0x5c0e18,
      map,
      roughness: 0.86,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    mat.onBeforeCompile = (shader: { uniforms: Record<string, { value: unknown }>; vertexShader: string }) => {
      shader.uniforms.uBannerTime = bannerWind.time;
      shader.uniforms.uBannerStrength = bannerWind.strength;
      shader.vertexShader =
        'uniform float uBannerTime;\nuniform float uBannerStrength;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          [
            '#include <begin_vertex>',
            'float bannerHang = clamp(-position.y, 0.0, 1.0);',
            'float bannerPhase = instanceMatrix[3].x * 0.73 + instanceMatrix[3].z * 0.41;',
            'float bannerWave = sin(uBannerTime * 2.4 + position.y * 7.0 + bannerPhase) + 0.45 * sin(uBannerTime * 4.6 + position.y * 13.0 - bannerPhase * 1.7);',
            'transformed.z += bannerWave * 0.055 * bannerHang * bannerHang * uBannerStrength;',
            'transformed.x += sin(uBannerTime * 1.8 + position.y * 5.0 + bannerPhase) * 0.018 * bannerHang * uBannerStrength;',
          ].join('\n')
        );
    };
    mat.customProgramCacheKey = () => 'atlantis-banner-wind-v1';
    return mat;
  };
  const bannerWindMat = makeBannerWindMaterial(bannerTexture);

  // dsg-images-gen artworks: one texture per banner family. TextureLoader is
  // browser-only; the procedural paint remains the map until each arrives.
  const bannerArtMaterials: THREE.MeshStandardMaterial[] = [];
  if (typeof document !== 'undefined' && Array.isArray(opts.bannerArtUrls)) {
    const loader = new THREE.TextureLoader();
    for (const url of opts.bannerArtUrls) {
      const mat = makeBannerWindMaterial(null);
      mat.name = `banner_art_${bannerArtMaterials.length}`;
      mat.userData.bannerArtUrl = url;
      loader.load(
        url,
        (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = 4;
          mat.map = tex;
          mat.color.set(0xffffff);
          mat.needsUpdate = true;
          textures.push(tex);
          root.userData.bannerTexturesLoaded =
            Number(root.userData.bannerTexturesLoaded ?? 0) + 1;
        },
        undefined,
        () => undefined
      );
      bannerArtMaterials.push(mat);
    }
  }
  const velariumMat = new THREE.MeshStandardMaterial({
    color: 0x5e1220,
    roughness: 0.9,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  // A cool emissive lift acts as a rim tint so the silhouettes separate from
  // the stone even when the torches are behind them.
  const crowdBodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.02,
    emissive: 0x0d1418,
    emissiveIntensity: 0.55,
  });
  const crowdHeadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.02,
    emissive: 0x120e0c,
    emissiveIntensity: 0.45,
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.64,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const windowMat = new THREE.MeshBasicMaterial({
    color: 0xffb870,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  const roseMat = new THREE.MeshBasicMaterial({
    color: 0xa85e34,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  const sealMat = sealTexture
    ? new THREE.MeshBasicMaterial({
        color: 0x2fe8d8,
        map: sealTexture,
        transparent: true,
        opacity: 0.82,
        blending: THREE.NormalBlending,
        toneMapped: false,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      })
    : null;
  const holoRingMat = holoRingTexture
    ? new THREE.MeshBasicMaterial({
        color: 0x2fe8d8,
        map: holoRingTexture,
        transparent: true,
        opacity: 0.8,
        blending: THREE.NormalBlending,
        toneMapped: false,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      })
    : null;
  const imperatorHoloMat = new THREE.MeshBasicMaterial({
    color: 0x1fd8c8,
    transparent: true,
    opacity: imperatorPresent ? 0.78 : 0.42,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    depthWrite: false,
    fog: false,
  });

  // -------------------------------------------------------------------------
  // Sky dome, eclipse and corona
  // -------------------------------------------------------------------------
  const skyGeometry = new THREE.SphereGeometry(60, lowFidelity ? 24 : 40, lowFidelity ? 12 : 24);
  const skyMaterial = new THREE.MeshBasicMaterial({
    color: skyTexture ? 0xffffff : 0x0b0a14,
    map: skyTexture,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(skyGeometry, skyMaterial);
  skyDome.name = 'arena_sky_dome';
  skyDome.renderOrder = -10;
  root.add(skyDome);

  // The eclipse hangs on a slowly turning pivot so it drifts across the cloud
  // deck while always facing the arena centre.
  const skyDrift = new THREE.Group();
  skyDrift.name = 'arena_sky_drift';
  root.add(skyDrift);
  const eclipseGroup = new THREE.Group();
  // Low enough to sit inside the cinematic frame above the gate line, so the
  // signature blood-red eclipse is visible from the playable spectacle camera.
  eclipseGroup.position.set(0, 0.48, -0.88).normalize().multiplyScalar(54);
  eclipseGroup.lookAt(0, 0, 0);
  skyDrift.add(eclipseGroup);

  const coronaGeometry = new THREE.CircleGeometry(lowFidelity ? 14 : 15, 48);
  const coronaMaterial = lowFidelity
    ? new THREE.MeshBasicMaterial({
        color: 0xa8361c,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshBasicMaterial({
        map: coronaTexture,
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      });
  const coronaMesh = new THREE.Mesh(coronaGeometry, coronaMaterial);
  coronaMesh.renderOrder = -2;
  eclipseGroup.add(coronaMesh);

  const eclipseGeometry = new THREE.CircleGeometry(lowFidelity ? 10.5 : 11, 48);
  const eclipseMaterial = lowFidelity
    ? new THREE.MeshBasicMaterial({
        color: 0x0a0507,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshBasicMaterial({
        map: eclipseTexture,
        color: 0xffffff,
        transparent: true,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      });
  const eclipseMesh = new THREE.Mesh(eclipseGeometry, eclipseMaterial);
  eclipseMesh.renderOrder = -1;
  eclipseGroup.add(eclipseMesh);

  // -------------------------------------------------------------------------
  // Sand, holographic seal and floating rune rings
  // -------------------------------------------------------------------------
  const sandGeometry = new THREE.CircleGeometry(SAND_RADIUS, lowFidelity ? 48 : 96);
  sandGeometry.rotateX(-Math.PI / 2);
  const sand = new THREE.Mesh(sandGeometry, sandMat);
  sand.position.y = -0.02;
  sand.receiveShadow = !lowFidelity;
  root.add(sand);

  let sealMesh: THREE.Mesh | null = null;
  if (sealMat) {
    const sealGeometry = new THREE.PlaneGeometry(9.2, 9.2);
    const seal = new THREE.Mesh(sealGeometry, sealMat);
    seal.name = 'arena_ritual_seal';
    seal.rotation.x = -Math.PI / 2;
    seal.position.y = 0.015;
    seal.renderOrder = 3;
    sealMesh = seal;
    root.add(seal);
  }

  interface HoloRing {
    pivot: THREE.Object3D;
    plane: THREE.Mesh;
    baseSize: number;
    spin: number;
    spinSpeed: number;
    tilt: number;
  }
  const holoRings: HoloRing[] = [];
  let ritualLevel = 1;
  if (holoRingMat) {
    const ringGeometry = new THREE.PlaneGeometry(1, 1);
    const ringSpecs = [
      { size: 4.2, height: 2.7, tilt: 0.55, yaw: 0.35, roll: 0.18, speed: 0.42 },
      { size: 5.8, height: 3.4, tilt: 0.82, yaw: -0.4, roll: -0.22, speed: -0.34 },
      { size: 7.2, height: 4.1, tilt: 0.38, yaw: 0.9, roll: 0.3, speed: 0.27 },
      { size: 8.6, height: 4.9, tilt: 0.68, yaw: -0.15, roll: -0.12, speed: -0.2 },
    ];
    if (lowFidelity) ringSpecs.length = 3;
    for (const spec of ringSpecs) {
      const pivot = new THREE.Object3D();
      pivot.position.set(0, spec.height, 0);
      pivot.rotation.set(Math.PI / 2 - spec.tilt, spec.yaw, spec.roll);
      const plane = new THREE.Mesh(ringGeometry, holoRingMat);
      plane.name = 'arena_ritual_ring';
      plane.scale.setScalar(spec.size);
      plane.renderOrder = 4;
      pivot.add(plane);
      root.add(pivot);
      holoRings.push({
        pivot,
        plane,
        baseSize: spec.size,
        spin: spec.yaw * 3,
        spinSpeed: spec.speed,
        tilt: spec.tilt,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Podium wall (segmented around the four gates) and 6-step cavea
  // -------------------------------------------------------------------------
  const gates: GateSpec[] = [
    {
      angle: MAIN_GATE_ANGLE,
      width: 6.6,
      height: 5.6,
      openingWidth: 3.3,
      openingHeight: 4.4,
      springLine: 2.6,
      halfAngle: Math.atan2(3.5, PODIUM_RADIUS),
      main: true,
    },
    {
      angle: 0,
      width: 4.0,
      height: 3.8,
      openingWidth: 2.2,
      openingHeight: 3.0,
      springLine: 1.9,
      halfAngle: Math.atan2(2.2, PODIUM_RADIUS),
      main: false,
    },
    {
      angle: Math.PI / 2,
      width: 4.0,
      height: 3.8,
      openingWidth: 2.2,
      openingHeight: 3.0,
      springLine: 1.9,
      halfAngle: Math.atan2(2.2, PODIUM_RADIUS),
      main: false,
    },
    {
      angle: Math.PI,
      width: 4.0,
      height: 3.8,
      openingWidth: 2.2,
      openingHeight: 3.0,
      springLine: 1.9,
      halfAngle: Math.atan2(2.2, PODIUM_RADIUS),
      main: false,
    },
  ];
  const sortedGates = gates.slice().sort((a, b) => a.angle - b.angle);

  const podiumProfile = [
    new THREE.Vector2(PODIUM_RADIUS, 0),
    new THREE.Vector2(PODIUM_RADIUS, PODIUM_HEIGHT),
    new THREE.Vector2(PODIUM_RADIUS + PODIUM_THICKNESS, PODIUM_HEIGHT),
    new THREE.Vector2(PODIUM_RADIUS + PODIUM_THICKNESS, 0),
  ];
  for (let i = 0; i < sortedGates.length; i += 1) {
    const a = sortedGates[i];
    const b = sortedGates[(i + 1) % sortedGates.length];
    const start = a.angle + a.halfAngle;
    const rawEnd = b.angle > a.angle ? b.angle - b.halfAngle : b.angle + TAU - b.halfAngle;
    const length = rawEnd - start;
    if (length <= 0.02) continue;
    const geometry = new THREE.LatheGeometry(
      podiumProfile,
      Math.max(6, Math.ceil((length / TAU) * (lowFidelity ? 36 : 72))),
      start,
      length,
    );
    const wall = new THREE.Mesh(geometry, podiumMat);
    wall.receiveShadow = false;
    root.add(wall);
  }

  const caveaProfile: THREE.Vector2[] = [new THREE.Vector2(CAVEA_START_RADIUS, CAVEA_START_Y)];
  let radius = CAVEA_START_RADIUS;
  let height = CAVEA_START_Y;
  for (let tier = 0; tier < TIER_COUNT; tier += 1) {
    height += TIER_RISE;
    caveaProfile.push(new THREE.Vector2(radius, height));
    radius += TIER_DEPTH;
    caveaProfile.push(new THREE.Vector2(radius, height));
  }
  caveaProfile.push(new THREE.Vector2(radius + 0.6, height + 0.2));
  const caveaGeometry = new THREE.LatheGeometry(caveaProfile, lowFidelity ? 48 : 96);
  const cavea = new THREE.Mesh(caveaGeometry, caveaMat);
  cavea.receiveShadow = !lowFidelity;
  root.add(cavea);

  // -------------------------------------------------------------------------
  // Gates: stone facades, dark tunnel interiors, portcullis and gold trim
  // -------------------------------------------------------------------------
  const smallGateGeometry = makeArchGeometry(4.0, 3.8, 2.2, 3.0, 1.9, 0.75);
  const mainGateGeometry = makeArchGeometry(6.6, 5.6, 3.3, 4.4, 2.6, 0.85);

  const gateGroup = (angle: number): THREE.Group => {
    const group = new THREE.Group();
    group.position.set(Math.cos(angle) * 10.2, 0, Math.sin(angle) * 10.2);
    group.rotation.y = yawToCentre(angle);
    root.add(group);
    return group;
  };

  for (const gate of gates) {
    const group = gateGroup(gate.angle);
    const facade = new THREE.Mesh(gate.main ? mainGateGeometry : smallGateGeometry, stoneMat);
    facade.castShadow = !lowFidelity;
    group.add(facade);

    // Dark tunnel bored back into the seating bank.
    const tunnelGeometry = new THREE.BoxGeometry(1, 1, 1);
    const tunnel = new THREE.Mesh(tunnelGeometry, tunnelMat);
    const tunnelDepth = gate.main ? 5.4 : 4.2;
    tunnel.scale.set(gate.openingWidth + 0.3, gate.openingHeight + 0.3, tunnelDepth);
    tunnel.position.set(0, (gate.openingHeight + 0.3) / 2, -(0.55 + tunnelDepth / 2));
    group.add(tunnel);

    if (gate.main) {
      // Iron portcullis.
      const barCount = 9;
      const barGeometry = new THREE.BoxGeometry(0.07, gate.openingHeight - 0.2, 0.07);
      const bars = new THREE.InstancedMesh(barGeometry, ironMat, barCount);
      for (let i = 0; i < barCount; i += 1) {
        const x = -gate.openingWidth / 2 + 0.24 + (i / (barCount - 1)) * (gate.openingWidth - 0.48);
        scratch.position.set(x, (gate.openingHeight - 0.2) / 2 + 0.05, 0.18);
        scratch.rotation.set(0, 0, 0);
        scratch.scale.set(1, 1, 1);
        scratch.updateMatrix();
        bars.setMatrixAt(i, scratch.matrix);
      }
      bars.instanceMatrix.needsUpdate = true;
      group.add(bars);

      const railGeometry = new THREE.BoxGeometry(gate.openingWidth - 0.4, 0.07, 0.07);
      const rails = new THREE.InstancedMesh(railGeometry, ironMat, 3);
      for (let i = 0; i < 3; i += 1) {
        scratch.position.set(0, 0.9 + i * 1.35, 0.18);
        scratch.rotation.set(0, 0, 0);
        scratch.scale.set(1, 1, 1);
        scratch.updateMatrix();
        rails.setMatrixAt(i, scratch.matrix);
      }
      rails.instanceMatrix.needsUpdate = true;
      group.add(rails);

      // Gilded framing of the main gate.
      const pilasterGeometry = new THREE.BoxGeometry(0.22, gate.springLine, 0.18);
      for (const side of [-1, 1]) {
        const pilaster = new THREE.Mesh(pilasterGeometry, goldMat);
        pilaster.position.set(side * (gate.openingWidth / 2 + 0.12), gate.springLine / 2, 0.46);
        group.add(pilaster);
      }
      const frieze = new THREE.Mesh(new THREE.BoxGeometry(gate.openingWidth + 1.1, 0.26, 0.22), goldMat);
      frieze.position.set(0, gate.openingHeight + 0.4, 0.46);
      group.add(frieze);
    }
  }

  // -------------------------------------------------------------------------
  // Two giant fluted gold columns + architrave flanking the main gate
  // -------------------------------------------------------------------------
  const columnZ = -11.0;
  const columnX = 4.3;
  const columnShaftGeometry = makeFlutedColumnGeometry(0.44, 0.54, 9.4);
  const columnShafts = new THREE.InstancedMesh(columnShaftGeometry, goldMat, 2);
  const columnPlinthGeometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
  const columnPlinths = new THREE.InstancedMesh(columnPlinthGeometry, darkStoneMat, 2);
  const columnBellGeometry = new THREE.CylinderGeometry(0.82, 0.52, 0.55, 18);
  const columnBells = new THREE.InstancedMesh(columnBellGeometry, goldMat, 2);
  const columnAbacusGeometry = new THREE.BoxGeometry(1.4, 0.22, 1.4);
  const columnAbaci = new THREE.InstancedMesh(columnAbacusGeometry, goldMat, 2);
  for (let i = 0; i < 2; i += 1) {
    const x = i === 0 ? -columnX : columnX;
    scratch.rotation.set(0, 0, 0);
    scratch.scale.set(1, 1, 1);

    scratch.position.set(x, 1.95, columnZ);
    scratch.updateMatrix();
    columnPlinths.setMatrixAt(i, scratch.matrix);

    scratch.position.set(x, 7.4, columnZ);
    scratch.updateMatrix();
    columnShafts.setMatrixAt(i, scratch.matrix);

    scratch.position.set(x, 12.37, columnZ);
    scratch.updateMatrix();
    columnBells.setMatrixAt(i, scratch.matrix);

    scratch.position.set(x, 12.75, columnZ);
    scratch.updateMatrix();
    columnAbaci.setMatrixAt(i, scratch.matrix);
  }
  for (const mesh of [columnShafts, columnPlinths, columnBells, columnAbaci]) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = !lowFidelity;
    root.add(mesh);
  }

  const architrave = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.55, 1.0), goldMat);
  architrave.position.set(0, 13.15, columnZ);
  architrave.castShadow = !lowFidelity;
  root.add(architrave);
  const architraveCrown = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.22, 1.24), goldMat);
  architraveCrown.position.set(0, 13.55, columnZ);
  root.add(architraveCrown);

  const dentilGeometry = new THREE.BoxGeometry(0.17, 0.18, 0.14);
  const dentils = new THREE.InstancedMesh(dentilGeometry, goldMat, 17);
  for (let i = 0; i < 17; i += 1) {
    scratch.position.set(-4.8 + i * 0.6, 12.98, columnZ + 0.5);
    scratch.rotation.set(0, 0, 0);
    scratch.scale.set(1, 1, 1);
    scratch.updateMatrix();
    dentils.setMatrixAt(i, scratch.matrix);
  }
  dentils.instanceMatrix.needsUpdate = true;
  root.add(dentils);

  // -------------------------------------------------------------------------
  // Outer arcade, dark backing and cornices
  // -------------------------------------------------------------------------
  const archCount = lowFidelity ? 24 : 32;
  const archScale = lowFidelity ? (TAU * ARCADE_RADIUS) / archCount / 3.5 : 1;
  const arcadeGeometry = makeArchGeometry(3.5, ARCADE_HEIGHT + 0.2, 2.0, 3.9, 1.5, 0.55);
  const arcade = new THREE.InstancedMesh(arcadeGeometry, stoneMat, archCount);
  for (let i = 0; i < archCount; i += 1) {
    const angle = (i / archCount) * TAU;
    scratch.position.set(Math.cos(angle) * ARCADE_RADIUS, ARCADE_BASE_Y, Math.sin(angle) * ARCADE_RADIUS);
    scratch.rotation.set(0, yawToCentre(angle), 0);
    scratch.scale.set(archScale, 1, 1);
    scratch.updateMatrix();
    arcade.setMatrixAt(i, scratch.matrix);
  }
  arcade.instanceMatrix.needsUpdate = true;
  arcade.castShadow = false;
  arcade.receiveShadow = false;
  root.add(arcade);

  const backingGeometry = new THREE.CylinderGeometry(
    ARCADE_RADIUS + 0.45,
    ARCADE_RADIUS + 0.45,
    ARCADE_HEIGHT + 0.35,
    lowFidelity ? 32 : 64,
    1,
    true,
  );
  const backing = new THREE.Mesh(backingGeometry, tunnelMat);
  backing.position.y = ARCADE_BASE_Y + (ARCADE_HEIGHT + 0.35) / 2 + 0.05;
  root.add(backing);

  const corniceGeometry = new THREE.TorusGeometry(ARCADE_RADIUS + 0.25, 0.1, 5, 64);
  const corniceMaterial = new THREE.MeshStandardMaterial({ color: 0x3a342e, roughness: 0.85, metalness: 0.16 });
  for (const y of [ARCADE_BASE_Y - 0.05, ARCADE_BASE_Y + ARCADE_HEIGHT + 0.17]) {
    const cornice = new THREE.Mesh(corniceGeometry, corniceMaterial);
    cornice.rotation.x = Math.PI / 2;
    cornice.position.y = y;
    root.add(cornice);
  }

  // -------------------------------------------------------------------------
  // Velarium awning strips
  // -------------------------------------------------------------------------
  const velariumCount = lowFidelity ? 12 : 24;
  const velariumSegment = TAU / velariumCount;
  const velariumGeometry = new THREE.CylinderGeometry(
    19.0,
    17.3,
    1.7,
    4,
    1,
    true,
    0,
    velariumSegment * 0.78,
  );
  const velarium = new THREE.InstancedMesh(velariumGeometry, velariumMat, velariumCount);
  for (let i = 0; i < velariumCount; i += 1) {
    scratch.position.set(0, 11.95, 0);
    scratch.rotation.set(0, i * velariumSegment, 0);
    scratch.scale.set(1, 1, 1);
    scratch.updateMatrix();
    velarium.setMatrixAt(i, scratch.matrix);
  }
  velarium.instanceMatrix.needsUpdate = true;
  root.add(velarium);

  // -------------------------------------------------------------------------
  // Hanging banners (arcade row + parapet row) and triangular pennants
  // -------------------------------------------------------------------------
  interface BannerInfo {
    x: number;
    z: number;
    topY: number;
    yaw: number;
    width: number;
    height: number;
    phase: number;
    swayScale: number;
  }
  const banners: BannerInfo[] = [];
  const bannerRow = (
    count: number,
    radius: number,
    topY: number,
    width: number,
    height: number,
    swayScale: number,
    angleOffset: number,
  ): void => {
    for (let i = 0; i < count; i += 1) {
      const angle = angleOffset + (i / count) * TAU;
      // Leave the Imperator's box sightline clear for the top row.
      if (swayScale > 0.5 && Math.abs(angleDelta(angle, BOX_ANGLE)) < 0.2) continue;
      banners.push({
        x: Math.cos(angle) * radius,
        z: Math.sin(angle) * radius,
        topY,
        yaw: yawToCentre(angle),
        width,
        height,
        phase: (i * 1.37) % TAU,
        swayScale,
      });
    }
  };
  bannerRow(lowFidelity ? 8 : 16, 17.8, 10.55, 1.2, 2.8, 1, 0);
  bannerRow(lowFidelity ? 6 : 12, 9.35, 1.42, 0.6, 1.15, 0.4, 0.26);

  // Enough segments for the hem to visibly undulate; the top row still hangs
  // from a flat pin line so the cloth never detaches from its pole.
  const bannerGeometry = new THREE.PlaneGeometry(1, 1, lowFidelity ? 6 : 10, lowFidelity ? 12 : 20);
  bannerGeometry.translate(0, -0.5, 0);
  const bannerGroups: { mesh: THREE.InstancedMesh; indices: number[] }[] = [];
  if (bannerArtMaterials.length > 0) {
    const buckets: number[][] = bannerArtMaterials.map(() => []);
    banners.forEach((_, i) => buckets[i % bannerArtMaterials.length].push(i));
    buckets.forEach((indices, art) => {
      if (indices.length === 0) return;
      const mesh = new THREE.InstancedMesh(bannerGeometry, bannerArtMaterials[art], indices.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      root.add(mesh);
      bannerGroups.push({ mesh, indices });
    });
  } else {
    const bannerMesh = new THREE.InstancedMesh(bannerGeometry, bannerWindMat, Math.max(1, banners.length));
    bannerMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    bannerMesh.frustumCulled = false;
    root.add(bannerMesh);
    bannerGroups.push({ mesh: bannerMesh, indices: banners.map((_, i) => i) });
  }
  root.userData.bannerRipple = true;
  root.userData.bannerArtFamilies = bannerArtMaterials.length;

  interface PennantInfo {
    x: number;
    z: number;
    y: number;
    yaw: number;
    phase: number;
  }
  const pennants: PennantInfo[] = [];
  const pennantCount = lowFidelity ? 8 : 14;
  const pennantPoleGeometry = new THREE.CylinderGeometry(0.035, 0.05, 3.1, 5);
  const pennantPoles = new THREE.InstancedMesh(pennantPoleGeometry, darkStoneMat, pennantCount);
  const pennantGeometry = new THREE.BufferGeometry();
  pennantGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([0, 0, 0, 0, 0.72, 0, 1.55, 0.36, 0]),
      3,
    ),
  );
  pennantGeometry.setIndex([0, 1, 2]);
  pennantGeometry.computeVertexNormals();
  const pennantMat = new THREE.MeshStandardMaterial({
    color: 0x7d1622,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const pennantMesh = new THREE.InstancedMesh(pennantGeometry, pennantMat, pennantCount);
  pennantMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pennantMesh.frustumCulled = false;
  for (let i = 0; i < pennantCount; i += 1) {
    const angle = (i / pennantCount) * TAU + 0.11;
    const x = Math.cos(angle) * 19.2;
    const z = Math.sin(angle) * 19.2;
    pennants.push({ x, z, y: 13.6, yaw: yawToCentre(angle) + Math.PI / 2, phase: i * 1.71 });
    scratch.position.set(x, 12.95, z);
    scratch.rotation.set(0, 0, 0);
    scratch.scale.set(1, 1, 1);
    scratch.updateMatrix();
    pennantPoles.setMatrixAt(i, scratch.matrix);
  }
  pennantPoles.instanceMatrix.needsUpdate = true;
  root.add(pennantPoles, pennantMesh);

  // -------------------------------------------------------------------------
  // Gothic cathedral cluster (back-left quadrant)
  // -------------------------------------------------------------------------
  const cathedral = new THREE.Group();
  const cathedralAngle = 3.95;
  cathedral.position.set(Math.cos(cathedralAngle) * 21.2, 0, Math.sin(cathedralAngle) * 21.2);
  cathedral.rotation.y = yawToCentre(cathedralAngle);
  root.add(cathedral);

  const cathedralStoneMat = new THREE.MeshStandardMaterial({
    color: 0x9c9283,
    map: stoneTexture,
    roughness: 0.93,
    metalness: 0.04,
    emissive: 0x0a0908,
    emissiveIntensity: 0.8,
    side: THREE.DoubleSide,
  });

  // The cluster sits just outside the arena's outer wall: its local +Z faces
  // the sand, so the nave is pushed back to keep the facade clear of the cavea.
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.2, 7), cathedralStoneMat);
  plinth.position.set(0, 1.1, -4.8);
  cathedral.add(plinth);

  const nave = new THREE.Mesh(new THREE.BoxGeometry(7.2, 16, 7), cathedralStoneMat);
  nave.position.set(0, 8, -4.6);
  cathedral.add(nave);

  const towerGeometry = new THREE.BoxGeometry(2.6, 19, 2.6);
  const towers = new THREE.InstancedMesh(towerGeometry, cathedralStoneMat, 2);
  for (let i = 0; i < 2; i += 1) {
    scratch.position.set(i === 0 ? -3.6 : 3.6, 9.5, -0.6);
    scratch.rotation.set(0, 0, 0);
    scratch.scale.set(1, 1, 1);
    scratch.updateMatrix();
    towers.setMatrixAt(i, scratch.matrix);
  }
  towers.instanceMatrix.needsUpdate = true;
  cathedral.add(towers);

  const spireGeometry = new THREE.CylinderGeometry(0.05, 1.55, 6.8, 8);
  const spires = new THREE.InstancedMesh(spireGeometry, cathedralStoneMat, 3);
  const spirePlacements: Array<[number, number, number, number]> = [
    [-3.6, 22.4, -0.6, 1],
    [3.6, 22.4, -0.6, 1],
    [0, 20.4, -4.6, 1.15],
  ];
  for (let i = 0; i < spirePlacements.length; i += 1) {
    const [x, y, z, s] = spirePlacements[i];
    scratch.position.set(x, y, z);
    scratch.rotation.set(0, i * 0.4, 0);
    scratch.scale.setScalar(s);
    scratch.updateMatrix();
    spires.setMatrixAt(i, scratch.matrix);
  }
  spires.instanceMatrix.needsUpdate = true;
  cathedral.add(spires);

  const finialGeometry = new THREE.BoxGeometry(0.16, 1.1, 0.16);
  const finialCrossGeometry = new THREE.BoxGeometry(0.75, 0.16, 0.16);
  const finials = new THREE.InstancedMesh(finialGeometry, goldMat, 3);
  const finialCrosses = new THREE.InstancedMesh(finialCrossGeometry, goldMat, 3);
  for (let i = 0; i < spirePlacements.length; i += 1) {
    const [x, y, z] = spirePlacements[i];
    scratch.rotation.set(0, 0, 0);
    scratch.scale.set(1, 1, 1);
    scratch.position.set(x, y + 3.9, z);
    scratch.updateMatrix();
    finials.setMatrixAt(i, scratch.matrix);
    scratch.position.set(x, y + 4.2, z);
    scratch.updateMatrix();
    finialCrosses.setMatrixAt(i, scratch.matrix);
  }
  finials.instanceMatrix.needsUpdate = true;
  finialCrosses.instanceMatrix.needsUpdate = true;
  cathedral.add(finials, finialCrosses);

  // Narrow lit windows on the west front and towers.
  const windowGeometry = new THREE.PlaneGeometry(0.42, 2.1);
  const windowCount = lowFidelity ? 6 : 20;
  const windows = new THREE.InstancedMesh(windowGeometry, windowMat, windowCount);
  let windowIndex = 0;
  const placeWindow = (x: number, y: number, z: number): void => {
    if (windowIndex >= windowCount) return;
    scratch.position.set(x, y, z);
    scratch.rotation.set(0, 0, 0);
    scratch.scale.set(1, 1, 1);
    scratch.updateMatrix();
    windows.setMatrixAt(windowIndex, scratch.matrix);
    windowIndex += 1;
  };
  for (let i = 0; i < 4; i += 1) {
    placeWindow(-2.1, 4.4 + i * 2.9, -0.95);
    placeWindow(2.1, 4.4 + i * 2.9, -0.95);
  }
  if (!lowFidelity) {
    for (let t = 0; t < 2; t += 1) {
      for (let i = 0; i < 3; i += 1) {
        placeWindow(t === 0 ? -3.6 : 3.6, 3.6 + i * 3.4, 0.75);
      }
    }
    // High lantern windows that clear the arcade and read against the sky.
    for (let t = 0; t < 2; t += 1) {
      for (let i = 0; i < 2; i += 1) {
        placeWindow(t === 0 ? -3.6 : 3.6, 13.6 + i * 3.0, 0.75);
      }
    }
  }
  windows.count = windowIndex;
  windows.instanceMatrix.needsUpdate = true;
  cathedral.add(windows);

  const buttressGeometry = new THREE.TorusGeometry(2.0, 0.14, 5, 14, Math.PI * 0.52);
  const buttressCount = lowFidelity ? 2 : 4;
  const buttresses = new THREE.InstancedMesh(buttressGeometry, cathedralStoneMat, buttressCount);
  for (let i = 0; i < buttressCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const offset = Math.floor(i / 2) * 3.2;
    scratch.position.set(side * 5.0, 8.2 + offset, -2.0);
    scratch.rotation.set(0, side * Math.PI * 0.5, side * 0.5);
    scratch.scale.set(1, 1, 1);
    scratch.updateMatrix();
    buttresses.setMatrixAt(i, scratch.matrix);
  }
  buttresses.instanceMatrix.needsUpdate = true;
  cathedral.add(buttresses);

  const rose = new THREE.Mesh(new THREE.CircleGeometry(1.35, 24), roseMat);
  rose.position.set(0, 14.0, -0.94);
  cathedral.add(rose);
  const roseRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.12, 5, 28), darkStoneMat);
  roseRing.position.set(0, 14.0, -1.0);
  cathedral.add(roseRing);

  // -------------------------------------------------------------------------
  // Instanced crowd on the six tiers
  // -------------------------------------------------------------------------
  interface SeatInfo {
    x: number;
    z: number;
    y: number;
    yaw: number;
    phase: number;
    amp: number;
    scale: number;
    /** Wave 23 — seat position around the ring, normalised to 0..1. */
    waveAngle: number;
  }
  const seats: SeatInfo[] = [];
  const seatSpacing = lowFidelity ? 1.65 : 0.27;
  for (let tier = 0; tier < TIER_COUNT; tier += 1) {
    const tierRadius = 10.85 + tier * TIER_DEPTH;
    const tierY = 2.15 + tier * TIER_RISE;
    const count = Math.max(6, Math.floor((TAU * tierRadius) / seatSpacing));
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * TAU + (tier % 2) * 0.5 * (TAU / count);
      if (tier >= 3 && Math.abs(angleDelta(angle, BOX_ANGLE)) < 0.28) continue;
      // Scatter each seat a little in depth and height so the rows read as a
      // packed, uneven silhouette wall rather than perfect concentric rings.
      const rowJitter = Math.sin(i * 1.7 + tier * 2.3) * 0.045;
      const radiusJitter = (((i * 7) % 5) - 2) * 0.022;
      const seatRadius = tierRadius + radiusJitter;
      seats.push({
        x: Math.cos(angle) * seatRadius,
        z: Math.sin(angle) * seatRadius,
        y: tierY + rowJitter,
        yaw: yawToCentre(angle) + (i % 5) * 0.08,
        phase: (i * 0.733 + tier * 1.31) % TAU,
        amp: 0.7 + ((i * 37) % 11) * 0.05,
        scale: 0.92 + ((i * 29 + tier * 7) % 13) * 0.012,
        waveAngle: (((angle % TAU) + TAU) % TAU) / TAU,
      });
    }
  }

  // Seated torso profile: narrow waist, broad shoulders and a neck taper so the
  // mob reads as people rather than posts; the head spheres sit on top.
  const bodyProfile = [
    new THREE.Vector2(0.14, 0),
    new THREE.Vector2(0.2, 0.2),
    new THREE.Vector2(0.24, 0.4),
    new THREE.Vector2(0.15, 0.55),
  ];
  const crowdBodyGeometry = new THREE.LatheGeometry(bodyProfile, lowFidelity ? 4 : 5);
  const crowdHeadGeometry = new THREE.SphereGeometry(0.125, lowFidelity ? 4 : 6, lowFidelity ? 3 : 4);
  const crowdBody = new THREE.InstancedMesh(crowdBodyGeometry, crowdBodyMat, seats.length);
  const crowdHead = new THREE.InstancedMesh(crowdHeadGeometry, crowdHeadMat, seats.length);
  crowdBody.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  crowdHead.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  crowdBody.frustumCulled = false;
  crowdHead.frustumCulled = false;

  const bodyPalette = [
    0x241f2a, 0x2b1f26, 0x1e2634, 0x332218, 0x38202a,
    0x252f3a, 0x302a1c, 0x1c1822, 0x3d1c24, 0x26323a,
  ];
  const headPalette = [0x5d4636, 0x6b5240, 0x7a5c46, 0x524032, 0x84654c, 0x60493a];
  for (let i = 0; i < seats.length; i += 1) {
    scratchColor.setHex(bodyPalette[i % bodyPalette.length]);
    crowdBody.setColorAt(i, scratchColor);
    scratchColor.setHex(headPalette[i % headPalette.length]);
    crowdHead.setColorAt(i, scratchColor);
  }
  if (crowdBody.instanceColor) crowdBody.instanceColor.needsUpdate = true;
  if (crowdHead.instanceColor) crowdHead.instanceColor.needsUpdate = true;

  // Raised arms — one per seat, zero-scaled until the crowd ola band or a
  // victory roar passes. A small tapered cylinder pivots at the shoulder and
  // reuses the crowd's cloth palette (lifted a little so it reads in the dark).
  const crowdArmGeometry = new THREE.CylinderGeometry(0.03, 0.048, 0.46, lowFidelity ? 4 : 5);
  crowdArmGeometry.translate(0, 0.23, 0);
  const crowdArm = new THREE.InstancedMesh(crowdArmGeometry, crowdBodyMat, seats.length);
  crowdArm.name = 'arena_crowd_arms';
  crowdArm.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  crowdArm.frustumCulled = false;
  for (let i = 0; i < seats.length; i += 1) {
    scratchColor.setHex(bodyPalette[i % bodyPalette.length]).offsetHSL(0, 0, 0.09);
    crowdArm.setColorAt(i, scratchColor);
    scratch.position.set(seats[i].x, seats[i].y, seats[i].z);
    scratch.rotation.set(0, 0, 0);
    scratch.scale.set(0.0001, 0.0001, 0.0001);
    scratch.updateMatrix();
    crowdArm.setMatrixAt(i, scratch.matrix);
  }
  if (crowdArm.instanceColor) crowdArm.instanceColor.needsUpdate = true;
  crowdArm.instanceMatrix.needsUpdate = true;
  root.add(crowdBody, crowdHead, crowdArm);

  // ------------------------------------------------------------------------
  // Immersive-cast crowd seats: sparse ring anchors handed to the host so a
  // handful of recognisable skinned spectators stands among the instanced mob.
  // Anchors are spread across the tiers (never inside the imperial boxes) and
  // keep a minimum angular distance so silhouettes never merge.
  // ------------------------------------------------------------------------
  interface CrowdCastSlot {
    group: THREE.Group;
    baseY: number;
    phase: number;
    waveAngle: number;
  }
  const crowdCastSlots: CrowdCastSlot[] = [];
  if ((crowdCastSeats ?? 0) > 0) {
    const budget = Math.min(crowdCastSeats ?? 0, 24);
    const stride = Math.max(1, Math.floor(seats.length / budget));
    // De-duplicate per tier: stacked decks may share a bearing, neighbours on
    // the same tier must stay clearly separated so silhouettes never merge.
    const usedByTier = new Map<number, number[]>();
    const tierOf = (seat: { y: number }): number => Math.round((seat.y - 2.15) / TIER_RISE);
    for (let i = 0; crowdCastSlots.length < budget && i < seats.length * 4; i += 1) {
      const seat = seats[(i * stride) % seats.length];
      const angle = Math.atan2(seat.z, seat.x);
      const tier = tierOf(seat);
      const used = usedByTier.get(tier) ?? [];
      if (used.some((other) => Math.abs(angleDelta(angle, other)) < 0.3)) continue;
      used.push(angle);
      usedByTier.set(tier, used);
      const group = new THREE.Group();
      group.name = 'arena_crowd_cast_slot_' + crowdCastSlots.length;
      group.position.set(seat.x, seat.y, seat.z);
      group.rotation.y = seat.yaw;
      group.visible = false;
      root.add(group);
      crowdCastSlots.push({ group, baseY: seat.y, phase: seat.phase, waveAngle: seat.waveAngle });
    }
    root.userData.crowdCastSeatCount = crowdCastSlots.length;
  }
  const getCrowdCastSlots = (): ReadonlyArray<{ group: THREE.Group; baseY: number }> =>
    crowdCastSlots.map((slot) => ({ group: slot.group, baseY: slot.baseY }));

  // -------------------------------------------------------------------------
  // Bronze tripod braziers, flames, embers and lights
  // -------------------------------------------------------------------------
  const brazierCount = lowFidelity ? 4 : 6;
  const brazierPlaces: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < brazierCount; i += 1) {
    const angle = Math.PI / 4 + (i / brazierCount) * TAU;
    brazierPlaces.push({ x: Math.cos(angle) * 8.5, z: Math.sin(angle) * 8.5 });
  }

  const bowlProfile = [
    new THREE.Vector2(0.06, 0),
    new THREE.Vector2(0.3, 0.09),
    new THREE.Vector2(0.47, 0.3),
    new THREE.Vector2(0.5, 0.52),
    new THREE.Vector2(0.4, 0.64),
    new THREE.Vector2(0.33, 0.6),
  ];
  const bowlGeometry = new THREE.LatheGeometry(bowlProfile, 14);
  // t85 (trial C): the lifted arena lighting also warmed the bronze bowl into
  // the crimson-cloth ledger's orange band (R > 1.9 G on 273 px of the settled
  // fatality frame). Cool the bowl's bronze a touch (G 0x5a -> 0x6e) so it reads
  // as bronze, not cloth, without dimming the pit. Disposed via the root walk.
  const bowlMat = bronzeMat.clone();
  bowlMat.color.setHex(0x8a6e3a);
  const bowls = new THREE.InstancedMesh(bowlGeometry, bowlMat, brazierCount);
  const legGeometry = new THREE.CylinderGeometry(0.05, 0.065, 1.2, 5);
  const legs = new THREE.InstancedMesh(legGeometry, bronzeMat, brazierCount * 3);
  const braceGeometry = new THREE.TorusGeometry(0.34, 0.035, 4, 12);
  const braces = new THREE.InstancedMesh(braceGeometry, bronzeMat, brazierCount);
  const flameGeometry = new THREE.ConeGeometry(0.3, 0.85, 7);
  flameGeometry.translate(0, 0.425, 0);
  const flames = new THREE.InstancedMesh(flameGeometry, flameMat, brazierCount * 2);
  flames.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flames.frustumCulled = false;

  for (let b = 0; b < brazierCount; b += 1) {
    const place = brazierPlaces[b];
    scratch.rotation.set(0, 0, 0);
    scratch.scale.set(1, 1, 1);
    scratch.position.set(place.x, 1.1, place.z);
    scratch.updateMatrix();
    bowls.setMatrixAt(b, scratch.matrix);

    for (let l = 0; l < 3; l += 1) {
      const angle = (l / 3) * TAU + b;
      scratch.position.set(place.x + Math.cos(angle) * 0.28, 0.58, place.z + Math.sin(angle) * 0.28);
      scratch.rotation.set(Math.sin(angle) * 0.16, 0, -Math.cos(angle) * 0.16);
      scratch.scale.set(1, 1, 1);
      scratch.updateMatrix();
      legs.setMatrixAt(b * 3 + l, scratch.matrix);
    }

    scratch.position.set(place.x, 0.42, place.z);
    scratch.rotation.set(Math.PI / 2, 0, 0);
    scratch.scale.set(1, 1, 1);
    scratch.updateMatrix();
    braces.setMatrixAt(b, scratch.matrix);

    scratchColor.setHex(0xff7a1e);
    flames.setColorAt(b * 2, scratchColor);
    scratchColor.setHex(0xffd27a);
    flames.setColorAt(b * 2 + 1, scratchColor);
  }
  for (const mesh of [bowls, legs, braces]) mesh.instanceMatrix.needsUpdate = true;
  if (flames.instanceColor) flames.instanceColor.needsUpdate = true;
  bowls.castShadow = !lowFidelity;
  root.add(bowls, legs, braces, flames);

  // Rising brazier embers.
  const emberCount = lowFidelity ? 36 : 90;
  const emberPositions = new Float32Array(emberCount * 3);
  const emberSpeeds = new Float32Array(emberCount);
  const emberBaseY = new Float32Array(emberCount);
  const emberPhases = new Float32Array(emberCount);
  const emberBrazier = new Int16Array(emberCount);
  for (let i = 0; i < emberCount; i += 1) {
    const b = i % brazierCount;
    const place = brazierPlaces[b];
    const angle = (i * 2.399) % TAU;
    const spread = 0.12 + (i % 5) * 0.05;
    emberPositions[i * 3] = place.x + Math.cos(angle) * spread;
    emberPositions[i * 3 + 1] = 2.0 + ((i * 7) % 13) * 0.15;
    emberPositions[i * 3 + 2] = place.z + Math.sin(angle) * spread;
    emberSpeeds[i] = 0.25 + ((i * 13) % 9) * 0.06;
    emberBaseY[i] = 1.75;
    emberPhases[i] = angle;
    emberBrazier[i] = b;
  }
  const emberGeometry = new THREE.BufferGeometry();
  emberGeometry.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
  // Soft radial sprite shared by the embers, crowd flashes and victory burst.
  const flashTexture = texture(32, 32, drawFlashTexture);
  const emberMaterial = new THREE.PointsMaterial({
    color: 0xff8a3a,
    size: 0.07,
    map: flashTexture,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const embers = new THREE.Points(emberGeometry, emberMaterial);
  embers.frustumCulled = false;
  root.add(embers);

  // -------------------------------------------------------------------------
  // Crowd camera flashes (one additive Points draw call) and the drifting
  // sand/dust mote layer. Both use preallocated arrays only.
  // -------------------------------------------------------------------------
  const flashCount = lowFidelity
    ? CROWD_FLASH_COUNT_LOW_FIDELITY
    : CROWD_FLASH_COUNT;
  const flashPositions = new Float32Array(flashCount * 3);
  const flashColors = new Float32Array(flashCount * 3);
  const flashTint = new Float32Array(flashCount * 3);
  const flashOffsets = new Float32Array(flashCount);
  const flashRates = new Float32Array(flashCount);
  {
    const flashRand = seededRandom(0xf1a5);
    const stride = Math.max(1, Math.floor(seats.length / flashCount));
    const start = Math.floor(flashRand() * Math.max(1, seats.length));
    for (let i = 0; i < flashCount; i += 1) {
      const seat = seats[(start + i * stride) % seats.length];
      const p = i * 3;
      flashPositions[p] = seat.x * 0.985 + (flashRand() - 0.5) * 0.18;
      flashPositions[p + 1] = seat.y + 0.6 + flashRand() * 0.16;
      flashPositions[p + 2] = seat.z * 0.985 + (flashRand() - 0.5) * 0.18;
      const golden = flashRand() > 0.45;
      flashTint[p] = 1;
      flashTint[p + 1] = golden ? 0.84 + flashRand() * 0.08 : 0.95 + flashRand() * 0.05;
      flashTint[p + 2] = golden ? 0.58 + flashRand() * 0.14 : 0.84 + flashRand() * 0.14;
      flashOffsets[i] = 0.18 + flashRand() * 0.82;
      flashRates[i] = 0.78 + flashRand() * 0.5;
    }
  }
  const flashGeometry = new THREE.BufferGeometry();
  const flashPositionAttr = new THREE.BufferAttribute(flashPositions, 3);
  flashPositionAttr.setUsage(THREE.StaticDrawUsage);
  const flashColorAttr = new THREE.BufferAttribute(flashColors, 3);
  flashColorAttr.setUsage(THREE.DynamicDrawUsage);
  flashGeometry.setAttribute('position', flashPositionAttr);
  flashGeometry.setAttribute('color', flashColorAttr);
  const flashMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    map: flashTexture,
    size: 0.62,
    sizeAttenuation: true,
    transparent: true,
    opacity: 1,
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const crowdFlashes = new THREE.Points(flashGeometry, flashMaterial);
  crowdFlashes.name = 'arena_crowd_flashes';
  crowdFlashes.frustumCulled = false;
  root.add(crowdFlashes);

  const sandMoteCount = lowFidelity
    ? SAND_MOTE_COUNT_LOW_FIDELITY
    : SAND_MOTE_COUNT;
  const motePositions = new Float32Array(sandMoteCount * 3);
  const moteBaseX = new Float32Array(sandMoteCount);
  const moteBaseZ = new Float32Array(sandMoteCount);
  const moteBaseY = new Float32Array(sandMoteCount);
  const motePhases = new Float32Array(sandMoteCount);
  const moteSpeeds = new Float32Array(sandMoteCount);
  {
    const moteRand = seededRandom(0x5a4d);
    for (let i = 0; i < sandMoteCount; i += 1) {
      const angle = moteRand() * TAU;
      const radius = 0.6 + Math.sqrt(moteRand()) * 7.4;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const baseY = moteRand() * 2.2;
      moteBaseX[i] = x;
      moteBaseZ[i] = z;
      moteBaseY[i] = baseY;
      motePhases[i] = moteRand() * TAU;
      moteSpeeds[i] = 0.55 + moteRand() * 0.9;
      motePositions[i * 3] = x;
      motePositions[i * 3 + 1] = 0.14 + baseY;
      motePositions[i * 3 + 2] = z;
    }
  }
  const moteGeometry = new THREE.BufferGeometry();
  const motePositionAttr = new THREE.BufferAttribute(motePositions, 3);
  motePositionAttr.setUsage(THREE.DynamicDrawUsage);
  moteGeometry.setAttribute('position', motePositionAttr);
  const moteMaterial = new THREE.PointsMaterial({
    color: 0xe4c892,
    map: flashTexture,
    size: 0.075,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sandMotes = new THREE.Points(moteGeometry, moteMaterial);
  sandMotes.name = 'arena_sand_motes';
  sandMotes.frustumCulled = false;
  root.add(sandMotes);

  const brazierLights: THREE.PointLight[] = [];
  // Two warm pools keep the whole set within a six-light scene budget
  // (hemi + key + rim from the host, plus these and the Imperator spot).
  const lightBrazierIndices = [0, 3];
  for (const index of lightBrazierIndices) {
    if (index >= brazierPlaces.length) continue;
    const place = brazierPlaces[index];
    const light = new THREE.PointLight(0xff8a44, lowFidelity ? 9 : 12, 11, 2);
    light.position.set(place.x, 2.5, place.z);
    root.add(light);
    brazierLights.push(light);
  }

  // -------------------------------------------------------------------------
  // Imperator's box overlooking the main gate
  // -------------------------------------------------------------------------
  const boxGroup = new THREE.Group();
  boxGroup.position.set(0, 0, -14.0);
  boxGroup.rotation.y = 0;
  root.add(boxGroup);

  const boxPedestal = new THREE.Mesh(new THREE.BoxGeometry(8.6, 5.0, 4.6), darkStoneMat);
  boxPedestal.position.set(0, 2.5, 0);
  boxGroup.add(boxPedestal);

  const boxFloor = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.24, 4.6), goldMat);
  boxFloor.position.set(0, 5.12, 0);
  boxGroup.add(boxFloor);

  const balusterGeometry = new THREE.BoxGeometry(0.12, 0.9, 0.12);
  const balusters = new THREE.InstancedMesh(balusterGeometry, goldMat, 11);
  for (let i = 0; i < 11; i += 1) {
    scratch.position.set(-4 + i * 0.8, 5.7, 2.2);
    scratch.rotation.set(0, 0, 0);
    scratch.scale.set(1, 1, 1);
    scratch.updateMatrix();
    balusters.setMatrixAt(i, scratch.matrix);
  }
  balusters.instanceMatrix.needsUpdate = true;
  boxGroup.add(balusters);
  const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 0.18), goldMat);
  balconyRail.position.set(0, 6.18, 2.2);
  boxGroup.add(balconyRail);

  const canopyPostGeometry = new THREE.CylinderGeometry(0.09, 0.11, 4.4, 8);
  const canopyPosts = new THREE.InstancedMesh(canopyPostGeometry, goldMat, 4);
  let postIndex = 0;
  for (const x of [-4.0, 4.0]) {
    for (const z of [-1.9, 1.9]) {
      scratch.position.set(x, 7.4, z);
      scratch.rotation.set(0, 0, 0);
      scratch.scale.set(1, 1, 1);
      scratch.updateMatrix();
      canopyPosts.setMatrixAt(postIndex, scratch.matrix);
      postIndex += 1;
    }
  }
  canopyPosts.instanceMatrix.needsUpdate = true;
  boxGroup.add(canopyPosts);

  const boxCanopy = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 5.4), velariumMat);
  boxCanopy.position.set(0, 9.68, 0);
  boxGroup.add(boxCanopy);
  const boxCanopyTrim = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.1, 5.7), goldMat);
  boxCanopyTrim.position.set(0, 9.54, 0);
  boxGroup.add(boxCanopyTrim);
  const boxValance = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 0.72), bannerMat);
  boxValance.position.set(0, 9.16, 2.72);
  boxGroup.add(boxValance);

  const throneSeat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 1.6), goldMat);
  throneSeat.position.set(0, 6.05, 0.2);
  boxGroup.add(throneSeat);
  const throneCushion = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.14, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x6b0f18, roughness: 0.72, metalness: 0.08 }),
  );
  throneCushion.position.set(0, 6.23, 0.2);
  boxGroup.add(throneCushion);
  const throneBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.3, 0.2), goldMat);
  throneBack.position.set(0, 7.25, -0.62);
  boxGroup.add(throneBack);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 1.2), goldMat);
    arm.position.set(side * 0.92, 6.42, 0.2);
    boxGroup.add(arm);
  }

  const boxBanner = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.2), bannerMat);
  boxBanner.position.set(0, 7.5, -1.68);
  boxGroup.add(boxBanner);

  const imperatorHolo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.028, 6, 44), imperatorHoloMat);
  imperatorHolo.name = 'arena_imperator_holo';
  imperatorHolo.position.set(0, 8.55, 0);
  imperatorHolo.rotation.x = Math.PI / 2;
  boxGroup.add(imperatorHolo);

  const boxSpot = new THREE.SpotLight(
    0xffd9a0,
    imperatorPresent ? BOX_SPOT_PRESENT_INTENSITY : BOX_SPOT_ABSENT_INTENSITY,
    26,
    0.5,
    0.6,
    2,
  );
  boxSpot.name = 'arena_box_spot';
  boxSpot.position.set(0, 11.4, 1.2);
  boxSpot.target.position.set(0, 6.1, 0.2);
  // A slightly wider cone (was 0.5 rad) keeps both flanking Praetorians inside
  // the existing box spotlight pool now that the court stands on the dais.
  boxSpot.angle = 0.68;
  boxSpot.castShadow = false;
  boxGroup.add(boxSpot, boxSpot.target);

  // Raised tribunal step in front of the throne. Its top sits at local
  // y = 6.24, the height the court rigs stand at, so the Imperator reads at
  // the centre of the 36-degree Imperator shot above the balcony rail.
  const boxDais = new THREE.Mesh(new THREE.BoxGeometry(7.4, 1.0, 1.06), darkStoneMat);
  boxDais.name = 'arena_imperial_dais';
  boxDais.position.set(0, 5.74, 1.53);
  boxDais.receiveShadow = !lowFidelity;
  boxGroup.add(boxDais);
  const boxDaisTrim = new THREE.Mesh(new THREE.BoxGeometry(7.48, 0.09, 0.07), goldMat);
  boxDaisTrim.position.set(0, 6.2, 2.035);
  boxGroup.add(boxDaisTrim);

  // -------------------------------------------------------------------------
  // The Imperial court: Imperator + two Praetorian guards
  // -------------------------------------------------------------------------
  // Built from the shared articulated rigs so they stay consistent with every
  // other character, but they are decorative: they never leave the box, never
  // cast shadows on the software path and only run idle / short reactions.
  const courtGroup = new THREE.Group();
  courtGroup.name = 'arena_imperial_court';
  boxGroup.add(courtGroup);

  const IMPERATOR_REST = { x: 0, y: 6.24, z: 1.45 } as const;
  const PRAETORIAN_REST = [
    { x: -2.6, y: 6.24, z: 1.32 },
    { x: 2.6, y: 6.24, z: 1.32 },
  ] as const;

  const imperatorRig: ArticulatedActorRig = buildArticulatedHumanoid({
    archetype: 'imperator',
    visualTheme: 'imperial_gold',
    weaponKind: 'none',
    hasShield: false,
    scale: IMPERATOR_RIG_SCALE,
    castShadow: !lowFidelity,
    receiveShadow: false,
    weaponGlow: lowFidelity ? 0 : 1,
  });
  imperatorRig.root.name = IMPERATOR_OBJECT_NAME;
  imperatorRig.root.position.set(IMPERATOR_REST.x, IMPERATOR_REST.y, IMPERATOR_REST.z);
  // Local +Z faces the sand; the box itself sits at z = -14 with no yaw.
  imperatorRig.root.rotation.y = 0;
  courtGroup.add(imperatorRig.root);
  const imperatorCtrl: ActorAnimController = createActorAnimController(imperatorRig, {
    initialState: 'idle',
    phaseOffset: 0.35,
  });

  const guardRigs: ArticulatedActorRig[] = [];
  const guardCtrls: ActorAnimController[] = [];
  for (let i = 0; i < 2; i += 1) {
    const rest = PRAETORIAN_REST[i];
    const rig = buildArticulatedHumanoid({
      archetype: 'praetorian',
      visualTheme: 'imperial_gold',
      weaponKind: 'halberd',
      hasShield: true,
      scale: PRAETORIAN_RIG_SCALE,
      castShadow: !lowFidelity,
      receiveShadow: false,
      weaponGlow: lowFidelity ? 0.35 : 1,
    });
    rig.root.name = PRAETORIAN_OBJECT_NAMES[i];
    rig.root.position.set(rest.x, rest.y, rest.z);
    rig.root.rotation.y = 0;
    courtGroup.add(rig.root);
    guardRigs.push(rig);
    guardCtrls.push(
      createActorAnimController(rig, {
        initialState: 'idle',
        phaseOffset: 1.7 + i * 1.15,
      }),
    );
  }

  // Reaction timeline (seconds since the last trigger). `reactionKind` is null
  // at rest; a new trigger simply overwrites the running beat (latest wins).
  let reactionKind: ImperatorReaction | null = null;
  let reactionTime = 0;
  let reactionPulse = 0;
  const REACTION_VARIANTS: Record<ImperatorReaction, AttackVariant> = {
    approve: 'cast',
    rage: 'slam',
    awe: 'overhead',
  };

  // -------------------------------------------------------------------------
  // Victory ember burst (preallocated particle pool)
  // -------------------------------------------------------------------------
  const burstCount = lowFidelity ? 60 : 150;
  const burstDuration = 2.4;
  let burstLife = 0;
  const burstPositions = new Float32Array(burstCount * 3);
  const burstVelocities = new Float32Array(burstCount * 3);
  const burstGeometry = new THREE.BufferGeometry();
  burstGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(burstPositions, 3).setUsage(THREE.DynamicDrawUsage),
  );
  const burstMaterial = new THREE.PointsMaterial({
    color: 0xffa04a,
    size: 0.14,
    map: flashTexture,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const burstPoints = new THREE.Points(burstGeometry, burstMaterial);
  burstPoints.frustumCulled = false;
  burstPoints.visible = false;
  root.add(burstPoints);

  // -------------------------------------------------------------------------
  // Laurel shower — instanced rose and gold petals drifting down on a victory
  // (preallocated; nothing allocates or draws while the shower is idle)
  // -------------------------------------------------------------------------
  const petalCount = lowFidelity ? LAUREL_PETAL_COUNT_LOW_FIDELITY : LAUREL_PETAL_COUNT;
  const petalGeometry = new THREE.PlaneGeometry(0.12, 0.2);
  const petalMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    fog: false,
  });
  const petalMesh = new THREE.InstancedMesh(petalGeometry, petalMaterial, petalCount);
  petalMesh.name = 'arena_laurel_petals';
  petalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  petalMesh.frustumCulled = false;
  petalMesh.visible = false;
  const petalColors = [0xd4a44a, 0xf0c060, 0xc0392b, 0xe56b6b, 0xf5e6c8, 0xb83232];
  const petalPositions = new Float32Array(petalCount * 3);
  const petalDrift = new Float32Array(petalCount * 3);
  const petalPhase = new Float32Array(petalCount);
  const petalTint = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i += 1) {
    scratchColor.setHex(petalColors[i % petalColors.length]);
    petalMesh.setColorAt(i, scratchColor);
    petalPhase[i] = Math.random() * TAU;
    petalTint[i] = 0.8 + Math.random() * 1.8;
  }
  if (petalMesh.instanceColor) petalMesh.instanceColor.needsUpdate = true;
  root.add(petalMesh);

  // -------------------------------------------------------------------------
  // Animation state
  // -------------------------------------------------------------------------
  let pulse = 0;
  let sealSpin = 0;
  /** Wave 23 — seconds into the crowd "ola" lap, or -1 when idle. */
  let waveTimer = -1;
  let waveKind: CrowdWaveKind = 'cheer';
  const crowdWaveState: CrowdWaveState = { kind: 'cheer', active: false, progress: 0, liftedSeats: 0, raisedArms: 0, peakLift: 0 };
  /** Laurel shower: seconds left of the victory petal fall, 0 when idle. */
  let petalTimer = 0;
  const flameCount = brazierCount * 2;

  const setRitualLevel = (level: number): void => {
    ritualLevel = Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 1;
  };

  const update = (rawDt: number, rawElapsed: number): void => {
    if (disposed) return;
    const dt = Math.min(0.1, Math.max(0, rawDt));
    const elapsed = Number.isFinite(rawElapsed) ? rawElapsed : 0;
    const motionScale = reducedMotion ? 0.18 : 1;
    bannerWind.time.value = elapsed;
    bannerWind.strength.value = reducedMotion ? 0.3 : 0.8 + crowdFervor * 0.5 + pulse * 0.7;
    pulse = Math.max(0, pulse - dt * 0.42);
    if (waveTimer >= 0) {
      waveTimer += dt;
      if (waveTimer >= CROWD_WAVE_DURATION) waveTimer = -1;
    }
    const waveActive = waveTimer >= 0 && !reducedMotion;
    const waveProgress = waveActive ? waveTimer / CROWD_WAVE_DURATION : 0;
    let waveLiftedSeats = 0;
    let waveRaisedArms = 0;
    let wavePeakLift = 0;

    // Imperator reaction timeline: ramp in, hold, settle. A newer trigger
    // overwrites the running beat, and the animator is parked back on idle
    // when the envelope closes.
    if (reactionKind !== null) {
      reactionTime += dt;
      const k = reactionTime / IMPERATOR_REACTION_DURATION;
      if (k >= 1) {
        reactionKind = null;
        reactionTime = 0;
        reactionPulse = 0;
        imperatorCtrl.setState('idle');
      } else {
        const rise = Math.min(1, k / 0.14);
        const fall = Math.min(1, (1 - k) / 0.26);
        const env = Math.min(rise, fall);
        reactionPulse = env * env * (3 - 2 * env);
      }
    } else {
      reactionPulse = 0;
    }

    // Sky drift and corona breathe.
    skyDome.rotation.y += dt * 0.006 * (reducedMotion ? 0.15 : 1);
    // Oscillate instead of orbiting: the eclipse must stay in the playable
    // frame, drifting about +/-11 degrees around the main-gate azimuth.
    skyDrift.rotation.y = Math.sin(elapsed * 0.02) * (reducedMotion ? 0.06 : 0.2);
    coronaMaterial.opacity = lowFidelity
      ? 0.58 + Math.sin(elapsed * 0.7) * 0.06 + pulse * 0.2
      : 0.8 + Math.sin(elapsed * 0.7) * 0.07 + pulse * 0.2;
    eclipseMesh.scale.setScalar(1 + Math.sin(elapsed * 0.5) * 0.004);

    // Holographic ritual.
    const ringFlare = 1 + pulse * 0.24;
    for (let i = 0; i < holoRings.length; i += 1) {
      const ring = holoRings[i];
      ring.pivot.visible = ritualLevel > 0.004;
      ring.spin += dt * ring.spinSpeed * motionScale;
      ring.plane.rotation.z = ring.spin;
      const wobble = reducedMotion ? 0 : Math.sin(elapsed * 0.45 + i * 1.7) * 0.03;
      ring.plane.scale.setScalar(ring.baseSize * ringFlare * (1 + wobble));
    }
    if (holoRingMat) {
      holoRingMat.opacity = (0.74 + Math.sin(elapsed * 1.4) * 0.05 + pulse * 0.16) * ritualLevel;
    }
    if (sealMesh && sealMat) {
      sealMesh.visible = ritualLevel > 0.004;
      sealSpin += dt * 0.03 * motionScale;
      sealMesh.rotation.z = sealSpin;
      sealMesh.scale.setScalar(1 + Math.sin(elapsed * 1.1) * (reducedMotion ? 0.004 : 0.014) + pulse * 0.035);
      sealMat.opacity = (0.76 + Math.sin(elapsed * 1.25) * 0.05 + pulse * 0.16) * ritualLevel;
    }

    // Crowd: per-seat bob, faster and larger with fervour.
    const bobAmp = (0.022 + crowdFervor * 0.075 + pulse * 0.05) * (reducedMotion ? 0.35 : 1);
    const bobSpeed = (1.5 + crowdFervor * 3.2) * (reducedMotion ? 0.45 : 1);
    for (let i = 0; i < seats.length; i += 1) {
      const seat = seats[i];
      const bob = Math.sin(elapsed * bobSpeed + seat.phase) * bobAmp * seat.amp;
      // Wave 23 — the "ola": while a lap is running, the band of seats nearest
      // the travelling head rises (smooth band × a sine envelope over the lap),
      // so the mob visibly comes to its feet and rolls round the cavea on every
      // Crowd Surge. Skipped entirely under reduced motion.
      let waveLift = 0;
      let waveStrength = 0;
      let laughShake = 0;
      if (waveActive) {
        waveStrength = crowdWaveStrength(waveKind, waveProgress, seat.waveAngle);
        const waveLiftPeak = waveKind === 'laugh' ? CROWD_LAUGH_LIFT : CROWD_WAVE_LIFT;
        waveLift = waveStrength * waveLiftPeak;
        if (waveKind === 'laugh') {
          // Mockery buckles the shoulders: a fast, per-seat shiver under the
          // lifted body makes it read as laughing, not simply a slower cheer.
          laughShake = Math.sin(elapsed * 31 + seat.phase) * 0.052 * waveStrength;
        }
        if (waveLift > wavePeakLift) wavePeakLift = waveLift;
        if (waveLift > 0.006) waveLiftedSeats += 1;
        if (waveStrength > 0.012) waveRaisedArms += 1;
      }
      const seatX = seat.x + laughShake;
      const seatZ = seat.z + laughShake * 0.3;
      scratch.position.set(seatX, seat.y + bob + waveLift, seatZ);
      scratch.rotation.set(0, seat.yaw + Math.sin(elapsed * 0.8 + seat.phase) * 0.06, laughShake);
      scratch.scale.set(seat.scale, seat.scale, seat.scale);
      scratch.updateMatrix();
      crowdBody.setMatrixAt(i, scratch.matrix);
      scratch.position.set(
        seatX,
        seat.y + 0.65 * seat.scale + bob * 1.15 + waveLift * 1.08,
        seatZ,
      );
      scratch.updateMatrix();
      crowdHead.setMatrixAt(i, scratch.matrix);
      // Crowd arms: raised within the ola band, and across the whole cavea
      // while the victory pulse roar is fresh (pulse falls from 1 to 0.45 in
      // ~1.3 s). Zero-scaled otherwise; skipped under reduced motion.
      // The roar lingers: fully up from pulse 0.8, fading to nothing by 0.2.
      const roar =
        !reducedMotion && pulse > 0.2 ? Math.min(1, (pulse - 0.2) / 0.6) : 0;
      const armStrength = Math.max(waveStrength, roar);
      if (armStrength > 0.01) {
        // One raised arm per seat, offset to the side so it clears the head and
        // reads as an arm rather than a hat, tilted outward in the seat's frame.
        const armSide = 0.17 * seat.scale;
        scratch.position.set(
          seatX + Math.cos(seat.yaw) * armSide,
          seat.y + 0.5 * seat.scale + bob + waveLift,
          seatZ - Math.sin(seat.yaw) * armSide,
        );
        scratch.rotation.set(0, seat.yaw, -0.32 + laughShake);
        scratch.scale.set(seat.scale, seat.scale * (0.7 + 0.4 * armStrength), seat.scale);
      } else {
        scratch.position.set(seat.x, seat.y, seat.z);
        scratch.rotation.set(0, 0, 0);
        scratch.scale.set(0.0001, 0.0001, 0.0001);
      }
      scratch.updateMatrix();
      crowdArm.setMatrixAt(i, scratch.matrix);
    }
    crowdBody.instanceMatrix.needsUpdate = true;
    crowdHead.instanceMatrix.needsUpdate = true;
    crowdArm.instanceMatrix.needsUpdate = true;
    crowdWaveState.kind = waveKind;
    crowdWaveState.active = waveActive;
    crowdWaveState.progress = waveActive ? waveProgress : 0;
    crowdWaveState.liftedSeats = waveLiftedSeats;
    crowdWaveState.raisedArms = waveRaisedArms;
    crowdWaveState.peakLift = wavePeakLift;

    // Skinned cast spectators ride the same fervor bob and ola lift as the
    // instanced mob (slightly amplified so they read as standing fans).
    for (let i = 0; i < crowdCastSlots.length; i += 1) {
      const slot = crowdCastSlots[i];
      if (!slot.group.visible) continue;
      // t54 — fervor lifts the high-res seats too: a bigger bounce as the stands
      // heat up, plus a quick hop on a victory pulse (big hit / death).
      const bob = Math.sin(elapsed * bobSpeed + slot.phase) * bobAmp * (1.35 + crowdFervor * 0.9);
      const hop = pulse > 0.05 ? Math.max(0, Math.sin(elapsed * 9 + slot.phase)) * pulse * (0.24 + crowdFervor * 0.22) : 0;
      let lift = 0;
      if (waveActive) {
        const strength = crowdWaveStrength(waveKind, waveProgress, slot.waveAngle);
        lift = strength * (waveKind === 'laugh' ? CROWD_LAUGH_LIFT : CROWD_WAVE_LIFT);
      }
      slot.group.position.y = slot.baseY + bob + lift + hop;
    }

    // Banners sway from their top edge; a victory pulse whips them.
    const swayAmp = (0.035 + crowdFervor * 0.05) * (reducedMotion ? 0.3 : 1) + pulse * 0.28;
    for (const group of bannerGroups) {
      for (let j = 0; j < group.indices.length; j += 1) {
        const banner = banners[group.indices[j]];
        const sway = Math.sin(elapsed * (1.4 + crowdFervor * 1.6) + banner.phase) * swayAmp * banner.swayScale;
        const twist = Math.cos(elapsed * 1.1 + banner.phase * 1.4) * swayAmp * 0.6 * banner.swayScale;
        scratch.position.set(banner.x, banner.topY, banner.z);
        scratch.rotation.set(sway, banner.yaw, twist);
        scratch.scale.set(banner.width, banner.height, 1);
        scratch.updateMatrix();
        group.mesh.setMatrixAt(j, scratch.matrix);
      }
      group.mesh.instanceMatrix.needsUpdate = true;
    }

    for (let i = 0; i < pennants.length; i += 1) {
      const pennant = pennants[i];
      const flutter = Math.sin(elapsed * 3.1 + pennant.phase) * (reducedMotion ? 0.02 : 0.14);
      scratch.position.set(pennant.x, pennant.y, pennant.z);
      scratch.rotation.set(0, pennant.yaw + flutter, Math.sin(elapsed * 2.3 + pennant.phase) * 0.08);
      scratch.scale.set(1, 1, 1);
      scratch.updateMatrix();
      pennantMesh.setMatrixAt(i, scratch.matrix);
    }
    pennantMesh.instanceMatrix.needsUpdate = true;

    // Flames flicker above each brazier.
    for (let i = 0; i < flameCount; i += 1) {
      const b = Math.floor(i / 2);
      const inner = i % 2 === 1;
      const place = brazierPlaces[b];
      const flicker =
        1 +
        Math.sin(elapsed * (9.5 + (i % 3) * 1.3) + i * 1.7) * 0.13 * (reducedMotion ? 0.4 : 1) +
        Math.sin(elapsed * 17.7 + i * 0.9) * 0.06 * (reducedMotion ? 0.4 : 1);
      const scale = (inner ? 0.56 : 1) * flicker * (1 + pulse * 0.3);
      scratch.position.set(place.x, 1.68, place.z);
      scratch.rotation.set(0, i * 1.1 + Math.sin(elapsed * 1.3 + i) * 0.2, 0);
      scratch.scale.set(scale, scale * (inner ? 0.8 : 1.02), scale);
      scratch.updateMatrix();
      flames.setMatrixAt(i, scratch.matrix);
    }
    flames.instanceMatrix.needsUpdate = true;

    // Embers rise and reset.
    for (let i = 0; i < emberCount; i += 1) {
      const y = emberPositions[i * 3 + 1] + dt * emberSpeeds[i];
      emberPositions[i * 3 + 1] = y > emberBaseY[i] + 2.6 ? emberBaseY[i] : y;
      emberPositions[i * 3] += Math.sin(elapsed * 1.4 + emberPhases[i]) * dt * 0.12;
      emberPositions[i * 3 + 2] += Math.cos(elapsed * 1.2 + emberPhases[i]) * dt * 0.12;
    }
    emberGeometry.attributes.position.needsUpdate = true;

    // Crowd camera flashes: deterministic independent cycles, more frequent
    // and brighter with fervour. Additive vertex colours -> invisible at 0.
    const flashRate =
      (1.05 + crowdFervor * 1.55) * (reducedMotion ? 0.6 : 1);
    for (let i = 0; i < flashCount; i += 1) {
      const cycle = elapsed * flashRate * flashRates[i] + flashOffsets[i];
      const intensity = crowdFlashIntensity(cycle, crowdFervor, reducedMotion);
      const c = i * 3;
      flashColors[c] = flashTint[c] * intensity;
      flashColors[c + 1] = flashTint[c + 1] * intensity;
      flashColors[c + 2] = flashTint[c + 2] * intensity;
    }
    flashColorAttr.needsUpdate = true;

    // Drifting sand/dust motes: slow looping drift above the sand, preallocated.
    const moteMotion = sandMoteMotionScale(reducedMotion);
    for (let i = 0; i < sandMoteCount; i += 1) {
      const p = i * 3;
      const phase = motePhases[i];
      const speed = moteSpeeds[i];
      const drift = elapsed * speed * moteMotion;
      motePositions[p] =
        moteBaseX[i] +
        Math.sin(drift * 0.21 + phase) * 0.45 * moteMotion +
        Math.sin(drift * 0.07 + phase * 1.7) * 0.65 * moteMotion;
      motePositions[p + 1] =
        0.14 + ((moteBaseY[i] + drift * 0.055) % 2.3);
      motePositions[p + 2] =
        moteBaseZ[i] +
        Math.cos(drift * 0.19 + phase * 1.3) * 0.45 * moteMotion +
        Math.sin(drift * 0.05 + phase * 0.6) * 0.65 * moteMotion;
    }
    motePositionAttr.needsUpdate = true;

    // Brazier light flicker.
    for (let i = 0; i < brazierLights.length; i += 1) {
      const base = lowFidelity ? 7 : 10;
      brazierLights[i].intensity =
        base + Math.sin(elapsed * 9 + i * 2.1) * base * 0.16 + pulse * base * 0.4;
    }

    // Imperial court: slow idle through the shared animator, with a bounded
    // root layer (cheer hop / stomp-shake / awed rock-back) for reactions.
    // Zero per-frame allocations: only transforms and numbers are touched.
    imperatorCtrl.update(dt, elapsed, reducedMotion);
    guardCtrls[0].update(dt, elapsed, reducedMotion);
    guardCtrls[1].update(dt, elapsed, reducedMotion);
    {
      const motion = reducedMotion ? 0.45 : 1;
      let x = IMPERATOR_REST.x;
      let y = IMPERATOR_REST.y;
      let rx = 0;
      if (reactionKind !== null && reactionPulse > 0) {
        if (reactionKind === 'approve') {
          // Cheer hop with a proud back-rock under the raised arm.
          y +=
            Math.sin(Math.PI * Math.min(1, reactionTime / IMPERATOR_REACTION_DURATION)) *
            0.12 *
            motion;
          rx = -0.06 * reactionPulse * motion;
        } else if (reactionKind === 'rage') {
          // Stomp-shake leaning into the sand.
          rx = 0.09 * reactionPulse * motion;
          x += Math.sin(reactionTime * 38) * 0.04 * reactionPulse * motion;
        } else {
          // Awe: rock back on the heels, arms flung high by the animator.
          rx = -0.13 * reactionPulse * motion;
          y += 0.05 * reactionPulse * motion;
        }
      }
      imperatorRig.root.position.set(x, y, IMPERATOR_REST.z);
      imperatorRig.root.rotation.x = rx;
    }

    // Imperator's holographic ring + box spotlight pulse with the reaction.
    imperatorHolo.rotation.z +=
      dt * (reducedMotion ? 0.15 : 0.9) * (1 + reactionPulse * 3.5);
    imperatorHolo.scale.setScalar(1 + reactionPulse * 0.22);
    imperatorHoloMat.opacity =
      (imperatorPresent ? 0.7 : 0.4) +
      Math.sin(elapsed * 2.2) * 0.05 +
      pulse * 0.12 +
      reactionPulse * 0.22;
    boxSpot.intensity =
      (imperatorPresent ? BOX_SPOT_PRESENT_INTENSITY : BOX_SPOT_ABSENT_INTENSITY) +
      reactionPulse * BOX_SPOT_REACTION_PULSE;

    // Victory ember burst.
    if (burstLife > 0) {
      burstLife = Math.max(0, burstLife - dt);
      const life = burstLife / burstDuration;
      for (let i = 0; i < burstCount; i += 1) {
        const p = i * 3;
        burstVelocities[p + 1] -= 5.2 * dt;
        burstPositions[p] += burstVelocities[p] * dt;
        burstPositions[p + 1] += burstVelocities[p + 1] * dt;
        burstPositions[p + 2] += burstVelocities[p + 2] * dt;
      }
      burstMaterial.opacity = Math.pow(life, 1.4) * 0.9;
      burstGeometry.attributes.position.needsUpdate = true;
      burstPoints.visible = burstLife > 0;
    }

    // Laurel shower: petals flutter down over the sand on a victory. Fallen
    // petals are recycled to the top while the shower lasts; each petal spins
    // and sways from its own phase, and the whole shower shrinks away over the
    // final 0.8 s. Idle frames skip the loop entirely (no draw while hidden).
    if (petalTimer > 0) {
      petalTimer = Math.max(0, petalTimer - dt);
      const petalFade = Math.min(1, petalTimer / 0.8);
      for (let i = 0; i < petalCount; i += 1) {
        const p = i * 3;
        const phase = petalPhase[i];
        const rate = petalTint[i];
        const sway = Math.sin(elapsed * rate + phase) * 0.5;
        petalPositions[p] += (petalDrift[p] + sway * 0.5) * dt;
        petalPositions[p + 1] -= petalDrift[p + 1] * dt;
        petalPositions[p + 2] +=
          (petalDrift[p + 2] + Math.cos(elapsed * rate * 0.8 + phase) * 0.35) * dt;
        if (petalPositions[p + 1] < 0.2) {
          // Recycle the fallen petal to the top while the shower lasts.
          const angle = (i * 2.399) % TAU;
          const radius = 2 + (((i * 37) % 100) / 100) * 7;
          petalPositions[p] = Math.cos(angle) * radius;
          petalPositions[p + 1] = 13 + (i % 5);
          petalPositions[p + 2] = Math.sin(angle) * radius;
        }
        scratch.position.set(petalPositions[p], petalPositions[p + 1], petalPositions[p + 2]);
        scratch.rotation.set(
          elapsed * rate * 1.3 + phase,
          elapsed * rate * 0.7 + phase,
          Math.sin(elapsed * 2 + phase) * 0.9,
        );
        scratch.scale.set(petalFade, petalFade, petalFade);
        scratch.updateMatrix();
        petalMesh.setMatrixAt(i, scratch.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;
      petalMesh.visible = petalTimer > 0;
    }

    // Cathedral windows breathe.
    windowMat.opacity = 0.42 + Math.sin(elapsed * 1.1) * 0.06;
  };

  const setImperatorPresent = (present: boolean): void => {
    if (disposed) return;
    imperatorPresent = present;
    boxSpot.intensity = present ? BOX_SPOT_PRESENT_INTENSITY : BOX_SPOT_ABSENT_INTENSITY;
    imperatorHoloMat.opacity = present ? 0.82 : 0.45;
  };

  const setCrowdFervor = (fervor: number): void => {
    if (disposed) return;
    crowdFervor = clamp01(fervor);
  };

  const triggerVictoryPulse = (): void => {
    if (disposed) return;
    pulse = 1;
    burstLife = burstDuration;
    burstMaterial.opacity = 0.9;
    burstPoints.visible = true;
    for (let i = 0; i < burstCount; i += 1) {
      const p = i * 3;
      const angle = Math.random() * TAU;
      const outSpeed = 1.4 + Math.random() * 4.2;
      burstPositions[p] = Math.cos(angle) * Math.random() * 1.2;
      burstPositions[p + 1] = 0.15 + Math.random() * 0.5;
      burstPositions[p + 2] = Math.sin(angle) * Math.random() * 1.2;
      burstVelocities[p] = Math.cos(angle) * outSpeed;
      burstVelocities[p + 1] = 2.8 + Math.random() * 4.6;
      burstVelocities[p + 2] = Math.sin(angle) * outSpeed;
    }
    burstGeometry.attributes.position.needsUpdate = true;
  };

  const triggerImperatorReaction = (kind: ImperatorReaction): void => {
    if (disposed) return;
    if (kind !== 'approve' && kind !== 'rage' && kind !== 'awe') return;
    reactionKind = kind;
    reactionTime = 0;
    reactionPulse = 0;
    imperatorCtrl.setState('attack', {
      variant: REACTION_VARIANTS[kind],
      duration: IMPERATOR_REACTION_DURATION,
      returnTo: 'idle',
      forceRestart: true,
    });
  };

  const triggerCrowdWave = (kind: CrowdWaveKind = 'cheer'): void => {
    if (disposed || reducedMotion) return;
    waveKind = kind === 'laugh' ? 'laugh' : 'cheer';
    waveTimer = 0;
  };

  const triggerLaurelShower = (): void => {
    if (disposed) return;
    petalTimer = LAUREL_SHOWER_DURATION;
    petalMesh.visible = true;
    for (let i = 0; i < petalCount; i += 1) {
      const p = i * 3;
      const angle = Math.random() * TAU;
      const radius = 2 + Math.random() * 7;
      petalPositions[p] = Math.cos(angle) * radius;
      petalPositions[p + 1] = 8 + Math.random() * 10;
      petalPositions[p + 2] = Math.sin(angle) * radius;
      petalDrift[p] = (Math.random() - 0.5) * 0.8;
      petalDrift[p + 1] = 1.3 + Math.random() * 1.5;
      petalDrift[p + 2] = (Math.random() - 0.5) * 0.8;
    }
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    // Anchor groups are children of root and travel with the traversal below;
    // forget the bookkeeping so stale handles cannot re-seat anyone.
    crowdCastSlots.length = 0;

    // Animators own (optional) weapon-trail meshes attached under the rigs;
    // the rigs' own geometries/materials are released by the root traversal
    // below, so they are not disposed twice here.
    imperatorCtrl.dispose();
    guardCtrls[0].dispose();
    guardCtrls[1].dispose();

    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();

    root.traverse((object) => {
      const candidate = object as THREE.Object3D & {
        geometry?: THREE.BufferGeometry;
        material?: THREE.Material | THREE.Material[];
        isInstancedMesh?: boolean;
      };
      if (candidate.geometry) geometries.add(candidate.geometry);
      const material = candidate.material;
      if (Array.isArray(material)) {
        for (const entry of material) materials.add(entry);
      } else if (material) {
        materials.add(material);
      }
      if (candidate.isInstancedMesh) {
        (object as THREE.InstancedMesh).dispose();
      }
    });

    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    for (const tex of textures) tex.dispose();

    if (root.parent) root.parent.remove(root);
    geometries.clear();
    materials.clear();
    textures.length = 0;
  };

  // -------------------------------------------------------------------------
  // t54 — the sand armory: spare blades, spears, an axe and leaning shields
  // planted around the edge of the pit, outside the fight grid, so the arena
  // reads as a place where weapons are never far from hand. Reuses the
  // existing bronze/gold materials and two small standard materials.
  // -------------------------------------------------------------------------
  {
    const armory = new THREE.Group();
    armory.name = 'arena_sand_armory';
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5a3f27, roughness: 0.86, metalness: 0.02 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xb9bcc4, roughness: 0.3, metalness: 0.9, emissive: 0x15161a, emissiveIntensity: 0.5 });
    const addGladius = (x: number, z: number, yaw: number, tilt: number): void => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.7, 0.02), bladeMat);
      blade.position.y = 0.34;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.055), goldMat);
      guard.position.y = 0.7;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.16, 8), woodMat);
      grip.position.y = 0.8;
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), goldMat);
      pommel.position.y = 0.9;
      const sword = new THREE.Group();
      sword.add(blade, guard, grip, pommel);
      sword.position.set(x, 0.02, z);
      sword.rotation.set(0, yaw, tilt);
      armory.add(sword);
    };
    const addSpear = (x: number, z: number, yaw: number, tilt: number): void => {
      const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 2.0, 8), woodMat);
      haft.position.y = 0.9;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 8), bladeMat);
      point.position.y = 2.02;
      const spear = new THREE.Group();
      spear.add(haft, point);
      spear.position.set(x, 0.02, z);
      spear.rotation.set(0.05, yaw, tilt);
      armory.add(spear);
    };
    const addShield = (x: number, z: number, yaw: number, lean: number): void => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 20), bronzeMat);
      disc.rotation.x = Math.PI / 2;
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), goldMat);
      boss.position.z = 0.03;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 20), goldMat);
      const shield = new THREE.Group();
      shield.add(disc, boss, rim);
      shield.position.set(x, 0.36, z);
      shield.rotation.set(lean, yaw, 0);
      armory.add(shield);
    };
    const addAxe = (x: number, z: number, yaw: number, tilt: number): void => {
      const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.95, 8), woodMat);
      haft.position.y = 0.45;
      const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.035), bladeMat);
      headMesh.position.set(0.12, 0.86, 0);
      const axe = new THREE.Group();
      axe.add(haft, headMesh);
      axe.position.set(x, 0.02, z);
      axe.rotation.set(0, yaw, tilt);
      armory.add(axe);
    };
    addGladius(-4.4, 1.6, 0.4, 0.16);
    addGladius(4.7, 2.0, -0.5, -0.2);
    addGladius(3.9, -3.3, 0.9, 0.12);
    addSpear(-5.2, -0.9, 0.2, 0.13);
    addSpear(5.4, -1.3, 0, -0.1);
    addShield(2.9, 2.9, -0.5, 0.2);
    addShield(-3.0, -3.0, 0.6, -0.22);
    addAxe(-4.6, -2.3, 0.3, 0.18);
    root.add(armory);
  }

  // Prime all instanced matrices so the first frame is complete even before
  // update() runs.
  update(0, 0);

  return {
    root,
    update,
    dispose,
    setImperatorPresent,
    setCrowdFervor,
    setRitualLevel,
    triggerVictoryPulse,
    triggerImperatorReaction,
    triggerCrowdWave,
    getCrowdWaveState: () => crowdWaveState,
    getCrowdCastSlots,
    triggerLaurelShower,
  };
}
