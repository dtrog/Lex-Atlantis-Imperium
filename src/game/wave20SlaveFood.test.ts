// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  SLAVE_GRAIN_BATCH,
  SLAVE_GRAIN_CAP,
  SLAVE_GRAIN_PRICE,
  assignSlaveToWork,
  buySlaveGrain,
  disciplineSlave,
  slaveFoodYield,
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

const withSlave = (): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  vetting: { ...createInitialCampaign(PROFILE).vetting, completed: true, duelWon: true },
  currentOfficeId: 'civis',
  unlockedOfficeIds: ['aspirans', 'civis'],
  cycle: 1,
  slaves: [
    {
      id: 'slave_food',
      name: 'Draven the Harvester',
      gender: 'male',
      origin: 'Test',
      capturedCycle: 0,
      stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
      working: false,
      health: 80,
      workRate: 40,
      rations: 'full',
    },
  ],
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['working slaves tend grain; idle slaves do not', () => {
  const idle = withSlave().slaves[0];
  assert.equal(slaveFoodYield(idle), 0);
  const working = assignSlaveToWork(withSlave(), 'slave_food').slaves[0];
  assert.equal(slaveFoodYield(working), 1);
  assert.equal(slaveFoodYield({ ...working, health: 0 }), 0, 'a dead worker does not tend the fields');
}],
  ['a working full-ration slave eats two grain but tends one, so the granary drains slower', () => {
  const base = { ...assignSlaveToWork(withSlave(), 'slave_food'), foodStockpile: 10 };
  const stepped = stepSlaveEconomy(base);
  assert.equal(stepped.foodStockpile, 9, '10 + 1 tended − 2 eaten = 9');
  assert.equal(stepped.dinarii, base.dinarii + 4, 'the working slave still earns');
  assert.equal(stepped.slaves[0].health, 80, 'a fed working slave is unharmed');
  assert.match(stepped.markusBriefing ?? '', /tended 1 grain and consumed 2 food/);
}],
  ['a working slave on reduced rations can feed their own keep from the fields', () => {
  const base = disciplineSlave(
    { ...assignSlaveToWork(withSlave(), 'slave_food'), foodStockpile: 0 },
    'slave_food',
    'eat_less'
  );
  const stepped = stepSlaveEconomy(base);
  assert.equal(stepped.foodStockpile, 0, '1 tended pays the 1 reduced-ration cost exactly');
  assert.equal(stepped.slaves.length, 1, 'the worker survives the empty granary');
  assert.equal(stepped.slaves[0].health, 76, 'only the discipline cost applies, not starvation');
}],
  ['an idle full-ration slave still starves when neither granary nor fields can pay', () => {
  const base = { ...withSlave(), foodStockpile: 0 };
  const stepped = stepSlaveEconomy(base);
  assert.equal(stepped.slaves.length, 1);
  assert.equal(stepped.slaves[0].health, 62, '80 − max(3, round(18 × 1/1))');
  assert.match(stepped.markusBriefing ?? '', /granary ran short/);
}],
  ['the grain market sells a 25-grain batch for 40 DA without mutating the campaign', () => {
  const base = { ...withSlave(), foodStockpile: 10, dinarii: 100 };
  const bought = buySlaveGrain(base);
  assert.equal(bought.ok, true, bought.message);
  assert.equal(bought.state.foodStockpile, 10 + SLAVE_GRAIN_BATCH);
  assert.equal(bought.state.dinarii, 100 - SLAVE_GRAIN_PRICE);
  assert.equal(bought.message, 'Bought 25 grain for 40 DA — the pens are fed.');
  assert.equal(base.foodStockpile, 10, 'input food untouched');
  assert.equal(base.dinarii, 100, 'input purse untouched');
}],
  ['the grain market refuses an empty purse, a full granary, and handles corrupt stock safely', () => {
  const poor = buySlaveGrain({ ...withSlave(), foodStockpile: 0, dinarii: SLAVE_GRAIN_PRICE - 1 });
  assert.equal(poor.ok, false);
  assert.equal(poor.message, `Requires ${SLAVE_GRAIN_PRICE} DA to buy grain.`);
  assert.equal(poor.state.dinarii, SLAVE_GRAIN_PRICE - 1, 'failed purchase leaves state untouched');

  const fullBase = { ...withSlave(), foodStockpile: SLAVE_GRAIN_CAP, dinarii: 100 };
  const full = buySlaveGrain(fullBase);
  assert.equal(full.ok, false);
  assert.equal(full.message, 'The granary is already full.');
  assert.equal(full.state, fullBase);

  const nearFull = buySlaveGrain({
    ...withSlave(),
    foodStockpile: SLAVE_GRAIN_CAP - 10,
    dinarii: 100,
  });
  assert.equal(nearFull.ok, true);
  assert.equal(nearFull.state.foodStockpile, SLAVE_GRAIN_CAP, 'the batch is capped at the granary ceiling');
  assert.equal(nearFull.state.dinarii, 60, 'the full batch price is still paid');

  const corrupt = buySlaveGrain({ ...withSlave(), foodStockpile: Number.NaN, dinarii: 100 });
  assert.equal(corrupt.ok, true);
  assert.equal(corrupt.state.foodStockpile, SLAVE_GRAIN_BATCH, 'a non-finite stock cannot poison the granary');
  assert.equal(corrupt.state.dinarii, 60);
}],
];






test('wave20SlaveFood.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave20SlaveFood.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
