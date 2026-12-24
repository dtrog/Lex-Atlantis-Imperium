// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 90 — W2-ECON-03: the reduced-ration choice carries a recurring per-cycle
 * cost. A half-starved working slave (`rations: 'reduced'`) banks half the
 * income (floored), so the 1 grain/cycle the cheap ration saves — worth
 * 1.6 DA at SLAVE_GRAIN_PRICE / SLAVE_GRAIN_BATCH — is paid back in lost
 * wages. Over ten cycles `all_full` comes out ahead of `all_reduced` net of
 * grain value.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  SLAVE_GRAIN_BATCH,
  SLAVE_GRAIN_PRICE,
  SLAVE_REDUCED_RATION_INCOME_DIVISOR,
  setSlaveRationPolicy,
  slaveIncome,
  stepSlaveEconomy,
} from './slaveEconomyEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

/** One working slave (workRate 40, health 80) and ten cycles of grain: the Wave-87 measurement. */
const basePen = (): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  vetting: { ...createInitialCampaign(PROFILE).vetting, completed: true, duelWon: true },
  currentOfficeId: 'civis',
  unlockedOfficeIds: ['aspirans', 'civis'],
  cycle: 1,
  dinarii: 100,
  foodStockpile: 1000,
  slaves: [
    {
      id: 'slave_ration',
      name: 'Draven the Harvester',
      gender: 'male',
      origin: 'Test',
      capturedCycle: 0,
      stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
      working: true,
      health: 80,
      workRate: 40,
      rations: 'full',
    },
  ],
});

const advanceTenCycles = (policy: 'all_full' | 'all_reduced'): CampaignState => {
  let state = setSlaveRationPolicy(basePen(), policy).state;
  for (let i = 0; i < 10; i += 1) state = stepSlaveEconomy(state);
  return state;
};

const GRAIN_VALUE_DA = SLAVE_GRAIN_PRICE / SLAVE_GRAIN_BATCH;

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['reduced rations halve a working slave’s income every cycle', () => {
  assert.equal(SLAVE_REDUCED_RATION_INCOME_DIVISOR, 2, 'the reduced-ration income divisor');
  const full = basePen().slaves[0];
  assert.equal(slaveIncome(full), 4, 'workRate 40 on full rations: 2 + floor(40 / 20) = 4 DA');
  assert.equal(slaveIncome({ ...full, rations: 'reduced' }), 2, 'reduced rations: floor(4 / 2) = 2 DA');
  assert.equal(slaveIncome({ ...full, rations: 'reduced', workRate: 100 }), 3, 'workRate 100: floor(7 / 2) = 3 DA');
  assert.equal(slaveIncome({ ...full, working: false, rations: 'reduced' }), 0, 'idle slaves still earn nothing');
}],
  ['ten cycles: all_full comes out ahead of all_reduced net of grain value', () => {
  const start = basePen();
  const full = advanceTenCycles('all_full');
  const reduced = advanceTenCycles('all_reduced');

  assert.equal(full.dinarii - start.dinarii, 40, 'all_full: 10 × 4 DA');
  assert.equal(reduced.dinarii - start.dinarii, 20, 'all_reduced: 10 × 2 DA');
  assert.equal(full.foodStockpile, 990, 'all_full: 1 yielded − 2 eaten per cycle → 1000 − 10 grain');
  assert.equal(reduced.foodStockpile, 1000, 'all_reduced: 1 tended pays the 1 reduced-ration meal');
  assert.equal(full.slaves[0].health, 80, 'full rations leave the worker unharmed');
  assert.equal(reduced.slaves[0].health, 80, 'the recurring cost is income, not health');
  assert.equal(full.slaves.length, 1, 'the full-ration worker lives');
  assert.equal(reduced.slaves.length, 1, 'the reduced-ration worker lives');

  assert.equal(GRAIN_VALUE_DA, 1.6, '25 grain costs 40 DA → 1.6 DA per grain');
  const netWorth = (state: CampaignState) => state.dinarii + state.foodStockpile * GRAIN_VALUE_DA;
  const startNet = netWorth(start);
  const fullNet = netWorth(full) - startNet;
  const reducedNet = netWorth(reduced) - startNet;

  assert.equal(fullNet, 40 - 10 * GRAIN_VALUE_DA, 'all_full: +40 DA wages, −10 grain (16 DA) → +24 DA net');
  assert.equal(reducedNet, 20, 'all_reduced: +20 DA wages, grain unchanged → +20 DA net');
  assert.ok(
    fullNet > reducedNet,
    `all_full must out-earn all_reduced net of grain value: ${fullNet} vs ${reducedNet}`
  );
  assert.equal(fullNet - reducedNet, 4, 'all_full is ahead by 4 DA over ten cycles');
}],
];


test('wave90ReducedRationCost.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave90ReducedRationCost.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
