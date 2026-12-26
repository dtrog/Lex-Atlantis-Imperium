// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  MADCHEN_EXECUTION_CLASSES,
  madchenExecutionReadiness,
  madchenExecutionTargets,
  madchenStrike,
  performMadchenExecution,
} from './madchenExecutions';
import type { MadchenExecutionClass } from './madchenExecutions';
import { madchenBloodlust, madchenHeat, rollMadchenBloodlust } from './madchenOperations';
import type { BeastCompanion, CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function heir(overrides: Partial<DynastyHeir> = {}): DynastyHeir {
  return {
    id: 'heir_blade',
    name: 'Sexta Vex',
    gender: 'female',
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
    generation: 2,
    bornCycle: 0,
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
    madchen: {
      enrolled: true,
      trainingCycles: 4,
      graduated: true,
      firstBloodCycle: 5,
      bloodlust: 60,
      heat: 0,
    },
    ...overrides,
  };
}

/** The executing Mädchen: enrolled, blooded, graduated, and hungry. */
const KILLER = heir();

/** A sibling — her own blood, and fair game once she is hungry enough. */
const SIBLING = heir({
  id: 'heir_brutus',
  name: 'Brutus Vex',
  gender: 'male',
  madchen: { enrolled: false, trainingCycles: 0, graduated: false },
});

const PET: BeastCompanion = {
  id: 'pet_mastiff',
  name: 'Cerberus',
  species: 'Molossian hound',
  origin: 'Pet',
  summary: 'A test hound.',
  costDinarii: 50,
  tamed: true,
  loyalty: 70,
  stats: { maxHp: 40, attack: 8, armor: 1, moveRange: 3 },
  abilityId: 'beast_bite',
};

function campaign(over: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 7,
    dinarii: 1000,
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      spouseAgentId: 'agent_livia',
      marriedCycle: 3,
      heirs: [KILLER, SIBLING],
    },
    pets: [],
    activePetId: null,
    ...over,
  };
}

/** Set the killer's bloodlust (and optionally other madchen fields). */
function withKiller(
  state: CampaignState,
  patch: Partial<NonNullable<DynastyHeir['madchen']>>,
  heirId: string = KILLER.id
): CampaignState {
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) => (h.id === heirId ? { ...h, madchen: { ...h.madchen!, ...patch } } : h)),
    },
  };
}

/** The same campaign but the killer has never bled — no First Blood yet. */
function withoutFirstBlood(state: CampaignState): CampaignState {
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) => {
        if (h.id !== KILLER.id) return h;
        const { firstBloodCycle: _first, ...rest } = h.madchen!;
        return { ...h, madchen: rest };
      }),
    },
  };
}

