// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  SLAVE_RATION_POLICIES,
  disciplineSlave,
  setSlaveRationPolicy,
} from './slaveEconomyEngine';
import type { SlaveRationPolicy } from './slaveEconomyEngine';
import type { CampaignState, Slave } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function makeSlave(overrides: Partial<Slave> & { id: string }): Slave {
  return {
    name: overrides.id,
    gender: 'male',
    origin: 'Test',
    capturedCycle: 0,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full',
    ...overrides,
  };
}

function withSlaves(slaves: Slave[], overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
    cycle: 1,
    dinarii: 500,
    foodStockpile: 100,
    slaves,
    ...overrides,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['SLAVE_RATION_POLICIES exports the three pen-wide orders in order', () => {
  assert.deepEqual([...SLAVE_RATION_POLICIES], ['all_full', 'idle_reduced', 'all_reduced']);
}],
  ['disciplineSlave: eat_more on full rations is a no-op (no repeat +6)', () => {
  const state = withSlaves([makeSlave({ id: 's_full', rations: 'full', health: 60 })]);
  const next = disciplineSlave(state, 's_full', 'eat_more');
  assert.equal(next.slaves[0], state.slaves[0], 'same slave object');
  assert.equal(next.slaves[0].health, 60, 'health unchanged');
  assert.equal(next.slaves[0].rations, 'full');

  // Spamming it can never farm health.
  let spam = state;
  for (let i = 0; i < 5; i += 1) spam = disciplineSlave(spam, 's_full', 'eat_more');
  assert.equal(spam.slaves[0].health, 60, 'repeated eat_more never heals');
  assert.equal(spam.slaves[0], state.slaves[0], 'still the same object after repetition');
}],
  ['disciplineSlave: eat_less on reduced rations is a no-op (no repeat −4)', () => {
  const state = withSlaves([makeSlave({ id: 's_reduced', rations: 'reduced', health: 70 })]);
  const next = disciplineSlave(state, 's_reduced', 'eat_less');
  assert.equal(next.slaves[0], state.slaves[0], 'same slave object');
  assert.equal(next.slaves[0].health, 70, 'health unchanged');
  assert.equal(next.slaves[0].rations, 'reduced');

  let spam = state;
  for (let i = 0; i < 5; i += 1) spam = disciplineSlave(spam, 's_reduced', 'eat_less');
  assert.equal(spam.slaves[0].health, 70, 'repeated eat_less never drains health further');
}],
  ['disciplineSlave: work_harder at workRate 100 is a no-op (no health loss)', () => {
  const state = withSlaves([makeSlave({ id: 's_maxed', workRate: 100, health: 80 })]);
  const next = disciplineSlave(state, 's_maxed', 'work_harder');
  assert.equal(next.slaves[0], state.slaves[0], 'same slave object');
  assert.equal(next.slaves[0].health, 80, 'health unchanged');
  assert.equal(next.slaves[0].workRate, 100);
}],
  ['disciplineSlave: work_less at workRate 0 is a no-op (no health gain)', () => {
  const state = withSlaves([makeSlave({ id: 's_zero', workRate: 0, health: 50 })]);
  const next = disciplineSlave(state, 's_zero', 'work_less');
  assert.equal(next.slaves[0], state.slaves[0], 'same slave object');
  assert.equal(next.slaves[0].health, 50, 'health unchanged');
  assert.equal(next.slaves[0].workRate, 0);
}],
  ['disciplineSlave: normal transitions still apply their health cost/gain', () => {
  // full -> reduced: −4 health
  const full = withSlaves([makeSlave({ id: 's', rations: 'full', health: 80 })]);
  const toReduced = disciplineSlave(full, 's', 'eat_less');
  assert.equal(toReduced.slaves[0].rations, 'reduced');
  assert.equal(toReduced.slaves[0].health, 76, 'full -> reduced costs 4 health');

  // reduced -> full: +6 health
  const reduced = withSlaves([makeSlave({ id: 's', rations: 'reduced', health: 70 })]);
  const toFull = disciplineSlave(reduced, 's', 'eat_more');
  assert.equal(toFull.slaves[0].rations, 'full');
  assert.equal(toFull.slaves[0].health, 76, 'reduced -> full restores 6 health');

  // workRate 40 -> 60: −4 health
  const forty = withSlaves([makeSlave({ id: 's', workRate: 40, health: 80 })]);
  const harder = disciplineSlave(forty, 's', 'work_harder');
  assert.equal(harder.slaves[0].workRate, 60);
  assert.equal(harder.slaves[0].health, 76, 'working harder costs 4 health');

  // workRate 20 -> 0: +6 health
  const twenty = withSlaves([makeSlave({ id: 's', workRate: 20, health: 50 })]);
  const lighter = disciplineSlave(twenty, 's', 'work_less');
  assert.equal(lighter.slaves[0].workRate, 0);
  assert.equal(lighter.slaves[0].health, 56, 'working less restores 6 health');
}],
  ['disciplineSlave: dead slaves and briefing behaviour are preserved', () => {
  const dead = makeSlave({ id: 's_dead', health: 0, rations: 'full', workRate: 100 });
  const state = withSlaves([dead, makeSlave({ id: 's_live', health: 80 })]);
  const next = disciplineSlave(state, 's_dead', 'eat_less');
  assert.equal(next.slaves[0], dead, 'a dead slave is untouched by discipline');
  const live = disciplineSlave(state, 's_live', 'eat_less');
  assert.ok((live.markusBriefing ?? '').includes('reduced rations'), 'briefing still narrates the command');
}],
  ['disciplineSlave: spamming work_harder and eat_more still saturates without farming', () => {
  const state = withSlaves([makeSlave({ id: 's', health: 80, workRate: 40, rations: 'full' })]);
  let spam = state;
  for (let i = 0; i < 3; i += 1) spam = disciplineSlave(spam, 's', 'work_harder');
  for (let i = 0; i < 3; i += 1) spam = disciplineSlave(spam, 's', 'eat_more');
  const slave = spam.slaves[0];
  assert.equal(slave.workRate, 100, 'workRate caps at 100');
  assert.equal(slave.rations, 'full');
  // 80 -> 76 -> 72 -> 68, then eat_more on full is a no-op.
  assert.equal(slave.health, 68, 'the third work_harder still costs health; eat_more cannot undo it');
}],
  ['setSlaveRationPolicy idle_reduced: workers stay full, idle go reduced, dead untouched', () => {
  const state = buildPen();
  const res = setSlaveRationPolicy(state, 'idle_reduced');
  assert.equal(res.ok, true, res.message);
  const byId = Object.fromEntries(res.state.slaves.map((s) => [s.id, s]));
  assert.equal(byId.worker_full.rations, 'full', 'a working slave keeps full rations');
  assert.equal(byId.idle_full.rations, 'reduced', 'an idle full-ration slave is cut to reduced');
  assert.equal(byId.idle_reduced.rations, 'reduced', 'an already-reduced idle slave stays reduced');
  assert.equal(byId.dead.rations, 'full', 'a dead slave is left alone');
  assert.equal(byId.dead, DEAD, 'the dead slave record is untouched');
  assert.equal(byId.worker_full, WORKER_FULL, 'an unchanged slave keeps its object identity');
  assert.equal(byId.idle_reduced, IDLE_REDUCED, 'an unchanged slave keeps its object identity');
  assert.deepEqual(healthSnapshot(res.state), healthSnapshot(state), 'policy never changes health');
  assert.equal(res.message, 'Ration policy set — full rations for workers and reduced rations for the idle; 1 slave changed.');
  assert.match(res.message, /1 slave changed/, 'the changed count is reported');
  assert.equal(res.state.markusBriefing, res.message, 'briefing reports the order');
}],
  ['setSlaveRationPolicy all_full: every living slave goes full with no health bonus', () => {
  const state = buildPen();
  const res = setSlaveRationPolicy(state, 'all_full');
  assert.equal(res.ok, true, res.message);
  const byId = Object.fromEntries(res.state.slaves.map((s) => [s.id, s]));
  assert.equal(byId.worker_full.rations, 'full');
  assert.equal(byId.idle_full.rations, 'full');
  assert.equal(byId.idle_reduced.rations, 'full', 'a reduced slave is restored to full');
  assert.equal(byId.dead.rations, 'full', 'a dead slave is untouched');
  assert.deepEqual(healthSnapshot(res.state), healthSnapshot(state), 'no health bonus or penalty');
  assert.equal(res.message, 'Ration policy set — full rations for the whole pen; 1 slave changed.');
  assert.equal(res.state.markusBriefing, res.message);
}],
  ['setSlaveRationPolicy all_reduced: every living slave goes reduced with no health penalty', () => {
  const state = buildPen();
  const res = setSlaveRationPolicy(state, 'all_reduced');
  assert.equal(res.ok, true, res.message);
  const byId = Object.fromEntries(res.state.slaves.map((s) => [s.id, s]));
  assert.equal(byId.worker_full.rations, 'reduced');
  assert.equal(byId.idle_full.rations, 'reduced');
  assert.equal(byId.idle_reduced.rations, 'reduced');
  assert.equal(byId.dead.rations, 'full', 'a dead slave is untouched');
  assert.deepEqual(healthSnapshot(res.state), healthSnapshot(state), 'no health bonus or penalty');
  assert.match(res.message, /2 slaves changed/);
  assert.equal(res.state.markusBriefing, res.message);
}],
  ['setSlaveRationPolicy all_full / all_reduced already applied: ok, changed 0, no health changes', () => {
  const allFull = withSlaves([
    makeSlave({ id: 'a', working: true, rations: 'full', health: 80 }),
    makeSlave({ id: 'b', working: false, rations: 'full', health: 85 }),
  ]);
  const fullRes = setSlaveRationPolicy(allFull, 'all_full');
  assert.equal(fullRes.ok, true);
  assert.ok(fullRes.message.startsWith('The pen already follows'), `unexpected message: ${fullRes.message}`);
  assert.ok(!/slaves? changed/.test(fullRes.message), 'reports no changed slaves');
  assert.deepEqual(healthSnapshot(fullRes.state), healthSnapshot(allFull));
  assert.equal(fullRes.state.markusBriefing, fullRes.message);

  const allReduced = withSlaves([
    makeSlave({ id: 'a', working: true, rations: 'reduced', health: 80 }),
    makeSlave({ id: 'b', working: false, rations: 'reduced', health: 85 }),
  ]);
  const reducedRes = setSlaveRationPolicy(allReduced, 'all_reduced');
  assert.equal(reducedRes.ok, true);
  assert.ok(reducedRes.message.startsWith('The pen already follows'), `unexpected message: ${reducedRes.message}`);
  assert.ok(!/slaves? changed/.test(reducedRes.message), 'reports no changed slaves');
  assert.deepEqual(healthSnapshot(reducedRes.state), healthSnapshot(allReduced));
  assert.equal(reducedRes.state.markusBriefing, reducedRes.message);
}],
  ['setSlaveRationPolicy idle_reduced already applied: ok and zero changed', () => {
  const state = withSlaves([
    makeSlave({ id: 'worker', working: true, rations: 'full', health: 80 }),
    makeSlave({ id: 'idle', working: false, rations: 'reduced', health: 70 }),
  ]);
  const res = setSlaveRationPolicy(state, 'idle_reduced');
  assert.equal(res.ok, true);
  assert.ok(res.message.startsWith('The pen already follows'), `unexpected message: ${res.message}`);
  assert.ok(!/slaves? changed/.test(res.message), 'reports no changed slaves');
  assert.deepEqual(healthSnapshot(res.state), healthSnapshot(state));
}],
  ['setSlaveRationPolicy: no living slaves is refused with a message and same state', () => {
  const state = withSlaves([DEAD]);
  const res = setSlaveRationPolicy(state, 'all_full');
  assert.equal(res.ok, false);
  assert.equal(res.message, 'No living slaves in the pens.');
  assert.equal(res.state, state, 'refusal returns the input campaign untouched');
}],
  ['setSlaveRationPolicy: no slaves at all is refused the same way', () => {
  const state = withSlaves([]);
  const res = setSlaveRationPolicy(state, 'idle_reduced');
  assert.equal(res.ok, false);
  assert.equal(res.message, 'No living slaves in the pens.');
  assert.equal(res.state, state);
}],
  ['setSlaveRationPolicy: an unknown policy is refused before touching the pen', () => {
  const state = buildPen();
  const res = setSlaveRationPolicy(state, 'everyone_feasts' as unknown as SlaveRationPolicy);
  assert.equal(res.ok, false);
  assert.equal(res.message, 'Unknown ration policy.');
  assert.equal(res.state, state, 'refusal returns the input campaign untouched');
}],
  ['setSlaveRationPolicy never mutates its input and never touches dinarii, food, or health', () => {
  const state = buildPen();
  const snapshot = JSON.stringify(state);
  const dinarii = state.dinarii;
  const food = state.foodStockpile;

  for (const policy of SLAVE_RATION_POLICIES) {
    const res = setSlaveRationPolicy(state, policy);
    assert.equal(res.ok, true, res.message);
    assert.equal(JSON.stringify(state), snapshot, `${policy} must not mutate the input campaign`);
    assert.equal(res.state.dinarii, dinarii, `${policy} leaves dinarii untouched`);
    assert.equal(res.state.foodStockpile, food, `${policy} leaves food untouched`);
    assert.deepEqual(healthSnapshot(res.state), healthSnapshot(state), `${policy} leaves health untouched`);
    assert.equal(res.state.markusBriefing, res.message, `${policy} updates the briefing to the message`);
  }
}],
];

// ---------------------------------------------------------------- discipline








// ------------------------------------------------------- setSlaveRationPolicy

const WORKER_FULL = makeSlave({ id: 'worker_full', working: true, workRate: 40, health: 80, rations: 'full' });
const IDLE_FULL = makeSlave({ id: 'idle_full', working: false, workRate: 40, health: 85, rations: 'full' });
const IDLE_REDUCED = makeSlave({ id: 'idle_reduced', working: false, workRate: 40, health: 70, rations: 'reduced' });
const DEAD = makeSlave({ id: 'dead', working: true, workRate: 40, health: 0, rations: 'full' });

function buildPen(): CampaignState {
  return withSlaves([WORKER_FULL, IDLE_FULL, IDLE_REDUCED, DEAD]);
}

function healthSnapshot(campaign: CampaignState): Record<string, number> {
  return Object.fromEntries(campaign.slaves.map((s) => [s.id, s.health]));
}










test('wave21RationPolicy.test.ts — 17 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave21RationPolicy.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
