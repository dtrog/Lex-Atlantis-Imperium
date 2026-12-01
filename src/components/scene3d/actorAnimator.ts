import * as THREE from 'three';
import type { ArticulatedActorRig } from './rigFactory';

export type ActorAnimState = 'idle' | 'move' | 'attack' | 'hit' | 'defeat';
export type AttackVariant = 'slash' | 'thrust' | 'slam' | 'cast';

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

export function prefersReducedMotion(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class ActorAnimController {
  private readonly rig: ArticulatedActorRig;
  private readonly rigScale: number;
  private readonly isBeast: boolean;
  private readonly isHologram: boolean;
  private readonly phaseOffset: number;
  private readonly defaultAttackDuration: number;
  private readonly defaultHitDuration: number;
  private readonly defaultDefeatDuration: number;

  private state: ActorAnimState;
  private attackVariant: AttackVariant = 'slash';
  private returnTo: 'idle' | 'move' = 'idle';
  private stateTime = 0;
  private stateDuration = 1.0;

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

  // Smoothed current pose offsets
  private curPelvisY = 0;
  private curPelvisZ = 0;
  private curPelvisRx = 0;
  private curPelvisRz = 0;
  private curTorsoRx = 0;
  private curTorsoRy = 0;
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
  private curHitFlash = 0;
  private curDefeatFade = 0;

  // Pre-allocated material baselines & scratch colors (zero per-frame heap allocations)
  private readonly materialBaselines: MaterialBaseline[];
  private readonly scratchHitColor = new THREE.Color(0xff4438);
  private readonly scratchEmissive = new THREE.Color();
  private readonly scratchColor = new THREE.Color();
  private readonly defeatDesatColor = new THREE.Color(0x47454f);
  private readonly snapshot: ActorAnimSnapshot;

  constructor(
    rig: ArticulatedActorRig,
    options: ActorAnimControllerOptions = {},
  ) {
    this.rig = rig;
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
    };
  }

  private getDefaultDuration(state: ActorAnimState): number {
    if (state === 'attack') return this.defaultAttackDuration;
    if (state === 'hit') return this.defaultHitDuration;
    if (state === 'defeat') return this.defaultDefeatDuration;
    return 1.0;
  }

  getState(): ActorAnimState {
    return this.state;
  }

  getSnapshot(): ActorAnimSnapshot {
    const progress =
      this.state === 'attack' ||
      this.state === 'hit' ||
      this.state === 'defeat'
        ? Math.min(1, this.stateTime / Math.max(0.001, this.stateDuration))
        : this.stateTime % 1;
    this.snapshot.state = this.state;
    this.snapshot.attackVariant = this.attackVariant;
    this.snapshot.stateTime = this.stateTime;
    this.snapshot.stateDuration = this.stateDuration;
    this.snapshot.progress = progress;
    this.snapshot.isFinished =
      this.state === 'defeat' && this.stateTime >= this.stateDuration;
    return this.snapshot;
  }

  setState(next: ActorAnimState, opts: SetActorStateOptions = {}): void {
    if (opts.returnTo) {
      this.returnTo = opts.returnTo;
    } else if (next === 'attack' || next === 'hit') {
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

    this.curPelvisY = 0;
    this.curPelvisZ = 0;
    this.curPelvisRx = 0;
    this.curPelvisRz = 0;
    this.curTorsoRx = 0;
    this.curTorsoRy = 0;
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
    this.curHitFlash = 0;
    this.curDefeatFade = 0;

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

  update(dt: number, elapsed: number, reducedMotion = false): ActorAnimState {
    const clampedDt = Math.min(0.05, Math.max(0, Number.isFinite(dt) ? dt : 0));
    const safeElapsed = Number.isFinite(elapsed) ? elapsed : 0;

    if (this.state === 'defeat') {
      this.stateTime = Math.min(this.stateDuration, this.stateTime + clampedDt);
    } else {
      this.stateTime += clampedDt;
    }

    if (
      (this.state === 'attack' || this.state === 'hit') &&
      this.stateTime >= this.stateDuration
    ) {
      this.state = this.returnTo;
      this.stateTime = 0;
      this.stateDuration = 1.0;
    }

    const progress =
      this.state === 'attack' ||
      this.state === 'hit' ||
      this.state === 'defeat'
        ? Math.min(1, this.stateTime / Math.max(0.001, this.stateDuration))
        : this.stateTime % 1;

    const s = this.rigScale;
    const motionAmp = reducedMotion ? 0.2 : 1.0;
    const attackAmp = reducedMotion ? 0.35 : 1.0;
    const blendLambda =
      this.state === 'attack' || this.state === 'hit'
        ? reducedMotion
          ? 8
          : 16
        : reducedMotion
          ? 6
          : 10;

    const t = safeElapsed + this.phaseOffset;

    let tgtPelvisY = 0;
    let tgtPelvisZ = 0;
    let tgtPelvisRx = 0;
    let tgtPelvisRz = 0;
    let tgtTorsoRx = 0;
    let tgtTorsoRy = 0;
    let tgtHeadRx = 0;
    let tgtHeadRy = 0;
    let tgtHeadRz = 0;
    let tgtLeftArmRx = 0;
    let tgtLeftArmRz = 0;
    let tgtRightArmRx = 0;
    let tgtRightArmRz = 0;
    let tgtRightArmZ = 0;
    let tgtLeftLegRx = 0;
    let tgtRightLegRx = 0;
    let tgtCloakRx = 0;
    let tgtTailRx = 0;
    let tgtTailRy = 0;
    let tgtBeastLeg0Rx = 0;
    let tgtBeastLeg1Rx = 0;
    let tgtBeastLeg2Rx = 0;
    let tgtBeastLeg3Rx = 0;
    let tgtHitFlash = 0;
    let tgtDefeatFade = 0;

    if (!this.isBeast) {
      if (this.state === 'idle') {
        tgtPelvisY = 0.022 * s * Math.sin(t * 2.4) * motionAmp;
        tgtTorsoRx = 0.03 * Math.sin(t * 2.4) * motionAmp;
        tgtHeadRy = 0.14 * Math.sin(t * 1.15) * motionAmp;
        tgtLeftArmRx = 0.06 * Math.sin(t * 2.4 + 0.5) * motionAmp;
        tgtRightArmRx = -0.06 * Math.sin(t * 2.4) * motionAmp;
        tgtCloakRx = 0.05 * Math.sin(t * 2.1) * motionAmp;
      } else if (this.state === 'move') {
        const stride = Math.sin(t * 8.5);
        tgtLeftLegRx = 0.62 * stride * motionAmp;
        tgtRightLegRx = -0.62 * stride * motionAmp;
        tgtLeftArmRx = -0.46 * stride * motionAmp;
        tgtRightArmRx = 0.46 * stride * motionAmp;
        tgtPelvisY = Math.abs(stride) * 0.048 * s * motionAmp;
        tgtTorsoRx = 0.14 * motionAmp;
        tgtTorsoRy = 0.1 * Math.cos(t * 8.5) * motionAmp;
        tgtCloakRx = (0.24 + 0.08 * Math.sin(t * 17)) * motionAmp;
      } else if (this.state === 'attack') {
        if (this.attackVariant === 'slash') {
          if (progress < 0.28) {
            const k = progress / 0.28;
            tgtTorsoRy = -0.52 * k * attackAmp;
            tgtRightArmRx = -1.65 * k * attackAmp;
            tgtRightArmRz = -0.45 * k * attackAmp;
            tgtLeftArmRx = 0.28 * k * attackAmp;
          } else if (progress < 0.62) {
            const k = (progress - 0.28) / 0.34;
            tgtTorsoRy = (-0.52 + 1.14 * k) * attackAmp;
            tgtRightArmRx = (-1.65 + 2.6 * k) * attackAmp;
            tgtRightArmRz = (-0.45 + 0.8 * k) * attackAmp;
            tgtPelvisZ = 0.18 * s * Math.sin(k * Math.PI) * attackAmp;
            tgtLeftLegRx = -0.25 * k * attackAmp;
            tgtRightLegRx = 0.28 * k * attackAmp;
          } else {
            const k = 1 - (progress - 0.62) / 0.38;
            tgtTorsoRy = 0.62 * k * attackAmp;
            tgtRightArmRx = 0.95 * k * attackAmp;
            tgtRightArmRz = 0.35 * k * attackAmp;
          }
        } else if (this.attackVariant === 'thrust') {
          if (progress < 0.28) {
            const k = progress / 0.28;
            tgtTorsoRy = -0.35 * k * attackAmp;
            tgtRightArmRx = -0.35 * k * attackAmp;
            tgtRightArmZ = -0.08 * s * k * attackAmp;
          } else if (progress < 0.62) {
            const k = (progress - 0.28) / 0.34;
            tgtTorsoRy = (-0.35 + 0.77 * k) * attackAmp;
            tgtRightArmRx = (-0.35 - 1.1 * k) * attackAmp;
            tgtRightArmZ = (-0.08 + 0.34 * k) * s * attackAmp;
            tgtPelvisZ = 0.22 * s * k * attackAmp;
            tgtLeftLegRx = -0.38 * k * attackAmp;
            tgtRightLegRx = 0.42 * k * attackAmp;
          } else {
            const k = 1 - (progress - 0.62) / 0.38;
            tgtTorsoRy = 0.42 * k * attackAmp;
            tgtRightArmRx = -1.45 * k * attackAmp;
            tgtRightArmZ = 0.26 * s * k * attackAmp;
            tgtPelvisZ = 0.22 * s * k * attackAmp;
            tgtLeftLegRx = -0.38 * k * attackAmp;
            tgtRightLegRx = 0.42 * k * attackAmp;
          }
        } else if (this.attackVariant === 'slam') {
          if (progress < 0.32) {
            const k = progress / 0.32;
            tgtLeftArmRx = -2.1 * k * attackAmp;
            tgtRightArmRx = -2.1 * k * attackAmp;
            tgtPelvisY = 0.14 * s * k * attackAmp;
            tgtTorsoRx = -0.18 * k * attackAmp;
          } else if (progress < 0.66) {
            const k = (progress - 0.32) / 0.34;
            tgtLeftArmRx = (-2.1 + 2.95 * k) * attackAmp;
            tgtRightArmRx = (-2.1 + 2.95 * k) * attackAmp;
            tgtTorsoRx = (-0.18 + 0.56 * k) * attackAmp;
            tgtPelvisY = (0.14 - 0.24 * k) * s * attackAmp;
            tgtPelvisZ = 0.14 * s * k * attackAmp;
          } else {
            const k = 1 - (progress - 0.66) / 0.34;
            tgtLeftArmRx = 0.85 * k * attackAmp;
            tgtRightArmRx = 0.85 * k * attackAmp;
            tgtTorsoRx = 0.38 * k * attackAmp;
            tgtPelvisY = -0.1 * s * k * attackAmp;
          }
        } else {
          // 'cast'
          const arc = Math.sin(progress * Math.PI);
          tgtLeftArmRx = -1.25 * arc * attackAmp;
          tgtRightArmRx = -1.25 * arc * attackAmp;
          tgtLeftArmRz = 0.65 * arc * attackAmp;
          tgtRightArmRz = -0.65 * arc * attackAmp;
          tgtTorsoRx = -0.16 * arc * attackAmp;
          tgtPelvisY = 0.08 * s * arc * attackAmp;
          tgtHeadRx = -0.14 * arc * attackAmp;
        }
        tgtCloakRx = 0.28 * Math.sin(progress * Math.PI) * attackAmp;
      } else if (this.state === 'hit') {
        const recoil = Math.sin(progress * Math.PI);
        tgtTorsoRx = -0.34 * recoil * motionAmp;
        tgtHeadRx = -0.26 * recoil * motionAmp;
        tgtPelvisZ = -0.15 * s * (1 - progress) * motionAmp;
        tgtLeftArmRz = 0.42 * recoil * motionAmp;
        tgtRightArmRz = -0.42 * recoil * motionAmp;
        tgtHitFlash = (1 - progress) * (reducedMotion ? 0.45 : 1.0);
      } else if (this.state === 'defeat') {
        const collapse = Math.min(1, progress * 1.15);
        tgtPelvisY = -0.19 * s * collapse;
        tgtPelvisRx = 0.12 * collapse;
        tgtPelvisRz = 1.32 * collapse;
        tgtHeadRx = 0.32 * collapse;
        tgtLeftArmRz = 0.68 * collapse;
        tgtRightArmRz = -0.45 * collapse;
        tgtCloakRx = 0.32 * collapse;
        tgtDefeatFade = collapse;
      }
    } else {
      // Quadruped Beast
      if (this.state === 'idle') {
        tgtPelvisY = 0.018 * s * Math.sin(t * 2.8) * motionAmp;
        tgtHeadRy = 0.16 * Math.sin(t * 1.4) * motionAmp;
        tgtTailRy = 0.36 * Math.sin(t * 4.2) * motionAmp;
      } else if (this.state === 'move') {
        const trot = Math.sin(t * 9.5);
        tgtBeastLeg0Rx = 0.64 * trot * motionAmp;
        tgtBeastLeg3Rx = 0.64 * trot * motionAmp;
        tgtBeastLeg1Rx = -0.64 * trot * motionAmp;
        tgtBeastLeg2Rx = -0.64 * trot * motionAmp;
        tgtPelvisY = Math.abs(trot) * 0.045 * s * motionAmp;
        tgtTorsoRx = 0.08 * Math.cos(t * 9.5) * motionAmp;
        tgtTailRx = 0.25 * motionAmp;
        tgtTailRy = 0.22 * Math.sin(t * 8.0) * motionAmp;
      } else if (this.state === 'attack') {
        if (progress < 0.3) {
          const k = progress / 0.3;
          tgtPelvisY = -0.06 * s * k * attackAmp;
          tgtTorsoRx = 0.2 * k * attackAmp;
          tgtBeastLeg2Rx = 0.35 * k * attackAmp;
          tgtBeastLeg3Rx = 0.35 * k * attackAmp;
        } else if (progress < 0.68) {
          const k = (progress - 0.3) / 0.38;
          tgtPelvisZ = 0.24 * s * Math.sin(k * Math.PI) * attackAmp;
          tgtPelvisY = 0.12 * s * Math.sin(k * Math.PI) * attackAmp;
          tgtHeadRx = -0.28 * attackAmp;
          tgtBeastLeg0Rx = -0.85 * attackAmp;
          tgtBeastLeg1Rx = -0.85 * attackAmp;
          tgtBeastLeg2Rx = 0.45 * attackAmp;
          tgtBeastLeg3Rx = 0.45 * attackAmp;
        } else {
          const k = 1 - (progress - 0.68) / 0.32;
          tgtHeadRx = -0.28 * k * attackAmp;
          tgtBeastLeg0Rx = -0.85 * k * attackAmp;
          tgtBeastLeg1Rx = -0.85 * k * attackAmp;
        }
        tgtTailRx = 0.35 * attackAmp;
      } else if (this.state === 'hit') {
        const recoil = Math.sin(progress * Math.PI);
        tgtPelvisZ = -0.14 * s * (1 - progress) * motionAmp;
        tgtTorsoRx = -0.24 * recoil * motionAmp;
        tgtHeadRz = 0.28 * recoil * motionAmp;
        tgtHitFlash = (1 - progress) * (reducedMotion ? 0.45 : 1.0);
      } else if (this.state === 'defeat') {
        const collapse = Math.min(1, progress * 1.15);
        tgtPelvisY = -0.02 * s * collapse;
        tgtPelvisRx = 0.1 * collapse;
        tgtPelvisRz = 1.26 * collapse;
        tgtBeastLeg0Rx = 0.38 * collapse;
        tgtBeastLeg1Rx = -0.32 * collapse;
        tgtBeastLeg2Rx = 0.35 * collapse;
        tgtBeastLeg3Rx = -0.35 * collapse;
        tgtDefeatFade = collapse;
      }
    }

    // Damp current scalars toward targets (clampedDt === 0 keeps pose unchanged)
    const dampDt = clampedDt;
    this.curPelvisY = THREE.MathUtils.damp(this.curPelvisY, tgtPelvisY, blendLambda, dampDt);
    this.curPelvisZ = THREE.MathUtils.damp(this.curPelvisZ, tgtPelvisZ, blendLambda, dampDt);
    this.curPelvisRx = THREE.MathUtils.damp(this.curPelvisRx, tgtPelvisRx, blendLambda, dampDt);
    this.curPelvisRz = THREE.MathUtils.damp(this.curPelvisRz, tgtPelvisRz, blendLambda, dampDt);
    this.curTorsoRx = THREE.MathUtils.damp(this.curTorsoRx, tgtTorsoRx, blendLambda, dampDt);
    this.curTorsoRy = THREE.MathUtils.damp(this.curTorsoRy, tgtTorsoRy, blendLambda, dampDt);
    this.curHeadRx = THREE.MathUtils.damp(this.curHeadRx, tgtHeadRx, blendLambda, dampDt);
    this.curHeadRy = THREE.MathUtils.damp(this.curHeadRy, tgtHeadRy, blendLambda, dampDt);
    this.curHeadRz = THREE.MathUtils.damp(this.curHeadRz, tgtHeadRz, blendLambda, dampDt);
    this.curLeftArmRx = THREE.MathUtils.damp(this.curLeftArmRx, tgtLeftArmRx, blendLambda, dampDt);
    this.curLeftArmRz = THREE.MathUtils.damp(this.curLeftArmRz, tgtLeftArmRz, blendLambda, dampDt);
    this.curRightArmRx = THREE.MathUtils.damp(this.curRightArmRx, tgtRightArmRx, blendLambda, dampDt);
    this.curRightArmRz = THREE.MathUtils.damp(this.curRightArmRz, tgtRightArmRz, blendLambda, dampDt);
    this.curRightArmZ = THREE.MathUtils.damp(this.curRightArmZ, tgtRightArmZ, blendLambda, dampDt);
    this.curLeftLegRx = THREE.MathUtils.damp(this.curLeftLegRx, tgtLeftLegRx, blendLambda, dampDt);
    this.curRightLegRx = THREE.MathUtils.damp(this.curRightLegRx, tgtRightLegRx, blendLambda, dampDt);
    this.curCloakRx = THREE.MathUtils.damp(this.curCloakRx, tgtCloakRx, blendLambda, dampDt);
    this.curTailRx = THREE.MathUtils.damp(this.curTailRx, tgtTailRx, blendLambda, dampDt);
    this.curTailRy = THREE.MathUtils.damp(this.curTailRy, tgtTailRy, blendLambda, dampDt);
    this.curBeastLeg0Rx = THREE.MathUtils.damp(this.curBeastLeg0Rx, tgtBeastLeg0Rx, blendLambda, dampDt);
    this.curBeastLeg1Rx = THREE.MathUtils.damp(this.curBeastLeg1Rx, tgtBeastLeg1Rx, blendLambda, dampDt);
    this.curBeastLeg2Rx = THREE.MathUtils.damp(this.curBeastLeg2Rx, tgtBeastLeg2Rx, blendLambda, dampDt);
    this.curBeastLeg3Rx = THREE.MathUtils.damp(this.curBeastLeg3Rx, tgtBeastLeg3Rx, blendLambda, dampDt);
    this.curHitFlash = THREE.MathUtils.damp(this.curHitFlash, tgtHitFlash, 18, dampDt);
    this.curDefeatFade = THREE.MathUtils.damp(this.curDefeatFade, tgtDefeatFade, 10, dampDt);

    const holoBob =
      this.isHologram && this.state !== 'defeat'
        ? 0.06 * s * Math.sin(t * 2.8) * motionAmp
        : 0;

    // Apply transforms
    const p = this.rig.parts;
    p.pelvis.position.set(
      this.restPelvisX,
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
      this.restTorsoRz,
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

    return this.state;
  }
}

export function createActorAnimController(
  rig: ArticulatedActorRig,
  options?: ActorAnimControllerOptions,
): ActorAnimController {
  return new ActorAnimController(rig, options);
}
