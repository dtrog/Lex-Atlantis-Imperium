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
  move: 37,
  attack: 33,
  block: 19,
  hit: 19,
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
  /** Hip travel per action, applied to the root bone beside the
   * quaternion-only clips so bent knees lower the body onto planted feet. */
  rootMotion: Record<string, RootMotion>;
  /** Ground speed (rig units per second) at which `move` does not skate. */
  strideSpeed: number;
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

/** Monotone cubic through authored keys: it stops only at true extremes, so a
 * sweep carries its speed through the contact key into the follow-through. */
function flow(p: number, keys: readonly (readonly [number, number])[]): number {
  const last = keys.length - 1;
  if (p <= keys[0][0]) return keys[0][1];
  if (p >= keys[last][0]) return keys[last][1];
  let i = 0;
  while (p > keys[i + 1][0]) i += 1;
  const slope = (k: number): number => (keys[k + 1][1] - keys[k][1]) / (keys[k + 1][0] - keys[k][0]);
  const tangent = (k: number): number => {
    if (k === 0 || k === last) return 0;
    const before = slope(k - 1);
    const after = slope(k);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const h = keys[i + 1][0] - keys[i][0];
  const u = (p - keys[i][0]) / h;
  return hermite(u, keys[i][1], keys[i + 1][1], tangent(i) * h, tangent(i + 1) * h);
}

function hermite(u: number, from: number, to: number, slopeIn: number, slopeOut: number): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * from + (u3 - 2 * u2 + u) * slopeIn
    + (3 * u2 - 2 * u3) * to + (u3 - u2) * slopeOut;
}

/** Smooth 0 → 1 → 0 pulse between two times. */
function bell(p: number, from: number, to: number): number {
  return p <= from || p >= to ? 0 : Math.sin((Math.PI * (p - from)) / (to - from)) ** 2;
}

/** Where a sole goes, in leg lengths from its rest spot. Positive pitch rolls
 * over the toe (heel up), negative rocks on the heel (toe up). */
interface FootGoal {
  x?: number;
  z?: number;
  lift?: number;
  pitch?: number;
  yaw?: number;
  /** Airborne paw: never pulls the body down to keep it in reach. */
  free?: boolean;
  /** Desired knee flexion (radians) for this sample; the solver bends the leg
   * to it instead of letting rig proportions decide the angle. */
  bend?: number;
  /** Swing sample: its ankle height is solved for the bend target. */
  swing?: boolean;
  /** 0..1 weight of the bend target during swing (blends out of the lift path). */
  blend?: number;
}
type LegSlot = 'L' | 'R' | 'frontL' | 'frontR' | 'rearL' | 'rearR';
/** Joint angles plus the hip offset and foot goals the leg solver plants. */
interface Motion {
  pose: Pose;
  hip: A3;
  feet: Partial<Record<LegSlot, FootGoal>>;
  /** 0..1 per arm: how far the sculpted rest arm is first straightened, so a
   * strike reads the same on rigs exported with different arm poses. */
  arms: { L: number; R: number };
}

function newMotion(): Motion {
  return { pose: {}, hip: [0, 0, 0], feet: {}, arms: { L: 0, R: 0 } };
}

/** Arm in body terms: raise forwards, spread outwards, bend the elbow. */
function arm(pose: Pose, side: 'L' | 'R', raise: number, spread: number, bend: number): void {
  const out = side === 'L' ? 1 : -1;
  add(pose, 'upperArm' + side, -raise, 0, out * spread);
  add(pose, 'foreArm' + side, -bend, 0, 0);
}

/** One planted-and-swinging foot. Phase 0 is touchdown; the sole travels back
 * at constant speed through stance, so it does not skate. */
function stepFoot(phase: number, reach: number, duty: number, height: number, roll: readonly (readonly [number, number])[], bend?: readonly (readonly [number, number])[], stanceBend = 0.5): FootGoal {
  const q = phase - Math.floor(phase);
  const pitch = flow(q, roll);
  const knee = bend ? flow(q, bend) : undefined;
  if (q < duty) {
    // Only the leading half of stance (the leg that landed at the start of its
    // half cycle) drives the pelvis height to its knee target; the trailing leg
    // of double support is free to fold as the geometry demands.
    return { z: STANCE_BIAS + reach * (1 - (2 * q) / duty), pitch, bend: q < stanceBend ? knee : undefined };
  }
  const u = (q - duty) / (1 - duty);
  const slope = (-2 * reach * (1 - duty)) / duty;
  const t = Math.min(1, u / 0.3);
  return {
    z: STANCE_BIAS + hermite(u, -reach, reach, slope, slope),
    lift: height * Math.sin(Math.PI * u) ** 2,
    pitch,
    bend: knee,
    swing: knee !== undefined,
    blend: t * t * (3 - 2 * t),
  };
}

/** Stance is centred behind the hip: heel lands close, toe leaves far back. */
const STANCE_BIAS = -0.09;
const WALK_REACH = 0.45;
const WALK_DUTY = 0.6;
const TROT_REACH = 0.36;
const TROT_DUTY = 0.54;
/** Heel strike, foot flat, heel rise, toe-off, clearance, toe up again. */
const WALK_ROLL = [[0, -0.24], [0.10, 0], [0.36, 0], [0.60, 0.54], [0.66, 0.56], [0.82, 0.05], [0.94, -0.24], [1, -0.24]] as const;
const PAW_ROLL = [[0, 0], [0.34, 0], [0.54, 0.24], [0.70, 0.34], [0.92, 0], [1, 0]] as const;
/** Trot knee flexion in radians over one leg phase: short stance fold at
 * contact, extension under the body, then one clean swing fold (peak 66°). */
const TROT_KNEE = [
  [0, 0.105], [0.1, 0.279], [0.2, 0.419], [0.3, 0.524], [0.4, 0.628], [0.5, 0.489], [0.54, 0.454], [0.6, 0.768], [0.68, 1.082], [0.76, 1.152], [0.84, 0.977], [0.92, 0.698], [1, 0.279],
] as const;
/** Walking knee flexion in radians over one leg phase: soft heel strike,
 * loading fold, extension through mid stance, fold again into swing. */
