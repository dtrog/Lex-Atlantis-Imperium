// Wave 118 Lane B — the citadel stage director (seat-08).
//
// Pure data and arithmetic: no React, no THREE, no campaign mutation.
// A stage request is one deed the player has already earned — a Mädchen
// strike, an execution, an operation, or a landed Junge act — replayed as a
// one-shot camera beat in the citadel world the player already walks.
//
// The look comes from the landed spec modules:
//   - seat-06 src/game/citadelStageSpec.ts — the sites, the citadel-bounded
//     camera grammar (establish 44°/5.6 m/0.5 m, strike 38°/4.4 m/1.45 m),
//     the light dim/restore, the two school palettes;
//   - seat-07 src/game/strikePresentation.ts — the severity- and kind-true
//     beats (blood, hold, push-in, sever) and the four victim silhouettes;
//   - seat-09 src/game/missionAudio.ts — the one beat clock: its phase
//     constants ARE this director's clock, and missionSoundTimeline its cues.
//
// The director layers those into one plan: which site, which camera poses
// (kept on the walked azimuth when the lens stays clear of the Amphitheatre
// wall), which phase the sim clock is in, what the camera frame is (position
// lerp, target, fov, animation time scale), which audio cues fire at which ms,
// and the DOM hook values the browser proof reads.

import {
  CITADEL_STAGE_CAMERA,
  CITADEL_STAGE_LIGHTING,
  CITADEL_STAGE_SITES,
  citadelStageAzimuth,
  citadelStageFraming,
  dimCitadelLighting,
  restoreCitadelLighting,
  type CitadelStageFraming,
  type CitadelStageLightingSnapshot,
  type CitadelStageSiteId,
  type CitadelStageVec3,
} from './citadelStageSpec';
import {
  strikeBeats,
  strikePresentation,
  strikeVictimKind,
  type StrikeBeats,
  type StrikeDepth,
  type StrikePresentation,
  type StrikeVictimKind,
} from './strikePresentation';
import {
  MISSION_STAGE_CONTACT_MS,
  MISSION_STAGE_HOLD_END_MS,
  MISSION_STAGE_TOTAL_MS,
  MISSION_STAGE_TRAVEL_END_MS,
  missionBeatNames,
  missionSoundTimeline,
  type MissionAudience,
  type MissionSoundCue,
} from './missionAudio';
import type { MadchenStrikeSeverity } from './madchenStrikeCine';

// ---------------------------------------------------------------------------
// The stage clock — seat-09's phase constants are the one clock.
// ---------------------------------------------------------------------------

/** ms from stage open to the end of the camera travel into the establish shot. */
export const STAGE_TRAVEL_MS = MISSION_STAGE_TRAVEL_END_MS;
/** ms from stage open to the contact beat (the impact window closes here). */
export const STAGE_IMPACT_MS = MISSION_STAGE_CONTACT_MS;
/** ms from stage open to the end of the slow-motion hold. */
export const STAGE_HOLD_MS = MISSION_STAGE_HOLD_END_MS;
/** ms from stage open to the end of the restore beat. */
export const STAGE_RESTORE_MS = MISSION_STAGE_TOTAL_MS;
/** The whole stage, travel to restored. */
export const STAGE_CLOCK_MS = MISSION_STAGE_TOTAL_MS;
/** The animation time scale during the hold (FINISHER_SLOWMO, CombatArena3D.tsx:580). */
export const STAGE_SLOWMO = 0.4;

export type StagePhase = 'travel' | 'impact' | 'hold' | 'restore' | 'restored';

export const STAGE_PHASE_ORDER: readonly StagePhase[] = [
  'travel',
  'impact',
  'hold',
  'restore',
  'restored',
];

export interface StagePhaseWindow {
  readonly phase: StagePhase;
  readonly startMs: number;
  readonly endMs: number;
}

export const STAGE_PHASE_WINDOWS: readonly StagePhaseWindow[] = [
  { phase: 'travel', startMs: 0, endMs: STAGE_TRAVEL_MS },
  { phase: 'impact', startMs: STAGE_TRAVEL_MS, endMs: STAGE_IMPACT_MS },
  { phase: 'hold', startMs: STAGE_IMPACT_MS, endMs: STAGE_HOLD_MS },
  { phase: 'restore', startMs: STAGE_HOLD_MS, endMs: STAGE_RESTORE_MS },
  { phase: 'restored', startMs: STAGE_RESTORE_MS, endMs: Number.POSITIVE_INFINITY },
];

