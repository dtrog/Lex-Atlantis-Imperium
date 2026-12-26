// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  enrollInMadchen,
  graduateMadchenIfReady,
  hasMadchenPotential,
  isGraduatedMadchen,
  MADCHEN_TRAINING_CYCLES,
  madchenGraduateCombatBonus,
  stepMadchenTraining,
} from './madchenEngine';
import { MADCHEN_DISCIPLINE_MAX_LEVEL } from './madchenTraining';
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['only girls of grit are Mädchen material', () => {
  assert.equal(hasMadchenPotential(heir()).potential, true, 'grit 17 clears the standard');
  assert.equal(hasMadchenPotential(heir({ gender: 'male' })).potential, false, 'girls only');
  assert.equal(
    hasMadchenPotential(heir({ stats: { might: 3, agility: 3, intellect: 5, charisma: 5, cunning: 4, resilience: 3 } })).potential,
    false,
    'grit too low'
  );
}],
  ['enrolling a girl of promise puts her in the camps', () => {
  const res = enrollInMadchen(withHeir(heir()), 'heir_m');
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.heirs[0].madchen?.enrolled, true);
  assert.equal(enrollInMadchen(res.state, 'heir_m').ok, false, 'not twice');
}],
  ['four drills raise an elite candidate, but drills alone never graduate her', () => {
  let state = enrollInMadchen(withHeir(heir()), 'heir_m').state;
  assert.deepEqual(state.dynasty.heirs[0].madchen?.disciplines, { gladius: 0, silence: 0, venom: 0, beastmastery: 0 }, 'enrolment seeds all four disciplines at zero');
  for (let i = 0; i < MADCHEN_TRAINING_CYCLES; i += 1) state = stepMadchenTraining(state);
  const drilled = state.dynasty.heirs[0];
  assert.equal(drilled.madchen?.graduated, false);
  assert.equal(drilled.madchen?.trainingCycles, MADCHEN_TRAINING_CYCLES);
  assert.equal(drilled.madchen?.disciplines?.gladius, MADCHEN_DISCIPLINE_MAX_LEVEL, 'the default tutor drills the gladius');
  assert.equal(drilled.madchen?.disciplines?.silence, 0, 'one chosen discipline per cycle');
  assert.equal(drilled.madchen?.bloodRites?.completed ?? 0, 0);
  assert.ok((drilled.combatLevel ?? 0) > 0, 'the camps raised her blade');
  assert.equal(isGraduatedMadchen(drilled), false, 'without four bloods she is not Elite');
  state = stepMadchenTraining(state);
  assert.equal(state.dynasty.heirs[0].madchen?.trainingCycles, MADCHEN_TRAINING_CYCLES, 'drills stop at four until the bloods are sealed');
  assert.equal(state.dynasty.heirs[0].madchen?.disciplines?.gladius, MADCHEN_DISCIPLINE_MAX_LEVEL, 'a maxed discipline is never double-counted');
}],
  ['boys and the ungifted are refused the Mädchen', () => {
  assert.equal(enrollInMadchen(withHeir(heir({ gender: 'male' })), 'heir_m').ok, false);
  const weak = heir({ stats: { might: 2, agility: 2, intellect: 5, charisma: 5, cunning: 4, resilience: 2 } });
  assert.equal(enrollInMadchen(withHeir(weak), 'heir_m').ok, false);
}],
  ['graduation pays +30 DA and +5 arena glory only after all four bloods, exactly once', () => {
  let state = enrollInMadchen(withHeir(heir()), 'heir_m').state;
  state = {
    ...state,
    arenaRecord: { tournamentsHeld: 2, tournamentsWon: 1, spectacleHigh: 40, crowdFervor: 30 },
  };
  const dinariiBefore = state.dinarii;
  for (let i = 0; i < MADCHEN_TRAINING_CYCLES; i += 1) state = stepMadchenTraining(state);
  assert.equal(state.dinarii, dinariiBefore, 'four drills alone pay no graduation purse');
  assert.equal(state.arenaRecord?.crowdFervor, 30);
  state = {
    ...state,
    dynasty: { ...state.dynasty, heirs: state.dynasty.heirs.map((h) => ({ ...h, madchen: { ...h.madchen!, firstBloodCycle: 1, bloodlust: 60, bloodRites: { completed: 4, fatalities: 3, humiliations: 3 } } })) },
  };
  state = graduateMadchenIfReady(state, 'heir_m');
  const h = state.dynasty.heirs[0];
  assert.equal(h.madchen?.graduated, true);
  assert.equal(h.madchen?.disciplines?.gladius, MADCHEN_DISCIPLINE_MAX_LEVEL, 'graduation needs a maxed discipline');
  assert.deepEqual(h.madchen?.legend, { rank: 'knife', tier: 0, updatedCycle: state.cycle }, 'graduation plants the Knife rung of the legend ladder');
  assert.equal(state.dinarii, dinariiBefore + 30, '+30 DA once all four bloods and drills are complete');
  assert.equal(state.arenaRecord?.crowdFervor, 35, '+5 arena favour');
  assert.equal(state.arenaRecord?.tournamentsHeld, 2, 'existing record counters preserved');
  const afterPurse = state.dinarii;
  state = graduateMadchenIfReady(state, 'heir_m');
  assert.equal(state.dinarii, afterPurse, 'the graduated latch prevents a second payout');
}],
  ['every graduate earns the full purse and glory when several finish together', () => {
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
  assert.equal(state.dynasty.heirs.filter((h) => h.madchen?.graduated).length, 0, 'drills only: both await their four bloods');
  state = {
    ...state,
    dynasty: { ...state.dynasty, heirs: state.dynasty.heirs.map((h) => ({ ...h, madchen: { ...h.madchen!, firstBloodCycle: 1, bloodlust: 60, bloodRites: { completed: 4, fatalities: 3, humiliations: 3 } } })) },
  };
  // Loaded exactly at the last gate: the next camp step pays both at once.
  state = stepMadchenTraining(state);

  assert.equal(state.dynasty.heirs.filter((h) => h.madchen?.graduated).length, 2);
  assert.deepEqual(state.dynasty.heirs.map((h) => h.madchen?.disciplines?.gladius), [4, 4], 'both mastered the gladius before the bloods were sealed');
  assert.equal(state.dinarii, 1060, '+30 DA per graduate, not once per cycle');
  assert.equal(state.arenaRecord?.crowdFervor, 40, '+5 glory per graduate');
  assert.match(state.markusBriefing, /Julia Vex and Claudia Vex graduate/);
}],
  ['a graduated Mädchen adds +8 combat power, otherwise none', () => {
  assert.equal(madchenGraduateCombatBonus(heir()), 0);
  assert.equal(madchenGraduateCombatBonus(undefined), 0);
  const graduated = heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: true } });
  assert.equal(madchenGraduateCombatBonus(graduated), 8);
  const stillTraining = heir({ madchen: { enrolled: true, trainingCycles: 2, graduated: false } });
  assert.equal(madchenGraduateCombatBonus(stillTraining), 0);
  const drilledButUnblooded = heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, disciplines: { gladius: 4, silence: 0, venom: 0, beastmastery: 0 } } });
  assert.equal(madchenGraduateCombatBonus(drilledButUnblooded), 0, 'the graduation bonus needs the Elite latch, not drills alone');
}],
  ['four drill cycles and four sealed bloods graduate her; neither alone does', () => {
  const bloods = { completed: 4, fatalities: 3, humiliations: 3 };
  const unblooded = heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false } });
  const unbloodedState = withHeir(unblooded);
  assert.equal(graduateMadchenIfReady(unbloodedState, 'heir_m'), unbloodedState, 'four drills without the four bloods do not graduate her');
  const legacy = heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 60, bloodRites: bloods } });
  const state = withHeir(legacy);
  const graduated = graduateMadchenIfReady(state, 'heir_m');
  assert.equal(graduated.dynasty.heirs[0].madchen?.graduated, true, 'four drill cycles plus four sealed bloods is the doctrine gate');
  assert.equal(graduated.dinarii, state.dinarii + 30, 'the graduation purse is paid once on the Elite latch');
  assert.equal(graduateMadchenIfReady(graduated, 'heir_m'), graduated, 'the latch closes: no second purse');
  assert.equal(graduated.dynasty.heirs[0].madchen?.trainingCycles, 4, 'graduation does not mint another drill cycle');
  const threeCycles = heir({ madchen: { enrolled: true, trainingCycles: 3, graduated: false, firstBloodCycle: 1, bloodlust: 60, bloodRites: bloods, disciplines: { gladius: 4, silence: 4, venom: 4, beastmastery: 4 } } });
  assert.equal(graduateMadchenIfReady(withHeir(threeCycles), 'heir_m').dynasty.heirs[0].madchen?.graduated, false, 'three drill cycles never graduate her, however many disciplines are maxed');
}],
  ['the chosen discipline is a boon, not the gate: four cycles of any focus plus the bloods graduate her', () => {
  const make = (madchen: DynastyHeir['madchen']): CampaignState => withHeir(heir({ madchen }));
  const bloods = { completed: 4, fatalities: 3, humiliations: 3 };
  const three = make({ enrolled: true, trainingCycles: 3, graduated: false, firstBloodCycle: 1, bloodlust: 60, bloodRites: bloods, disciplines: { gladius: 3, silence: 3, venom: 3, beastmastery: 3 } });
  assert.equal(graduateMadchenIfReady(three, 'heir_m'), three, 'three drill cycles with all four bloods is not yet Elite');
  const bare = make({ enrolled: true, trainingCycles: 4, graduated: false, firstBloodCycle: 1, bloodlust: 60, bloodRites: bloods });
  assert.equal(graduateMadchenIfReady(bare, 'heir_m').dynasty.heirs[0].madchen?.graduated, true, 'four drill cycles + four bloods opens the gate even with zero discipline levels');
  let state = enrollInMadchen(withHeir(heir()), 'heir_m').state;
  for (let i = 0; i < MADCHEN_TRAINING_CYCLES; i += 1) state = stepMadchenTraining(state, 'venom');
  const poisoner = state.dynasty.heirs[0];
  assert.equal(poisoner.madchen?.disciplines?.venom, MADCHEN_DISCIPLINE_MAX_LEVEL);
  assert.equal(poisoner.madchen?.disciplines?.gladius, 0, 'the chosen discipline is the only one that advances');
  assert.equal(poisoner.madchen?.graduated, false, 'four venom cycles without the bloods is not Elite');
  state = {
    ...state,
    dynasty: { ...state.dynasty, heirs: state.dynasty.heirs.map((h) => ({ ...h, madchen: { ...h.madchen!, firstBloodCycle: 1, bloodlust: 60, bloodRites: bloods } })) },
  };
  state = stepMadchenTraining(state, 'venom');
  assert.equal(state.dynasty.heirs[0].madchen?.graduated, true, 'the backstop recognises four drill cycles plus all four bloods');
  const capState = stepMadchenTraining(state, 'venom');
  assert.equal(capState.dynasty.heirs[0].madchen?.trainingCycles, MADCHEN_TRAINING_CYCLES, 'a graduated girl is never drilled again');
}],
];







test('madchenEngine.test.ts — 9 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const lines = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return "  - " + caseName + ": " + message;
  });
  throw new Error(
    failures.length + " of " + CASES.length + " case(s) failed in " + 'madchenEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
