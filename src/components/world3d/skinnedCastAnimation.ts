import * as THREE from 'three';
import {
  attackContactFraction,
  contactSeconds,
} from '../../game/arenaFinisher';

/** Procedural skeletal clips authored against the rigs exported by
 * scripts/blender/rig_highres_cast.py. The source meshes are rigidly skinned
 * to anatomical joints, so small local rotations bend true skinned limbs
 * without touching the original GLBs. */
export type SkeletalClipName = 'idle' | 'move' | 'attack' | 'block' | 'hit' | 'defeat';
export type SkeletalKind = 'humanoid' | 'quadruped';
export type SkeletalAttackVariant =
  | 'slash' | 'thrust' | 'slam' | 'cast' | 'overhead'
  | 'cleave' | 'claw' | 'bite' | 'combo' | 'salute';
export const SKELETAL_CLIP_NAMES: SkeletalClipName[] = ['idle', 'move', 'attack', 'block', 'hit', 'defeat'];
export const SKELETAL_ATTACK_VARIANTS: SkeletalAttackVariant[] = [
  'slash', 'thrust', 'slam', 'cast', 'overhead', 'cleave', 'claw', 'bite', 'combo', 'salute',
];

export const SKELETAL_CLIP_DURATIONS: Record<SkeletalClipName, number> = {
  idle: 4.0,
  move: 0.9,
  attack: 0.64,
  block: 0.9,
  hit: 0.44,
  defeat: 1.25,
};

/** Blender-authored verdict reaction clips. They ship in separate, mesh-free
 * companion GLBs (public/models/verdict/) loaded beside the five humanoid
 * rigs; the six procedural clips above stay the controller's truth. */
export type VerdictClipName = 'last_breath' | 'shame_writhe';
export const VERDICT_CLIP_NAMES: VerdictClipName[] = ['last_breath', 'shame_writhe'];
export const VERDICT_CLIP_SOURCES: Record<VerdictClipName, string> = {
  last_breath: 'verdict_last_breath',
  shame_writhe: 'verdict_shame_writhe',
};
export const VERDICT_CLIP_DURATIONS: Record<VerdictClipName, number> = {
  last_breath: 1.6,
  shame_writhe: 1.7,
};
export type VerdictClipState = 'idle' | 'playing' | 'held';

/** Read-only snapshot of one live animator, sampled from the AnimationMixer
 * itself (not from intent flags) for the Wave-95 animation-truth probe. */
export interface SkinnedAnimatorProbe {
  state: SkeletalClipName;
  /** Attack variant played this frame; null outside an attack. */
  variant: SkeletalAttackVariant | null;
  stateTime: number;
  stateDuration: number;
  progress: number;
  /** Seconds from swing start to the authored contact key for this attack. */
  contactTime: number | null;
  /** Last sampled joint delta (radians) returned by update(). */
  step: number;
  verdict: VerdictClipName | null;
  verdictState: VerdictClipState;
  verdictTime: number;
  verdictDuration: number;
  /** AnimationMixer clock: strictly increasing while the mixer runs. */
  mixerTime: number;
  isRunning: boolean;
}

/** Contact fractions come from the authored attack clip key tables
 * (`arenaFinisher.ts` → actorAnimator.ts): the skeleton peaks when the
 * procedural rig peaks. Verdicts stretch these same poses over 1.2 seconds,
 * so their variant participates in the lead calculation through the same
 * single source as the live show's attack→hit schedule. */
export const SKELETAL_ATTACK_PEAK_FRACTION: Record<SkeletalKind, Record<SkeletalAttackVariant, number>> = {
  humanoid: Object.fromEntries(
    SKELETAL_ATTACK_VARIANTS.map((variant) => [variant, attackContactFraction(variant, 'humanoid')]),
  ) as Record<SkeletalAttackVariant, number>,
  quadruped: Object.fromEntries(
    SKELETAL_ATTACK_VARIANTS.map((variant) => [variant, attackContactFraction(variant, 'quadruped')]),
  ) as Record<SkeletalAttackVariant, number>,
};

function isAttackVariant(value: string | undefined): value is SkeletalAttackVariant {
  return Boolean(value && (SKELETAL_ATTACK_VARIANTS as string[]).includes(value));
}

function resolvedAttackVariant(kind: SkeletalKind, variant: string | undefined): SkeletalAttackVariant {
  const selected = isAttackVariant(variant) ? variant : kind === 'humanoid' ? 'slash' : 'claw';
  if (kind === 'humanoid') return selected === 'claw' || selected === 'bite' ? 'slash' : selected;
  return selected === 'bite' ? 'bite' : 'claw';
}

export function skeletalAttackLeadSeconds(
  kind: SkeletalKind,
  variant: SkeletalAttackVariant = kind === 'humanoid' ? 'slash' : 'claw',
  duration = SKELETAL_CLIP_DURATIONS.attack,
): number {
  return contactSeconds(variant, duration, kind);
}

const CLIP_SAMPLES: Record<SkeletalClipName, number> = {
  idle: 17,
  move: 17,
  attack: 17,
  block: 13,
  hit: 11,
  defeat: 17,
};

export interface SkinnedCastClips {
  clips: Record<SkeletalClipName, THREE.AnimationClip>;
  attackClips: Partial<Record<SkeletalAttackVariant, THREE.AnimationClip>>;
  /** Optional companion clips: keys are the short verdict names, the clip
   * names come from the GLB (verdict_last_breath / verdict_shame_writhe). */
  verdictClips?: Partial<Record<VerdictClipName, THREE.AnimationClip>>;
  kind: SkeletalKind;
  animatedBones: string[];
  trackCount: number;
  sampleBone: string;
}

export interface SkeletalController {
  getState(): string;
  /** Additive post-strike contact pulse (ActorAnimController.flinchPeak). */
  flinchPeak?: number;
  getSnapshot?(): {
    state: string;
    attackVariant?: string;
    stateTime: number;
    stateDuration: number;
    progress: number;
    flinchPeak?: number;
  };
}

type A3 = [number, number, number];
type Pose = Record<string, A3>;
const TAU = Math.PI * 2;
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

function add(pose: Pose, name: string, x = 0, y = 0, z = 0): void {
  pose[name] = [x, y, z];
}

