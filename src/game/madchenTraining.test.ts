// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { enrollInMadchen, stepMadchenTraining } from './madchenEngine';
import {
  advanceMadchenDiscipline,
  emptyMadchenDisciplines,
  MADCHEN_BEASTMASTERY_DAMAGE_BONUS,
  MADCHEN_BEASTMASTERY_UNLOCK_LEVEL,
  MADCHEN_DISCIPLINES,
  MADCHEN_DISCIPLINE_DEFS,
  MADCHEN_DISCIPLINE_MAX_LEVEL,
  MADCHEN_SILENCE_CHANCE_PER_LEVEL,
  MADCHEN_VENOM_UNLOCK_LEVEL,
  madchenBeastBoutDamageMultiplier,
  madchenBeastmasteryUnlocked,
  madchenDisciplineComplete,
  madchenDisciplineLevel,
  madchenDisciplinesForHeir,
  madchenGladiusCombatBonus,
  madchenSilenceOpChanceBonus,
  madchenTrainingGraduationReady,
  madchenVenomUnlocked,
  normalizeMadchenDisciplines,
} from './madchenTraining';
import type { CampaignState, DynastyHeir, MadchenDisciplines } from './types';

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

const withDisciplines = (disciplines: Partial<MadchenDisciplines>): DynastyHeir =>
  heir({
    madchen: {
      enrolled: true,
      trainingCycles: 0,
      graduated: false,
      ...(disciplines ? { disciplines: { ...emptyMadchenDisciplines(), ...disciplines } } : {}),
    },
  });

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['enrolment seeds all four disciplines at zero and old saves read zero', () => {
    const fresh = enrollInMadchen(withHeir(heir()), 'heir_m').state.dynasty.heirs[0];
    assert.deepEqual(fresh.madchen?.disciplines, { gladius: 0, silence: 0, venom: 0, beastmastery: 0 });
    assert.deepEqual(emptyMadchenDisciplines(), { gladius: 0, silence: 0, venom: 0, beastmastery: 0 });
    // A pre-Wave-103 Mädchen has no `disciplines` key at all: every reader defaults to zero.
    const legacy = heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false } });
    assert.deepEqual(madchenDisciplinesForHeir(legacy), { gladius: 0, silence: 0, venom: 0, beastmastery: 0 });
    assert.equal(madchenDisciplineLevel(legacy, 'gladius'), 0);
    assert.equal(madchenDisciplineComplete(legacy), false);
    assert.equal(madchenTrainingGraduationReady(legacy), false);
    assert.deepEqual(madchenDisciplinesForHeir(undefined), { gladius: 0, silence: 0, venom: 0, beastmastery: 0 });
  }],
  ['the discipline normalizer clamps garbage into integers from zero to four', () => {
    assert.deepEqual(normalizeMadchenDisciplines(undefined), { gladius: 0, silence: 0, venom: 0, beastmastery: 0 });
    assert.deepEqual(normalizeMadchenDisciplines('nonsense'), { gladius: 0, silence: 0, venom: 0, beastmastery: 0 });
    assert.deepEqual(
      normalizeMadchenDisciplines({ gladius: 99, silence: -3, venom: Number.NaN, beastmastery: 2.9 }),
      { gladius: 4, silence: 0, venom: 0, beastmastery: 2 },
    );
    assert.deepEqual(normalizeMadchenDisciplines({ gladius: 3 }), { gladius: 3, silence: 0, venom: 0, beastmastery: 0 });
    const crazy = heir({ madchen: { enrolled: true, trainingCycles: 0, graduated: false, disciplines: { gladius: 12, silence: -1, venom: 2.5, beastmastery: Number.POSITIVE_INFINITY } } });
    assert.deepEqual(madchenDisciplinesForHeir(crazy), { gladius: 4, silence: 0, venom: 2, beastmastery: 0 });
    assert.equal(madchenGladiusCombatBonus(crazy), 2, 'boons read the clamped, not the raw, level');
  }],
  ['one chosen discipline advances per cycle and the cap is four', () => {
    let state = enrollInMadchen(withHeir(heir()), 'heir_m').state;
    state = stepMadchenTraining(state, 'silence');
    let h = state.dynasty.heirs[0];
    assert.deepEqual(h.madchen?.disciplines, { gladius: 0, silence: 1, venom: 0, beastmastery: 0 });
    assert.equal(h.madchen?.trainingCycles, 1);
    assert.equal(h.combatLevel, 1, 'the camp still raises raw combatLevel one step');
    for (let i = 0; i < 4; i += 1) state = stepMadchenTraining(state, 'silence');
    h = state.dynasty.heirs[0];
    assert.equal(h.madchen?.disciplines?.silence, MADCHEN_DISCIPLINE_MAX_LEVEL);
    assert.equal(h.madchen?.trainingCycles, 4, 'a cycle at the discipline cap is a no-op, not another tick');
    assert.equal(h.combatLevel, 4, 'no combatLevel is farmed past the cap');
    assert.equal(h.madchen?.graduated, false, 'silence 4 alone (no bloods) is not Elite');
    const capped = stepMadchenTraining(state, 'silence');
    assert.equal(capped, state, 'a fully capped single-discipline cycle returns the same campaign reference');
    const other = stepMadchenTraining(state, 'venom');
    assert.equal(other.dynasty.heirs[0].madchen?.disciplines?.venom, 1, 'she can still train another discipline after capping one');
    assert.equal(other.dynasty.heirs[0].madchen?.trainingCycles, 5);
    assert.equal(advanceMadchenDiscipline(withDisciplines({ gladius: 4 }), 'gladius'), null, 'advance refuses an already-maxed discipline');
  }],
  ['discipline completion and the graduation gate need one level four plus all four bloods', () => {
    const bloods = { completed: 4, fatalities: 3, humiliations: 3 };
    const atFour = withDisciplines({ gladius: 4 });
    assert.equal(madchenDisciplineComplete(atFour), true);
    assert.equal(madchenTrainingGraduationReady(atFour), false, 'no bloods yet');
    const withBloods = { ...atFour, madchen: { ...atFour.madchen!, firstBloodCycle: 1, bloodlust: 60, bloodRites: bloods } };
    assert.equal(madchenTrainingGraduationReady(withBloods), true);
    for (const id of ['silence', 'venom', 'beastmastery'] as const) {
      const other = withDisciplines({ [id]: 4 });
      const otherBlooded = { ...other, madchen: { ...other.madchen!, bloodRites: bloods } };
      assert.equal(madchenTrainingGraduationReady(otherBlooded), true, `${id} at 4 also opens the gate`);
    }
    const three = withDisciplines({ gladius: 3, silence: 3, venom: 3, beastmastery: 3 });
    assert.equal(madchenTrainingGraduationReady({ ...three, madchen: { ...three.madchen!, bloodRites: bloods } }), false, '3 everywhere is not a mastery');
    const onlyBloods = heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false, bloodRites: bloods } });
    assert.equal(madchenDisciplineComplete(onlyBloods), false);
    assert.equal(madchenTrainingGraduationReady(onlyBloods), false, 'all four bloods + legacy drills without a maxed discipline is not enough');
    const graduated = withDisciplines({ gladius: 4 });
    assert.equal(madchenTrainingGraduationReady({ ...graduated, madchen: { ...graduated.madchen!, graduated: true, bloodRites: bloods } }), false, 'the graduated latch closes the gate');
    const unenrolled = { ...withBloods, madchen: { ...withBloods.madchen!, enrolled: false } };
    assert.equal(madchenTrainingGraduationReady(unenrolled), false, 'only enrolled girls graduate');
  }],
  ['the gladius boon adds an effective combat level for every two levels', () => {
    assert.equal(madchenGladiusCombatBonus(withDisciplines({ gladius: 0 })), 0);
    assert.equal(madchenGladiusCombatBonus(withDisciplines({ gladius: 1 })), 0, '+1 gladius adds no effective level yet');
    assert.equal(madchenGladiusCombatBonus(withDisciplines({ gladius: 2 })), 1);
    assert.equal(madchenGladiusCombatBonus(withDisciplines({ gladius: 3 })), 1);
    assert.equal(madchenGladiusCombatBonus(withDisciplines({ gladius: 4 })), 2, '+2 effective levels at mastery');
    assert.equal(madchenGladiusCombatBonus(undefined), 0);
    assert.equal(madchenGladiusCombatBonus(withDisciplines({ silence: 4 })), 0, 'other disciplines do not feed the arena boon');
  }],
  ['the silence boon adds one percent operation chance per level', () => {
    assert.equal(MADCHEN_SILENCE_CHANCE_PER_LEVEL, 0.01);
    assert.equal(madchenSilenceOpChanceBonus(withDisciplines({ silence: 0 })), 0);
    assert.equal(madchenSilenceOpChanceBonus(withDisciplines({ silence: 1 })), 0.01);
    assert.equal(madchenSilenceOpChanceBonus(withDisciplines({ silence: 3 })), 0.03);
    assert.equal(madchenSilenceOpChanceBonus(withDisciplines({ silence: 4 })), 0.04);
    assert.equal(madchenSilenceOpChanceBonus(undefined), 0);
    assert.equal(madchenSilenceOpChanceBonus(withDisciplines({ gladius: 4 })), 0, 'only the silence track grants this');
  }],
  ['venom and beastmastery boons unlock at level one', () => {
    assert.equal(MADCHEN_VENOM_UNLOCK_LEVEL, 1);
    assert.equal(MADCHEN_BEASTMASTERY_UNLOCK_LEVEL, 1);
    assert.equal(MADCHEN_BEASTMASTERY_DAMAGE_BONUS, 0.1);
    assert.equal(madchenVenomUnlocked(withDisciplines({})), false);
    assert.equal(madchenVenomUnlocked(withDisciplines({ venom: 1 })), true);
    assert.equal(madchenVenomUnlocked(withDisciplines({ venom: 4 })), true);
    assert.equal(madchenVenomUnlocked(undefined), false);
    assert.equal(madchenBeastmasteryUnlocked(withDisciplines({})), false);
    assert.equal(madchenBeastmasteryUnlocked(withDisciplines({ beastmastery: 1 })), true);
    assert.equal(madchenBeastBoutDamageMultiplier(withDisciplines({})), 1, 'no beast tracking, no bonus');
    assert.equal(madchenBeastBoutDamageMultiplier(withDisciplines({ beastmastery: 1 })), 1.1);
    assert.equal(madchenBeastBoutDamageMultiplier(withDisciplines({ beastmastery: 4 })), 1.1, 'the damage bonus does not stack past 1.1');
    assert.equal(madchenBeastBoutDamageMultiplier(undefined), 1);
    assert.equal(madchenVenomUnlocked(withDisciplines({ beastmastery: 4 })), false, 'each boon reads only its own discipline');
  }],
  ['a per-heir focus map lets two girls train different disciplines', () => {
    const base = withHeir(heir());
    const second = heir({ id: 'heir_m2', name: 'Claudia Vex' });
    let state: CampaignState = {
      ...base,
      dynasty: { ...base.dynasty, heirs: [base.dynasty.heirs[0], second] },
    };
    state = enrollInMadchen(state, 'heir_m').state;
    state = enrollInMadchen(state, 'heir_m2').state;
    state = stepMadchenTraining(state, { heir_m: 'beastmastery', heir_m2: 'venom' });
    const [a, b] = state.dynasty.heirs;
    assert.deepEqual(a.madchen?.disciplines, { gladius: 0, silence: 0, venom: 0, beastmastery: 1 });
    assert.deepEqual(b.madchen?.disciplines, { gladius: 0, silence: 0, venom: 1, beastmastery: 0 });
    state = stepMadchenTraining(state, { heir_m: 'beastmastery' });
    assert.equal(state.dynasty.heirs[0].madchen?.disciplines?.beastmastery, 2);
    assert.equal(state.dynasty.heirs[1].madchen?.disciplines?.gladius, 1, 'an unmapped heir falls back to the gladius');
  }],
  ['the gladius at four plus all four bloods graduates through the engine exactly once', () => {
    let state = enrollInMadchen(withHeir(heir()), 'heir_m').state;
    for (let i = 0; i < MADCHEN_DISCIPLINE_MAX_LEVEL; i += 1) state = stepMadchenTraining(state, 'gladius');
    assert.equal(state.dynasty.heirs[0].madchen?.disciplines?.gladius, 4);
    assert.equal(state.dynasty.heirs[0].madchen?.graduated, false, 'no bloods, no graduation');
    const before = state.dinarii;
    state = {
      ...state,
      dynasty: { ...state.dynasty, heirs: state.dynasty.heirs.map((h) => ({ ...h, madchen: { ...h.madchen!, firstBloodCycle: 1, bloodlust: 60, bloodRites: { completed: 4, fatalities: 3, humiliations: 3 } } })) },
    };
    const graduated = stepMadchenTraining(state, 'gladius');
    assert.equal(graduated.dynasty.heirs[0].madchen?.graduated, true);
    assert.equal(graduated.dinarii, before + 30, 'the +30 DA graduation purse is paid once');
    assert.deepEqual(graduated.dynasty.heirs[0].madchen?.legend, { rank: 'knife', tier: 0, updatedCycle: graduated.cycle });
    const again = stepMadchenTraining(graduated, 'gladius');
    assert.equal(again.dinarii, graduated.dinarii, 'the graduated latch prevents a second payout');
    assert.equal(again.dynasty.heirs[0].madchen?.trainingCycles, 4);
  }],
  ['the legacy trainingCycles counter is display-only and never completes a discipline', () => {
    const legacy = heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: false } });
    assert.equal(MADCHEN_DISCIPLINE_MAX_LEVEL, 4);
    assert.equal(madchenDisciplineComplete(legacy), false);
    assert.equal(madchenTrainingGraduationReady(legacy), false);
    let state = withHeir(legacy);
    state = stepMadchenTraining(state);
    const h = state.dynasty.heirs[0];
    assert.equal(h.madchen?.disciplines?.gladius, 1, 'four legacy drills count for nothing on the tree');
    assert.equal(h.madchen?.trainingCycles, 5, 'the legacy counter still ticks for display and old saves');
    assert.equal(h.madchen?.graduated, false);
    // Only four REAL gladius cycles complete the discipline.
    for (let i = 0; i < 3; i += 1) state = stepMadchenTraining(state);
    assert.equal(state.dynasty.heirs[0].madchen?.disciplines?.gladius, 4);
    assert.equal(state.dynasty.heirs[0].madchen?.trainingCycles, 8);
  }],
  ['discipline definitions expose four disciplines with their unlock levels', () => {
    assert.deepEqual([...MADCHEN_DISCIPLINES], ['gladius', 'silence', 'venom', 'beastmastery']);
    for (const id of MADCHEN_DISCIPLINES) {
      const def = MADCHEN_DISCIPLINE_DEFS[id];
      assert.equal(def.id, id);
      assert.ok(def.label.length > 0 && def.boon.length > 0);
      assert.ok(def.unlockLevel >= 1 && def.unlockLevel <= MADCHEN_DISCIPLINE_MAX_LEVEL);
    }
    assert.equal(MADCHEN_DISCIPLINE_DEFS.gladius.unlockLevel, 2);
    assert.equal(MADCHEN_DISCIPLINE_DEFS.silence.unlockLevel, 1);
    assert.equal(MADCHEN_DISCIPLINE_DEFS.venom.unlockLevel, 1);
    assert.equal(MADCHEN_DISCIPLINE_DEFS.beastmastery.unlockLevel, 1);
  }],
  ['advanceMadchenDiscipline refuses the unenrolled and the graduated', () => {
    const unenrolled = heir();
    assert.equal(advanceMadchenDiscipline(unenrolled, 'gladius'), null);
    const graduated = heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: true } });
    assert.equal(advanceMadchenDiscipline(graduated, 'gladius'), null);
    const open = withDisciplines({ gladius: 2 });
    const advanced = advanceMadchenDiscipline(open, 'gladius');
    assert.ok(advanced);
    assert.equal(advanced.madchen?.disciplines?.gladius, 3);
    assert.equal(open.madchen?.disciplines?.gladius, 2, 'the input heir is never mutated');
    assert.notEqual(advanced, open);
  }],
];

test('madchenTraining.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'madchenTraining.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
