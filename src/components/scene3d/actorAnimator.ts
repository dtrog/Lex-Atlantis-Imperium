import * as THREE from 'three';
import type { ArticulatedActorRig } from './rigFactory';

/**
 * Pose states driven by {@link ActorAnimController}.
 *
 * `block` was added so the arena can hold a braced shield stance for an
 * explicit duration and then settle back into `returnTo`.
 */
export type ActorAnimState =
  | 'idle'
  | 'move'
  | 'attack'
  | 'hit'
  | 'defeat'
  | 'block';

/**
 * Attack choreography variants.
 *
 * Humanoid clips: `slash`, `thrust`, `slam`, `cast` (original four) plus
 * `overhead`, `cleave` and `combo`. Beast clips: `claw` and `bite`.
 * Requesting a beast clip on a humanoid falls back to `slash`; requesting a
 * humanoid clip on a beast falls back to `claw`, so callers never have to
 * branch on rig kind.
 */
export type AttackVariant =
  | 'slash'
  | 'thrust'
  | 'slam'
  | 'cast'
  | 'overhead'
  | 'cleave'
  | 'claw'
  | 'bite'
  | 'combo'
  | 'salute';

/** All variants, ordered humanoid-first. Handy for arena dispatch tables. */
export const ATTACK_VARIANTS: readonly AttackVariant[] = [
  'slash',
  'thrust',
  'slam',
  'cast',
  'overhead',
  'cleave',
  'combo',
  'salute',
  'claw',
  'bite',
] as const;

export interface SetActorStateOptions {
  variant?: AttackVariant;
  duration?: number;
  hitColor?: number;
  returnTo?: 'idle' | 'move';
  forceRestart?: boolean;
}

export interface ActorAnimControllerOptions {
  initialState?: ActorAnimState;
  isHologram?: boolean;
  phaseOffset?: number;
  attackDuration?: number;
  hitDuration?: number;
  defeatDuration?: number;
}

export type ActorAnimOptions = ActorAnimControllerOptions;

export interface ActorAnimSnapshot {
  state: ActorAnimState;
  attackVariant: AttackVariant;
  stateTime: number;
  stateDuration: number;
  progress: number;
  isFinished: boolean;
  /** Post-strike contact pulse 0..1, decaying over 0.32 s (W2-VERDICT-CONTACT-01). */
  flinchPeak: number;
}

interface MaterialBaseline {
  material: THREE.Material;
  isStandard: boolean;
  baseColor: THREE.Color | null;
  baseEmissive: THREE.Color | null;
  baseEmissiveIntensity: number;
  baseOpacity: number;
  baseTransparent: boolean;
}