/** Eased piecewise key curve, in [0,1]. */
function keyed(p: number, frames: [number, number][]): number {
  if (p <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i += 1) {
    const next = frames[i];
    if (p <= next[0]) {
      const prev = frames[i - 1];
      let u = (p - prev[0]) / Math.max(0.0001, next[0] - prev[0]);
      u = u * u * (3 - 2 * u);
      return prev[1] + (next[1] - prev[1]) * u;
    }
  }
  return frames[frames.length - 1][1];
}

function humanAttackPose(variant: SkeletalAttackVariant, p: number): Pose {
  const pose: Pose = {};
  const a = TAU * p;
  if (variant === 'salute') {
    const raise = keyed(p, [[0, 0], [0.22, 1], [0.74, 1], [1, 0]]);
    add(pose, 'spine', -0.16 * raise, 0, 0);
    add(pose, 'chest', -0.12 * raise, 0, 0);
    add(pose, 'head', -0.22 * raise, 0, 0);
    add(pose, 'upperArmR', -2.35 * raise, 0, -0.16 * raise);
    add(pose, 'foreArmR', -0.28 * raise, 0, 0);
    add(pose, 'upperArmL', -0.35 * raise, 0, 0.18 * raise);
    add(pose, 'cape', 0.10 * raise, 0, 0);
    return pose;
  }
  if (variant === 'cast') {
    const invoke = keyed(p, [[0, 0], [0.35, 0.75], [0.62, 1], [0.85, 0.25], [1, 0]]);
    add(pose, 'spine', -0.18 * invoke, 0, 0);
    add(pose, 'chest', -0.14 * invoke, 0.08 * invoke, 0);
    add(pose, 'head', -0.18 * invoke, 0, 0);
    add(pose, 'upperArmL', -1.65 * invoke, 0, 0.72 * invoke);
    add(pose, 'foreArmL', -0.42 * invoke, 0, 0);
    add(pose, 'handL', -0.35 * invoke, 0, 0);
    add(pose, 'upperArmR', -0.55 * invoke, 0, -0.28 * invoke);
    add(pose, 'cape', 0.16 * invoke, 0, 0);
    return pose;
  }
  if (variant === 'combo') {
    const first = keyed(p, [[0, 0], [0.16, 0.65], [0.34, -1], [0.50, 0.25], [1, 0]]);
    const second = keyed(p, [[0, 0], [0.42, 0], [0.50, 0.8], [0.68, -1], [0.86, 0], [1, 0]]);
    add(pose, 'pelvis', 0, 0.42 * first - 0.48 * second, 0);
    add(pose, 'spine', 0.08 * Math.abs(first + second), 0.50 * first - 0.55 * second, 0);
    add(pose, 'chest', 0, 0.55 * first - 0.50 * second, 0.12 * second);
    add(pose, 'upperArmR', 1.05 * first + 0.75 * second, 0, -0.55 * first + 0.45 * second);
    add(pose, 'foreArmR', -0.55 * Math.max(first, second), 0, 0);
    add(pose, 'upperArmL', 0.35 * first - 0.75 * second, 0, 0.30 * first);
    add(pose, 'thighL', -0.24 * Math.abs(first), 0, 0);
    add(pose, 'thighR', 0.26 * Math.abs(second), 0, 0);
    add(pose, 'cape', 0.20 * Math.sin(a), 0.22 * (first - second), 0);
    return pose;
  }
  if (variant === 'thrust') {
    const drive = keyed(p, [[0, 0], [0.26, -0.45], [0.48, 1], [0.72, 0.45], [1, 0]]);
    add(pose, 'pelvis', 0.20 * drive, -0.24 * drive, 0);
    add(pose, 'spine', 0.18 * drive, 0.28 * drive, 0);
    add(pose, 'chest', 0.12 * drive, 0.32 * drive, 0);
    add(pose, 'head', 0, -0.12 * drive, 0);
    add(pose, 'upperArmR', -1.85 * drive, 0, -0.22 * drive);
    add(pose, 'foreArmR', -0.28 * Math.max(0, -drive), 0, 0);
    add(pose, 'handR', -0.20 * drive, 0, 0);
    add(pose, 'upperArmL', 0.42 * drive, 0, 0.24 * drive);
    add(pose, 'thighL', -0.38 * Math.max(0, drive), 0, 0);
    add(pose, 'thighR', 0.42 * Math.max(0, drive), 0, 0);
    add(pose, 'cape', 0.22 * drive, 0.10 * drive, 0);
    return pose;
  }
  if (variant === 'slam' || variant === 'overhead') {
    const overhead = variant === 'overhead';
    const peak = overhead ? 0.56 : 0.62;
    const smash = keyed(p, [[0, 0], [0.30, -1], [peak, 1], [0.82, 0.35], [1, 0]]);
    add(pose, 'pelvis', 0.10 * smash, 0, 0);
    add(pose, 'spine', -0.42 * smash, 0, 0);
    add(pose, 'chest', -0.30 * smash, 0, 0);
    add(pose, 'neck', 0.22 * smash, 0, 0);
    add(pose, 'head', 0.24 * smash, 0, 0);
    add(pose, 'upperArmR', 1.55 * smash, 0, -0.12 * smash);
    add(pose, 'upperArmL', (overhead ? 0.55 : 1.55) * smash, 0, 0.12 * smash);
    add(pose, 'foreArmR', -0.35 * Math.max(0, -smash), 0, 0);
    add(pose, 'foreArmL', -0.35 * Math.max(0, -smash), 0, 0);
    add(pose, 'thighL', -0.22 * Math.max(0, smash), 0, 0);
    add(pose, 'thighR', 0.26 * Math.max(0, smash), 0, 0);
    add(pose, 'cape', -0.24 * smash, 0, 0);
    return pose;
  }
  if (variant === 'cleave') {
    const cut = keyed(p, [[0, 0], [0.30, -1], [0.55, 1], [0.78, 0.30], [1, 0]]);
    add(pose, 'pelvis', 0.04 * cut, 0.62 * cut, 0);
    add(pose, 'spine', 0.10 * cut, 0.72 * cut, -0.26 * cut);
    add(pose, 'chest', 0.08 * cut, 0.76 * cut, -0.30 * cut);
    add(pose, 'head', 0, -0.24 * cut, 0.16 * cut);
    add(pose, 'upperArmR', 1.25 * cut, 0, 0.72 * cut);
    add(pose, 'foreArmR', -0.40 * Math.max(0, -cut), 0, 0);
    add(pose, 'upperArmL', -0.30 * cut, 0, -0.35 * cut);
    add(pose, 'thighL', -0.30 * Math.max(0, cut), 0, 0);
    add(pose, 'thighR', 0.34 * Math.max(0, cut), 0, 0);
    add(pose, 'cape', 0.24 * cut, 0.28 * cut, 0);
    return pose;
  }
  // Horizontal slash (also the humanoid fallback for claw and bite).
  const arm = keyed(p, [[0, 0], [0.26, 0.90], [0.50, -1.20], [0.72, -0.35], [1, 0]]);
  const fore = keyed(p, [[0, 0], [0.26, -1.05], [0.50, -0.25], [0.72, -0.50], [1, 0]]);
  const twist = keyed(p, [[0, 0], [0.26, 0.48], [0.50, -0.62], [0.72, -0.16], [1, 0]]);
  const lean = keyed(p, [[0, 0], [0.26, -0.08], [0.50, 0.24], [0.72, 0.10], [1, 0]]);
  add(pose, 'pelvis', 0.03 * Math.sin(Math.PI * p), twist * 0.65, 0);
  add(pose, 'spine', lean, twist, 0);
  add(pose, 'chest', lean * 0.55, twist * 0.8, 0.03 * Math.sin(Math.PI * p));
  add(pose, 'neck', -0.03 * Math.sin(Math.PI * p), -twist * 0.35, 0);
  add(pose, 'head', 0.02 * Math.sin(Math.PI * p), -twist * 0.25, 0);
  add(pose, 'upperArmL', arm * 0.35, 0, 0.12);
  add(pose, 'upperArmR', arm, 0, -0.35 * arm);
  add(pose, 'foreArmL', fore * 0.35, 0, 0);
  add(pose, 'foreArmR', fore - 0.06, 0, 0);
  add(pose, 'handL', 0.12 * Math.sin(Math.PI * p), 0, 0);
  add(pose, 'handR', 0.22 * Math.sin(Math.PI * p), 0, 0);
  add(pose, 'thighL', -0.24 * Math.sin(Math.PI * p), 0, 0.025);
  add(pose, 'thighR', 0.20 * Math.sin(Math.PI * p), 0, -0.025);
  add(pose, 'shinL', 0.27 * Math.sin(Math.PI * p), 0, 0);
  add(pose, 'shinR', 0.10 * Math.sin(Math.PI * p), 0, 0);
  add(pose, 'cape', 0.14 * Math.sin(a), twist * 0.45, 0.035 * Math.sin(a));
  return pose;
}

