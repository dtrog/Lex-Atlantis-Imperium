import * as THREE from 'three';

/** Procedural skeletal clips authored against the rigs exported by
 * scripts/blender/rig_highres_cast.py. The source meshes are rigidly skinned
 * to anatomical joints, so small local rotations bend true skinned limbs
 * without touching the original GLBs. */
export type SkeletalClipName = 'idle' | 'move' | 'attack' | 'block' | 'hit' | 'defeat';
export type SkeletalKind = 'humanoid' | 'quadruped';
export const SKELETAL_CLIP_NAMES: SkeletalClipName[] = ['idle', 'move', 'attack', 'block', 'hit', 'defeat'];

export const SKELETAL_CLIP_DURATIONS: Record<SkeletalClipName, number> = {
  idle: 4.0,
  move: 0.9,
  attack: 0.64,
  block: 0.9,
  hit: 0.44,
  defeat: 1.25,
};

/** Peak-contact fraction of the procedural attack clips: used to start the
 * swing so the visible skeletal peak lands on the arena's impact beat. */
export const SKELETAL_ATTACK_PEAK_FRACTION: Record<SkeletalKind, number> = {
  humanoid: 0.36,
  quadruped: 0.38,
};

export function skeletalAttackLeadSeconds(kind: SkeletalKind): number {
  return SKELETAL_CLIP_DURATIONS.attack * SKELETAL_ATTACK_PEAK_FRACTION[kind];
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
  kind: SkeletalKind;
  animatedBones: string[];
  trackCount: number;
  sampleBone: string;
}

