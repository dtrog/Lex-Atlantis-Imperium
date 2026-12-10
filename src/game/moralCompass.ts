/**
 * The moral compass at character creation — traits, rolled stats, lineage and
 * companion. This is the ONLY place the canonical power engines may touch the
 * Codex Morum (§0.10 Lex Cloacae Immunitatis): it computes the starting
 * reputation, never a power outcome. Power engines must import from here, not
 * from `morality` (see doctrineQuarantine.test.ts).
 */
import type { AICompanionId, CharacterStats, HouseSigilId, TraitId } from './types';
import { CHARACTER_TRAITS } from './lifeSimEngine';

/** The moral leanings of each house sigil (lineage). */
export const SIGIL_MORAL: Record<HouseSigilId, { delta: number; label: string }> = {
  aquila: { delta: 5, label: 'Imperial Order' },
  trident: { delta: -6, label: 'Naval Ruthlessness' },
  scales: { delta: 10, label: 'Lex Justice' },
  eclipse: { delta: -12, label: 'Umbra Shadow' },
};

/** The moral leanings of each Successor AI companion. */
export const COMPANION_MORAL: Record<AICompanionId, { delta: number; label: string }> = {
  justiciar: { delta: 6, label: 'Lawful Arbitrator' },
  sentinel: { delta: 10, label: 'Protective Guardian' },
  logician: { delta: 0, label: 'Cold Logician' },
  markus: { delta: 0, label: 'Shadow Chancellor' },
};

/**
 * A NaN stat (corrupt save, LLM-rolled citizen) must not poison the compass.
 * ±Infinity is left intact so the final clamp still sends it to ±8.
 */
const safeStat = (value: number | undefined): number =>
  typeof value === 'number' && !Number.isNaN(value) ? value : 0;

/** How the rolled stats nudge the soul: charisma + resilience vs cunning. */
export function statMoralLean(stats: CharacterStats): number {
  const raw = Math.round(
    (safeStat(stats?.charisma) + safeStat(stats?.resilience) - safeStat(stats?.cunning)) / 3
  );
  return Math.max(-8, Math.min(8, raw));
}

/** The summed moral weight of the chosen traits. */
export function traitMoralShift(traitIds: TraitId[]): number {
  const chosen = Array.isArray(traitIds) ? traitIds.slice(0, 2) : [];
  return chosen.reduce((sum, id) => {
    const def = CHARACTER_TRAITS.find((t) => t.id === id);
    return sum + (def?.ethicalShift ?? 0);
  }, 0);
}

export interface MoralCompassPart {
  source: string;
  delta: number;
  label: string;
}

export interface MoralCompass {
  score: number; // -100 (extreme evil) .. +100 (pure good)
  parts: MoralCompassPart[];
}

/**
 * The full moral compass at character creation: traits + stats + lineage
 * (sigil) + AI companion. Returns the score and a labelled breakdown so the
 * player sees exactly what destines them on the evil ↔ good range.
 */
export function computeMoralCompass(
  traitIds: TraitId[],
  sigilId: HouseSigilId,
  companionId: AICompanionId,
  stats: CharacterStats
): MoralCompass {
  const traitDelta = traitMoralShift(traitIds);
  const statDelta = statMoralLean(stats);
  const sigil = SIGIL_MORAL[sigilId] ?? SIGIL_MORAL.aquila;
  const comp = COMPANION_MORAL[companionId] ?? COMPANION_MORAL.logician;

  const parts: MoralCompassPart[] = [
    { source: 'Traits', delta: traitDelta, label: 'Chosen traits' },
    { source: 'Stats', delta: statDelta, label: 'Charisma + Resilience vs Cunning' },
    { source: 'Lineage', delta: sigil.delta, label: sigil.label },
    { source: 'Companion', delta: comp.delta, label: comp.label },
  ];
  const score = Math.max(-100, Math.min(100, traitDelta + statDelta + sigil.delta + comp.delta));
  return { score, parts };
}
