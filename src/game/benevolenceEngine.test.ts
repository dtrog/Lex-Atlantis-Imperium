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
  pardonPrisoners,
  proposeAlliance,
  rehabilitateInmate,
  tryOwnOfficers,
} from './benevolenceEngine';
import { capturePrisoner } from './tortureEngine';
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
  state = { ...state, stateControl: 30, eugenicsPolicy: { active: true, approvedTraits: ['iron_blooded'], rejectedTraits: ['benevolent_steward'] }, slaves: [{ id: 's1', name: 'Draven', gender: 'male', origin: 'Raid', capturedCycle: 0, stats: state.characterStats, working: true, health: 80, workRate: 40, rations: 'full' }] };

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

test('abolishEugenics is idempotent — no repeat ethical-score farm', () => {
  const active: CampaignState = {
    ...createInitialCampaign(PROFILE),
    eugenicsPolicy: { active: true, approvedTraits: ['iron_blooded'], rejectedTraits: [] },
  };
  const abolished = abolishEugenics(active);
  assert.equal(abolished.eugenicsPolicy.active, false);
  assert.ok(abolished.ethicalScore > active.ethicalScore, '+12 applied once');

  const again = abolishEugenics(abolished);
  assert.equal(again.ethicalScore, abolished.ethicalScore, 'no repeat +12 farm');
  assert.equal(again, abolished, 'returns the same campaign when already inactive');
});

test('democratizeSociety no-ops when too poor or insufficiently pacified', () => {
  // Pacified: stateControl below the 25 threshold.
  const pacified: CampaignState = { ...createInitialCampaign(PROFILE), stateControl: 10, dinarii: 500 };
  assert.equal(democratizeSociety(pacified), pacified, 'pacified state is unchanged');

  // Too poor: dinarii below 150.
  const poor: CampaignState = { ...createInitialCampaign(PROFILE), stateControl: 40, dinarii: 100 };
  assert.equal(democratizeSociety(poor), poor, 'poor state is unchanged');

  // Eligible: deducts 150 DA and registers the reform obligation.
  const eligible: CampaignState = { ...createInitialCampaign(PROFILE), stateControl: 40, dinarii: 500 };
  const ok = democratizeSociety(eligible);
  assert.equal(ok.dinarii, 350, '150 DA deducted');
  assert.ok(ok.stateControl < 40, 'surveillance recedes');
  assert.ok(ok.deeds.some((d) => d.epithet === 'Reformer'));
  assert.ok((ok.maintenanceObligations ?? []).some((m) => m.kind === 'reform'), 'reform is a standing charge');
});

test('emancipateSlaves adds a welfare maintenance obligation proportional to freed count', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const withSlaves: CampaignState = {
    ...base,
    slaves: [
      { id: 's1', name: 'Draven', gender: 'male', origin: 'Raid', capturedCycle: 0, stats: base.characterStats, working: true, health: 80, workRate: 40, rations: 'full' },
      { id: 's2', name: 'Kira', gender: 'female', origin: 'Raid', capturedCycle: 0, stats: base.characterStats, working: true, health: 80, workRate: 40, rations: 'full' },
    ],
  };
  const freed = emancipateSlaves(withSlaves);
  assert.equal(freed.slaves.length, 0, 'slaves freed');
  const ob = (freed.maintenanceObligations ?? []).find((m) => m.kind === 'welfare');
  assert.ok(ob, 'emancipation registers a welfare obligation');
  assert.equal(ob!.costPerCycle, 20, 'cost proportional to freed count (2 × 10)');
});

test('Iudicium Militum: trying your own officers costs power and buys legitimacy', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), dominance: 50, oppositionPower: 20, ethicalScore: 0 };
  const res = tryOwnOfficers(base);
  assert.equal(res.ok, true);
  assert.ok(res.state.dominance < base.dominance, 'dominance sacrificed');
  assert.ok(res.state.oppositionPower > base.oppositionPower, 'the elite resent the tribunal');
  assert.ok(res.state.ethicalScore > base.ethicalScore, 'legitimacy gained');
  assert.ok(res.state.deeds.some((d) => d.epithet === 'Reformer'));
});

test('Amnestia: pardoning prisoners empties the cells at a cost of dominance', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), dominance: 50, oppositionPower: 20, ethicalScore: 0 };
  const nation = base.nations.find((n) => n.stance === 'hostile') ?? base.nations[0];
  const withPrisoner = capturePrisoner(base, nation.id, 'siege');
  assert.ok(withPrisoner.prisoners.length > 0, 'a prisoner exists');

  const res = pardonPrisoners(withPrisoner);
  assert.equal(res.ok, true);
  assert.equal(res.state.prisoners.length, 0, 'prisons empty');
  assert.ok(res.state.dominance < withPrisoner.dominance, 'dominance sacrificed');
  assert.ok(res.state.ethicalScore > withPrisoner.ethicalScore, 'mercy recorded');
  assert.ok(res.state.deeds.some((d) => d.epithet === 'Merciful'));

  assert.equal(pardonPrisoners(base).ok, false, 'nothing to pardon');
});
