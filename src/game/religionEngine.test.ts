import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  declareAtlantisReligion,
  declareImperatorGod,
  faithTier,
  spreadFaith,
} from './religionEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'logician' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

test('the Imperium is open-ended: religion requires dominance, not victory', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(declareAtlantisReligion({ ...base, dominance: 50 }).ok, false, 'needs 85% dominance');

  const dom90 = { ...base, dominance: 90, dinarii: 500 };
  let state: CampaignState = declareAtlantisReligion(dom90).state;
  assert.equal(state.religionDeclared, true);
  assert.ok(state.faithLevel > 0);
  assert.equal(declareAtlantisReligion(state).ok, false, 'idempotent');

  // Deifying the Imperator requires the religion and the throne.
  assert.equal(declareImperatorGod({ ...state, currentOfficeId: 'civis' as never }).ok, false, 'only the Imperator');
  state = declareImperatorGod({ ...state, currentOfficeId: 'imperator' as never }).state;
  assert.equal(state.imperatorGod, true);
  assert.equal(faithTier(state.faithLevel).length > 0, true);
});

test('the faith spreads to foreign nations', () => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = {
    ...base,
    religionDeclared: true,
    dinarii: 5000,
    nations: base.nations.map((n) => ({ ...n, doctrineSpread: 0 })),
  };
  const nation = state.nations.find((n) => n.stance === 'hostile')!;
  let current = state;
  for (let i = 0; i < 12; i += 1) {
    current = spreadFaith(current, nation.id).state;
    if (current.nations.find((n) => n.id === nation.id)!.stance === 'allied') break;
  }
  assert.equal(current.nations.find((n) => n.id === nation.id)!.stance, 'allied', 'sustained faith converts');
});
