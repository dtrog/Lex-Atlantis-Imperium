import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { applyZersetzung, psycheDisorder } from './propagandaEngine';
import {
  WUNDERWAFFEN_CATALOG,
  developWonderWeapon,
  deployWonderWeapon,
  enslaveInmate,
  experimentOnInmate,
  tortureInmate,
} from './psychwarEngine';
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

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 20000, energyStockpile: 5000 });

test('psyche maps to escalating mental disorders', () => {
  assert.equal(psycheDisorder(100), null);
  assert.equal(psycheDisorder(60), 'Paranoia');
  assert.equal(psycheDisorder(40), 'Paranoid delusions');
  assert.equal(psycheDisorder(20), 'Mental breakdown');
});

test('Zersetzung breaks a citizen and institutionalizes them', () => {
  let state = rich();
  state = { ...state, currentOfficeId: 'custos_umbrae' };
  const agent = state.autonomousAgents[0];
  assert.equal(state.asylumInmates.length, 0);

  // time_is_a_circle hits for 30 psyche; four strikes break the mind.
  for (let i = 0; i < 4; i += 1) {
    state = applyZersetzung(state, agent.id, 'agent', 'time_is_a_circle').state;
  }
  assert.equal(state.asylumInmates.length, 1, 'the broken citizen is institutionalized');
  assert.equal(state.autonomousAgents.some((a) => a.id === agent.id), false, 'removed from the polity');
  assert.equal(state.asylumInmates[0].disorder, 'Mental breakdown');
  assert.ok(computeBrands(state).includes('Zersetzer'));
});

test('inmates can be enslaved, tortured, or experimented upon', () => {
  let state = rich();
  state = { ...state, currentOfficeId: 'custos_umbrae' };
  const agent = state.autonomousAgents[0];
  state = applyZersetzung(state, agent.id, 'agent', 'time_is_a_circle').state;
  state = applyZersetzung(state, agent.id, 'agent', 'time_is_a_circle').state;
  state = applyZersetzung(state, agent.id, 'agent', 'time_is_a_circle').state;
  state = applyZersetzung(state, agent.id, 'agent', 'time_is_a_circle').state;
  const inmate = state.asylumInmates[0];

  // Enslaving and torturing require the torturer's office.
  state = { ...state, currentOfficeId: 'torturer' };

  const enslaved = enslaveInmate(state, inmate.id);
  assert.equal(enslaved.ok, true);
  assert.equal(enslaved.state.slaves.length, state.slaves.length + 1);

  const tortured = tortureInmate(state, inmate.id);
  assert.equal(tortured.ok, true);
  assert.ok(tortured.state.dinarii > state.dinarii, 'rehabilitation yields intel');

  // Experimentation requires the Psychiatrist office.
  const denied = experimentOnInmate(state, inmate.id);
  assert.equal(denied.ok, false, 'requires psychiatrist');
  const asPsych = experimentOnInmate({ ...state, currentOfficeId: 'psychiatrist' as never, energyStockpile: 100 }, inmate.id);
  assert.equal(asPsych.ok, true);
  assert.ok(asPsych.state.energyStockpile > 100, 'experiment yields research energy');
});

test('Wunderwaffen can be developed and deployed', () => {
  let state = rich();
  state = { ...state, currentOfficeId: 'imperator' };
  const weapon = WUNDERWAFFEN_CATALOG[0]; // sonnengewehr, no tech gate
  const dev = developWonderWeapon(state, weapon.id);
  assert.equal(dev.ok, true);
  assert.ok(dev.state.wonderWeapons.includes(weapon.id));

  const nation = dev.state.nations.find((n) => n.stance !== 'subjugated')!;
  const dep = deployWonderWeapon(dev.state, weapon.id, nation.id);
  assert.equal(dep.ok, true);
  assert.ok(dep.state.deployedWonderWeapons.includes(weapon.id));
  assert.equal(dep.state.nations.find((n) => n.id === nation.id)!.stance, 'subjugated', 'sun gun subjugates');

  // A tech-gated weapon requires its technology.
  const gated = WUNDERWAFFEN_CATALOG.find((w) => w.requiresTech)!;
  const denied = developWonderWeapon(state, gated.id);
  assert.equal(denied.ok, false, 'requires technology');
});
