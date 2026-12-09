import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, evaluateEnding } from './strategyEngine';
import { stepImperialFinance } from './financeEngine';
import {
  declareAtlantisReligion,
  declareImperatorGod,
  faithTier,
  proclaimDivus,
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

test('the Imperium is open-ended: religion requires dominance and coin, not victory', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(declareAtlantisReligion({ ...base, dominance: 50 }).ok, false, 'needs 85% dominance');

  const dom90 = { ...base, dominance: 90, dinarii: 500 };
  assert.equal(declareAtlantisReligion({ ...dom90, dinarii: 100 }).ok, false, 'the creed costs 500 DA');
  let state: CampaignState = declareAtlantisReligion(dom90).state;
  assert.equal(state.religionDeclared, true);
  assert.equal(state.dinarii, 0, 'the creed is paid for');
  assert.ok(state.faithLevel > 0);
  assert.equal(declareAtlantisReligion(state).ok, false, 'idempotent');

  // Deifying the Imperator requires the religion, the throne, faith, coin and Aether.
  assert.equal(declareImperatorGod({ ...state, currentOfficeId: 'civis' as never }).ok, false, 'only the Imperator');
  const funded: CampaignState = {
    ...state,
    currentOfficeId: 'imperator',
    dinarii: 5000,
    faithLevel: 60,
    resources: { ...state.resources, aetherCores: 200 },
  };
  assert.equal(declareImperatorGod({ ...funded, faithLevel: 10 }).ok, false, 'faith floor');
  state = declareImperatorGod(funded).state;
  assert.equal(state.imperatorGod, true);
  assert.equal(state.dinarii, 4000, 'deification costs 1000 DA');
  assert.equal(state.resources.aetherCores, 80, 'deification costs 120 Aether');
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

test('Divus requires world control, faith and a treasury — then ends in apotheosis', () => {
  const base = createInitialCampaign(PROFILE);
  const world: CampaignState = {
    ...base,
    religionDeclared: true,
    imperatorGod: true,
    currentOfficeId: 'imperator',
    faithLevel: 90,
    dominance: 100,
    dinarii: 5000,
    resources: { ...base.resources, aetherCores: 300 },
    nations: base.nations.map((n) => ({ ...n, stance: 'subjugated' as const })),
  };

  // Gate: every nation must be held.
  const partial: CampaignState = {
    ...world,
    nations: world.nations.map((n, i) => (i === 0 ? { ...n, stance: 'neutral' as const } : n)),
  };
  assert.equal(proclaimDivus(partial).ok, false, 'every nation must be held');

  // Gate: faith floor, treasury and Aether.
  assert.equal(proclaimDivus({ ...world, faithLevel: 10 }).ok, false, 'faith floor');
  assert.equal(proclaimDivus({ ...world, dinarii: 100 }).ok, false, 'DA cost');
  assert.equal(
    proclaimDivus({ ...world, resources: { ...world.resources, aetherCores: 10 } }).ok,
    false,
    'Aether cost'
  );

  const res = proclaimDivus(world);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.state.apotheosis?.divusProclaimed, true);
  assert.equal(res.state.endingReached, 'apotheosis_divus');
  assert.equal(res.state.dinarii, 2000, 'apotheosis costs 3000 DA');
  assert.equal(res.state.resources.aetherCores, 100, 'apotheosis costs 200 Aether');
  assert.equal(evaluateEnding(res.state), 'apotheosis_divus', 'the victory is terminal');
});

test('subjugation pays tribute each cycle, so conquest is not a fiscal loss', () => {
  const base = createInitialCampaign(PROFILE);
  const held: CampaignState = {
    ...base,
    nations: base.nations.map((n) => ({ ...n, stance: 'subjugated' as const })),
  };
  const before = stepImperialFinance(base).imperialTreasury ?? 0;
  const after = stepImperialFinance(held).imperialTreasury ?? 0;
  assert.ok(after > before, 'tribute outpaces occupation upkeep');
});
