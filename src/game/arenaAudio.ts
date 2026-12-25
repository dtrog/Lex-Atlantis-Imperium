// Procedural Web Audio sound system for the real-time arena spectacle.
//
// Everything here is synthesized live with oscillators, filtered noise,
// envelopes and short delays: no external assets, no network, no persistence.
// The pure catalog / mapping helpers are exported for node:test; the
// `arenaAudio` facade is a guard-everything no-op when Web Audio is missing,
// the tab is muted, or the browser blocks the AudioContext.
//
// Public API (see docs/plans/living-arena/19-wave7-real-time-spectacle.md §3):
//   arenaAudio.unlock()
//   arenaAudio.startArenaAmbience(intensity)
//   arenaAudio.setArenaAmbience(intensity)
//   arenaAudio.stopArenaAmbience()
//   arenaAudio.playArenaCue(cue)
//   arenaAudio.playArenaVisualEvent(event, opts?)
//   arenaAudio.playArenaHorn('start' | 'victory' | 'defeat')
//   arenaAudio.playArenaCrowd('cheer' | 'gasp' | 'boo' | 'murmur')
//   arenaAudio.playArenaIntervention(kind)
//   arenaAudio.playArenaBet('stake' | 'win' | 'lose')
//   arenaAudio.stopArenaAudio()

import { audioEngine } from './audio';
import { tryPlayArenaActorSample } from './arenaActorAudio';

// ---------------------------------------------------------------------------
// Cue catalog
// ---------------------------------------------------------------------------

export type ArenaSfxCue =
  | 'swing_light'
  | 'swing_heavy'
  | 'trident_thrust'
  | 'poleaxe_cleave'
  | 'blade_clash'
  | 'shield_block'
  | 'impact_flesh'
  | 'impact_armor'
  | 'beast_claw'
  | 'beast_bite'
  | 'beast_roar'
  | 'projectile_bolt'
  | 'cast_chime'
  | 'combo_boom'
  | 'knockout_drum'
  | 'crowd_cheer'
  | 'crowd_gasp'
  | 'crowd_boo'
  | 'crowd_murmur'
  | 'crowd_laugh'
  | 'coin_stake'
  | 'coin_win'
  | 'coin_lose'
  | 'intervention_dose'
  | 'intervention_sabotage'
  | 'intervention_unleash'
  | 'intervention_rally'
  | 'war_horn'
  | 'victory_fanfare'
  | 'defeat_drone'
  | 'brazier_swell'
  | 'move_step'
  | 'heal_glow'
  | 'buff_chime'
  | 'stun_ring'
  | 'expose_sting'
  | 'overwatch_ping'
  // Wave 96 — W2-AUDIO-16 finisher score (7 score beats + 5 mockery prop voices)
  | 'swing_riser'
  | 'crowd_apex'
  | 'crowd_hush'
  | 'body_fall'
  | 'armor_clatter'
  | 'brass_sting'
  | 'humiliation_razz'
  | 'chicken_honk'
  | 'pacifier_squeak'
  | 'pram_creak'
  | 'jester_bells'
  | 'raspberry_rasp'
  // Wave 2 — actor voices (hero / imperator / lion / hound) + leitmotifs
  | 'hero_attack'
  | 'hero_hit'
  | 'hero_block'
  | 'hero_last_breath'
  | 'imperator_attack'
  | 'imperator_hit'
  | 'imperator_block'
  | 'imperator_last_breath'
  | 'lion_attack'
  | 'lion_hit'
  | 'lion_block'
  | 'lion_last_breath'
  | 'lion_roar'
  | 'hound_attack'
  | 'hound_hit'
  | 'hound_block'
  | 'hound_last_breath'
  | 'hound_snarl'
  | 'hound_bite'
  | 'hero_motif'
  | 'imperator_motif';

export type ArenaHornKind = 'start' | 'victory' | 'defeat';
export type ArenaCrowdKind = 'cheer' | 'gasp' | 'boo' | 'murmur';
export type ArenaBetKind = 'stake' | 'win' | 'lose';
export type ArenaInterventionKind = 'dose' | 'sabotage' | 'unleash' | 'rally';

export type ArenaSfxFamily =
  | 'weapon'
  | 'impact'
  | 'beast'
  | 'magic'
  | 'crowd'
  | 'coin'
  | 'intervention'
  | 'fanfare'
  | 'ambience'
  | 'body';

export interface ArenaSfxCueDefinition {
  readonly id: ArenaSfxCue;
  readonly label: string;
  readonly family: ArenaSfxFamily;
  /** Nominal trigger-to-silence length in milliseconds (used to bound overlaps). */
  readonly durationMs: number;
  /** Relative loudness (0..1+) applied on top of the per-layer envelope. */
  readonly gain: number;
}

export const ARENA_SFX_CUES: readonly ArenaSfxCueDefinition[] = [
  { id: 'swing_light', label: 'Light weapon whoosh', family: 'weapon', durationMs: 200, gain: 0.9 },
  { id: 'swing_heavy', label: 'Heavy weapon swing', family: 'weapon', durationMs: 420, gain: 1.0 },
  { id: 'trident_thrust', label: 'Trident thrust', family: 'weapon', durationMs: 340, gain: 1.0 },
  { id: 'poleaxe_cleave', label: 'Poleaxe cleave', family: 'weapon', durationMs: 480, gain: 1.0 },
  { id: 'blade_clash', label: 'Blade clash', family: 'impact', durationMs: 260, gain: 0.9 },
  { id: 'shield_block', label: 'Shield block', family: 'impact', durationMs: 320, gain: 0.95 },
  { id: 'impact_flesh', label: 'Flesh impact', family: 'impact', durationMs: 220, gain: 0.9 },
  { id: 'impact_armor', label: 'Armour impact', family: 'impact', durationMs: 260, gain: 0.9 },
  { id: 'beast_claw', label: 'Beast claw rake', family: 'beast', durationMs: 360, gain: 1.0 },
  { id: 'beast_bite', label: 'Beast bite', family: 'beast', durationMs: 280, gain: 0.95 },
  { id: 'beast_roar', label: 'Beast roar', family: 'beast', durationMs: 1050, gain: 1.0 },
  { id: 'projectile_bolt', label: 'Projectile release', family: 'weapon', durationMs: 420, gain: 0.9 },
  { id: 'cast_chime', label: 'Cast / arcane chime', family: 'magic', durationMs: 640, gain: 0.85 },
  { id: 'combo_boom', label: 'Elemental combo detonation', family: 'magic', durationMs: 900, gain: 1.0 },
  { id: 'knockout_drum', label: 'Knockout drum', family: 'impact', durationMs: 900, gain: 1.0 },
  { id: 'crowd_cheer', label: 'Crowd cheer', family: 'crowd', durationMs: 1650, gain: 0.9 },
  { id: 'crowd_gasp', label: 'Crowd gasp', family: 'crowd', durationMs: 950, gain: 0.85 },
  { id: 'crowd_boo', label: 'Crowd boo', family: 'crowd', durationMs: 1450, gain: 0.85 },
  { id: 'crowd_murmur', label: 'Crowd murmur', family: 'crowd', durationMs: 1650, gain: 0.75 },
  { id: 'crowd_laugh', label: 'Crowd laugh', family: 'crowd', durationMs: 900, gain: 0.8 },
  { id: 'coin_stake', label: 'Coin stake', family: 'coin', durationMs: 280, gain: 0.85 },
  { id: 'coin_win', label: 'Coin payout', family: 'coin', durationMs: 650, gain: 0.85 },
  { id: 'coin_lose', label: 'Coin loss', family: 'coin', durationMs: 560, gain: 0.8 },
  { id: 'intervention_dose', label: 'Intervention: dose', family: 'intervention', durationMs: 900, gain: 0.9 },
  { id: 'intervention_sabotage', label: 'Intervention: sabotage', family: 'intervention', durationMs: 700, gain: 0.9 },
  { id: 'intervention_unleash', label: 'Intervention: unleash beast', family: 'intervention', durationMs: 1250, gain: 1.0 },
  { id: 'intervention_rally', label: 'Intervention: rally the mob', family: 'intervention', durationMs: 850, gain: 0.9 },
  { id: 'war_horn', label: 'War horn', family: 'fanfare', durationMs: 1550, gain: 1.0 },
  { id: 'victory_fanfare', label: 'Victory fanfare', family: 'fanfare', durationMs: 2100, gain: 1.0 },
  { id: 'defeat_drone', label: 'Defeat drone', family: 'fanfare', durationMs: 2250, gain: 1.0 },
  { id: 'brazier_swell', label: 'Brazier fire swell', family: 'ambience', durationMs: 1050, gain: 0.85 },
  { id: 'move_step', label: 'Footstep', family: 'body', durationMs: 140, gain: 0.6 },
  { id: 'heal_glow', label: 'Healing glow', family: 'body', durationMs: 650, gain: 0.8 },
  { id: 'buff_chime', label: 'Team buff chime', family: 'body', durationMs: 650, gain: 0.8 },
  { id: 'stun_ring', label: 'Stun ring', family: 'body', durationMs: 520, gain: 0.75 },
  { id: 'expose_sting', label: 'Expose sting', family: 'body', durationMs: 480, gain: 0.8 },
  { id: 'overwatch_ping', label: 'Overwatch ping', family: 'body', durationMs: 340, gain: 0.75 },
  { id: 'swing_riser', label: 'Finisher swing riser', family: 'weapon', durationMs: 380, gain: 0.6 },
  { id: 'crowd_apex', label: 'Crowd apex roar', family: 'crowd', durationMs: 900, gain: 1.0 },
  { id: 'crowd_hush', label: 'Crowd hush (held breath)', family: 'crowd', durationMs: 700, gain: 0.5 },
  { id: 'body_fall', label: 'Body falls to the sand', family: 'body', durationMs: 560, gain: 0.95 },
  { id: 'armor_clatter', label: 'Armour clatter', family: 'impact', durationMs: 400, gain: 0.75 },
  { id: 'brass_sting', label: 'Brass sting (open D)', family: 'fanfare', durationMs: 1300, gain: 0.85 },
  { id: 'humiliation_razz', label: 'Humiliation razz', family: 'fanfare', durationMs: 1300, gain: 0.85 },
  { id: 'chicken_honk', label: 'Rubber chicken honk', family: 'body', durationMs: 360, gain: 0.8 },
  { id: 'pacifier_squeak', label: 'Pacifier squeak', family: 'body', durationMs: 280, gain: 0.8 },
  { id: 'pram_creak', label: 'Pram creak', family: 'body', durationMs: 460, gain: 0.8 },
  { id: 'jester_bells', label: 'Jester bells', family: 'body', durationMs: 560, gain: 0.8 },
  { id: 'raspberry_rasp', label: 'Raspberry rasp', family: 'body', durationMs: 400, gain: 0.8 },
  // Wave 2 — actor voices. Enemy labels pick these through the `actor` option;
  // without a recognised voice the generic cues above map exactly as before.
  { id: 'hero_attack', label: 'Hero: gladius arc', family: 'weapon', durationMs: 240, gain: 0.95 },
  { id: 'hero_hit', label: 'Hero: wound taken', family: 'impact', durationMs: 300, gain: 0.9 },
  { id: 'hero_block', label: 'Hero: shield parry', family: 'impact', durationMs: 320, gain: 0.95 },
  { id: 'hero_last_breath', label: "Hero's last breath", family: 'body', durationMs: 1800, gain: 0.85 },
  { id: 'imperator_attack', label: 'Imperator: sceptre strike', family: 'weapon', durationMs: 340, gain: 1.0 },
  { id: 'imperator_hit', label: 'Imperator: struck', family: 'impact', durationMs: 360, gain: 0.95 },
  { id: 'imperator_block', label: 'Imperator: bronze guard', family: 'impact', durationMs: 380, gain: 1.0 },
  { id: 'imperator_last_breath', label: "Imperator's last breath", family: 'body', durationMs: 2100, gain: 0.9 },
  { id: 'lion_attack', label: 'Lion: claw swipe', family: 'beast', durationMs: 360, gain: 1.0 },
  { id: 'lion_hit', label: 'Lion: wounded yelp', family: 'beast', durationMs: 420, gain: 0.95 },
  { id: 'lion_block', label: 'Lion: recoil from guard', family: 'beast', durationMs: 460, gain: 0.95 },
  { id: 'lion_last_breath', label: "Lion's last breath", family: 'beast', durationMs: 2100, gain: 0.9 },
  { id: 'lion_roar', label: 'Lion: arena-filling roar', family: 'beast', durationMs: 2400, gain: 1.05 },
  { id: 'hound_attack', label: 'Hound: lunge', family: 'beast', durationMs: 260, gain: 0.95 },
  { id: 'hound_hit', label: 'Hound: yelp', family: 'beast', durationMs: 300, gain: 0.9 },
  { id: 'hound_block', label: 'Hound: snapping recoil', family: 'beast', durationMs: 260, gain: 0.95 },
  { id: 'hound_last_breath', label: "Hound's last breath", family: 'beast', durationMs: 1300, gain: 0.85 },
  { id: 'hound_snarl', label: 'Hound: snarl', family: 'beast', durationMs: 720, gain: 1.0 },
  { id: 'hound_bite', label: 'Hound: bite / jaw snap', family: 'beast', durationMs: 340, gain: 1.0 },
  { id: 'hero_motif', label: "Hero motif — Sovereign's Rise", family: 'fanfare', durationMs: 2800, gain: 0.95 },
  { id: 'imperator_motif', label: 'Imperator motif — Iron Decree', family: 'fanfare', durationMs: 2800, gain: 1.0 },
];

/** Hard headroom bounds: overlapping cues are always capped by these. */
export const ARENA_AUDIO_LIMITS = {
  /** Maximum simultaneously scheduled oscillator/noise source nodes. */
  maxActiveVoices: 40,
  /** Normal concurrency budget (nominal cues sounding at once). */
  maxConcurrentCues: 10,
  /** Extra slots only priority cues (horns, KO drum, combos) may use. */
  priorityCueHeadroom: 4,
  /** Same-cue re-trigger guard in ms (avoids stacked phasing on one show tick). */
  defaultMinGapMs: 70,
  /** Ambience gain at intensity 0 / 1. */
  ambienceMinGain: 0.05,
  ambienceMaxGain: 0.3,
  /** Overall FX bus gain. */
  masterGain: 0.85,
  /** Per-layer scale applied after cue gain. */
  layerScale: 0.75,
  noiseBufferSeconds: 5,
} as const;

const MAX_CUES_PER_EVENT = 4;

// ---------------------------------------------------------------------------
// Synthesis recipes (pure data, no side effects)
// ---------------------------------------------------------------------------

export interface ArenaSfxTone {
  readonly wave: OscillatorType;
  readonly freq: number;
  readonly toFreq?: number;
  readonly dur: number;
  readonly gain: number;
  readonly delay?: number;
  readonly attack?: number;
  readonly filterHz?: number;
}

export interface ArenaSfxNoise {
  readonly filter: 'lowpass' | 'highpass' | 'bandpass';
  readonly freq: number;
  readonly toFreq?: number;
  readonly q?: number;
  readonly dur: number;
  readonly gain: number;
  readonly delay?: number;
  readonly attack?: number;
  readonly color?: 'white' | 'pink' | 'brown';
  /** Stereo position (−1…1); centred when omitted or without StereoPanner. */
  readonly pan?: number;
}

export interface ArenaSfxRecipe {
  readonly tones?: readonly ArenaSfxTone[];
  readonly noises?: readonly ArenaSfxNoise[];
}

