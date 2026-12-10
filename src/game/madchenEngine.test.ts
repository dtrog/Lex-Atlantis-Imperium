import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  enrollInMadchen,
  hasMadchenPotential,
  isGraduatedMadchen,
  MADCHEN_TRAINING_CYCLES,
  madchenGraduateCombatBonus,
  stepMadchenTraining,
} from './madchenEngine';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id: 'heir_m',
  name: 'Julia Vex',
  gender: 'female',
  stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 }, // grit 17
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Civic Reform',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  ...overrides,
});

const withHeir = (h: DynastyHeir): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dynasty: { ...base.dynasty, heirs: [h] } };
};

test('only girls of grit are Mädchen material', () => {
  assert.equal(hasMadchenPotential(heir()).potential, true, 'grit 17 clears the standard');
  assert.equal(hasMadchenPotential(heir({ gender: 'male' })).potential, false, 'girls only');
  assert.equal(
    hasMadchenPotential(heir({ stats: { might: 3, agility: 3, intellect: 5, charisma: 5, cunning: 4, resilience: 3 } })).potential,
    false,
    'grit too low'
  );
});

test('enrolling a girl of promise puts her in the camps', () => {
  const res = enrollInMadchen(withHeir(heir()), 'heir_m');
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.heirs[0].madchen?.enrolled, true);
  assert.equal(enrollInMadchen(res.state, 'heir_m').ok, false, 'not twice');
});

test('the camps drill their girls to graduation and elite combat level', () => {
  let state = enrollInMadchen(withHeir(heir()), 'heir_m').state;
  for (let i = 0; i < MADCHEN_TRAINING_CYCLES; i += 1) state = stepMadchenTraining(state);
  const h = state.dynasty.heirs[0];
  assert.equal(h.madchen?.graduated, true);
  assert.ok((h.combatLevel ?? 0) > 0, 'the camps raised her blade');
  assert.equal(isGraduatedMadchen(h), true);
});

test('boys and the ungifted are refused the Mädchen', () => {
  assert.equal(enrollInMadchen(withHeir(heir({ gender: 'male' })), 'heir_m').ok, false);
  const weak = heir({ stats: { might: 2, agility: 2, intellect: 5, charisma: 5, cunning: 4, resilience: 2 } });
  assert.equal(enrollInMadchen(withHeir(weak), 'heir_m').ok, false);
});

test('graduation pays +30 DA and +5 arena glory (crowd favour)', () => {
  let state = enrollInMadchen(withHeir(heir()), 'heir_m').state;
  state = {
    ...state,
    arenaRecord: { tournamentsHeld: 2, tournamentsWon: 1, spectacleHigh: 40, crowdFervor: 30 },
  };
  const dinariiBefore = state.dinarii;
  for (let i = 0; i < MADCHEN_TRAINING_CYCLES; i += 1) state = stepMadchenTraining(state);
  const h = state.dynasty.heirs[0];
  assert.equal(h.madchen?.graduated, true);
  assert.equal(state.dinarii, dinariiBefore + 30, '+30 DA on the graduating cycle');
  assert.equal(state.arenaRecord?.crowdFervor, 35, '+5 arena favour');
  assert.equal(state.arenaRecord?.tournamentsHeld, 2, 'existing record counters preserved');
});

test('every graduate earns the full purse and glory when several finish together', () => {
  const base = withHeir(heir());
  const second = heir({ id: 'heir_m2', name: 'Claudia Vex' });
  let state: CampaignState = {
    ...base,
    dinarii: 1000,
    dynasty: { ...base.dynasty, heirs: [base.dynasty.heirs[0], second] },
    arenaRecord: { tournamentsHeld: 0, tournamentsWon: 0, spectacleHigh: 0, crowdFervor: 30 },
  };
  state = enrollInMadchen(state, 'heir_m').state;
  state = enrollInMadchen(state, 'heir_m2').state;
  for (let i = 0; i < MADCHEN_TRAINING_CYCLES; i += 1) state = stepMadchenTraining(state);

  assert.equal(state.dynasty.heirs.filter((h) => h.madchen?.graduated).length, 2);
  assert.equal(state.dinarii, 1060, '+30 DA per graduate, not once per cycle');
  assert.equal(state.arenaRecord?.crowdFervor, 40, '+5 glory per graduate');
  assert.match(state.markusBriefing, /Julia Vex and Claudia Vex graduate/);
});

test('a graduated Mädchen adds +8 combat power, otherwise none', () => {
  assert.equal(madchenGraduateCombatBonus(heir()), 0);
  assert.equal(madchenGraduateCombatBonus(undefined), 0);
  const graduated = heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: true } });
  assert.equal(madchenGraduateCombatBonus(graduated), 8);
  const stillTraining = heir({ madchen: { enrolled: true, trainingCycles: 2, graduated: false } });
  assert.equal(madchenGraduateCombatBonus(stillTraining), 0);
});
