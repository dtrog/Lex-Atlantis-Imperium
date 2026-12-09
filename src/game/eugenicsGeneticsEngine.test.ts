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

test('phrenologyGrade tolerates corrupt/partial stats (NaN poison guard)', () => {
  // A save with missing stat fields must not produce NaN from the sum.
  const broken = mkSlave({ stats: {} as unknown as Slave['stats'] });
  const r = phrenologyGrade(broken);
  assert.ok(Number.isFinite(r.score), `score must be finite, got ${r.score}`);
  assert.equal(r.score, 36, 'six neutral stats (6) sum to 36');
  assert.equal(r.grade, 'Common');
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
