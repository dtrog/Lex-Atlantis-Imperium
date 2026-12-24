// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  assignSlaveToWork,
  disciplineSlave,
  killSlave,
  sellSlave,
  buySlave,
  tradeSlave,
  stepSlaveEconomy,
  slaveIncome,
  slaveFoodCost,
  slaveValue,
  SLAVE_MARKET_PRICE,
  SLAVE_MARKET_RESALE_CAP,
} from './slaveEconomyEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const withSlave = (): CampaignState => {
  const state = createInitialCampaign(PROFILE);
  return {
    ...state,
    vetting: { ...state.vetting, completed: true, duelWon: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    // The slave pens themselves unlock at Hegemon; market purchases are gated.
    dominance: 50,
    cycle: 1,
    slaves: [
      {
        id: 'slave_test',
        name: 'Draven 1-1',
        gender: 'male',
        origin: 'Test',
        capturedCycle: 0,
        stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
        working: false,
        health: 85,
        workRate: 40,
        rations: 'full',
      },
    ],
  };
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['slaves work for income and cost food', () => {
  let state = withSlave();
  const idle = slaveIncome(state.slaves[0]);
  assert.equal(idle, 0, 'idle slave earns nothing');

  state = assignSlaveToWork(state, 'slave_test');
  assert.ok(state.slaves[0].working);
  assert.ok(slaveIncome(state.slaves[0]) > 0, 'working slave earns');
  assert.equal(slaveFoodCost(state.slaves[0]), 2, 'working slave eats 2 food');
}],
  ['discipline, sell, buy and kill slaves', () => {
  let state = withSlave();
  state = disciplineSlave(state, 'slave_test', 'work_harder');
  assert.ok(state.slaves[0].workRate > 40, 'worked harder');
  assert.ok(state.slaves[0].health < 85, 'overwork costs health');

  state = disciplineSlave(state, 'slave_test', 'eat_less');
  assert.equal(state.slaves[0].rations, 'reduced');

  const sold = sellSlave(state, 'slave_test');
  assert.equal(sold.ok, true);
  assert.equal(sold.state.slaves.length, 0);
  assert.ok(sold.state.dinarii > state.dinarii, 'sale yields DA');

  const bought = buySlave({ ...sold.state, dinarii: 1000 });
  assert.equal(bought.ok, true);
  assert.equal(bought.state.slaves.length, 1);

  const killed = killSlave(bought.state, bought.state.slaves[0].id);
  assert.equal(killed.slaves.length, 0, 'killed');
  assert.ok(killed.ethicalScore < bought.state.ethicalScore, 'killing stains the soul');
}],
  ['starving or overworking slaves makes them perish', () => {
  let state = withSlave();
  state = assignSlaveToWork(state, 'slave_test');
  state = disciplineSlave(state, 'slave_test', 'work_harder'); // workRate 60
  state = disciplineSlave(state, 'slave_test', 'work_harder'); // workRate 80 (overwork > 60)
  state = { ...state, foodStockpile: 0 };
  const stepped = stepSlaveEconomy(state);
  assert.ok(stepped.slaves[0].health < 80, 'overwork + starvation drains health');
}],
  ['captives fetch the full appraisal but auction stock carries the resale cap', () => {
  const state = withSlave();
  const captive = { ...state.slaves[0], origin: 'Europan Regulatory Directorate', health: 85, workRate: 40 };
  const freshBought = { ...state.slaves[0], origin: 'Market Auction', health: 80, workRate: 40 };
  const maxedCaptive = { ...captive, health: 100, workRate: 100 };

  assert.equal(slaveValue(captive), 85, 'fresh raid captive appraises at 85');
  assert.equal(slaveValue(maxedCaptive), 100, 'a maxed captive appraises at 100');
  assert.equal(slaveValue(freshBought), SLAVE_MARKET_RESALE_CAP, 'auction stock is capped below its 60 DA purchase price');
}],
  ['slave value rounds each term before summing (§IV market valuation)', () => {
  // workRate 43 → 8.6 → 9; health 88 → 17.6 → 18; 60 + 9 + 18 = 87.
  // Rounding the whole sum (60 + 8.6 + 17.6 = 86.2 → 86) would undercount by 1 DA.
  const oddball = { ...withSlave().slaves[0], origin: 'Europan Regulatory Directorate', workRate: 43, health: 88 };
  assert.equal(slaveValue(oddball), 87, 'each appraisal term rounds independently');
  const oddballAuction = { ...oddball, origin: 'Market Auction' };
  assert.equal(slaveValue(oddballAuction), SLAVE_MARKET_RESALE_CAP, 'the resale cap still applies after per-term rounding');
}],
  ['auction stock cannot be arbitraged by selling or trading it back', () => {
  const base = { ...withSlave(), dinarii: 1000 };
  const bought = buySlave(base);
  assert.equal(bought.ok, true, bought.message);
  const boughtId = bought.state.slaves[bought.state.slaves.length - 1].id;

  // Discipline is free and immediate, so a buffed auction slave would appraise
  // at 97; the resale cap must still hold.
  let buffed = bought.state;
  for (let i = 0; i < 3; i += 1) buffed = disciplineSlave(buffed, boughtId, 'work_harder');
  for (let i = 0; i < 3; i += 1) buffed = disciplineSlave(buffed, boughtId, 'eat_more');
  const buffedSlave = buffed.slaves.find((s) => s.id === boughtId)!;
  assert.ok(buffedSlave.workRate >= 100, 'the slave was buffed to max workRate');

  const sold = sellSlave(buffed, boughtId);
  assert.equal(sold.ok, true, sold.message);
  assert.ok(sold.state.dinarii < base.dinarii, 'a buy -> sell round trip is a loss');

  const bought2 = buySlave({ ...base, dinarii: 1000 });
  const id2 = bought2.state.slaves[bought2.state.slaves.length - 1].id;
  const traded = tradeSlave(bought2.state, id2, base.nations[0].id);
  assert.equal(traded.ok, true, traded.message);
  assert.ok(traded.state.dinarii < 1000, 'trading auction stock back is also a loss');
  assert.equal(
    traded.state.dinarii,
    base.dinarii - SLAVE_MARKET_PRICE + SLAVE_MARKET_RESALE_CAP,
    'the foreign premium is added inside the 59 DA cap'
  );
}],
  ['trading a raid captive pays the full appraisal plus the foreign premium', () => {
  const state = withSlave();
  const nation = state.nations[0];
  const captive = { ...state.slaves[0], origin: 'Europan Regulatory Directorate', health: 85, workRate: 40 };
  const withCaptive: CampaignState = { ...state, slaves: [captive] };
  const expected = slaveValue(captive) + Math.round(nation.tradeValue * 0.2);
  assert.equal(slaveValue(captive), 85, 'the raid captive appraises at 85');

  const traded = tradeSlave(withCaptive, captive.id, nation.id);
  assert.equal(traded.ok, true, traded.message);
  assert.equal(traded.state.dinarii, withCaptive.dinarii + expected, 'captives keep the full appraisal');
  assert.equal(
    traded.state.nations.find((n) => n.id === nation.id)!.stability,
    Math.min(100, nation.stability + 2),
    'the trading partner gains +2 Stability'
  );
}],
  ['killing a slave files a severity-35 slavery atrocity debt due next cycle', () => {
  const state: CampaignState = { ...withSlave(), cycle: 7 };
  const tyranny = state.alignment.tyranny;
  const shadow = state.alignment.shadow;
  const killed = killSlave(state, 'slave_test');

  assert.equal(killed.ethicalScore, state.ethicalScore - 6, 'killing costs 6 Ethical Score');
  assert.equal(killed.alignment.tyranny, tyranny + 3, 'killing adds 3 Tyranny');
  assert.equal(killed.alignment.shadow, shadow + 2, 'killing adds 2 Shadow');
  const debt = killed.atrocityDebts!.find((d) => d.kind === 'slavery');
  assert.ok(debt, 'a slavery atrocity debt is queued');
  assert.equal(debt.severity, 35);
  assert.equal(debt.dueCycle, 8, 'severity 35 comes due the next cycle');
}],
  ['a corrupt negative granary cannot divide by zero on a zero-food pen', () => {
  const state = withSlave();
  const reducedIdle: CampaignState = {
    ...state,
    foodStockpile: -5,
    slaves: state.slaves.map((s) => ({ ...s, working: false, rations: 'reduced' as const })),
  };
  assert.equal(slaveFoodCost(reducedIdle.slaves[0]), 0, 'reduced idle rations cost no food');

  const stepped = stepSlaveEconomy(reducedIdle);
  assert.equal(stepped.slaves.length, 1, 'the slave survives an empty granary');
  assert.equal(stepped.foodStockpile, 0, 'negative stock is clamped to empty');
  assert.ok(Number.isFinite(stepped.slaves[0].health));
}],
  ['selling a slave and buying again in the same cycle never reuses an id', () => {
  const base = {
    ...createInitialCampaign(PROFILE),
    vetting: { ...createInitialCampaign(PROFILE).vetting, completed: true },
    dominance: 50,
    dinarii: 1000,
    slaves: [] as CampaignState['slaves'],
  };
  const first = buySlave(base);
  assert.equal(first.ok, true, first.message);
  const second = buySlave(first.state);
  assert.equal(second.ok, true, second.message);
  const firstId = first.state.slaves[0].id;
  const secondId = second.state.slaves.find((s) => s.id !== firstId)!.id;
  assert.notEqual(firstId, secondId);

  const sold = sellSlave(second.state, firstId);
  assert.equal(sold.ok, true, sold.message);
  const third = buySlave(sold.state);
  assert.equal(third.ok, true, third.message);
  const ids = third.state.slaves.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'every bought slave keeps a unique id');
}],
  ['auction purchases skip names already used by another slave', () => {
  const base = withSlave();
  const state: CampaignState = {
    ...base,
    dinarii: 1000,
    // The name the old allocator would have generated for bought index 1.
    slaves: base.slaves.map((s) => ({ ...s, name: 'Corvus 1-2' })),
  };
  const bought = buySlave(state);
  assert.equal(bought.ok, true, bought.message);
  const names = bought.state.slaves.map((s) => s.name);
  assert.equal(new Set(names).size, names.length, 'a market purchase never repeats a display name');
  assert.notEqual(bought.state.slaves[1].name, 'Corvus 1-2');
  assert.match(bought.state.slaves[1].name, /^Sabina 1-3$/);
}],
  ['selling the last bought slave and buying again never reissues its id, name or active status', () => {
  const base = {
    ...createInitialCampaign(PROFILE),
    vetting: { ...createInitialCampaign(PROFILE).vetting, completed: true },
    dominance: 50,
    dinarii: 1000,
    slaves: [] as CampaignState['slaves'],
  };
  const first = buySlave(base);
  assert.equal(first.ok, true, first.message);
  const firstId = first.state.slaves[0].id;
  const firstName = first.state.slaves[0].name;
  const active = { ...first.state, activeSlaveId: firstId };
  const sold = sellSlave(active, firstId);
  assert.equal(sold.ok, true, sold.message);
  assert.equal(sold.state.activeSlaveId, null, 'selling the active slave clears the active selection');
  const second = buySlave(sold.state);
  assert.equal(second.ok, true, second.message);
  const bought = second.state.slaves[0];
  assert.notEqual(bought.id, firstId, 'the sold slave’s freed id is not reissued in the same cycle');
  assert.notEqual(bought.name, firstName, 'the displayed name is not reissued either');
  assert.equal(second.state.activeSlaveId, null, 'a new purchase does not inherit the sold slave’s active slot');
}],
  ['buying at market requires the slave-economy (Hegemon) stage', () => {
  const lowStage: CampaignState = {
    ...withSlave(),
    dominance: 20,
    cycle: 1,
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
  };
  const res = buySlave(lowStage);
  assert.equal(res.ok, false, 'the auction house is closed below Hegemon');
  assert.equal(res.state.slaves.length, lowStage.slaves.length);
}],
  ['non-finite slave fields cannot poison income, value, or the cycle ledger', () => {
  const state = assignSlaveToWork(withSlave(), 'slave_test');
  const corrupt: CampaignState = {
    ...state,
    dinarii: Number.NaN,
    foodStockpile: Number.NaN,
    slaves: [{ ...state.slaves[0], workRate: Number.NaN, health: Number.NaN }],
  };

  assert.equal(slaveIncome({ ...corrupt.slaves[0], working: true, workRate: Number.NaN }), 2);
  assert.ok(Number.isFinite(slaveValue(corrupt.slaves[0])));

  // A non-finite health cannot resurrect a slave; the corrupt record is dropped.
  const stepped = stepSlaveEconomy(corrupt);
  assert.ok(Number.isFinite(stepped.dinarii), 'income without a NaN purse');
  assert.ok(Number.isFinite(stepped.foodStockpile), 'granary stays finite');
  assert.equal(stepped.slaves.length, 0, 'a nameless non-finite health record cannot persist');
}],
  ['SLAVE_MARKET_PRICE is above the auction resale cap', () => {
  assert.ok(SLAVE_MARKET_RESALE_CAP < SLAVE_MARKET_PRICE);
}],
];















test('slaveEconomyEngine.test.ts — 15 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'slaveEconomyEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