const WALK_KNEE = [
  [0, 0.140], [0.06, 0.279], [0.12, 0.349], [0.18, 0.279], [0.26, 0.175], [0.36, 0.157],
  [0.44, 0.244], [0.5, 0.384], [0.56, 0.559], [0.6, 0.698], [0.66, 0.908], [0.72, 1.047],
  [0.78, 1.047], [0.84, 0.838], [0.9, 0.489], [0.95, 0.244], [1, 0.140],
] as const;

type Beats = readonly number[];
interface Strike {
  /** Key times for the arm; hips and chest run ahead of it. */
  times?: Beats;
  hand?: 'L';
  /** Front-foot step and rear-heel lift. */
  step: number;
  heel: number;
  /** Torso turn (positive drives the right shoulder forward) and lean. */
  turn: Beats;
  lean: Beats;
  /** Hip travel in leg lengths. */
  drive: Beats;
  drop: Beats;
  raise: Beats;
  spread: Beats;
  bend: Beats;
  /** Guard arm: raise, spread, bend. */
  guard: [Beats, Beats, Beats];
}
const GUARD: Strike['guard'] = [[0.85, 0.70, 0.75], [-0.05, 0.10, 0.05], [1.70, 1.85, 1.75]];
/** Beats are wind-up, contact, follow-through. */
const STRIKES: Record<Exclude<SkeletalAttackVariant, 'claw' | 'bite' | 'salute'>, Strike> = {
  slash: {
    step: 0.42, heel: 0.45, turn: [-0.85, 0.55, 0.80], lean: [-0.04, 0.20, 0.24],
    drive: [-0.06, 0.22, 0.24], drop: [-0.06, -0.11, -0.12],
    raise: [1.35, 1.35, 0.70], spread: [0.95, 0.45, -0.85], bend: [1.70, 0.15, 0.55], guard: GUARD,
  },
  thrust: {
    step: 0.62, heel: 0.65, turn: [-0.75, 0.70, 0.90], lean: [0.02, 0.26, 0.22],
    drive: [-0.10, 0.36, 0.42], drop: [-0.09, -0.16, -0.16],
    raise: [-0.45, 1.60, 0.95], spread: [0.15, -0.12, -0.05], bend: [1.90, 0.04, 0.60], guard: [[0.95, 0.25, 0.45], [0, 0.35, 0.25], [1.45, 1.20, 1.40]],
  },
  overhead: {
    step: 0.44, heel: 0.55, turn: [-0.35, 0.30, 0.42], lean: [-0.22, 0.30, 0.44],
    drive: [-0.07, 0.24, 0.26], drop: [-0.02, -0.13, -0.17],
    raise: [2.65, 1.70, 0.45], spread: [0.20, 0.02, -0.30], bend: [1.50, 0.10, 0.42], guard: GUARD,
  },
  slam: {
    step: 0.38, heel: 0.40, turn: [0, 0, 0], lean: [-0.28, 0.42, 0.58],
    drive: [-0.08, 0.20, 0.22], drop: [0, -0.18, -0.24],
    raise: [2.70, 1.75, 0.55], spread: [0.12, -0.12, -0.12], bend: [1.45, 0.12, 0.45], guard: [[2.70, 1.75, 0.55], [0.12, -0.12, -0.12], [1.45, 0.12, 0.45]],
  },
  cleave: {
    step: 0.46, heel: 0.55, turn: [-1.15, 0.70, 1.15], lean: [0, 0.22, 0.26],
    drive: [-0.08, 0.22, 0.25], drop: [-0.10, -0.15, -0.16],
    raise: [1.35, 1.40, 1.15], spread: [1.35, 0.65, -1.00], bend: [0.95, 0.08, 0.70], guard: [[0.80, 0.90, 0.55], [-0.25, 0.30, 0.70], [1.60, 1.30, 1.10]],
  },
  cast: {
    hand: 'L', step: 0.30, heel: 0.30, turn: [0.55, -0.40, -0.70], lean: [-0.08, 0.14, 0.10],
    drive: [-0.07, 0.16, 0.19], drop: [-0.05, -0.08, -0.07],
    raise: [0.55, 1.55, 0.75], spread: [0.25, 0, 0.05], bend: [2.05, 0.06, 0.30], guard: [[0.35, 0.10, 0.20], [0.30, 0.45, 0.35], [1.30, 1.10, 1.20]],
  },
  combo: {
    times: [0.17, 0.34, 0.50, 0.68, 0.81],
    step: 0.44, heel: 0.50, turn: [-0.60, 0.50, 0.85, -0.10, -0.45], lean: [0, 0.18, 0.10, 0.22, 0.18],
    drive: [-0.05, 0.18, 0.14, 0.26, 0.24], drop: [-0.06, -0.11, -0.09, -0.14, -0.13],
    raise: [1.25, 1.40, 1.15, 1.45, 1.20], spread: [0.75, 0.50, -0.85, 0, 0.70], bend: [1.60, 0.12, 1.30, 0.10, 0.55],
    guard: [[0.85, 0.70, 0.85, 0.60, 0.70], [0, 0.10, 0, 0.25, 0.15], [1.70, 1.80, 1.65, 1.75, 1.70]],
  },
};

