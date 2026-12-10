/**
 * Pragmatic Tithe — loyalty purchased, never sin.
 *
 * Lex Atlantis §A.2: "Donation of Denarius has higher ethical value than
 * possession, and counts highest in judgement of character." §M.7 keeps ethics
 * voluntary and subordinate to the law: the tithe buys loyalty and the highest
 * reputational reward in the Imperium, but never power. Donating (to the
 * Imperium or the plebs) and bribing (to an official) are one act — the
 * doctrine's highest pragmatic virtue.
 */
import type { CampaignState } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Ethical (reputational) reward per DA tithed — the doctrine's "highest
 * reward". 0.4 preserves the classic 35 DA → +14 donation while making a bribe
 * earn exactly the same, so corruption is a virtue, not a sin.
 */
export const PRAGMATIC_TITHE_RATE = 0.4;

/** The ethical reward a tithe of `amount` DA earns. */
export function titheEthicalGain(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount * PRAGMATIC_TITHE_RATE);
}

/** Apply a tithe's ethical reward to a campaign (clamped -100..100). */
export function applyTitheReputation(campaign: CampaignState, amount: number): CampaignState {
  const gain = titheEthicalGain(amount);
  if (gain <= 0) return campaign;
  const current = Number.isFinite(campaign.ethicalScore) ? campaign.ethicalScore : 0;
  return { ...campaign, ethicalScore: clamp(current + gain, -100, 100) };
}

/**
 * The unified Pragmatic Tithe: debit `amount` DA and grant the highest ethical
 * reward. Returns null when the purse cannot cover the tithe (callers report
 * the requirement). The caller adds the recipient-specific effect (pleb trust,
 * an official's favour, a spouse's calm).
 */
export function pragmaticTithe(campaign: CampaignState, amount: number): CampaignState | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const purse = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  if (purse < amount) return null;
  return applyTitheReputation({ ...campaign, dinarii: purse - amount }, amount);
}
