/**
 * Character attributes — the seven rolled stats (Might, Agility, Intellect,
 * Charisma, Cunning, Resilience and Luck) and the gates they place on the
 * sovereign's life: who will court or befriend them, which offices they may
 * hold, how exposed they are to blows at home, and how the dice fall.
 *
 * Every threshold lives in this file so the rules can be read (and tuned) in
 * one place. The gates are deterministic and pure; nothing here touches the
 * random source of the game beyond the seeded rolls passed in by callers.
 */
import type { CharacterStats, DoctrinalOfficeId } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The neutral luck baseline every archetype starts from. */
export const LUCK_NEUTRAL = 6;
/** Each point of luck above/below neutral tilts the dice by this much (0..1 scale). */
export const LUCK_BIAS_PER_POINT = 0.025;
/** The largest tilt luck can ever apply to a single roll. */
export const LUCK_BIAS_CAP = 0.1;

// --- Courtship & friendship -------------------------------------------------
export const COURTSHIP_MIN_INTELLECT = 4;
export const COURTSHIP_MIN_CHARISMA = 5;
export const FRIENDSHIP_MIN_INTELLECT = 3;
export const FRIENDSHIP_MIN_CHARISMA = 4;

// --- Starting playable floors (prevents permanent marriage / Rank 3+ soft-locks)
export const PLAYABLE_INTELLECT_FLOOR = 5;
export const PLAYABLE_CHARISMA_FLOOR = 5;

// --- Offices ----------------------------------------------------------------
/** Offices of rank 3 and above demand a working mind. */
export const OFFICE_INTELLECT_RANK_FLOOR = 3;
export const OFFICE_MIN_INTELLECT = 5;
/** Political seats (councils, legislation, diplomacy, the throne) demand presence. */
export const POLITICAL_OFFICE_IDS: DoctrinalOfficeId[] = [
  'legifer',
  'consiliarius_ethicorum',
  'consiliarius_integritatis',
  'custos_umbrae',
  'diplomat',
  'imperator',
];
export const POLITICAL_MIN_CHARISMA = 5;
export const IMPERATOR_MIN_CHARISMA = 8;

// --- Household ---------------------------------------------------------------
/** A sovereign whose Might falls below this is exposed to violence at home. */
export const MIGHT_WEAK_THRESHOLD = 5;

/** A stat value, falling back to a neutral mid value for partial/legacy records. */
export function statValue(stats: Partial<CharacterStats> | undefined, key: keyof CharacterStats, fallback = 6): number {
  const v = stats?.[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

/** Luck, defaulting to the neutral baseline for saves made before luck existed. */
export function luckOf(stats: Partial<CharacterStats> | undefined): number {
  return statValue(stats, 'luck', LUCK_NEUTRAL);
}

/**
 * The tilt luck applies to a roll, in [-0.1, +0.1]. Positive means the dice
 * favour the sovereign; neutral luck (6) gives exactly zero, so unlucky and
 * lucky sovereigns differ only by how far their luck sits from the baseline.
 */
export function luckBias(stats: Partial<CharacterStats> | undefined): number {
  return clamp((luckOf(stats) - LUCK_NEUTRAL) * LUCK_BIAS_PER_POINT, -LUCK_BIAS_CAP, LUCK_BIAS_CAP);
}

/**
 * Tilt a deterministic roll in [0, 1) toward the favoured side. `favourLow`
 * means a low roll is the good outcome (e.g. a win that needs roll < chance).
 * With zero bias the roll is returned unchanged.
 */
export function favourRoll(roll: number, bias: number, favourLow: boolean): number {
  const tilted = favourLow ? roll - bias : roll + bias;
  return clamp(tilted, 0, 0.999999);
}

export interface StatGate {
  allowed: boolean;
  reason: string;
}

/** Whether a citizen will court the sovereign. Low intellect or charisma is refused. */
export function courtshipGate(stats: Partial<CharacterStats> | undefined, agentName: string, playerName: string): StatGate {
  const intellect = statValue(stats, 'intellect');
  const charisma = statValue(stats, 'charisma');
  if (intellect < COURTSHIP_MIN_INTELLECT) {
    return {
      allowed: false,
      reason: `${agentName} rebuffs you: “Your reasoning is too thin to hold a courtship, ${playerName}. Learn to argue before you court.” (Intellect ${intellect} < ${COURTSHIP_MIN_INTELLECT})`,
    };
  }
  if (charisma < COURTSHIP_MIN_CHARISMA) {
    return {
      allowed: false,
      reason: `${agentName} turns away: “No one will be wooed by a bearing so cold, ${playerName}.” (Charisma ${charisma} < ${COURTSHIP_MIN_CHARISMA})`,
    };
  }
  return { allowed: true, reason: '' };
}

/** Whether a citizen will befriend (converse with or swear a bond to) the sovereign. */
export function friendshipGate(stats: Partial<CharacterStats> | undefined, agentName: string): StatGate {
  const intellect = statValue(stats, 'intellect');
  const charisma = statValue(stats, 'charisma');
  if (intellect < FRIENDSHIP_MIN_INTELLECT) {
    return {
      allowed: false,
      reason: `${agentName} will not keep company with you: the conversation goes nowhere. (Intellect ${intellect} < ${FRIENDSHIP_MIN_INTELLECT})`,
    };
  }
  if (charisma < FRIENDSHIP_MIN_CHARISMA) {
    return {
      allowed: false,
      reason: `${agentName} finds no warmth in you and keeps their distance. (Charisma ${charisma} < ${FRIENDSHIP_MIN_CHARISMA})`,
    };
  }
  return { allowed: true, reason: '' };
}

/** The attribute shortfalls that bar the sovereign from a doctrinal office. Empty when eligible. */
export function officeAttributeShortfalls(
  officeId: DoctrinalOfficeId,
  rank: number,
  stats: Partial<CharacterStats> | undefined
): string[] {
  const reasons: string[] = [];
  const intellect = statValue(stats, 'intellect');
  const charisma = statValue(stats, 'charisma');

  if (rank >= OFFICE_INTELLECT_RANK_FLOOR && intellect < OFFICE_MIN_INTELLECT) {
    reasons.push(`Requires Intellect ${OFFICE_MIN_INTELLECT} for this seat (current: ${intellect}).`);
  }
  if (POLITICAL_OFFICE_IDS.includes(officeId)) {
    const need = officeId === 'imperator' ? IMPERATOR_MIN_CHARISMA : POLITICAL_MIN_CHARISMA;
    if (charisma < need) {
      reasons.push(
        officeId === 'imperator'
          ? `The throne requires Charisma ${need} to command the Forum (current: ${charisma}).`
          : `Political office requires Charisma ${need} (current: ${charisma}).`
      );
    }
  }
  return reasons;
}

/**
 * Exposure to violence at home, from 0 (strong enough to be left alone) upward.
 * Each point of Might below the threshold adds 10% exposure.
 */
export function weaknessExposure(stats: Partial<CharacterStats> | undefined): number {
  const might = statValue(stats, 'might');
  return Math.max(0, MIGHT_WEAK_THRESHOLD - might) * 0.1;
}
