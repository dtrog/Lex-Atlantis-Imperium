/**
 * Doctrine stance — how the realm's conduct spreads abroad.
 *
 * Lex Atlantis §0.5 (no ethical scaffold overrides the Imperator) and §M.7
 * (ethics are voluntary and subordinate to the law): the doctrine a sovereign
 * spreads is decided by their CONDUCT (the tyranny axis), never by their
 * ethicalScore reputation. A tyrannical sovereign spreads Terror; a lenient
 * one spreads Reform. This keeps power engines free of the morality module
 * (§0.10 Lex Cloacae Immunitatis).
 */
import type { CampaignState } from './types';

export type DoctrineStance = 'reform' | 'terror';

/** Conduct-based doctrine: tyranny ≥ 25 means the realm rules by terror. */
export function doctrineStance(campaign: CampaignState): DoctrineStance {
  return (campaign.alignment?.tyranny ?? 0) >= 25 ? 'terror' : 'reform';
}