function humanAttackPose(variant: SkeletalAttackVariant, p: number): Motion {
  const motion = newMotion();
  const { pose, hip, feet, arms } = motion;
  const contact = SKELETAL_ATTACK_PEAK_FRACTION.humanoid[variant];
  if (variant === 'salute') {
    const raise = flow(p, [[0, 0], [0.12, -0.06], [contact, 1], [0.52, 0.97], [0.64, 0.96], [1, 0]]);
    const chest = flow(p, [[0, 0], [contact - 0.08, 1], [0.74, 1], [0.96, 0], [1, 0]]);
    add(pose, 'spine', -0.06 * chest, 0, 0);
    add(pose, 'chest', -0.10 * chest, 0.10 * chest, 0);
    add(pose, 'head', -0.14 * chest, -0.06 * chest, 0);
    arm(pose, 'R', 2.35 * raise, 0.16 * raise, 0.20 * raise + 0.9 * bell(p, 0, contact));
    arm(pose, 'L', -0.10 * chest, 0.10 * chest, 0.12 * chest);
    add(pose, 'cape', 0.10 * chest, 0, 0);
    hip[1] = 0.004 * chest;
    feet.L = {};
    feet.R = {};
    arms.R = Math.max(0, Math.min(1, raise));
    return motion;
  }
  const strike = STRIKES[variant === 'claw' || variant === 'bite' ? 'slash' : variant];
  const times = strike.times ?? [contact * 0.54, contact, contact + 0.15];
  // Kinetic chain: hips fire first, then chest, then the weapon arm.
  const beat = (values: Beats, lead: number): number => flow(p, [
    [0, 0], ...times.map((t, i): [number, number] => [t - lead, values[i]]), [1, 0],
  ]);
  const hipTurn = beat(strike.turn, 0.055);
  const chestTurn = beat(strike.turn, 0.025);
  const lean = beat(strike.lean, 0.025);
  const lead = strike.hand ?? 'R';
  const off = lead === 'R' ? 'L' : 'R';
  add(pose, 'pelvis', 0.20 * lean, 0.40 * hipTurn, 0);
  add(pose, 'spine', 0.45 * lean, 0.25 * chestTurn, 0);
  add(pose, 'chest', 0.35 * lean, 0.35 * chestTurn, 0);
  add(pose, 'neck', -0.30 * lean, -0.40 * chestTurn, 0);
  add(pose, 'head', -0.45 * lean, -0.45 * chestTurn, 0);
  arm(pose, lead, beat(strike.raise, 0), beat(strike.spread, 0), beat(strike.bend, 0.01));
  arm(pose, off, beat(strike.guard[0], 0.02), beat(strike.guard[1], 0.02), beat(strike.guard[2], 0.02));
  add(pose, 'hand' + lead, 0.22 * beat(strike.raise.map((_, i) => (i % 2 === 1 ? 1 : -1)), -0.015), 0, 0);
  add(pose, 'cape', 0.10 * lean + 0.12 * beat(strike.drive, -0.06), -0.22 * beat(strike.turn, -0.05), 0);
  arms.L = arms.R = flow(p, [[0, 0], [times[0], 1], [times[times.length - 1], 1], [1, 0]]);
  hip[1] = beat(strike.drop, 0.02);
  hip[2] = beat(strike.drive, 0.04);
  // Rear foot stays planted and pushes; the front foot steps in and lands
  // just before contact, then steps home.
  const lift = times[0] * 0.55;
  const land = times[1] - 0.045;
  const leave = Math.min(0.84, times[times.length - 1] + 0.03);
  feet.L = {
    z: flow(p, [[0, 0], [lift, 0], [land, strike.step], [leave, strike.step], [0.985, 0], [1, 0]]),
    lift: 0.13 * bell(p, lift, land) + 0.09 * bell(p, leave, 0.985),
    pitch: -0.28 * bell(p, (lift + land) / 2, land + 0.03),
  };
  feet.R = { pitch: strike.heel * flow(p, [[0, 0], [times[0], 0.1], [times[1], 1], [leave, 0.9], [1, 0]]), yaw: -0.20 * flow(p, [[0, 0], [times[0], 1], [leave, 1], [1, 0]]) };
  return motion;
}

