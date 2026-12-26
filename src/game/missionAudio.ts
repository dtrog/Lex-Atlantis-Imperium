/**
 * Wave 118 — mission sound on the citadel stage clock.
 *
 * The citadel stage runs a 2.67 s sim clock (seat-08's worldStageDirector):
 * travel 0–600 ms, impact 600–1020 ms, contact 1020 ms, hold 1020–2220 ms
 * (1.2 s at 0.4×), restore 2220–2670 ms. Every cue this module emits is
 * written against that one clock:
 *
 *   Mädchen  the arena finisher score (arenaFinisher.ts:331–369) re-anchored
 *            from its 710 ms impact to the 1020 ms blood flash, the crowd
 *            stripped unless an audience was chosen.
 *   Jungen   a compressed whisper stack (zersetzung) or a dry close blow
 *            stack (torture) inside the hold, then the break.
 *
 * Pure half: missionSoundTimeline(request) → beats; missionCuePlan(atMs) →
 * how a beat is split around playArenaCue's 500 ms delay ceiling
 * (arenaAudio.ts:2284); missionBeatNames(beats) → the data attribute text.
 * Runtime half: playMissionCue / playMissionScore (browser, guarded, never
 * throw). Nothing here writes game state, starts a timer at import time or
 * touches the audio graph until a cue is actually played.
 */

import { arenaAudio, type ArenaSfxCue } from './arenaAudio';
import { finisherSoundTimeline, type FinisherKind } from './arenaFinisher';
import type { MadchenStrikeSeverity } from './madchenStrikeCine';
import type { HumiliationPropId } from './types';
import { audioEngine } from './audio';

// --- the stage clock (seat-08's worldStageDirector) -------------------------

/** Travel: the camera arrives at the target. */
export const MISSION_STAGE_TRAVEL_END_MS = 600;
/** Impact window: the blow is drawn. */
export const MISSION_STAGE_IMPACT_START_MS = 600;
/** The contact beat: blood flash (Mädchen) or shadow bite / first blow (Jungen). */
export const MISSION_STAGE_CONTACT_MS = 1020;
/** Hold: 1.2 s at 0.4×. The last mission cue must sit at or before this. */
export const MISSION_STAGE_HOLD_END_MS = 2220;
/** Restore: the camera returns. Sound tails may ring out; no cue starts after the hold. */
export const MISSION_STAGE_TOTAL_MS = 2670;

/** The arena's Mädchen finisher lands at 710 ms: 0.05 s start + 1.2 s × 0.55 impact (arenaFinisher.ts:207–225, :264–266). */
export const ARENA_MAEDCHEN_IMPACT_MS = 710;
/** How far every kept arena beat shifts to sit on the citadel's 1020 ms contact. */
export const MISSION_STAGE_OFFSET_MS = MISSION_STAGE_CONTACT_MS - ARENA_MAEDCHEN_IMPACT_MS; // 310
/** arenaAudio.playArenaCue clamps its own delay to this ceiling (arenaAudio.ts:2284). */
export const ARENA_PLAY_DELAY_CEILING_MS = 500;

// --- request / cue vocabulary -----------------------------------------------

export type MissionSchool = 'maedchen' | 'jungen';
export type MissionMethod = 'assassinate' | 'humiliate' | 'torture' | 'zersetzung';
/** 'none' (default) = a private night: no crowd voice at all. */
export type MissionAudience = 'none' | 'jungen' | 'public';
/** Every arena catalog cue plus the one voice that is not a catalog cue. */
export type MissionCueId = ArenaSfxCue | 'whisper';

export interface MissionSoundCue {
  /** Beat name for data-mission-audio-beats: riser, contact, fall, clatter, sting, prop, whisper, flinch, swing, blow, stagger, break, witness, applause. */
  beat: string;
  /** Milliseconds from stage open (t=0). Every returned beat is at or before the hold end (2220 ms). */
  atMs: number;
  cue: MissionCueId;
  /** Relative gain handed to playArenaCue. Ignored for 'whisper' (audio.ts:481–492 has a fixed gain). */
  volume: number;
}

