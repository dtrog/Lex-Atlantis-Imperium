/**
 * Enemy attacks on the Imperium's infrastructure — power plants and data
 * sanctuaries. When the Imperium is threatened (hostile nations or high
 * Opposition), enemy operators may sabotage a plant (halving its output) or
 * breach a data sanctuary (losing energy stockpile). Fortification — a
 * Scientist's prerogative — suppresses attacks and repairs sabotage.
 *
 * Deterministic (seeded by cycle), like the rest of the engine.
 */
import type { CampaignState } from './types';
import { mulberry32 } from './lifeSimEngine';
import { canPerformAction } from './actionGating';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const FORTIFY_COST_DA = 120;
export const FORTIFY_CYCLES = 6;

/** Advance enemy infrastructure attacks one cycle. */
export function stepInfrastructureThreats(campaign: CampaignState): CampaignState {
  if ((campaign.infrastructureFortifiedCycles ?? 0) > 0) {
    return {
      ...campaign,
      infrastructureFortifiedCycles: (campaign.infrastructureFortifiedCycles ?? 0) - 1,
    };
  }

  const hostile = campaign.nations.filter((n) => n.stance === 'hostile').length;
  const threatened = hostile > 0 || (campaign.oppositionPower ?? 0) > 50;
  // Data sanctuaries exist before the first power plant: a plantless but
  // threatened imperium must still be breachable rather than immune.
  if (!threatened) return campaign;

  const rng = mulberry32(campaign.cycle * 7919 + hostile * 131 + (campaign.oppositionPower ?? 0) * 7);
  if (rng() >= 0.4) return campaign; // ~40% chance per threatened cycle

  if (rng() < 0.5) {
    // Sabotage a power plant — but never one already dark. If every plant is
    // sabotaged (or none stand yet), the raiders move on the data sanctuaries
    // instead of staging a no-op strike.
    const plants = campaign.powerPlants ?? [];
    const targets = plants
      .map((plant, index) => ({ plant, index }))
      .filter(({ plant }) => !plant.sabotaged);
    if (targets.length > 0) {
      const { plant, index } = targets[Math.floor(rng() * targets.length)];
      return {
        ...campaign,
        powerPlants: plants.map((p, i) => (i === index ? { ...p, sabotaged: true } : p)),
        markusBriefing: `Enemy saboteurs struck the ${plant.name}! Its output is halved until repaired.`,
      };
    }
  }

  // Breach a data sanctuary. Corrupt stockpile/dominance fields must not leak
  // NaN into the ledger; treat them as an empty, zeroed reserve.
  const stockpile = Number.isFinite(campaign.energyStockpile) ? Math.max(0, campaign.energyStockpile) : 0;
  const dominance = Number.isFinite(campaign.dominance) ? campaign.dominance : 0;
  const energyLoss = Math.min(stockpile, 20);
  return {
    ...campaign,
    energyStockpile: stockpile - energyLoss,
    dominance: clamp(dominance - 2, 0, 100),
    markusBriefing: `A data sanctuary was breached — ${energyLoss} energy lost to enemy operators (-2% Dominance).`,
  };
}

/** Fortify infrastructure (Scientist-gated) — suppresses attacks and repairs sabotage. */
export function fortifyInfrastructure(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canPerformAction(campaign, 'power_plant');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < FORTIFY_COST_DA) {
    return { state: campaign, ok: false, message: `Requires ${FORTIFY_COST_DA} DA.` };
  }
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - FORTIFY_COST_DA,
      infrastructureFortifiedCycles: FORTIFY_CYCLES,
      powerPlants: (campaign.powerPlants ?? []).map((p) => ({ ...p, sabotaged: false })),
      markusBriefing: `Infrastructure fortifications raised — enemy attacks suppressed for ${FORTIFY_CYCLES} cycles.`,
    },
    ok: true,
    message: `Infrastructure fortified for ${FORTIFY_CYCLES} cycles.`,
  };
}