export const ARENA_SFX_RECIPES: Readonly<Record<ArenaSfxCue, ArenaSfxRecipe>> = {
  swing_light: {
    tones: [{ wave: 'sine', freq: 260, toFreq: 150, dur: 0.12, gain: 0.04 }],
    noises: [
      { filter: 'bandpass', freq: 620, toFreq: 2500, q: 1.3, dur: 0.17, gain: 0.2, attack: 0.05 },
      { filter: 'bandpass', freq: 2100, toFreq: 800, q: 2, dur: 0.11, gain: 0.08, delay: 0.08, attack: 0.02 },
      { filter: 'highpass', freq: 3200, dur: 0.1, gain: 0.05, delay: 0.03 },
    ],
  },
  swing_heavy: {
    tones: [
      { wave: 'sawtooth', freq: 130, toFreq: 55, dur: 0.3, gain: 0.1, filterHz: 900 },
      { wave: 'sine', freq: 78, toFreq: 42, dur: 0.34, gain: 0.16, delay: 0.02 },
    ],
    noises: [
      { filter: 'bandpass', freq: 240, toFreq: 900, q: 0.8, dur: 0.32, gain: 0.24, attack: 0.05 },
      { filter: 'bandpass', freq: 1250, toFreq: 380, q: 1.6, dur: 0.2, gain: 0.09, delay: 0.17, attack: 0.05 },
      { filter: 'lowpass', freq: 500, toFreq: 180, dur: 0.3, gain: 0.14, delay: 0.04 },
    ],
  },
  trident_thrust: {
    tones: [
      { wave: 'triangle', freq: 620, toFreq: 190, dur: 0.16, gain: 0.07 },
      { wave: 'sawtooth', freq: 220, toFreq: 95, dur: 0.2, gain: 0.05, delay: 0.1 },
    ],
    noises: [
      { filter: 'highpass', freq: 3600, dur: 0.08, gain: 0.1 },
      { filter: 'bandpass', freq: 1800, toFreq: 600, q: 1.4, dur: 0.16, gain: 0.14, delay: 0.02 },
      { filter: 'bandpass', freq: 420, toFreq: 180, q: 1, dur: 0.2, gain: 0.12, delay: 0.12 },
    ],
  },
  poleaxe_cleave: {
    tones: [
      { wave: 'sawtooth', freq: 160, toFreq: 58, dur: 0.3, gain: 0.11, filterHz: 1100 },
      { wave: 'sine', freq: 72, toFreq: 40, dur: 0.4, gain: 0.13, delay: 0.06 },
    ],
    noises: [
      { filter: 'bandpass', freq: 260, toFreq: 1500, q: 0.9, dur: 0.34, gain: 0.22, attack: 0.06 },
      { filter: 'lowpass', freq: 700, toFreq: 200, dur: 0.36, gain: 0.16, delay: 0.08 },
    ],
  },
  blade_clash: {
    tones: [
      // Inharmonic steel partials (1 : 2.42 : 3.87) — bright, short, no clear note.
      { wave: 'triangle', freq: 2310, toFreq: 2240, dur: 0.17, gain: 0.07 },
      { wave: 'sine', freq: 3690, toFreq: 3630, dur: 0.26, gain: 0.05 },
      { wave: 'square', freq: 954, toFreq: 860, dur: 0.06, gain: 0.035 },
    ],
    noises: [
      { filter: 'highpass', freq: 2800, dur: 0.12, gain: 0.16, attack: 0.002 },
      { filter: 'bandpass', freq: 5200, q: 2.5, dur: 0.22, gain: 0.07, delay: 0.02 },
    ],
  },
  shield_block: {
    tones: [
      { wave: 'sine', freq: 170, toFreq: 68, dur: 0.2, gain: 0.18 },
      { wave: 'triangle', freq: 320, toFreq: 150, dur: 0.12, gain: 0.09 },
      { wave: 'triangle', freq: 760, toFreq: 500, dur: 0.08, gain: 0.04, delay: 0.02 },
      // Bronze boss ringing behind the wood.
      { wave: 'sine', freq: 1180, toFreq: 1160, dur: 0.32, gain: 0.032, delay: 0.004 },
      { wave: 'sine', freq: 1893, toFreq: 1870, dur: 0.22, gain: 0.02, delay: 0.004 },
    ],
    noises: [
      { filter: 'lowpass', freq: 900, toFreq: 300, dur: 0.16, gain: 0.18, attack: 0.003 },
      { filter: 'bandpass', freq: 1700, q: 2, dur: 0.1, gain: 0.07, delay: 0.015 },
    ],
  },
  impact_flesh: {
    tones: [{ wave: 'sine', freq: 120, toFreq: 48, dur: 0.16, gain: 0.16 }],
    noises: [
      { filter: 'bandpass', freq: 1150, toFreq: 520, q: 0.9, dur: 0.045, gain: 0.12, attack: 0.002 },
      { filter: 'lowpass', freq: 520, toFreq: 200, dur: 0.15, gain: 0.22, attack: 0.006 },
      { filter: 'bandpass', freq: 260, toFreq: 150, q: 1.2, dur: 0.2, gain: 0.1, delay: 0.03, attack: 0.02 },
    ],
  },
  impact_armor: {
    tones: [
      { wave: 'sine', freq: 150, toFreq: 62, dur: 0.17, gain: 0.13 },
      { wave: 'triangle', freq: 440, toFreq: 210, dur: 0.12, gain: 0.09 },
      { wave: 'sine', freq: 1065, toFreq: 1030, dur: 0.24, gain: 0.04, delay: 0.003 },
      { wave: 'sine', freq: 2570, toFreq: 2510, dur: 0.16, gain: 0.026, delay: 0.003 },
    ],
    noises: [
      { filter: 'bandpass', freq: 1300, q: 2.2, dur: 0.16, gain: 0.17, attack: 0.002 },
      { filter: 'highpass', freq: 3800, dur: 0.09, gain: 0.07, delay: 0.01 },
    ],
  },
  beast_claw: {
    tones: [{ wave: 'sawtooth', freq: 170, toFreq: 80, dur: 0.2, gain: 0.05, delay: 0.02, filterHz: 700 }],
    noises: [
      { filter: 'bandpass', freq: 1500, toFreq: 3800, q: 1.2, dur: 0.12, gain: 0.16, attack: 0.02 },
      { filter: 'bandpass', freq: 1300, toFreq: 3400, q: 1.2, dur: 0.11, gain: 0.13, delay: 0.055, attack: 0.02 },
      { filter: 'bandpass', freq: 1700, toFreq: 4200, q: 1.2, dur: 0.1, gain: 0.11, delay: 0.11, attack: 0.02 },
    ],
  },
  beast_bite: {
    tones: [
      { wave: 'sawtooth', freq: 200, toFreq: 85, dur: 0.14, gain: 0.09, filterHz: 800 },
      { wave: 'square', freq: 90, toFreq: 60, dur: 0.12, gain: 0.05, delay: 0.06, filterHz: 600 },
    ],
    noises: [
      { filter: 'lowpass', freq: 700, dur: 0.11, gain: 0.17 },
      { filter: 'bandpass', freq: 2200, q: 1.6, dur: 0.05, gain: 0.11, delay: 0.02 },
      { filter: 'bandpass', freq: 1700, q: 1.6, dur: 0.05, gain: 0.09, delay: 0.09 },
    ],
  },
  beast_roar: {
    tones: [
      { wave: 'sawtooth', freq: 112, toFreq: 52, dur: 0.9, gain: 0.16, attack: 0.12, filterHz: 520 },
      { wave: 'square', freq: 82, toFreq: 44, dur: 0.95, gain: 0.08, attack: 0.1, delay: 0.04, filterHz: 420 },
      { wave: 'sawtooth', freq: 168, toFreq: 78, dur: 0.6, gain: 0.06, attack: 0.1, delay: 0.08, filterHz: 900 },
    ],
    noises: [
      { filter: 'bandpass', freq: 260, toFreq: 150, q: 0.8, dur: 1.0, gain: 0.22, attack: 0.16 },
      { filter: 'bandpass', freq: 700, toFreq: 380, q: 1.1, dur: 0.8, gain: 0.08, attack: 0.14, delay: 0.05 },
    ],
  },
  projectile_bolt: {
    tones: [
      { wave: 'sine', freq: 1500, toFreq: 420, dur: 0.2, gain: 0.055 },
      { wave: 'sawtooth', freq: 800, toFreq: 170, dur: 0.22, gain: 0.06, delay: 0.03, filterHz: 1800 },
      { wave: 'sine', freq: 110, toFreq: 60, dur: 0.16, gain: 0.1, delay: 0.22 },
    ],
    noises: [
      { filter: 'highpass', freq: 3200, dur: 0.08, gain: 0.1 },
      { filter: 'bandpass', freq: 2400, toFreq: 900, q: 1.8, dur: 0.22, gain: 0.1, delay: 0.02 },
      { filter: 'bandpass', freq: 300, toFreq: 180, q: 1.2, dur: 0.18, gain: 0.12, delay: 0.22 },
    ],
  },
  cast_chime: {
    tones: [
      { wave: 'sine', freq: 523.25, dur: 0.42, gain: 0.06 },
      { wave: 'sine', freq: 659.25, dur: 0.42, gain: 0.055, delay: 0.05 },
      { wave: 'sine', freq: 783.99, dur: 0.44, gain: 0.055, delay: 0.1 },
      { wave: 'triangle', freq: 1046.5, dur: 0.38, gain: 0.035, delay: 0.14 },
      { wave: 'sine', freq: 261.63, dur: 0.55, gain: 0.06, delay: 0.02 },
    ],
    noises: [
      { filter: 'highpass', freq: 5200, dur: 0.3, gain: 0.045, attack: 0.04, delay: 0.02 },
      { filter: 'bandpass', freq: 1300, toFreq: 3200, q: 1.3, dur: 0.35, gain: 0.06, attack: 0.05 },
    ],
  },
  combo_boom: {
    tones: [
      { wave: 'sine', freq: 125, toFreq: 30, dur: 0.75, gain: 0.26 },
      { wave: 'sawtooth', freq: 72, toFreq: 28, dur: 0.65, gain: 0.12, delay: 0.01, filterHz: 500 },
      { wave: 'triangle', freq: 466, toFreq: 170, dur: 0.42, gain: 0.07, delay: 0.02 },
      { wave: 'sine', freq: 880, toFreq: 220, dur: 0.32, gain: 0.035, delay: 0.04 },
    ],
    noises: [
      { filter: 'lowpass', freq: 1400, toFreq: 180, q: 0.7, dur: 0.65, gain: 0.22, attack: 0.006 },
      { filter: 'bandpass', freq: 900, toFreq: 300, q: 0.9, dur: 0.5, gain: 0.14, delay: 0.02 },
      { filter: 'highpass', freq: 4200, dur: 0.5, gain: 0.05, delay: 0.05 },
    ],
  },
  knockout_drum: {
    tones: [
      { wave: 'sine', freq: 98, toFreq: 42, dur: 0.6, gain: 0.26 },
      { wave: 'triangle', freq: 188, toFreq: 72, dur: 0.34, gain: 0.09, delay: 0.012 },
      { wave: 'sine', freq: 86, toFreq: 40, dur: 0.55, gain: 0.16, delay: 0.3 },
    ],
    noises: [
      { filter: 'lowpass', freq: 320, toFreq: 150, dur: 0.2, gain: 0.15, attack: 0.003 },
      { filter: 'bandpass', freq: 180, q: 1.2, dur: 0.2, gain: 0.08, delay: 0.3 },
    ],
  },
  crowd_cheer: {
    tones: [
      { wave: 'triangle', freq: 330, toFreq: 392, dur: 0.9, gain: 0.02, attack: 0.25, delay: 0.1 },
      { wave: 'triangle', freq: 494, toFreq: 523.25, dur: 0.8, gain: 0.015, attack: 0.25, delay: 0.2 },
    ],
    noises: [
      { filter: 'bandpass', freq: 700, toFreq: 950, q: 0.7, dur: 1.35, gain: 0.2, attack: 0.22 },
      { filter: 'bandpass', freq: 1500, toFreq: 1900, q: 1.2, dur: 1.15, gain: 0.1, attack: 0.18, delay: 0.06, pan: -0.5 },
      { filter: 'bandpass', freq: 420, toFreq: 520, q: 0.8, dur: 1.4, gain: 0.12, attack: 0.25, delay: 0.12, pan: 0.4 },
      { filter: 'highpass', freq: 2600, dur: 1.0, gain: 0.05, attack: 0.25, delay: 0.15, pan: 0.6 },
      { filter: 'bandpass', freq: 1100, toFreq: 1350, q: 1.5, dur: 0.9, gain: 0.07, attack: 0.12, delay: 0.22, pan: 0.5 },
      // The far tiers answer late and dull; feet drum on the benches.
      { filter: 'bandpass', freq: 560, toFreq: 440, q: 1, dur: 1.2, gain: 0.08, attack: 0.4, delay: 0.42, pan: -0.7 },
      { filter: 'lowpass', freq: 150, dur: 1.2, gain: 0.08, attack: 0.3, delay: 0.2 },
    ],
  },
  crowd_gasp: {
    tones: [
      { wave: 'sine', freq: 196, toFreq: 294, dur: 0.42, gain: 0.03, attack: 0.08 },
      { wave: 'triangle', freq: 392, toFreq: 440, dur: 0.3, gain: 0.02, attack: 0.06, delay: 0.05 },
    ],
    noises: [
      { filter: 'bandpass', freq: 950, toFreq: 1500, q: 1.4, dur: 0.55, gain: 0.15, attack: 0.08 },
      { filter: 'bandpass', freq: 2100, toFreq: 2600, q: 1.6, dur: 0.45, gain: 0.09, attack: 0.07, delay: 0.03 },
      { filter: 'highpass', freq: 3400, dur: 0.3, gain: 0.05, attack: 0.05, delay: 0.05 },
    ],
  },
  crowd_boo: {
    tones: [
      { wave: 'sawtooth', freq: 112, toFreq: 84, dur: 1.0, gain: 0.11, attack: 0.12, filterHz: 420 },
      { wave: 'sawtooth', freq: 139, toFreq: 98, dur: 1.1, gain: 0.085, attack: 0.15, delay: 0.05, filterHz: 460 },
      { wave: 'sawtooth', freq: 166, toFreq: 120, dur: 0.9, gain: 0.055, attack: 0.14, delay: 0.12, filterHz: 500 },
    ],
    noises: [
      { filter: 'bandpass', freq: 240, toFreq: 180, q: 0.8, dur: 1.15, gain: 0.16, attack: 0.15 },
      { filter: 'bandpass', freq: 520, toFreq: 360, q: 1.1, dur: 1.0, gain: 0.07, attack: 0.15, delay: 0.08, pan: -0.5 },
      { filter: 'bandpass', freq: 430, toFreq: 300, q: 1.4, dur: 1.1, gain: 0.07, attack: 0.3, delay: 0.3, pan: 0.6 },
    ],
  },
  crowd_murmur: {
    tones: [{ wave: 'sine', freq: 98, toFreq: 88, dur: 1.2, gain: 0.02, attack: 0.3, delay: 0.1 }],
    noises: [
      { filter: 'bandpass', freq: 350, toFreq: 420, q: 0.6, dur: 1.4, gain: 0.13, attack: 0.3, pan: -0.3 },
      { filter: 'bandpass', freq: 760, toFreq: 680, q: 1.0, dur: 1.25, gain: 0.07, attack: 0.3, delay: 0.1, pan: 0.5 },
      { filter: 'bandpass', freq: 1180, toFreq: 1020, q: 3, dur: 1.0, gain: 0.035, attack: 0.35, delay: 0.35, pan: -0.6 },
      { filter: 'lowpass', freq: 200, toFreq: 150, dur: 1.3, gain: 0.05, attack: 0.3, delay: 0.05 },
    ],
  },
  crowd_laugh: {
    tones: [
      { wave: 'triangle', freq: 196, toFreq: 147, dur: 0.09, gain: 0.03 },
      { wave: 'triangle', freq: 196, toFreq: 147, dur: 0.09, gain: 0.026, delay: 0.26 },
      { wave: 'triangle', freq: 196, toFreq: 147, dur: 0.09, gain: 0.022, delay: 0.52 },
    ],
    noises: [
      { filter: 'bandpass', freq: 800, toFreq: 600, q: 2.2, dur: 0.1, gain: 0.12 },
      { filter: 'bandpass', freq: 800, toFreq: 600, q: 2.2, dur: 0.1, gain: 0.11, delay: 0.13 },
      { filter: 'bandpass', freq: 800, toFreq: 600, q: 2.2, dur: 0.1, gain: 0.1, delay: 0.26 },
      { filter: 'bandpass', freq: 800, toFreq: 600, q: 2.2, dur: 0.1, gain: 0.085, delay: 0.39 },
      { filter: 'bandpass', freq: 800, toFreq: 600, q: 2.2, dur: 0.1, gain: 0.07, delay: 0.52 },
      { filter: 'bandpass', freq: 400, q: 1.2, dur: 0.75, gain: 0.07, attack: 0.05 },
      { filter: 'bandpass', freq: 1300, q: 2, dur: 0.08, gain: 0.04, delay: 0.13 },
      { filter: 'bandpass', freq: 1300, q: 2, dur: 0.08, gain: 0.04, delay: 0.39 },
    ],
  },
  coin_stake: {
    tones: [
      { wave: 'sine', freq: 1245, dur: 0.08, gain: 0.055 },
      { wave: 'sine', freq: 1661, dur: 0.1, gain: 0.04, delay: 0.05 },
      { wave: 'triangle', freq: 880, dur: 0.06, gain: 0.04, delay: 0.01 },
      { wave: 'sine', freq: 2093, dur: 0.09, gain: 0.025, delay: 0.1 },
    ],
    noises: [
      { filter: 'highpass', freq: 5200, dur: 0.12, gain: 0.05, attack: 0.002 },
      { filter: 'bandpass', freq: 3000, q: 3, dur: 0.06, gain: 0.04, delay: 0.05 },
    ],
  },
  coin_win: {
    tones: [
      { wave: 'triangle', freq: 1046.5, dur: 0.2, gain: 0.055 },
      { wave: 'triangle', freq: 1318.5, dur: 0.22, gain: 0.055, delay: 0.07 },
      { wave: 'triangle', freq: 1568, dur: 0.24, gain: 0.055, delay: 0.14 },
      { wave: 'sine', freq: 2093, dur: 0.5, gain: 0.05, delay: 0.21 },
      { wave: 'sine', freq: 1568, dur: 0.6, gain: 0.04, delay: 0.21 },
      { wave: 'triangle', freq: 523.25, dur: 0.6, gain: 0.04, delay: 0.21 },
    ],
    noises: [
      { filter: 'highpass', freq: 6200, dur: 0.2, gain: 0.04, delay: 0.2 },
      { filter: 'bandpass', freq: 4200, q: 3, dur: 0.12, gain: 0.045, delay: 0.02 },
    ],
  },
  coin_lose: {
    tones: [
      { wave: 'triangle', freq: 349.23, toFreq: 293.66, dur: 0.22, gain: 0.06 },
      { wave: 'triangle', freq: 293.66, toFreq: 220, dur: 0.28, gain: 0.055, delay: 0.13 },
      { wave: 'sawtooth', freq: 146.83, toFreq: 110, dur: 0.34, gain: 0.045, delay: 0.22, filterHz: 700 },
    ],
    noises: [
      { filter: 'lowpass', freq: 600, dur: 0.12, gain: 0.06, delay: 0.22 },
      { filter: 'bandpass', freq: 1800, q: 3, dur: 0.07, gain: 0.045 },
    ],
  },
  intervention_dose: {
    tones: [
      { wave: 'sine', freq: 660, toFreq: 300, dur: 0.26, gain: 0.06 },
      { wave: 'sine', freq: 900, toFreq: 400, dur: 0.2, gain: 0.045, delay: 0.22 },
      { wave: 'sine', freq: 523, toFreq: 247, dur: 0.3, gain: 0.04, delay: 0.42 },
      { wave: 'triangle', freq: 1320, toFreq: 1560, dur: 0.28, gain: 0.03, delay: 0.55 },
    ],
    noises: [
      { filter: 'bandpass', freq: 1400, q: 3, dur: 0.06, gain: 0.07, delay: 0.2 },
      { filter: 'bandpass', freq: 1200, q: 3, dur: 0.05, gain: 0.06, delay: 0.42 },
      { filter: 'highpass', freq: 5000, dur: 0.3, gain: 0.025, delay: 0.5 },
    ],
  },
  intervention_sabotage: {
    tones: [
      { wave: 'sawtooth', freq: 190, toFreq: 80, dur: 0.34, gain: 0.08, filterHz: 600 },
      { wave: 'square', freq: 95, toFreq: 58, dur: 0.3, gain: 0.045, delay: 0.12, filterHz: 450 },
      { wave: 'sine', freq: 2400, toFreq: 1800, dur: 0.12, gain: 0.025, delay: 0.42 },
    ],
    noises: [
      { filter: 'bandpass', freq: 1900, toFreq: 600, q: 2.0, dur: 0.26, gain: 0.14, attack: 0.01 },
      { filter: 'lowpass', freq: 420, dur: 0.3, gain: 0.1, delay: 0.15 },
      { filter: 'bandpass', freq: 3200, q: 3.5, dur: 0.07, gain: 0.05, delay: 0.42 },
    ],
  },
  intervention_unleash: {
    tones: [
      { wave: 'sawtooth', freq: 70, toFreq: 40, dur: 0.95, gain: 0.15, attack: 0.15, filterHz: 420 },
      { wave: 'sawtooth', freq: 104, toFreq: 60, dur: 0.85, gain: 0.08, attack: 0.14, delay: 0.05, filterHz: 520 },
      { wave: 'square', freq: 1800, dur: 0.05, gain: 0.035 },
      { wave: 'square', freq: 2400, dur: 0.05, gain: 0.03, delay: 0.07 },
      { wave: 'square', freq: 1500, dur: 0.05, gain: 0.03, delay: 0.15 },
      { wave: 'sawtooth', freq: 92, toFreq: 48, dur: 0.95, gain: 0.11, attack: 0.12, delay: 0.25, filterHz: 480 },
    ],
    noises: [
      { filter: 'bandpass', freq: 260, toFreq: 140, q: 0.8, dur: 1.05, gain: 0.2, attack: 0.18 },
      { filter: 'bandpass', freq: 2500, q: 2, dur: 0.08, gain: 0.08, delay: 0.02 },
      { filter: 'bandpass', freq: 2900, q: 2.2, dur: 0.07, gain: 0.07, delay: 0.1 },
      { filter: 'bandpass', freq: 2100, q: 2, dur: 0.07, gain: 0.06, delay: 0.19 },
    ],
  },
  intervention_rally: {
    tones: [
      { wave: 'triangle', freq: 392, dur: 0.3, gain: 0.06 },
      { wave: 'triangle', freq: 523.25, dur: 0.3, gain: 0.06, delay: 0.1 },
      { wave: 'triangle', freq: 659.25, dur: 0.36, gain: 0.07, delay: 0.2 },
      { wave: 'sawtooth', freq: 196, dur: 0.55, gain: 0.055, attack: 0.06, delay: 0.08, filterHz: 900 },
      { wave: 'sawtooth', freq: 293.66, dur: 0.5, gain: 0.04, attack: 0.06, delay: 0.12, filterHz: 900 },
      { wave: 'triangle', freq: 783.99, dur: 0.45, gain: 0.045, delay: 0.3 },
    ],
    noises: [
      { filter: 'bandpass', freq: 800, toFreq: 1200, q: 0.8, dur: 0.45, gain: 0.08, attack: 0.08 },
      { filter: 'bandpass', freq: 1100, q: 1.5, dur: 0.3, gain: 0.05, attack: 0.06, delay: 0.12 },
    ],
  },
  war_horn: {
    tones: [
      { wave: 'sawtooth', freq: 87, toFreq: 98, dur: 1.25, gain: 0.12, attack: 0.14, filterHz: 820 },
      { wave: 'sawtooth', freq: 130.81, toFreq: 146.83, dur: 1.15, gain: 0.08, attack: 0.12, delay: 0.04, filterHz: 900 },
      { wave: 'sawtooth', freq: 174.61, toFreq: 196, dur: 0.95, gain: 0.05, attack: 0.12, delay: 0.1, filterHz: 1100 },
      { wave: 'triangle', freq: 49, toFreq: 55, dur: 1.2, gain: 0.08, attack: 0.15, delay: 0.02 },
    ],
    noises: [
      { filter: 'bandpass', freq: 380, toFreq: 520, q: 0.7, dur: 1.1, gain: 0.09, attack: 0.2 },
      { filter: 'highpass', freq: 2200, dur: 0.9, gain: 0.025, attack: 0.3, delay: 0.05 },
    ],
  },
  victory_fanfare: {
    tones: [
      { wave: 'sawtooth', freq: 392, dur: 0.26, gain: 0.07, attack: 0.02, filterHz: 1600 },
      { wave: 'sawtooth', freq: 523.25, dur: 0.26, gain: 0.07, attack: 0.02, delay: 0.2, filterHz: 1700 },
      { wave: 'sawtooth', freq: 659.25, dur: 0.3, gain: 0.075, attack: 0.02, delay: 0.4, filterHz: 1800 },
      { wave: 'triangle', freq: 783.99, dur: 0.9, gain: 0.08, attack: 0.03, delay: 0.62 },
      { wave: 'sawtooth', freq: 523.25, dur: 0.9, gain: 0.055, attack: 0.03, delay: 0.62, filterHz: 1600 },
      { wave: 'sawtooth', freq: 659.25, dur: 0.9, gain: 0.055, attack: 0.03, delay: 0.62, filterHz: 1700 },
      { wave: 'sine', freq: 196, dur: 1.1, gain: 0.08, attack: 0.03, delay: 0.62 },
      { wave: 'sine', freq: 1046.5, dur: 0.7, gain: 0.035, attack: 0.02, delay: 0.62 },
    ],
    noises: [
      { filter: 'bandpass', freq: 1600, q: 0.7, dur: 0.8, gain: 0.05, attack: 0.1, delay: 0.62 },
      { filter: 'highpass', freq: 3000, dur: 0.5, gain: 0.03, attack: 0.1, delay: 0.66 },
    ],
  },
  defeat_drone: {
    tones: [
      { wave: 'sawtooth', freq: 65.41, toFreq: 55, dur: 1.8, gain: 0.11, attack: 0.2, filterHz: 380 },
      { wave: 'sawtooth', freq: 98, toFreq: 82.41, dur: 1.6, gain: 0.06, attack: 0.22, delay: 0.25, filterHz: 420 },
      { wave: 'sine', freq: 41.2, toFreq: 36.71, dur: 2.0, gain: 0.13, attack: 0.25 },
      { wave: 'triangle', freq: 130.81, toFreq: 110, dur: 1.3, gain: 0.04, attack: 0.25, delay: 0.5, filterHz: 500 },
    ],
    noises: [
      { filter: 'lowpass', freq: 240, toFreq: 110, q: 0.6, dur: 1.7, gain: 0.08, attack: 0.3, delay: 0.1 },
      { filter: 'bandpass', freq: 300, toFreq: 160, q: 1, dur: 1.5, gain: 0.05, attack: 0.3, delay: 0.4 },
    ],
  },
  brazier_swell: {
    tones: [
      { wave: 'sine', freq: 58, toFreq: 86, dur: 0.85, gain: 0.06, attack: 0.2 },
      { wave: 'sawtooth', freq: 86, toFreq: 60, dur: 0.7, gain: 0.035, attack: 0.2, delay: 0.1, filterHz: 500 },
    ],
    noises: [
      { filter: 'lowpass', freq: 420, toFreq: 1500, q: 0.8, dur: 0.9, gain: 0.2, attack: 0.28 },
      { filter: 'bandpass', freq: 1100, toFreq: 1900, q: 1.0, dur: 0.8, gain: 0.08, attack: 0.25, delay: 0.08 },
      { filter: 'bandpass', freq: 2800, q: 2.2, dur: 0.06, gain: 0.07, delay: 0.22 },
      { filter: 'bandpass', freq: 3300, q: 2.2, dur: 0.05, gain: 0.055, delay: 0.4 },
      { filter: 'bandpass', freq: 2500, q: 2, dur: 0.05, gain: 0.045, delay: 0.58 },
      { filter: 'lowpass', freq: 300, dur: 0.6, gain: 0.07, attack: 0.2, delay: 0.2 },
    ],
  },
  move_step: {
    tones: [{ wave: 'sine', freq: 95, toFreq: 60, dur: 0.06, gain: 0.035 }],
    noises: [
      // Heel into sand, then the grains shearing as the toe pushes off.
      { filter: 'lowpass', freq: 480, toFreq: 240, dur: 0.07, gain: 0.07, attack: 0.006 },
      { filter: 'bandpass', freq: 1500, toFreq: 2300, q: 0.8, dur: 0.06, gain: 0.026, delay: 0.012, attack: 0.015 },
      { filter: 'bandpass', freq: 2700, toFreq: 1700, q: 0.7, dur: 0.09, gain: 0.02, delay: 0.07, attack: 0.03 },
    ],
  },
  heal_glow: {
    tones: [
      { wave: 'sine', freq: 523.25, toFreq: 783.99, dur: 0.4, gain: 0.05, attack: 0.06 },
      { wave: 'sine', freq: 783.99, toFreq: 1046.5, dur: 0.4, gain: 0.04, attack: 0.06, delay: 0.12 },
      { wave: 'triangle', freq: 1046.5, toFreq: 1318.5, dur: 0.35, gain: 0.025, attack: 0.05, delay: 0.2 },
      { wave: 'sine', freq: 261.63, dur: 0.55, gain: 0.04, attack: 0.08 },
    ],
    noises: [{ filter: 'highpass', freq: 5200, dur: 0.45, gain: 0.035, attack: 0.12, delay: 0.05 }],
  },
  buff_chime: {
    tones: [
      { wave: 'triangle', freq: 392, dur: 0.32, gain: 0.055 },
      { wave: 'triangle', freq: 523.25, dur: 0.32, gain: 0.055, delay: 0.09 },
      { wave: 'triangle', freq: 659.25, dur: 0.36, gain: 0.06, delay: 0.18 },
      { wave: 'sine', freq: 783.99, dur: 0.5, gain: 0.04, delay: 0.27 },
      { wave: 'sine', freq: 196, dur: 0.5, gain: 0.05 },
    ],
    noises: [
      { filter: 'highpass', freq: 4200, dur: 0.35, gain: 0.03, attack: 0.05, delay: 0.08 },
      { filter: 'bandpass', freq: 1300, q: 1.5, dur: 0.3, gain: 0.05, delay: 0.1 },
    ],
  },
  stun_ring: {
    tones: [
      { wave: 'sine', freq: 1480, toFreq: 900, dur: 0.3, gain: 0.045 },
      { wave: 'sine', freq: 1860, toFreq: 1270, dur: 0.36, gain: 0.035, delay: 0.06 },
      { wave: 'square', freq: 2200, toFreq: 1700, dur: 0.1, gain: 0.018, delay: 0.02 },
      { wave: 'triangle', freq: 740, toFreq: 520, dur: 0.3, gain: 0.035, delay: 0.12 },
    ],
    noises: [
      { filter: 'highpass', freq: 4200, dur: 0.14, gain: 0.05, attack: 0.005 },
      { filter: 'bandpass', freq: 2800, q: 2.5, dur: 0.25, gain: 0.04, delay: 0.08 },
    ],
  },
  expose_sting: {
    tones: [
      { wave: 'sawtooth', freq: 320, toFreq: 660, dur: 0.16, gain: 0.055, filterHz: 1800 },
      { wave: 'square', freq: 660, toFreq: 330, dur: 0.2, gain: 0.04, delay: 0.14, filterHz: 1800 },
      { wave: 'sine', freq: 990, toFreq: 1320, dur: 0.2, gain: 0.03, delay: 0.28 },
    ],
    noises: [
      { filter: 'bandpass', freq: 2000, toFreq: 3600, q: 2.2, dur: 0.16, gain: 0.07, delay: 0.02 },
      { filter: 'highpass', freq: 4800, dur: 0.1, gain: 0.035, delay: 0.28 },
    ],
  },
  overwatch_ping: {
    tones: [
      { wave: 'sine', freq: 880, dur: 0.12, gain: 0.05 },
      { wave: 'sine', freq: 1318.5, dur: 0.16, gain: 0.04, delay: 0.09 },
      { wave: 'triangle', freq: 440, dur: 0.2, gain: 0.03, delay: 0.09 },
    ],
    noises: [{ filter: 'bandpass', freq: 2200, q: 3, dur: 0.1, gain: 0.04, attack: 0.003 }],
  },
  // -------------------------------------------------------------------------
  // Wave 96 — W2-AUDIO-16: the finisher score. Each cue is one beat of the
  // wind-up → contact → hush → fall → cadence line; voices stay ≤ 0.4 gain
  // and are bounded by their duration. Do not add layers without re-doing the
  // voice-budget sum in arenaFinisher.test.ts.
  // -------------------------------------------------------------------------
  swing_riser: {
    tones: [{ wave: 'sine', freq: 180, toFreq: 420, dur: 0.3, gain: 0.03, attack: 0.18 }],
    noises: [
      { filter: 'bandpass', freq: 260, toFreq: 2400, q: 1.1, dur: 0.34, gain: 0.16, attack: 0.24 },
      { filter: 'highpass', freq: 1400, dur: 0.26, gain: 0.05, delay: 0.08, attack: 0.16 },
    ],
  },
  crowd_apex: {
    tones: [{ wave: 'triangle', freq: 220, toFreq: 330, dur: 0.3, gain: 0.03, attack: 0.06 }],
    noises: [
      { filter: 'bandpass', freq: 800, toFreq: 1700, q: 1, dur: 0.42, gain: 0.17, attack: 0.12 },
      { filter: 'bandpass', freq: 520, toFreq: 900, q: 0.8, dur: 0.34, gain: 0.12, delay: 0.04, attack: 0.1 },
      { filter: 'highpass', freq: 2100, dur: 0.5, gain: 0.05, delay: 0.18, attack: 0.1 },
      { filter: 'lowpass', freq: 180, dur: 0.8, gain: 0.08, delay: 0.22, attack: 0.05 },
    ],
  },
  crowd_hush: {
    // W2-AUDIO-16 acceptance #4 pins the first oscillator of
    // playArenaCue('crowd_hush', { delayMs: 240 }) at ctx.currentTime + 0.245,
    // so this tone carries no intra-cue delay (the noise layers keep theirs).
    tones: [{ wave: 'sine', freq: 58, toFreq: 41, dur: 0.55, gain: 0.05, attack: 0.2 }],
    noises: [
      { filter: 'bandpass', freq: 520, toFreq: 110, q: 0.9, dur: 0.6, gain: 0.07, delay: 0.02, attack: 0.22 },
      { filter: 'lowpass', freq: 240, toFreq: 90, dur: 0.5, gain: 0.05, attack: 0.16 },
    ],
  },
  body_fall: {
    tones: [
      { wave: 'sine', freq: 76, toFreq: 36, dur: 0.32, gain: 0.2, attack: 0.006 },
      { wave: 'triangle', freq: 128, toFreq: 62, dur: 0.22, gain: 0.09, delay: 0.012, attack: 0.004 },
    ],
    noises: [
      { filter: 'lowpass', freq: 420, toFreq: 130, q: 0.7, dur: 0.28, gain: 0.26, attack: 0.006 },
      { filter: 'bandpass', freq: 1500, q: 1.8, dur: 0.18, gain: 0.055, delay: 0.05, attack: 0.02 },
    ],
  },
  armor_clatter: {
    tones: [{ wave: 'triangle', freq: 760, toFreq: 520, dur: 0.07, gain: 0.045, delay: 0.02 }],
    noises: [
      { filter: 'bandpass', freq: 2100, q: 2.6, dur: 0.07, gain: 0.08, delay: 0.03 },
      { filter: 'bandpass', freq: 1600, q: 2.2, dur: 0.06, gain: 0.06, delay: 0.11 },
      { filter: 'bandpass', freq: 2700, q: 3, dur: 0.05, gain: 0.04, delay: 0.19 },
    ],
  },
  brass_sting: {
    tones: [
      { wave: 'sawtooth', freq: 73.42, dur: 1.25, gain: 0.11, attack: 0.06, filterHz: 520 },
      { wave: 'sawtooth', freq: 146.83, dur: 1.18, gain: 0.07, delay: 0.04, attack: 0.05, filterHz: 900 },
      { wave: 'sawtooth', freq: 220, dur: 1.05, gain: 0.06, delay: 0.1, attack: 0.06, filterHz: 1400 },
      { wave: 'sawtooth', freq: 293.66, dur: 0.85, gain: 0.045, delay: 0.18, attack: 0.08, filterHz: 1800 },
      { wave: 'triangle', freq: 36.71, dur: 1.2, gain: 0.07, attack: 0.08 },
    ],
    noises: [{ filter: 'lowpass', freq: 280, toFreq: 150, q: 0.6, dur: 1.1, gain: 0.06, delay: 0.04, attack: 0.1 }],
  },
  humiliation_razz: {
    tones: [
      { wave: 'sawtooth', freq: 311.13, toFreq: 277.18, dur: 0.16, gain: 0.09, filterHz: 800 },
      { wave: 'sawtooth', freq: 277.18, toFreq: 233.08, dur: 0.18, gain: 0.09, delay: 0.2, filterHz: 800 },
      { wave: 'sawtooth', freq: 233.08, toFreq: 155.56, dur: 0.62, gain: 0.1, delay: 0.4, filterHz: 700 },
      { wave: 'triangle', freq: 155.56, toFreq: 130.81, dur: 0.55, gain: 0.07, delay: 0.44 },
      { wave: 'sine', freq: 880, toFreq: 1760, dur: 0.18, gain: 0.04 },
    ],
    noises: [{ filter: 'lowpass', freq: 600, toFreq: 200, dur: 0.5, gain: 0.05, delay: 0.42 }],
  },
  chicken_honk: {
    tones: [
      { wave: 'sawtooth', freq: 330, toFreq: 190, dur: 0.14, gain: 0.1, filterHz: 900 },
      { wave: 'sawtooth', freq: 190, toFreq: 360, dur: 0.12, gain: 0.08, delay: 0.14 },
    ],
    noises: [{ filter: 'bandpass', freq: 900, q: 2, dur: 0.1, gain: 0.06, delay: 0.26 }],
  },
  pacifier_squeak: {
    tones: [
      { wave: 'sine', freq: 1250, toFreq: 1680, dur: 0.1, gain: 0.06 },
      { wave: 'sine', freq: 1680, toFreq: 980, dur: 0.12, gain: 0.05, delay: 0.1 },
    ],
  },
  pram_creak: {
    tones: [
      { wave: 'triangle', freq: 420, toFreq: 470, dur: 0.12, gain: 0.05 },
      { wave: 'triangle', freq: 440, toFreq: 500, dur: 0.12, gain: 0.045, delay: 0.15 },
      { wave: 'triangle', freq: 400, toFreq: 450, dur: 0.16, gain: 0.04, delay: 0.3 },
    ],
  },
  jester_bells: {
    tones: [
      { wave: 'sine', freq: 1318.51, dur: 0.22, gain: 0.05 },
      { wave: 'sine', freq: 1567.98, dur: 0.2, gain: 0.045, delay: 0.1 },
      { wave: 'sine', freq: 2093, dur: 0.24, gain: 0.035, delay: 0.2 },
    ],
    noises: [{ filter: 'highpass', freq: 5200, dur: 0.1, gain: 0.03, delay: 0.02 }],
  },
  raspberry_rasp: {
    noises: [
      { filter: 'bandpass', freq: 240, toFreq: 150, q: 2.4, dur: 0.12, gain: 0.16 },
      { filter: 'lowpass', freq: 380, dur: 0.1, gain: 0.12, delay: 0.13 },
      { filter: 'bandpass', freq: 180, q: 2, dur: 0.14, gain: 0.13, delay: 0.24 },
    ],
  },

  // -------------------------------------------------------------------------
  // Wave 2 — actor voices. Each of the four actors gets its own attack / hit /
  // block / last-breath timbre, the lion an arena-filling roar, the hound a
  // two-stage snarl + jaw snap, and hero / imperator their own brass motifs.
  // -------------------------------------------------------------------------
  hero_attack: {
    tones: [
      { wave: 'triangle', freq: 523.25, toFreq: 261.63, dur: 0.16, gain: 0.06 },
      { wave: 'sine', freq: 110, toFreq: 70, dur: 0.2, gain: 0.09, delay: 0.01 },
    ],
    noises: [
      { filter: 'bandpass', freq: 700, toFreq: 2600, q: 1.2, dur: 0.17, gain: 0.2, attack: 0.04 },
      { filter: 'highpass', freq: 4200, dur: 0.07, gain: 0.07, delay: 0.03 },
    ],
  },
  hero_hit: {
    tones: [
      { wave: 'sawtooth', freq: 210, toFreq: 120, dur: 0.16, gain: 0.1, filterHz: 900 },
      { wave: 'sine', freq: 95, toFreq: 60, dur: 0.24, gain: 0.14, delay: 0.02 },
    ],
    noises: [
      { filter: 'bandpass', freq: 440, toFreq: 180, q: 1, dur: 0.2, gain: 0.18 },
      { filter: 'lowpass', freq: 800, toFreq: 300, dur: 0.16, gain: 0.12, delay: 0.05 },
    ],
  },
  hero_block: {
    tones: [
      { wave: 'triangle', freq: 920, toFreq: 1400, dur: 0.12, gain: 0.05 },
      { wave: 'sine', freq: 220, dur: 0.2, gain: 0.08 },
    ],
    noises: [
      { filter: 'bandpass', freq: 2400, q: 2.5, dur: 0.14, gain: 0.16 },
      { filter: 'highpass', freq: 5200, dur: 0.06, gain: 0.08, delay: 0.02 },
      { filter: 'lowpass', freq: 420, toFreq: 120, dur: 0.22, gain: 0.14, delay: 0.04 },
    ],
  },
  hero_last_breath: {
    tones: [
      { wave: 'sine', freq: 196, toFreq: 146.83, dur: 0.92, gain: 0.1, attack: 0.08 },
      { wave: 'triangle', freq: 392, toFreq: 293.66, dur: 0.6, gain: 0.045, delay: 0.04, attack: 0.06 },
      { wave: 'sine', freq: 146.83, toFreq: 98, dur: 1.15, gain: 0.09, delay: 0.5, attack: 0.14 },
      { wave: 'sawtooth', freq: 73.42, toFreq: 55, dur: 0.9, gain: 0.05, delay: 0.55, attack: 0.12, filterHz: 420 },
    ],
    noises: [
      { filter: 'bandpass', freq: 620, toFreq: 320, q: 1.4, dur: 1.1, gain: 0.13, attack: 0.12 },
      { filter: 'lowpass', freq: 300, toFreq: 150, dur: 0.9, gain: 0.1, delay: 0.35, attack: 0.1 },
    ],
  },
  imperator_attack: {
    tones: [
      { wave: 'sawtooth', freq: 98, toFreq: 62, dur: 0.3, gain: 0.14, filterHz: 600 },
      { wave: 'sawtooth', freq: 196, toFreq: 124, dur: 0.22, gain: 0.06, delay: 0.02, filterHz: 950 },
      { wave: 'sine', freq: 55, toFreq: 38, dur: 0.32, gain: 0.16 },
    ],
    noises: [
      { filter: 'lowpass', freq: 900, toFreq: 300, dur: 0.2, gain: 0.12 },
      { filter: 'bandpass', freq: 1800, toFreq: 700, q: 1.4, dur: 0.14, gain: 0.08, delay: 0.08 },
    ],
  },
  imperator_hit: {
    tones: [
      { wave: 'sawtooth', freq: 140, toFreq: 90, dur: 0.25, gain: 0.12, filterHz: 700 },
      { wave: 'sine', freq: 70, toFreq: 46, dur: 0.3, gain: 0.16 },
    ],
    noises: [
      { filter: 'bandpass', freq: 320, toFreq: 140, q: 0.9, dur: 0.28, gain: 0.2 },
      { filter: 'lowpass', freq: 1000, dur: 0.1, gain: 0.09, delay: 0.1 },
    ],
  },
  imperator_block: {
    tones: [
      { wave: 'sawtooth', freq: 155.56, dur: 0.3, gain: 0.1, filterHz: 520 },
      { wave: 'triangle', freq: 466.16, dur: 0.24, gain: 0.05, delay: 0.01 },
      { wave: 'sine', freq: 311.13, dur: 0.26, gain: 0.05, delay: 0.02 },
    ],
    noises: [
      { filter: 'bandpass', freq: 1250, q: 3, dur: 0.3, gain: 0.16 },
      { filter: 'highpass', freq: 3800, dur: 0.08, gain: 0.08, delay: 0.01 },
      { filter: 'lowpass', freq: 260, toFreq: 120, dur: 0.25, gain: 0.12, delay: 0.05 },
    ],
  },
  imperator_last_breath: {
    tones: [
      { wave: 'sawtooth', freq: 82.41, toFreq: 41.2, dur: 1.5, gain: 0.13, attack: 0.05, filterHz: 420 },
      { wave: 'sawtooth', freq: 123.47, toFreq: 61.74, dur: 1.3, gain: 0.08, delay: 0.12, attack: 0.06, filterHz: 600 },
      { wave: 'sine', freq: 41.2, toFreq: 32.7, dur: 1.6, gain: 0.12, delay: 0.2, attack: 0.1 },
    ],
    noises: [
      { filter: 'bandpass', freq: 260, toFreq: 110, q: 1.2, dur: 1.2, gain: 0.12, attack: 0.15 },
      { filter: 'lowpass', freq: 240, toFreq: 90, dur: 1.5, gain: 0.1, delay: 0.3, attack: 0.1 },
    ],
  },
  lion_attack: {
    tones: [
      { wave: 'sawtooth', freq: 140, toFreq: 70, dur: 0.24, gain: 0.12, filterHz: 520 },
      { wave: 'triangle', freq: 320, toFreq: 180, dur: 0.18, gain: 0.05, delay: 0.02 },
    ],
    noises: [
      { filter: 'bandpass', freq: 520, toFreq: 220, q: 1.1, dur: 0.26, gain: 0.2 },
      { filter: 'highpass', freq: 3000, dur: 0.14, gain: 0.12 },
      { filter: 'lowpass', freq: 700, toFreq: 250, dur: 0.2, gain: 0.12, delay: 0.06 },
    ],
  },
  lion_hit: {
    tones: [
      { wave: 'sawtooth', freq: 380, toFreq: 210, dur: 0.22, gain: 0.1, filterHz: 950 },
      { wave: 'square', freq: 190, toFreq: 120, dur: 0.26, gain: 0.07, delay: 0.03, filterHz: 800 },
    ],
    noises: [
      { filter: 'bandpass', freq: 1100, toFreq: 600, q: 1.6, dur: 0.3, gain: 0.16 },
      { filter: 'lowpass', freq: 600, dur: 0.22, gain: 0.1 },
    ],
  },
  lion_block: {
    tones: [
      { wave: 'sawtooth', freq: 180, toFreq: 110, dur: 0.3, gain: 0.11, filterHz: 600 },
      { wave: 'square', freq: 90, toFreq: 70, dur: 0.34, gain: 0.08, filterHz: 450 },
    ],
    noises: [
      { filter: 'bandpass', freq: 480, toFreq: 300, q: 1.3, dur: 0.3, gain: 0.16, attack: 0.05 },
      { filter: 'lowpass', freq: 360, toFreq: 160, dur: 0.3, gain: 0.12, delay: 0.08 },
      { filter: 'highpass', freq: 2500, dur: 0.08, gain: 0.07, delay: 0.02 },
    ],
  },
  lion_last_breath: {
    tones: [
      { wave: 'sawtooth', freq: 96, toFreq: 58, dur: 1.4, gain: 0.13, attack: 0.1, filterHz: 420 },
      { wave: 'sawtooth', freq: 147, toFreq: 86, dur: 1.2, gain: 0.07, delay: 0.2, attack: 0.08, filterHz: 600 },
      { wave: 'sine', freq: 52, toFreq: 36, dur: 1.5, gain: 0.12, delay: 0.15, attack: 0.1 },
    ],
    noises: [
      { filter: 'bandpass', freq: 360, toFreq: 180, q: 1.2, dur: 1.5, gain: 0.16, attack: 0.18 },
      { filter: 'lowpass', freq: 300, toFreq: 140, dur: 1.2, gain: 0.1, delay: 0.3 },
    ],
  },
  lion_roar: {
    tones: [
      { wave: 'sawtooth', freq: 96, toFreq: 66, dur: 1.7, gain: 0.13, attack: 0.12, filterHz: 620 },
      { wave: 'sawtooth', freq: 144, toFreq: 96, dur: 1.5, gain: 0.09, delay: 0.15, attack: 0.1, filterHz: 950 },
      { wave: 'square', freq: 110, toFreq: 74, dur: 1.4, gain: 0.06, delay: 0.1, attack: 0.12, filterHz: 720 },
      { wave: 'sine', freq: 48, toFreq: 34, dur: 1.8, gain: 0.14, delay: 0.05, attack: 0.12 },
      { wave: 'triangle', freq: 210, toFreq: 148, dur: 0.5, gain: 0.05, delay: 0.02, attack: 0.05 },
      { wave: 'sawtooth', freq: 62, toFreq: 44, dur: 1.9, gain: 0.1, delay: 0.25, attack: 0.15, filterHz: 400 },
    ],
    noises: [
      { filter: 'bandpass', freq: 380, toFreq: 260, q: 0.8, dur: 1.6, gain: 0.24, attack: 0.16 },
      { filter: 'bandpass', freq: 820, toFreq: 520, q: 1.4, dur: 1.2, gain: 0.14, delay: 0.2, attack: 0.14 },
      { filter: 'lowpass', freq: 520, toFreq: 200, dur: 1.5, gain: 0.16, delay: 0.3 },
      { filter: 'highpass', freq: 2600, dur: 0.5, gain: 0.06, delay: 0.1, attack: 0.12 },
    ],
  },
  hound_attack: {
    tones: [
      { wave: 'sawtooth', freq: 260, toFreq: 150, dur: 0.16, gain: 0.1, filterHz: 1100 },
      { wave: 'square', freq: 180, toFreq: 110, dur: 0.14, gain: 0.06, delay: 0.02, filterHz: 900 },
    ],
    noises: [
      { filter: 'bandpass', freq: 900, toFreq: 500, q: 1.6, dur: 0.16, gain: 0.16 },
      { filter: 'lowpass', freq: 400, toFreq: 180, dur: 0.14, gain: 0.1, delay: 0.03 },
    ],
  },
  hound_hit: {
    tones: [
      { wave: 'triangle', freq: 760, toFreq: 420, dur: 0.16, gain: 0.09 },
      { wave: 'sawtooth', freq: 380, toFreq: 240, dur: 0.18, gain: 0.08, delay: 0.02, filterHz: 1400 },
    ],
    noises: [
      { filter: 'bandpass', freq: 1500, toFreq: 900, q: 2, dur: 0.14, gain: 0.12 },
      { filter: 'lowpass', freq: 500, dur: 0.14, gain: 0.08 },
    ],
  },
  hound_block: {
    tones: [{ wave: 'sawtooth', freq: 320, toFreq: 220, dur: 0.12, gain: 0.08, filterHz: 1300 }],
    noises: [
      { filter: 'bandpass', freq: 1400, q: 2.2, dur: 0.1, gain: 0.15 },
      { filter: 'lowpass', freq: 600, toFreq: 300, dur: 0.16, gain: 0.1, delay: 0.03 },
      { filter: 'highpass', freq: 3200, dur: 0.06, gain: 0.06, delay: 0.01 },
    ],
  },
  hound_last_breath: {
    tones: [
      { wave: 'triangle', freq: 520, toFreq: 240, dur: 0.6, gain: 0.07, attack: 0.05 },
      { wave: 'sine', freq: 390, toFreq: 210, dur: 0.7, gain: 0.06, delay: 0.15 },
      { wave: 'sawtooth', freq: 180, toFreq: 90, dur: 1, gain: 0.08, attack: 0.08, filterHz: 480 },
    ],
    noises: [
      { filter: 'bandpass', freq: 700, toFreq: 340, q: 1.5, dur: 0.9, gain: 0.1, attack: 0.1 },
      { filter: 'lowpass', freq: 300, toFreq: 140, dur: 0.8, gain: 0.08, delay: 0.2 },
    ],
  },
  hound_snarl: {
    tones: [
      { wave: 'sawtooth', freq: 170, toFreq: 210, dur: 0.38, gain: 0.1, attack: 0.04, filterHz: 900 },
      { wave: 'sawtooth', freq: 210, toFreq: 140, dur: 0.3, gain: 0.09, delay: 0.3, filterHz: 820 },
      { wave: 'square', freq: 85, dur: 0.28, gain: 0.06, delay: 0.02, filterHz: 500 },
    ],
    noises: [
      { filter: 'bandpass', freq: 540, q: 1.5, dur: 0.34, gain: 0.18, attack: 0.05 },
      { filter: 'bandpass', freq: 1300, toFreq: 850, q: 2, dur: 0.26, gain: 0.12, delay: 0.3 },
      { filter: 'lowpass', freq: 480, toFreq: 260, dur: 0.5, gain: 0.1 },
    ],
  },
  hound_bite: {
    tones: [
      { wave: 'sawtooth', freq: 280, toFreq: 110, dur: 0.1, gain: 0.1, filterHz: 1300 },
      { wave: 'square', freq: 140, toFreq: 70, dur: 0.12, gain: 0.07, delay: 0.02, filterHz: 800 },
    ],
    noises: [
      { filter: 'highpass', freq: 2600, dur: 0.05, gain: 0.14 },
      { filter: 'bandpass', freq: 1200, toFreq: 420, q: 1.2, dur: 0.18, gain: 0.2, delay: 0.04 },
      { filter: 'lowpass', freq: 560, toFreq: 180, dur: 0.2, gain: 0.16, delay: 0.06 },
    ],
  },
  // Hero motif — "Sovereign's Rise": E4 G4 A4 E5 over a low E pedal (E minor lift).
  hero_motif: {
    tones: [
      { wave: 'sawtooth', freq: 329.63, dur: 0.36, gain: 0.085, attack: 0.025, filterHz: 1500 },
      { wave: 'triangle', freq: 164.81, dur: 0.36, gain: 0.05, attack: 0.02 },
      { wave: 'sawtooth', freq: 392, dur: 0.36, gain: 0.085, delay: 0.38, attack: 0.025, filterHz: 1600 },
      { wave: 'triangle', freq: 196, dur: 0.36, gain: 0.05, delay: 0.38, attack: 0.02 },
      { wave: 'sawtooth', freq: 440, dur: 0.42, gain: 0.09, delay: 0.78, attack: 0.025, filterHz: 1800 },
      { wave: 'triangle', freq: 220, dur: 0.42, gain: 0.05, delay: 0.78, attack: 0.02 },
      { wave: 'sawtooth', freq: 659.25, dur: 0.92, gain: 0.085, delay: 1.24, attack: 0.03, filterHz: 2200 },
      { wave: 'triangle', freq: 329.63, dur: 0.92, gain: 0.055, delay: 1.24, attack: 0.03 },
      { wave: 'sine', freq: 82.41, dur: 2.1, gain: 0.12, attack: 0.08 },
      { wave: 'sine', freq: 1318.51, dur: 0.7, gain: 0.025, delay: 1.26, attack: 0.01 },
    ],
    noises: [
      { filter: 'lowpass', freq: 420, toFreq: 180, dur: 0.7, gain: 0.07, delay: 1.26, attack: 0.06 },
      { filter: 'bandpass', freq: 2400, q: 1.2, dur: 0.25, gain: 0.04, attack: 0.25 },
    ],
  },
  // Imperator motif — "Iron Decree": E3 F3 E3 B2 E2 (Phrygian half-step + falling fifth).
  imperator_motif: {
    tones: [
      { wave: 'sawtooth', freq: 164.81, dur: 0.3, gain: 0.095, attack: 0.03, filterHz: 900 },
      { wave: 'square', freq: 164.81, dur: 0.3, gain: 0.035, attack: 0.03, filterHz: 800 },
      { wave: 'sawtooth', freq: 174.61, dur: 0.3, gain: 0.095, delay: 0.34, attack: 0.025, filterHz: 1000 },
      { wave: 'triangle', freq: 349.23, dur: 0.28, gain: 0.03, delay: 0.35, attack: 0.02 },
      { wave: 'sawtooth', freq: 164.81, dur: 0.5, gain: 0.1, delay: 0.66, attack: 0.025, filterHz: 900 },
      { wave: 'sawtooth', freq: 123.47, dur: 0.42, gain: 0.095, delay: 1.2, attack: 0.025, filterHz: 820 },
      { wave: 'sawtooth', freq: 82.41, dur: 1.05, gain: 0.13, delay: 1.62, attack: 0.04, filterHz: 560 },
      { wave: 'square', freq: 41.2, dur: 1.05, gain: 0.07, delay: 1.62, attack: 0.05, filterHz: 300 },
      { wave: 'sine', freq: 41.2, dur: 1.2, gain: 0.08, delay: 1.6, attack: 0.08 },
    ],
    noises: [
      { filter: 'lowpass', freq: 380, toFreq: 120, dur: 0.8, gain: 0.07, delay: 1.6, attack: 0.05 },
      { filter: 'bandpass', freq: 1100, q: 1.8, dur: 0.2, gain: 0.05, delay: 0.66, attack: 0.02 },
    ],
  },
};

