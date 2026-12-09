import * as THREE from 'three';
import type { ArticulatedActorRig } from './scene3d/rigFactory';
import type { TechniqueSceneConfig } from './tortureSceneConfig';

/**
 * Timeline pose helpers for the Torture Dungeon.
 *
 * The actor animator owns joint animation (idle / hit / defeat / attack).
 * These helpers own the *staging*: placing the root into each device,
 * settling the prisoner into a readable bound pose, and positioning the
 * examiner at the operating handle.
 *
 * IMPORTANT ordering: call `posePrisonerInRig` / `poseExaminerAtDevice`
 * **after** `ctrl.update(...)` — the animator overwrites joint rotations
 * every frame from rest + state offsets, so device posing must be applied
 * on top, never underneath. Root transforms are never touched by the
 * animator, so root placement may be set any time.
 *
 * Sync motion: the prisoner pose tracks the sequence progress (and, for the
 * wheel, the rim angle) so body, device, and examiner move as one machine.
 * Escalation reads through posture, restraint tension, light, and operator
 * action — the existing stylized rigs are never given wound/injury detail.
 */

export type TortureSequencePhase = 'approach' | 'pressing' | 'breaking' | 'broken';

export interface TortureSequence {
  elapsed: number;
  progress: number;
  phase: TortureSequencePhase;
  narration: string;
  caption: string;
  isBroken: boolean;
}

export interface TortureSequenceState {
  startedAt: number;
  clock: number;
  lastTimeStamp: number;
  lastPulseAt: number;
  brokenAt: number | null;
}

export function createTortureSequenceState(now: number): TortureSequenceState {
  return {
    startedAt: now,
    clock: 0,
    lastTimeStamp: now,
    lastPulseAt: -Infinity,
    brokenAt: null,
  };
}

export function attackVariantForDevice(
  device: TechniqueSceneConfig['device'],
): 'slash' | 'thrust' | 'slam' | 'cast' {
  switch (device) {
    case 'wheel':
    case 'chair':
      return 'slam';
    case 'rack':
      return 'thrust';
    case 'coil':
    case 'mirror':
      return 'cast';
    default:
      return 'slash';
  }
}

const clampFinite01 = (v: number): number => THREE.MathUtils.clamp(Number.isFinite(v) ? v : 0, 0, 1);

/** Advance the wall-clock sequence; dt is clamped so tab-switches don't jump time. */
export function advanceTortureSequence(
  state: TortureSequenceState,
  now: number,
  cfg: TechniqueSceneConfig,
): TortureSequence {
  const safeNow = Number.isFinite(now) ? now : state.lastTimeStamp;
  const dt = Math.min(0.05, Math.max(0, (safeNow - state.lastTimeStamp) / 1000));
  state.lastTimeStamp = safeNow;
  state.clock += dt;

  const breakDelay = Math.max(0.1, Number.isFinite(cfg.breakDelay) ? cfg.breakDelay : 4.6);
  const progress = clampFinite01(state.clock / breakDelay);
  const phase: TortureSequencePhase =
    progress >= 1 ? 'broken' : progress > 0.72 ? 'breaking' : progress > 0.1 ? 'pressing' : 'approach';

  if (progress >= 1 && state.brokenAt === null) {
    state.brokenAt = state.clock;
  }

  return {
    elapsed: state.clock,
    progress,
    phase,
    narration: progress >= 1 ? cfg.confessionCaption : cfg.caption,
    caption: progress >= 1 ? cfg.confessionCaption : cfg.caption,
    isBroken: progress >= 1,
  };
}

/** Rest rotations captured at pose time (rigs are built at rest). */
interface RestPose {
  torsoX: number;
  torsoY: number;
  torsoZ: number;
  headX: number;
  headY: number;
  headZ: number;
  leftArmX: number;
  leftArmY: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmY: number;
  rightArmZ: number;
  leftLegX: number;
  rightLegX: number;
}

export interface DevicePoseInput {
  /** Sequence progress 0..1 toward the break. */
  progress: number;
  /** Wheel rim angle in radians (only meaningful for the wheel device). */
  wheelAngle?: number;
  reducedMotion: boolean;
}

function clamp01(v: number): number {
  return THREE.MathUtils.clamp(Number.isFinite(v) ? v : 0, 0, 1);
}

function restPose(rig: ArticulatedActorRig): RestPose {
  const { parts } = rig;
  return {
    torsoX: parts.torso.rotation.x,
    torsoY: parts.torso.rotation.y,
    torsoZ: parts.torso.rotation.z,
    headX: parts.head.rotation.x,
    headY: parts.head.rotation.y,
    headZ: parts.head.rotation.z,
    leftArmX: parts.leftArm.rotation.x,
    leftArmY: parts.leftArm.rotation.y,
    leftArmZ: parts.leftArm.rotation.z,
    rightArmX: parts.rightArm.rotation.x,
    rightArmY: parts.rightArm.rotation.y,
    rightArmZ: parts.rightArm.rotation.z,
    leftLegX: parts.leftLeg.rotation.x,
    rightLegX: parts.rightLeg.rotation.x,
  };
}