export interface SkeletalController {
  getState(): string;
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

function humanPose(clip: SkeletalClipName, p: number): Pose {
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
  if (clip === 'attack') {
    const arm = keyed(p, [[0, 0], [0.18, 0.65], [0.36, -1.20], [0.52, -0.65], [1, 0]]);
    const fore = keyed(p, [[0, 0], [0.18, -1.05], [0.36, -0.25], [0.52, -0.50], [1, 0]]);
    const twist = keyed(p, [[0, 0], [0.18, 0.26], [0.36, -0.32], [0.55, -0.10], [1, 0]]);
    const lean = keyed(p, [[0, 0], [0.18, -0.06], [0.36, 0.22], [0.55, 0.10], [1, 0]]);
    add(pose, 'pelvis', 0.03 * Math.sin(Math.PI * p), twist * 0.65, 0);
    add(pose, 'spine', lean, twist, 0);
    add(pose, 'chest', lean * 0.55, twist * 0.8, 0.03 * Math.sin(Math.PI * p));
    add(pose, 'neck', -0.03 * Math.sin(Math.PI * p), -twist * 0.35, 0);
    add(pose, 'head', 0.02 * Math.sin(Math.PI * p), -twist * 0.25, 0);
    add(pose, 'upperArmL', arm, 0, 0.025);
    add(pose, 'upperArmR', arm, 0, -0.025);
    add(pose, 'foreArmL', fore, 0, 0);
    add(pose, 'foreArmR', fore - 0.06, 0, 0);
    add(pose, 'handL', 0.22 * Math.sin(Math.PI * p), 0, 0);
    add(pose, 'handR', 0.22 * Math.sin(Math.PI * p), 0, 0);
    add(pose, 'thighL', -0.24 * Math.sin(Math.PI * p), 0, 0.025);
    add(pose, 'thighR', 0.20 * Math.sin(Math.PI * p), 0, -0.025);
    add(pose, 'shinL', 0.27 * Math.sin(Math.PI * p), 0, 0);
    add(pose, 'shinR', 0.10 * Math.sin(Math.PI * p), 0, 0);
    add(pose, 'cape', 0.14 * Math.sin(a), twist * 0.45, 0.035 * Math.sin(a));
    return pose;
  }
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

function quadrupedPose(clip: SkeletalClipName, p: number): Pose {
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
  if (clip === 'attack') {
    const lunge = keyed(p, [[0, 0], [0.2, -0.08], [0.38, 1], [0.58, 0.55], [1, 0]]);
    add(pose, 'root', -0.18 * lunge, 0.05 * lunge, 0);
    add(pose, 'spine', -0.10 * lunge, 0.05 * lunge, 0);
    add(pose, 'neck', -0.22 * lunge, -0.05 * lunge, 0);
    add(pose, 'head', -0.12 * lunge, -0.04 * lunge, 0.03 * lunge);
    add(pose, 'jaw', 0.42 * lunge, 0, 0);
    add(pose, 'foreUpperL', -0.40 * lunge, 0, 0.05);
    add(pose, 'foreUpperR', -0.24 * lunge, 0, -0.05);
    add(pose, 'foreLowerL', -0.20 * lunge, 0, 0);
    add(pose, 'forePawL', -0.10 * lunge, 0, 0);
    add(pose, 'hindUpperL', 0.14 * lunge, 0, 0);
    add(pose, 'hindUpperR', 0.12 * lunge, 0, 0);
    add(pose, 'tail1', -0.10 * lunge, 0.10 * lunge, 0.04 * lunge);
    add(pose, 'tail2', 0, 0.10 * lunge, 0);
    return pose;
  }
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

/** Build six clips directly in bone-local quaternion space. The arithmetic
 * uses the rest pose's world frame so X/Y/Z always mean pitch/twist/roll. */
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
  const animatedBones = new Set<string>();
  let trackCount = 0;
  for (const name of SKELETAL_CLIP_NAMES) {
    const frames = CLIP_SAMPLES[name];
    const times: number[] = [];
    const values: number[][] = [];
    const tracks: THREE.KeyframeTrack[] = [];
    const perBoneValues = new Map<string, number[]>();
    for (let i = 0; i < frames; i += 1) {
      const p = i / (frames - 1);
      times.push(p * SKELETAL_CLIP_DURATIONS[name]);
      const pose = poseFn(name, p);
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
    clips[name] = new THREE.AnimationClip('skinned_cast_' + kind + '_' + name, SKELETAL_CLIP_DURATIONS[name], tracks);
  }
  const sampleBone = kind === 'humanoid' ? 'head' : 'tail1';
  return { clips, kind, animatedBones: [...animatedBones], trackCount, sampleBone };
}

/** Owns one AnimationMixer for one skinned clone and maps the existing
 * ActorAnimController state onto the six procedural clips. */
export class SkinnedCastAnimator {
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions: Record<SkeletalClipName, THREE.AnimationAction>;
  private readonly sampleBone: THREE.Bone | null;
  private readonly lastSample = new THREE.Quaternion();
  private current: SkeletalClipName = 'idle';
  private disposed = false;

  constructor(
    private readonly cloneRoot: THREE.Object3D,
    private readonly clipSet: SkinnedCastClips,
    private readonly controller: SkeletalController | null,
    phaseSeed = 0,
  ) {
    this.mixer = new THREE.AnimationMixer(cloneRoot);
    this.actions = {} as Record<SkeletalClipName, THREE.AnimationAction>;
    for (const name of SKELETAL_CLIP_NAMES) {
      const action = this.mixer.clipAction(clipSet.clips[name]);
      action.clampWhenFinished = name === 'attack' || name === 'hit' || name === 'defeat';
      action.loop = action.clampWhenFinished ? THREE.LoopOnce : THREE.LoopRepeat;
      this.actions[name] = action;
    }
    const idle = this.actions.idle;
    idle.reset().play();
    idle.time = ((phaseSeed * 0.37) % SKELETAL_CLIP_DURATIONS.idle);
    const found = cloneRoot.getObjectByName(clipSet.sampleBone);
    this.sampleBone = (found as THREE.Bone | null) && ((found as THREE.Bone).isBone) ? (found as THREE.Bone) : null;
    if (this.sampleBone) this.lastSample.copy(this.sampleBone.quaternion);
  }

  get state(): SkeletalClipName { return this.current; }
  get animatedBoneCount(): number { return this.clipSet.animatedBones.length; }
  get trackCount(): number { return this.clipSet.trackCount; }

  private transition(next: SkeletalClipName): void {
    const previous = this.actions[this.current];
    const action = this.actions[next];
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
  }

  /** Advance mixer and return how far the sampled joint rotated this frame. */
  update(dt: number, reducedMotion: boolean): number {
    if (this.disposed) return 0;
    const raw = this.controller ? this.controller.getState() : 'idle';
    const next = (SKELETAL_CLIP_NAMES as string[]).includes(raw) ? (raw as SkeletalClipName) : 'idle';
    if (next !== this.current) this.transition(next);
    this.mixer.timeScale = reducedMotion ? 0.24 : 1;
    this.mixer.update(dt);
    if (!this.sampleBone) return 0;
    const delta = this.sampleBone.quaternion.angleTo(this.lastSample);
    this.lastSample.copy(this.sampleBone.quaternion);
    return delta;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const name of SKELETAL_CLIP_NAMES) this.actions[name].stop();
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.cloneRoot);
  }
}
