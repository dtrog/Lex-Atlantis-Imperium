/**
 * The State Security Commission (§18.1) — every citizen under the watchers.
 *
 * Holding the Speculator office subjects the realm to State Control and
 * espionage each cycle. These agents master Zersetzung, sabotage and
 * counter-intelligence — everything that defines Markus Vellus — and are feared
 * second only to him.
 */
import type { CampaignState } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** State Control gained each cycle while holding the Speculator office. */
export const SPECULATOR_STATE_CONTROL_GAIN = 5;

export function isSpeculator(campaign: CampaignState): boolean {
  return campaign.currentOfficeId === 'speculator';
}

/** Each cycle the Commission tightens its grip on the citizenry. */
export function stepStateSecurity(campaign: CampaignState): CampaignState {
  if (!isSpeculator(campaign)) return campaign;
  const stateControl = clamp((campaign.stateControl ?? 0) + SPECULATOR_STATE_CONTROL_GAIN, 0, 100);
  return {
    ...campaign,
    stateControl,
    markusBriefing: `The Commissio Securitatis tightens its grip — State Control ${stateControl}%. Every citizen is watched; the spies report to you.`,
  };
}