/**
 * Pose the prisoner *into* the active device and sync the body to the
 * device motion. Call after the prisoner animator update.
 *
 * Pose map (rig local axes: +Z is the rig's front):
 * - chair  — seated: hips flexed -1.25 rad (thighs forward), torso against
 *   the high back, forearms resting on the armrests, head sinking with p.
 * - wheel  — bound along the crossbar: raised overhead arms, body locked to
 *   the rim's rotation so the prisoner turns with the wheel.
 * - rack   — supine along the board (root pitched -PI/2 under yaw), arms
 *   spread to the frame straps, small windlass creep with p.
 * - table / coil / mirror / darkness — standing chained: arms raised to the
 *   chains, head bowed as p climbs.
 */
export function posePrisonerInRig(
  rig: ArticulatedActorRig,
  cfg: TechniqueSceneConfig,
  input: DevicePoseInput,
): void {
  const parts = rig.parts;
  const rest = restPoseOnce(rig);
  const p = clamp01(input.progress);
  const amp = input.reducedMotion ? 0.35 : 1;

  // Root placement (animator never touches the root).
  rig.root.position.set(cfg.prisonerPos.x, cfg.prisonerHeight, cfg.prisonerPos.z);
  rig.root.rotation.set(cfg.prisonerPitch, cfg.prisonerFacing, 0);

  // Reset joints to rest, then preserve the animator's just-written offsets
  // (hit recoil / defeat collapse) as a delta on top of the device pose.
  // The animator writes rest + offset, so offset = current - rest.
  const saved = {
    torsoX: parts.torso.rotation.x - rest.torsoX,
    torsoY: parts.torso.rotation.y - rest.torsoY,
    torsoZ: parts.torso.rotation.z - rest.torsoZ,
    headX: parts.head.rotation.x - rest.headX,
    headY: parts.head.rotation.y - rest.headY,
    headZ: parts.head.rotation.z - rest.headZ,
    leftArmX: parts.leftArm.rotation.x - rest.leftArmX,
    leftArmY: parts.leftArm.rotation.y - rest.leftArmY,
    leftArmZ: parts.leftArm.rotation.z - rest.leftArmZ,
    rightArmX: parts.rightArm.rotation.x - rest.rightArmX,
    rightArmY: parts.rightArm.rotation.y - rest.rightArmY,
    rightArmZ: parts.rightArm.rotation.z - rest.rightArmZ,
    leftLegX: parts.leftLeg.rotation.x - rest.leftLegX,
    rightLegX: parts.rightLeg.rotation.x - rest.rightLegX,
  };
  const savedPelvisX = parts.pelvis.rotation.x;
  const savedPelvisZ = parts.pelvis.rotation.z;
  parts.torso.rotation.set(rest.torsoX + saved.torsoX, rest.torsoY + saved.torsoY, rest.torsoZ + saved.torsoZ);
  parts.head.rotation.set(rest.headX + saved.headX, rest.headY + saved.headY, rest.headZ + saved.headZ);
  parts.leftArm.rotation.set(rest.leftArmX + saved.leftArmX, rest.leftArmY + saved.leftArmY, rest.leftArmZ + saved.leftArmZ);
  parts.rightArm.rotation.set(rest.rightArmX + saved.rightArmX, rest.rightArmY + saved.rightArmY, rest.rightArmZ + saved.rightArmZ);
  parts.leftLeg.rotation.x = rest.leftLegX + saved.leftLegX;
  parts.rightLeg.rotation.x = rest.rightLegX + saved.rightLegX;
  // Pelvis: keep the animator's collapse (defeat roll) — only the rest
  // pitch/yaw are normalized so the device pose never un-collapses it.
  parts.pelvis.rotation.x = savedPelvisX;
  parts.pelvis.rotation.z = savedPelvisZ;

  switch (cfg.device) {
    case 'chair': {
      // Seated in the Iron Chair at (2.0, 0.6), facing -Z local (chair back
      // at local -Z): thighs forward, shins down, torso upright in the back.
      parts.leftLeg.rotation.x += -1.25 * amp;
      parts.rightLeg.rotation.x += -1.25 * amp;
      parts.torso.rotation.x += -0.06 * amp + p * 0.16 * amp;
      parts.leftArm.rotation.x += -0.35 * amp;
      parts.rightArm.rotation.x += -0.35 * amp;
      parts.leftArm.rotation.z += 0.55 * amp;
      parts.rightArm.rotation.z += -0.55 * amp;
      parts.head.rotation.x += 0.1 * amp + p * 0.22 * amp;
      break;
    }
    case 'wheel': {
      // Bound along the crossbar. The prisoner rig is a child of the scene,
      // not of the rim, so rotate the whole rig with the rim angle around
      // the wheel axle (local X after yaw) to stay locked to the spokes.
      const wheelAngle = input.wheelAngle ?? 0;
      if (cfg.device === 'wheel') {
        // Root rotation was set above from cfg; fold the rim angle into the
        // pitch so the body turns with the wheel instead of floating static.
        rig.root.rotation.x = cfg.prisonerPitch + wheelAngle * 0.9;
      }
      parts.leftLeg.rotation.x += -0.15 * amp;
      parts.rightLeg.rotation.x += -0.15 * amp;
      parts.leftArm.rotation.x += -2.6 * amp;
      parts.rightArm.rotation.x += -2.6 * amp;
      parts.leftArm.rotation.z += 0.3 * amp;
      parts.rightArm.rotation.z += -0.3 * amp;
      parts.torso.rotation.x += -0.08 * amp - p * 0.12 * amp;
      parts.head.rotation.x += 0.08 * amp + p * 0.18 * amp;
      break;
    }
    case 'rack': {
      // Supine along the board: root pitch does the lying; joints stay long,
      // arms spread wide to the frame, head lifting then failing with p.
      parts.leftLeg.rotation.x += -0.04 * amp;
      parts.rightLeg.rotation.x += -0.04 * amp;
      parts.leftArm.rotation.z += 0.85 * amp;
      parts.rightArm.rotation.z += -0.85 * amp;
      parts.leftArm.rotation.x += -0.2 * amp;
      parts.rightArm.rotation.x += -0.2 * amp;
      parts.head.rotation.x += 0.18 * amp + p * 0.15 * amp;
      // Windlass creep: the whole body inches with the board stretch.
      rig.root.position.x += p * 0.12 * cfg.intensity;
      break;
    }
    case 'darkness':
    case 'table':
    case 'coil':
    case 'mirror':
    default: {
      // Standing chained at the table/coil/mirror station.
      parts.leftArm.rotation.x += -0.5 * amp;
      parts.rightArm.rotation.x += -0.5 * amp;
      parts.leftArm.rotation.z += 0.18 * amp;
      parts.rightArm.rotation.z += -0.18 * amp;
      parts.torso.rotation.x += 0.06 * amp + p * 0.14 * amp;
      parts.head.rotation.x += 0.22 * amp + p * 0.2 * amp;
      break;
    }
  }
}

