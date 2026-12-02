/** Moral alignment — a shared measure so good nations ally with good, evil with evil. */
import type { CampaignState } from './types';

export type MoralStance = 'good' | 'neutral' | 'evil';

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
