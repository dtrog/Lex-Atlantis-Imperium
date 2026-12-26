/**
 * Wave 125 — the Jungen find their voice: wordless, dry, private.
 *
 * The Mädchen sound is public (a bright triad, a poleaxe, a crowd). The
 * Jungen sound is breath, paper, thread and a sub tone felt before it is
 * heard — no brass, no crowd, no rhythm, no chord that resolves
 * (doctrine/atlantis-jungen.md: "They whisper; they never glow").
 *
 * This module is the design contract: the parametric darkness drone table
 * (five doctrine tiers), the ten-recipe budget, and the pure seams the App
 * needs to decide which cue to play — did a roll or a strike push a Junge
 * over the ledge, did a cycle advance leave a fresh seizure record behind, and
 * which enrolled son is the darkest (the ambient drone, Wave 132), and the
 * three-layer Concilium murmur recipe heard at the Umbra post (Wave 133).
 *
 * Pure data and pure functions only. No Web Audio, no DOM, no state written.
 */
import { heirJungenDarkness, JUNGEN_DARKNESS_MAX, JUNGEN_SHADOW_SEIZURE_THRESHOLD } from './jungenEngine';
import type { CampaignState } from './types';

/* -------------------------------------------------------------------------- */
/* Cues and recipes                                                           */
/* -------------------------------------------------------------------------- */

/** The eight one-shot cues; these are what audio.ts playJungenCue accepts. */
export type JungenCue =
  | 'jungen_post'
  | 'jungen_ledge'
  | 'jungen_seizure'
  | 'jungen_strike'
  | 'jungen_roll'
  | 'jungen_board_open'
  | 'jungen_petition_select'
  | 'jungen_petition_seal';

/** The two continuous graphs — a loop is never a cue and is not played by playJungenCue. */
export type JungenLoopCue = 'jungen_murmur' | 'jungen_darkness';

export type JungenSound = JungenCue | JungenLoopCue;

export interface JungenCueDuck {
  level: number;
  holdMs: number;
  releaseMs: number;
}

export interface JungenCueRecipe {
  kind: 'oneshot' | 'loop';
  /** Longest scheduled layer for a one-shot; 0 for a loop (it has no end). */
  durationMs: number;
  /** Number of synthesised layers in the recipe. */
  layers: number;
  /** Score duck, when the cue asks for one (inside audio.ts duckMusic clamps). */
  duck?: JungenCueDuck;
}

/**
 * The ten-recipe budget. Two loops, eight one-shots. All figures are the
 * Wave 115 audio brief's proposals, within the stated limits:
 *   - no one-shot longer than 2.45 s (the seizure stinger), at most 5 layers;
 *   - a loop has at most 4 layers (≤ 2 continuous graphs overall);
 *   - every duck inside 0.05–1 / 40–6000 ms / 40–4000 ms.
 */
export const JUNGEN_CUE_RECIPES: Record<JungenSound, JungenCueRecipe> = {
  jungen_murmur: { kind: 'loop', durationMs: 0, layers: 4 },
  jungen_darkness: { kind: 'loop', durationMs: 0, layers: 4 },
  jungen_post: { kind: 'oneshot', durationMs: 1900, layers: 3 },
  jungen_ledge: {
    kind: 'oneshot',
    durationMs: 240,
    layers: 2,
    duck: { level: 0.8, holdMs: 300, releaseMs: 250 },
  },
  jungen_seizure: {
    kind: 'oneshot',
    durationMs: 2450,
    layers: 5,
    duck: { level: 0.22, holdMs: 2400, releaseMs: 1400 },
  },
  jungen_strike: {
    kind: 'oneshot',
    durationMs: 300,
    layers: 2,
    duck: { level: 0.78, holdMs: 420, releaseMs: 350 },
  },
  jungen_roll: { kind: 'oneshot', durationMs: 420, layers: 3 },
  jungen_board_open: { kind: 'oneshot', durationMs: 450, layers: 2 },
  jungen_petition_select: { kind: 'oneshot', durationMs: 220, layers: 2 },
  jungen_petition_seal: { kind: 'oneshot', durationMs: 360, layers: 2 },
};

