/** Moral alignment — a shared measure so good nations ally with good, evil with evil. */
import type { AICompanionId, CampaignState, CharacterStats, HouseSigilId, TraitId } from './types';
import { CHARACTER_TRAITS } from './lifeSimEngine';

export type MoralStance = 'good' | 'neutral' | 'evil';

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

/** How the rolled stats nudge the soul: charisma + resilience vs cunning. */
export function statMoralLean(stats: CharacterStats): number {
  const raw = Math.round((stats.charisma + stats.resilience - stats.cunning) / 3);
  return Math.max(-8, Math.min(8, raw));
}

/** The summed moral weight of the chosen traits. */
export function traitMoralShift(traitIds: TraitId[]): number {
  return (traitIds ?? []).slice(0, 2).reduce((sum, id) => {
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

/** The player's moral alignment, derived from their ethical score. */
export function moralAlignment(campaign: CampaignState): MoralStance {
  const e = campaign.ethicalScore ?? 0;
  if (e >= 30) return 'good';
  if (e <= -30) return 'evil';
  return 'neutral';
}

/**
 * Affinity 0..1 between two moral stances. Like matches like (1.0); a neutral
 * party bridges both (0.5); good and evil are natural enemies (0.0).
 */
export function moralAffinity(a: MoralStance, b: MoralStance): number {
  if (a === b) return 1;
  if (a === 'neutral' || b === 'neutral') return 0.5;
  return 0;
}

export function moralStanceLabel(stance: MoralStance | undefined): string {
  switch (stance) {
    case 'good': return 'Righteous';
    case 'evil': return 'Ruthless';
    default: return 'Unaligned';
  }
}