const CATALOG_BY_ID: ReadonlyMap<string, ArenaSfxCueDefinition> = new Map(
  ARENA_SFX_CUES.map((definition) => [definition.id as string, definition] as const),
);

/** Priority cues keep playing even when ordinary FX are over the cue budget. */
const PRIORITY_CUES: ReadonlySet<ArenaSfxCue> = new Set<ArenaSfxCue>([
  'combo_boom',
  'knockout_drum',
  'war_horn',
  'victory_fanfare',
  'defeat_drone',
  'crowd_cheer',
  'crowd_gasp',
  'coin_win',
  'coin_lose',
  'intervention_dose',
  'intervention_sabotage',
  'intervention_unleash',
  'intervention_rally',
  'beast_roar',
  // Wave 96 — W2-AUDIO-16: the finisher score may use the priority headroom
  // so a loud run-in cannot budget-drop the strike, hush, fall or sting.
  'swing_riser',
  'crowd_apex',
  'crowd_hush',
  'body_fall',
  'armor_clatter',
  'brass_sting',
  'humiliation_razz',
  'impact_flesh',
  'blade_clash',
  'poleaxe_cleave',
  'trident_thrust',
  'swing_heavy',
  'beast_bite',
  'knockout_drum',
  'cast_chime',
  'brazier_swell',
  'crowd_laugh',
  // Wave 2 — actor roars, jaw snaps, leitmotifs and every actor's last breath
  // may claim the priority headroom so a crowded tick cannot drop them.
  'lion_roar',
  'hound_snarl',
  'hound_bite',
  'hero_motif',
  'imperator_motif',
  'hero_last_breath',
  'imperator_last_breath',
  'lion_last_breath',
  'hound_last_breath',
]);

