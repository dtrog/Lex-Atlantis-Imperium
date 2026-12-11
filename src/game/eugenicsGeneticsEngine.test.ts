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

test('phrenology grades a subject from their raw potential', () => {
  const feeble = phrenologyGrade(mkSlave({ stats: { might: 3, agility: 3, intellect: 3, charisma: 3, cunning: 3, resilience: 3 } }));
  const exemplar = phrenologyGrade(mkSlave({ stats: { might: 12, agility: 12, intellect: 12, charisma: 12, cunning: 12, resilience: 12 } }));
  assert.equal(feeble.grade, 'Feeble');
  assert.equal(exemplar.grade, 'Exemplar');
  assert.ok(exemplar.score > feeble.score);
});

test('foreign stock is preferred; domestic is not', () => {
  assert.equal(isForeignSlave(mkSlave({ origin: 'Europan Regulatory Directorate' })), true);
  assert.equal(isForeignSlave(mkSlave({ origin: 'Market Auction' })), false);
  assert.equal(isForeignSlave(mkSlave({ origin: 'Insane Asylum' })), false);
});

test('genetic experimentation refines slaves (Eugenicist office required)', () => {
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
});

test('foreign stock gains the documented +2 stat / +15 workRate and +8 health', () => {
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
});

test('phrenologyGrade tolerates corrupt/partial stats (NaN poison guard)', () => {
  // A save with missing stat fields must not produce NaN from the sum.
  const broken = mkSlave({ stats: {} as unknown as Slave['stats'] });
  const r = phrenologyGrade(broken);
  assert.ok(Number.isFinite(r.score), `score must be finite, got ${r.score}`);
  assert.equal(r.score, 36, 'six neutral stats (6) sum to 36');
  assert.equal(r.grade, 'Common');
});

test('a dead or non-finite-health subject cannot be experimented on', () => {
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
});

test('experimentGenetics tolerates a missing target stat (safeCurrent fallback)', () => {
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
});
