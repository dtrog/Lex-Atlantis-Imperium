// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Balance & pacing locks for the economy and the Dominance win meter.
 *
 * The council measured three runaway loops on the pre-tuning build:
 *   1. Idling 12 cycles carried Dominance 18 → 86 (100 by ~cycle 16) with no input.
 *   2. Trade corridors netted ~6,000 DA/cycle at full network and paid back in
 *      0.82 cycles, against a 1,400 DA dearest sink — money was free.
 *   3. Dictate → repeal → re-dictate and activate → instruct sleepers minted
 *      +3 / +5 Dominance per click for no cost and no cooldown.
 *
 * These tests pin the corrected behaviour. They are intentionally quantitative:
 * if a future tuning pass re-opens a faucet, the numbers below fail loudly.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  IDLE_DOMINANCE_FEAT_ONLY_THRESHOLD,
  IDLE_DOMINANCE_GAIN_CAP,
  DICTATE_REPEAL_COST,
  SLAVE_RAID_BASE_COST,
  SLAVE_RAID_FATIGUE_CAP,
  SLAVE_RAID_FATIGUE_STEP,
  TRADE_ROUTE_COST,
  activateSleeperCell,
  advanceGlobalCycle,
  applyImperialDictate,
  computeRouteEconomics,
  conductSlaveRaid,
  createInitialCampaign,
  establishTradeRoute,
  idleDominanceAllowance,
  instructSleeperCell,
  repealImperialDictate,
  slaveRaidCost,
} from './strategyEngine';
import {
  AETHER_HOARDING_DECAY_RATE,
  AETHER_HOARDING_THRESHOLD,
  aetherHoardingDecay,
  decayAetherHoarding,
  imperialUpkeep,
  stepImperialFinance,
} from './financeEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'magnate' as const,
  companionId: 'justiciar' as const,
  sigilId: 'trident' as const,
};

const fresh = (): CampaignState => createInitialCampaign(PROFILE);

/** Advance `cycles` idle cycles with zero player input. */
const idle = (cycles: number, from: CampaignState = fresh()): CampaignState => {
  let state = from;
  for (let i = 0; i < cycles; i += 1) state = advanceGlobalCycle(state);
  return state;
};

