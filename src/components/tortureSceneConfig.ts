import * as THREE from 'three';
import { TORTURE_TECHNIQUES, type TortureTechnique } from '../game/tortureEngine';

/**
 * Visual direction for the Torture Dungeon. One entry per technique in
 * `TORTURE_TECHNIQUES`. The dungeon stage reads this table to place the
 * prisoner, raise/lower the correct device, drive the examiner's action,
 * run device-specific motion, tune lights/camera, and narrate the moment.
 *
 * Everything here is stage direction for the existing stylized low-poly rigs:
 * no wound/injury modelling — escalation reads through posture, restraint
 * tension, light, and operator action.
 */
export type TechniqueDevice = 'wheel' | 'chair' | 'rack' | 'coil' | 'table' | 'darkness' | 'mirror';
export type TechniqueCameraShot = 'wide' | 'process' | 'close' | 'low' | 'overhead';
export type TechniqueNarrativeBeat = 'presentation' | 'warning' | 'process' | 'breaking' | 'confession';

export interface TechniqueSceneConfig {
  device: TechniqueDevice;
  /** 0..1 how hard the device drives the action. */
  intensity: number;
  /** Wheel spin speed (rad/s) when the wheel is the active device. */
  spinSpeed: number;
  /** Peak wheel rotation during a pulse cycle (rad), used to key the device motion. */
  spinAmplitude: number;
  /** Hit-burst / accent colour for the technique. */
  hitColor: number;
  /** Spot accent colour. */
  accentColor: number;
  /** Seconds until the prisoner breaks (confession beat). */
  breakDelay: number;
  /** Seconds between examiner pulses. */
  pulseInterval: number;
  /** Camera framing for the active technique. */
  camera: TechniqueCameraShot;
  /** Prisoner root position on the stage (x, z). */
  prisonerPos: { x: number; z: number };
  /** Prisoner facing (rotation.y). */
  prisonerFacing: number;
  /** Prisoner root height — rack raises the body, wheel mounts it, chair seats. */
  prisonerHeight: number;
  /** Prisoner root pitch (rotation.x) — e.g. rack stretch, chair slump. */
  prisonerPitch: number;
  /** Examiner root position (x, z) for the technique's staging. */
  examinerPos: { x: number; z: number };
  /** Examiner facing (rotation.y). */
  examinerFacing: number;
  /** Overall spot intensity multiplier. */
  lightBoost: number;
  /** Short stage-direction caption shown before the break (fictional lexicon). */
  caption: string;
  /** Caption shown at the confession beat. */
  confessionCaption: string;
}

const BASE: TechniqueSceneConfig = {
  device: 'table',
  intensity: 0.4,
  spinSpeed: 0.4,
  spinAmplitude: 0.22,
  hitColor: 0xff3a24,
  accentColor: 0xffb36b,
  breakDelay: 4.6,
  pulseInterval: 0.7,
  camera: 'wide',
  prisonerPos: { x: 2.0, z: 0.6 },
  prisonerFacing: -Math.PI / 2,
  prisonerHeight: 0,
  prisonerPitch: 0,
  examinerPos: { x: 0.2, z: 0.6 },
  examinerFacing: Math.PI / 2,
  lightBoost: 1,
  caption: 'The prisoner is presented.',
  confessionCaption: 'The confession is spoken.',
};