const CUE_MIN_GAP_MS: Partial<Record<ArenaSfxCue, number>> = {
  crowd_cheer: 650,
  crowd_gasp: 550,
  crowd_boo: 900,
  crowd_murmur: 900,
  crowd_laugh: 550,
  combo_boom: 80,
  knockout_drum: 90,
  war_horn: 300,
  victory_fanfare: 500,
  defeat_drone: 500,
  coin_stake: 55,
  coin_win: 90,
  coin_lose: 90,
  move_step: 90,
  // Wave 2 — actor voices: motifs and roars cannot restack, snarls stay snappy.
  hero_motif: 1200,
  imperator_motif: 1400,
  lion_roar: 900,
  hound_snarl: 150,
  hound_bite: 80,
  hero_last_breath: 200,
  imperator_last_breath: 200,
  lion_last_breath: 200,
  hound_last_breath: 200,
};

/**
 * Random pitch spread (± fraction) per physical cue, so repeated blows and
 * footfalls never sound stamped. Tuned cues (chimes, horns, coins) stay exact.
 */
const CUE_PITCH_SPREAD: Partial<Record<ArenaSfxCue, number>> = {
  swing_light: 0.09,
  swing_heavy: 0.07,
  trident_thrust: 0.06,
  poleaxe_cleave: 0.06,
  blade_clash: 0.07,
  shield_block: 0.06,
  impact_flesh: 0.1,
  impact_armor: 0.08,
  beast_claw: 0.08,
  beast_bite: 0.08,
  beast_roar: 0.06,
  projectile_bolt: 0.05,
  body_fall: 0.06,
  armor_clatter: 0.1,
  move_step: 0.15,
  hero_attack: 0.05,
  hero_hit: 0.07,
  hero_block: 0.06,
  imperator_attack: 0.04,
  imperator_hit: 0.06,
  imperator_block: 0.05,
  lion_attack: 0.08,
  lion_hit: 0.09,
  lion_block: 0.08,
  lion_roar: 0.04,
  hound_attack: 0.1,
  hound_hit: 0.1,
  hound_block: 0.09,
  hound_snarl: 0.06,
  hound_bite: 0.08,
};