/** Which phase the stage clock is in at `elapsedMs` after the stage opened. */
export function stagePhaseAt(elapsedMs: number): StagePhase {
  const t = Number.isFinite(elapsedMs) && elapsedMs >= 0 ? elapsedMs : 0;
  for (const w of STAGE_PHASE_WINDOWS) {
    if (t < w.endMs) return w.phase;
  }
  return 'restored';
}

/** The 0..1 progress through the phase window the clock is in. */
export function stagePhaseProgressAt(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  for (const w of STAGE_PHASE_WINDOWS) {
    if (elapsedMs < w.endMs) {
      const span = w.endMs - w.startMs;
      if (!Number.isFinite(span)) return 1;
      return span > 0 ? (elapsedMs - w.startMs) / span : 1;
    }
  }
  return 1;
}

// ---------------------------------------------------------------------------
// The request — one deed, normalised.
// ---------------------------------------------------------------------------

export type StageSchool = 'madchen' | 'jungen';

/**
 * Every method that can open a stage: the four SchoolStrikePanel methods, the
 * Mädchen operations (madchenOperations.ts:51), the Junge rites
 * (JungenMindRiteKind order: zersetzung, torture, interrogation, splicing).
 */
export type StageMethod =
  | 'assassinate'
  | 'humiliate'
  | 'torture'
  | 'zersetzung'
  | 'sabotage'
  | 'bombing'
  | 'assassination'
  | 'kidnapping'
  | 'arson'
  | 'garrison_turn'
  | 'spectacle_execution'
  | 'execution'
  | 'interrogation'
  | 'splicing'
  | 'talk'
  | 'extort'
  | 'intimidate'
  | 'hire_actors'
  | 'destroy_character';

/** The raw kinds the engines hand over; `strikeVictimKind` folds them to four. */
export type StageRawTargetKind = string | null | undefined;

/** The site a deed is staged on, derived from the school and the method. */
export function stageSiteFor(school: StageSchool, method: string): CitadelStageSiteId {
  if (school === 'jungen') return method === 'torture' ? 'asylum_cell' : 'jungen_umbra';
  return 'madchen_yard';
}

export interface StageRequestInput {
  /** The acting heir — the attacker on the stage. */
  readonly actorId: string;
  readonly actorName?: string;
  /** The deed's target, as the engine named it. */
  readonly targetId: string;
  readonly targetName?: string;
  readonly targetKind?: StageRawTargetKind;
  /** The species of a beast victim, to pick its rig. */
  readonly species?: string | null;
  readonly school: StageSchool;
  readonly method: StageMethod;
  /** Did the deed land? A failure is a miss, no blood. */
  readonly success: boolean;
  /** Mädchen only: the bloodlust the deed was scored with. */
  readonly bloodlust?: number;
  /** The stage's witness mix — 'public' or 'jungen' adds the crowd cues. */
  readonly audience?: MissionAudience;
  /** The humiliate prop (missionAudio humiliate voice). */
  readonly propId?: string;
  /** Junge Zersetzung only: the chosen technique's display name (e.g. 'The Dead Bird'). Display only. */
  readonly techniqueName?: string;
  /** Junge Zersetzung only: the gang brother who stood with him. Display only. */
  readonly gangBrotherName?: string;
  /** Junge Zersetzung only: humiliation 100 and psyche 0 left the target a walking ghost. Display only. */
  readonly ghost?: boolean;
  /** Junge Zersetzung only, with `ghost`: the humiliation the ghost was left at (the chip's number). Display only. */
  readonly humiliationAfter?: number;
  /** prefers-reduced-motion: no slow-motion hold, no push-in. */
  readonly reducedMotion?: boolean;
  /** software WebGL: no push-in, lighter droplet budget. */
  readonly softwareGl?: boolean;
  /** A monotonically rising nonce; a repeat is a new stage. */
  readonly nonce: number;
}

/** The request the world view consumes; all defaults resolved. */
export interface StageRequest {
  readonly nonce: number;
  readonly school: StageSchool;
  readonly method: StageMethod;
  readonly actorId: string;
  readonly actorName: string;
  readonly targetId: string;
  readonly targetName: string;
  /** The folded victim kind — citizen, slave, pet or beast. */
  readonly victimKind: StrikeVictimKind;
  readonly species: string | null;
  readonly success: boolean;
  readonly severity: MadchenStrikeSeverity;
  readonly depth: StrikeDepth;
  readonly siteId: CitadelStageSiteId;
  readonly audience: MissionAudience;
  readonly propId?: string;
  /** Junge Zersetzung only: the chosen technique's display name; absent on every other stage. */
  readonly techniqueName?: string;
  /** Junge Zersetzung only: the gang brother's display name; absent when none was called. */
  readonly gangBrotherName?: string;
  /** Junge Zersetzung only: true when the landed round left a walking ghost; absent on every other stage. */
  readonly ghost?: boolean;
  /** Junge Zersetzung only, with `ghost`: the humiliation the ghost was left at; absent otherwise. */
  readonly humiliationAfter?: number;
  readonly reducedMotion: boolean;
  readonly softwareGl: boolean;
}

