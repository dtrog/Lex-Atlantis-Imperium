// @consolidated-by scripts/consolidate-tests.mjs
// Wave 104 (blood-rites) — the Fourth Blood rampage. Deterministic victim draws,
// graduation, and the deed/relationship/heat/suspicion consequences.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  MADCHEN_RAMPAGE_FEAR,
  MADCHEN_RAMPAGE_HEAT,
  MADCHEN_RAMPAGE_SUSPICION,
  runMadchenRampage,
  stepMadchenRampage,
} from './madchenRampage';
import { madchenBloodRiteRecord } from './madchenBloodRites';
import { stepMadchenTraining } from './madchenEngine';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function girl(bloodlust = 90, completed = 3, graduated = false): DynastyHeir {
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
      graduated,
      bloodlust,
      bloodRites: { completed, fatalities: 0, humiliations: 0 },
    },
    combatXp: 0,
    combatLevel: 1,
  };
}

function sibling(): DynastyHeir {
  return {
    id: 'heir_sib',
    name: 'Marcus Vex',
    gender: 'male',
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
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
    combatXp: 0,
    combatLevel: 1,
  };
}

/** A full household — consort, one sibling and one pet — around an enrolled Mädchen. */
function household(heir: DynastyHeir = girl()): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 40,
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      spouseAgentId: 'agent_livia',
      heirs: [heir, sibling()],
    },
    pets: [
      {
        id: 'pet_wolf',
        name: 'Lupa',
        species: 'Wolf',
        origin: 'Pet',
        summary: 'a loyal she-wolf',
        costDinarii: 0,
        tamed: true,
        loyalty: 80,
        stats: { maxHp: 20, attack: 8, armor: 2, moveRange: 4 },
        abilityId: 'maul',
      },
    ],
    activePetId: 'pet_wolf',
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['an eligible girl at ≥90 with rites 1–3 rampages once and graduates to the Fourth Blood', () => {
    const state = household();
    const result = runMadchenRampage(state, { roll: 0 });
    assert.equal(result.rampages.length, 1);
    assert.equal(result.rampages[0].heirId, 'heir_blade');
    assert.ok(result.rampages[0].victims.length >= 1, 'a rampage always draws at least one victim');
    const after = result.state.dynasty.heirs.find((h) => h.id === 'heir_blade');
    assert.equal(after?.madchen?.graduated, true);
    assert.equal(madchenBloodRiteRecord(after).completed, 4, 'the Fourth Blood is sealed by the rampage');
  }],
  ['the rampage does not fire below 90 bloodlust', () => {
    const state = household(girl(89, 3));
    const result = runMadchenRampage(state, {});
    assert.equal(result.rampages.length, 0);
    const after = result.state.dynasty.heirs.find((h) => h.id === 'heir_blade');
    assert.equal(after?.madchen?.graduated, false);
    assert.equal(madchenBloodRiteRecord(after).completed, 3);
  }],
  ['the rampage does not fire before rites 1–3 are complete', () => {
    const state = household(girl(99, 2));
    const result = runMadchenRampage(state, {});
    assert.equal(result.rampages.length, 0);
    assert.equal(madchenBloodRiteRecord(result.state.dynasty.heirs.find((h) => h.id === 'heir_blade')).completed, 2);
  }],
  ['an already-graduated girl never rampages', () => {
    const state = household(girl(99, 4, true));
    const result = runMadchenRampage(state, {});
    assert.equal(result.rampages.length, 0);
  }],
  ['victim consequences are applied: suspicion, heat, deeds, and household victims are slain or humiliated', () => {
    const state = household();
    const result = runMadchenRampage(state, { roll: 0.999999 });
    const { victims } = result.rampages[0];
    assert.ok(victims.length >= 1);
    const after = result.state.dynasty.heirs.find((h) => h.id === 'heir_blade');
    assert.equal(
      result.state.imperialSuspicion,
      state.imperialSuspicion + victims.length * MADCHEN_RAMPAGE_SUSPICION,
      'the city takes notice per victim'
    );
    assert.equal(after?.madchen?.heat, victims.length * MADCHEN_RAMPAGE_HEAT, 'her heat climbs per victim from a zero base');
    assert.equal(result.state.deeds.length, state.deeds.length + victims.length, 'each victim is one deed');
    const slainHousehold = victims.filter(
      (v) => v.fate === 'slay' && (v.kind === 'spouse' || v.kind === 'heir' || v.kind === 'pet')
    );
    const humiliatedHousehold = victims.filter(
      (v) => v.fate === 'humiliate' && (v.kind === 'spouse' || v.kind === 'heir')
    );
    for (const victim of slainHousehold) {
      if (victim.kind === 'spouse') {
        assert.equal(result.state.dynasty.spouseName, null, 'a slain consort is removed');
        assert.equal(result.state.dynasty.spouseAgentId, null);
      }
      if (victim.kind === 'heir') {
        assert.equal(result.state.dynasty.heirs.find((h) => h.id === victim.id), undefined, 'a slain sibling is removed');
      }
      if (victim.kind === 'pet') {
        assert.equal(result.state.pets.find((p) => p.id === victim.id), undefined, 'a slain pet is removed');
      }
    }
    const fearVictims = slainHousehold.length + humiliatedHousehold.length;
    assert.equal(
      result.state.dynasty.fear ?? 0,
      (state.dynasty.fear ?? 0) + fearVictims * MADCHEN_RAMPAGE_FEAR,
      'slain or humiliated household victims raise the house\u2019s fear'
    );
  }],
  ['the rampage is deterministic for a fixed campaign and roll', () => {
    const a = runMadchenRampage(household(), { roll: 0.42 });
    const b = runMadchenRampage(household(), { roll: 0.42 });
    assert.deepEqual(a.rampages, b.rampages);
  }],
  ['stepMadchenRampage returns only the resulting state (the pipeline form)', () => {
    const after = stepMadchenRampage(household(), { roll: 0 });
    assert.equal(after.dynasty.heirs.find((h) => h.id === 'heir_blade')?.madchen?.graduated, true);
  }],
  ['a fourth blood sealed before four drill cycles waits for training: no Elite mark, no purse until the fourth drill', () => {
    const base = household(girl(90, 3));
    const short: CampaignState = {
      ...base,
      dynasty: {
        ...base.dynasty,
        heirs: base.dynasty.heirs.map((h) =>
          h.id === 'heir_blade' ? { ...h, madchen: { ...h.madchen!, trainingCycles: 3 } } : h
        ),
      },
    };
    const rampage = runMadchenRampage(short, { roll: 0 });
    const sealed = rampage.state.dynasty.heirs.find((h) => h.id === 'heir_blade')!;
    assert.equal(madchenBloodRiteRecord(sealed).completed, 4, 'the rampage still seals the Fourth Blood');
    assert.equal(sealed.madchen?.graduated, false, 'the Elite mark waits for the fourth drill cycle');
    assert.equal(sealed.madchen?.trainingCycles, 3);
    assert.equal(rampage.state.dinarii, short.dinarii, 'the graduation purse is not paid early');
    const drilled = stepMadchenTraining(rampage.state, 'gladius');
    const elite = drilled.dynasty.heirs.find((h) => h.id === 'heir_blade')!;
    assert.equal(elite.madchen?.trainingCycles, 4);
    assert.equal(elite.madchen?.graduated, true, 'the fourth drill cycle graduates a blooded girl');
    assert.equal(drilled.dinarii, short.dinarii + 30, 'the 30 DA graduation purse is paid through the latch exactly once');
    const again = stepMadchenTraining(drilled, 'gladius');
    assert.equal(again.dinarii, drilled.dinarii, 'no second purse');
  }],
];

test('madchenRampage.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'madchenRampage.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