function humanPose(clip: SkeletalClipName, p: number, attackVariant: SkeletalAttackVariant = 'slash'): Pose {
  const pose: Pose = {};
  const a = TAU * p;
  if (clip === 'idle') {
    const breath = Math.sin(a);
    const sway = Math.sin(a + 0.7);
    const look = Math.sin(a + 0.2) + 0.25 * Math.sin(2 * a + 1.1);
    add(pose, 'pelvis', 0.008 * Math.sin(a + 0.4), 0.015 * sway, 0.012 * Math.sin(a + 0.2));
    add(pose, 'spine', 0.022 * breath, 0.020 * sway, 0.008 * Math.sin(a + 0.5));
    add(pose, 'chest', 0.025 * breath, 0.030 * Math.sin(a + 0.55), 0.015 * Math.sin(a + 0.9));
    add(pose, 'neck', 0.025 * Math.sin(a + 0.5), 0.030 * look, 0.010 * Math.sin(a + 0.1));
    add(pose, 'head', 0.025 * Math.sin(a + 0.3), 0.15 * look, 0.035 * Math.sin(a + 0.4));
    add(pose, 'upperArmL', 0.045 * breath + 0.030 * sway, 0.010 * Math.sin(a + 0.8), 0.012 * Math.sin(a + 0.4));
    add(pose, 'upperArmR', 0.045 * breath - 0.030 * sway, -0.010 * Math.sin(a + 0.8), -0.012 * Math.sin(a + 0.4));
    add(pose, 'foreArmL', 0.040 * Math.sin(a + 0.9), 0, 0.010 * sway);
    add(pose, 'foreArmR', 0.040 * Math.sin(a + 1.2), 0, -0.010 * sway);
    add(pose, 'handL', 0.030 * Math.sin(a + 0.2), 0, 0.015 * sway);
    add(pose, 'handR', 0.030 * Math.sin(a + 0.6), 0, -0.015 * sway);
    add(pose, 'thighL', 0.008 * sway, 0, 0.005 * sway);
    add(pose, 'thighR', -0.008 * sway, 0, -0.005 * sway);
    add(pose, 'cape', 0.050 * Math.sin(a + 0.8) + 0.025 * Math.sin(2 * a + 0.3), 0.030 * sway, 0.025 * Math.sin(a + 0.8));
    return pose;
  }
  if (clip === 'move') {
    const s = Math.sin(a);
    add(pose, 'pelvis', 0.055, 0.080 * s, 0.030 * Math.cos(a));
    add(pose, 'spine', 0.075, 0.070 * s, -0.022 * Math.cos(a));
    add(pose, 'chest', 0.042, -0.070 * s, 0.018 * Math.cos(a));
    add(pose, 'neck', -0.035, 0.018 * s, 0);
    add(pose, 'head', -0.050, 0.040 * s, 0.010 * Math.cos(a));
    add(pose, 'thighL', -0.56 * s, 0, 0.022);
    add(pose, 'thighR', 0.56 * s, 0, -0.022);
    add(pose, 'shinL', 0.58 * Math.max(0, s) + 0.04, 0, 0);
    add(pose, 'shinR', 0.58 * Math.max(0, -s) + 0.04, 0, 0);
    add(pose, 'footL', -0.15 * Math.max(0, s) + 0.06 * Math.min(0, s), 0, 0);
    add(pose, 'footR', -0.15 * Math.max(0, -s) - 0.06 * Math.max(0, s), 0, 0);
    add(pose, 'upperArmL', 0.48 * s, 0, 0.025);
    add(pose, 'upperArmR', -0.48 * s, 0, -0.025);
    add(pose, 'foreArmL', -0.27 - 0.11 * Math.max(0, s), 0, 0);
    add(pose, 'foreArmR', -0.27 - 0.11 * Math.max(0, -s), 0, 0);
    add(pose, 'handL', 0.05 * s, 0, 0);
    add(pose, 'handR', -0.05 * s, 0, 0);
    add(pose, 'cape', 0.12 + 0.12 * Math.sin(2 * a + 0.5), 0.055 * s, 0.045 * Math.cos(a));
    return pose;
  }
  if (clip === 'attack') return humanAttackPose(attackVariant, p);
  if (clip === 'block') {
    const breath = Math.sin(a);
    add(pose, 'pelvis', 0.05, 0, 0);
    add(pose, 'spine', 0.08, 0, 0.02 * breath);
    add(pose, 'chest', 0.06 + 0.018 * breath, 0, 0.02 * breath);
    add(pose, 'neck', -0.03, 0, 0);
    add(pose, 'head', 0.03 + 0.01 * breath, 0.04 * breath, 0);
    add(pose, 'upperArmL', -0.62 + 0.02 * breath, 0, -0.28);
    add(pose, 'upperArmR', -0.62 + 0.02 * breath, 0, 0.28);
    add(pose, 'foreArmL', -1.22, 0, -0.08);
    add(pose, 'foreArmR', -1.22, 0, 0.08);
    add(pose, 'handL', 0.08 * Math.sin(a + 0.4), 0, 0);
    add(pose, 'handR', 0.08 * Math.sin(a + 0.4), 0, 0);
    add(pose, 'thighL', -0.10, 0, 0.05);
    add(pose, 'thighR', 0.08, 0, -0.05);
    add(pose, 'shinL', 0.23, 0, 0);
    add(pose, 'shinR', 0.18, 0, 0);
    add(pose, 'cape', 0.055 + 0.02 * Math.sin(a + 0.5), 0, 0.02 * breath);
    return pose;
  }
  if (clip === 'hit') {
    const kick = keyed(p, [[0, 0], [0.2, 1], [0.55, 0.25], [1, 0]]);
    add(pose, 'pelvis', -0.08 * kick, 0.10 * kick, 0.05 * kick);
    add(pose, 'spine', -0.18 * kick, -0.18 * kick, 0.05 * kick);
    add(pose, 'chest', -0.12 * kick, -0.08 * kick, 0.04 * kick);
    add(pose, 'neck', -0.14 * kick, 0, 0.05 * kick);
    add(pose, 'head', -0.20 * kick, 0.04 * kick, 0.07 * kick);
    add(pose, 'upperArmL', 0.46 * kick, 0, 0.10 * kick);
    add(pose, 'upperArmR', 0.34 * kick, 0, -0.10 * kick);
    add(pose, 'foreArmL', -0.26 * kick, 0, 0);
    add(pose, 'foreArmR', -0.20 * kick, 0, 0);
    add(pose, 'thighL', -0.10 * kick, 0, 0.05 * kick);
    add(pose, 'thighR', 0.14 * kick, 0, -0.05 * kick);
    add(pose, 'shinL', 0.22 * kick, 0, 0);
    add(pose, 'shinR', 0.16 * kick, 0, 0);
    add(pose, 'cape', 0.16 * kick, 0.04 * kick, 0.03 * kick);
    return pose;
  }
  const fall = keyed(p, [[0, 0], [0.18, 0.18], [0.62, 1], [1, 1]]);
  const settle = keyed(p, [[0, 0], [0.55, 0], [0.72, 1], [1, 1]]);
  add(pose, 'root', -1.20 * fall, 0.06 * fall, -0.12 * fall);
  add(pose, 'pelvis', 0.15 * settle, 0, 0.05 * fall);
  add(pose, 'spine', 0.20 * settle, 0.08 * fall, 0.06 * settle);
  add(pose, 'chest', 0.16 * settle, 0.10 * fall, 0.06 * settle);
  add(pose, 'neck', 0.18 * settle, 0.05 * fall, 0.08 * settle);
  add(pose, 'head', 0.20 * settle, 0.12 * fall, 0.12 * settle);
  add(pose, 'upperArmL', -0.32 * fall - 0.10 * settle, 0, -0.22 * settle);
  add(pose, 'upperArmR', -0.18 * fall - 0.16 * settle, 0, 0.20 * settle);
  add(pose, 'foreArmL', -0.50 * settle, 0, -0.12 * settle);
  add(pose, 'foreArmR', -0.38 * settle, 0, 0.10 * settle);
  add(pose, 'thighL', -0.25 * fall + 0.12 * settle, 0, 0.10 * settle);
  add(pose, 'thighR', 0.10 * fall - 0.06 * settle, 0, -0.06 * settle);
  add(pose, 'shinL', 0.42 * settle, 0, 0);
  add(pose, 'shinR', 0.22 * settle, 0, 0);
  add(pose, 'cape', 0.25 * fall + 0.10 * settle, 0.05 * settle, 0.05 * settle);
  return pose;
}

