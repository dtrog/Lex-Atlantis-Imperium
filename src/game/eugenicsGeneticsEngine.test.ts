// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  computeGeneticPurity,
  experimentGenetics,
  isForeignSlave,
  phrenologyGrade,
} from './eugenicsGeneticsEngine';
import { computeBrands } from './deedsEngine';
import type { CampaignState, Slave } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const mkSlave = (over: Partial<Slave> = {}): Slave => ({
  id: 'slave_g1',
  name: 'Captive',
  gender: 'male',
  origin: 'Europan Regulatory Directorate',
  capturedCycle: 0,
  stats: { might: 6, agility: 6, intellect: 6, charisma: 6, cunning: 6, resilience: 6 },
  working: false,
  health: 80,
  workRate: 40,
  rations: 'full',
  ...over,
});

const lab = (slave: Slave): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  dinarii: 5000,
  energyStockpile: 300,
  currentOfficeId: 'eugenicist',
  slaves: [slave],
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['phrenology grades a subject from their raw potential', () => {
  const feeble = phrenologyGrade(mkSlave({ stats: { might: 3, agility: 3, intellect: 3, charisma: 3, cunning: 3, resilience: 3 } }));
  const exemplar = phrenologyGrade(mkSlave({ stats: { might: 12, agility: 12, intellect: 12, charisma: 12, cunning: 12, resilience: 12 } }));
  assert.equal(feeble.grade, 'Feeble');
  assert.equal(exemplar.grade, 'Exemplar');
  assert.ok(exemplar.score > feeble.score);
}],
  ['foreign stock is preferred; domestic is not', () => {
  assert.equal(isForeignSlave(mkSlave({ origin: 'Europan Regulatory Directorate' })), true);
  assert.equal(isForeignSlave(mkSlave({ origin: 'Market Auction' })), false);
  assert.equal(isForeignSlave(mkSlave({ origin: 'Insane Asylum' })), false);
}],
  ['genetic experimentation refines slaves (Eugenicist office required)', () => {
  const slave = mkSlave();
  const state = lab(slave);

  // Requires the office.
  const denied = experimentGenetics({ ...state, currentOfficeId: 'civis' }, slave.id);
  assert.equal(denied.ok, false, 'requires the Eugenicist office');

  const res = experimentGenetics(state, slave.id);
  assert.equal(res.ok, true);
  const refined = res.state.slaves[0];
  assert.ok(refined.workRate > slave.workRate, 'workRate improves');
  assert.ok(computeBrands(res.state).includes('Eugenicist'));
  assert.ok(computeGeneticPurity(res.state) > 0);
}],
  ['foreign stock gains the documented +2 stat / +15 workRate and +8 health', () => {
  const targetKey = ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience'][
    (lab(mkSlave()).cycle + 'slave_g1'.length) % 6
  ];
  const statOf = (slave: Slave) => (slave.stats as unknown as Record<string, number>)[targetKey];

  const foreign = mkSlave({ health: 84, origin: 'Europan Regulatory Directorate' });
  const domestic = mkSlave({ health: 84, origin: 'Market Auction' });
  const foreignResult = experimentGenetics(lab(foreign), foreign.id);
  const domesticResult = experimentGenetics(lab(domestic), domestic.id);
  assert.equal(foreignResult.ok, true, foreignResult.message);
  assert.equal(domesticResult.ok, true, domesticResult.message);

  const refinedForeign = foreignResult.state.slaves[0];
  const refinedDomestic = domesticResult.state.slaves[0];
  assert.equal(statOf(refinedForeign), 8, 'foreign stock gains +2 to the refined stat');
  assert.equal(statOf(refinedDomestic), 7, 'domestic stock gains +1');
  assert.equal(refinedForeign.workRate, 55, 'foreign stock gains +15 workRate');
  assert.equal(refinedDomestic.workRate, 50, 'domestic stock gains +10 workRate');
  assert.equal(refinedForeign.health, 92, 'foreign stock gains +8 health');
  assert.equal(refinedDomestic.health, 89, 'domestic stock gains +5 health');
  assert.equal(refinedForeign.geneticTier, 1);

  assert.equal(foreignResult.state.dinarii, 4920, 'the procedure costs 80 DA');
  assert.equal(foreignResult.state.energyStockpile, 280, 'the procedure costs 20 energy');
  assert.equal(
    foreignResult.state.deeds.find((d) => d.kind === 'eugenics')?.ethical,
    -30,
    'the procedure logs the −30-weight Eugenicist deed'
  );
}],
  ['phrenologyGrade tolerates corrupt/partial stats (NaN poison guard)', () => {
  // A save with missing stat fields must not produce NaN from the sum.
  const broken = mkSlave({ stats: {} as unknown as Slave['stats'] });
  const r = phrenologyGrade(broken);
  assert.ok(Number.isFinite(r.score), `score must be finite, got ${r.score}`);
  assert.equal(r.score, 36, 'six neutral stats (6) sum to 36');
  assert.equal(r.grade, 'Common');
}],
  ['a dead or non-finite-health subject cannot be experimented on', () => {
  const dead = mkSlave({ health: 0 });
  assert.equal(experimentGenetics(lab(dead), dead.id).ok, false, 'a corpse is not stock');

  const corrupted = mkSlave({ health: Number.NaN });
  assert.equal(experimentGenetics(lab(corrupted), corrupted.id).ok, false, 'NaN health is treated as dead');

  // A healthy subject with a corrupt workRate is refined, not poisoned with NaN.
  const brokenWork = mkSlave({ workRate: Number.NaN });
  const res = experimentGenetics(lab(brokenWork), brokenWork.id);
  assert.equal(res.ok, true, res.message);
  assert.ok(Number.isFinite(res.state.slaves[0].workRate), 'workRate is repaired to a number');

  // A wholly missing stat block is treated as neutral rather than throwing.
  const noStats = mkSlave({ stats: undefined as unknown as Slave['stats'] });
  const res2 = experimentGenetics(lab(noStats), noStats.id);
  assert.equal(res2.ok, true, res2.message);
  assert.ok(Object.values(res2.state.slaves[0].stats).every((v) => Number.isFinite(v)));
}],
  ['experimentGenetics tolerates a missing target stat (safeCurrent fallback)', () => {
  // Slave with the stat that targetKey will refine missing: targetKey = STAT_KEYS[(cycle + slave.id.length) % 6].
  // Compute the targetKey from the campaign cycle + slave id length rather than hard-coding it.
  const targetKey = ['might', 'agility', 'intellect', 'charisma', 'cunning', 'resilience'][(lab(mkSlave()).cycle + 'slave_g1'.length) % 6];
  const fullStats = { might: 6, agility: 6, intellect: 6, charisma: 6, cunning: 6, resilience: 6 };
  const brokenStats = { ...fullStats };
  delete (brokenStats as Record<string, unknown>)[targetKey];
  const brokenSlave = mkSlave({ stats: brokenStats });
  const state = lab(brokenSlave);
  const res = experimentGenetics(state, brokenSlave.id);
  assert.equal(res.ok, true, 'experiment must still succeed on a partially corrupted slave');
  const refined = res.state.slaves[0];
  assert.ok(typeof (refined.stats as unknown as Record<string, unknown>)[targetKey] === 'number', 'target stat must be a number after refine');
  assert.ok(computeGeneticPurity(res.state) > 0);
}],
  ['experimentGenetics stamps the Eugenicist cycle lock and refuses a second practice in the same cycle', () => {
  const slave = mkSlave();
  const state = lab(slave);
  const first = experimentGenetics(state, slave.id);
  assert.equal(first.ok, true, first.message);
  assert.equal(
    first.state.officePractices?.lastCycle?.eugenicist,
    state.cycle,
    'a successful experiment stamps lastCycle.eugenicist with the current cycle'
  );

  // Stamping one office must not clear the other offices' locks.
  const withOther = lab(slave);
  withOther.officePractices = { lastCycle: { chemist: 2, eugenicist: state.cycle - 1 } };
  const preserved = experimentGenetics(withOther, slave.id);
  assert.equal(preserved.ok, true, preserved.message);
  assert.equal(preserved.state.officePractices?.lastCycle?.chemist, 2);
  assert.equal(preserved.state.officePractices?.lastCycle?.eugenicist, state.cycle);

  const locked = { ...first.state, cycle: state.cycle };
  const again = experimentGenetics(locked, slave.id);
  assert.equal(again.ok, false);
  assert.equal(again.message, 'Already practised this cycle.');
  assert.equal(again.state, locked, 'a refused second call leaves the exact campaign untouched');
  assert.equal(again.state.dinarii, first.state.dinarii, 'no further cost is charged');

  const nextCycle = experimentGenetics({ ...first.state, cycle: state.cycle + 1 }, slave.id);
  assert.equal(nextCycle.ok, true, nextCycle.message);
  assert.equal(nextCycle.state.officePractices?.lastCycle?.eugenicist, state.cycle + 1);
}],
  ['experimentGenetics refuses a living slave already at Splice Tier 3 without charging the purse', () => {
  const maxed = mkSlave({ geneticTier: 3, health: 80 });
  const state = lab(maxed);
  const res = experimentGenetics(state, maxed.id);
  assert.equal(res.ok, false);
  assert.equal(
    res.message,
    'Splice Tier 3 is complete — the Office Practica has no further strain to give.'
  );
  assert.equal(res.state, state);
  assert.equal(res.state.dinarii, 5000, 'the refused experiment costs no DA');
  assert.equal(res.state.energyStockpile, 300, 'the refused experiment costs no energy');
  assert.equal(res.state.officePractices?.lastCycle?.eugenicist, undefined, 'a refusal does not consume the cycle');

  const over = mkSlave({ geneticTier: 99 });
  assert.equal(experimentGenetics(lab(over), over.id).ok, false, 'a corrupt tier above 3 is refused too');

  // Tier 2 is still eligible and may reach the cap of Tier 3.
  const tier2 = mkSlave({ geneticTier: 2, health: 80 });
  const reached = experimentGenetics(lab(tier2), tier2.id);
  assert.equal(reached.ok, true, reached.message);
  assert.equal(reached.state.slaves[0].geneticTier, 3);
  const cappedAgain = experimentGenetics({ ...reached.state, cycle: reached.state.cycle + 1 }, tier2.id);
  assert.equal(cappedAgain.ok, false, 'once at Tier 3 the experiment is refused on later cycles too');
  assert.equal(
    cappedAgain.message,
    'Splice Tier 3 is complete — the Office Practica has no further strain to give.'
  );
}],
  ['autonomous experiments bypass and preserve the player cycle lock', () => {
  const slave = mkSlave();
  const base = lab(slave);
  const locked = { ...base, officePractices: { lastCycle: { eugenicist: base.cycle, chemist: 2 } } };

  const playerBlocked = experimentGenetics(locked, slave.id);
  assert.equal(playerBlocked.ok, false);
  assert.equal(playerBlocked.message, 'Already practised this cycle.');
  assert.equal(playerBlocked.state, locked);

  const explicitPlayer = experimentGenetics(locked, slave.id, { autonomous: false });
  assert.equal(explicitPlayer.ok, false, 'only an explicit autonomous run bypasses the player lock');
  assert.equal(explicitPlayer.state, locked);

  const autonomous = experimentGenetics(locked, slave.id, { autonomous: true });
  assert.equal(autonomous.ok, true, autonomous.message);
  assert.equal(autonomous.state.slaves[0].geneticTier, 1);
  assert.deepEqual(
    autonomous.state.officePractices,
    locked.officePractices,
    'autonomous leaves every office lock untouched'
  );
  assert.equal(autonomous.state.dinarii, 4920);
  assert.equal(autonomous.state.energyStockpile, 280);

  // An autonomous run does not create a lock where none existed.
  const fresh = experimentGenetics(base, slave.id, { autonomous: true });
  assert.equal(fresh.ok, true, fresh.message);
  assert.equal(fresh.state.officePractices, undefined, 'no officePractices object is synthesized');

  // After an autonomous run the player still has their practice for the cycle.
  const playerAfter = experimentGenetics(fresh.state, slave.id);
  assert.equal(playerAfter.ok, true, playerAfter.message);
  assert.equal(playerAfter.state.officePractices?.lastCycle?.eugenicist, base.cycle);
}],
];










test('eugenicsGeneticsEngine.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'eugenicsGeneticsEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