const restCache = new WeakMap<ArticulatedActorRig, RestPose>();

function restPoseOnce(rig: ArticulatedActorRig): RestPose {
  const cached = restCache.get(rig);
  if (cached) return cached;
  const rest = restPose(rig);
  restCache.set(rig, rest);
  return rest;
}

/** Drop cached rest pose (call when a rig is disposed / rebuilt). */
export function clearRigRestCache(rig: ArticulatedActorRig): void {
  restCache.delete(rig);
}

/**
 * Position the examiner at the active device's operating handle and lean
 * into the stroke. Call after the examiner animator update. The approach
 * easing (elapsed -> 1.6s) walks the examiner from stage-left to the handle.
 */
export function poseExaminerAtDevice(
  rig: ArticulatedActorRig,
  cfg: TechniqueSceneConfig,
  elapsed: number,
  reducedMotion: boolean,
): void {
  const amp = reducedMotion ? 0.35 : 1;
  const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;
  const approach = THREE.MathUtils.clamp(safeElapsed / 1.6, 0, 1);
  const ease = 1 - Math.pow(1 - approach, 3);

  rig.root.position.set(
    THREE.MathUtils.lerp(cfg.examinerPos.x - 1.4, cfg.examinerPos.x, ease),
    0,
    cfg.examinerPos.z,
  );
  rig.root.rotation.set(0, cfg.examinerFacing, 0);

  const rest = restPoseOnce(rig);
  rig.parts.torso.rotation.x = rest.torsoX + 0.08 * amp * Math.sin(safeElapsed * 1.7);
  rig.parts.head.rotation.y = rest.headY + 0.12 * amp * Math.sin(safeElapsed * 0.9);
}

export function cameraForShot(
  shot: TechniqueSceneConfig['camera'],
  prisonerPos: { x: number; z: number },
  elapsed: number,
  progress: number,
  reducedMotion: boolean,
): { position: THREE.Vector3; lookAt: THREE.Vector3 } {
  const drift = reducedMotion ? 0 : Math.sin(elapsed * 0.16) * 0.18;
  const push = 1 - progress * 0.22;
  const cx = prisonerPos.x;
  const cz = prisonerPos.z;

  switch (shot) {
    case 'close':
      return {
        position: new THREE.Vector3(cx - 2.3 * push + drift, 1.7, cz + 3.1 * push),
        lookAt: new THREE.Vector3(cx, 1.15, cz),
      };
    case 'low':
      return {
        position: new THREE.Vector3(cx - 3.4 + drift, 0.7, cz + 4.6),
        lookAt: new THREE.Vector3(cx, 1.4, cz),
      };
    case 'overhead':
      return {
        position: new THREE.Vector3(cx + drift, 7.5, cz + 2.2),
        lookAt: new THREE.Vector3(cx, 0.6, cz),
      };
    case 'process':
      return {
        position: new THREE.Vector3(cx - 4.4 * push + drift, 2.2, cz + 4.2 * push),
        lookAt: new THREE.Vector3(cx, 1.1, cz),
      };
    case 'wide':
    default:
      return {
        position: new THREE.Vector3(cx - 4.8 + drift, 3.2, cz + 6.4),
        lookAt: new THREE.Vector3(cx, 1.1, cz),
      };
  }
}