export interface MissionSoundRequest {
  /** 'maedchen' (also accepts 'madchen' / 'mädchen' as the world stage spells it) or 'jungen'. */
  school?: MissionSchool | string;
  /** Mädchen: 'humiliate' for the mockery, anything else for the fatality. Jungen: 'torture' for the blow stack, anything else (incl. 'zersetzung') for the whisper stack. */
  method?: MissionMethod | string;
  /** MadchenStrikeSeverity, or the numeric ladder 0..4 → ['miss','blood','wound','dismember','decapitate'] (madchenStrikeCine.ts:21–54). Missing on a success → 'blood'; a numeric 0 on a success is read as 'blood'. success === false is always 'miss'. */
  severity?: MadchenStrikeSeverity | number | null;
  /** undefined counts as true. success === false → a miss (Mädchen) or a single deflated beat (Jungen). */
  success?: boolean;
  /** The humiliation prop id; an unknown id falls back to the pacifier squeak (arenaHumiliation.ts:95–100). */
  propId?: string | null;
  /** Crowd voices only when an audience is chosen; default 'none' = a private night (doctrine/atlantis-jungen.md:301–315). */
  audience?: MissionAudience | string | null;
  /** Sent by the world stage; accepted for the shared request shape and not used by the score. */
  targetKind?: string | null;
}

export interface MissionCuePlan {
  /** How long to wait before calling arenaAudio.playArenaCue. */
  timerMs: number;
  /** The delayMs handed to playArenaCue (never above the 500 ms ceiling). */
  arenaDelayMs: number;
}

// --- normalisation (total: bad input never throws) --------------------------

function normalizeSchool(value: unknown): MissionSchool | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  if (v.includes('jung')) return 'jungen';
  if (v.includes('maed') || v.includes('mäd') || v.includes('mad')) return 'maedchen';
  return null;
}