/**
 * Normalise one deed into a StageRequest. `targetKind` folds through
 * strikeVictimKind (strikePresentation.ts:304) so the stage silhouette reads
 * as the thing it is; the severity is the presentation's own resolution
 * (strikePresentation.ts:524): the engine's success flag and the girl's
 * bloodlust ladder decide the Mädchen rung, and a landed Junge act stands at
 * the wound rung.
 */
export function stageRequest(input: StageRequestInput): StageRequest {
  const victimKind = strikeVictimKind(input.targetKind);
  const presentation = strikePresentation({
    school: input.school,
    bloodlust: input.bloodlust,
    success: input.success,
    victimKind,
    species: input.species,
    reducedMotion: input.reducedMotion,
    softwareGl: input.softwareGl,
  });
  // Wave 121 — the walking-ghost ending is a display-only flag kept only on a
  // Junge Zersetzung request: false, missing, or any other school/method reads
  // as absent, and the humiliation number is kept only alongside the flag.
  const ghost = input.ghost === true && input.school === 'jungen' && input.method === 'zersetzung';
  const humiliationAfter =
    ghost && typeof input.humiliationAfter === 'number' && Number.isFinite(input.humiliationAfter)
      ? input.humiliationAfter
      : undefined;
  return {
    nonce: input.nonce,
    school: input.school,
    method: input.method,
    actorId: input.actorId,
    actorName: input.actorName ?? input.actorId,
    targetId: input.targetId,
    targetName: input.targetName ?? input.targetId,
    victimKind,
    species: input.species ?? null,
    success: input.success,
    severity: presentation.severity,
    depth: presentation.depth,
    siteId: stageSiteFor(input.school, input.method),
    audience: input.audience ?? 'none',
    propId: input.propId,
    // Wave 120 — the Junge duel's display names ride along untouched by the
    // site, camera, palette and clock; blank strings read as absent.
    techniqueName: input.techniqueName?.trim() || undefined,
    gangBrotherName: input.gangBrotherName?.trim() || undefined,
    // Wave 121 — the ghost ending; every other stage carries neither field.
    ghost: ghost ? true : undefined,
    humiliationAfter,
    reducedMotion: input.reducedMotion === true,
    softwareGl: input.softwareGl === true,
  };
}

/**
 * The walking-ghost chip's visible line, or null on every other stage:
 * `walking ghost · humiliation 100` when the outcome's number rode along,
 * plain `walking ghost` when only the flag did. Display only.
 */
export function stageGhostLine(
  request: Pick<StageRequest, 'ghost' | 'humiliationAfter'>,
): string | null {
  if (request.ghost !== true) return null;
  return typeof request.humiliationAfter === 'number' && Number.isFinite(request.humiliationAfter)
    ? `walking ghost · humiliation ${request.humiliationAfter}`
    : 'walking ghost';
}

/** The audio request for a stage — the fields missionSoundTimeline reads. */
export function stageAudioRequest(request: StageRequest): {
  school: StageSchool;
  method: string;
  severity: MadchenStrikeSeverity;
  success: boolean;
  targetKind: StrikeVictimKind;
  propId?: string;
  audience: MissionAudience;
} {
  return {
    school: request.school,
    method: request.method,
    severity: request.severity,
    success: request.success,
    targetKind: request.victimKind,
    propId: request.propId,
    audience: request.audience,
  };
}

// ---------------------------------------------------------------------------
// The geometry — the citadel-bounded camera poses for one stage.
// ---------------------------------------------------------------------------

/** The camera state the stage travels from and restores to, exactly. */
export interface StageSavedCamera {
  readonly position: CitadelStageVec3;
  readonly target: CitadelStageVec3;
  readonly fovDeg: number;
}

export interface StageFramingInput {
  /** The walked camera, to hold the azimuth and to restore to. */
  readonly from: StageSavedCamera;
  /** 0.95 for citizen / slave, 0.55 for beast / pet (citadelStageSpec.ts:35-37). */
  readonly targetHeight?: number;
}

/**
 * The framing for a request: the walked azimuth when both poses stay clear
 * of the Amphitheatre wall, else the site's authored default — the arena
 * keeps the walked azimuth so the push-in reads as a dolly, not a cut
 * (citadelStageFraming, citadelStageSpec.ts:241).
 */
