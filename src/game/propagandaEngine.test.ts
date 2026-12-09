import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  PROPAGANDA_TECHNIQUES,
  ZERSETZUNG_TECHNIQUES,
  spreadPropaganda,
  applyZersetzung,
  adjustStateControl,
} from './propagandaEngine';
import { computeBrands } from './deedsEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

test('propaganda spreads doctrine into a foreign nation', () => {
  const state = rich();
  const nation = state.nations.find((n) => n.stance === 'hostile')!;
  const res = spreadPropaganda(state, 'nation', nation.id, 'black_propaganda');
  assert.equal(res.ok, true);
  const n = res.state.nations.find((x) => x.id === nation.id)!;
  assert.ok((n.doctrineSpread ?? 0) > 0, 'doctrine spreads');
  assert.ok(n.stability < nation.stability, 'stability is shaken');
  assert.equal(res.state.propagandaCampaigns.length, 1);
  assert.ok(computeBrands(res.state).includes('Propagandist'), 'branded a Propagandist');
});

test('domestic propaganda raises Dominance and State Control', () => {
  const state = rich();
  const res = spreadPropaganda(state, 'atlantis', 'atlantis', 'white_propaganda');
  assert.equal(res.ok, true);
  assert.ok(res.state.dominance > state.dominance);
  assert.ok(res.state.stateControl > state.stateControl);
});

test('propaganda against a rival faction drains its influence', () => {
  const state = rich();
  const faction = state.rivalFactions[0];
  const res = spreadPropaganda(state, 'rival_faction', faction.id, 'deepfake_persona');
  assert.equal(res.ok, true);
  assert.ok(res.state.rivalFactions.find((f) => f.id === faction.id)!.influence < faction.influence);
});

test('Zersetzung decomposes family, citizens and slaves', () => {
  let state = rich();
  state = { ...state, currentOfficeId: 'custos_umbrae' };
  state = { ...state, dynasty: { ...state.dynasty, heirs: [{ id: 'heir_t', name: 'Marcus Minor', gender: 'male' as const, stats: state.characterStats, generation: 2, bornCycle: 0, ageCycles: 5, parentSpouseName: 'Livia', inheritedTraitIds: [], potentialStats: {}, doctrineFocus: 'Martial' as const, isDesignatedHeir: true, tutoringLevel: 0, affinity: 50, politicalStance: 'Iron Tyranny' as const, autonomyMood: 'Harmonious' as const, willingToJoinMission: false }] } };
  state = { ...state, slaves: [{ id: 'slave_t', name: 'Draven', gender: 'male' as const, origin: 'Test', capturedCycle: 0, stats: state.characterStats, working: true, health: 80, workRate: 40, rations: 'full' as const }] };

  const heirRes = applyZersetzung(state, 'heir_t', 'heir', 'character_assassination');
  assert.equal(heirRes.ok, true);
  assert.ok(heirRes.state.dynasty.heirs[0].affinity < 50, 'family affinity falls');
  assert.equal(heirRes.state.dynasty.heirs[0].autonomyMood, 'Rebellious');

  const slaveRes = applyZersetzung(state, 'slave_t', 'slave', 'intimidation');
  assert.equal(slaveRes.ok, true);
  assert.ok(slaveRes.state.slaves[0].workRate > 40, 'slave works harder under intimidation');
  assert.ok(slaveRes.state.slaves[0].health < 80, 'but the body wears');

  assert.ok(computeBrands(heirRes.state).includes('Zersetzer'), 'branded a Zersetzer');
});

test('tightening state control raises tyranny and opposition', () => {
  const state = rich();
  const next = adjustStateControl(state, 20);
  assert.equal(next.stateControl, state.stateControl + 20);
  assert.ok(next.alignment.tyranny > state.alignment.tyranny);
  assert.ok(next.oppositionPower > state.oppositionPower);

  const cap = adjustStateControl(next, 200);
  assert.equal(cap.stateControl, 100, 'state control is capped');
});

test('propaganda techniques are all distinct and defined', () => {
  assert.ok(PROPAGANDA_TECHNIQUES.length >= 6);
  assert.ok(ZERSETZUNG_TECHNIQUES.length >= 6);
  assert.equal(new Set(PROPAGANDA_TECHNIQUES.map((t) => t.id)).size, PROPAGANDA_TECHNIQUES.length);
  assert.equal(new Set(ZERSETZUNG_TECHNIQUES.map((t) => t.id)).size, ZERSETZUNG_TECHNIQUES.length);
});

test('Propaganda and Zersetzung histories stay bounded at 40 newest records', () => {
  const seedPropaganda = Array.from({ length: 60 }, (_, i) => ({
    id: `prop_seed_${i}`,
    techniqueId: 'white_propaganda',
    techniqueName: 'White Propaganda',
    targetKind: 'atlantis' as const,
    targetId: 'atlantis',
    targetName: 'Atlantis',
    cycle: i,
    summary: `seed ${i}`,
  }));
  const withHistory = { ...rich(), propagandaCampaigns: seedPropaganda };
  const spread = spreadPropaganda(withHistory, 'atlantis', 'atlantis', 'white_propaganda');
  assert.equal(spread.ok, true);
  assert.equal(spread.state.propagandaCampaigns.length, 40);
  assert.ok(spread.state.propagandaCampaigns[0].id.startsWith('prop_'), 'newest record first');
  assert.equal(spread.state.propagandaCampaigns[39].id, 'prop_seed_38', 'oldest records are trimmed');

  const seedZersetzung = Array.from({ length: 60 }, (_, i) => ({
    id: `zers_seed_${i}`,
    techniqueId: 'character_assassination',
    techniqueName: 'Character Assassination',
    targetId: 'faction',
    targetKind: 'rival_faction' as const,
    targetName: 'Rival',
    cycle: i,
    summary: `seed ${i}`,
  }));
  const state = {
    ...rich(),
    currentOfficeId: 'custos_umbrae' as const,
    zersetzungRecords: seedZersetzung,
  };
  const faction = state.rivalFactions[0];
  const decomposed = applyZersetzung(state, faction.id, 'rival_faction', 'character_assassination');
  assert.equal(decomposed.ok, true);
  assert.equal(decomposed.state.zersetzungRecords.length, 40);
  assert.ok(decomposed.state.zersetzungRecords[0].id.startsWith('zers_'), 'newest record first');
  assert.equal(decomposed.state.zersetzungRecords[39].id, 'zers_seed_38', 'oldest records are trimmed');
});