function quadrupedAttackPose(variant: SkeletalAttackVariant, p: number): Pose {
  const pose: Pose = {};
  if (variant === 'bite') {
    const lunge = keyed(p, [[0, 0], [0.30, -0.22], [0.50, 1], [0.72, 0.35], [1, 0]]);
    const jaw = keyed(p, [[0, 0], [0.30, 0.65], [0.50, -0.25], [0.72, 0], [1, 0]]);
    add(pose, 'root', -0.28 * lunge, 0.08 * lunge, 0);
    add(pose, 'spine', -0.18 * lunge, 0.04 * lunge, 0);
    add(pose, 'neck', -0.48 * lunge, 0, 0);
    add(pose, 'head', -0.42 * lunge, 0, -0.08 * lunge);
    add(pose, 'jaw', 0.62 * jaw, 0, 0);
    add(pose, 'foreUpperL', -0.20 * lunge, 0, 0.04);
    add(pose, 'foreUpperR', -0.20 * lunge, 0, -0.04);
    add(pose, 'hindUpperL', 0.28 * lunge, 0, 0);
    add(pose, 'hindUpperR', 0.28 * lunge, 0, 0);
    add(pose, 'tail1', -0.16 * lunge, 0.16 * lunge, 0);
    add(pose, 'tail2', 0, 0.16 * lunge, 0);
    return pose;
  }
  // Raking claw (also the quadruped fallback for humanoid-only variants).
  const rake = keyed(p, [[0, 0], [0.28, -0.45], [0.52, 1], [0.72, 0.25], [1, 0]]);
  add(pose, 'root', -0.10 * rake, 0.12 * rake, 0);
  add(pose, 'spine', 0.16 * rake, -0.08 * rake, 0);
  add(pose, 'neck', -0.20 * rake, 0.08 * rake, 0);
  add(pose, 'head', -0.18 * rake, 0.06 * rake, 0.10 * rake);
  add(pose, 'jaw', 0.12 * Math.max(0, rake), 0, 0);
  add(pose, 'foreUpperL', -1.05 * rake, 0, 0.28 * rake);
  add(pose, 'foreUpperR', -0.82 * rake, 0, -0.24 * rake);
  add(pose, 'foreLowerL', -0.42 * Math.max(0, rake), 0, 0);
  add(pose, 'foreLowerR', -0.32 * Math.max(0, rake), 0, 0);
  add(pose, 'forePawL', 0.30 * rake, 0, 0);
  add(pose, 'forePawR', 0.24 * rake, 0, 0);
  add(pose, 'hindUpperL', 0.30 * rake, 0, 0);
  add(pose, 'hindUpperR', 0.26 * rake, 0, 0);
  add(pose, 'tail1', -0.12 * rake, -0.20 * rake, 0.08 * rake);
  add(pose, 'tail2', 0, -0.20 * rake, 0);
  return pose;
}