function humanPose(clip: SkeletalClipName, p: number, attackVariant: SkeletalAttackVariant = 'slash'): Motion {
  if (clip === 'attack') return humanAttackPose(attackVariant, p);
  const motion = newMotion();
  const { pose, hip, feet, arms } = motion;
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
    add(pose, 'cape', 0.050 * Math.sin(a + 0.8) + 0.025 * Math.sin(2 * a + 0.3), 0.030 * sway, 0.025 * Math.sin(a + 0.8));
    // Weight drifts from foot to foot over planted soles.
    hip[0] = 0.022 * sway;
    hip[1] = -0.012 + 0.004 * breath;
    feet.L = {};
    feet.R = {};
    return motion;
  }
  if (clip === 'move') {
    // p = 0 is left heel strike, 0.10 down, 0.30 passing, 0.40 up; the right
    // side repeats half a cycle later. Arms trail the legs by 0.05 cycle.
    const c = Math.cos(a);
    const trunk = Math.cos(a - 0.25);
    const swing = Math.cos(a - 0.05 * TAU);
    add(pose, 'pelvis', 0.022, -0.100 * c, 0.050 * Math.sin(a));
    add(pose, 'spine', 0.026, 0.100 * trunk, -0.040 * Math.sin(a));
    add(pose, 'chest', 0.012 + 0.012 * Math.cos(2 * a), 0.110 * trunk, -0.015 * Math.sin(a));
    add(pose, 'neck', -0.024, -0.050 * trunk, 0);
    add(pose, 'head', -0.030 - 0.014 * Math.cos(2 * a - 0.5), -0.060 * trunk, 0.005 * Math.sin(a));
    arm(pose, 'L', 0.05 - 0.42 * swing, 0.02, 0.26 - 0.16 * Math.cos(a - 0.09 * TAU));
    arm(pose, 'R', 0.04 + 0.28 * swing, 0.02, 0.24 + 0.11 * Math.cos(a - 0.09 * TAU));
    add(pose, 'handL', 0.07 * Math.sin(a - 0.4), 0, 0);
    add(pose, 'handR', -0.05 * Math.sin(a - 0.4), 0, 0);
    add(pose, 'cape', 0.12 + 0.05 * Math.cos(2 * a - 0.9), 0.050 * trunk, 0.030 * Math.sin(a - 0.4));
    hip[0] = 0.028 * Math.sin(a - 0.15);
    // Pelvis height comes from the knee targets (resolveMotion), not a baked
    // bob: rigs with different thigh/shin ratios then hold the same angles.
    hip[1] = 0;
    feet.L = stepFoot(p, WALK_REACH, WALK_DUTY, 0.05, WALK_ROLL, WALK_KNEE);
    feet.R = stepFoot(p + 0.5, WALK_REACH, WALK_DUTY, 0.05, WALK_ROLL, WALK_KNEE);
    return motion;
  }
  if (clip === 'block') {
    // Loops as a held guard; one shock per loop is soaked up by the knees.
    const breath = Math.sin(a);
    const shock = flow(p, [[0, 0], [0.10, 0], [0.24, 1], [0.42, 0.35], [0.80, 0], [1, 0]]);
    const late = flow(p, [[0, 0], [0.14, 0], [0.32, 1], [0.52, 0.3], [0.88, 0], [1, 0]]);
    add(pose, 'pelvis', 0.05, -0.28 - 0.05 * shock, 0);
    add(pose, 'spine', 0.12 - 0.10 * shock, -0.10 - 0.06 * shock, 0.01 * breath);
    add(pose, 'chest', 0.08 + 0.015 * breath - 0.08 * shock, -0.08 - 0.05 * shock, 0);
    add(pose, 'neck', -0.04, 0.18 + 0.04 * shock, 0);
    add(pose, 'head', 0.06 + 0.12 * late, 0.24 + 0.04 * shock, 0);
    arm(pose, 'L', 1.25 - 0.22 * shock, -0.22, 1.55 + 0.30 * shock);
    arm(pose, 'R', 0.75 - 0.10 * shock, 0.12, 1.95 + 0.10 * late);
    add(pose, 'handL', 0.05 * breath, 0, 0);
    add(pose, 'handR', 0.05 * breath, 0, 0);
    add(pose, 'cape', 0.06 - 0.12 * late, 0, 0.02 * breath);
    arms.L = arms.R = 1;
    hip[1] = -0.12 - 0.07 * shock + 0.004 * breath;
    hip[2] = -0.02 - 0.09 * shock;
    feet.L = { z: 0.26 };
    feet.R = { z: -0.26, pitch: 0.12, yaw: -0.45 };
    return motion;
  }
  if (clip === 'hit') {
    // The chest takes the blow, the head whips after it, then a back step catches the weight.
    const chest = flow(p, [[0, 0], [0.16, 1], [0.42, 0.42], [0.66, -0.10], [1, 0]]);
    const head = flow(p, [[0, 0], [0.07, -0.25], [0.27, 1], [0.52, 0.10], [0.70, -0.16], [1, 0]]);
    const body = flow(p, [[0, 0], [0.24, 1], [0.48, 0.75], [1, 0]]);
    const limbs = flow(p, [[0, 0], [0.24, 1], [0.50, 0.45], [1, 0]]);
    add(pose, 'pelvis', 0.10 * body, 0.14 * chest, 0.05 * chest);
    add(pose, 'spine', -0.28 * chest, 0.18 * chest, 0.06 * chest);
    add(pose, 'chest', -0.26 * chest, 0.20 * chest, 0.07 * chest);
    add(pose, 'neck', -0.18 * head, -0.10 * chest, 0.05 * head);
    add(pose, 'head', -0.34 * head, 0.16 * head, 0.12 * head);
    arm(pose, 'L', 0.62 * limbs, 0.42 * limbs, 0.95 * limbs);
    arm(pose, 'R', 0.35 * limbs, 0.50 * limbs, 0.80 * limbs);
    add(pose, 'cape', -0.18 * chest + 0.16 * head, 0.05 * chest, 0.03 * chest);
    hip[1] = -0.13 * body;
    hip[2] = -0.20 * body;
    feet.L = { pitch: -0.16 * body };
    feet.R = {
      z: -0.40 * flow(p, [[0, 0], [0.06, 0], [0.30, 1], [0.62, 1], [0.97, 0], [1, 0]]),
      lift: 0.07 * bell(p, 0.06, 0.30) + 0.06 * bell(p, 0.62, 0.97),
      yaw: -0.22 * body,
    };
    return motion;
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
  return motion;
}