/**
 * Score duck (level 0..1, hold ms, release ms) for the big arena beats. The
 * shared audioEngine broadcasts the request; musicEngine lowers its master
 * and self-restores. Only cues that actually get scheduled duck the score.
 */
const CUE_MUSIC_DUCK: Partial<Record<ArenaSfxCue, readonly [number, number, number]>> = {
  war_horn: [0.32, 1100, 700],
  victory_fanfare: [0.3, 1300, 800],
  defeat_drone: [0.35, 1400, 900],
  crowd_cheer: [0.55, 850, 600],
  crowd_gasp: [0.5, 500, 500],
  crowd_boo: [0.5, 900, 600],
  crowd_murmur: [0.62, 800, 600],
  crowd_laugh: [0.55, 500, 450],
  brass_sting: [0.4, 1000, 500],
  crowd_apex: [0.55, 600, 400],
  humiliation_razz: [0.5, 700, 400],
  // Wave 2 — the lion's roar and the two leitmotifs take the score down a step
  // so the motif reads as music, then the adaptive bed swells back in.
  lion_roar: [0.5, 1500, 700],
  hero_motif: [0.42, 2500, 1000],
  imperator_motif: [0.38, 2600, 1100],
};

// ---------------------------------------------------------------------------
// Pure mapping helpers (never touch Web Audio, never throw)
// ---------------------------------------------------------------------------

/**
 * Wave 2 — the four voiced actors of the arena show. The hero / imperator
 * voices are melodic and brass-led; the lion and hound are animal voices.
 */
export type ArenaActorVoice = 'hero' | 'imperator' | 'lion' | 'hound';

export interface ArenaActorVoiceCues {
  readonly attack: ArenaSfxCue;
  readonly hit: ArenaSfxCue;
  readonly block: ArenaSfxCue;
  readonly lastBreath: ArenaSfxCue;
}