export const JUNGEN_ONESHOT_CUES: readonly JungenCue[] = [
  'jungen_post',
  'jungen_ledge',
  'jungen_seizure',
  'jungen_strike',
  'jungen_roll',
  'jungen_board_open',
  'jungen_petition_select',
  'jungen_petition_seal',
];

export const JUNGEN_LOOP_CUES: readonly JungenLoopCue[] = ['jungen_murmur', 'jungen_darkness'];

export const JUNGEN_AUDIO_LIMITS = {
  maxOneshotMs: 2450,
  maxOneshotLayers: 5,
  maxLoopLayers: 4,
  continuousGraphs: 2,
  rampMs: 250,
} as const;

/* -------------------------------------------------------------------------- */
/* The darkness meter drone — doctrine's five tiers, made audible.            */
/* -------------------------------------------------------------------------- */

export interface JungenDarknessDrone {
  tier: 0 | 1 | 2 | 3 | 4;
  /** The doctrine tier label: Shadowless, Cunning, Dark, Umbrae, Seized. */
  label: string;
  rootHz: number;
  companionHz: number | null;
  gain: number;
  tremoloHz: number;
  lowpassHz: number;
  /** Only the Seized tier carries the 41.2 Hz sub beneath the minor second. */
  subHz?: number;
}

/**
 * Low to high. The root falls five semitones from Shadowless to Seized, the
 * tremolo speeds up, the filter closes, and a minor second appears only at
 * Seized — the meter can be heard without looking.
 */
export const JUNGEN_DRONE_TIERS: readonly JungenDarknessDrone[] = [
  { tier: 0, label: 'Shadowless', rootHz: 110.0, companionHz: null, gain: 0.014, tremoloHz: 0.35, lowpassHz: 1200 },
  { tier: 1, label: 'Cunning', rootHz: 103.83, companionHz: 155.56, gain: 0.018, tremoloHz: 0.5, lowpassHz: 1100 },
  { tier: 2, label: 'Dark', rootHz: 98.0, companionHz: 146.83, gain: 0.022, tremoloHz: 0.7, lowpassHz: 900 },
  { tier: 3, label: 'Umbrae', rootHz: 92.5, companionHz: 138.59, gain: 0.028, tremoloHz: 1.0, lowpassHz: 760 },
  {
    tier: 4,
    label: 'Seized',
    rootHz: 82.41,
    companionHz: 87.31,
    gain: 0.036,
    tremoloHz: 1.4,
    lowpassHz: 620,
    subHz: 41.2,
  },
];

/** The drone for a darkness reading: clamped 0–100, garbage reads as 0. */
export function darknessDroneFor(darkness: number): JungenDarknessDrone {
  const d = Number.isFinite(darkness)
    ? Math.min(JUNGEN_DARKNESS_MAX, Math.max(0, darkness))
    : 0;
  if (d >= JUNGEN_SHADOW_SEIZURE_THRESHOLD) return JUNGEN_DRONE_TIERS[4];
  if (d >= 75) return JUNGEN_DRONE_TIERS[3];
  if (d >= 50) return JUNGEN_DRONE_TIERS[2];
  if (d >= 25) return JUNGEN_DRONE_TIERS[1];
  return JUNGEN_DRONE_TIERS[0];
}

/**
 * Wave 132 — the loudest darkness on screen: the highest darkness among the
 * enrolled sons, or null when no son is enrolled. The Jungen panel drone
 * follows this reading (darknessDroneFor); an empty house is silent.
 */
export function jungenAmbientDarkness(campaign: CampaignState | null | undefined): number | null {
  const heirs = Array.isArray(campaign?.dynasty?.heirs) ? campaign!.dynasty.heirs : [];
  let top: number | null = null;
  for (const heir of heirs) {
    if (!heir?.jungen?.enrolled) continue;
    const d = heirJungenDarkness(heir);
    if (top === null || d > top) top = d;
  }
  return top;
}

/* -------------------------------------------------------------------------- */
/* Pure seams: which cue does this state change earn?                        */
/* -------------------------------------------------------------------------- */

export interface JungenSeizureCue {
  heirId: string;
  heirName: string;
}