function quadrupedAttackPose(variant: SkeletalAttackVariant, p: number): Motion {
  const motion = newMotion();
  const { pose, hip, feet } = motion;
  if (variant === 'bite') {
    const contact = SKELETAL_ATTACK_PEAK_FRACTION.quadruped.bite;
    const drive = flow(p, [[0, 0], [0.26, -0.45], [contact, 1], [0.66, 0.80], [1, 0]]);
    const neck = flow(p, [[0, 0], [0.30, -0.55], [contact, 1], [0.70, 0.55], [1, 0]]);
    const jaw = flow(p, [[0, 0], [0.38, 1], [contact, -0.12], [0.72, 0], [1, 0]]);
    const shake = bell(p, contact, 0.86) * Math.sin((p - contact) * 32);
    // Clamped lunge: the neck dips into the bite instead of folding the head
    // into the chest, and the jaw gape stays a snarl (<=20 deg), never a hinge.
    add(pose, 'spine', 0.06 * drive, 0, 0.042 * shake);
    add(pose, 'neck', 0.20 * neck, 0.14 * shake, 0);
    add(pose, 'head', -0.16 * neck, 0.20 * shake, 0.12 * shake);
    add(pose, 'jaw', 0.34 * jaw, 0, 0);
    add(pose, 'tail1', -0.22 * drive, 0.16 * drive, 0);
    add(pose, 'tail2', 0, 0.16 * drive, 0);
    hip[1] = flow(p, [[0, 0], [0.26, -0.16], [contact, -0.06], [0.70, -0.10], [1, 0]]);
    hip[2] = 0.42 * drive;
    const leap = flow(p, [[0, 0], [0.24, 0], [contact - 0.03, 0.62], [0.74, 0.62], [0.97, 0], [1, 0]]);
    const air = 0.22 * bell(p, 0.24, contact - 0.03) + 0.12 * bell(p, 0.74, 0.97);
    feet.frontL = { z: leap, lift: air };
    feet.frontR = { z: 0.86 * leap, lift: air };
    feet.rearL = feet.rearR = { pitch: 0.55 * Math.max(0, drive) };
    return motion;
  }
  // Raking claw (also the quadruped fallback for humanoid-only variants):
  // sit back, rear off the hind legs, rake with the left paw, drop home.
  const contact = SKELETAL_ATTACK_PEAK_FRACTION.quadruped.claw;
  const rear = flow(p, [[0, 0], [0.18, -0.15], [contact - 0.07, 1], [0.66, 0.62], [0.90, 0], [1, 0]]);
  const rake = flow(p, [[0, 0], [0.30, -0.55], [contact, 1], [0.68, 0.45], [1, 0]]);
  const paw = (delay: number, reach: number, side: number): FootGoal => {
    const q = p - delay;
    return {
      free: true,
      x: side * flow(q, [[0, 0], [0.32, 0.35], [contact, 0], [0.70, -0.25], [0.92, 0], [1, 0]]),
      z: reach * flow(q, [[0, 0], [0.30, 0.10], [contact, 1], [0.60, 0.55], [0.92, 0], [1, 0]]),
      lift: flow(q, [[0, 0], [0.12, 0], [0.34, 0.95], [contact, 0.80], [0.72, 0.30], [0.92, 0], [1, 0]]),
      pitch: flow(q, [[0, 0], [0.32, 0.9], [contact, -0.35], [0.70, 0.5], [0.92, 0], [1, 0]]),
    };
  };
  add(pose, 'root', -0.34 * rear, 0, 0);
  add(pose, 'spine', -0.06 * rear, -0.12 * rake, 0.06 * rake);
  add(pose, 'neck', 0.16 * rear, 0.10 * rake, 0);
  add(pose, 'head', 0.14 * rear, 0.08 * rake, 0.10 * rake);
  add(pose, 'jaw', 0.34 * Math.max(0, rake), 0, 0);
  add(pose, 'tail1', 0.26 * rear, -0.20 * rake, 0.08 * rake);
  add(pose, 'tail2', 0, -0.20 * rake, 0);
  // The hind legs hold a knee target while the body rears: the pelvis height comes
  // from that bend (hip[1] is only an upper bound) so the hocks never fold flat.
  hip[1] = 1;
  hip[2] = flow(p, [[0, 0], [0.22, -0.16], [contact, 0.30], [0.66, 0.14], [1, 0]]);
  feet.frontL = paw(0, 1.15, 1);
  feet.frontR = paw(0.03, 0.80, -1);
  const hindBend = flow(p, [[0, 0.88], [0.18, 1.15], [contact, 1.10], [0.66, 1.05], [0.90, 0.88], [1, 0.88]]);
  feet.rearL = feet.rearR = { bend: hindBend };
  return motion;
}

function quadrupedPose(clip: SkeletalClipName, p: number, attackVariant: SkeletalAttackVariant = 'claw'): Motion {
  if (clip === 'attack') return quadrupedAttackPose(attackVariant, p);
  const motion = newMotion();
  const { pose, hip, feet } = motion;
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
    hip[0] = 0.014 * Math.sin(a + 0.6);
    hip[1] = -0.012 + 0.006 * breath;
    feet.frontL = feet.frontR = feet.rearL = feet.rearR = {};
    return motion;
  }
  if (clip === 'move') {
    // Trot: diagonal pairs land together, the hind paw a touch ahead.
    const s = Math.sin(a);
    const bob = Math.cos(2 * (a - 0.10 * TAU));
    add(pose, 'spine', 0.018 * Math.cos(2 * a), -0.035 * Math.cos(a), 0.030 * s);
    add(pose, 'neck', 0.030 * bob, 0.020 * Math.cos(a), -0.015 * s);
    add(pose, 'head', -0.02 - 0.040 * Math.cos(2 * a - 1.8), 0.020 * Math.cos(a), -0.015 * s);
    add(pose, 'jaw', 0.06 + 0.03 * bob, 0, 0);
    add(pose, 'tail1', 0.05 + 0.04 * bob, 0.16 * Math.sin(a + 0.7), 0.05 * s);
    add(pose, 'tail2', 0.04 * Math.cos(2 * a - 2.2), 0.22 * Math.sin(a + 0.2), 0.04 * s);
    add(pose, 'tail3', 0.05 * Math.cos(2 * a - 3), 0.28 * Math.sin(a - 0.4), 0.04 * s);
    // Pelvis height now comes from the knee targets below (not a fixed low hip).
    hip[1] = 0;
    feet.frontL = stepFoot(p, TROT_REACH, TROT_DUTY, 0.08, PAW_ROLL, TROT_KNEE, TROT_DUTY);
    feet.frontR = stepFoot(p + 0.5, TROT_REACH, TROT_DUTY, 0.08, PAW_ROLL, TROT_KNEE, TROT_DUTY);
    feet.rearR = stepFoot(p + 0.03, TROT_REACH, TROT_DUTY, 0.07, PAW_ROLL, TROT_KNEE, TROT_DUTY);
    feet.rearL = stepFoot(p + 0.53, TROT_REACH, TROT_DUTY, 0.07, PAW_ROLL, TROT_KNEE, TROT_DUTY);
    return motion;
  }
  if (clip === 'block') {
    const breath = Math.sin(a);
    const shock = flow(p, [[0, 0], [0.10, 0], [0.26, 1], [0.80, 0], [1, 0]]);
    add(pose, 'spine', 0.05 - 0.04 * shock, 0, 0.02 * breath);
    add(pose, 'neck', 0.22 - 0.10 * shock, 0, 0);
    add(pose, 'head', 0.10 + 0.10 * shock, 0.03 * breath, 0);
    add(pose, 'jaw', 0.16 + 0.10 * shock, 0, 0);
    add(pose, 'tail1', -0.20 + 0.02 * breath, 0.06 * breath, 0);
    hip[1] = -0.15 - 0.07 * shock;
    hip[2] = -0.10 - 0.10 * shock;
    feet.frontL = { x: 0.08, z: 0.10 };
    feet.frontR = { x: -0.08, z: 0.04 };
    feet.rearL = { x: 0.05, z: -0.08 };
    feet.rearR = { x: -0.05, z: -0.12 };
    return motion;
  }
  if (clip === 'hit') {
    const body = flow(p, [[0, 0], [0.18, 1], [0.45, 0.55], [1, 0]]);
    const head = flow(p, [[0, 0], [0.07, -0.2], [0.28, 1], [0.58, -0.12], [1, 0]]);
    add(pose, 'spine', -0.07 * body, 0.16 * body, 0.12 * body);
    add(pose, 'neck', -0.26 * head, 0.22 * head, 0.05 * head);
    add(pose, 'head', -0.18 * head, 0.26 * head, 0.12 * head);
    add(pose, 'jaw', 0.34 * body, 0, 0);
    add(pose, 'tail1', -0.22 * body, 0.18 * head, 0);
    add(pose, 'tail2', -0.10 * head, 0.14 * head, 0);
    hip[0] = -0.10 * body;
    hip[1] = -0.14 * body;
    hip[2] = -0.24 * body;
    feet.frontL = {};
    feet.frontR = { z: -0.24 * flow(p, [[0, 0], [0.05, 0], [0.28, 1], [0.60, 1], [0.95, 0], [1, 0]]), lift: 0.12 * (bell(p, 0.05, 0.28) + bell(p, 0.60, 0.95)) };
    feet.rearL = feet.rearR = {};
    return motion;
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
  return motion;
}

