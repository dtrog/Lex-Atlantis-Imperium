import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { moralAffinity, moralAlignment } from './morality';
import {
  abolishEugenics,
  democratizeSociety,
  emancipateSlaves,
  healPsyche,
  humanitarianAid,
  proposeAlliance,
  rehabilitateInmate,
} from './benevolenceEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

test('moral alignment and affinity: like meets like', () => {
  assert.equal(moralAlignment({ ...createInitialCampaign(PROFILE), ethicalScore: 60 }), 'good');
  assert.equal(moralAlignment({ ...createInitialCampaign(PROFILE), ethicalScore: -60 }), 'evil');
  assert.equal(moralAlignment({ ...createInitialCampaign(PROFILE), ethicalScore: 0 }), 'neutral');

  assert.equal(moralAffinity('good', 'good'), 1);
  assert.equal(moralAffinity('evil', 'evil'), 1);
  assert.equal(moralAffinity('good', 'evil'), 0);
  assert.equal(moralAffinity('good', 'neutral'), 0.5);
});

test('the good path eradicates discrimination, frees slaves, and democratizes', () => {
  let state: CampaignState = createInitialCampaign(PROFILE);
  state = { ...state, eugenicsPolicy: { active: true, approvedTraits: ['iron_blooded'], rejectedTraits: ['benevolent_steward'] }, slaves: [{ id: 's1', name: 'Draven', gender: 'male', origin: 'Raid', capturedCycle: 0, stats: state.characterStats, working: true, health: 80, workRate: 40, rations: 'full' }] };

  state = abolishEugenics(state);
  assert.equal(state.eugenicsPolicy.active, false, 'eugenics abolished');

  state = emancipateSlaves(state);
  assert.equal(state.slaves.length, 0, 'slaves freed');
  assert.ok(state.deeds.some((d) => d.epithet === 'Merciful'));

  const tyrBefore = state.alignment.tyranny;
  const controlBefore = state.stateControl;
  state = democratizeSociety(state);
  assert.ok(state.stateControl < controlBefore, 'surveillance recedes');
  assert.ok(state.alignment.tyranny < tyrBefore, 'tyranny recedes');
  assert.ok(state.deeds.some((d) => d.epithet === 'Reformer'));
});

test('humanitarian aid, healing, and rehabilitation are the gentle hand', () => {
  const state: CampaignState = { ...createInitialCampaign(PROFILE), dinarii: 1000 };
  const nation = state.nations.find((n) => n.stance === 'neutral')!;
  const aid = humanitarianAid(state, nation.id);
  assert.equal(aid.ok, true);
  assert.ok(aid.state.nations.find((n) => n.id === nation.id)!.stability > nation.stability);

  const agent = state.autonomousAgents[0];
  const healed = healPsyche({ ...state, autonomousAgents: state.autonomousAgents.map((a) => (a.id === agent.id ? { ...a, psyche: 20, disorder: 'Paranoia' } : a)) }, agent.id, 'agent');
  assert.equal(healed.autonomousAgents.find((a) => a.id === agent.id)!.disorder, null);
  assert.ok(healed.autonomousAgents.find((a) => a.id === agent.id)!.psyche! > 20);

  const withInmate: CampaignState = { ...state, asylumInmates: [{ id: 'inm1', name: 'Kael', originKind: 'citizen', originId: 'a', psyche: 30, disorder: 'Paranoid delusions', criminalRecord: 60, institutionalized: true, enslaved: false, tortured: false, committedCycle: 0 }] };
  const rehab = rehabilitateInmate(withInmate, 'inm1');
  assert.equal(rehab.ok, true);
  assert.ok(rehab.state.asylumInmates[0].psyche > 30);
  assert.ok(rehab.state.asylumInmates[0].criminalRecord < 60);
});

test('alliances are natural with nations of matching moral character', () => {
  const goodState: CampaignState = { ...createInitialCampaign(PROFILE), dinarii: 500, ethicalScore: 60 };
  const goodNation = goodState.nations.find((n) => n.moralStance === 'good' && n.stance !== 'allied')!;
  const res = proposeAlliance(goodState, goodNation.id);
  assert.equal(res.ok, true);
  assert.ok(res.state.dinarii > goodState.dinarii - 100, 'matching alliance is discounted');

  const evilState: CampaignState = { ...createInitialCampaign(PROFILE), dinarii: 500, ethicalScore: -60 };
  const evilNation = evilState.nations.find((n) => n.moralStance === 'evil')!;
  assert.equal(proposeAlliance(evilState, evilNation.id).ok, true, 'evil allies with evil');

  // Good cannot cheaply ally evil.
  const goodVsEvil = proposeAlliance({ ...goodState, dinarii: 100 }, goodState.nations.find((n) => n.moralStance === 'evil')!.id);
  assert.equal(goodVsEvil.ok, false, 'good vs evil alliance is too costly at low funds');
});
