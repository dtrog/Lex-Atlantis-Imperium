import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  OPERATIVE_ARCHETYPES,
  dismissOperative,
  spawnOperative,
  stepOperatives,
} from './operativeEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const rich = (): CampaignState => ({ ...createInitialCampaign(PROFILE), dinarii: 5000 });

test('the player can spawn and dismiss doctrine operatives', () => {
  const state = rich();
  assert.ok(OPERATIVE_ARCHETYPES.length >= 9, 'a full cadre of roles exists');

  const res = spawnOperative(state, 'interrogator');
  assert.equal(res.ok, true);
  assert.equal(res.state.operatives.length, 1);
  assert.ok(res.state.dinarii < state.dinarii, 'spawning costs DA');
  assert.equal(res.state.operatives[0].roleId, 'interrogator');

  const dismissed = dismissOperative(res.state, res.state.operatives[0].id);
  assert.equal(dismissed.ok, true);
  assert.equal(dismissed.state.operatives.length, 0);
});

test('each spawned operative executes its role each cycle', () => {
  let state = rich();
  state = spawnOperative(state, 'saboteur').state;
  const before = state.nations.find((n) => n.stance !== 'allied' && n.stance !== 'subjugated')!;
  const stepped = stepOperatives(state);
  assert.equal(stepped.operatives[0].missionsRun, 1, 'the saboteur runs a mission');
  assert.ok(stepped.operatives[0].lastResult.length > 0);
  const after = stepped.nations.find((n) => n.id === before.id)!;
  assert.ok(after.stability < before.stability, 'the saboteur degrades the target');
});

test('the interrogator breaks prisoners; the psychiatrist follows conduct doctrine', () => {
  const prisoner = {
    id: 'pr_op',
    name: 'Vex',
    originNationId: 'europa',
    originNationName: 'Europan Regulatory Directorate',
    source: 'siege' as const,
    capturedCycle: 0,
    infoValue: 50,
    broken: false,
  };
  let state: CampaignState = { ...rich(), prisoners: [prisoner] };
  state = spawnOperative(state, 'interrogator').state;
  const stepped = stepOperatives(state);
  assert.equal(stepped.prisoners[0].broken, true, 'the interrogator broke the prisoner');

  const inmate = {
    id: 'inmate_op',
    name: 'Lucius',
    originKind: 'citizen' as const,
    originId: 'cit_1',
    psyche: 40,
    disorder: 'Paranoia',
    criminalRecord: 60,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 0,
  };
  const base = rich();
  // Lenient conduct (low tyranny) → the psychiatrist heals.
  const goodState: CampaignState = { ...base, alignment: { ...base.alignment, tyranny: 0 }, asylumInmates: [inmate] };
  const good = stepOperatives(spawnOperative(goodState, 'psychiatrist').state);
  assert.ok(good.asylumInmates[0].psyche > inmate.psyche, 'the lenient psychiatrist heals');

  // Tyrannical conduct (high tyranny) → the psychiatrist weaponizes the asylum.
  const evilState: CampaignState = { ...base, alignment: { ...base.alignment, tyranny: 40 }, asylumInmates: [{ ...inmate, tortured: false }] };
  const evil = stepOperatives(spawnOperative(evilState, 'psychiatrist').state);
  assert.equal(evil.asylumInmates[0].tortured, true, 'the tyrannical psychiatrist tortures');
});
