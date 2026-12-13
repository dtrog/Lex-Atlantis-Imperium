/**
 * Aether cycle projection — one shared calculation for the engine, the War
 * Table grid readout and the tests. Order matches `advanceGlobalCycle`:
 *   accrue (capped) → charge facility upkeep → bleed hoarded excess.
 */
import type { CampaignState } from './types';
import {
  aetherHoardingDecay,
  aetherUpkeep,
  type AetherUpkeepBreakdown,
} from './financeEngine';
import { aetherCapacity, energyAccrualPerCycle } from './diplomacyEngine';

export interface AetherCycleProjection {
  /** Gross Aether gained next cycle (plant output / 5 + Quantum Gate trickle). */
  gain: number;
  /** Deterministic facility upkeep for the next cycle. */
  upkeep: AetherUpkeepBreakdown;
  /** gain − upkeep; negative means the grid draws down the reserve. */
  net: number;
  /** Storage cap after tech (300 / 500). */
  capacity: number;
  /** Aether bled from a hoard above 500 (0 for reserves inside the cap). */
  hoardDecay: number;
  /** Reserve expected after one silent cycle. */
  projectedStock: number;
  /** True when the reserve cannot cover next cycle's upkeep (brownout). */
  deficit: boolean;
  /** Aether the facilities cannot cover this cycle (0 unless deficit). */
  unpaidUpkeep: number;
}

export function projectAetherCycle(campaign: CampaignState): AetherCycleProjection {
  const gain = energyAccrualPerCycle(campaign);
  const upkeep = aetherUpkeep(campaign);
  const capacity = aetherCapacity(campaign);
  const stock = Number.isFinite(campaign.energyStockpile)
    ? Math.max(0, campaign.energyStockpile)
    : 0;
  // Mirror accrueEnergy exactly: it is a no-op when nothing is gained, so an
  // over-cap legacy hoard is only clamped on a cycle that actually accrues.
  const afterAccrual = gain > 0 ? Math.min(capacity, stock + gain) : stock;
  const unpaidUpkeep = Math.max(0, upkeep.total - afterAccrual);
  const afterUpkeep = Math.max(0, afterAccrual - upkeep.total);
  const hoardDecay = aetherHoardingDecay(afterUpkeep);
  return {
    gain,
    upkeep,
    net: gain - upkeep.total,
    capacity,
    hoardDecay,
    projectedStock: Math.max(0, afterUpkeep - hoardDecay),
    deficit: unpaidUpkeep > 0,
    unpaidUpkeep,
  };
}
