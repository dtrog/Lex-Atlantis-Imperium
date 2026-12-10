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
/**
 * NaN guard for corrupt/legacy saves. Unlike a strict finite floor, ±Infinity
 * is left intact so the clamp below sends it to the correct end of the range.
 */
const safe = (value: number | undefined, fallback = 0): number =>
  typeof value === 'number' && !Number.isNaN(value) ? value : fallback;

/** State Control gained each cycle while holding the Speculator office. */
export const SPECULATOR_STATE_CONTROL_GAIN = 5;

export function isSpeculator(campaign: CampaignState): boolean {
  return campaign.currentOfficeId === 'speculator';
}

/** DA cost of a Commission-wide surveillance sweep. */
export const SURVEILLANCE_SWEEP_COST = 120;

/**
 * The amount of Opposition suppression a given State Control value applies each
 * cycle (0-5). The integrator subtracts this from Opposition growth in the
 * strategyEngine cycle step.
 */
export function stateControlSuppression(stateControl: number): number {
  return Math.round(clamp(safe(stateControl), 0, 100) / 20);
}

/**
 * Each cycle the Commission tightens its grip on the citizenry — which in turn
 * suppresses Opposition growth via {@link stateControlSuppression} (applied by
 * the strategyEngine cycle step, not here).
 */
export function stepStateSecurity(campaign: CampaignState): CampaignState {
  if (!isSpeculator(campaign)) return campaign;
  const stateControl = clamp(safe(campaign.stateControl) + SPECULATOR_STATE_CONTROL_GAIN, 0, 100);
  const line = `The Commissio Securitatis tightens its grip — State Control ${stateControl}%. Every citizen is watched; the spies report to you.`;
  return {
    ...campaign,
    stateControl,
    // Append rather than replace: the cycle step may already carry finance,
    // consequence and mood briefings from earlier engines.
    markusBriefing: [campaign.markusBriefing, line].filter(Boolean).join(' '),
  };
}

/**
 * A Commission-wide surveillance sweep: purge informants, silence dissent and
 * cool the throne's suspicion of the player — at the cost of coin and liberty.
 */
export function conductSurveillanceSweep(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  if (!isSpeculator(campaign) && campaign.currentOfficeId !== 'imperator') {
    return { state: campaign, ok: false, message: 'Requires the Speculator office (or the Imperator).' };
  }
  if (safe(campaign.stateControl) < 25) {
    return { state: campaign, ok: false, message: 'Requires State Control 25 or higher.' };
  }
  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < SURVEILLANCE_SWEEP_COST) {
    return { state: campaign, ok: false, message: `Requires ${SURVEILLANCE_SWEEP_COST} DA.` };
  }
  const message = 'Surveillance sweep: -5 Imperial Suspicion, -3 Opposition, +2 Tyranny.';
  const state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii - SURVEILLANCE_SWEEP_COST,
    imperialSuspicion: clamp(safe(campaign.imperialSuspicion) - 5, 0, 100),
    oppositionPower: clamp(safe(campaign.oppositionPower, 50) - 3, 0, 100),
    alignment: { ...campaign.alignment, tyranny: safe(campaign.alignment?.tyranny) + 2 },
    markusBriefing: [campaign.markusBriefing, message].filter(Boolean).join(' '),
  };
  return { state, ok: true, message };
}