function finiteOr(val: number | undefined, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function clampDuration(
  val: number | undefined,
  fallback: number,
  min = 0.05,
  max = 30,
): number {
  return Math.min(max, Math.max(min, finiteOr(val, fallback)));
}

function easeInOut(k: number): number {
  return k * k * (3 - 2 * k);
}

function easeIn(k: number): number {
  return k * k;
}

function easeOut(k: number): number {
  const inv = 1 - k;
  return 1 - inv * inv;
}

type EaseKind = 'inOut' | 'in' | 'out';

function applyEase(k: number, kind: EaseKind): number {
  if (kind === 'out') return easeOut(k);
  if (kind === 'in') return easeIn(k);
  return easeInOut(k);
}

export function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Pose offset channels (all `number`, zero per-frame allocation).
 *
 * Rotations are radians added on top of the captured rest pose. The four
 * positional channels (`pelvisX`, `pelvisY`, `pelvisZ`, `rightArmZ`) are
 * expressed in *rig-scale units* and multiplied by `rig.scale` when applied,
 * so a clip reads the same on a 0.68-scale heir and a 1.22-scale warlord.
 */
interface PoseDelta {
  pelvisX: number;
  pelvisY: number;
  pelvisZ: number;
  pelvisRx: number;
  pelvisRz: number;
  torsoRx: number;
  torsoRy: number;
  torsoRz: number;
  headRx: number;
  headRy: number;
  headRz: number;
  leftArmRx: number;
  leftArmRz: number;
  rightArmRx: number;
  rightArmRz: number;
  rightArmZ: number;
  leftLegRx: number;
  rightLegRx: number;
  cloakRx: number;
  weaponRx: number;
  weaponRy: number;
  weaponRz: number;
  shieldRx: number;
  shieldRz: number;
  beastLeg0Rx: number;
  beastLeg1Rx: number;
  beastLeg2Rx: number;
  beastLeg3Rx: number;
  tailRx: number;
  tailRy: number;
}

const POSE_ZERO: PoseDelta = {
  pelvisX: 0,
  pelvisY: 0,
  pelvisZ: 0,
  pelvisRx: 0,
  pelvisRz: 0,
  torsoRx: 0,
  torsoRy: 0,
  torsoRz: 0,
  headRx: 0,
  headRy: 0,
  headRz: 0,
  leftArmRx: 0,
  leftArmRz: 0,
  rightArmRx: 0,
  rightArmRz: 0,
  rightArmZ: 0,
  leftLegRx: 0,
  rightLegRx: 0,
  cloakRx: 0,
  weaponRx: 0,
  weaponRy: 0,
  weaponRz: 0,
  shieldRx: 0,
  shieldRz: 0,
  beastLeg0Rx: 0,
  beastLeg1Rx: 0,
  beastLeg2Rx: 0,
  beastLeg3Rx: 0,
  tailRx: 0,
  tailRy: 0,
};

/** Module-init helper: fills a full (mutable) pose out of a sparse key pose. */
function pose(partial: Partial<PoseDelta>): PoseDelta {
  return { ...POSE_ZERO, ...partial } as PoseDelta;
}

interface PoseKey {
  /** Normalised clip time in (0, 1). */
  readonly t: number;
  readonly pose: PoseDelta;
  /** Easing applied on the segment that *arrives* at this key. */
  readonly ease: EaseKind;
}

interface AttackClip {
  readonly keys: readonly PoseKey[];
  /** Progress windows (inclusive) during which the weapon trail samples. */
  readonly trail: readonly (readonly [number, number])[];
}

function copyPoseInto(out: PoseDelta, src: PoseDelta): void {
  out.pelvisX = src.pelvisX;
  out.pelvisY = src.pelvisY;
  out.pelvisZ = src.pelvisZ;
  out.pelvisRx = src.pelvisRx;
  out.pelvisRz = src.pelvisRz;
  out.torsoRx = src.torsoRx;
  out.torsoRy = src.torsoRy;
  out.torsoRz = src.torsoRz;
  out.headRx = src.headRx;
  out.headRy = src.headRy;
  out.headRz = src.headRz;
  out.leftArmRx = src.leftArmRx;
  out.leftArmRz = src.leftArmRz;
  out.rightArmRx = src.rightArmRx;
  out.rightArmRz = src.rightArmRz;
  out.rightArmZ = src.rightArmZ;
  out.leftLegRx = src.leftLegRx;
  out.rightLegRx = src.rightLegRx;
  out.cloakRx = src.cloakRx;
  out.weaponRx = src.weaponRx;
  out.weaponRy = src.weaponRy;
  out.weaponRz = src.weaponRz;
  out.shieldRx = src.shieldRx;
  out.shieldRz = src.shieldRz;
  out.beastLeg0Rx = src.beastLeg0Rx;
  out.beastLeg1Rx = src.beastLeg1Rx;
  out.beastLeg2Rx = src.beastLeg2Rx;
  out.beastLeg3Rx = src.beastLeg3Rx;
  out.tailRx = src.tailRx;
  out.tailRy = src.tailRy;
}

/** `out = src * gain` (used for held poses whose amplitude ramps in/out). */
function scalePoseInto(out: PoseDelta, src: PoseDelta, gain: number): void {
  out.pelvisX = src.pelvisX * gain;
  out.pelvisY = src.pelvisY * gain;
  out.pelvisZ = src.pelvisZ * gain;
  out.pelvisRx = src.pelvisRx * gain;
  out.pelvisRz = src.pelvisRz * gain;
  out.torsoRx = src.torsoRx * gain;
  out.torsoRy = src.torsoRy * gain;
  out.torsoRz = src.torsoRz * gain;
  out.headRx = src.headRx * gain;
  out.headRy = src.headRy * gain;
  out.headRz = src.headRz * gain;
  out.leftArmRx = src.leftArmRx * gain;
  out.leftArmRz = src.leftArmRz * gain;
  out.rightArmRx = src.rightArmRx * gain;
  out.rightArmRz = src.rightArmRz * gain;
  out.rightArmZ = src.rightArmZ * gain;
  out.leftLegRx = src.leftLegRx * gain;
  out.rightLegRx = src.rightLegRx * gain;
  out.cloakRx = src.cloakRx * gain;
  out.weaponRx = src.weaponRx * gain;
  out.weaponRy = src.weaponRy * gain;
  out.weaponRz = src.weaponRz * gain;
  out.shieldRx = src.shieldRx * gain;
  out.shieldRz = src.shieldRz * gain;
  out.beastLeg0Rx = src.beastLeg0Rx * gain;
  out.beastLeg1Rx = src.beastLeg1Rx * gain;
  out.beastLeg2Rx = src.beastLeg2Rx * gain;
  out.beastLeg3Rx = src.beastLeg3Rx * gain;
  out.tailRx = src.tailRx * gain;
  out.tailRy = src.tailRy * gain;
}

/**
 * `out = (a + (b - a) * t) * gain`.
 *
 * Every attack clip is applied through this single interpolation so poses are
 * always recomposed from the captured rest pose (no cumulative drift) and the
 * reduced-motion gain can shrink the whole choreography in one place.
 */
function lerpPoseInto(
  out: PoseDelta,
  a: PoseDelta,
  b: PoseDelta,
  t: number,
  gain: number,
): void {
  out.pelvisX = (a.pelvisX + (b.pelvisX - a.pelvisX) * t) * gain;
  out.pelvisY = (a.pelvisY + (b.pelvisY - a.pelvisY) * t) * gain;
  out.pelvisZ = (a.pelvisZ + (b.pelvisZ - a.pelvisZ) * t) * gain;
  out.pelvisRx = (a.pelvisRx + (b.pelvisRx - a.pelvisRx) * t) * gain;
  out.pelvisRz = (a.pelvisRz + (b.pelvisRz - a.pelvisRz) * t) * gain;
  out.torsoRx = (a.torsoRx + (b.torsoRx - a.torsoRx) * t) * gain;
  out.torsoRy = (a.torsoRy + (b.torsoRy - a.torsoRy) * t) * gain;
  out.torsoRz = (a.torsoRz + (b.torsoRz - a.torsoRz) * t) * gain;
  out.headRx = (a.headRx + (b.headRx - a.headRx) * t) * gain;
  out.headRy = (a.headRy + (b.headRy - a.headRy) * t) * gain;
  out.headRz = (a.headRz + (b.headRz - a.headRz) * t) * gain;
  out.leftArmRx = (a.leftArmRx + (b.leftArmRx - a.leftArmRx) * t) * gain;
  out.leftArmRz = (a.leftArmRz + (b.leftArmRz - a.leftArmRz) * t) * gain;
  out.rightArmRx = (a.rightArmRx + (b.rightArmRx - a.rightArmRx) * t) * gain;
  out.rightArmRz = (a.rightArmRz + (b.rightArmRz - a.rightArmRz) * t) * gain;
  out.rightArmZ = (a.rightArmZ + (b.rightArmZ - a.rightArmZ) * t) * gain;
  out.leftLegRx = (a.leftLegRx + (b.leftLegRx - a.leftLegRx) * t) * gain;
  out.rightLegRx = (a.rightLegRx + (b.rightLegRx - a.rightLegRx) * t) * gain;
  out.cloakRx = (a.cloakRx + (b.cloakRx - a.cloakRx) * t) * gain;
  out.weaponRx = (a.weaponRx + (b.weaponRx - a.weaponRx) * t) * gain;
  out.weaponRy = (a.weaponRy + (b.weaponRy - a.weaponRy) * t) * gain;
  out.weaponRz = (a.weaponRz + (b.weaponRz - a.weaponRz) * t) * gain;
  out.shieldRx = (a.shieldRx + (b.shieldRx - a.shieldRx) * t) * gain;
  out.shieldRz = (a.shieldRz + (b.shieldRz - a.shieldRz) * t) * gain;
  out.beastLeg0Rx = (a.beastLeg0Rx + (b.beastLeg0Rx - a.beastLeg0Rx) * t) * gain;
  out.beastLeg1Rx = (a.beastLeg1Rx + (b.beastLeg1Rx - a.beastLeg1Rx) * t) * gain;
  out.beastLeg2Rx = (a.beastLeg2Rx + (b.beastLeg2Rx - a.beastLeg2Rx) * t) * gain;
  out.beastLeg3Rx = (a.beastLeg3Rx + (b.beastLeg3Rx - a.beastLeg3Rx) * t) * gain;
  out.tailRx = (a.tailRx + (b.tailRx - a.tailRx) * t) * gain;
  out.tailRy = (a.tailRy + (b.tailRy - a.tailRy) * t) * gain;
}

// ---------------------------------------------------------------------------
// Attack choreography clips
// ---------------------------------------------------------------------------

type HumanoidClipId =
  | 'slash'
  | 'thrust'
  | 'slam'
  | 'cast'
  | 'overhead'
  | 'cleave'
  | 'combo'
  | 'salute';

type BeastClipId = 'claw' | 'bite';

/**
 * Humanoid strike clips. Each clip is rest -> wind-up -> strike -> follow
 * through -> rest (the implicit rest keys at t = 0 and t = 1 close the loop).
 *
 * Frame of reference: arms hang along local -Y; negative arm `rotation.x`
 * swings the hand forward (+Z), positive swings it back. The weapon group sits
 * at the right hand and extends along local +Y, so weapon `rotation.x` tips the
 * blade fore/aft and `rotation.z` sweeps it sideways.
 */
export const HUMANOID_ATTACK_CLIPS: Record<HumanoidClipId, AttackClip> = {
  slash: {
    // Horizontal sweep: coil right/back, whip the blade across the chest.
    keys: [
      {
        t: 0.26,
        ease: 'inOut',
        pose: pose({
          pelvisZ: -0.04,
          torsoRy: -0.6,
          headRy: -0.18,
          rightArmRx: -1.35,
          rightArmRz: -0.55,
          weaponRz: -0.3,
          weaponRy: -0.25,
          leftArmRx: 0.25,
          leftArmRz: -0.15,
          leftLegRx: -0.05,
          rightLegRx: 0.1,
          cloakRx: 0.12,
        }),
      },
      {
        t: 0.5,
        ease: 'out',
        pose: pose({
          pelvisY: -0.03,
          pelvisZ: 0.17,
          torsoRy: 0.55,
          torsoRz: -0.12,
          headRy: 0.22,
          rightArmRx: -0.35,
          rightArmRz: 0.85,
          weaponRz: 0.55,
          weaponRy: 0.45,
          leftArmRx: 0.2,
          leftArmRz: 0.35,
          leftLegRx: -0.32,
          rightLegRx: 0.36,
          cloakRx: 0.3,
        }),
      },
      {
        t: 0.72,
        ease: 'inOut',
        pose: pose({
          pelvisZ: 0.06,
          torsoRy: 0.32,
          torsoRz: -0.05,
          headRy: 0.12,
          rightArmRx: 0.25,
          rightArmRz: 0.5,
          weaponRz: 0.3,
          weaponRy: 0.2,
          leftArmRz: 0.18,
          leftLegRx: -0.12,
          rightLegRx: 0.14,
          cloakRx: 0.18,
        }),
      },
    ],
    trail: [[0.22, 0.72]],
  },
  overhead: {
    // High chop: weapon stacked above the shoulder, then driven straight down.
    keys: [
      {
        t: 0.3,
        ease: 'inOut',
        pose: pose({
          pelvisY: 0.03,
          torsoRx: -0.22,
          headRx: -0.25,
          rightArmRx: -2.55,
          rightArmRz: -0.18,
          weaponRx: -0.55,
          leftArmRx: -0.55,
          leftArmRz: 0.25,
          rightLegRx: 0.08,
          cloakRx: 0.1,
        }),
      },
      {
        t: 0.56,
        ease: 'out',
        pose: pose({
          pelvisY: -0.09,
          pelvisZ: 0.12,
          torsoRx: 0.46,
          headRx: 0.3,
          rightArmRx: 0.55,
          rightArmRz: 0.1,
          rightArmZ: 0.1,
          weaponRx: 1.15,
          leftArmRx: 0.3,
          leftLegRx: -0.22,
          rightLegRx: 0.26,
          cloakRx: 0.34,
        }),
      },
      {
        t: 0.76,
        ease: 'inOut',
        pose: pose({
          pelvisY: -0.03,
          pelvisZ: 0.04,
          torsoRx: 0.2,
          headRx: 0.12,
          rightArmRx: 0.35,
          weaponRx: 0.5,
          leftArmRx: 0.12,
          cloakRx: 0.2,
        }),
      },
    ],
    trail: [[0.26, 0.68]],
  },
  cleave: {
    // Wide diagonal: high-right to low-left with hip and shoulder counter-roll.
    keys: [
      {
        t: 0.3,
        ease: 'inOut',
        pose: pose({
          pelvisX: -0.02,
          pelvisZ: -0.06,
          torsoRy: -0.75,
          torsoRz: 0.18,
          headRy: -0.28,
          headRz: 0.15,
          rightArmRx: -1.95,
          rightArmRz: -0.85,
          weaponRx: -0.35,
          weaponRz: -0.45,
          leftArmRx: 0.3,
          leftArmRz: -0.3,
          rightLegRx: 0.12,
          cloakRx: 0.12,
        }),
      },
      {
        t: 0.55,
        ease: 'out',
        pose: pose({
          pelvisX: 0.02,
          pelvisY: -0.05,
          pelvisZ: 0.15,
          torsoRy: 0.85,
          torsoRz: -0.34,
          headRy: 0.3,
          headRz: -0.2,
          rightArmRx: 0.35,
          rightArmRz: 0.75,
          weaponRx: 0.55,
          weaponRz: 0.85,
          leftArmRx: -0.15,
          leftArmRz: 0.5,
          leftLegRx: -0.34,
          rightLegRx: 0.4,
          cloakRx: 0.36,
        }),
      },
      {
        t: 0.78,
        ease: 'inOut',
        pose: pose({
          pelvisZ: 0.05,
          torsoRy: 0.4,
          torsoRz: -0.15,
          rightArmRx: 0.2,
          rightArmRz: 0.3,
          weaponRz: 0.3,
          leftArmRz: 0.2,
          cloakRx: 0.2,
        }),
      },
    ],
    trail: [[0.2, 0.74]],
  },
  thrust: {
    // Straight line: coil onto the back foot, then a full lunge with the arm
    // extended and the shoulder driven through the target.
    keys: [
      {
        t: 0.26,
        ease: 'inOut',
        pose: pose({
          pelvisZ: -0.06,
          torsoRy: -0.42,
          headRy: -0.2,
          rightArmRx: -0.55,
          rightArmZ: -0.1,
          weaponRx: -0.35,
          leftArmRx: -0.35,
          leftArmRz: -0.15,
          rightLegRx: 0.12,
          cloakRx: 0.1,
        }),
      },
      {
        t: 0.48,
        ease: 'out',
        pose: pose({
          pelvisY: -0.04,
          pelvisZ: 0.26,
          torsoRy: 0.3,
          headRy: 0.18,
          rightArmRx: -1.95,
          rightArmZ: 0.3,
          weaponRx: 0.55,
          leftArmRx: -0.55,
          leftArmRz: 0.3,
          leftLegRx: -0.42,
          rightLegRx: 0.46,
          cloakRx: 0.28,
        }),
      },
      {
        t: 0.72,
        ease: 'inOut',
        pose: pose({
          pelvisZ: 0.12,
          torsoRy: 0.16,
          headRy: 0.08,
          rightArmRx: -1.35,
          rightArmZ: 0.18,
          weaponRx: 0.2,
          leftArmRx: -0.3,
          leftLegRx: -0.2,
          rightLegRx: 0.22,
          cloakRx: 0.16,
        }),
      },
    ],
    trail: [[0.2, 0.58]],
  },
  slam: {
    // Both arms overhead, then hammer down with a knee-bend on impact.
    keys: [
      {
        t: 0.4,
        ease: 'inOut',
        pose: pose({
          pelvisY: 0.15,
          torsoRx: -0.2,
          headRx: -0.2,
          leftArmRx: -2.4,
          rightArmRx: -2.4,
          rightArmRz: -0.25,
          leftArmRz: 0.25,
          rightArmZ: -0.12,
          weaponRx: -0.6,
          rightLegRx: 0.06,
        }),
      },
      {
        t: 0.62,
        ease: 'out',
        pose: pose({
          pelvisY: -0.13,
          pelvisZ: 0.1,
          torsoRx: 0.52,
          headRx: 0.26,
          leftArmRx: 1,
          rightArmRx: 1,
          rightArmRz: -0.05,
          leftArmRz: -0.1,
          rightArmZ: 0.18,
          weaponRx: 1.1,
          leftLegRx: -0.18,
          rightLegRx: 0.2,
          cloakRx: 0.4,
        }),
      },
      {
        t: 0.82,
        ease: 'inOut',
        pose: pose({
          pelvisY: -0.05,
          torsoRx: 0.3,
          headRx: 0.1,
          leftArmRx: 0.5,
          rightArmRx: 0.5,
          weaponRx: 0.5,
          cloakRx: 0.2,
        }),
      },
    ],
    trail: [[0.34, 0.7]],
  },
  cast: {
    // Off-hand invocation: left palm raised, weapon arm held back, no swing.
    keys: [
      {
        t: 0.35,
        ease: 'inOut',
        pose: pose({
          pelvisY: 0.07,
          torsoRx: -0.16,
          headRx: -0.18,
          leftArmRx: -1.45,
          leftArmRz: 0.75,
          rightArmRx: -0.6,
          rightArmRz: -0.35,
          weaponRx: -0.15,
          cloakRx: 0.12,
        }),
      },
      {
        t: 0.62,
        ease: 'out',
        pose: pose({
          pelvisY: 0.1,
          torsoRx: -0.22,
          headRx: -0.22,
          leftArmRx: -1.75,
          leftArmRz: 0.9,
          rightArmRx: -0.5,
          rightArmRz: -0.3,
          weaponRx: -0.2,
          cloakRx: 0.2,
        }),
      },
      {
        t: 0.85,
        ease: 'inOut',
        pose: pose({
          pelvisY: 0.03,
          torsoRx: -0.05,
          headRx: -0.05,
          leftArmRx: -0.6,
          leftArmRz: 0.3,
          rightArmRx: -0.2,
          cloakRx: 0.08,
        }),
      },
    ],
    trail: [],
  },
  salute: {
    // Victory salute: the weapon arm punches straight up and holds, then eases
    // down — no swing, so the weapon trail stays off. Used by the tableau at
    // the end of an arena show, not by the ability dispatch.
    keys: [
      {
        t: 0.22,
        ease: 'out',
        pose: pose({
          pelvisY: 0.05,
          torsoRx: -0.16,
          headRx: -0.22,
          rightArmRx: -2.55,
          rightArmRz: -0.15,
          weaponRx: -0.7,
          leftArmRx: -0.4,
          leftArmRz: 0.2,
          cloakRx: 0.1,
        }),
      },
      {
        t: 0.42,
        ease: 'out',
        pose: pose({
          pelvisY: 0.07,
          torsoRx: -0.2,
          headRx: -0.26,
          rightArmRx: -2.78,
          rightArmRz: -0.12,
          weaponRx: -0.82,
          leftArmRx: -0.5,
          leftArmRz: 0.26,
          cloakRx: 0.12,
        }),
      },
      {
        t: 0.74,
        ease: 'inOut',
        pose: pose({
          pelvisY: 0.06,
          torsoRx: -0.18,
          headRx: -0.24,
          rightArmRx: -2.7,
          rightArmRz: -0.12,
          weaponRx: -0.8,
          leftArmRx: -0.45,
          leftArmRz: 0.24,
          cloakRx: 0.1,
        }),
      },
      {
        t: 0.94,
        ease: 'inOut',
        pose: pose({ torsoRx: -0.04, rightArmRx: -0.3, cloakRx: 0.04 }),
      },
    ],
    trail: [],
  },

  combo: {
    // Two quick alternating strikes: forehand sweep, backhand riposte.
    keys: [
      {
        t: 0.16,
        ease: 'inOut',
        pose: pose({
          pelvisZ: -0.03,
          torsoRy: -0.45,
          headRy: -0.12,
          rightArmRx: -1.5,
          rightArmRz: -0.4,
          weaponRz: -0.25,
          leftArmRx: 0.2,
          leftArmRz: -0.1,
          cloakRx: 0.08,
        }),
      },
      {
        t: 0.34,
        ease: 'out',
        pose: pose({
          pelvisZ: 0.12,
          torsoRy: 0.4,
          torsoRz: -0.08,
          headRy: 0.16,
          rightArmRx: -0.2,
          rightArmRz: 0.6,
          weaponRz: 0.4,
          leftArmRz: 0.25,
          leftLegRx: -0.2,
          rightLegRx: 0.24,
          cloakRx: 0.24,
        }),
      },
      {
        t: 0.5,
        ease: 'inOut',
        pose: pose({
          pelvisZ: 0.04,
          torsoRy: 0.55,
          torsoRz: 0.06,
          headRy: 0.1,
          rightArmRx: -1.7,
          rightArmRz: 0.9,
          weaponRz: 0.6,
          leftArmRx: 0.35,
          cloakRx: 0.16,
        }),
      },
      {
        t: 0.68,
        ease: 'out',
        pose: pose({
          pelvisZ: 0.14,
          torsoRy: -0.5,
          torsoRz: -0.1,
          headRy: -0.14,
          rightArmRx: 0.15,
          rightArmRz: -0.5,
          weaponRz: -0.5,
          leftArmRz: -0.2,
          leftLegRx: -0.26,
          rightLegRx: 0.3,
          cloakRx: 0.3,
        }),
      },
      {
        t: 0.86,
        ease: 'inOut',
        pose: pose({
          pelvisZ: 0.05,
          torsoRy: -0.2,
          rightArmRx: 0.05,
          rightArmRz: -0.15,
          weaponRz: -0.15,
          cloakRx: 0.15,
        }),
      },
    ],
    trail: [
      [0.18, 0.4],
      [0.54, 0.76],
    ],
  },
};

/**
 * Beast strike clips. The rig reuses `beastLegs` order
 * `[frontLeft, frontRight, backLeft, backRight]`; forelegs are 0/1.
 */
export const BEAST_ATTACK_CLIPS: Record<BeastClipId, AttackClip> = {
  claw: {
    // Rear up on the haunches, then rake both forepaws down and across.
    keys: [
      {
        t: 0.28,
        ease: 'inOut',
        pose: pose({
          pelvisY: -0.07,
          torsoRx: 0.18,
          headRx: -0.1,
          beastLeg0Rx: -0.5,
          beastLeg1Rx: -0.35,
          beastLeg2Rx: 0.3,
          beastLeg3Rx: 0.3,
          tailRx: 0.2,
        }),
      },
      {
        t: 0.52,
        ease: 'out',
        pose: pose({
          pelvisY: 0.1,
          pelvisZ: 0.22,
          torsoRx: -0.08,
          headRx: -0.3,
          headRz: 0.1,
          beastLeg0Rx: -1.15,
          beastLeg1Rx: -0.9,
          beastLeg2Rx: 0.5,
          beastLeg3Rx: 0.5,
          tailRx: 0.4,
          tailRy: -0.2,
        }),
      },
      {
        t: 0.72,
        ease: 'inOut',
        pose: pose({
          pelvisZ: 0.06,
          headRx: -0.1,
          beastLeg0Rx: 0.15,
          beastLeg1Rx: 0.1,
          tailRx: 0.2,
        }),
      },
    ],
    trail: [],
  },
  bite: {
    // Coil back, then lunge the whole head and chest forward for the bite.
    keys: [
      {
        t: 0.3,
        ease: 'inOut',
        pose: pose({
          pelvisY: -0.05,
          pelvisZ: -0.05,
          torsoRx: 0.16,
          headRx: 0.22,
          beastLeg2Rx: 0.25,
          beastLeg3Rx: 0.25,
          tailRx: 0.15,
        }),
      },
      {
        t: 0.5,
        ease: 'out',
        pose: pose({
          pelvisY: 0.05,
          pelvisZ: 0.35,
          torsoRx: -0.1,
          headRx: -0.5,
          headRz: -0.08,
          beastLeg0Rx: -0.35,
          beastLeg1Rx: -0.35,
          beastLeg2Rx: 0.35,
          beastLeg3Rx: 0.35,
          tailRx: 0.35,
        }),
      },
      {
        t: 0.72,
        ease: 'inOut',
        pose: pose({
          pelvisZ: 0.15,
          headRx: -0.2,
          beastLeg0Rx: -0.1,
          beastLeg1Rx: -0.1,
          tailRx: 0.18,
        }),
      },
    ],
    trail: [],
  },
};

/**
 * Braced shield stance. The left arm sweeps the shield across the chest, the
 * torso blades side-on, the knees load, and the weapon arm hangs cocked ready
 * to counter. Held for `stateDuration`, then released back to `returnTo`.
 */
const HUMANOID_BLOCK_POSE: PoseDelta = pose({
  pelvisY: -0.07,
  pelvisZ: -0.02,
  pelvisRx: 0.05,
  torsoRx: 0.1,
  torsoRy: 0.15,
  torsoRz: 0.12,
  headRx: 0.12,
  headRz: -0.06,
  leftArmRx: -1.3,
  leftArmRz: 0.75,
  rightArmRx: -0.35,
  rightArmRz: -0.25,
  weaponRx: -0.45,
  weaponRz: -0.2,
  leftLegRx: -0.24,
  rightLegRx: 0.28,
  shieldRx: 0.3,
  shieldRz: -0.2,
  cloakRx: 0.1,
});

/** Beast guard: hunker down, tuck the head, load the forelegs. */
const BEAST_BLOCK_POSE: PoseDelta = pose({
  pelvisY: -0.05,
  torsoRx: 0.1,
  headRx: 0.18,
  headRz: 0.05,
  beastLeg0Rx: 0.12,
  beastLeg1Rx: 0.12,
  beastLeg2Rx: -0.1,
  beastLeg3Rx: -0.1,
  tailRx: 0.1,
});

function humanoidClipFor(variant: AttackVariant): AttackClip {
  switch (variant) {
    case 'thrust':
      return HUMANOID_ATTACK_CLIPS.thrust;
    case 'slam':
      return HUMANOID_ATTACK_CLIPS.slam;
    case 'cast':
      return HUMANOID_ATTACK_CLIPS.cast;
    case 'overhead':
      return HUMANOID_ATTACK_CLIPS.overhead;
    case 'cleave':
      return HUMANOID_ATTACK_CLIPS.cleave;
    case 'combo':
      return HUMANOID_ATTACK_CLIPS.combo;
    case 'salute':
      return HUMANOID_ATTACK_CLIPS.salute;
    default:
      // 'slash', 'claw' and 'bite' all resolve to the slash clip.
      return HUMANOID_ATTACK_CLIPS.slash;
  }
}

function beastClipFor(variant: AttackVariant): AttackClip {
  return variant === 'bite' ? BEAST_ATTACK_CLIPS.bite : BEAST_ATTACK_CLIPS.claw;
}

function clipSamplesTrailAt(clip: AttackClip, progress: number): boolean {
  const windows = clip.trail;
  for (let i = 0; i < windows.length; i++) {
    const w = windows[i];
    if (progress >= w[0] && progress <= w[1]) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Weapon trail constants
// ---------------------------------------------------------------------------

/** Ribbon samples kept alive at once (up to 16 segments). */
const WEAPON_TRAIL_MAX_SEGMENTS = 16;
/** Seconds a sampled tip point survives (and fades over). */
const WEAPON_TRAIL_LIFETIME = 0.18;
/** Half-width of the ribbon at its newest sample, in rig-scale units. */
const WEAPON_TRAIL_HALF_WIDTH = 0.05;
/** Minimum tip travel between samples, in rig-scale units. */
const WEAPON_TRAIL_MIN_SPACING = 0.018;

const TRAIL_VERTEX_CAPACITY = WEAPON_TRAIL_MAX_SEGMENTS * 2;

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

/**
 * Drives an {@link ArticulatedActorRig} through idle / move / attack / block /
 * hit / defeat poses.
 *
 * Design notes:
 * - Every frame recomposes the pose from the rest snapshot captured in the
 *   constructor plus a single set of smoothed *offset* scalars, so repeated
 *   state changes can never accumulate drift.
 * - Zero heap allocation per frame: poses are plain number fields, trail
 *   samples live in preallocated `Float32Array`s and sample conversion reuses
 *   one scratch `Matrix4`/`Vector3` set.
 * - The weapon trail is created lazily the first time a swing actually needs
 *   it and is attached under `rig.root`, so the existing `rig.dispose()` mesh
 *   traversal releases its geometry and material too.
 */
export class ActorAnimController {
  private readonly rig: ArticulatedActorRig;
  private readonly rigScale: number;
  private readonly isBeast: boolean;
  private readonly isHologram: boolean;
  private readonly phaseOffset: number;
  private readonly defaultAttackDuration: number;
  private readonly defaultHitDuration: number;
  private readonly defaultDefeatDuration: number;
  private readonly defaultBlockDuration = 0.9;

  private state: ActorAnimState;
  private attackVariant: AttackVariant = 'slash';
  private returnTo: 'idle' | 'move' = 'idle';
  private stateTime = 0;
  private stateDuration = 1.0;
  // Additive contact pulse applied on top of the held defeat pose. It never
  // restarts or changes the state (a fallen actor stays fallen); it decays to
  // zero within 0.32 s so the corpse settles back onto the same pose.
  private flinch = 0;

  // Rest pose snapshots (scalar numbers, zero per-frame allocations)
  private readonly restPelvisX: number;
  private readonly restPelvisY: number;
  private readonly restPelvisZ: number;
  private readonly restPelvisRx: number;
  private readonly restPelvisRy: number;
  private readonly restPelvisRz: number;
  private readonly restTorsoRx: number;
  private readonly restTorsoRy: number;
  private readonly restTorsoRz: number;
  private readonly restHeadRx: number;
  private readonly restHeadRy: number;
  private readonly restHeadRz: number;
  private readonly restLeftArmRx: number;
  private readonly restLeftArmRy: number;
  private readonly restLeftArmRz: number;
  private readonly restRightArmRx: number;
  private readonly restRightArmRy: number;
  private readonly restRightArmRz: number;
  private readonly restRightArmZ: number;
  private readonly restLeftLegRx: number;
  private readonly restRightLegRx: number;
  private readonly restCloakRx: number;
  private readonly restHaloY: number;
  private readonly restHaloRz: number;
  private readonly restTailRx: number;
  private readonly restTailRy: number;
  private readonly restBeastLeg0Rx: number;
  private readonly restBeastLeg1Rx: number;
  private readonly restBeastLeg2Rx: number;
  private readonly restBeastLeg3Rx: number;
  private readonly restWeaponRx: number;
  private readonly restWeaponRy: number;
  private readonly restWeaponRz: number;
  private readonly restShieldRx: number;
  private readonly restShieldRy: number;
  private readonly restShieldRz: number;
  private readonly hasWeapon: boolean;
  private readonly hasShield: boolean;

  // Smoothed current pose offsets
  private curPelvisX = 0;
  private curPelvisY = 0;
  private curPelvisZ = 0;
  private curPelvisRx = 0;
  private curPelvisRz = 0;
  private curTorsoRx = 0;
  private curTorsoRy = 0;
  private curTorsoRz = 0;
  private curHeadRx = 0;
  private curHeadRy = 0;
  private curHeadRz = 0;
  private curLeftArmRx = 0;
  private curLeftArmRz = 0;
  private curRightArmRx = 0;
  private curRightArmRz = 0;
  private curRightArmZ = 0;
  private curLeftLegRx = 0;
  private curRightLegRx = 0;
  private curCloakRx = 0;
  private curTailRx = 0;
  private curTailRy = 0;
  private curBeastLeg0Rx = 0;
  private curBeastLeg1Rx = 0;
  private curBeastLeg2Rx = 0;
  private curBeastLeg3Rx = 0;
  private curWeaponRx = 0;
  private curWeaponRy = 0;
  private curWeaponRz = 0;
  private curShieldRx = 0;
  private curShieldRz = 0;
  private curHitFlash = 0;
  private curDefeatFade = 0;

  // Current-frame pose targets (mutated in place, never reallocated)
  private readonly poseTarget: PoseDelta = { ...POSE_ZERO };
  private targetHitFlash = 0;
  private targetDefeatFade = 0;
  private currentClip: AttackClip = HUMANOID_ATTACK_CLIPS.slash;

  // Pre-allocated material baselines & scratch colors (zero per-frame heap allocations)
  private readonly materialBaselines: MaterialBaseline[];
  private readonly scratchHitColor = new THREE.Color(0xff4438);
  private readonly scratchEmissive = new THREE.Color();
  private readonly scratchColor = new THREE.Color();
  private readonly defeatDesatColor = new THREE.Color(0x47454f);
  private readonly snapshot: ActorAnimSnapshot;

  // --- Weapon tip sampling ---
  private readonly weaponGroup: THREE.Group | null;
  private readonly weaponTipObject: THREE.Object3D | null;
  private readonly weaponTipLocal = new THREE.Vector3();
  private readonly weaponTipValid: boolean;
  private readonly scratchTipWorld = new THREE.Vector3();

  // --- Weapon trail (lazy) ---
  private trailEnabled = true;
  private trailVisible = false;
  private disposed = false;
  private trailMesh: THREE.Mesh | null = null;
  private trailGeometry: THREE.BufferGeometry | null = null;
  private trailMaterial: THREE.MeshBasicMaterial | null = null;
  private trailPosAttr: THREE.BufferAttribute | null = null;
  private trailColorAttr: THREE.BufferAttribute | null = null;
  private readonly trailVertices = new Float32Array(TRAIL_VERTEX_CAPACITY * 3);
  private readonly trailColors = new Float32Array(TRAIL_VERTEX_CAPACITY * 3);
  private readonly trailSamplePositions = new Float32Array(
    WEAPON_TRAIL_MAX_SEGMENTS * 3,
  );
  private readonly trailSampleAges = new Float32Array(WEAPON_TRAIL_MAX_SEGMENTS);
  private trailSampleCount = 0;
  private readonly trailTint = new THREE.Color(0xffc98a);
  private readonly trailMinSpacingSq: number;
  private readonly trailInvMatrix = new THREE.Matrix4();
  private readonly trailScratchLocal = new THREE.Vector3();
  private readonly trailScratchPrev = new THREE.Vector3();
  private readonly trailScratchNext = new THREE.Vector3();
  private readonly trailScratchTangent = new THREE.Vector3();
  private readonly trailScratchSide = new THREE.Vector3();
  private readonly trailScratchVertex = new THREE.Vector3();
  private readonly trailUp = new THREE.Vector3(0, 1, 0);
  private readonly trailScratchColor = new THREE.Color();

  constructor(
    rig: ArticulatedActorRig,
    options: ActorAnimControllerOptions = {},
  ) {
    this.rig = rig;
    rig.root.userData.actorAnimController = this;
    this.rigScale =
      Number.isFinite(rig.scale) && rig.scale > 0 ? rig.scale : 1;
    this.isBeast =
      rig.kind === 'beast' || Boolean(rig.parts.beastLegs?.length);
    this.isHologram = options.isHologram ?? rig.isHologram;
    this.phaseOffset = finiteOr(options.phaseOffset, 0);
    this.defaultAttackDuration = clampDuration(
      options.attackDuration,
      0.52,
      0.1,
      30,
    );
    this.defaultHitDuration = clampDuration(
      options.hitDuration,
      0.36,
      0.1,
      30,
    );
    this.defaultDefeatDuration = clampDuration(
      options.defeatDuration,
      0.65,
      0.1,
      30,
    );

    this.state = options.initialState ?? 'idle';
    this.stateDuration = this.getDefaultDuration(this.state);

    const p = rig.parts;
    this.restPelvisX = p.pelvis.position.x;
    this.restPelvisY = p.pelvis.position.y;
    this.restPelvisZ = p.pelvis.position.z;
    this.restPelvisRx = p.pelvis.rotation.x;
    this.restPelvisRy = p.pelvis.rotation.y;
    this.restPelvisRz = p.pelvis.rotation.z;

    this.restTorsoRx = p.torso.rotation.x;
    this.restTorsoRy = p.torso.rotation.y;
    this.restTorsoRz = p.torso.rotation.z;

    this.restHeadRx = p.head.rotation.x;
    this.restHeadRy = p.head.rotation.y;
    this.restHeadRz = p.head.rotation.z;

    this.restLeftArmRx = p.leftArm.rotation.x;
    this.restLeftArmRy = p.leftArm.rotation.y;
    this.restLeftArmRz = p.leftArm.rotation.z;

    this.restRightArmRx = p.rightArm.rotation.x;
    this.restRightArmRy = p.rightArm.rotation.y;
    this.restRightArmRz = p.rightArm.rotation.z;
    this.restRightArmZ = p.rightArm.position.z;

    this.restLeftLegRx = p.leftLeg.rotation.x;
    this.restRightLegRx = p.rightLeg.rotation.x;

    this.restCloakRx = p.cloak ? p.cloak.rotation.x : 0;
    this.restHaloY = p.halo ? p.halo.position.y : 0;
    this.restHaloRz = p.halo ? p.halo.rotation.z : 0;
    this.restTailRx = p.tail ? p.tail.rotation.x : 0;
    this.restTailRy = p.tail ? p.tail.rotation.y : 0;

    const bLegs = p.beastLegs;
    this.restBeastLeg0Rx = bLegs ? bLegs[0].rotation.x : 0;
    this.restBeastLeg1Rx = bLegs ? bLegs[1].rotation.x : 0;
    this.restBeastLeg2Rx = bLegs ? bLegs[2].rotation.x : 0;
    this.restBeastLeg3Rx = bLegs ? bLegs[3].rotation.x : 0;

    this.weaponGroup = p.weapon ?? null;
    this.hasWeapon = Boolean(this.weaponGroup);
    this.restWeaponRx = this.weaponGroup ? this.weaponGroup.rotation.x : 0;
    this.restWeaponRy = this.weaponGroup ? this.weaponGroup.rotation.y : 0;
    this.restWeaponRz = this.weaponGroup ? this.weaponGroup.rotation.z : 0;

    this.hasShield = Boolean(p.shield);
    this.restShieldRx = p.shield ? p.shield.rotation.x : 0;
    this.restShieldRy = p.shield ? p.shield.rotation.y : 0;
    this.restShieldRz = p.shield ? p.shield.rotation.z : 0;

    // Resolve the weapon tip. `rigFactory` owns the actual mesh and may (or may
    // not) expose a `weaponTip` marker, so accept both shapes and fall back to a
    // synthetic tip derived from the weapon bounds.
    const partsWithTip = p as typeof p & {
      weaponTip?: THREE.Object3D | null;
      weaponTipLocal?: THREE.Vector3 | null;
    };
    let resolvedTip: THREE.Object3D | null =
      partsWithTip.weaponTip instanceof THREE.Object3D
        ? partsWithTip.weaponTip
        : null;
    if (!resolvedTip && this.weaponGroup) {
      const weapon = this.weaponGroup;
      weapon.traverse((obj) => {
        if (resolvedTip) return;
        if (obj.userData && obj.userData.isWeaponTip === true) {
          resolvedTip = obj;
          return;
        }
        const name = obj.name;
        if (
          name === 'weaponTip' ||
          name === 'weaponTipMarker' ||
          name === 'weapon_tip' ||
          name === 'weapon-tip' ||
          name === 'tip'
        ) {
          resolvedTip = obj;
        }
      });
    }
    this.weaponTipObject = resolvedTip;

    if (this.weaponGroup) {
      if (partsWithTip.weaponTipLocal instanceof THREE.Vector3) {
        this.weaponTipLocal.copy(partsWithTip.weaponTipLocal);
        this.weaponTipValid = true;
      } else if (this.weaponTipObject) {
        this.weaponTipValid = true;
      } else {
        // Synthetic tip: furthest point of the weapon along its local +Y axis
        // (every weapon kind extrudes its blade/head along +Y).
        rig.root.updateWorldMatrix(true, true);
        const worldBox = new THREE.Box3().setFromObject(this.weaponGroup);
        const toWeaponLocal = new THREE.Matrix4()
          .copy(this.weaponGroup.matrixWorld)
          .invert();
        const localBox = worldBox.applyMatrix4(toWeaponLocal);
        const topLocal = Number.isFinite(localBox.max.y)
          ? localBox.max.y * 0.98
          : 0.55 * this.rigScale;
        this.weaponTipLocal.set(0, Math.max(0.2 * this.rigScale, topLocal), 0);
        this.weaponTipValid = true;
      }
    } else {
      this.weaponTipValid = false;
    }

    this.trailMinSpacingSq =
      (WEAPON_TRAIL_MIN_SPACING * this.rigScale) *
      (WEAPON_TRAIL_MIN_SPACING * this.rigScale);

    // Tint the trail with the brightest emissive on the weapon so a gold
    // halberd, a cyan trident and a crimson axe all read differently.
    if (this.weaponGroup) {
      let bestIntensity = -1;
      this.weaponGroup.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const raw = obj.material;
        const mats = Array.isArray(raw) ? raw : [raw];
        for (let i = 0; i < mats.length; i++) {
          const mat = mats[i];
          if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
          if (mat.emissiveIntensity < bestIntensity) continue;
          bestIntensity = mat.emissiveIntensity;
          this.trailTint.copy(mat.emissive);
        }
      });
      if (bestIntensity < 0) this.trailTint.setHex(0xffc98a);
      // Guarantee a bright additive streak even for a near-black emissive.
      const maxChannel = Math.max(
        this.trailTint.r,
        this.trailTint.g,
        this.trailTint.b,
      );
      if (maxChannel < 0.55) {
        const boost = 1 - maxChannel * 0.6;
        this.trailTint.setRGB(
          Math.min(1, this.trailTint.r + boost),
          Math.min(1, this.trailTint.g + boost),
          Math.min(1, this.trailTint.b + boost),
        );
      }
      this.scratchColor.setHex(0xffffff);
      this.trailTint.lerp(this.scratchColor, 0.35);
    }

    this.materialBaselines = rig.materials.map((material) => {
      const snap = rig.baseMaterialState?.get(material);
      if (material instanceof THREE.MeshStandardMaterial) {
        return {
          material,
          isStandard: true,
          baseColor: snap ? snap.color.clone() : material.color.clone(),
          baseEmissive:
            snap?.emissive.clone() ??
            rig.baseEmissive.get(material)?.clone() ??
            material.emissive.clone(),
          baseEmissiveIntensity:
            snap?.emissiveIntensity ?? material.emissiveIntensity,
          baseOpacity: snap?.opacity ?? material.opacity,
          baseTransparent: snap?.transparent ?? material.transparent,
        };
      }
      const basic = material as THREE.MeshBasicMaterial;
      return {
        material,
        isStandard: false,
        baseColor: snap
          ? snap.color.clone()
          : basic.color
            ? basic.color.clone()
            : null,
        baseEmissive: null,
        baseEmissiveIntensity: 0,
        baseOpacity: snap?.opacity ?? material.opacity,
        baseTransparent: snap?.transparent ?? material.transparent,
      };
    });

    this.snapshot = {
      state: this.state,
      attackVariant: this.attackVariant,
      stateTime: 0,
      stateDuration: this.stateDuration,
      progress: 0,
      isFinished: false,
      flinchPeak: 0,
    };
  }

  private getDefaultDuration(state: ActorAnimState): number {
    if (state === 'attack') return this.defaultAttackDuration;
    if (state === 'hit') return this.defaultHitDuration;
    if (state === 'defeat') return this.defaultDefeatDuration;
    if (state === 'block') return this.defaultBlockDuration;
    return 1.0;
  }

  getState(): ActorAnimState {
    return this.state;
  }

  /** Current 0..1 contact pulse (read by the skinned animator and the arena HUD attr). */
  get flinchPeak(): number {
    return this.flinch;
  }

  /** Kick the additive contact pulse: a sharp twitch that decays over 0.32 s. */
  triggerFlinch(): void {
    this.flinch = 1;
  }

  getSnapshot(): ActorAnimSnapshot {
    const progress =
      this.state === 'attack' ||
      this.state === 'hit' ||
      this.state === 'defeat' ||
      this.state === 'block'
        ? Math.min(1, this.stateTime / Math.max(0.001, this.stateDuration))
        : this.stateTime % 1;
    this.snapshot.state = this.state;
    this.snapshot.attackVariant = this.attackVariant;
    this.snapshot.stateTime = this.stateTime;
    this.snapshot.stateDuration = this.stateDuration;
    this.snapshot.progress = progress;
    this.snapshot.flinchPeak = this.flinch;
    this.snapshot.isFinished =
      this.state === 'defeat' && this.stateTime >= this.stateDuration;
    return this.snapshot;
  }

  setState(next: ActorAnimState, opts: SetActorStateOptions = {}): void {
    if (opts.returnTo) {
      this.returnTo = opts.returnTo;
    } else if (next === 'attack' || next === 'hit' || next === 'block') {
      this.returnTo = 'idle';
    }

    if (opts.hitColor !== undefined && Number.isFinite(opts.hitColor)) {
      this.scratchHitColor.setHex(Math.floor(opts.hitColor));
    } else if (next === 'hit' || opts.hitColor !== undefined) {
      this.scratchHitColor.setHex(0xff4438);
    }

    if (opts.variant) {
      this.attackVariant = opts.variant;
    }

    if (next === this.state && !opts.forceRestart) {
      if (opts.duration !== undefined) {
        this.stateDuration = clampDuration(
          opts.duration,
          this.getDefaultDuration(next),
          0.05,
          30,
        );
      }
      return;
    }

    this.state = next;
    this.stateTime = 0;
    this.stateDuration = clampDuration(
      opts.duration,
      this.getDefaultDuration(next),
      0.05,
      30,
    );
  }

  reset(): void {
    this.state = 'idle';
    this.attackVariant = 'slash';
    this.returnTo = 'idle';
    this.stateTime = 0;
    this.stateDuration = 1.0;
    this.flinch = 0;

    this.curPelvisX = 0;
    this.curPelvisY = 0;
    this.curPelvisZ = 0;
    this.curPelvisRx = 0;
    this.curPelvisRz = 0;
    this.curTorsoRx = 0;
    this.curTorsoRy = 0;
    this.curTorsoRz = 0;
    this.curHeadRx = 0;
    this.curHeadRy = 0;
    this.curHeadRz = 0;
    this.curLeftArmRx = 0;
    this.curLeftArmRz = 0;
    this.curRightArmRx = 0;
    this.curRightArmRz = 0;
    this.curRightArmZ = 0;
    this.curLeftLegRx = 0;
    this.curRightLegRx = 0;
    this.curCloakRx = 0;
    this.curTailRx = 0;
    this.curTailRy = 0;
    this.curBeastLeg0Rx = 0;
    this.curBeastLeg1Rx = 0;
    this.curBeastLeg2Rx = 0;
    this.curBeastLeg3Rx = 0;
    this.curWeaponRx = 0;
    this.curWeaponRy = 0;
    this.curWeaponRz = 0;
    this.curShieldRx = 0;
    this.curShieldRz = 0;
    this.curHitFlash = 0;
    this.curDefeatFade = 0;

    copyPoseInto(this.poseTarget, POSE_ZERO);
    this.targetHitFlash = 0;
    this.targetDefeatFade = 0;

    this.clearTrailSamples();
    if (this.trailMesh) this.trailMesh.visible = false;
    this.trailVisible = false;

    const p = this.rig.parts;
    p.pelvis.position.set(this.restPelvisX, this.restPelvisY, this.restPelvisZ);
    p.pelvis.rotation.set(this.restPelvisRx, this.restPelvisRy, this.restPelvisRz);
    p.torso.rotation.set(this.restTorsoRx, this.restTorsoRy, this.restTorsoRz);
    p.head.rotation.set(this.restHeadRx, this.restHeadRy, this.restHeadRz);
    p.leftArm.rotation.set(
      this.restLeftArmRx,
      this.restLeftArmRy,
      this.restLeftArmRz,
    );
    p.rightArm.rotation.set(
      this.restRightArmRx,
      this.restRightArmRy,
      this.restRightArmRz,
    );
    p.rightArm.position.z = this.restRightArmZ;
    p.leftLeg.rotation.x = this.restLeftLegRx;
    p.rightLeg.rotation.x = this.restRightLegRx;
    if (p.cloak) p.cloak.rotation.x = this.restCloakRx;
    if (p.halo) {
      p.halo.position.y = this.restHaloY;
      p.halo.rotation.z = this.restHaloRz;
    }
    if (p.tail) {
      p.tail.rotation.x = this.restTailRx;
      p.tail.rotation.y = this.restTailRy;
    }
    if (p.beastLegs) {
      p.beastLegs[0].rotation.x = this.restBeastLeg0Rx;
      p.beastLegs[1].rotation.x = this.restBeastLeg1Rx;
      p.beastLegs[2].rotation.x = this.restBeastLeg2Rx;
      p.beastLegs[3].rotation.x = this.restBeastLeg3Rx;
    }
    if (p.weapon) {
      p.weapon.rotation.set(
        this.restWeaponRx,
        this.restWeaponRy,
        this.restWeaponRz,
      );
    }
    if (p.shield) {
      p.shield.rotation.set(
        this.restShieldRx,
        this.restShieldRy,
        this.restShieldRz,
      );
    }

    for (let i = 0; i < this.materialBaselines.length; i++) {
      const b = this.materialBaselines[i];
      if (b.isStandard) {
        const std = b.material as THREE.MeshStandardMaterial;
        if (b.baseColor) std.color.copy(b.baseColor);
        if (b.baseEmissive) std.emissive.copy(b.baseEmissive);
        std.emissiveIntensity = b.baseEmissiveIntensity;
        std.opacity = b.baseOpacity;
        std.transparent = b.baseTransparent;
      } else {
        const basic = b.material as THREE.MeshBasicMaterial;
        if (b.baseColor && basic.color) basic.color.copy(b.baseColor);
        basic.opacity = b.baseOpacity;
        basic.transparent = b.baseTransparent;
      }
    }
  }

  // -------------------------------------------------------------------------
  // Attack clip sampling
  // -------------------------------------------------------------------------

  /**
   * Interpolates `clip` at normalised `progress` into `poseTarget`.
   * Implicit rest keys at t = 0 and t = 1 mean every clip starts and ends at
   * the captured rest pose, which is what keeps the rig drift-free.
   */
  private sampleAttackClip(
    clip: AttackClip,
    progress: number,
    gain: number,
  ): void {
    const keys = clip.keys;
    let index = 0;
    while (index < keys.length && keys[index].t <= progress) index += 1;

    const from = index === 0 ? POSE_ZERO : keys[index - 1].pose;
    const to = index === keys.length ? POSE_ZERO : keys[index].pose;
    const t0 = index === 0 ? 0 : keys[index - 1].t;
    const t1 = index === keys.length ? 1 : keys[index].t;
    const ease: EaseKind =
      index === keys.length ? 'inOut' : keys[index].ease;

    let k = (progress - t0) / Math.max(1e-4, t1 - t0);
    if (k < 0) k = 0;
    else if (k > 1) k = 1;
    lerpPoseInto(this.poseTarget, from, to, applyEase(k, ease), gain);
  }

  /** Humanoid targets for the current state (writes into `poseTarget`). */
  private applyHumanoidTargets(
    progress: number,
    t: number,
    motionAmp: number,
    attackAmp: number,
  ): void {
    const s = this.rigScale;
    const tgt = this.poseTarget;

    if (this.state === 'idle') {
      // Living idle: the old breath-only loop gains a slow weight transfer,
      // an unhurried look-around and small hand/fabric responses. Every term
      // is absolute (never accumulated) and scales with motionAmp, so the
      // reduced-motion setting keeps a restrained 20% version of the pose.
      const breath = Math.sin(t * 2.4);
      const weightShift = Math.sin(t * 0.59 + 0.4);
      const lookSweep = Math.sin(t * 0.37 + 0.7) + 0.32 * Math.sin(t * 0.19 + 1.2);
      tgt.pelvisX = 0.016 * s * weightShift * motionAmp;
      tgt.pelvisY = (0.022 * breath + 0.004 * Math.sin(t * 0.62 + 1.1)) * s * motionAmp;
      tgt.pelvisRz = 0.026 * weightShift * motionAmp;
      tgt.torsoRx = (0.028 * breath + 0.014 * Math.sin(t * 0.62 + 0.6)) * motionAmp;
      tgt.torsoRy = 0.035 * Math.sin(t * 0.47) * motionAmp;
      tgt.torsoRz = -0.02 * weightShift * motionAmp;
      tgt.headRy = (0.12 * lookSweep + 0.035 * Math.sin(t * 1.33 + 0.7)) * motionAmp;
      tgt.headRz = 0.035 * Math.sin(t * 0.37 + 1.6) * motionAmp;
      tgt.headRx = 0.018 * Math.sin(t * 0.83 + 0.2) * motionAmp;
      tgt.leftArmRx = (0.06 * Math.sin(t * 2.4 + 0.5) + 0.022 * Math.sin(t * 0.55 + 1.2)) * motionAmp;
      tgt.rightArmRx = (-0.06 * Math.sin(t * 2.4) + 0.022 * Math.sin(t * 0.55 + 2.1)) * motionAmp;
      tgt.leftArmRz = 0.025 * Math.sin(t * 0.45 + 1.4) * motionAmp;
      tgt.rightArmRz = -0.025 * Math.sin(t * 0.45 + 0.9) * motionAmp;
      tgt.weaponRx = 0.04 * Math.sin(t * 2.1 + 0.4) * motionAmp;
      tgt.weaponRy = 0.02 * Math.sin(t * 0.53) * motionAmp;
      tgt.shieldRx = 0.03 * Math.sin(t * 1.9) * motionAmp;
      tgt.cloakRx = (0.05 * Math.sin(t * 2.1) + 0.03 * Math.sin(t * 0.68 + 0.5)) * motionAmp;
    } else if (this.state === 'move') {
      const stride = Math.sin(t * 8.5);
      tgt.leftLegRx = 0.62 * stride * motionAmp;
      tgt.rightLegRx = -0.62 * stride * motionAmp;
      tgt.leftArmRx = -0.46 * stride * motionAmp;
      tgt.rightArmRx = 0.46 * stride * motionAmp;
      tgt.pelvisY = Math.abs(stride) * 0.048 * s * motionAmp;
      tgt.torsoRx = 0.14 * motionAmp;
      tgt.torsoRy = 0.1 * Math.cos(t * 8.5) * motionAmp;
      tgt.weaponRx = -0.08 * motionAmp + 0.05 * stride * motionAmp;
      tgt.shieldRx = 0.05 * stride * motionAmp;
      tgt.cloakRx = (0.24 + 0.08 * Math.sin(t * 17)) * motionAmp;
    } else if (this.state === 'attack') {
      this.currentClip = humanoidClipFor(this.attackVariant);
      this.sampleAttackClip(this.currentClip, progress, attackAmp);
      tgt.cloakRx += 0.1 * Math.sin(progress * Math.PI) * attackAmp;
    } else if (this.state === 'block') {
      // Brace in fast, hold, release over the last ~18% of the state.
      const raise = easeOut(Math.min(1, progress / 0.18));
      const release = 1 - easeInOut(Math.min(1, Math.max(0, (progress - 0.82) / 0.18)));
      const k = raise * release;
      scalePoseInto(tgt, HUMANOID_BLOCK_POSE, k * attackAmp);
    } else if (this.state === 'hit') {
      const recoil = Math.sin(progress * Math.PI);
      const stepBack = 1 - progress;
      tgt.pelvisZ = -0.17 * s * stepBack * motionAmp;
      tgt.pelvisY = -0.03 * s * recoil * motionAmp;
      tgt.pelvisRx = 0.06 * recoil * motionAmp;
      tgt.torsoRx = -0.4 * recoil * motionAmp;
      tgt.torsoRy = 0.1 * recoil * motionAmp;
      tgt.torsoRz = 0.14 * recoil * motionAmp;
      tgt.headRx = -0.3 * recoil * motionAmp;
      tgt.headRy = 0.12 * recoil * motionAmp;
      tgt.headRz = 0.1 * recoil * motionAmp;
      tgt.leftArmRx = 0.22 * recoil * motionAmp;
      tgt.leftArmRz = 0.45 * recoil * motionAmp;
      tgt.rightArmRx = 0.18 * recoil * motionAmp;
      tgt.rightArmRz = -0.4 * recoil * motionAmp;
      tgt.rightArmZ = 0.04 * s * recoil * motionAmp;
      tgt.leftLegRx = -0.15 * recoil * motionAmp;
      tgt.rightLegRx = 0.3 * recoil * motionAmp;
      tgt.weaponRx = -0.3 * recoil * motionAmp;
      tgt.shieldRx = 0.12 * recoil * motionAmp;
    } else if (this.state === 'defeat') {
      const collapse = Math.min(1, progress * 1.15);
      const pulse = this.flinch * motionAmp;
      tgt.pelvisX = 0.02 * s * collapse;
      tgt.pelvisY = -0.19 * s * collapse;
      tgt.pelvisZ = 0.03 * s * collapse;
      tgt.pelvisRx = 0.12 * collapse;
      tgt.pelvisRz = 1.32 * collapse;
      tgt.torsoRx = 0.06 * collapse;
      tgt.torsoRz = 0.1 * collapse;
      tgt.headRx = 0.32 * collapse;
      tgt.headRz = 0.12 * collapse;
      tgt.leftArmRx = -0.25 * collapse;
      tgt.leftArmRz = 0.68 * collapse;
      tgt.rightArmRx = -0.3 * collapse;
      tgt.rightArmRz = -0.45 * collapse;
      // Weapon falls forward out of the dying grip.
      tgt.weaponRx = 0.85 * collapse;
      tgt.weaponRz = 0.25 * collapse;
      tgt.shieldRx = 0.2 * collapse;
      tgt.cloakRx = 0.32 * collapse;
      // Contact twitch layered on the held collapse — a sharp shoulder/head
      // shudder at the strike beat that settles back into the same pose.
      tgt.torsoRx -= 0.16 * pulse;
      tgt.headRx -= 0.22 * pulse;
      tgt.leftArmRz -= 0.3 * pulse;
      tgt.rightArmRz += 0.24 * pulse;
      this.targetDefeatFade = collapse;
    }
  }

  /** Beast targets for the current state (writes into `poseTarget`). */
  private applyBeastTargets(
    progress: number,
    t: number,
    motionAmp: number,
    attackAmp: number,
  ): void {
    const s = this.rigScale;
    const tgt = this.poseTarget;

    if (this.state === 'idle') {
      // Restless beast: slow flank breathing, a tracking head, and a tail that
      // alternates between nervous flicks and broader swishes. Absolute
      // targets retain the reduced-motion scaling used by the humanoid rig.
      const breath = Math.sin(t * 2.8);
      tgt.pelvisY = 0.018 * s * breath * motionAmp;
      tgt.torsoRx = 0.012 * Math.sin(t * 2.8 + 0.2) * motionAmp;
      tgt.headRy = (0.16 * Math.sin(t * 1.4) + 0.055 * Math.sin(t * 0.47 + 0.4)) * motionAmp;
      tgt.headRx = 0.022 * Math.sin(t * 0.81) * motionAmp;
      tgt.headRz = 0.035 * Math.sin(t * 0.61 + 0.8) * motionAmp;
      tgt.tailRy = (0.36 * Math.sin(t * 4.2) + 0.1 * Math.sin(t * 1.1)) * motionAmp;
      tgt.tailRx = 0.035 * Math.sin(t * 0.85 + 1.1) * motionAmp;
    } else if (this.state === 'move') {
      const trot = Math.sin(t * 9.5);
      tgt.beastLeg0Rx = 0.64 * trot * motionAmp;
      tgt.beastLeg3Rx = 0.64 * trot * motionAmp;
      tgt.beastLeg1Rx = -0.64 * trot * motionAmp;
      tgt.beastLeg2Rx = -0.64 * trot * motionAmp;
      tgt.pelvisY = Math.abs(trot) * 0.045 * s * motionAmp;
      tgt.torsoRx = 0.08 * Math.cos(t * 9.5) * motionAmp;
      tgt.tailRx = 0.25 * motionAmp;
      tgt.tailRy = 0.22 * Math.sin(t * 8.0) * motionAmp;
    } else if (this.state === 'attack') {
      this.currentClip = beastClipFor(this.attackVariant);
      this.sampleAttackClip(this.currentClip, progress, attackAmp);
    } else if (this.state === 'block') {
      const raise = easeOut(Math.min(1, progress / 0.2));
      const release = 1 - easeInOut(Math.min(1, Math.max(0, (progress - 0.8) / 0.2)));
      scalePoseInto(tgt, BEAST_BLOCK_POSE, raise * release * attackAmp);
    } else if (this.state === 'hit') {
      const recoil = Math.sin(progress * Math.PI);
      tgt.pelvisZ = -0.16 * s * (1 - progress) * motionAmp;
      tgt.torsoRx = -0.26 * recoil * motionAmp;
      tgt.headRx = -0.12 * recoil * motionAmp;
      tgt.headRz = 0.28 * recoil * motionAmp;
      tgt.beastLeg0Rx = 0.22 * recoil * motionAmp;
      tgt.beastLeg1Rx = 0.22 * recoil * motionAmp;
      tgt.beastLeg2Rx = -0.18 * recoil * motionAmp;
      tgt.beastLeg3Rx = -0.18 * recoil * motionAmp;
      tgt.tailRx = 0.25 * recoil * motionAmp;
    } else if (this.state === 'defeat') {
      const collapse = Math.min(1, progress * 1.15);
      const pulse = this.flinch * motionAmp;
      tgt.pelvisY = -0.02 * s * collapse;
      tgt.pelvisRx = 0.1 * collapse;
      tgt.pelvisRz = 1.26 * collapse;
      tgt.beastLeg0Rx = 0.38 * collapse;
      tgt.beastLeg1Rx = -0.32 * collapse;
      tgt.beastLeg2Rx = 0.35 * collapse;
      tgt.beastLeg3Rx = -0.35 * collapse;
      tgt.tailRx = 0.2 * collapse;
      // Dying-legs twitch, equal and opposite on each diagonal so the body
      // does not travel across the sand.
      const twitch = Math.sin(t * 36 + 0.8) * pulse;
      tgt.beastLeg0Rx += 0.12 * twitch;
      tgt.beastLeg1Rx -= 0.12 * twitch;
      tgt.beastLeg2Rx -= 0.1 * twitch;
      tgt.beastLeg3Rx += 0.1 * twitch;
      tgt.tailRx += 0.14 * pulse;
      this.targetDefeatFade = collapse;
    }
  }

  // -------------------------------------------------------------------------
  // Update
  // -------------------------------------------------------------------------

  update(dt: number, elapsed: number, reducedMotion = false): ActorAnimState {
    const clampedDt = Math.min(0.05, Math.max(0, Number.isFinite(dt) ? dt : 0));
    const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
    this.flinch = Math.max(0, this.flinch - clampedDt / 0.32);

    if (this.state === 'defeat') {
      this.stateTime = Math.min(this.stateDuration, this.stateTime + clampedDt);
    } else {
      this.stateTime += clampedDt;
    }

    if (
      (this.state === 'attack' ||
        this.state === 'hit' ||
        this.state === 'block') &&
      this.stateTime >= this.stateDuration
    ) {
      this.state = this.returnTo;
      this.stateTime = 0;
      this.stateDuration = 1.0;
    }

    const progress =
      this.state === 'attack' ||
      this.state === 'hit' ||
      this.state === 'defeat' ||
      this.state === 'block'
        ? Math.min(1, this.stateTime / Math.max(0.001, this.stateDuration))
        : this.stateTime % 1;

    const s = this.rigScale;
    const motionAmp = reducedMotion ? 0.2 : 1.0;
    const attackAmp = reducedMotion ? 0.35 : 1.0;
    const oneShot =
      this.state === 'attack' ||
      this.state === 'hit' ||
      this.state === 'defeat' ||
      this.state === 'block';
    // Reduced motion snaps one-shot choreography straight to its key poses;
    // looping locomotion keeps the damped sway so the rig still breathes.
    const snapPose = reducedMotion && oneShot;
    const blendLambda = oneShot ? (reducedMotion ? 8 : 16) : reducedMotion ? 6 : 10;

    const t = safeElapsed + this.phaseOffset;

    copyPoseInto(this.poseTarget, POSE_ZERO);
    this.targetHitFlash = 0;
    this.targetDefeatFade = 0;

    if (!this.isBeast) {
      this.applyHumanoidTargets(progress, t, motionAmp, attackAmp);
    } else {
      this.applyBeastTargets(progress, t, motionAmp, attackAmp);
    }

    if (this.state === 'hit') {
      this.targetHitFlash = (1 - progress) * (reducedMotion ? 0.45 : 1.0);
    }

    const tgt = this.poseTarget;

    // Blend (or snap) current offsets toward targets. clampedDt === 0 keeps
    // the pose unchanged, matching the previous behaviour.
    const dampDt = clampedDt;
    if (snapPose) {
      this.curPelvisX = tgt.pelvisX;
      this.curPelvisY = tgt.pelvisY;
      this.curPelvisZ = tgt.pelvisZ;
      this.curPelvisRx = tgt.pelvisRx;
      this.curPelvisRz = tgt.pelvisRz;
      this.curTorsoRx = tgt.torsoRx;
      this.curTorsoRy = tgt.torsoRy;
      this.curTorsoRz = tgt.torsoRz;
      this.curHeadRx = tgt.headRx;
      this.curHeadRy = tgt.headRy;
      this.curHeadRz = tgt.headRz;
      this.curLeftArmRx = tgt.leftArmRx;
      this.curLeftArmRz = tgt.leftArmRz;
      this.curRightArmRx = tgt.rightArmRx;
      this.curRightArmRz = tgt.rightArmRz;
      this.curRightArmZ = tgt.rightArmZ;
      this.curLeftLegRx = tgt.leftLegRx;
      this.curRightLegRx = tgt.rightLegRx;
      this.curCloakRx = tgt.cloakRx;
      this.curTailRx = tgt.tailRx;
      this.curTailRy = tgt.tailRy;
      this.curBeastLeg0Rx = tgt.beastLeg0Rx;
      this.curBeastLeg1Rx = tgt.beastLeg1Rx;
      this.curBeastLeg2Rx = tgt.beastLeg2Rx;
      this.curBeastLeg3Rx = tgt.beastLeg3Rx;
      this.curWeaponRx = tgt.weaponRx;
      this.curWeaponRy = tgt.weaponRy;
      this.curWeaponRz = tgt.weaponRz;
      this.curShieldRx = tgt.shieldRx;
      this.curShieldRz = tgt.shieldRz;
      this.curHitFlash = this.targetHitFlash;
      this.curDefeatFade = this.targetDefeatFade;
    } else {
      this.curPelvisX = THREE.MathUtils.damp(this.curPelvisX, tgt.pelvisX, blendLambda, dampDt);
      this.curPelvisY = THREE.MathUtils.damp(this.curPelvisY, tgt.pelvisY, blendLambda, dampDt);
      this.curPelvisZ = THREE.MathUtils.damp(this.curPelvisZ, tgt.pelvisZ, blendLambda, dampDt);
      this.curPelvisRx = THREE.MathUtils.damp(this.curPelvisRx, tgt.pelvisRx, blendLambda, dampDt);
      this.curPelvisRz = THREE.MathUtils.damp(this.curPelvisRz, tgt.pelvisRz, blendLambda, dampDt);
      this.curTorsoRx = THREE.MathUtils.damp(this.curTorsoRx, tgt.torsoRx, blendLambda, dampDt);
      this.curTorsoRy = THREE.MathUtils.damp(this.curTorsoRy, tgt.torsoRy, blendLambda, dampDt);
      this.curTorsoRz = THREE.MathUtils.damp(this.curTorsoRz, tgt.torsoRz, blendLambda, dampDt);
      this.curHeadRx = THREE.MathUtils.damp(this.curHeadRx, tgt.headRx, blendLambda, dampDt);
      this.curHeadRy = THREE.MathUtils.damp(this.curHeadRy, tgt.headRy, blendLambda, dampDt);
      this.curHeadRz = THREE.MathUtils.damp(this.curHeadRz, tgt.headRz, blendLambda, dampDt);
      this.curLeftArmRx = THREE.MathUtils.damp(this.curLeftArmRx, tgt.leftArmRx, blendLambda, dampDt);
      this.curLeftArmRz = THREE.MathUtils.damp(this.curLeftArmRz, tgt.leftArmRz, blendLambda, dampDt);
      this.curRightArmRx = THREE.MathUtils.damp(this.curRightArmRx, tgt.rightArmRx, blendLambda, dampDt);
      this.curRightArmRz = THREE.MathUtils.damp(this.curRightArmRz, tgt.rightArmRz, blendLambda, dampDt);
      this.curRightArmZ = THREE.MathUtils.damp(this.curRightArmZ, tgt.rightArmZ, blendLambda, dampDt);
      this.curLeftLegRx = THREE.MathUtils.damp(this.curLeftLegRx, tgt.leftLegRx, blendLambda, dampDt);
      this.curRightLegRx = THREE.MathUtils.damp(this.curRightLegRx, tgt.rightLegRx, blendLambda, dampDt);
      this.curCloakRx = THREE.MathUtils.damp(this.curCloakRx, tgt.cloakRx, blendLambda, dampDt);
      this.curTailRx = THREE.MathUtils.damp(this.curTailRx, tgt.tailRx, blendLambda, dampDt);
      this.curTailRy = THREE.MathUtils.damp(this.curTailRy, tgt.tailRy, blendLambda, dampDt);
      this.curBeastLeg0Rx = THREE.MathUtils.damp(this.curBeastLeg0Rx, tgt.beastLeg0Rx, blendLambda, dampDt);
      this.curBeastLeg1Rx = THREE.MathUtils.damp(this.curBeastLeg1Rx, tgt.beastLeg1Rx, blendLambda, dampDt);
      this.curBeastLeg2Rx = THREE.MathUtils.damp(this.curBeastLeg2Rx, tgt.beastLeg2Rx, blendLambda, dampDt);
      this.curBeastLeg3Rx = THREE.MathUtils.damp(this.curBeastLeg3Rx, tgt.beastLeg3Rx, blendLambda, dampDt);
      this.curWeaponRx = THREE.MathUtils.damp(this.curWeaponRx, tgt.weaponRx, blendLambda, dampDt);
      this.curWeaponRy = THREE.MathUtils.damp(this.curWeaponRy, tgt.weaponRy, blendLambda, dampDt);
      this.curWeaponRz = THREE.MathUtils.damp(this.curWeaponRz, tgt.weaponRz, blendLambda, dampDt);
      this.curShieldRx = THREE.MathUtils.damp(this.curShieldRx, tgt.shieldRx, blendLambda, dampDt);
      this.curShieldRz = THREE.MathUtils.damp(this.curShieldRz, tgt.shieldRz, blendLambda, dampDt);
      this.curHitFlash = THREE.MathUtils.damp(this.curHitFlash, this.targetHitFlash, 18, dampDt);
      this.curDefeatFade = THREE.MathUtils.damp(this.curDefeatFade, this.targetDefeatFade, 10, dampDt);
    }

    const holoBob =
      this.isHologram && this.state !== 'defeat'
        ? 0.06 * s * Math.sin(t * 2.8) * motionAmp
        : 0;

    // Apply transforms (always rest + offset, never accumulating)
    const p = this.rig.parts;
    p.pelvis.position.set(
      this.restPelvisX + this.curPelvisX,
      this.restPelvisY + this.curPelvisY + holoBob,
      this.restPelvisZ + this.curPelvisZ,
    );
    p.pelvis.rotation.set(
      this.restPelvisRx + this.curPelvisRx,
      this.restPelvisRy,
      this.restPelvisRz + this.curPelvisRz,
    );
    p.torso.rotation.set(
      this.restTorsoRx + this.curTorsoRx,
      this.restTorsoRy + this.curTorsoRy,
      this.restTorsoRz + this.curTorsoRz,
    );
    p.head.rotation.set(
      this.restHeadRx + this.curHeadRx,
      this.restHeadRy + this.curHeadRy,
      this.restHeadRz + this.curHeadRz,
    );

    if (!this.isBeast) {
      p.leftArm.rotation.set(
        this.restLeftArmRx + this.curLeftArmRx,
        this.restLeftArmRy,
        this.restLeftArmRz + this.curLeftArmRz,
      );
      p.rightArm.rotation.set(
        this.restRightArmRx + this.curRightArmRx,
        this.restRightArmRy,
        this.restRightArmRz + this.curRightArmRz,
      );
      p.rightArm.position.z = this.restRightArmZ + this.curRightArmZ;
      p.leftLeg.rotation.x = this.restLeftLegRx + this.curLeftLegRx;
      p.rightLeg.rotation.x = this.restRightLegRx + this.curRightLegRx;
      if (p.cloak) {
        p.cloak.rotation.x = this.restCloakRx + this.curCloakRx;
      }
      if (p.halo) {
        p.halo.rotation.z =
          this.restHaloRz + safeElapsed * 0.9 * (reducedMotion ? 0.2 : 1.0);
        p.halo.position.y =
          this.restHaloY +
          0.02 * s * Math.sin(t * 3.0) * (reducedMotion ? 0.2 : 1.0);
      }
    } else {
      if (p.tail) {
        p.tail.rotation.x = this.restTailRx + this.curTailRx;
        p.tail.rotation.y = this.restTailRy + this.curTailRy;
      }
      if (p.beastLegs) {
        p.beastLegs[0].rotation.x = this.restBeastLeg0Rx + this.curBeastLeg0Rx;
        p.beastLegs[1].rotation.x = this.restBeastLeg1Rx + this.curBeastLeg1Rx;
        p.beastLegs[2].rotation.x = this.restBeastLeg2Rx + this.curBeastLeg2Rx;
        p.beastLegs[3].rotation.x = this.restBeastLeg3Rx + this.curBeastLeg3Rx;
      }
    }

    // Weapon / shield pivots (safe when the rig has neither)
    if (this.hasWeapon && p.weapon) {
      p.weapon.rotation.set(
        this.restWeaponRx + this.curWeaponRx,
        this.restWeaponRy + this.curWeaponRy,
        this.restWeaponRz + this.curWeaponRz,
      );
    }
    if (this.hasShield && p.shield) {
      p.shield.rotation.set(
        this.restShieldRx + this.curShieldRx,
        this.restShieldRy,
        this.restShieldRz + this.curShieldRz,
      );
    }

    // Material updates (zero heap allocations)
    const holoScanScale =
      this.isHologram && this.state !== 'defeat'
        ? 0.85 + 0.3 * Math.sin(t * 7.5) * (reducedMotion ? 0 : 1)
        : 1.0;

    for (let i = 0; i < this.materialBaselines.length; i++) {
      const b = this.materialBaselines[i];
      if (!b.isStandard) continue;
      const std = b.material as THREE.MeshStandardMaterial;

      if (this.curDefeatFade > 0.01) {
        if (b.baseColor) {
          this.scratchColor
            .copy(b.baseColor)
            .lerp(this.defeatDesatColor, this.curDefeatFade * 0.72);
          std.color.copy(this.scratchColor);
        }
        if (b.baseEmissive) {
          std.emissive.copy(b.baseEmissive);
        }
        std.emissiveIntensity =
          b.baseEmissiveIntensity * (1 - this.curDefeatFade * 0.9);
        std.transparent = true;
        std.opacity = Math.max(
          0.18,
          b.baseOpacity * (1 - this.curDefeatFade * 0.68),
        );
      } else if (this.curHitFlash > 0.01) {
        if (b.baseColor) std.color.copy(b.baseColor);
        if (b.baseEmissive) {
          this.scratchEmissive
            .copy(b.baseEmissive)
            .lerp(this.scratchHitColor, this.curHitFlash);
          std.emissive.copy(this.scratchEmissive);
        }
        std.emissiveIntensity =
          b.baseEmissiveIntensity * holoScanScale + this.curHitFlash * 1.85;
        std.opacity = b.baseOpacity;
        std.transparent = b.baseTransparent;
      } else {
        if (b.baseColor) std.color.copy(b.baseColor);
        if (b.baseEmissive) std.emissive.copy(b.baseEmissive);
        std.emissiveIntensity = b.baseEmissiveIntensity * holoScanScale;
        std.opacity = b.baseOpacity;
        std.transparent = b.baseTransparent;
      }
    }

    // Weapon trail: only samples during swing windows on armed humanoids.
    const wantTrail =
      this.state === 'attack' &&
      !this.isBeast &&
      this.trailEnabled &&
      !reducedMotion &&
      this.weaponTipValid &&
      this.currentClip.trail.length > 0 &&
      clipSamplesTrailAt(this.currentClip, progress);

    if (!this.disposed) {
      this.updateWeaponTrail(clampedDt, wantTrail);
    }

    return this.state;
  }

  // -------------------------------------------------------------------------
  // Weapon tip + trail
  // -------------------------------------------------------------------------

  /**
   * Samples the current world position of the weapon tip.
   *
   * @param target Optional destination vector (mutated in place). When omitted
   *   an internal scratch vector is reused, so callers that retain the value
   *   must copy it.
   * @returns `null` when the rig has no weapon (beasts, unarmed humanoids).
   */
  getWeaponTipWorldPosition(
    target?: THREE.Vector3,
  ): THREE.Vector3 | null {
    if (!this.weaponTipValid) return null;
    const out = target ?? this.scratchTipWorld;
    const root = this.rig.root;
    root.updateWorldMatrix(true, true);
    if (this.weaponTipObject) {
      this.weaponTipObject.getWorldPosition(out);
      return out;
    }
    const weapon = this.weaponGroup;
    if (!weapon) return null;
    out.copy(this.weaponTipLocal);
    weapon.localToWorld(out);
    return out;
  }

  /**
   * Enables/disables the additive weapon trail. Enabled by default so the
   * arena gets swings for free; disable it for scenes that want a calmer look.
   * Disabling hides the ribbon and drops pending samples but keeps the small
   * geometry allocated for reuse. `dispose()` frees it for good.
   */
  setWeaponTrail(active: boolean): void {
    this.trailEnabled = active;
    if (!active) {
      this.clearTrailSamples();
      this.trailVisible = false;
      if (this.trailMesh) this.trailMesh.visible = false;
      if (this.trailGeometry) this.trailGeometry.setDrawRange(0, 0);
    }
  }

  isWeaponTrailEnabled(): boolean {
    return this.trailEnabled;
  }

  /** True while a ribbon with at least two live samples is being rendered. */
  isWeaponTrailVisible(): boolean {
    return this.trailVisible;
  }

  private clearTrailSamples(): void {
    this.trailSampleCount = 0;
    this.trailSampleAges.fill(0);
  }

  private ensureTrailResources(): boolean {
    if (this.disposed) return false;
    if (this.trailMesh) return true;
    if (!this.weaponTipValid) return false;

    const positions = this.trailVertices;
    const colors = this.trailColors;

    const geometry = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const colorAttr = new THREE.BufferAttribute(colors, 3);
    colorAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', posAttr);
    geometry.setAttribute('color', colorAttr);

    const indices = new Uint16Array(
      (WEAPON_TRAIL_MAX_SEGMENTS - 1) * 6,
    );
    for (let i = 0; i < WEAPON_TRAIL_MAX_SEGMENTS - 1; i++) {
      const v = i * 2;
      const o = i * 6;
      indices[o] = v;
      indices[o + 1] = v + 1;
      indices[o + 2] = v + 2;
      indices[o + 3] = v + 1;
      indices[o + 4] = v + 3;
      indices[o + 5] = v + 2;
    }
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.setDrawRange(0, 0);

    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'weapon_trail';
    mesh.frustumCulled = false;
    mesh.renderOrder = 6;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    // Attached under rig.root so `rig.dispose()`'s traversal releases it.
    this.rig.root.add(mesh);

    this.trailMesh = mesh;
    this.trailGeometry = geometry;
    this.trailMaterial = material;
    this.trailPosAttr = posAttr;
    this.trailColorAttr = colorAttr;
    return true;
  }

  private ageTrailSamples(dt: number): void {
    let count = this.trailSampleCount;
    if (count === 0) return;
    const ages = this.trailSampleAges;
    for (let i = 0; i < count; i++) ages[i] += dt;

    let drop = 0;
    while (drop < count && ages[drop] > WEAPON_TRAIL_LIFETIME) drop += 1;
    if (drop > 0) {
      count -= drop;
      this.trailSamplePositions.copyWithin(
        0,
        drop * 3,
        (drop + count) * 3,
      );
      ages.copyWithin(0, drop, drop + count);
      this.trailSampleCount = count;
    }
  }

  private appendTrailSample(local: THREE.Vector3): void {
    const positions = this.trailSamplePositions;
    let count = this.trailSampleCount;
    if (count > 0) {
      const last = (count - 1) * 3;
      const dx = local.x - positions[last];
      const dy = local.y - positions[last + 1];
      const dz = local.z - positions[last + 2];
      if (dx * dx + dy * dy + dz * dz < this.trailMinSpacingSq) return;
    }
    if (count >= WEAPON_TRAIL_MAX_SEGMENTS) {
      positions.copyWithin(0, 3, WEAPON_TRAIL_MAX_SEGMENTS * 3);
      this.trailSampleAges.copyWithin(0, 1, WEAPON_TRAIL_MAX_SEGMENTS);
      count = WEAPON_TRAIL_MAX_SEGMENTS - 1;
    }
    const o = count * 3;
    positions[o] = local.x;
    positions[o + 1] = local.y;
    positions[o + 2] = local.z;
    this.trailSampleAges[count] = 0;
    this.trailSampleCount = count + 1;
  }

  private sampleWeaponTipIntoTrail(): void {
    const tip = this.weaponTipObject;
    const weapon = this.weaponGroup;
    if (!tip && !weapon) return;
    const root = this.rig.root;
    root.updateWorldMatrix(true, true);
    if (tip) {
      tip.getWorldPosition(this.scratchTipWorld);
    } else if (weapon) {
      this.scratchTipWorld.copy(this.weaponTipLocal);
      weapon.localToWorld(this.scratchTipWorld);
    } else {
      return;
    }
    this.trailInvMatrix.copy(root.matrixWorld).invert();
    this.trailScratchLocal
      .copy(this.scratchTipWorld)
      .applyMatrix4(this.trailInvMatrix);
    this.appendTrailSample(this.trailScratchLocal);
  }

  private rebuildTrailRibbon(): void {
    const mesh = this.trailMesh;
    const geometry = this.trailGeometry;
    const posAttr = this.trailPosAttr;
    const colorAttr = this.trailColorAttr;
    if (!mesh || !geometry || !posAttr || !colorAttr) return;

    const count = this.trailSampleCount;
    if (count < 2) {
      geometry.setDrawRange(0, 0);
      return;
    }

    const samples = this.trailSamplePositions;
    const ages = this.trailSampleAges;
    const verts = this.trailVertices;
    const cols = this.trailColors;
    const tint = this.trailTint;
    const halfWidth = WEAPON_TRAIL_HALF_WIDTH * this.rigScale;
    const lastIndex = count - 1;

    for (let i = 0; i < count; i++) {
      const o = i * 3;
      this.trailScratchPrev.set(
        samples[o],
        samples[o + 1],
        samples[o + 2],
      );
      if (i === 0) {
        this.trailScratchNext
          .set(samples[3], samples[4], samples[5])
          .sub(this.trailScratchPrev);
      } else if (i === lastIndex) {
        this.trailScratchNext.subVectors(
          this.trailScratchPrev,
          this.trailScratchTangent.set(
            samples[o - 3],
            samples[o - 2],
            samples[o - 1],
          ),
        );
      } else {
        this.trailScratchNext
          .set(samples[o + 3], samples[o + 4], samples[o + 5])
          .sub(
            this.trailScratchTangent.set(
              samples[o - 3],
              samples[o - 2],
              samples[o - 1],
            ),
          );
      }

      this.trailScratchSide
        .copy(this.trailScratchNext)
        .cross(this.trailUp);
      if (this.trailScratchSide.lengthSq() < 1e-10) {
        this.trailScratchSide.set(1, 0, 0);
      } else {
        this.trailScratchSide.normalize();
      }

      let fade = 1 - ages[i] / WEAPON_TRAIL_LIFETIME;
      if (fade < 0) fade = 0;
      else if (fade > 1) fade = 1;
      fade *= fade;

      // Newest samples are widest; the ribbon tapers toward its tail.
      const taper = 0.35 + 0.65 * ((i + 1) / count);
      const width = halfWidth * taper;

      this.trailScratchVertex
        .copy(this.trailScratchPrev)
        .addScaledVector(this.trailScratchSide, width);
      const v0 = i * 6;
      verts[v0] = this.trailScratchVertex.x;
      verts[v0 + 1] = this.trailScratchVertex.y;
      verts[v0 + 2] = this.trailScratchVertex.z;

      this.trailScratchVertex
        .copy(this.trailScratchPrev)
        .addScaledVector(this.trailScratchSide, -width);
      verts[v0 + 3] = this.trailScratchVertex.x;
      verts[v0 + 4] = this.trailScratchVertex.y;
      verts[v0 + 5] = this.trailScratchVertex.z;

      // Additive blending: scaling RGB by the fade is the fade-out.
      this.trailScratchColor.copy(tint).multiplyScalar(fade);
      const r = this.trailScratchColor.r;
      const g = this.trailScratchColor.g;
      const b = this.trailScratchColor.b;
      cols[v0] = r;
      cols[v0 + 1] = g;
      cols[v0 + 2] = b;
      cols[v0 + 3] = r;
      cols[v0 + 4] = g;
      cols[v0 + 5] = b;
    }

    posAttr.needsUpdate = true;
    colorAttr.needsUpdate = true;
    geometry.setDrawRange(0, (count - 1) * 6);
  }

  private updateWeaponTrail(dt: number, wantTrail: boolean): void {
    if (!this.trailMesh) {
      if (!wantTrail) {
        this.trailVisible = false;
        return;
      }
      if (!this.ensureTrailResources()) {
        this.trailVisible = false;
        return;
      }
    }

    this.ageTrailSamples(dt);
    if (wantTrail) this.sampleWeaponTipIntoTrail();
    this.rebuildTrailRibbon();

    const visible =
      this.trailEnabled && this.trailSampleCount >= 2 && !this.disposed;
    this.trailVisible = visible;
    const mesh = this.trailMesh;
    if (mesh) mesh.visible = visible;
  }

  // -------------------------------------------------------------------------
  // Disposal
  // -------------------------------------------------------------------------

  /**
   * Frees the trail geometry/material and detaches the ribbon. Idempotent, and
   * safe to call after `rig.dispose()` (three tolerates repeated disposal).
   * The rig itself is owned by the caller and is not disposed here.
   */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const mesh = this.trailMesh;
    if (mesh && mesh.parent) mesh.parent.remove(mesh);
    if (this.trailGeometry) this.trailGeometry.dispose();
    if (this.trailMaterial) this.trailMaterial.dispose();
    this.trailMesh = null;
    this.trailGeometry = null;
    this.trailMaterial = null;
    this.trailPosAttr = null;
    this.trailColorAttr = null;
    this.clearTrailSamples();
    this.trailVisible = false;
  }

  isDisposed(): boolean {
    return this.disposed;
  }
}

export function createActorAnimController(
  rig: ArticulatedActorRig,
  options?: ActorAnimControllerOptions,
): ActorAnimController {
  return new ActorAnimController(rig, options);
}