/** One voice palette per actor: attack / hit / block / last breath. */
export const ARENA_ACTOR_VOICE_CUES: Readonly<Record<ArenaActorVoice, ArenaActorVoiceCues>> = {
  hero: { attack: 'hero_attack', hit: 'hero_hit', block: 'hero_block', lastBreath: 'hero_last_breath' },
  imperator: {
    attack: 'imperator_attack',
    hit: 'imperator_hit',
    block: 'imperator_block',
    lastBreath: 'imperator_last_breath',
  },
  lion: { attack: 'lion_attack', hit: 'lion_hit', block: 'lion_block', lastBreath: 'lion_last_breath' },
  hound: { attack: 'hound_attack', hit: 'hound_hit', block: 'hound_block', lastBreath: 'hound_last_breath' },
};

/**
 * Pure actor-voice token resolver. Accepts the short voice names plus the
 * common aliases ('player' / 'sovereign' → hero, 'wolf' → hound), is case and
 * separator insensitive and never throws on corrupt input.
 */
export function arenaActorVoiceFor(value: unknown): ArenaActorVoice | null {
  if (typeof value !== 'string') return null;
  const token = normalizeKindToken(value);
  if (!token) return null;
  const bare = token.replace(/^_+|_+$/g, '');
  if (bare === 'hero' || bare === 'player' || bare === 'sovereign' || bare === 'player_hero') return 'hero';
  if (bare === 'imperator' || bare === 'emperor' || bare === 'imperial') return 'imperator';
  if (bare.includes('lion') || bare.includes('panther')) return 'lion';
  if (bare.includes('hound') || bare.includes('wolf') || bare.includes('jackal') || bare.includes('canis')) {
    return 'hound';
  }
  return null;
}

/**
 * Derive the actor voice from a CombatUnit (or ArenaActor) shape. Only the
 * hero's own unit ('hero' id / sovereign archetype) gets the hero voice —
 * every other human stays on the generic cue palette.
 */
export function arenaActorVoiceForUnit(unit: unknown): ArenaActorVoice | null {
  try {
    if (typeof unit === 'string') return arenaActorVoiceFor(unit);
    if (!unit || typeof unit !== 'object') return null;
    const source = unit as Record<string, unknown>;
    const id = typeof source.id === 'string' ? source.id.toLowerCase() : '';
    if (id === 'hero') return 'hero';
    if (source.faction === 'player' && source.visualArchetype === 'sovereign') return 'hero';
    const fields = ['visualArchetype', 'archetype', 'beastArchetype', 'skeletalModelId', 'actorVoice', 'voice'];
    const tokens: string[] = [];
    for (const field of fields) {
      const v = source[field];
      if (typeof v === 'string') tokens.push(v.toLowerCase());
    }
    const joined = [id, ...tokens].join(' ');
    if (joined.includes('imperator') || joined.includes('emperor')) return 'imperator';
    if (joined.includes('lion') || joined.includes('panther')) return 'lion';
    if (joined.includes('hound') || joined.includes('wolf') || joined.includes('jackal') || joined.includes('canis')) {
      return 'hound';
    }
    if (tokens.includes('sovereign')) return 'hero';
    return null;
  } catch {
    return null;
  }
}

export interface ArenaVisualEventOptions {
  /** Optional gain multiplier (0..2). Values outside are clamped. */
  volume?: number;
  /** Emit a footstep for 'move' events. Off by default to avoid per-tick spam. */
  includeMove?: boolean;
  /**
   * Wave 2 — which voiced actor is on the receiving/acting end of the event
   * ('hero' | 'imperator' | 'lion' | 'hound'). Omitted or unrecognised keeps
   * the original generic mapping byte-for-byte.
   */
  actor?: ArenaActorVoice | string | null;
}

const ATTACK_CUE_PATTERNS: ReadonlyArray<readonly [RegExp, ArenaSfxCue]> = [
  [/roar|howl|bellow|shriek|trumpet of|war cry/, 'beast_roar'],
  [/trident|fuscina|three[- ]prong/, 'trident_thrust'],
  [/poleaxe|pole-axe|halberd|bardiche|greataxe|\baxe\b|cleave/, 'poleaxe_cleave'],
  [/claw|talon|\brake\b|pounce|rend/, 'beast_claw'],
  [/bite|fang|maw|\bjaw\b|\bsnap\b/, 'beast_bite'],
  [/crossbow|longbow|\bbow\b|arrow|\bbolt\b|sling|javelin|dart|projectile/, 'projectile_bolt'],
  [/\bcast\b|spell|hex|incant|arcane|sorcer|ritual|conjur/, 'cast_chime'],
  [/slam|smash|crush|hammer|maul|mace|club|power strike|\bheavy\b/, 'swing_heavy'],
];

const IMPACT_CUE_PATTERNS: ReadonlyArray<readonly [RegExp, ArenaSfxCue]> = [
  [/burning oil|\boil\b|brazier|fire pot|flame|inferno/, 'brazier_swell'],
  [/trident|fuscina|three[- ]prong/, 'trident_thrust'],
  [/poleaxe|pole-axe|halberd|bardiche|greataxe|\baxe\b|cleave/, 'poleaxe_cleave'],
  [/claw|talon|\brake\b|rend/, 'beast_claw'],
  [/bite|fang|maw|\bjaw\b/, 'beast_bite'],
  [/roar|howl|bellow/, 'beast_roar'],
  [/hammer|maul|mace|club|slam|smash|crush|\bheavy\b/, 'impact_armor'],
  [/armor|armour|plate|steel|brazen|bronze|helmet|mail|scale|shield/, 'impact_armor'],
];

const BLADE_PATTERN = /sword|blade|gladius|sica|falchion|scimitar|dagger|knife|dirk/;
const NON_PHYSICAL_ELEMENTS: ReadonlySet<string> = new Set(['pyro', 'cryo', 'volt', 'aether', 'void']);

function pushCueUnique(out: ArenaSfxCue[], cue: ArenaSfxCue): void {
  if (out.length >= MAX_CUES_PER_EVENT) return;
  if (!CATALOG_BY_ID.has(cue)) return;
  if (!out.includes(cue)) out.push(cue);
}

interface ArenaVisualEventFields {
  readonly kind: string;
  readonly text: string;
  readonly shieldDamage: number;
  readonly isAoE: boolean;
  readonly element: string;
}

function readArenaVisualEventFields(event: unknown): ArenaVisualEventFields | null {
  try {
    if (!event || typeof event !== 'object') return null;
    const source = event as Record<string, unknown>;
    const kindRaw = source.kind;
    if (typeof kindRaw !== 'string') return null;
    const kind = kindRaw.toLowerCase().slice(0, 40);
    const label = typeof source.label === 'string' ? source.label.toLowerCase().slice(0, 240) : '';
    const abilityId = typeof source.abilityId === 'string' ? source.abilityId.toLowerCase().slice(0, 160) : '';
    const element = typeof source.element === 'string' ? source.element.toLowerCase().slice(0, 24) : '';
    const shieldDamageRaw = source.shieldDamage;
    const shieldDamage =
      typeof shieldDamageRaw === 'number' && Number.isFinite(shieldDamageRaw) ? shieldDamageRaw : 0;
    return {
      kind,
      text: `${label} ${abilityId}`.trim(),
      shieldDamage,
      isAoE: source.isAoE === true,
      element,
    };
  } catch {
    return null;
  }
}

function attackCueForText(text: string): ArenaSfxCue {
  for (const [pattern, cue] of ATTACK_CUE_PATTERNS) {
    if (pattern.test(text)) return cue;
  }
  return 'swing_light';
}

function impactCueForText(text: string): ArenaSfxCue {
  for (const [pattern, cue] of IMPACT_CUE_PATTERNS) {
    if (pattern.test(text)) return cue;
  }
  return 'impact_flesh';
}

/**
 * Pure mapping from a (possibly corrupt) CombatVisualEvent to the procedural
 * cues that represent it. Returns [] for unknown/missing kinds, never throws,
 * never returns duplicates, and caps the list at MAX_CUES_PER_EVENT.
 *
 * 'defeat' maps to the knockout drum only — crowd reactions are requested
 * separately through playArenaCrowd so the UI decides when the mob reacts.
 */
export function cueForArenaVisualEvent(event: unknown, opts?: ArenaVisualEventOptions): ArenaSfxCue[] {
  const out: ArenaSfxCue[] = [];
  try {
    const fields = readArenaVisualEventFields(event);
    if (!fields) return out;
    const { kind, text, shieldDamage, isAoE, element } = fields;
    // Wave 2 — an explicit actor voice swaps in that actor's palette. When it
    // is absent or unknown every branch below is exactly the legacy mapping.
    const actorVoice = arenaActorVoiceFor(
      opts && typeof opts === 'object' ? (opts as ArenaVisualEventOptions).actor : undefined,
    );
    const actorCues = actorVoice ? ARENA_ACTOR_VOICE_CUES[actorVoice] : null;
    const humanVoice = actorCues !== null && actorVoice !== 'lion' && actorVoice !== 'hound' ? actorCues : null;

    switch (kind) {
      case 'attack': {
        const primary = attackCueForText(text);
        if (actorVoice === 'lion' && actorCues) {
          // A real roar attack is the lion's own roar; every other swipe is a paw maul.
          pushCueUnique(out, /roar|howl|bellow|shriek/.test(text) ? 'lion_roar' : actorCues.attack);
          break;
        }
        if (actorVoice === 'hound' && actorCues) {
          // Two-stage hound attack: snarl first, then the jaw/bite or a plain lunge.
          pushCueUnique(out, 'hound_snarl');
          pushCueUnique(out, /bite|fang|maw|\bjaw\b|\bsnap\b/.test(text) ? 'hound_bite' : actorCues.attack);
          break;
        }
        const humanWeapon =
          primary === 'swing_light' ||
          primary === 'swing_heavy' ||
          primary === 'trident_thrust' ||
          primary === 'poleaxe_cleave' ||
          primary === 'blade_clash';
        if (humanVoice && humanWeapon) {
          pushCueUnique(out, humanVoice.attack);
          if ((isAoE || /power strike|\bheavy\b/.test(text)) && primary === 'swing_light') {
            pushCueUnique(out, 'swing_heavy');
          }
          if (NON_PHYSICAL_ELEMENTS.has(element)) pushCueUnique(out, 'cast_chime');
          break;
        }
        pushCueUnique(out, primary);
        if (primary === 'swing_light' || primary === 'swing_heavy') {
          if (isAoE || /power strike|\bheavy\b/.test(text)) {
            pushCueUnique(out, 'swing_heavy');
            if (NON_PHYSICAL_ELEMENTS.has(element)) pushCueUnique(out, 'cast_chime');
          } else if (NON_PHYSICAL_ELEMENTS.has(element)) {
            pushCueUnique(out, 'cast_chime');
          }
        }
        break;
      }
      case 'hit': {
        const burningOil = /burning oil/.test(text);
        if (burningOil) {
          pushCueUnique(out, 'brazier_swell');
          break;
        }
        if (actorCues) {
          // The voice belongs to the unit that was struck. A guarded hit is the
          // actor's own block timbre plus its wound; an unguarded hit is the wound.
          if (shieldDamage > 0) {
            pushCueUnique(out, actorCues.block);
            pushCueUnique(out, actorCues.hit);
          } else {
            pushCueUnique(out, actorCues.hit);
          }
          break;
        }
        if (shieldDamage > 0) {
          pushCueUnique(out, 'shield_block');
          pushCueUnique(out, 'impact_armor');
          break;
        }
        if (BLADE_PATTERN.test(text) && !/armor|armour|plate|steel|brazen|helmet|mail/.test(text)) {
          pushCueUnique(out, 'blade_clash');
        }
        pushCueUnique(out, impactCueForText(text));
        break;
      }
      case 'combo':
        pushCueUnique(out, 'combo_boom');
        break;
      case 'defeat':
        // Wave 2 — the actor's last breath precedes the knockout drum.
        if (actorCues) pushCueUnique(out, actorCues.lastBreath);
        pushCueUnique(out, 'knockout_drum');
        break;
      case 'heal':
        pushCueUnique(out, 'heal_glow');
        break;
      case 'shield':
        pushCueUnique(out, actorCues ? actorCues.block : 'shield_block');
        break;
      case 'buff':
        pushCueUnique(out, 'buff_chime');
        break;
      case 'expose':
        pushCueUnique(out, 'expose_sting');
        break;
      case 'overwatch':
        pushCueUnique(out, 'overwatch_ping');
        break;
      case 'stun_recover':
        pushCueUnique(out, 'stun_ring');
        break;
      case 'move':
        if (opts && typeof opts === 'object' && opts.includeMove === true) {
          pushCueUnique(out, 'move_step');
        }
        break;
      default:
        break;
    }
  } catch {
    // Corrupt events (proxies with throwing getters etc.) are silently ignored.
  }
  return out;
}

/**
 * Pure 0..1 weight of a blow: power strikes and kills are heaviest, then the
 * weapon's own mass, then the damage dealt. Null for anything but attack/hit.
 */
export function arenaBlowWeight(event: unknown): number | null {
  const fields = readArenaVisualEventFields(event);
  if (!fields || (fields.kind !== 'attack' && fields.kind !== 'hit')) return null;
  try {
    const { damage, defeated } = event as { damage?: unknown; defeated?: unknown };
    if (fields.isAoE || defeated === true) return 1;
    if (/maul|hammer|mace|club|axe|halberd|bardiche/.test(fields.text)) return 0.8;
    const base = /dagger|knife|dirk|sica|unarmed/.test(fields.text) ? 0.15 : 0.35;
    return Math.min(0.75, base + clampArenaIntensity(safeNumber(damage, 0) / 60, 0) * 0.4);
  } catch {
    return null;
  }
}

