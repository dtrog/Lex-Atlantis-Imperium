// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { projectAetherCycle } from './aetherCycle';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import { AETHER_HOARDING_THRESHOLD, AETHER_UPKEEP_PER_DRUG_LAB } from './financeEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const peaceful = (extra: Partial<CampaignState> = {}): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    nations: base.nations.map((n) => ({ ...n, stance: 'allied' as const })),
    ...extra,
  };
};

const plant = (output: number, sabotaged = false) => ({
  id: 'p1',
  name: 'Aether Coil',
  tier: 1,
  output,
  builtCycle: 0,
  sabotaged,
});

const lab = {
  id: 'lab1',
  name: 'Nocturne Still',
  level: 1,
  capacity: 2,
  assignedSlaveIds: [] as string[],
  assignedHeirIds: [] as string[],
  produces: 'soma' as const,
  purity: 80,
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['aether projection reports gain, upkeep, net, capacity and brownout', () => {
  const idle = projectAetherCycle(peaceful({ energyStockpile: 60 }));
  assert.deepEqual(
    { gain: idle.gain, upkeep: idle.upkeep.total, net: idle.net, capacity: idle.capacity },
    { gain: 0, upkeep: 0, net: 0, capacity: 300 },
    'an empty grid neither gains nor draws'
  );
  assert.equal(idle.projectedStock, 60);
  assert.equal(idle.deficit, false);

  const plantOnly = projectAetherCycle(peaceful({ energyStockpile: 60, powerPlants: [plant(20)] }));
  assert.equal(plantOnly.gain, 4, 'round(20 / 5)');
  assert.equal(plantOnly.upkeep.total, 1, 'one standing plant');
  assert.equal(plantOnly.net, 3);
  assert.equal(plantOnly.projectedStock, 63);

  const draining = projectAetherCycle(peaceful({ energyStockpile: 5, drugLabs: [lab] }));
  assert.equal(draining.upkeep.drugLabs, AETHER_UPKEEP_PER_DRUG_LAB);
  assert.equal(draining.net, -2);
  assert.equal(draining.deficit, false);
  assert.equal(draining.projectedStock, 3);

  const brownout = projectAetherCycle(peaceful({ energyStockpile: 1, drugLabs: [lab] }));
  assert.equal(brownout.deficit, true);
  assert.equal(brownout.unpaidUpkeep, 1);
  assert.equal(brownout.projectedStock, 0);
}],
  ['aether projection respects the storage cap and hoard decay', () => {
  const capped = projectAetherCycle(peaceful({ energyStockpile: 299, powerPlants: [plant(220)] }));
  assert.equal(capped.gain, 44);
  assert.equal(capped.deficit, false);
  assert.equal(capped.projectedStock, 299, 'accrual caps at 300, then 1 upkeep leaves 299');

  const hoard = projectAetherCycle(peaceful({ energyStockpile: 1000 }));
  assert.ok(hoard.hoardDecay > 0);
  assert.equal(hoard.hoardDecay, 25, '5% of the 500 above the threshold');
  assert.equal(hoard.projectedStock, 975);
  assert.equal(hoard.capacity, 300, 'legacy hoards still bleed toward the cap');

  const hoardWithGrid = projectAetherCycle(peaceful({ energyStockpile: 1000, powerPlants: [plant(220)] }));
  assert.equal(hoardWithGrid.gain, 44);
  assert.equal(hoardWithGrid.projectedStock, 299, 'an accruing cycle clamps the legacy hoard to capacity first');
}],
  ['advanceGlobalCycle charges facility upkeep after accrual (silent cycle)', () => {
  const noGrid = advanceGlobalCycle(peaceful({ energyStockpile: 100 }));
  assert.equal(noGrid.energyStockpile, 100, 'no facilities and no output changes nothing');

  const withPlant = advanceGlobalCycle(peaceful({ energyStockpile: 100, powerPlants: [plant(40)] }));
  assert.equal(withPlant.energyStockpile, 107, '100 + 8 accrued − 1 upkeep');

  const withLab = advanceGlobalCycle(peaceful({ energyStockpile: 100, drugLabs: [lab] }));
  assert.equal(withLab.energyStockpile, 98, '100 − 2 laboratory upkeep');

  const geneVats = advanceGlobalCycle(
    peaceful({
      energyStockpile: 100,
      eugenicsPolicy: { ...createInitialCampaign(PROFILE).eugenicsPolicy, active: true },
    })
  );
  assert.equal(geneVats.energyStockpile, 97, '100 − 3 heated gene-vats');

  const combined = advanceGlobalCycle(
    peaceful({
      energyStockpile: 100,
      powerPlants: [plant(40)],
      drugLabs: [lab],
      eugenicsPolicy: { ...createInitialCampaign(PROFILE).eugenicsPolicy, active: true },
    })
  );
  assert.equal(combined.energyStockpile, 102, '100 + 8 accrued − 1 − 2 − 3 upkeep');

  const brownout = advanceGlobalCycle(peaceful({ energyStockpile: 1, drugLabs: [lab] }));
  assert.equal(brownout.energyStockpile, 0, 'a grid that cannot pay floors at zero');
}],
  ['the projection matches the engine for a silent cycle', () => {
  const state = peaceful({ energyStockpile: 60, powerPlants: [plant(85)], drugLabs: [lab] });
  const projection = projectAetherCycle(state);
  assert.equal(advanceGlobalCycle(state).energyStockpile, projection.projectedStock);
  assert.equal(projection.capacity, 300);
  assert.equal(projection.hoardDecay, 0);
  assert.equal(AETHER_HOARDING_THRESHOLD, 500);
}],
];




test('aetherCycle.test.ts — 4 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'aetherCycle.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