export function stageFraming(
  request: StageRequest,
  geometry: StageFramingInput,
): CitadelStageFraming {
  const site = CITADEL_STAGE_SITES[request.siteId];
  const azimuth = citadelStageAzimuth(geometry.from.position, { x: site.x, z: site.z });
  return citadelStageFraming(request.siteId, {
    azimuthRad: azimuth,
    targetHeight:
      geometry.targetHeight ??
      (request.victimKind === 'beast' || request.victimKind === 'pet'
        ? CITADEL_STAGE_CAMERA.beastTargetHeight
        : CITADEL_STAGE_CAMERA.targetHeight),
  });
}

// ---------------------------------------------------------------------------
// The frame — what the world applies on a given tick of the stage clock.
// ---------------------------------------------------------------------------

/** Smoothstep easing: no hard cut anywhere in a stage. */
function smoothstep(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

function lerpVec3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  k: number,
): CitadelStageVec3 {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function lerpNum(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}

export interface StageFrame {
  readonly phase: StagePhase;
  /** Where the camera stands this frame. */
  readonly position: CitadelStageVec3;
  /** Where the camera looks this frame. */
  readonly target: CitadelStageVec3;
  readonly fovDeg: number;
  /** 0..1 through the current phase window. */
  readonly phaseProgress: number;
  /** The animation clock multiplier (0.4 in the hold when the rung holds, else 1). */
  readonly timeScale: number;
  /** True once the contact beat (1020 ms) has been reached. */
  readonly impactFired: boolean;
}

/**
 * The frame at `elapsedMs` of the stage clock:
 *  — travel (0–600 ms): eased lerp from the saved camera to the establish pose;
 *  — impact (600–1020 ms): eased lerp establish → strike when the presentation
 *    allows the push-in; a miss, reduced motion or software WebGL holds at
 *    establish;
 *  — hold (1020–2220 ms): the strike pose, held; the world runs at
 *    `timeScale` 0.4 when the rung's hold says so;
 *  — restore (2220–2670 ms): eased lerp back to the saved camera;
 *  — restored: exactly the saved camera, fov and target.
 */
export function stageFrameAt(
  request: StageRequest,
  framing: CitadelStageFraming,
  from: StageSavedCamera,
  elapsedMs: number,
): StageFrame {
  const presentation = strikePresentation({
    school: request.school,
    severity: request.severity,
    victimKind: request.victimKind,
    species: request.species,
    reducedMotion: request.reducedMotion,
    softwareGl: request.softwareGl,
  });
  const beats = presentation.beats;
  const phase = stagePhaseAt(elapsedMs);
  const phaseProgress = stagePhaseProgressAt(elapsedMs);
  const impactFired = elapsedMs >= STAGE_IMPACT_MS;
  const pushIn = beats.pushIn;
  const estPos = framing.establish.position;
  const estTarget = framing.establish.target;
  const estFov = framing.establish.fovDeg;
  const strikePos = pushIn ? framing.strike.position : estPos;
  const strikeTarget = pushIn ? framing.strike.target : estTarget;
  const strikeFov = pushIn ? framing.strike.fovDeg : estFov;
  const fromPos = from.position;
  const fromTarget = from.target;
  const fromFov = from.fovDeg;

  if (phase === 'travel') {
    const k = smoothstep(elapsedMs / STAGE_TRAVEL_MS);
    return {
      phase,
      position: lerpVec3(fromPos, estPos, k),
      target: lerpVec3(fromTarget, estTarget, k),
      fovDeg: lerpNum(fromFov, estFov, k),
      phaseProgress,
      timeScale: 1,
      impactFired,
    };
  }
  if (phase === 'impact') {
    const k = smoothstep((elapsedMs - STAGE_TRAVEL_MS) / (STAGE_IMPACT_MS - STAGE_TRAVEL_MS));
    return {
      phase,
      position: lerpVec3(estPos, strikePos, k),
      target: lerpVec3(estTarget, strikeTarget, k),
      fovDeg: lerpNum(estFov, strikeFov, k),
      phaseProgress,
      timeScale: 1,
      impactFired,
    };
  }
  if (phase === 'hold') {
    return {
      phase,
      position: [...strikePos] as CitadelStageVec3,
      target: [...strikeTarget] as CitadelStageVec3,
      fovDeg: strikeFov,
      phaseProgress,
      timeScale: beats.holdMs > 0 ? beats.holdTimeScale : 1,
      impactFired,
    };
  }
  if (phase === 'restore') {
    const k = smoothstep((elapsedMs - STAGE_HOLD_MS) / (STAGE_RESTORE_MS - STAGE_HOLD_MS));
    return {
      phase,
      position: lerpVec3(strikePos, fromPos, k),
      target: lerpVec3(strikeTarget, fromTarget, k),
      fovDeg: lerpNum(strikeFov, fromFov, k),
      phaseProgress,
      timeScale: 1,
      impactFired,
    };
  }
  return {
    phase: 'restored',
    position: [...fromPos] as CitadelStageVec3,
    target: [...fromTarget] as CitadelStageVec3,
    fovDeg: fromFov,
    phaseProgress,
    timeScale: 1,
    impactFired,
  };
}

/**
 * What the frame is this tick: either a stage frame (phase != restored) or the
 * saved camera held exactly. `elapsedMs` may be Infinity / negative; both are
 * clamped into the clock's own range.
 */
export function stageFrameFor(
  request: StageRequest,
  framing: CitadelStageFraming,
  from: StageSavedCamera,
  elapsedMs: number,
): StageFrame {
  const t = Number.isFinite(elapsedMs) ? elapsedMs : elapsedMs > 0 ? STAGE_CLOCK_MS : 0;
  return stageFrameAt(request, framing, from, t);
}

// ---------------------------------------------------------------------------
// The plan — request + framing + audio + lighting snapshot for one stage.
// ---------------------------------------------------------------------------

export interface StagePlan {
  readonly request: StageRequest;
  readonly framing: CitadelStageFraming;
  /** The camera the stage travels from and restores to. */
  readonly from: StageSavedCamera;
  readonly audio: readonly MissionSoundCue[];
  /** 'riser,contact,fall,clatter,sting' etc — the data-mission-audio-beats hook. */
  readonly beatNames: string;
  readonly presentation: StrikePresentation;
  readonly beats: StrikeBeats;
}

/**
 * Assemble the plan: the request, the framing (from the walked camera), the
 * audio timeline and the presentation. Pure; called once when the stage opens.
 */
export function stageBeats(
  request: StageRequest,
  geometry: StageFramingInput,
): StagePlan {
  const framing = stageFraming(request, geometry);
  const audio = missionSoundTimeline(stageAudioRequest(request));
  const presentation = strikePresentation({
    school: request.school,
    severity: request.severity,
    victimKind: request.victimKind,
    species: request.species,
    reducedMotion: request.reducedMotion,
    softwareGl: request.softwareGl,
  });
  return {
    request,
    framing,
    from: geometry.from,
    audio,
    beatNames: missionBeatNames(audio),
    presentation,
    beats: presentation.beats,
  };
}

/** The cue list as the audio player plays it: sorted, ms within the stage clock. */
export function stageAudioCues(plan: StagePlan): MissionSoundCue[] {
  return [...plan.audio].sort((a, b) => a.atMs - b.atMs);
}

/**
 * The lighting write for a stage: snapshot → dim, and snapshot again to
 * restore exactly. Both come from seat-06's dim/restore pair so the stage dims
 * from the live scene's own saved values, never from a constant.
 */
export function stageLightingAt(
  saved: CitadelStageLightingSnapshot,
  school: StageSchool,
  active: boolean,
): CitadelStageLightingSnapshot {
  if (!active) return restoreCitadelLighting(saved);
  return dimCitadelLighting(saved, school);
}

/** The school's light rig, for the view's lerp of the dim factor (0..1 → rig). */
export function stageLightRig(school: StageSchool) {
  return CITADEL_STAGE_LIGHTING[school];
}

/**
 * The DOM/QA hook payload for the browser proof (seat-10): the phase string,
 * where the lens is and looks, the fov, and the target point. Arrays are plain
 * numbers so the page evaluate can read them.
 */
export interface StageQaState {
  readonly phase: StagePhase;
  readonly pos: [number, number, number];
  readonly target: [number, number, number];
  readonly fov: number;
  readonly targetPos: [number, number, number];
}

export function stageQaState(frame: StageFrame, targetPos: CitadelStageVec3): StageQaState {
  return {
    phase: frame.phase,
    pos: [frame.position[0], frame.position[1], frame.position[2]],
    target: [frame.target[0], frame.target[1], frame.target[2]],
    fov: frame.fovDeg,
    targetPos: [targetPos[0], targetPos[1], targetPos[2]],
  };
}

// Convenience re-exports for the view and its tests.
export { CITADEL_STAGE_CAMERA, CITADEL_STAGE_SITES, citadelStageFraming, citadelStageAzimuth };
export type { CitadelStageFraming, CitadelStageLightingSnapshot, CitadelStageSiteId, CitadelStageVec3 };
export { strikeBeats };
export type { MissionSoundCue };
