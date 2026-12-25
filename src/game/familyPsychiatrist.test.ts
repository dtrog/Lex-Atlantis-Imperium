// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState } from './spouseDynamics';
import {
  FAMILY_PSYCHIATRIST_COST_BY_QUALITY,
  dismissFamilyPsychiatrist,
  familyPsychiatristFee,
  familyPsychiatristTargets,
  hireFamilyPsychiatrist,
  normalizeFamilyPsychiatrist,
  requestFamilyIntervention,
  stepFamilyPsychiatrist,
} from './familyPsychiatrist';
import type { CampaignState, DynastyHeir } from './types';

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
    id: 'heir_alia',
    name: 'Alia Vex',
    gender: 'female',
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
    affinity: 30,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Restless',
    willingToJoinMission: false,
    psyche: 100,
    ...overrides,
  };
}

function campaign(over: Partial<CampaignState> = {}, child: Partial<DynastyHeir> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 7,
    dinarii: 500,
    spouseState: { ...initialSpouseState(), grievance: 60, mood: 'resentful' },
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      spouseAgentId: 'agent_livia',
      marriedCycle: 3,
      heirs: [heir(child)],
    },
    ...over,
  };
}

function hired(quality = 3, over: Partial<CampaignState> = {}, child: Partial<DynastyHeir> = {}): CampaignState {
  const res = hireFamilyPsychiatrist(campaign(over, child), quality);
  assert.equal(res.ok, true);
  return res.state;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['engaging a quality-3 psychiatrist charges the first stipend and records the post', () => {
    const state = campaign();
    const res = hireFamilyPsychiatrist(state, 3);
    assert.equal(res.ok, true);
    assert.equal(res.state.dinarii, 500 - FAMILY_PSYCHIATRIST_COST_BY_QUALITY[3]);
    assert.equal(res.state.familyPsychiatrist?.hired, true);
    assert.equal(res.state.familyPsychiatrist?.quality, 3);
    assert.equal(res.state.familyPsychiatrist?.cycles, 0);
    assert.equal(familyPsychiatristFee(3), 26);
    assert.match(res.message, /quality 3\/5/);
  }],

  ['a poor purse refuses the engagement and changes nothing', () => {
    const state = campaign({ dinarii: 5 });
    const res = hireFamilyPsychiatrist(state, 3);
    assert.equal(res.ok, false);
    assert.equal(res.state, state);
    assert.equal(res.state.familyPsychiatrist, undefined);
    assert.match(res.message, /26 DA/);
  }],

  ['a session with the consort lowers grievance and re-reads her mood', () => {
    const state = hired(3);
    const res = requestFamilyIntervention(state, 'spouse');
    assert.equal(res.ok, true);
    assert.equal(res.state.spouseState?.grievance, 60 - (4 + 4 * 3));
    assert.equal(res.state.spouseState?.mood, 'restless');
    assert.equal(res.state.familyPsychiatrist?.treated?.length, 1);
  }],

  ['a session with an offspring restores psyche and lifts affinity and mood', () => {
    const state = hired(3, {}, { psyche: 40, affinity: 43, autonomyMood: 'Restless' });
    const res = requestFamilyIntervention(state, 'heir_alia');
    assert.equal(res.ok, true);
    assert.equal(res.state.dynasty.heirs[0].psyche, 40 + (4 + 4 * 3));
    assert.equal(res.state.dynasty.heirs[0].affinity, 43 + 3);
    assert.equal(res.state.dynasty.heirs[0].autonomyMood, 'Harmonious');
  }],

  ['a Mädchen session bleeds bloodlust and heat', () => {
    const state = hired(3, {}, { madchen: { enrolled: true, trainingCycles: 4, graduated: false, bloodlust: 60, heat: 20 } });
    const res = requestFamilyIntervention(state, 'heir_alia');
    assert.equal(res.ok, true);
    assert.equal(res.state.dynasty.heirs[0].madchen?.bloodlust, 60 - (4 + 3 * 3));
    assert.equal(res.state.dynasty.heirs[0].madchen?.heat, 20 - 3);
  }],

  ['a patient is seen once per cycle, and the next cycle reopens the session', () => {
    const state = hired(3);
    const first = requestFamilyIntervention(state, 'spouse');
    assert.equal(first.ok, true);
    const twice = requestFamilyIntervention(first.state, 'spouse');
    assert.equal(twice.ok, false);
    assert.equal(twice.state, first.state);
    assert.match(twice.message, /already been seen/i);
    const nextCycle = { ...first.state, cycle: first.state.cycle + 1 };
    assert.equal(requestFamilyIntervention(nextCycle, 'spouse').ok, true);
  }],

  ['without a hired psychiatrist every session is refused', () => {
    const state = campaign();
    const res = requestFamilyIntervention(state, 'spouse');
    assert.equal(res.ok, false);
    assert.equal(res.state, state);
    assert.match(res.message, /Engage a family psychiatrist/i);
    const targets = familyPsychiatristTargets(state);
    assert.ok(targets.length >= 2, 'the panel still lists who could be seen');
    assert.ok(targets.every((t) => t.available === false));
  }],

  ['stepFamilyPsychiatrist charges the stipend and lets the post lapse on an empty purse', () => {
    const state = hired(3);
    const after = stepFamilyPsychiatrist(state);
    assert.equal(after.dinarii, 500 - 26 - 26);
    assert.equal(after.familyPsychiatrist?.cycles, 1);
    const broke = stepFamilyPsychiatrist({ ...after, dinarii: 5 });
    assert.equal(broke.familyPsychiatrist?.hired, false);
    assert.match(broke.markusBriefing ?? '', /stipend of 26 DA went unpaid/i);
    assert.equal(dismissFamilyPsychiatrist(state).state.familyPsychiatrist, null);
  }],

  ['a legacy or corrupt save normalizes to the empty post, never undefined', () => {
    assert.deepEqual(normalizeFamilyPsychiatrist(undefined), { hired: false, quality: 0, cycles: 0, treated: [] });
    assert.deepEqual(normalizeFamilyPsychiatrist('psychiatrist'), { hired: false, quality: 0, cycles: 0, treated: [] });
    assert.deepEqual(normalizeFamilyPsychiatrist({ hired: true, quality: 9, cycles: -2.7 }), {
      hired: true,
      quality: 5,
      cycles: 0,
      treated: [],
    });
    assert.deepEqual(normalizeFamilyPsychiatrist({ hired: 'yes', quality: -4, cycles: 2.9 }), {
      hired: false,
      quality: 0,
      cycles: 2,
      treated: [],
    });
  }],
];

test('familyPsychiatrist.test.ts — 9 cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'familyPsychiatrist.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});