function normalizeMethod(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function normalizeAudience(value: unknown): MissionAudience {
  if (typeof value !== 'string') return 'none';
  const v = value.trim().toLowerCase();
  if (v === 'public') return 'public';
  if (v === 'jungen' || v === 'other_jungen' || v === 'others') return 'jungen';
  return 'none';
}

const SEVERITY_LADDER: readonly MadchenStrikeSeverity[] = ['miss', 'blood', 'wound', 'dismember', 'decapitate'];

function normalizeSeverity(raw: unknown, success: boolean): MadchenStrikeSeverity {
  // A failed strike is a miss whatever the ladder says.
  if (!success) return 'miss';
  if (typeof raw === 'string') {
    const v = raw.trim().toLowerCase() as MadchenStrikeSeverity;
    if ((SEVERITY_LADDER as readonly string[]).includes(v)) return v;
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const level = SEVERITY_LADDER[Math.max(0, Math.min(4, Math.round(raw)))];
    // A numeric 0 on a successful strike is read as the weakest wound, not as a miss.
    return level === 'miss' ? 'blood' : level;
  }
  return 'blood';
}

/** Crowd voices are never part of a private night's score. */
function isCrowdCue(cue: MissionCueId): boolean {
  return cue.startsWith('crowd_') || cue === 'humiliation_razz';
}

// --- Mädchen: the arena finisher score, re-anchored -------------------------

function maedchenTimeline(
  method: string,
  severity: MadchenStrikeSeverity,
  audience: MissionAudience,
  propId: unknown,
): MissionSoundCue[] {
  const kind: FinisherKind = method === 'humiliate' ? 'humiliation' : 'fatality';
  const prop = (typeof propId === 'string' ? propId : '') as HumiliationPropId;
  const base = finisherSoundTimeline('maedchen', kind, prop);

  // A miss is the swing and nothing else: no contact, no fall, no sting, no crowd.
  if (severity === 'miss') {
    const riser = base.find((cue) => cue.beat === 'riser');
    if (!riser) return [];
    return [{ beat: 'riser', atMs: riser.atMs + MISSION_STAGE_OFFSET_MS, cue: riser.cue, volume: riser.volume }];
  }

  return base
    .filter((cue) => audience !== 'none' || !isCrowdCue(cue.cue))
    // Armour only comes off at wound and above (madchenStrikeCine.ts:21–54); a clean blood cut stays quiet.
    .filter((cue) => kind === 'humiliation' || severity !== 'blood' || cue.beat !== 'clatter')
    .map((cue) => ({ beat: cue.beat, atMs: cue.atMs + MISSION_STAGE_OFFSET_MS, cue: cue.cue, volume: cue.volume }));
}

// --- Jungen: zersetzung, compressed from the 6.4 s room into the 1.2 s hold --

/**
 * Zersetzung3D.tsx ran the whisper room for 6.4 s: a whisper burst from
 * ~1.75 s every 0.55 s, a flinch every 1.4 s, and the break at 6.4 s
 * (Zersetzung3D.tsx:262–299). The citadel stage holds for 1.2 s, so the same
 * shape is re-timed inside 1020–2220 ms:
 *   contact     1020  expose_sting 0.8
 *   whispers    1150, 1370, 1590, 1810, 2030  (220 ms apart, above audio.ts:486's 160 ms rate limit)
 *   flinches    1370, 1810  stun_ring 0.6  (the 2nd and 4th whisper)
 *   break       2140  body_fall 0.9  (before the hold ends at 2220)
 */
export const ZERSETZUNG_FIRST_WHISPER_MS = 1150;
export const ZERSETZUNG_PULSE_EVERY_MS = 220;
export const ZERSETZUNG_WHISPER_COUNT = 5;
/** The break in the played zersetzung (the old room broke at 6400 ms, Zersetzung3D.tsx:294). */
export const ZERSETZUNG_BREAK_MS = 2140;
const ZERSETZUNG_FLINCH_INDICES = [1, 3] as const;

// --- Jungen: torture, a fixed close clock the old room never had -----------

/**
 * TortureDungeon3D had no fixed clock: each technique's pulseInterval ran
 * 0.55–1.4 s (tortureSceneConfig.ts:64–193). The played torture therefore
 * sets its own dry beat: a wrist-swing 160 ms before each of four blows
 * 280 ms apart (1020, 1300, 1580, 1860), a stagger at 1990, the break at 2140.
 * No crowd except the audience beats below.
 */
export const TORTURE_FIRST_BLOW_MS = 1020;
export const TORTURE_BLOW_EVERY_MS = 280;
export const TORTURE_BLOW_COUNT = 4;
export const TORTURE_SWING_LEAD_MS = 160;
export const TORTURE_STAGGER_MS = 1990;
export const TORTURE_BREAK_MS = 2140;

const TORTURE_BLOW_VOLUMES: readonly number[] = [0.95, 0.85, 0.85, 0.8];

function jungenAudienceCues(audience: MissionAudience, breakMs: number): MissionSoundCue[] {
  if (audience === 'public') {
    return [
      { beat: 'witness', atMs: MISSION_STAGE_CONTACT_MS, cue: 'crowd_gasp', volume: 0.5 },
      { beat: 'applause', atMs: breakMs, cue: 'crowd_cheer', volume: 0.55 },
    ];
  }
  if (audience === 'jungen') {
    return [
      { beat: 'witness', atMs: MISSION_STAGE_CONTACT_MS, cue: 'crowd_murmur', volume: 0.35 },
      { beat: 'applause', atMs: breakMs, cue: 'crowd_laugh', volume: 0.5 },
    ];
  }
  return [];
}

function jungenTimeline(method: string, success: boolean, audience: MissionAudience): MissionSoundCue[] {
  const torture = method === 'torture';

  // A failed rite is one deflated beat at contact: the whisper fizzles / the blow is shrugged off.
  if (!success) {
    return [
      torture
        ? { beat: 'contact', atMs: MISSION_STAGE_CONTACT_MS, cue: 'stun_ring' as const, volume: 0.6 }
        : { beat: 'whisper', atMs: MISSION_STAGE_CONTACT_MS, cue: 'whisper' as const, volume: 0.6 },
    ];
  }

  const cues: MissionSoundCue[] = [];
  if (torture) {
    for (let i = 0; i < TORTURE_BLOW_COUNT; i += 1) {
      const at = TORTURE_FIRST_BLOW_MS + i * TORTURE_BLOW_EVERY_MS;
      cues.push({ beat: 'swing', atMs: at - TORTURE_SWING_LEAD_MS, cue: 'swing_light', volume: i === 0 ? 0.45 : 0.4 });
      cues.push({
        beat: i === 0 ? 'contact' : 'blow',
        atMs: at,
        cue: 'impact_flesh',
        volume: TORTURE_BLOW_VOLUMES[i] ?? 0.8,
      });
    }
    cues.push({ beat: 'stagger', atMs: TORTURE_STAGGER_MS, cue: 'stun_ring', volume: 0.55 });
    cues.push({ beat: 'break', atMs: TORTURE_BREAK_MS, cue: 'body_fall', volume: 0.9 });
    cues.push(...jungenAudienceCues(audience, TORTURE_BREAK_MS));
    return cues.sort((a, b) => a.atMs - b.atMs);
  }

  // Zersetzung (and every other Jungen rite the stage has no bespoke score for).
  cues.push({ beat: 'contact', atMs: MISSION_STAGE_CONTACT_MS, cue: 'expose_sting', volume: 0.8 });
  for (let i = 0; i < ZERSETZUNG_WHISPER_COUNT; i += 1) {
    const at = ZERSETZUNG_FIRST_WHISPER_MS + i * ZERSETZUNG_PULSE_EVERY_MS;
    cues.push({ beat: 'whisper', atMs: at, cue: 'whisper', volume: 0.6 });
    if ((ZERSETZUNG_FLINCH_INDICES as readonly number[]).includes(i)) {
      cues.push({ beat: 'flinch', atMs: at, cue: 'stun_ring', volume: 0.6 });
    }
  }
  cues.push({ beat: 'break', atMs: ZERSETZUNG_BREAK_MS, cue: 'body_fall', volume: 0.9 });
  cues.push(...jungenAudienceCues(audience, ZERSETZUNG_BREAK_MS));
  return cues.sort((a, b) => a.atMs - b.atMs);
}

// --- the pure timeline ------------------------------------------------------

/**
 * The whole mission score as cue beats on the stage clock (t=0 at stage open).
 * Sorted by atMs, every beat at or before the hold end (2220 ms). Total: an
 * unknown school or a null request returns [], a missing school never throws.
 */
export function missionSoundTimeline(request?: MissionSoundRequest | null): MissionSoundCue[] {
  try {
    if (!request || typeof request !== 'object') return [];
    const school = normalizeSchool(request.school);
    if (!school) return [];
    const method = normalizeMethod(request.method);
    const success = request.success !== false;
    const audience = normalizeAudience(request.audience);
    if (school === 'jungen') return jungenTimeline(method, success, audience);
    return maedchenTimeline(method, normalizeSeverity(request.severity, success), audience, request.propId);
  } catch {
    return [];
  }
}

/** Data-attribute text for data-mission-audio-beats: unique beat names in time order. */
export function missionBeatNames(beats: readonly MissionSoundCue[]): string {
  const names: string[] = [];
  for (const beat of beats || []) {
    if (beat && typeof beat.beat === 'string' && !names.includes(beat.beat)) names.push(beat.beat);
  }
  return names.join(',');
}

// --- the scheduling split around the arena's 500 ms ceiling ----------------

/**
 * How a beat at `atMs` from now is placed. arenaAudio.playArenaCue's own
 * delay is clamped to 0..500 ms in playCueInternal (arenaAudio.ts:2284), so
 * the part beyond 500 ms is waited out on a timer and only the remainder is
 * handed to the arena. timerMs + arenaDelayMs === atMs for every finite atMs.
 */
export function missionCuePlan(atMs: number): MissionCuePlan {
  const t = typeof atMs === 'number' && Number.isFinite(atMs) ? Math.max(0, Math.round(atMs)) : 0;
  if (t <= ARENA_PLAY_DELAY_CEILING_MS) return { timerMs: 0, arenaDelayMs: t };
  return { timerMs: t - ARENA_PLAY_DELAY_CEILING_MS, arenaDelayMs: ARENA_PLAY_DELAY_CEILING_MS };
}

// --- runtime: browser only, guarded, never throws into the stage -----------

export interface PlayMissionCueOptions {
  /** Milliseconds from now; any non-negative value. Default 0 = play now. */
  atMs?: number;
  /** Relative gain (0..1). Ignored for 'whisper'. */
  volume?: number;
}

function fireArenaCue(cue: ArenaSfxCue, volume: number | undefined, arenaDelayMs: number): void {
  arenaAudio.playArenaCue(cue, { volume, delayMs: arenaDelayMs });
}

/**
 * Play one mission cue at its beat time. Unlike arenaAudio.playArenaCue's
 * delayMs (clamped at 500 ms, arenaAudio.ts:2284) atMs is honoured in full:
 * anything beyond 500 ms waits on a timer here, then arenaAudio.playArenaCue
 * is given the remainder (missionCuePlan). 'whisper' waits the whole atMs and
 * calls audioEngine.playWhisper() (audio.ts:481–492; rate-limited at 160 ms).
 * Call arenaAudio.unlock() inside the click before the first cue, and never
 * call arenaAudio.stopArenaAudio() to end a stage — it clears the arena's whole
 * ambience and throttle map (arenaAudio.ts:2555–2567).
 */
export function playMissionCue(cue: MissionCueId, opts?: PlayMissionCueOptions): void {
  try {
    if (typeof cue !== 'string') return;
    const options = opts && typeof opts === 'object' ? opts : {};
    const rawAt = typeof options.atMs === 'number' && Number.isFinite(options.atMs) ? options.atMs : 0;
    const volume =
      typeof options.volume === 'number' && Number.isFinite(options.volume) ? options.volume : undefined;

    if (cue === 'whisper') {
      const wait = Math.max(0, Math.round(rawAt));
      const whisper = () => {
        try {
          audioEngine.playWhisper();
        } catch {
          /* never throw into the stage loop */
        }
      };
      if (wait > 0) setTimeout(whisper, wait);
      else whisper();
      return;
    }

    const plan = missionCuePlan(rawAt);
    if (plan.timerMs > 0) {
      setTimeout(() => {
        try {
          fireArenaCue(cue, volume, plan.arenaDelayMs);
        } catch {
          /* never throw into the stage loop */
        }
      }, plan.timerMs);
    } else {
      fireArenaCue(cue, volume, plan.arenaDelayMs);
    }
  } catch {
    /* never throw into the stage loop */
  }
}

export interface MissionScoreHandle {
  /** Cancel every beat that has not fired yet (skipped stage, unmount, exit). */
  stop(): void;
}

/**
 * Play a whole timeline on one timer chain from now. A convenience for callers
 * with no frame clock of their own; the world stage already has one and calls
 * playMissionCue(cue, { volume, atMs: 0 }) when simElapsed passes cue.atMs.
 * stop() clears everything still pending (never touches arenaAudio state).
 */
export function playMissionScore(beats: readonly MissionSoundCue[]): MissionScoreHandle {
  const timers: Array<ReturnType<typeof setTimeout>> = [];
  let stopped = false;
  try {
    for (const beat of beats || []) {
      if (!beat || typeof beat !== 'object' || typeof beat.cue !== 'string') continue;
      const at = typeof beat.atMs === 'number' && Number.isFinite(beat.atMs) ? Math.max(0, Math.round(beat.atMs)) : 0;
      if (at === 0) {
        playMissionCue(beat.cue, { volume: beat.volume, atMs: 0 });
        continue;
      }
      timers.push(
        setTimeout(() => {
          if (!stopped) playMissionCue(beat.cue, { volume: beat.volume, atMs: 0 });
        }, at),
      );
    }
  } catch {
    /* never throw into the stage loop */
  }
  return {
    stop(): void {
      stopped = true;
      for (const timer of timers) clearTimeout(timer);
      timers.length = 0;
    },
  };
}