function normalizeKindToken(kind: unknown): string {
  if (typeof kind !== 'string') return '';
  return kind
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

/** Pure mapping for playArenaHorn. Unknown kinds return null. */
export function arenaCueForHorn(kind: unknown): ArenaSfxCue | null {
  const token = normalizeKindToken(kind);
  if (!token) return null;
  if (/victory|win|triumph|conquer|laurel/.test(token)) return 'victory_fanfare';
  if (/defeat|lose|loss|death|fallen/.test(token)) return 'defeat_drone';
  if (/start|begin|open|intro|commence/.test(token)) return 'war_horn';
  if (token === 'war_horn' || token === 'horn') return 'war_horn';
  return null;
}

/** Pure mapping for playArenaCrowd. Unknown kinds return null. */
export function arenaCueForCrowd(kind: unknown): ArenaSfxCue | null {
  const token = normalizeKindToken(kind);
  if (!token) return null;
  if (/cheer|roar|ovation/.test(token)) return 'crowd_cheer';
  if (/gasp|shock|horror/.test(token)) return 'crowd_gasp';
  if (/boo|jeer|hiss|disapprov/.test(token)) return 'crowd_boo';
  if (/laugh|mock|derision/.test(token)) return 'crowd_laugh';
  if (/murmur|murmurs|whisper|hush/.test(token)) return 'crowd_murmur';
  return null;
}

/**
 * Pure mapping from a Ludi Cursus crowd reaction kind (`cursusCrowdReaction`)
 * to the arena crowd voice. A "silence" is a polite mutter, not dead air.
 */
export function arenaCrowdForReaction(kind: unknown): ArenaCrowdKind | 'laugh' | null {
  switch (normalizeKindToken(kind)) {
    case 'cheer':
      return 'cheer';
    case 'gasp':
      return 'gasp';
    case 'boo':
      return 'boo';
    case 'laugh':
      return 'laugh';
    case 'silence':
      return 'murmur';
    default:
      return null;
  }
}

/**
 * Pure mapping from a crowd-verdict band to a negative crowd voice: a
 * restless cavea murmurs, a bored cavea starts to boo. Rising bands stay with
 * the existing cheer / surge beats, and a watchful mob stays quiet.
 */
export function arenaCrowdForVerdict(verdict: unknown): ArenaCrowdKind | null {
  const token = normalizeKindToken(verdict);
  if (token === 'restless') return 'murmur';
  if (token === 'bored') return 'boo';
  return null;
}

/** Pure mapping for playArenaIntervention. Unknown kinds return null. */
export function arenaCueForIntervention(kind: unknown): ArenaSfxCue | null {
  const token = normalizeKindToken(kind);
  if (!token) return null;
  if (/unleash|beast|wolf|lion|chimera|venatio/.test(token)) return 'intervention_unleash';
  if (/sabotage|chemical|comfort|tamper|poison_the/.test(token)) return 'intervention_sabotage';
  if (/dose|substance|alcohol|soma|nectar|dust|poison|drug/.test(token)) return 'intervention_dose';
  if (/rally|mob|laurel|chant|buy|bribe|cheer/.test(token)) return 'intervention_rally';
  return null;
}

/** Pure mapping for playArenaBet. Unknown kinds return null. */
export function arenaCueForBet(kind: unknown): ArenaSfxCue | null {
  const token = normalizeKindToken(kind);
  if (!token) return null;
  if (/stake|place|wager|bet/.test(token)) return 'coin_stake';
  if (/win|payout|won|collect|cash/.test(token)) return 'coin_win';
  if (/lose|lost|loss|forfeit/.test(token)) return 'coin_lose';
  return null;
}

/** Clamp an arbitrary crowd intensity to 0..1 without ever throwing. */
export function clampArenaIntensity(value: unknown, fallback = 0.5): number {
  const safeFallback = typeof fallback === 'number' && Number.isFinite(fallback) ? Math.min(1, Math.max(0, fallback)) : 0.5;
  if (typeof value !== 'number' || !Number.isFinite(value)) return safeFallback;
  return Math.min(1, Math.max(0, value));
}

/** Ambience bus gain target for a 0..1 crowd intensity (monotonic, bounded). */
export function arenaAmbienceGainForIntensity(intensity: unknown): number {
  const level = clampArenaIntensity(intensity, 0);
  return (
    ARENA_AUDIO_LIMITS.ambienceMinGain +
    (ARENA_AUDIO_LIMITS.ambienceMaxGain - ARENA_AUDIO_LIMITS.ambienceMinGain) * level
  );
}

// ---------------------------------------------------------------------------
// Web Audio runtime (all state lazily created; every entry point guarded)
// ---------------------------------------------------------------------------

const activeVoices = new Set<AudioScheduledSourceNode>();
/**
 * Full node chain per active voice (source + envelope + filters). `onended`
 * alone would release the chain, but forced teardown (stop/unmount/mute) has
 * to disconnect every node too, otherwise the envelope/filter nodes stay wired
 * into the master bus after their source was stopped and disconnected.
 */
const activeVoiceChains = new Map<AudioScheduledSourceNode, AudioNode[]>();
let activeCueEnds: number[] = [];
// Wave 96 — W2-AUDIO-16: bounded diagnostics ring of the last cues that were
// actually scheduled (dropped / throttled / muted cues are not recorded).
let recentCues: ArenaRecentCue[] = [];
const RECENT_CUES_LIMIT = 16;
const lastCueStartedAt = new Map<ArenaSfxCue, number>();

let masterChain: { ctx: AudioContext; gain: GainNode } | null = null;

const noiseBufferCache = new WeakMap<AudioContext, Map<string, AudioBuffer>>();

interface AmbienceGraph {
  readonly ctx: AudioContext;
  readonly gain: GainNode;
  readonly sources: AudioScheduledSourceNode[];
  readonly nodes: AudioNode[];
}

let ambience: AmbienceGraph | null = null;
let ambienceWanted = false;
let ambienceIntensity = 0.5;
let ambienceGraphCounter = 0;

const ambienceCleanupTimers = new Set<ReturnType<typeof setTimeout>>();

function nowMs(): number {
  try {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') return performance.now();
  } catch {
    // fall through
  }
  return Date.now();
}

function clampFreq(value: number): number {
  if (!Number.isFinite(value)) return 440;
  return Math.min(16000, Math.max(20, value));
}

function safeNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

// --- noise buffers ---------------------------------------------------------

function fillNoiseChannel(data: Float32Array, color: 'white' | 'pink' | 'brown'): void {
  if (color === 'white') {
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return;
  }
  if (color === 'pink') {
    // Paul Kellet's economy pink noise filter.
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return;
  }
  // Brown noise: integrated white noise, leaky and normalised.
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
}

function getNoiseBuffer(ctx: AudioContext, color: 'white' | 'pink' | 'brown'): AudioBuffer | null {
  try {
    let perContext = noiseBufferCache.get(ctx);
    if (!perContext) {
      perContext = new Map<string, AudioBuffer>();
      noiseBufferCache.set(ctx, perContext);
    }
    const cached = perContext.get(color);
    if (cached) return cached;
    const sampleRate = safeNumber(ctx.sampleRate, 44100);
    const length = Math.max(256, Math.floor(sampleRate * ARENA_AUDIO_LIMITS.noiseBufferSeconds));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const channel = buffer.getChannelData(0);
    fillNoiseChannel(channel, color);
    perContext.set(color, buffer);
    return buffer;
  } catch {
    return null;
  }
}

// --- master bus ------------------------------------------------------------

function ensureMaster(ctx: AudioContext): GainNode | null {
  try {
    if (masterChain && masterChain.ctx === ctx) {
      try {
        masterChain.gain.gain.setValueAtTime(
          audioEngine.isMuted() ? 0.0001 : ARENA_AUDIO_LIMITS.masterGain,
          safeNumber(ctx.currentTime, 0),
        );
      } catch {
        // keep going; the chain exists
      }
      return masterChain.gain;
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(audioEngine.isMuted() ? 0.0001 : ARENA_AUDIO_LIMITS.masterGain, safeNumber(ctx.currentTime, 0));
    let wired = false;
    try {
      const compressor = ctx.createDynamicsCompressor();
      if (compressor) {
        try {
          compressor.threshold.value = -18;
          compressor.knee.value = 18;
          compressor.ratio.value = 6;
          compressor.attack.value = 0.004;
          compressor.release.value = 0.2;
        } catch {
          // defaults are fine
        }
        gain.connect(compressor);
        compressor.connect(ctx.destination);
        wired = true;
      }
    } catch {
      wired = false;
    }
    if (!wired) {
      try {
        gain.disconnect();
      } catch {
        // nothing connected
      }
      try {
        gain.connect(ctx.destination);
      } catch {
        return null;
      }
    }
    masterChain = { ctx, gain };
    return gain;
  } catch {
    return null;
  }
}

// --- envelopes / layers ----------------------------------------------------

function applyEnvelope(param: AudioParam, start: number, attack: number, duration: number, peak: number): void {
  try {
    const atk = Math.min(Math.max(0.004, attack), duration * 0.9);
    const safePeak = Math.max(0.0005, Math.min(0.6, peak));
    // A new gain rests at 1: without this a delayed layer that starts between
    // two samples leaks one at full level, heard as a click.
    param.value = 0.0001;
    param.setValueAtTime(0.0001, start);
    param.linearRampToValueAtTime(safePeak, start + atk);
    param.exponentialRampToValueAtTime(0.0001, start + Math.max(atk + 0.02, duration));
  } catch {
    // A failed envelope simply leaves the layer silent-ish, never throws.
  }
}

function registerVoice(source: AudioScheduledSourceNode, ...nodes: AudioNode[]): void {
  const chain: AudioNode[] = [];
  for (const node of [source, ...nodes]) {
    if (node && !chain.includes(node)) chain.push(node);
  }
  activeVoices.add(source);
  activeVoiceChains.set(source, chain);
  source.onended = () => {
    releaseVoice(source);
  };
}

/** Remove one voice from the active set and disconnect its whole node chain. */
function releaseVoice(source: AudioScheduledSourceNode): void {
  const chain = activeVoiceChains.get(source) ?? [source];
  activeVoices.delete(source);
  activeVoiceChains.delete(source);
  try {
    source.onended = null;
  } catch {
    // ignore
  }
  // Reverse order: tail/gain nodes first, then filters, then the source.
  for (let i = chain.length - 1; i >= 0; i--) {
    try {
      chain[i].disconnect();
    } catch {
      // already disconnected
    }
  }
}

function scheduleToneLayer(
  ctx: AudioContext,
  destination: AudioNode,
  tone: ArenaSfxTone,
  when: number,
  scale: number,
  pitch = 1,
): boolean {
  if (activeVoices.size >= ARENA_AUDIO_LIMITS.maxActiveVoices) return false;
  let osc: OscillatorNode | null = null;
  let env: GainNode | null = null;
  let filter: BiquadFilterNode | null = null;
  let registered = false;
  try {
    osc = ctx.createOscillator();
    env = ctx.createGain();
    const start = when + Math.max(0, safeNumber(tone.delay, 0));
    const dur = Math.min(3, Math.max(0.03, safeNumber(tone.dur, 0.1)));
    osc.type = tone.wave;
    osc.frequency.setValueAtTime(clampFreq(tone.freq * pitch), start);
    if (tone.toFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(clampFreq(tone.toFreq * pitch), start + dur);
    }
    if (tone.filterHz !== undefined) {
      filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(clampFreq(tone.filterHz * pitch), start);
      osc.connect(filter);
      filter.connect(env);
    } else {
      osc.connect(env);
    }
    env.connect(destination);
    applyEnvelope(env.gain, start, safeNumber(tone.attack, 0.006), dur, safeNumber(tone.gain, 0.05) * scale);
    osc.start(start);
    osc.stop(start + dur + 0.04);
    registerVoice(osc, env, ...(filter ? [filter] : []));
    registered = true;
    return true;
  } catch {
    if (!registered) {
      // A partially built layer must not remain wired into the master bus.
      for (const node of [env, filter, osc]) {
        if (!node) continue;
        try {
          node.disconnect();
        } catch {
          // ignore
        }
      }
      try {
        osc?.stop();
      } catch {
        // ignore
      }
    }
    return false;
  }
}

function scheduleNoiseLayer(
  ctx: AudioContext,
  destination: AudioNode,
  noise: ArenaSfxNoise,
  when: number,
  scale: number,
  pitch = 1,
): boolean {
  if (activeVoices.size >= ARENA_AUDIO_LIMITS.maxActiveVoices) return false;
  let source: AudioBufferSourceNode | null = null;
  let env: GainNode | null = null;
  let filter: BiquadFilterNode | null = null;
  let panner: StereoPannerNode | null = null;
  let registered = false;
  try {
    const buffer = getNoiseBuffer(ctx, noise.color ?? 'white');
    if (!buffer) return false;
    source = ctx.createBufferSource();
    filter = ctx.createBiquadFilter();
    env = ctx.createGain();
    const start = when + Math.max(0, safeNumber(noise.delay, 0));
    const dur = Math.min(3, Math.max(0.03, safeNumber(noise.dur, 0.1)));
    source.buffer = buffer;
    source.loop = true;
    filter.type = noise.filter;
    filter.frequency.setValueAtTime(clampFreq(noise.freq * pitch), start);
    if (noise.toFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(clampFreq(noise.toFreq * pitch), start + dur);
    }
    try {
      if (noise.q !== undefined) filter.Q.setValueAtTime(Math.max(0.1, noise.q), start);
    } catch {
      // Q is optional on exotic implementations
    }
    source.connect(filter);
    filter.connect(env);
    if (noise.pan !== undefined && typeof ctx.createStereoPanner === 'function') {
      panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.min(1, Math.max(-1, noise.pan)), start);
      env.connect(panner);
      panner.connect(destination);
    } else {
      env.connect(destination);
    }
    applyEnvelope(
      env.gain,
      start,
      safeNumber(noise.attack, 0.006),
      dur,
      safeNumber(noise.gain, 0.05) * scale,
    );
    // A random read point: the same slice of noise every time sounds stamped.
    source.start(start, Math.random() * safeNumber(buffer.duration, 0));
    source.stop(start + dur + 0.04);
    registerVoice(source, env, filter, ...(panner ? [panner] : []));
    registered = true;
    return true;
  } catch {
    if (!registered) {
      for (const node of [panner, env, filter, source]) {
        if (!node) continue;
        try {
          node.disconnect();
        } catch {
          // ignore
        }
      }
      try {
        source?.stop();
      } catch {
        // ignore
      }
    }
    return false;
  }
}

// --- ambience --------------------------------------------------------------

function rampParam(param: AudioParam, target: number, ctx: AudioContext, seconds: number): void {
  const now = safeNumber(ctx.currentTime, 0);
  const safeTarget = Math.max(0.0001, target);
  try {
    param.cancelScheduledValues(now);
  } catch {
    // older implementations
  }
  try {
    param.setValueAtTime(Math.max(0.0001, safeNumber(param.value, 0.0001)), now);
  } catch {
    // keep going
  }
  try {
    param.linearRampToValueAtTime(safeTarget, now + Math.max(0.02, seconds));
  } catch {
    try {
      param.value = safeTarget;
    } catch {
      // ignore
    }
  }
}

function buildAmbience(ctx: AudioContext): AmbienceGraph | null {
  const startedSources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [];
  try {
    const master = ensureMaster(ctx);
    if (!master) return null;
    const now = safeNumber(ctx.currentTime, 0);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.connect(master);
    nodes.push(gain);

    const beds: ReadonlyArray<{
      color: 'white' | 'pink' | 'brown';
      freq: number;
      q: number;
      level: number;
      lfoHz: number;
      lfoDepth: number;
      /** Stereo position (−0.55…0.55): two decorrelated halves, not one centred wall. */
      pan: number;
    }> = [
      { color: 'brown', freq: 380, q: 0.55, level: 0.5, lfoHz: 0.11, lfoDepth: 0.22, pan: -0.55 },
      { color: 'pink', freq: 1100, q: 0.9, level: 0.26, lfoHz: 0.17, lfoDepth: 0.1, pan: 0.55 },
      { color: 'brown', freq: 170, q: 0.8, level: 0.34, lfoHz: 0.07, lfoDepth: 0.12, pan: -0.3 },
      { color: 'white', freq: 2600, q: 0.7, level: 0.08, lfoHz: 0.23, lfoDepth: 0.03, pan: 0.3 },
      // Vocal formants: a low vowel and a nasal upper resonance, fluttered at
      // syllable rate so the bed reads as throats rather than wind.
      { color: 'pink', freq: 620, q: 4, level: 0.11, lfoHz: 4.2, lfoDepth: 0.03, pan: -0.55 },
      { color: 'pink', freq: 1320, q: 5, level: 0.055, lfoHz: 4.7, lfoDepth: 0.015, pan: 0.55 },
      // Depth: the far tiers (dull, wide, slow surges) and one near knot of talkers.
      { color: 'pink', freq: 460, q: 1.4, level: 0.12, lfoHz: 0.29, lfoDepth: 0.07, pan: 0.8 },
      { color: 'pink', freq: 880, q: 3.2, level: 0.07, lfoHz: 3.1, lfoDepth: 0.035, pan: -0.8 },
    ];

    const pending: Array<{ source: AudioScheduledSourceNode; offset?: number }> = [];
    for (const bed of beds) {
      const buffer = getNoiseBuffer(ctx, bed.color);
      if (!buffer) continue;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(bed.freq, now);
      try {
        filter.Q.setValueAtTime(bed.q, now);
      } catch {
        // optional
      }
      const level = ctx.createGain();
      level.gain.setValueAtTime(bed.level, now);
      source.connect(filter);
      filter.connect(level);
      nodes.push(source, filter, level);
      // Two stereo halves where the platform supports StereoPanner; a pure
      // mono fallback (older engines, the node mock without panners) stays safe.
      let panned = false;
      if (typeof ctx.createStereoPanner === 'function') {
        try {
          const panner = ctx.createStereoPanner();
          panner.pan.setValueAtTime(bed.pan, now);
          level.connect(panner);
          panner.connect(gain);
          nodes.push(panner);
          panned = true;
        } catch {
          // fall through to the centred mono path
        }
      }
      if (!panned) level.connect(gain);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(bed.lfoHz, now);
      const depth = ctx.createGain();
      depth.gain.setValueAtTime(bed.lfoDepth, now);
      lfo.connect(depth);
      depth.connect(level.gain);
      nodes.push(lfo, depth);

      pending.push({ source, offset: (ambienceGraphCounter * 0.37 + bed.freq * 0.001) % buffer.duration });
      pending.push({ source: lfo });
      startedSources.push(source, lfo);
    }

    // Low, slow crowd-hall drone under the noise beds.
    const drone = ctx.createOscillator();
    drone.type = 'sine';
    drone.frequency.setValueAtTime(55, now);
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(180, now);
    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.045, now);
    drone.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(gain);
    nodes.push(drone, droneFilter, droneGain);
    pending.push({ source: drone });
    startedSources.push(drone);

    // Everything is wired: start the loops and fade the bed in.
    for (const entry of pending) {
      if (entry.offset !== undefined) {
        (entry.source as AudioBufferSourceNode).start(now, entry.offset);
      } else {
        entry.source.start(now);
      }
    }
    rampParam(gain.gain, arenaAmbienceGainForIntensity(ambienceIntensity), ctx, 0.4);
    return { ctx, gain, sources: startedSources, nodes };
  } catch {
    for (const source of startedSources) {
      try {
        source.stop();
      } catch {
        // ignore
      }
    }
    for (const node of nodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    return null;
  }
}

function teardownAmbienceGraph(graph: AmbienceGraph, fadeSeconds: number): void {
  try {
    const { ctx, gain, sources, nodes } = graph;
    const now = safeNumber(ctx.currentTime, 0);
    try {
      gain.gain.cancelScheduledValues(now);
    } catch {
      // ignore
    }
    try {
      gain.gain.setValueAtTime(Math.max(0.0001, safeNumber(gain.gain.value, 0.0001)), now);
      gain.gain.linearRampToValueAtTime(0.0001, now + fadeSeconds);
    } catch {
      // ignore
    }
    for (const source of sources) {
      try {
        source.stop(now + fadeSeconds + 0.03);
      } catch {
        // already stopped
      }
    }
    const timer = setTimeout(() => {
      ambienceCleanupTimers.delete(timer);
      for (const source of sources) {
        try {
          source.onended = null;
        } catch {
          // ignore
        }
        try {
          source.disconnect();
        } catch {
          // ignore
        }
      }
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          // ignore
        }
      }
      try {
        gain.disconnect();
      } catch {
        // ignore
      }
    }, Math.round((fadeSeconds + 0.25) * 1000));
    const maybeUnref = timer as unknown as { unref?: () => void };
    if (typeof maybeUnref.unref === 'function') maybeUnref.unref();
    ambienceCleanupTimers.add(timer);
  } catch {
    // ignore
  }
}

