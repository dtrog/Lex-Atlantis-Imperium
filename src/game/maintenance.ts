/**
 * Recurring maintenance obligations — standing good-works the sovereign has
 * committed to fund from the imperial treasury every cycle. Funded obligations
 * are quietly maintained; an obligation that goes underfunded for two or more
 * consecutive cycles decays into public opposition.
 */
import type { CampaignState, MaintenanceObligation } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Add a standing maintenance obligation (missedCycles always starts at 0). */
export function addMaintenance(
  campaign: CampaignState,
  ob: Omit<MaintenanceObligation, 'missedCycles'>
): CampaignState {
  const obligations = campaign.maintenanceObligations ?? [];
  const obligation: MaintenanceObligation = {
    ...ob,
    id: uniqueMaintenanceId(ob.id, campaign.cycle, obligations),
    missedCycles: 0,
  };
  return { ...campaign, maintenanceObligations: [...obligations, obligation] };
}

/** Guarantee a collision-free id for an incoming obligation. */
function uniqueMaintenanceId(
  base: string,
  cycle: number,
  existing: MaintenanceObligation[]
): string {
  const seed = base.length > 0 ? base : `maint_${cycle}`;
  if (!existing.some((o) => o.id === seed)) return seed;
  let suffix = 2;
  while (existing.some((o) => o.id === `${seed}_${suffix}`)) suffix += 1;
  return `${seed}_${suffix}`;
}

/**
 * Charge every standing obligation from the imperial treasury. Funded
 * obligations reset their missed-cycle counter; an obligation that goes
 * unfunded for two or more consecutive cycles decays into public opposition.
 */
export function applyMaintenance(campaign: CampaignState): {
  state: CampaignState;
  notices: string[];
} {
  const notices: string[] = [];
  let treasury = campaign.imperialTreasury ?? 0;
  let oppositionPower = campaign.oppositionPower ?? 0;

  const obligations = (campaign.maintenanceObligations ?? []).map((ob) => {
    if (treasury >= ob.costPerCycle) {
      treasury -= ob.costPerCycle;
      notices.push(`Maintained: ${ob.label}.`);
      return { ...ob, missedCycles: 0 };
    }
    const missedCycles = (ob.missedCycles ?? 0) + 1;
    if (missedCycles >= 2) {
      oppositionPower = clamp(oppositionPower + 5 + missedCycles, 0, 100);
      notices.push(`${ob.label} fell into ruin; the people remember.`);
    }
    return { ...ob, missedCycles };
  });

  return {
    state: {
      ...campaign,
      imperialTreasury: treasury,
      oppositionPower,
      maintenanceObligations: obligations,
    },
    notices,
  };
}