function quadrupedPose(clip: SkeletalClipName, p: number, attackVariant: SkeletalAttackVariant = 'claw'): Pose {
  const pose: Pose = {};
  const a = TAU * p;
  if (clip === 'idle') {
    const breath = Math.sin(a);
    add(pose, 'spine', 0.016 * breath, 0.025 * Math.sin(a + 0.6), 0.012 * Math.sin(a + 0.4));
    add(pose, 'neck', 0.022 * Math.sin(a + 0.3), 0.045 * Math.sin(a + 0.6), 0.018 * Math.sin(a + 0.5));
    add(pose, 'head', 0.030 * Math.sin(a + 0.8), 0.14 * Math.sin(a + 0.2) + 0.04 * Math.sin(2 * a), 0.045 * Math.sin(a + 0.7));
    add(pose, 'jaw', 0.045 + 0.03 * breath, 0, 0);
    add(pose, 'tail1', 0.018 * breath, 0.18 * Math.sin(a + 0.4), 0.03 * Math.sin(a + 0.2));
    add(pose, 'tail2', 0, 0.23 * Math.sin(a + 0.8), 0.04 * Math.sin(a + 0.5));
    add(pose, 'tail3', 0, 0.30 * Math.sin(a + 1.2), 0.05 * Math.sin(a + 0.8));
    add(pose, 'foreUpperL', 0.018 * breath, 0, 0);
    add(pose, 'foreUpperR', 0.018 * breath, 0, 0);
    return pose;
  }
  if (clip === 'move') {
    const s = Math.sin(a);
    const liftL = Math.max(0, s);
    const liftR = Math.max(0, -s);
    add(pose, 'spine', 0.03 * Math.cos(2 * a), 0.05 * s, 0.035 * s);
    add(pose, 'neck', -0.03, -0.035 * s, 0.02 * s);
    add(pose, 'head', -0.02, -0.035 * s, 0.02 * s);
    add(pose, 'jaw', 0.035, 0, 0);
    add(pose, 'foreUpperL', 0.48 * s, 0, 0.025 * liftL);
    add(pose, 'foreUpperR', -0.48 * s, 0, -0.025 * liftR);
    add(pose, 'foreLowerL', -0.42 * liftL, 0, 0);
    add(pose, 'foreLowerR', -0.42 * liftR, 0, 0);
    add(pose, 'forePawL', 0.22 * liftL, 0, 0);
    add(pose, 'forePawR', 0.22 * liftR, 0, 0);
    add(pose, 'hindUpperL', -0.50 * s, 0, -0.025 * liftL);
    add(pose, 'hindUpperR', 0.50 * s, 0, 0.025 * liftR);
    add(pose, 'hindLowerL', -0.45 * liftL, 0, 0);
    add(pose, 'hindLowerR', -0.45 * liftR, 0, 0);
    add(pose, 'hindPawL', 0.24 * liftL, 0, 0);
    add(pose, 'hindPawR', 0.24 * liftR, 0, 0);
    add(pose, 'tail1', 0.02, 0.22 * Math.sin(a + 0.7), 0.08 * s);
    add(pose, 'tail2', 0, 0.28 * Math.sin(a + 0.9), 0.04 * s);
    add(pose, 'tail3', 0, 0.32 * Math.sin(a + 1.2), 0.04 * s);
    return pose;
  }
  if (clip === 'attack') return quadrupedAttackPose(attackVariant, p);
  if (clip === 'block') {
    const breath = Math.sin(a);
    add(pose, 'spine', -0.05, 0, 0.02 * breath);
    add(pose, 'neck', 0.12, 0, 0);
    add(pose, 'head', 0.09, 0.03 * breath, 0);
    add(pose, 'jaw', 0.02, 0, 0);
    add(pose, 'foreUpperL', -0.16, 0, 0.07);
    add(pose, 'foreUpperR', -0.16, 0, -0.07);
    add(pose, 'hindUpperL', 0.10, 0, 0);
    add(pose, 'hindUpperR', 0.10, 0, 0);
    add(pose, 'tail1', 0.02 * breath, 0.06 * breath, 0);
    return pose;
  }
  if (clip === 'hit') {
    const kick = keyed(p, [[0, 0], [0.2, 1], [0.55, 0.3], [1, 0]]);
    add(pose, 'spine', 0.13 * kick, 0.10 * kick, 0.08 * kick);
    add(pose, 'neck', 0.18 * kick, 0.08 * kick, 0.05 * kick);
    add(pose, 'head', 0.15 * kick, 0.10 * kick, 0.05 * kick);
    add(pose, 'jaw', 0.18 * kick, 0, 0);
    add(pose, 'foreUpperL', -0.12 * kick, 0, 0.06 * kick);
    add(pose, 'foreUpperR', 0.10 * kick, 0, -0.06 * kick);
    add(pose, 'tail1', 0.15 * kick, 0.12 * kick, 0);
    add(pose, 'tail2', 0.10 * kick, 0.10 * kick, 0);
    return pose;
  }
  const fall = keyed(p, [[0, 0], [0.18, 0.15], [0.65, 1], [1, 1]]);
  const settle = keyed(p, [[0, 0], [0.58, 0], [0.72, 1], [1, 1]]);
  add(pose, 'root', 0.08 * fall, 0, 1.28 * fall);
  add(pose, 'spine', 0.10 * settle, 0, 0.10 * settle);
  add(pose, 'neck', 0.22 * settle, 0.08 * fall, 0.15 * settle);
  add(pose, 'head', 0.20 * settle, 0.12 * fall, 0.15 * settle);
  add(pose, 'jaw', 0.22 * settle, 0, 0);
  add(pose, 'foreUpperL', -0.28 * settle, 0, 0.22 * settle);
  add(pose, 'foreUpperR', -0.10 * settle, 0, -0.16 * settle);
  add(pose, 'foreLowerL', -0.22 * settle, 0, 0.10 * settle);
  add(pose, 'foreLowerR', -0.15 * settle, 0, -0.10 * settle);
  add(pose, 'hindUpperL', 0.18 * settle, 0, 0.10 * settle);
  add(pose, 'hindUpperR', 0.10 * settle, 0, -0.08 * settle);
  add(pose, 'tail1', 0.10 * settle, 0.22 * settle, 0.18 * settle);
  add(pose, 'tail2', 0, 0.22 * settle, 0.12 * settle);
  add(pose, 'tail3', 0, 0.18 * settle, 0.10 * settle);
  return pose;
}

