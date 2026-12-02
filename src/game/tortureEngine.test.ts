import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  capturePrisoner,
  interrogatePrisoner,
  makeExample,
  TORTURE_TECHNIQUES,
} from './tortureEngine';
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

test('captured enemies are brought to the torture dungeon', () => {
  const state: CampaignState = createInitialCampaign(PROFILE);
  const nation = state.nations.find((n) => n.stance === 'hostile')!;
  const captured = capturePrisoner(state, nation.id, 'siege');
  assert.equal(captured.prisoners.length, 1);
  assert.equal(captured.prisoners[0].originNationId, nation.id);
  assert.ok(captured.prisoners[0].infoValue > 0);
});

test('interrogation extracts intel and brands the player a Torturer', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  let state = capturePrisoner(base, nation.id, 'siege');
  const prisoner = state.prisoners[0];
  const purseBefore = state.dinarii;

  const res = interrogatePrisoner(state, prisoner.id, 'truth_serum');
  assert.equal(res.ok, true);
  assert.ok(res.state.dinarii > purseBefore, 'intel yields DA');
  assert.equal(res.state.prisoners.find((p) => p.id === prisoner.id)!.broken, true);
  assert.ok(computeBrands(res.state).includes('Torturer'), 'branded a Torturer');

  // A locked technique is rejected until the office is held.
  const locked = TORTURE_TECHNIQUES.find((t) => t.requiresOffice === 'torturer')!;
  const denied = interrogatePrisoner(capturePrisoner(base, nation.id, 'siege'), state.prisoners[0].id, locked.id);
  assert.equal(denied.ok, false, 'advanced technique requires the Torturer office');
});

test('making an example deters enemies and brands the player an Executioner', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  let state = capturePrisoner(base, nation.id, 'siege');
  const prisoner = state.prisoners[0];
  const domBefore = state.dominance;
  const oppBefore = state.oppositionPower;

  const res = makeExample(state, prisoner.id);
  assert.equal(res.ok, true);
  assert.equal(res.state.prisoners.length, 0);
  assert.ok(res.state.dominance > domBefore, 'spectacle raises dominance');
  assert.ok(res.state.oppositionPower < oppBefore, 'deterrence lowers opposition');
  assert.ok(computeBrands(res.state).includes('Executioner'), 'branded an Executioner');
});