const BY_ID: Record<string, Partial<TechniqueSceneConfig>> = {
  cold_interrogation: {
    device: 'table',
    intensity: 0.45,
    hitColor: 0x9aa0b0,
    accentColor: 0x8fa3c7,
    breakDelay: 5.4,
    pulseInterval: 1.1,
    camera: 'close',
    caption: 'No device. Words only — Examinator-III watches them land.',
  },
  truth_serum: {
    device: 'table',
    intensity: 0.55,
    hitColor: 0x8a6aff,
    accentColor: 0xa68cff,
    breakDelay: 5.0,
    pulseInterval: 0.9,
    camera: 'close',
    caption: 'The draught is measured and poured. The tongue loosens at its own pace.',
  },
  aether_coil: {
    device: 'coil',
    intensity: 0.85,
    hitColor: 0x3ee8d2,
    accentColor: 0x3ee8d2,
    breakDelay: 4.2,
    pulseInterval: 0.7,
    camera: 'close',
    caption: 'The coil hums. Aether light spills across the illustrated histories.',
  },
  iron_chair: {
    device: 'chair',
    intensity: 0.9,
    hitColor: 0xff7a2a,
    accentColor: 0xff9a4a,
    breakDelay: 4.4,
    pulseInterval: 0.75,
    camera: 'process',
    prisonerPos: { x: 2.0, z: 0.6 },
    prisonerHeight: 0.58,
    caption: 'Straps are cinched. The chair takes the prisoner’s weight.',
  },
  the_wheel: {
    device: 'wheel',
    intensity: 1,
    spinSpeed: 0.9,
    spinAmplitude: 0.42,
    hitColor: 0xff3a24,
    accentColor: 0xff6a3a,
    breakDelay: 4.6,
    pulseInterval: 0.55,
    camera: 'wide',
    prisonerPos: { x: 2.0, z: 0.6 },
    prisonerHeight: 1.15,
    prisonerPitch: 0.18,
    caption: 'The prisoner is bound to the great wheel. The handle awaits a hand.',
  },
  mirror_soul: {
    device: 'mirror',
    intensity: 0.8,
    spinSpeed: 0.6,
    hitColor: 0xc792e8,
    accentColor: 0xc792e8,
    breakDelay: 4.8,
    pulseInterval: 0.85,
    camera: 'low',
    caption: 'The Speculum Mentis is uncovered. The room goes quiet.',
  },
  kubark_debility: {
    device: 'rack',
    intensity: 0.75,
    hitColor: 0xff5a2a,
    accentColor: 0xff8a5a,
    breakDelay: 5.2,
    pulseInterval: 1.0,
    camera: 'wide',
    prisonerPos: { x: 3.4, z: 1.4 },
    // Root origin sits at the boots; pitch carries the body back over the
    // board, so lift the root by the rig length (~1.15 s) minus the board
    // top (rackTop at y=0.92 in stage space) refined in stage placement.
    prisonerHeight: 0.92,
    prisonerPitch: Math.PI / 2 - 0.12,
    prisonerFacing: Math.PI / 2,
    examinerPos: { x: 4.6, z: 1.9 },
    examinerFacing: -Math.PI / 2,
    caption: 'The rack is opened. Long quiet. The lever does the talking.',
  },
  kubark_sensory: {
    device: 'darkness',
    intensity: 0.35,
    hitColor: 0x8a8fa8,
    accentColor: 0x6a7190,
    breakDelay: 5.8,
    pulseInterval: 1.4,
    camera: 'low',
    lightBoost: 0.35,
    caption: 'Lamps are hooded. Darkness does the work — and the waiting.',
  },
  kubark_dread: {
    device: 'table',
    intensity: 0.65,
    hitColor: 0xff2a2a,
    accentColor: 0xff4a3a,
    breakDelay: 4.4,
    pulseInterval: 0.6,
    camera: 'close',
    lightBoost: 1.3,
    caption: 'A ledger. A name. A pause that is longer than it needs to be.',
  },
  gudjonsson_suggestibility: {
    device: 'table',
    intensity: 0.5,
    hitColor: 0xb8a888,
    accentColor: 0xcbb98a,
    breakDelay: 5.2,
    pulseInterval: 0.95,
    camera: 'close',
    caption: 'The confession is read aloud — until it sounds like the prisoner’s own voice.',
  },
};

export function techniqueSceneConfig(techniqueId: string): TechniqueSceneConfig {
  return { ...BASE, ...(BY_ID[techniqueId] ?? {}) };
}

export interface TechniqueNarration {
  beat: TechniqueNarrativeBeat;
  caption: string;
}

/** Pick the caption for the current progress (0..1 toward the break). */
export function techniqueNarration(cfg: TechniqueSceneConfig, progress: number): TechniqueNarration {
  const p = THREE.MathUtils.clamp(Number.isFinite(progress) ? progress : 0, 0, 1);
  if (p >= 1) return { beat: 'confession', caption: cfg.confessionCaption };
  if (p > 0.72) {
    return {
      beat: 'breaking',
      caption: 'Resistance thins. The prisoner’s shoulders give way before the words do.',
    };
  }
  if (p > 0.32) {
    return {
      beat: 'process',
      caption: 'The device works. The prisoner counts heartbeats instead of questions.',
    };
  }
  if (p > 0.1) {
    return { beat: 'warning', caption: 'One more turn of the screw, the examiner says — pleasantly.' };
  }
  return { beat: 'presentation', caption: cfg.caption };
}

export function techniqueById(id: string): TortureTechnique | undefined {
  return TORTURE_TECHNIQUES.find((t) => t.id === id);
}