function tryStartAmbience(): void {
  try {
    if (audioEngine.isMuted() || ambience) return;
    const ctx = audioEngine.getAudioContext();
    if (!ctx) return;
    const state = (ctx as { state?: string }).state;
    if (state === 'closed') {
      masterChain = null;
      return;
    }
    ambienceGraphCounter = (ambienceGraphCounter + 1) % 997;
    const graph = buildAmbience(ctx);
    if (graph) ambience = graph;
  } catch {
    // ignore
  }
}

function stopAllVoices(): void {
  for (const source of Array.from(activeVoices)) {
    try {
      source.onended = null;
    } catch {
      // ignore
    }
    try {
      source.stop();
    } catch {
      // already stopped
    }
    releaseVoice(source);
  }
  // Defensive: release any chain that lost its source entry (exotic onended paths).
  for (const source of Array.from(activeVoiceChains.keys())) {
    try {
      source.onended = null;
    } catch {
      // ignore
    }
    try {
      source.stop();
    } catch {
      // ignore
    }
    releaseVoice(source);
  }
  activeVoices.clear();
  activeVoiceChains.clear();
  activeCueEnds = [];
}

// --- cue player ------------------------------------------------------------

function pruneCueEnds(now: number): void {
  if (activeCueEnds.length === 0) return;
  activeCueEnds = activeCueEnds.filter((end) => end > now);
}

function playCueInternal(cue: unknown, volume?: number, delaySeconds = 0, weight: number | null = null): boolean {
  try {
    if (typeof cue !== 'string') return false;
    const definition = CATALOG_BY_ID.get(cue);
    if (!definition) return false;
    const recipe = ARENA_SFX_RECIPES[definition.id];
    if (!recipe) return false;
    if (audioEngine.isMuted()) return false;
    const ctx = audioEngine.getAudioContext();
    if (!ctx || (ctx as { state?: string }).state === 'closed') return false;
    const master = ensureMaster(ctx);
    if (!master) return false;
    const now = safeNumber(ctx.currentTime, 0);

    pruneCueEnds(now);
    const isPriority = PRIORITY_CUES.has(definition.id);
    const cueBudget =
      ARENA_AUDIO_LIMITS.maxConcurrentCues + (isPriority ? ARENA_AUDIO_LIMITS.priorityCueHeadroom : 0);
    if (activeCueEnds.length >= cueBudget) return false;

    const clock = nowMs();
    const lastAt = lastCueStartedAt.get(definition.id);
    const minGap = CUE_MIN_GAP_MS[definition.id] ?? ARENA_AUDIO_LIMITS.defaultMinGapMs;
    if (lastAt !== undefined && clock - lastAt < minGap) return false;

    if (activeVoices.size >= ARENA_AUDIO_LIMITS.maxActiveVoices) return false;

    lastCueStartedAt.set(definition.id, clock);
    activeCueEnds.push(now + Math.max(0.05, definition.durationMs / 1000));

    // A light blow is quieter and higher, a heavy one full and low.
    const weightGain = weight === null ? 1 : 0.8 + 0.2 * weight;
    const weightPitch = weight === null ? 1 : 1.08 - 0.2 * weight;
    const spread = CUE_PITCH_SPREAD[definition.id];
    const pitch = spread === undefined ? 1 : weightPitch * (1 + (Math.random() * 2 - 1) * spread);
    const volumeScale = clampArenaIntensity(volume === undefined ? 1 : volume, 1) * weightGain; // 0..1
    const scale = definition.gain * volumeScale * ARENA_AUDIO_LIMITS.layerScale;
    const startDelaySeconds = Math.min(0.5, Math.max(0, safeNumber(delaySeconds, 0)));
    const startAt = now + 0.005 + startDelaySeconds;
    recentCues.push({ cue: definition.id, atMs: clock + Math.round(startDelaySeconds * 1000), volume: volumeScale });
    if (recentCues.length > RECENT_CUES_LIMIT) recentCues = recentCues.slice(-RECENT_CUES_LIMIT);

    // Wave 2 — optional pre-rendered actor voice samples (public/audio/arena).
    // Sample-first with a guarded fallback: when the pack is absent, not yet
    // decoded, or the environment has no Audio element this returns false and
    // the procedural recipe below plays exactly as before.
    if (tryPlayArenaActorSample(definition.id, volumeScale, startDelaySeconds)) {
      const sampleDuck = CUE_MUSIC_DUCK[definition.id];
      if (sampleDuck) audioEngine.duckMusic(sampleDuck[0], sampleDuck[1], sampleDuck[2]);
      return true;
    }

    for (const tone of recipe.tones ?? []) {
      if (!scheduleToneLayer(ctx, master, tone, startAt, scale, pitch)) break;
    }
    for (const noise of recipe.noises ?? []) {
      if (!scheduleNoiseLayer(ctx, master, noise, startAt, scale, pitch)) break;
    }
    const duck = CUE_MUSIC_DUCK[definition.id];
    if (duck) audioEngine.duckMusic(duck[0], duck[1], duck[2]);
    return true;
  } catch {
    return false;
  }
}

// --- mute handling ---------------------------------------------------------

try {
  audioEngine.onMuteChange((muted) => {
    try {
      if (muted) {
        stopAllVoices();
        if (ambience) {
          teardownAmbienceGraph(ambience, 0.04);
          ambience = null;
        }
      } else if (ambienceWanted) {
        tryStartAmbience();
      }
    } catch {
      // never let mute listeners throw into the UI's toggle handler
    }
  });
} catch {
  // engine without listener support: mute checks still happen per call
}

// ---------------------------------------------------------------------------
// Public facade
// ---------------------------------------------------------------------------

export interface ArenaAudioDiagnostics {
  readonly activeVoices: number;
  readonly ambienceRunning: boolean;
  readonly ambienceWanted: boolean;
  readonly ambienceIntensity: number;
  readonly contextState: string | null;
  /** Wave 96 — last 16 cues actually scheduled (oldest first), with nowMs-domain start + volume. */
  readonly recentCues: ArenaRecentCue[];
}

export interface ArenaRecentCue {
  readonly cue: string;
  readonly atMs: number;
  readonly volume: number;
}

/**
 * Read-only snapshot for tests/debugging. Never mutates audio state beyond
 * asking the shared engine for its (already existing) context.
 */
export function getArenaAudioDiagnostics(): ArenaAudioDiagnostics {
  let contextState: string | null = null;
  try {
    const ctx = audioEngine.getAudioContext();
    if (ctx) contextState = String((ctx as { state?: string }).state ?? 'unknown');
  } catch {
    contextState = null;
  }
  return {
    activeVoices: activeVoices.size,
    ambienceRunning: ambience !== null,
    ambienceWanted,
    ambienceIntensity,
    contextState,
    recentCues: recentCues.slice(-RECENT_CUES_LIMIT),
  };
}

function normalizedVolume(volume: unknown): number | undefined {
  if (typeof volume !== 'number' || !Number.isFinite(volume)) return undefined;
  return Math.min(2, Math.max(0, volume));
}

export const arenaAudio = {
  /** Resume/create the shared AudioContext. Call inside a user gesture. */
  unlock(): void {
    try {
      if (audioEngine.isMuted()) return;
      const ctx = audioEngine.getAudioContext();
      if (ctx && (ctx as { state?: string }).state === 'suspended') {
        try {
          const resumed = ctx.resume();
          if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {});
        } catch {
          // ignore — the next gesture will resume
        }
      }
      if (ambienceWanted) tryStartAmbience();
    } catch {
      // never throw into React
    }
  },

  /** Start (or keep) the looping crowd-murmur bed. Idempotent. */
  startArenaAmbience(intensity: number = 0.5): void {
    try {
      ambienceWanted = true;
      ambienceIntensity = clampArenaIntensity(intensity, ambienceIntensity);
      if (!ambience) {
        tryStartAmbience();
      } else {
        rampParam(ambience.gain.gain, arenaAmbienceGainForIntensity(ambienceIntensity), ambience.ctx, 0.25);
      }
    } catch {
      // never throw into React
    }
  },

  /** Adjust the live crowd meter (0..1) while the bed is running. */
  setArenaAmbience(intensity: number): void {
    try {
      ambienceIntensity = clampArenaIntensity(intensity, ambienceIntensity);
      if (!ambienceWanted) return;
      if (!ambience) {
        tryStartAmbience();
      } else {
        rampParam(ambience.gain.gain, arenaAmbienceGainForIntensity(ambienceIntensity), ambience.ctx, 0.25);
      }
    } catch {
      // never throw into React
    }
  },

  /** Fade out and tear down the ambience bed. Safe to call repeatedly. */
  stopArenaAmbience(): void {
    try {
      ambienceWanted = false;
      if (ambience) {
        teardownAmbienceGraph(ambience, 0.2);
        ambience = null;
      }
    } catch {
      // never throw into React
    }
  },

  /**
   * Play one catalog cue by id. Unknown ids are ignored.
   * Wave 96: optional `{ volume, delayMs }` lets the finisher score place the
   * contact stack relative to the strike (delayMs is clamped to 0..500 ms in
   * playCueInternal, same as every other delayed cue).
   */
  playArenaCue(cue: ArenaSfxCue, opts?: { volume?: number; delayMs?: number }): void {
    try {
      if (typeof cue !== 'string') return;
      const volume = opts && typeof opts === 'object' ? normalizedVolume(opts.volume) : undefined;
      const delayMs = opts && typeof opts === 'object' ? opts.delayMs : undefined;
      const delaySeconds = typeof delayMs === 'number' && Number.isFinite(delayMs) ? delayMs / 1000 : 0;
      playCueInternal(cue, volume, delaySeconds);
    } catch {
      // never throw into React
    }
  },

  /**
   * Translate a (possibly corrupt) CombatVisualEvent into cues and play them.
   * Returns the cues it mapped (for tests/telemetry); never throws.
   */
  playArenaVisualEvent(event: unknown, opts?: ArenaVisualEventOptions): ArenaSfxCue[] {
    let cues: ArenaSfxCue[] = [];
    try {
      cues = cueForArenaVisualEvent(event, opts);
      const volume = opts && typeof opts === 'object' ? normalizedVolume(opts.volume) : undefined;
      const weight = arenaBlowWeight(event);
      for (let i = 0; i < cues.length; i++) {
        playCueInternal(cues[i], volume, i * 0.045, weight);
      }
    } catch {
      // never throw into React
    }
    return cues;
  },

  /**
   * Wave 2 — play the leitmotif belonging to a voiced actor. Only the hero
   * ('Sovereign\'s Rise') and the imperator ('Iron Decree') own motifs; the
   * beast voices return null. Returns the cue that was scheduled, or null when
   * the actor has no motif / the cue was throttled or muted. Never throws.
   */
  playArenaMotif(voice: ArenaActorVoice | string): ArenaSfxCue | null {
    try {
      const resolved = arenaActorVoiceFor(voice);
      if (resolved !== 'hero' && resolved !== 'imperator') return null;
      const cue: ArenaSfxCue = resolved === 'hero' ? 'hero_motif' : 'imperator_motif';
      return playCueInternal(cue) ? cue : null;
    } catch {
      return null;
    }
  },

  /** Heroic/funereal horn stings: 'start' | 'victory' | 'defeat'. */
  playArenaHorn(kind: ArenaHornKind): void {
    try {
      const cue = arenaCueForHorn(kind);
      if (cue) playCueInternal(cue);
    } catch {
      // never throw into React
    }
  },

  /** Crowd reaction: 'cheer' | 'gasp' | 'boo' | 'murmur' (plus 'laugh'). */
  playArenaCrowd(kind: ArenaCrowdKind | 'laugh'): void {
    try {
      const cue = arenaCueForCrowd(kind);
      if (cue) playCueInternal(cue);
    } catch {
      // never throw into React
    }
  },

  /**
   * t54 — the crowd answers the blood: louder as fervor (0..1) climbs, and a
   * short apex roar once the stands are at fever pitch. Uses the existing
   * crowd_cheer / crowd_apex cues so the shared voice cap still applies.
   */
  playArenaFervor(fervor: number): void {
    try {
      const level = Math.max(0, Math.min(1, Number.isFinite(fervor) ? fervor : 0));
      if (level < 0.2) return;
      playCueInternal(level >= 0.72 ? 'crowd_apex' : 'crowd_cheer', 0.42 + level * 0.58);
    } catch {
      // never throw into React
    }
  },

  /** Intervention ledger cue: 'dose' | 'sabotage' | 'unleash' | 'rally' (+ aliases). */
  playArenaIntervention(kind: ArenaInterventionKind | string): void {
    try {
      const cue = arenaCueForIntervention(kind);
      if (cue) playCueInternal(cue);
    } catch {
      // never throw into React
    }
  },

  /** Live/pre-fight book cue: 'stake' | 'win' | 'lose'. */
  playArenaBet(kind: ArenaBetKind | string): void {
    try {
      const cue = arenaCueForBet(kind);
      if (cue) playCueInternal(cue);
    } catch {
      // never throw into React
    }
  },

  /** Stop every arena voice and the ambience bed. Keeps the shared context. */
  stopArenaAudio(): void {
    try {
      ambienceWanted = false;
      if (ambience) {
        teardownAmbienceGraph(ambience, 0.06);
        ambience = null;
      }
      stopAllVoices();
      lastCueStartedAt.clear();
    } catch {
      // never throw into React
    }
  },
};

export default arenaAudio;