/* ------------------------------- Dominance -------------------------------- */

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['idle time cannot carry Dominance to apotheosis: 12 quiet cycles stay far from 100', () => {
  const start = fresh();
  assert.equal(start.dominance, 18);

  const after12 = idle(12);
  assert.equal(after12.cycle, 13);
  // Pre-tuning: 18 → 86 after the same 12 empty cycles, 100 by ~cycle 16.
  assert.ok(
    after12.dominance <= 18 + 12 * IDLE_DOMINANCE_GAIN_CAP,
    `idle Dominance ${after12.dominance} must respect the ${IDLE_DOMINANCE_GAIN_CAP}/cycle cap`
  );
  assert.ok(after12.dominance < 50, `12 idle cycles must not snowball Dominance (got ${after12.dominance})`);

  // No amount of idling wins the game: idle drift stalls at the feat-only line.
  const after40 = idle(40);
  assert.ok(
    after40.dominance <= IDLE_DOMINANCE_FEAT_ONLY_THRESHOLD,
    `idling stalls at ${IDLE_DOMINANCE_FEAT_ONLY_THRESHOLD}, got ${after40.dominance}`
  );
  assert.ok(after40.dominance < 100, 'the calendar alone must never reach total Dominance');
  assert.equal(idleDominanceAllowance(IDLE_DOMINANCE_FEAT_ONLY_THRESHOLD), 0, 'above the line only deeds count');
  assert.ok(
    idleDominanceAllowance(60) < idleDominanceAllowance(20),
    'idle momentum tapers as Dominance rises'
  );
}],
  ['player deeds still cross the idle line — the cap only binds autonomous drift', () => {
  const aboveLine: CampaignState = { ...fresh(), dominance: 90, currentOfficeId: 'imperator' as never };

  const dictated = applyImperialDictate(aboveLine, 'voluntas_imperatoris');
  assert.equal(dictated.dominance, 93, 'the Imperator can still dictate Dominance above the idle ceiling');

  const idled = advanceGlobalCycle(aboveLine);
  assert.ok(idled.dominance <= 90, 'an idle cycle at 90 may not mint Dominance');
}],
  ['the imperial fiscus no longer compounds out of control in a dozen idle cycles', () => {
  const start = fresh();
  assert.equal(start.imperialTreasury, 2000);

  // One step: taxes (14) minus standing upkeep (12) = a small, deliberate surplus.
  const stepped = stepImperialFinance(start);
  const oneStep = stepped.imperialTreasury - start.imperialTreasury;
  assert.ok(oneStep > 0, 'the fiscus still runs a surplus at low power');
  assert.ok(oneStep < 14, `upkeep must eat most of the tax receipt (one step = ${oneStep})`);

  const after12 = idle(12);
  const growth = after12.imperialTreasury - start.imperialTreasury;
  // Pre-tuning growth over the same 12 cycles was 567 DA (≈2.5·t², clamping at 1e6).
  assert.ok(growth > 0, 'the fiscus still grows — upkeep is a sink, not a death spiral');
  assert.ok(growth < 250, `12 idle cycles grew the fiscus by ${growth}; the quadratic sink is gone`);
  // Corridors, dominance and occupations each add to the bill.
  const baseBill = imperialUpkeep(start, 100);
  assert.ok(imperialUpkeep({ ...start, dominance: 90 }, 100) > baseBill, 'legions cost more as Dominance rises');
  assert.ok(
    imperialUpkeep({ ...start, dominance: 90 }, 100) > imperialUpkeep({ ...start, dominance: 10 }, 100),
    'upkeep scales with standing power'
  );
  const occupied: CampaignState = {
    ...start,
    nations: start.nations.map((n, i) => (i === 0 ? { ...n, stance: 'subjugated' as const } : n)),
  };
  assert.ok(imperialUpkeep(occupied, 100) > baseBill, 'each occupation garrison is billed');
}],
  ['trade corridors saturate and pay upkeep: a maxed network cannot print 6,000 DA/cycle', () => {
  // A single corridor at fleet size 1 vs. the 45th lane of a full monopoly.
  const firstLane = computeRouteEconomics(138, 1);
  const lastLane = computeRouteEconomics(138, 45);
  assert.ok(firstLane.net > 0, 'the first corridor is still worth opening');
  assert.ok(lastLane.net < firstLane.net / 4, 'saturation makes the last lane worth a fraction of the first');
  assert.ok(firstLane.upkeep > firstLane.net, 'convoy upkeep is real money, not a rounding error');
  // Payback moved from 0.82 cycles to a genuine multi-cycle investment.
  assert.ok(TRADE_ROUTE_COST / firstLane.net >= 3, `payback ${TRADE_ROUTE_COST / firstLane.net} cycles`);

  // Open every lane of a full network and run one cycle. Trade corridors are
  // stage-gated behind citizenship, so the fixture must be a legitimate citizen.
  const citizen = fresh();
  let maxed: CampaignState = {
    ...citizen,
    vetting: { ...citizen.vetting, completed: true },
    currentOfficeId: 'civis',
    dinarii: 50_000,
  };
  const nationIds = maxed.nations.map((n) => n.id);
  for (let i = 0; i < nationIds.length; i += 1) {
    for (let j = i + 1; j < nationIds.length; j += 1) {
      maxed = establishTradeRoute(maxed, nationIds[i], nationIds[j]);
    }
  }
  assert.equal(maxed.tradeRoutes.length, 45, 'all 45 corridors exist');

  const before = maxed.dinarii;
  const cycled = advanceGlobalCycle(maxed);
  const routeIncome = cycled.tradeRoutes.reduce((sum, route) => sum + route.netYield, 0);
  // Pre-tuning: route income summed to 6,019 DA/cycle and the purse gained ~5,914.
  assert.ok(routeIncome > 0, 'the network still earns');
  assert.ok(routeIncome < 1_200, `maxed corridors now clear ${routeIncome} DA/cycle, not ~6,000`);
  assert.ok(cycled.dinarii - before < 2_000, `a full network cycle gained ${cycled.dinarii - before} DA`);
  assert.ok(cycled.tradeRoutes.every((route) => route.netYield >= 0), 'no corridor ever becomes a money pit');
}],
  ['dictate → repeal cannot mint Dominance: repeals claw it back and cost silver', () => {
  const start: CampaignState = { ...fresh(), currentOfficeId: 'imperator' as never, dinarii: 2_000 };

  const dictated = applyImperialDictate(start, 'voluntas_imperatoris');
  assert.equal(dictated.dominance, start.dominance + 3, '§0.1 grants +3 Dominance');

  const repealed = repealImperialDictate(dictated, 'voluntas_imperatoris');
  assert.equal(repealed.dominance, start.dominance, 'the Dominance it bought is clawed back on repeal');
  assert.equal(repealed.dinarii, start.dinarii - DICTATE_REPEAL_COST, 'repeal costs real silver');
  assert.equal(repealed.imperialDictates.includes('voluntas_imperatoris'), false);

  // A non-Imperator cannot repeal, and repealing an undictated law is a no-op.
  const notDictated = repealImperialDictate(start, 'voluntas_imperatoris');
  assert.equal(notDictated.dinarii, start.dinarii);
  assert.equal(notDictated.dominance, start.dominance);

  // Hammer the loop: 10 dictate/repeal round-trips cannot climb Dominance.
  let loop = start;
  let peak = start.dominance;
  for (let i = 0; i < 10; i += 1) {
    loop = applyImperialDictate(loop, 'voluntas_imperatoris');
    peak = Math.max(peak, loop.dominance);
    loop = repealImperialDictate(loop, 'voluntas_imperatoris');
  }
  // Pre-tuning this loop reached Dominance 48 (and kept climbing at +3/click, free).
  assert.ok(peak <= start.dominance + 3, `looping peaked at ${peak}, not ${start.dominance + 30}`);
  assert.equal(loop.dominance, start.dominance);
  assert.equal(loop.dinarii, start.dinarii - 10 * DICTATE_REPEAL_COST, 'every repeal was paid for');

  // Re-dictating without repealing is idempotent — no same-click faucet either.
  const twice = applyImperialDictate(applyImperialDictate(start, 'voluntas_imperatoris'), 'voluntas_imperatoris');
  assert.equal(twice.dominance, start.dominance + 3);

  // A broke Imperator cannot buy repeals at all.
  const broke: CampaignState = { ...start, dinarii: DICTATE_REPEAL_COST - 1 };
  const refused = repealImperialDictate(applyImperialDictate(broke, 'voluntas_imperatoris'), 'voluntas_imperatoris');
  assert.equal(refused.imperialDictates.includes('voluntas_imperatoris'), true, 'repeal refused without funds');
}],
  ['sleeper cells are finite assets: activation costs DA and every operation burns cover', () => {
  let state: CampaignState = {
    ...fresh(),
    dinarii: 2_000,
    currentOfficeId: 'custos_umbrae' as never,
  };
  const cell = state.sleeperCells.find((c) => c.targetKind === 'nation' && c.status === 'dormant');
  assert.ok(cell, 'a seeded sleeper cell exists');
  const cellId = cell!.id;
  const startDominance = state.dominance;
  const startDinarii = state.dinarii;

  let operations = 0;
  for (let i = 0; i < 8; i += 1) {
    const before = state.dominance;
    state = activateSleeperCell(state, cellId);
    if (state.sleeperCells.find((c) => c.id === cellId)?.status !== 'active') break;
    state = instructSleeperCell(state, cellId, 'sabotage');
    if (state.dominance > before) operations += 1;
  }

  // Pre-tuning: unlimited operations, +5 Dominance each, no cost, loyalty floored at 30.
  assert.equal(operations, 2, 'a single cell is good for exactly two operations');
  assert.ok(state.dominance - startDominance <= 12, 'the sleeper Dominance faucet is capped by the asset');
  assert.ok(state.dinarii < startDinarii, 'waking cells costs DA');
  assert.ok(
    state.sleeperCells.find((c) => c.id === cellId)!.loyalty < 30,
    'cover is genuinely burned, not floored at a reusable 30'
  );

  const burned = activateSleeperCell(state, cellId);
  assert.equal(burned.sleeperCells.find((c) => c.id === cellId)?.status, 'dormant', 'a burned cell refuses recall');
  assert.match(burned.markusBriefing, /burned/i);
}],
  ['Aether above a 500 stockpile decays by 5% of the excess per cycle', () => {
  assert.equal(AETHER_HOARDING_THRESHOLD, 500);
  assert.equal(AETHER_HOARDING_DECAY_RATE, 0.05);

  // At or below the threshold nothing decays; above it, exactly 5% of the excess.
  assert.equal(aetherHoardingDecay(500), 0, 'at the cap nothing is lost');
  assert.equal(aetherHoardingDecay(420), 0, 'below the cap nothing is lost');
  assert.equal(aetherHoardingDecay(1000), 25, '5% of the 500 excess');
  assert.equal(aetherHoardingDecay(600), 5, '5% of the 100 excess');

  // NaN / Infinity / negative inputs are guarded.
  assert.equal(aetherHoardingDecay(NaN), 0);
  assert.equal(aetherHoardingDecay(Infinity), 0);
  assert.equal(aetherHoardingDecay(-Infinity), 0);
  assert.equal(aetherHoardingDecay(-250), 0);

  const hoarded: CampaignState = { ...fresh(), energyStockpile: 1000 };
  const bled = decayAetherHoarding(hoarded);
  assert.equal(bled.energyStockpile, 975, 'only the existing energyStockpile field changes');
  assert.equal(hoarded.energyStockpile, 1000, 'source state is not mutated');

  const atCap: CampaignState = { ...fresh(), energyStockpile: 500 };
  assert.equal(decayAetherHoarding(atCap).energyStockpile, 500, 'a legal full reserve is untouched');
  const belowCap: CampaignState = { ...fresh(), energyStockpile: 320 };
  assert.equal(decayAetherHoarding(belowCap).energyStockpile, 320);

  const brokenNan: CampaignState = { ...fresh(), energyStockpile: NaN };
  assert.equal(decayAetherHoarding(brokenNan).energyStockpile, 0, 'NaN is repaired, never propagated');
  const brokenInf: CampaignState = { ...fresh(), energyStockpile: Infinity };
  assert.equal(decayAetherHoarding(brokenInf).energyStockpile, 0, 'Infinity is repaired');
  const negative: CampaignState = { ...fresh(), energyStockpile: -40 };
  assert.equal(decayAetherHoarding(negative).energyStockpile, 0, 'negatives cannot deepen');

  // End-to-end: the per-cycle step applies the decay to the live campaign field.
  // (Fortification suppresses the threatened-cycle sanctuary breach, which now
  // also fires on plantless campaigns, so this assertion isolates the decay.)
  assert.equal(
    advanceGlobalCycle({ ...hoarded, infrastructureFortifiedCycles: 5 }).energyStockpile,
    975,
    'advanceGlobalCycle bleeds the hoard'
  );
  assert.equal(
    advanceGlobalCycle({ ...atCap, infrastructureFortifiedCycles: 5 }).energyStockpile,
    500,
    'a full but legal reserve is untouched'
  );
}],
  ['raid fatigue escalates the price of each raid but the escalation is capped', () => {
  assert.equal(SLAVE_RAID_BASE_COST, 40);
  assert.equal(SLAVE_RAID_FATIGUE_STEP, 20);
  assert.equal(SLAVE_RAID_FATIGUE_CAP, 200);

  assert.equal(slaveRaidCost(fresh()), SLAVE_RAID_BASE_COST, 'a fresh campaign pays the base price');

  let previous = 0;
  for (let prior = 0; prior < 50; prior += 1) {
    const cost = slaveRaidCost(withPriorRaids(prior));
    assert.ok(cost >= previous, `cost must not fall with fatigue (prior ${prior}: ${cost} < ${previous})`);
    assert.ok(cost <= SLAVE_RAID_FATIGUE_CAP, `cost ${cost} must never exceed the ${SLAVE_RAID_FATIGUE_CAP} cap`);
    previous = cost;
  }
  assert.equal(previous, SLAVE_RAID_FATIGUE_CAP, 'the escalation saturates at the cap');
}],
  ['conductSlaveRaid charges the escalating cost; a raid loop cannot run away', () => {
  let state: CampaignState = { ...fresh(), dinarii: 10_000, imperatorWickedness: 0 };
  const target = state.nations.find((n) => n.stance === 'hostile');
  assert.ok(target, 'a hostile raid target exists');

  const costs: number[] = [];
  for (let i = 0; i < 15; i += 1) {
    const cost = slaveRaidCost(state);
    costs.push(cost);
    const dinariiBefore = state.dinarii;
    state = conductSlaveRaid(state, target!.id, false);
    // A pragmatic Imperator applauds a clean raid with +15 DA.
    assert.equal(
      state.dinarii,
      dinariiBefore - cost + 15,
      `raid ${i + 1} must charge its escalated price (${cost} DA)`
    );
  }

  assert.equal(costs[0], SLAVE_RAID_BASE_COST, 'first raid is cheapest');
  assert.equal(costs[costs.length - 1], SLAVE_RAID_FATIGUE_CAP, 'the loop saturates at the cap');
  assert.ok(costs.every((c) => c <= SLAVE_RAID_FATIGUE_CAP), 'no raid ever costs more than the cap');
  assert.ok(
    costs.every((c, i) => i === 0 || c >= costs[i - 1]),
    'each raid costs at least as much as the one before'
  );
  assert.ok(state.slaves.length >= 15, 'raids still capture slaves — the cap bounds cost, not the action');
}],
];


/* --------------------------------- Economy -------------------------------- */



/* ------------------------- Exploit loops are closed ------------------------ */



/* ---------------------------- Aether hoarding ----------------------------- */


/* ------------------------------ Raid fatigue ------------------------------ */

const withPriorRaids = (priorRaids: number): CampaignState => ({
  ...fresh(),
  deeds: Array.from({ length: priorRaids }, (_, i) => ({
    id: `deed_raid_${i}`,
    kind: 'slave_raid' as const,
    label: 'Led a slave raid',
    epithet: 'Slaver',
    ethical: -25,
    cycle: 1,
    note: 'raid-fatigue test',
  })),
});



test('balanceTuning.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'balanceTuning.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