/**
 * Heirs whose darkness climbed across the 85 ledge between two states. Only
 * an enrolled Junge can cross. A boy already at or above 85 does not re-fire
 * the cue; a darkness drop is not a crossing.
 */
export function jungenLedgeCrossed(before: CampaignState, after: CampaignState): boolean {
  const beforeHeirs = Array.isArray(before?.dynasty?.heirs) ? before.dynasty.heirs : [];
  const afterHeirs = Array.isArray(after?.dynasty?.heirs) ? after.dynasty.heirs : [];
  for (const heir of afterHeirs) {
    if (!heir.jungen?.enrolled) continue;
    const was = beforeHeirs.find((h) => h.id === heir.id);
    if (!was || !was.jungen?.enrolled) continue;
    const beforeDark = heirJungenDarkness(was);
    const afterDark = heirJungenDarkness(heir);
    if (beforeDark < JUNGEN_SHADOW_SEIZURE_THRESHOLD && afterDark >= JUNGEN_SHADOW_SEIZURE_THRESHOLD) {
      return true;
    }
  }
  return false;
}

/**
 * The seizure records a state change added — one entry per new
 * kind:'seizure' operation in any heir's Jungen ledger. A ledger id already
 * seen before the change (or repeated) is ignored. Call after
 * advanceGlobalCycle: the seizure is written there, never on the strike
 * itself.
 */
export function jungenSeizureCuesIn(before: CampaignState, after: CampaignState): JungenSeizureCue[] {
  const seen = new Set<string>();
  const collect = (state: CampaignState | undefined) => {
    const heirs = Array.isArray(state?.dynasty?.heirs) ? state.dynasty.heirs : [];
    for (const heir of heirs) {
      const ops = Array.isArray(heir.jungen?.operations) ? heir.jungen.operations : [];
      for (const op of ops) {
        if (op.kind === 'seizure') seen.add(heir.id + '|' + op.id);
      }
    }
  };
  collect(before);
  const cues: JungenSeizureCue[] = [];
  const afterHeirs = Array.isArray(after?.dynasty?.heirs) ? after.dynasty.heirs : [];
  for (const heir of afterHeirs) {
    const ops = Array.isArray(heir.jungen?.operations) ? heir.jungen.operations : [];
    for (const op of ops) {
      if (op.kind !== 'seizure') continue;
      const key = heir.id + '|' + op.id;
      if (seen.has(key)) continue;
      seen.add(key);
      cues.push({ heirId: heir.id, heirName: heir.name });
    }
  }
  return cues;
}

/* -------------------------------------------------------------------------- */
/* Mission-board whisper contract — Wave 132: the board raises the event, App plays it */
/* -------------------------------------------------------------------------- */

export type JungenMissionEvent = 'open' | 'select' | 'whisper' | 'seal' | 'backfire';

export type JungenMissionCue = 'jungen_board_open' | 'jungen_petition_select' | 'playWhisper' | 'jungen_petition_seal';

export const JUNGEN_MISSION_CUES: Record<JungenMissionEvent, JungenMissionCue> = {
  open: 'jungen_board_open',
  select: 'jungen_petition_select',
  whisper: 'playWhisper',
  seal: 'jungen_petition_seal',
  backfire: 'jungen_petition_select',
};

export function jungenMissionCueFor(event: JungenMissionEvent): JungenMissionCue {
  return JUNGEN_MISSION_CUES[event] ?? 'jungen_petition_select';
}

/* -------------------------------------------------------------------------- */
/* The Concilium murmur — Wave 133. The pure recipe now lives in jungenMurmur.ts, */
/* which imports nothing: audio.ts can load it without pulling the jungenEngine   */
/* / jungenStory cycle in. These re-exports keep the contract import surface.     */
/* -------------------------------------------------------------------------- */

export type { JungenMurmurSyllable } from './jungenMurmur';
export {
  JUNGEN_MURMUR_BREATH,
  JUNGEN_MURMUR_HELD_BREATH,
  JUNGEN_MURMUR_SYLLABLES,
  JUNGEN_MURMUR_SILENCE,
  JUNGEN_MURMUR_PEAK_GAIN,
  jungenMurmurSyllable,
  jungenMurmurGapMs,
} from './jungenMurmur';