function findCitizen(state: CampaignState): string {
  const target = madchenExecutionTargets(state, KILLER.id).find((t) => t.kind === 'citizen');
  assert.ok(target, 'the forum offers a citizen target');
  return target.id;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the execution ladder prices the three classes, and the girl is never her own target', () => {
    const thresholds: Record<MadchenExecutionClass, number> = { citizens: 30, pets: 45, family: 60 };
    for (const def of MADCHEN_EXECUTION_CLASSES) assert.equal(def.bloodlust, thresholds[def.class], `${def.class} threshold`);

    const state = campaign({ pets: [PET], activePetId: PET.id });
    const targets = madchenExecutionTargets(state, KILLER.id);

    assert.equal(targets.some((t) => t.id === KILLER.id), false, 'she cannot execute herself');
    assert.equal(targets.some((t) => t.id === SIBLING.id && t.targetClass === 'family' && t.kind === 'heir'), true, 'a sibling is a family target');
    assert.equal(targets.some((t) => t.id === 'spouse' && t.name === 'Livia Vex' && t.targetClass === 'family'), true, 'the consort is a family target');
    assert.equal(targets.some((t) => t.id === PET.id && t.targetClass === 'pets' && t.kind === 'pet'), true, 'a household pet is a pet target');
    assert.equal(targets.filter((t) => t.kind === 'citizen').length, 4, 'four named citizens offer themselves each cycle');
    assert.equal(targets.every((t) => t.targetClass === 'citizens' || t.bloodlust >= 45), true, 'citizens are the cheapest class');
    // Deterministic: the same campaign draws the same targets.
    assert.deepEqual(
      madchenExecutionTargets(state, KILLER.id).map((t) => t.id),
      targets.map((t) => t.id)
    );
  }],

  ['the bloodlust gate: a citizen is refused at 29 bloodlust and allowed at 30', () => {
    const citizenId = findCitizen(campaign());
    const at29 = withKiller(campaign(), { bloodlust: 29 });
    const refused = madchenExecutionReadiness(at29, KILLER.id, citizenId);
    assert.equal(refused.ok, false, '29 bloodlust is not enough for a citizen');
    assert.match(refused.reason, /30 bloodlust \(has 29\)/);
    const blocked = performMadchenExecution(at29, KILLER.id, citizenId, { roll: 0 });
    assert.equal(blocked.ok, false, 'the performance is refused too');
    assert.equal(blocked.success, false);
    assert.equal(blocked.state, at29, 'a refused attempt changes nothing');
    assert.equal(blocked.message, refused.reason, 'the refusal is the engine reason');

    const at30 = withKiller(campaign(), { bloodlust: 30 });
    const ready = madchenExecutionReadiness(at30, KILLER.id, citizenId);
    assert.equal(ready.ok, true, '30 bloodlust opens the citizen class');
    assert.ok(ready.chance > 0 && ready.chance <= 1);
    assert.equal(ready.cost, 25, 'a citizen costs 25 DA');
  }],

  ['heat at the 80 lock and a short purse both refuse the blade', () => {
    const citizenId = findCitizen(campaign());
    const hot = withKiller(campaign(), { bloodlust: 30, heat: 80 });
    const heatBlock = madchenExecutionReadiness(hot, KILLER.id, citizenId);
    assert.equal(heatBlock.ok, false);
    assert.match(heatBlock.reason, /Heat is too high \(80\/100\)/);
    const broke = withKiller(campaign({ dinarii: 10 }), { bloodlust: 30 });
    const coinBlock = madchenExecutionReadiness(broke, KILLER.id, citizenId);
    assert.equal(coinBlock.ok, false);
    assert.match(coinBlock.reason, /needs 25 DA; you have 10/);
  }],

  ['a successful citizen execution (injected low roll) spends bloodlust and writes an execution deed', () => {
    const state = withKiller(campaign(), { bloodlust: 30 });
    const citizenId = findCitizen(state);
    const before = state.deeds.length;
    const res = performMadchenExecution(state, KILLER.id, citizenId, { roll: 0 });
    assert.equal(res.ok, true);
    assert.equal(res.success, true, res.message);
    assert.equal(res.state.deeds.length, before + 1, 'one deed is written');
    const deed = res.state.deeds[res.state.deeds.length - 1];
    assert.equal(deed.kind, 'execution');
    assert.ok(deed.note.includes('Sexta Vex'), 'the deed names the killer');
    assert.equal(madchenBloodlust(res.state.dynasty.heirs[0]), 0, '30 bloodlust − 30 = 0');
    assert.equal(madchenHeat(res.state.dynasty.heirs[0]), 6, 'a successful citizen killing adds 6 heat');
    assert.equal(res.state.dinarii, 1000 - 25, 'the cell is paid 25 DA');
    assert.equal(res.state.dynasty.heirs.length, 2, 'a forum citizen is no roster entry — the court is untouched');
  }],

  ['a failed citizen attempt writes no deed and leaves the bloodlust spent', () => {
    const state = withKiller(campaign(), { bloodlust: 30 });
    const citizenId = findCitizen(state);
    const res = performMadchenExecution(state, KILLER.id, citizenId, { roll: 0.99 });
    assert.equal(res.ok, true);
    assert.equal(res.success, false);
    assert.equal(res.state.deeds.length, state.deeds.length, 'no deed for a botched attempt');
    assert.equal(madchenBloodlust(res.state.dynasty.heirs[0]), 5, '30 − 30 + 5 failure residue = 5');
    assert.equal(madchenHeat(res.state.dynasty.heirs[0]), 14, 'a failed attempt adds 14 heat');
    assert.equal(res.state.dinarii, 1000 - 25, 'the attempt is paid for either way');
  }],

  ['a successful heir execution removes the victim from dynasty.heirs and records a familicide deed; a failed roll leaves her alive', () => {
    const state = withKiller(campaign(), { bloodlust: 60 });
    const ready = madchenExecutionReadiness(state, KILLER.id, SIBLING.id);
    assert.equal(ready.ok, true, 'the sibling opens at 60 bloodlust');

    const res = performMadchenExecution(state, KILLER.id, SIBLING.id, { roll: 0 });
    assert.equal(res.ok, true);
    assert.equal(res.success, true, res.message);
    assert.deepEqual(res.state.dynasty.heirs.map((h) => h.id), [KILLER.id], 'the victim heir is gone from the roster');
    const deed = res.state.deeds[res.state.deeds.length - 1];
    assert.equal(deed.kind, 'familicide');
    assert.equal(res.state.deeds.length, state.deeds.length + 1);
    assert.equal(res.state.ethicalScore, Math.max(-100, Math.min(100, state.ethicalScore - 20)), 'family killing costs 20 ethics');
    assert.equal((res.state.dynasty.fear ?? 0) - (state.dynasty.fear ?? 0), 10, 'the house learns fear');
    assert.equal(madchenBloodlust(res.state.dynasty.heirs[0]), 0, '60 bloodlust is spent on the family price');

    const failed = performMadchenExecution(state, KILLER.id, SIBLING.id, { roll: 0.99 });
    assert.equal(failed.ok, true);
    assert.equal(failed.success, false);
    assert.deepEqual(failed.state.dynasty.heirs.map((h) => h.id), [KILLER.id, SIBLING.id], 'a failed roll leaves the victim alive');
    assert.equal(failed.state.deeds.length, state.deeds.length, 'no deed for a failure');
    assert.equal(madchenBloodlust(failed.state.dynasty.heirs[0]), 5, '60 − 60 + 5 failure residue = 5');
  }],

  ['a successful pet execution removes the pet and clears activePetId; a failure leaves the pet at home', () => {
    const state = withKiller(campaign({ pets: [PET], activePetId: PET.id }), { bloodlust: 45 });
    assert.equal(madchenExecutionReadiness(state, KILLER.id, PET.id).ok, true, 'a pet opens at 45 bloodlust');

    const res = performMadchenExecution(state, KILLER.id, PET.id, { roll: 0 });
    assert.equal(res.ok, true);
    assert.equal(res.success, true, res.message);
    assert.deepEqual(res.state.pets, [], 'the pet is removed from the household');
    assert.equal(res.state.activePetId, null, 'the active pet slot is cleared');
    assert.equal(res.state.deeds[res.state.deeds.length - 1].kind, 'execution');

    const failed = performMadchenExecution(state, KILLER.id, PET.id, { roll: 0.99 });
    assert.equal(failed.ok, true);
    assert.equal(failed.success, false);
    assert.deepEqual(failed.state.pets.map((p) => p.id), [PET.id], 'the pet survives a failed attempt');
    assert.equal(failed.state.activePetId, PET.id, 'and stays the active pet');
    assert.equal(failed.state.deeds.length, state.deeds.length, 'no deed for a failure');
  }],

  ['the consort is fair game as family: a successful execution clears the marriage', () => {
    const state = withKiller(campaign(), { bloodlust: 60 });
    assert.equal(madchenExecutionReadiness(state, KILLER.id, 'spouse').ok, true, 'the consort opens at 60 bloodlust');
    const res = performMadchenExecution(state, KILLER.id, 'spouse', { roll: 0 });
    assert.equal(res.ok, true);
    assert.equal(res.success, true, res.message);
    assert.equal(res.state.dynasty.spouseName, null, 'the consort is dead');
    assert.equal(res.state.dynasty.spouseAgentId, null);
    assert.equal(res.state.dynasty.marriedCycle, null);
    assert.equal(res.state.deeds[res.state.deeds.length - 1].kind, 'familicide');
    assert.equal(res.state.dynasty.heirs.some((h) => h.id === KILLER.id), true, 'the killer daughter survives her own knife');
  }],

  ['a girl without First Blood is refused even at 100 bloodlust', () => {
    const state = withoutFirstBlood(withKiller(campaign(), { bloodlust: 100 }));
    const citizenId = findCitizen(state);
    const readiness = madchenExecutionReadiness(state, KILLER.id, citizenId);
    assert.equal(readiness.ok, false);
    assert.match(readiness.reason, /First Blood/);
    const res = performMadchenExecution(state, KILLER.id, citizenId, { roll: 0 });
    assert.equal(res.ok, false);
    assert.equal(res.state, state, 'a refused attempt changes nothing');
  }],

  ['an unenrolled or unknown girl and an unknown target are refused with honest reasons', () => {
    const state = campaign();
    assert.equal(madchenExecutionReadiness(state, KILLER.id, 'nobody').reason, 'No such target.');
    const unenrolled = withKiller(state, { enrolled: false }, SIBLING.id);
    assert.match(madchenExecutionReadiness(unenrolled, SIBLING.id, KILLER.id).reason, /not enrolled as a Mädchen/);
  }],

  ['rollMadchenBloodlust adds the injected 6..12 die and leaves training and graduation untouched', () => {
    const state = withKiller(campaign(), { bloodlust: 20, trainingCycles: 4, graduated: false });
    const low = rollMadchenBloodlust(state, KILLER.id, { roll: 0 });
    assert.equal(low.ok, true);
    assert.equal(low.rise, 6, 'roll 0 → the floor of the 6–12 die');
    assert.equal(madchenBloodlust(low.state.dynasty.heirs[0]), 26, '20 + 6 = 26');

    const high = rollMadchenBloodlust(state, KILLER.id, { roll: 0.999999 });
    assert.equal(high.ok, true);
    assert.equal(high.rise, 12, 'roll ~1 → the ceiling of the 6–12 die');
    assert.equal(madchenBloodlust(high.state.dynasty.heirs[0]), 32, '20 + 12 = 32');

    const after = high.state.dynasty.heirs[0].madchen!;
    assert.equal(after.trainingCycles, 4, 'the roll never advances training');
    assert.equal(after.graduated, false, 'the roll never graduates her');
    assert.equal(after.firstBloodCycle, 5, 'First Blood is already hers and stays');

    const capped = rollMadchenBloodlust(withKiller(campaign(), { bloodlust: 95 }), KILLER.id, { roll: 0.999999 });
    assert.equal(capped.rise, 5, 'the die stops at the 100 cap');
    assert.equal(madchenBloodlust(capped.state.dynasty.heirs[0]), 100);

    const unblooded = withoutFirstBlood(state);
    assert.equal(rollMadchenBloodlust(unblooded, KILLER.id, { roll: 0 }).ok, false, 'no hunger before First Blood');
  }],
  ['W2: a landed humiliation moves the city belief and prints its receipt; a failed strike moves nothing', () => {
    const state = { ...campaign(), propagandaBelief: { trust: 50, fear: 50, resentment: 50 } };
    const landed = madchenStrike(state, KILLER.id, SIBLING.id, 'humiliate', { roll: 0 });
    assert.equal(landed.outcome, 'success');
    assert.deepEqual(landed.state.propagandaBelief, { trust: 49, fear: 51, resentment: 52 }, 'humiliate: trust −1, fear +1, resentment +2');
    assert.match(landed.message, /Belief: trust −1, fear \+1, resentment \+2\./);
    assert.equal(landed.state.deeds.at(-1)?.kind, 'arena_humiliation');
    const failed = madchenStrike(state, KILLER.id, SIBLING.id, 'humiliate', { roll: 0.99 });
    assert.equal(failed.outcome, 'failure');
    assert.deepEqual(failed.state.propagandaBelief, { trust: 50, fear: 50, resentment: 50 }, 'a failed strike is not a propaganda event');
    const knife = madchenStrike(withKiller(state, { bloodlust: 95 }), KILLER.id, SIBLING.id, 'assassinate', { roll: 0 });
    assert.equal(knife.outcome, 'success');
    assert.deepEqual(knife.state.propagandaBelief, { trust: 48, fear: 53, resentment: 52 }, 'assassinate: trust −2, fear +3, resentment +2');
    assert.match(knife.message, /Belief: trust −2, fear \+3, resentment \+2\./);
  }],
];

test('madchenExecutions.test.ts — 12 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'madchenExecutions.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
