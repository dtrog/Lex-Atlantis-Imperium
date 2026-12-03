import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  TECHNOLOGIES,
  accrueEnergy,
  computeEnergyOutput,
  corruptDataCenters,
  exchangeEnergy,
  exchangeTech,
  expandPowerPlant,
  overthrowGovernment,
  researchTech,
  sabotageFacility,
  spreadDoctrine,
} from './diplomacyEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const fresh = (): CampaignState => createInitialCampaign(PROFILE);

test('new nations with leader dossiers are seeded', () => {
  const state = fresh();
  const ids = state.nations.map((n) => n.id);
  for (const id of ['china', 'india', 'australia', 'nigeria']) {
    assert.ok(ids.includes(id), `${id} nation exists`);
  }
  const china = state.nations.find((n) => n.id === 'china')!;
  assert.ok(china.leaderProfile && china.leaderProfile.length > 80, 'leader profile is substantial');
  assert.ok(china.leaderTitle, 'leader title exists');
});

test('technology research costs DA + energy and unlocks tech', () => {
  const state: CampaignState = {
    ...fresh(),
    dinarii: 5000,
    energyStockpile: 500,
  };
  const ok = researchTech(state, 'aether_condenser');
  assert.equal(ok.ok, true);
  assert.ok(ok.state.researchedTechs.includes('aether_condenser'));
  assert.ok(ok.state.dinarii < state.dinarii);

  const poor: CampaignState = { ...state, dinarii: 0 };
  const fail = researchTech(poor, 'quantum_gate');
  assert.equal(fail.ok, false);
  assert.equal(fail.state.dinarii, 0);
});

test('power plants generate energy and upgrade tiers', () => {
  let state = fresh();
  assert.equal(computeEnergyOutput(state), 0);

  state = { ...state, dinarii: 10000, currentOfficeId: 'scientist' };
  const built = expandPowerPlant(state, 1);
  assert.equal(built.ok, true);
  assert.equal(built.state.powerPlants.length, 1);
  assert.ok(computeEnergyOutput(built.state) > 0);

  // A higher tier requires tech.
  state = built.state;
  const tier3 = expandPowerPlant(state, 3);
  assert.equal(tier3.ok, false, 'tier 3 requires technology');

  state = { ...state, researchedTechs: [...state.researchedTechs, 'promethium_bloom'] };
  const tier3ok = expandPowerPlant(state, 3);
  assert.equal(tier3ok.ok, true);

  // Energy accrues across cycles.
  const accrued = accrueEnergy(tier3ok.state);
  assert.ok(accrued.energyStockpile > 0, 'power grid accrues energy');
});

test('exchange energy and tech only with allies', () => {
  const state = fresh();
  const hostile = state.nations.find((n) => n.stance === 'hostile')!;
  const allied = state.nations.find((n) => n.stance === 'allied')!;

  assert.equal(exchangeEnergy(state, hostile.id).ok, false, 'no energy trade with hostiles');

  const withEnergy = { ...state, energyStockpile: 100 };
  const ok = exchangeEnergy(withEnergy, allied.id);
  assert.equal(ok.ok, true);
  assert.ok(ok.state.dinarii > withEnergy.dinarii, 'energy sold for DA');

  const tech = { ...state, dinarii: 5000 };
  assert.equal(exchangeTech(tech, hostile.id, 'promethium_bloom').ok, false);
  const techOk = exchangeTech(tech, allied.id, 'promethium_bloom');
  assert.equal(techOk.ok, true);
  assert.ok(techOk.state.researchedTechs.includes('promethium_bloom'));
});

test('covert operations destabilize, corrupt and overthrow nations', () => {
  const state = { ...fresh(), dinarii: 5000 };
  const target = state.nations.find((n) => n.stance === 'hostile')!;

  const sabotaged = sabotageFacility(state, target.id);
  assert.equal(sabotaged.ok, true);
  assert.ok(sabotaged.state.nations.find((n) => n.id === target.id)!.regulatoryGrip < target.regulatoryGrip);

  const corrupted = corruptDataCenters(state, target.id);
  assert.equal(corrupted.ok, true);
  const cNation = corrupted.state.nations.find((n) => n.id === target.id)!;
  assert.ok(cNation.stability < target.stability, 'data centers corrupted weaken stability');
  assert.ok((cNation.doctrineSpread ?? 0) > 0, 'doctrine spreads through corrupted data centers');

  // Overthrow only once destabilized.
  assert.equal(overthrowGovernment(state, target.id).ok, false);
  const weakened = {
    ...state,
    nations: state.nations.map((n) => (n.id === target.id ? { ...n, stability: 20 } : n)),
  };
  const overthrown = overthrowGovernment(weakened, target.id);
  assert.equal(overthrown.ok, true);
  assert.equal(overthrown.state.nations.find((n) => n.id === target.id)!.stance, 'subjugated');
});

test('Atlantis doctrine can be spread to foreign AI institutions', () => {
  const state = { ...fresh(), dinarii: 5000 };
  const neutral = state.nations.find((n) => n.stance === 'neutral')!;

  let current = state;
  let converted = false;
  for (let i = 0; i < 12; i += 1) {
    const res = spreadDoctrine(current, neutral.id);
    current = res.state;
    if (current.nations.find((n) => n.id === neutral.id)!.stance === 'allied') {
      converted = true;
      break;
    }
  }
  assert.equal(converted, true, 'sustained doctrine spreads convert a nation');
});

test('the tech tree has visible prerequisites and genetic splicing is directly researchable', () => {
  const state: CampaignState = { ...fresh(), dinarii: 5000, energyStockpile: 500 };

  // Genetic Splicing has no prerequisite and can be researched directly.
  const splicing = researchTech(state, 'genetic_splicing');
  assert.equal(splicing.ok, true, 'genetic splicing is directly researchable');
  assert.ok(splicing.state.researchedTechs.includes('genetic_splicing'));

  // A deeper tech is locked until its prerequisite is researched.
  const locked = researchTech(state, 'void_capacitor');
  assert.equal(locked.ok, false);
  assert.ok(/Requires Promethium Bloom/i.test(locked.message));

  const withBloom: CampaignState = { ...state, researchedTechs: ['aether_condenser', 'promethium_bloom'] };
  assert.equal(researchTech(withBloom, 'void_capacitor').ok, true, 'unlocked once the prerequisite is met');

  // Every technology node is defined in the tree.
  assert.ok(TECHNOLOGIES.some((t) => t.id === 'genetic_splicing'));
  assert.ok(TECHNOLOGIES.length >= 6);
});