interface BoneRest {
  restLocal: THREE.Quaternion;
  inverseWorld: THREE.Quaternion;
}

function makeQuaternion(rest: BoneRest, angles: A3): THREE.Quaternion {
  const axisX = X_AXIS.clone().applyQuaternion(rest.inverseWorld).normalize();
  const axisY = Y_AXIS.clone().applyQuaternion(rest.inverseWorld).normalize();
  const axisZ = Z_AXIS.clone().applyQuaternion(rest.inverseWorld).normalize();
  const qx = new THREE.Quaternion().setFromAxisAngle(axisX, angles[0]);
  const qy = new THREE.Quaternion().setFromAxisAngle(axisY, angles[1]);
  const qz = new THREE.Quaternion().setFromAxisAngle(axisZ, angles[2]);
  return qx.multiply(qy).multiply(qz).multiply(rest.restLocal);
}

/** Build the six public states plus internal attack variants directly in
 * bone-local quaternion space. Rest-world X/Y/Z mean pitch/twist/roll. */
export function buildSkinnedCastClips(root: THREE.Object3D, kind: SkeletalKind): SkinnedCastClips | null {
  root.updateMatrixWorld(true);
  const bones = new Map<string, THREE.Bone>();
  root.traverse((item) => {
    const bone = item as THREE.Bone;
    if (bone.isBone) bones.set(bone.name, bone);
  });
  if (bones.size === 0) return null;
  const rest = new Map<string, BoneRest>();
  for (const [name, bone] of bones) {
    const q = new THREE.Quaternion();
    bone.getWorldQuaternion(q);
    rest.set(name, { restLocal: bone.quaternion.clone(), inverseWorld: q.invert() });
  }
  const poseFn = kind === 'humanoid' ? humanPose : quadrupedPose;
  const clips = {} as Record<SkeletalClipName, THREE.AnimationClip>;
  const attackClips: Partial<Record<SkeletalAttackVariant, THREE.AnimationClip>> = {};
  const animatedBones = new Set<string>();
  let trackCount = 0;
  for (const name of SKELETAL_CLIP_NAMES) {
    const variants: (SkeletalAttackVariant | undefined)[] = name === 'attack' ? SKELETAL_ATTACK_VARIANTS : [undefined];
    for (const variant of variants) {
    const frames = CLIP_SAMPLES[name];
    const times: number[] = [];
    const values: number[][] = [];
    const tracks: THREE.KeyframeTrack[] = [];
    const perBoneValues = new Map<string, number[]>();
    for (let i = 0; i < frames; i += 1) {
      const p = i / (frames - 1);
      times.push(p * SKELETAL_CLIP_DURATIONS[name]);
      const pose = poseFn(name, p, variant);
      for (const [boneName, angles] of Object.entries(pose)) {
        const r = rest.get(boneName);
        if (!r) continue;
        const q = makeQuaternion(r, angles);
        let arr = perBoneValues.get(boneName);
        if (!arr) {
          arr = [];
          perBoneValues.set(boneName, arr);
          animatedBones.add(boneName);
        }
        arr.push(q.x, q.y, q.z, q.w);
      }
    }
    for (const [boneName, arr] of perBoneValues) {
      if (arr.length !== times.length * 4) continue;
      tracks.push(new THREE.QuaternionKeyframeTrack(boneName + '.quaternion', times, arr));
      trackCount += 1;
    }
    const clip = new THREE.AnimationClip(
      'skinned_cast_' + kind + '_' + name + (variant ? '_' + variant : ''),
      SKELETAL_CLIP_DURATIONS[name],
      tracks,
    );
    if (variant) {
      attackClips[variant] = clip;
      if (variant === resolvedAttackVariant(kind, undefined)) clips[name] = clip;
    } else {
      clips[name] = clip;
    }
    }
  }
  const sampleBone = kind === 'humanoid' ? 'head' : 'tail1';
  return { clips, attackClips, kind, animatedBones: [...animatedBones], trackCount, sampleBone };
}

/** Owns one AnimationMixer for one skinned clone and maps the existing
 * ActorAnimController state and attack snapshot onto procedural clips. */