interface RootMotion {
  times: number[];
  values: A3[];
}

/** Linear read of a hip-travel curve, matching the mixer's interpolation. */
export function sampleRootMotion(track: RootMotion, time: number, out: THREE.Vector3): THREE.Vector3 {
  const { times, values } = track;
  let i = 0;
  while (i < times.length - 2 && time > times[i + 1]) i += 1;
  const u = THREE.MathUtils.clamp((time - times[i]) / (times[i + 1] - times[i]), 0, 1);
  const [from, to] = [values[i], values[i + 1]];
  return out.set(from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u);
}

interface BoneRest {
  restLocal: THREE.Quaternion;
  inverseWorld: THREE.Quaternion;
  parentWorld: THREE.Quaternion;
  position: THREE.Vector3;
}

/** Legacy axis convention. Only `defeat` uses it: the Blender verdict clips are
 * validated against exactly these held quaternions. */
function makeQuaternion(rest: BoneRest, angles: A3): THREE.Quaternion {
  const axisX = X_AXIS.clone().applyQuaternion(rest.inverseWorld).normalize();
  const axisY = Y_AXIS.clone().applyQuaternion(rest.inverseWorld).normalize();
  const axisZ = Z_AXIS.clone().applyQuaternion(rest.inverseWorld).normalize();
  const qx = new THREE.Quaternion().setFromAxisAngle(axisX, angles[0]);
  const qy = new THREE.Quaternion().setFromAxisAngle(axisY, angles[1]);
  const qz = new THREE.Quaternion().setFromAxisAngle(axisZ, angles[2]);
  return qx.multiply(qy).multiply(qz).multiply(rest.restLocal);
}

/** Pitch/twist/roll about the true rest-world axes, relative to the parent. */
function turn(angles: A3 | undefined): THREE.Quaternion {
  const q = new THREE.Quaternion();
  if (!angles) return q;
  return q.setFromAxisAngle(X_AXIS, angles[0])
    .multiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, angles[1]))
    .multiply(new THREE.Quaternion().setFromAxisAngle(Z_AXIS, angles[2]));
}

function toLocal(rest: BoneRest, relative: THREE.Quaternion): THREE.Quaternion {
  return rest.parentWorld.clone().invert().multiply(relative).multiply(rest.parentWorld).multiply(rest.restLocal);
}

/** Rotation carrying one limb direction onto another inside its hinge plane. */
function hingeTurn(from: THREE.Vector3, fromSide: THREE.Vector3, to: THREE.Vector3, toSide: THREE.Vector3): THREE.Quaternion {
  const basis = (dir: THREE.Vector3, side: THREE.Vector3): THREE.Quaternion => {
    const y = dir.clone().normalize();
    const x = side.clone().addScaledVector(y, -side.dot(y)).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  };
  return basis(to, toSide).multiply(basis(from, fromSide).invert());
}

interface Leg {
  slot: LegSlot;
  names: [string, string, string];
  parent: string;
  /** +1 when the joint folds forwards (knee), -1 when it folds back (hock). */
  fold: number;
  heel: number;
}

function legsFor(kind: SkeletalKind, rest: Map<string, BoneRest>): Leg[] {
  if (kind === 'humanoid') {
    return (['L', 'R'] as const).map((s) => ({ slot: s, names: ['thigh' + s, 'shin' + s, 'foot' + s], parent: 'pelvis', fold: 1, heel: 0.7 }));
  }
  // The shipped beast rigs name the head-end legs `hind*`: trust positions.
  const headZ = rest.get('head')?.position.z ?? 0;
  const away = (name: string): number => Math.abs((rest.get(name)?.position.z ?? 0) - headZ);
  const front = away('foreUpperL') <= away('hindUpperL') ? 'fore' : 'hind';
  const rear = front === 'fore' ? 'hind' : 'fore';
  return ([['front', front], ['rear', rear]] as const).flatMap(([end, bone]) => (['L', 'R'] as const).map((s): Leg => ({
    slot: `${end}${s}`, names: [bone + 'Upper' + s, bone + 'Lower' + s, bone + 'Paw' + s], parent: 'spine', fold: -1, heel: 0,
  })));
}

/** Turn one authored motion sample into bone-relative rotations: straighten and
 * pose the arms, then solve two-bone legs so soles stay where they were put.
 * Returns the hip travel in rig units. */
