/**
 * Wave 133 — the Concilium murmur recipe: a room of men not quite speaking.
 *
 * Pure data and pure functions only, with no imports: audio.ts loads this leaf
 * directly so the murmur never drags the jungenEngine → jungenStory cycle in.
 * The Curia murmur: a breath through a 420 Hz band-pass (LFO 0.07–0.13 Hz),
 * a held breath of two sines 3.7 Hz apart (58 / 61.7 Hz), and a syllable
 * every 4–9 s that rotates 300 → 520 → 760 Hz.
 */

/* -------------------------------------------------------------------------- */
/* The Concilium murmur — Wave 133: a room of men not quite speaking.         */
/* -------------------------------------------------------------------------- */

export interface JungenMurmurSyllable {
  hz: number;
  durationMs: number;
  gain: number;
}

export const JUNGEN_MURMUR_BREATH = {
  hz: 420,
  q: 0.9,
  gain: 0.018,
  lfoHzMin: 0.07,
  lfoHzMax: 0.13,
  lfoDepth: 0.3,
} as const;

export const JUNGEN_MURMUR_HELD_BREATH = {
  lowHz: 58,
  highHz: 61.7,
  beatHz: 3.7,
  gain: 0.014,
  fadeInMs: 1800,
  fadeOutMs: 1200,
} as const;

export const JUNGEN_MURMUR_SYLLABLES: readonly JungenMurmurSyllable[] = [
  { hz: 300, durationMs: 240, gain: 0.011 },
  { hz: 520, durationMs: 190, gain: 0.008 },
  { hz: 760, durationMs: 180, gain: 0.012 },
];

export const JUNGEN_MURMUR_SILENCE = { minMs: 4000, maxMs: 9000 } as const;

/** The three layers at their brightest sum to 0.044, under the 0.045 ceiling. */
export const JUNGEN_MURMUR_PEAK_GAIN = 0.045;

export function jungenMurmurSyllable(index: number): JungenMurmurSyllable {
  const i = Number.isFinite(index) ? Math.abs(Math.trunc(index)) : 0;
  return JUNGEN_MURMUR_SYLLABLES[i % JUNGEN_MURMUR_SYLLABLES.length];
}

export function jungenMurmurGapMs(random: number = Math.random()): number {
  const r = Number.isFinite(random) ? Math.min(1, Math.max(0, random)) : 0;
  return Math.round(JUNGEN_MURMUR_SILENCE.minMs + (JUNGEN_MURMUR_SILENCE.maxMs - JUNGEN_MURMUR_SILENCE.minMs) * r);
}