export class SkinnedCastAnimator {
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions: Record<string, THREE.AnimationAction>;
  private readonly sampleBone: THREE.Bone | null;
  private readonly lastSample = new THREE.Quaternion();
  private readonly sampleWorld = new THREE.Vector3();
  private readonly flinchBones: Array<{
    bone: THREE.Bone;
    axis: THREE.Vector3;
    amount: number;
    /** Post-mixer base quaternion for the current frame (before the additive twitch). */
    base: THREE.Quaternion;
  }> = [];
  private readonly flinchQuat = new THREE.Quaternion();
  private readonly verdictActions: Partial<Record<VerdictClipName, THREE.AnimationAction>> = {};
  private verdictName: VerdictClipName | null = null;
  private verdictAction: THREE.AnimationAction | null = null;
  private current: SkeletalClipName = 'idle';
  private currentAction = 'idle';
  private disposed = false;
  private lastStep = 0;
  private lastAttackVariant: SkeletalAttackVariant | null = null;
  private lastStateTime = 0;
  private lastStateDuration = 0;
  private lastStateProgress = 0;

  constructor(
    private readonly cloneRoot: THREE.Object3D,
    private readonly clipSet: SkinnedCastClips,
    private readonly controller: SkeletalController | null,
    phaseSeed = 0,
  ) {
    this.mixer = new THREE.AnimationMixer(cloneRoot);
    this.actions = {} as Record<string, THREE.AnimationAction>;
    for (const name of SKELETAL_CLIP_NAMES) {
      if (name === 'attack') continue;
      const action = this.mixer.clipAction(clipSet.clips[name]);
      action.clampWhenFinished = name === 'hit' || name === 'defeat';
      action.loop = action.clampWhenFinished ? THREE.LoopOnce : THREE.LoopRepeat;
      this.actions[name] = action;
    }
    for (const [variant, clip] of Object.entries(clipSet.attackClips)) {
      if (!clip) continue;
      const action = this.mixer.clipAction(clip);
      action.clampWhenFinished = true;
      action.loop = THREE.LoopOnce;
      this.actions['attack_' + variant] = action;
    }
    for (const name of VERDICT_CLIP_NAMES) {
      const clip = clipSet.verdictClips?.[name];
      if (!clip) continue;
      const action = this.mixer.clipAction(clip);
      action.clampWhenFinished = true;
      action.loop = THREE.LoopOnce;
      this.verdictActions[name] = action;
    }
    const idle = this.actions.idle;
    idle.reset().play();
    idle.time = ((phaseSeed * 0.37) % SKELETAL_CLIP_DURATIONS.idle);
    const found = cloneRoot.getObjectByName(clipSet.sampleBone);
    this.sampleBone = (found as THREE.Bone | null) && ((found as THREE.Bone).isBone) ? (found as THREE.Bone) : null;
    if (this.sampleBone) this.lastSample.copy(this.sampleBone.quaternion);

    // Additive contact-flinch channels, layered after the mixer writes the
    // held defeat pose. Bones are cached once; rigs that lack a bone skip it.
    const addFlinch = (name: string, axis: THREE.Vector3, amount: number): void => {
      const bone = cloneRoot.getObjectByName(name) as THREE.Bone | null;
      if (bone && bone.isBone) {
        this.flinchBones.push({ bone, axis, amount, base: bone.quaternion.clone() });
      }
    };
    addFlinch('spine', X_AXIS, -0.16);
    addFlinch('chest', X_AXIS, -0.14);
    addFlinch('head', X_AXIS, -0.22);
    if (clipSet.kind === 'humanoid') {
      addFlinch('upperArmL', Z_AXIS, -0.30);
      addFlinch('upperArmR', Z_AXIS, 0.24);
    }
  }

  get state(): SkeletalClipName { return this.current; }
  get animatedBoneCount(): number { return this.clipSet.animatedBones.length; }
  get trackCount(): number { return this.clipSet.trackCount; }
  get hasVerdictClips(): boolean { return VERDICT_CLIP_NAMES.some((name) => Boolean(this.verdictActions[name])); }
  get verdictClipName(): VerdictClipName | null { return this.verdictName; }
  /** Playback time of the active verdict clip, read straight from its action. */
  get verdictClipTime(): number { return this.verdictAction ? this.verdictAction.time : 0; }
  get verdictClipDuration(): number { return this.verdictAction ? this.verdictAction.getClip().duration : 0; }
  /** AnimationMixer clock and running flag — diagnostics only. */
  get mixerTime(): number { return this.mixer.time; }
  get isRunning(): boolean { return !this.disposed && this.mixer.time > 0 && this.mixer.timeScale > 0; }
  get attackVariant(): SkeletalAttackVariant | null {
    return this.current === 'attack' ? this.lastAttackVariant : null;
  }
  get verdictState(): VerdictClipState {
    if (!this.verdictName || !this.verdictAction) return 'idle';
    const duration = this.verdictAction.getClip().duration;
    return this.verdictAction.time >= duration - 1e-4 ? 'held' : 'playing';
  }

  /** JSON-safe probe of what the mixer is actually doing this frame. */
  describe(): SkinnedAnimatorProbe {
    const variant = this.attackVariant;
    const kind: SkeletalKind = this.clipSet.kind === 'quadruped' ? 'quadruped' : 'humanoid';
    return {
      state: this.current,
      variant,
      stateTime: this.lastStateTime,
      stateDuration: this.lastStateDuration,
      progress: this.lastStateProgress,
      contactTime: variant ? contactSeconds(variant, this.lastStateDuration, kind) : null,
      step: this.lastStep,
      verdict: this.verdictName,
      verdictState: this.verdictState,
      verdictTime: this.verdictClipTime,
      verdictDuration: this.verdictClipDuration,
      mixerTime: this.mixer.time,
      isRunning: this.isRunning,
    };
  }

  /** World Y of the sample bone (head for humanoids) — live diagnostics. */
  sampleBoneWorldY(): number | null {
    if (!this.sampleBone) return null;
    this.sampleBone.getWorldPosition(this.sampleWorld);
    return this.sampleWorld.y;
  }