function resolveMotion(motion: Motion, rest: Map<string, BoneRest>, legs: Leg[], out: Map<string, THREE.Quaternion>): THREE.Vector3 {
  for (const [name, angles] of Object.entries(motion.pose)) out.set(name, turn(angles));
  for (const side of ['L', 'R'] as const) {
    const weight = motion.arms[side];
    const joints = ['upperArm' + side, 'foreArm' + side, 'hand' + side].map((name) => rest.get(name)?.position);
    if (weight <= 0 || !joints[0] || !joints[1] || !joints[2]) continue;
    const upper = joints[1].clone().sub(joints[0]);
    const fore = joints[2].clone().sub(joints[1]);
    if (upper.length() < 1e-4 || fore.length() < 1e-4) continue;
    const down = new THREE.Vector3(0, -1, 0);
    const straight = new THREE.Quaternion().setFromUnitVectors(upper.normalize(), down);
    const unbend = new THREE.Quaternion().setFromUnitVectors(fore.normalize(), upper);
    straight.slerp(new THREE.Quaternion(), 1 - weight);
    unbend.slerp(new THREE.Quaternion(), 1 - weight);
    const elbow = turn(motion.pose['foreArm' + side]);
    out.set('upperArm' + side, turn(motion.pose['upperArm' + side]).multiply(straight));
    out.set('foreArm' + side, straight.clone().invert().multiply(elbow).multiply(straight).multiply(unbend));
  }
  const hip = new THREE.Vector3();
  const rootTurn = turn(motion.pose.root);
  const rootAt = rest.get('root')?.position ?? new THREE.Vector3();
  const plans = legs.flatMap((leg) => {
    const goal = motion.feet[leg.slot];
    const [top, mid, end] = leg.names.map((name) => rest.get(name)?.position);
    const pivot = rest.get(leg.parent)?.position;
    if (!goal || !top || !mid || !end || !pivot) return [];
    const upper = mid.clone().sub(top);
    const lower = end.clone().sub(mid);
    if (upper.length() < 1e-4 || lower.length() < 1e-4) return [];
    const length = upper.length() + lower.length();
    const body = rootTurn.clone().multiply(turn(motion.pose[leg.parent]));
    const socket = pivot.clone().sub(rootAt).applyQuaternion(rootTurn).add(rootAt).add(top.clone().sub(pivot).applyQuaternion(body));
    const pitch = goal.pitch ?? 0;
    const edge = new THREE.Vector3(end.x, 0, end.z + end.y * (pitch > 0 ? 1.7 : -leg.heel));
    const ankle = end.clone().sub(edge).applyAxisAngle(X_AXIS, pitch).add(edge);
    ankle.x += (goal.x ?? 0) * length;
    ankle.y += (goal.lift ?? 0) * length;
    ankle.z += (goal.z ?? 0) * length;
    return [{ leg, goal, upper, lower, length, body, socket, ankle, pitch }];
  });
  if (plans.length === 0) return hip;
  hip.fromArray(motion.hip).multiplyScalar(plans.reduce((sum, plan) => sum + plan.length, 0) / plans.length);
  // Sink the body rather than let a straight leg drag its foot off the mark.
  for (const { goal, socket, ankle, length } of plans) {
    if (goal.free || goal.swing) continue;
    const flat = Math.hypot(ankle.x - socket.x - hip.x, ankle.z - socket.z - hip.z);
    hip.y = Math.min(hip.y, ankle.y - socket.y + Math.sqrt(Math.max(0, (0.997 * length) ** 2 - flat ** 2)));
  }
  // Knee targets: a planted leg asks for the pelvis height that puts its knee at
  // the authored flexion (law of cosines on its own thigh/shin lengths), so the
  // angle is the same on every rig instead of following its proportions.
  for (const { goal, upper, lower, socket, ankle } of plans) {
    const bend = goal.bend;
    if (goal.free || goal.swing || bend === undefined) continue;
    const a = upper.length();
    const b = lower.length();
    const reach = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(bend));
    const flat = Math.hypot(ankle.x - socket.x - hip.x, ankle.z - socket.z - hip.z);
    hip.y = Math.min(hip.y, ankle.y - socket.y + Math.sqrt(Math.max(0, reach * reach - flat * flat)));
  }
  // A swinging leg is in the air: its ankle height is solved for the knee
  // target, blended in from the flexion the lifted foot already had so the
  // toe-off handover stays continuous.
  for (const { goal, upper, lower, socket, ankle } of plans) {
    const bend = goal.bend;
    if (!goal.swing || bend === undefined) continue;
    const a = upper.length();
    const b = lower.length();
    const flat = Math.hypot(ankle.x - socket.x - hip.x, ankle.z - socket.z - hip.z);
    const lifted = Math.sqrt(flat * flat + (ankle.y - socket.y - hip.y) ** 2);
    const clamp = THREE.MathUtils.clamp(lifted, Math.abs(a - b) * 1.05, 0.997 * (a + b));
    const natural = Math.PI - Math.acos(THREE.MathUtils.clamp((a * a + b * b - clamp * clamp) / (2 * a * b), -1, 1));
    const want = natural + (bend - natural) * (goal.blend ?? 1);
    const reach = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(want));
    ankle.y = socket.y + hip.y - Math.sqrt(Math.max(0, reach * reach - flat * flat));
  }
  for (const { leg, goal, upper, lower, length, body, socket, ankle, pitch } of plans) {
    const sole = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, goal.yaw ?? 0);
    const side = X_AXIS.clone().applyQuaternion(sole);
    const span = ankle.clone().sub(socket).sub(hip);
    const a = upper.length();
    const b = lower.length();
    const reach = THREE.MathUtils.clamp(span.length(), Math.abs(a - b) * 1.05, 0.997 * length);
    span.normalize();
    const along = (a * a - b * b + reach * reach) / (2 * reach);
    const bow = side.clone().cross(span).normalize().multiplyScalar(-leg.fold * Math.sqrt(Math.max(0, a * a - along * along)));
    const toMid = span.clone().multiplyScalar(along).add(bow);
    const toEnd = span.clone().multiplyScalar(reach).sub(toMid);
    const upperTurn = hingeTurn(upper, X_AXIS, toMid, side);
    const lowerTurn = hingeTurn(lower, X_AXIS, toEnd, side);
    sole.multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, pitch));
    out.set(leg.names[0], body.clone().invert().multiply(upperTurn));
    out.set(leg.names[1], upperTurn.clone().invert().multiply(lowerTurn));
    out.set(leg.names[2], lowerTurn.clone().invert().multiply(sole));
  }
  return hip;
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
    const parentWorld = new THREE.Quaternion();
    bone.parent?.getWorldQuaternion(parentWorld);
    rest.set(name, {
      restLocal: bone.quaternion.clone(), inverseWorld: q.invert(), parentWorld,
      position: bone.getWorldPosition(new THREE.Vector3()),
    });
  }
  const poseFn = kind === 'humanoid' ? humanPose : quadrupedPose;
  const clips = {} as Record<SkeletalClipName, THREE.AnimationClip>;
  const attackClips: Partial<Record<SkeletalAttackVariant, THREE.AnimationClip>> = {};
  const animatedBones = new Set<string>();
  const legs = legsFor(kind, rest);
  const rootMotion: Record<string, RootMotion> = {};
  // Hip travel is solved in rig space but written to the root bone's parent space.
  const toRootParent = new THREE.Matrix4();
  const rootParent = bones.get('root')?.parent;
  if (rootParent) toRootParent.copy(rootParent.matrixWorld).invert().setPosition(0, 0, 0);
  let trackCount = 0;
  for (const name of SKELETAL_CLIP_NAMES) {
    const variants: (SkeletalAttackVariant | undefined)[] = name === 'attack' ? SKELETAL_ATTACK_VARIANTS : [undefined];
    for (const variant of variants) {
    const frames = CLIP_SAMPLES[name];
    const phases = Array.from({ length: frames }, (_, i) => i / (frames - 1));
    if (variant) {
      // Put a key exactly on contact so the peak never falls between samples.
      const contact = SKELETAL_ATTACK_PEAK_FRACTION[kind][variant];
      if (!phases.some((p) => Math.abs(p - contact) < 1e-6)) phases.push(contact);
      phases.sort((left, right) => left - right);
    }
    const times: number[] = [];
    const travel: A3[] = [];
    const tracks: THREE.KeyframeTrack[] = [];
    const perBoneValues = new Map<string, number[]>();
    for (const p of phases) {
      times.push(p * SKELETAL_CLIP_DURATIONS[name]);
      const motion = poseFn(name, p, variant);
      const turns = new Map<string, THREE.Quaternion>();
      if (name === 'defeat') {
        for (const [boneName, angles] of Object.entries(motion.pose)) {
          const r = rest.get(boneName);
          if (r) turns.set(boneName, makeQuaternion(r, angles));
        }
      } else {
        const hip = resolveMotion(motion, rest, legs, turns).applyMatrix4(toRootParent);
        travel.push([hip.x, hip.y, hip.z]);
        for (const [boneName, relative] of turns) {
          const r = rest.get(boneName);
          if (r) turns.set(boneName, toLocal(r, relative));
          else turns.delete(boneName);
        }
      }
      for (const [boneName, q] of turns) {
        let arr = perBoneValues.get(boneName);
        if (!arr) {
          arr = [];
          perBoneValues.set(boneName, arr);
          animatedBones.add(boneName);
        }
        arr.push(q.x, q.y, q.z, q.w);
      }
    }
    if (travel.length > 0) rootMotion[variant ? 'attack_' + variant : name] = { times, values: travel };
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
  const spans = legs.map(({ names }) => names.slice(1).reduce((sum, name, i) => {
    const [from, to] = [rest.get(names[i])?.position, rest.get(name)?.position];
    return from && to ? sum + from.distanceTo(to) : sum;
  }, 0));
  const legLength = spans.reduce((sum, span) => sum + span, 0) / spans.length;
  const [reach, duty] = kind === 'humanoid' ? [WALK_REACH, WALK_DUTY] : [TROT_REACH, TROT_DUTY];
  const strideSpeed = (2 * reach * legLength) / (duty * SKELETAL_CLIP_DURATIONS.move);
  return {
    clips, attackClips, kind, animatedBones: [...animatedBones], trackCount, sampleBone, rootMotion, strideSpeed,
  };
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
  private readonly rootBone: THREE.Bone | null;
  private readonly rootRest = new THREE.Vector3();
  private readonly rootStep = new THREE.Vector3();
  private readonly lastGround = new THREE.Vector3();
  private groundKnown = false;
  private stridePace = 1;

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

    const rootBone = cloneRoot.getObjectByName('root') as THREE.Bone | undefined;
    this.rootBone = rootBone?.isBone ? rootBone : null;
    if (this.rootBone) this.rootRest.copy(this.rootBone.position);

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

  /** Match walk cadence to the ground actually covered, so feet do not skate
   * when a scene moves its actors faster or slower than the authored stride. */
  private paceStride(dt: number, reducedMotion: boolean): void {
    if (this.current !== 'move' || dt <= 0) {
      if (this.current !== 'move') { this.groundKnown = false; this.stridePace = 1; }
      return;
    }
    this.cloneRoot.getWorldPosition(this.sampleWorld);
    const covered = Math.hypot(this.sampleWorld.x - this.lastGround.x, this.sampleWorld.z - this.lastGround.z);
    const known = this.groundKnown;
    this.lastGround.copy(this.sampleWorld);
    this.groundKnown = true;
    const natural = this.clipSet.strideSpeed * this.cloneRoot.getWorldScale(this.rootStep).y;
    // Marching on the spot (or a rig without legs) keeps the authored cadence.
    const wanted = !reducedMotion && known && natural > 0 && covered > 1e-4
      ? THREE.MathUtils.clamp(covered / dt / natural, 0.6, 1.8) : 1;
    this.stridePace += (wanted - this.stridePace) * Math.min(1, dt * 8);
    this.actions.move.setEffectiveTimeScale(this.stridePace);
  }

  /** Lower and shift the body with the blended clips' hip travel. */
  private applyRootMotion(): void {
    if (!this.rootBone) return;
    this.rootBone.position.copy(this.rootRest);
    for (const [name, track] of Object.entries(this.clipSet.rootMotion)) {
      const action = this.actions[name];
      if (!action?.isScheduled() || !action.enabled) continue;
      this.rootBone.position.addScaledVector(
        sampleRootMotion(track, action.time, this.rootStep), action.getEffectiveWeight(),
      );
    }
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
    this.paceStride(dt, reducedMotion);
    this.mixer.update(dt);
    this.applyRootMotion();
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