  /** Cross-fade from the controller's face-down hold into a one-shot verdict
   * clip. The override sits above ActorAnimController: its 'defeat' state
   * remains the truth for every other system. One clip per actor; a second
   * call is ignored (same name returns true, a different one false). */
  playVerdictClip(name: VerdictClipName): boolean {
    if (this.disposed) return false;
    const action = this.verdictActions[name];
    if (!action) return false;
    if (this.verdictName !== null) return this.verdictName === name;
    const previous = this.actions[this.currentAction];
    action.stopFading();
    action.reset();
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(1);
    action.fadeIn(0.12);
    action.play();
    if (previous) {
      previous.stopFading();
      previous.fadeOut(0.12);
    }
    this.verdictName = name;
    this.verdictAction = action;
    return true;
  }

  /** Fade back to the controller's clip over 0.18 s without resetting it. */
  releaseVerdictClip(): void {
    if (this.disposed || this.verdictName === null) return;
    this.verdictAction?.stopFading();
    this.verdictAction?.fadeOut(0.18);
    const base = this.actions[this.currentAction];
    if (base) {
      base.stopFading();
      base.enabled = true;
      base.paused = false;
      base.fadeIn(0.18);
      base.play();
    }
    this.verdictName = null;
    this.verdictAction = null;
  }

  private transition(next: SkeletalClipName, actionName: string = next): void {
    const previous = this.actions[this.currentAction];
    const action = this.actions[actionName];
    if (!action) return;
    action.stopFading();
    action.reset();
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(1);
    action.fadeIn(0.16);
    action.play();
    if (previous !== action) {
      previous.stopFading();
      previous.fadeOut(0.16);
    }
    this.current = next;
    this.currentAction = actionName;
  }

  /** Advance mixer and return how far the sampled joint rotated this frame.
   * `verdictDt` is the unscaled arena clock used by the verdict clip while
   * the rest of the cast runs on the slow-motion `dt`. */
  update(dt: number, reducedMotion: boolean, verdictDt: number = dt): number {
    if (this.disposed) return 0;
    const snapshot = this.controller?.getSnapshot?.();
    const raw = snapshot?.state ?? (this.controller ? this.controller.getState() : 'idle');
    const next = (SKELETAL_CLIP_NAMES as string[]).includes(raw) ? (raw as SkeletalClipName) : 'idle';
    const variant = next === 'attack' ? resolvedAttackVariant(this.clipSet.kind, snapshot?.attackVariant) : undefined;
    const actionName = variant ? 'attack_' + variant : next;
    this.lastAttackVariant = variant ?? null;
    this.lastStateTime = snapshot && Number.isFinite(snapshot.stateTime) ? snapshot.stateTime : 0;
    this.lastStateDuration = snapshot && Number.isFinite(snapshot.stateDuration)
      ? Math.max(0.05, snapshot.stateDuration)
      : SKELETAL_CLIP_DURATIONS[next];
    this.lastStateProgress = snapshot && Number.isFinite(snapshot.progress)
      ? THREE.MathUtils.clamp(snapshot.progress, 0, 1)
      : 0;
    const verdictActive = this.verdictName !== null;
    if (!verdictActive && (next !== this.current || actionName !== this.currentAction)) this.transition(next, actionName);
    if (variant && snapshot) {
      const action = this.actions[actionName];
      const duration = Number.isFinite(snapshot.stateDuration) ? Math.max(0.05, snapshot.stateDuration) : SKELETAL_CLIP_DURATIONS.attack;
      const progress = Number.isFinite(snapshot.progress) ? THREE.MathUtils.clamp(snapshot.progress, 0, 1) : 0;
      action.setEffectiveTimeScale(SKELETAL_CLIP_DURATIONS.attack / duration);
      action.time = progress * SKELETAL_CLIP_DURATIONS.attack;
    }
    this.mixer.timeScale = reducedMotion && !verdictActive ? 0.24 : 1;
    if (verdictActive && this.verdictAction) {
      // The verdict clip is scheduled against the arena render clock, which
      // keeps running through the finishing slow-motion. Compensate for both
      // the reduced mixer timescale and the slow-mo already folded into dt.
      const mixerScale = this.mixer.timeScale;
      const rate = dt > 0 && mixerScale > 0 ? verdictDt / (dt * mixerScale) : 1;
      this.verdictAction.setEffectiveTimeScale(rate);
    }
    // Undo last frame's additive twitch first. A finished LoopOnce clip with
    // clampWhenFinished keeps its pose but no longer rewrites the bone each
    // mixer.update(), so the cached base is what makes the pulse decay instead
    // of accumulating on the fallen skeleton.
    for (const entry of this.flinchBones) {
      entry.bone.quaternion.copy(entry.base);
    }
    this.mixer.update(dt);
    // Post-strike twitch: same additive pitch as the procedural rig, applied
    // on top of the clamped defeat pose. The mixer rewrites animated bone
    // quaternions every frame, so this never accumulates across frames.
    const flinch = THREE.MathUtils.clamp(
      snapshot?.flinchPeak ?? this.controller?.flinchPeak ?? 0,
      0,
      1,
    );
    for (const entry of this.flinchBones) {
      // Remember what the mixer produced this frame (the mixer skips writing a
      // binding when its accumulated value is unchanged, so this cache — not
      // another mixer.update — is the base to return to next frame).
      entry.base.copy(entry.bone.quaternion);
      if (flinch > 0.0001) {
        this.flinchQuat.setFromAxisAngle(entry.axis, entry.amount * flinch);
        entry.bone.quaternion.multiply(this.flinchQuat);
      }
    }
    if (!this.sampleBone) {
      this.lastStep = 0;
      return 0;
    }
    const delta = this.sampleBone.quaternion.angleTo(this.lastSample);
    this.lastSample.copy(this.sampleBone.quaternion);
    this.lastStep = delta;
    return delta;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const action of Object.values(this.actions)) action.stop();
    for (const action of Object.values(this.verdictActions)) action?.stop();
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.cloneRoot);
    for (const name of VERDICT_CLIP_NAMES) {
      const clip = this.clipSet.verdictClips?.[name];
      if (clip) this.mixer.uncacheClip(clip);
    }
    this.verdictName = null;
    this.verdictAction = null;
  }
}
