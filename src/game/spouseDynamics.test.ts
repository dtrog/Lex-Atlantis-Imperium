import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  attemptAdultery,
  bribeSpouse,
  consultChildren,
  defySpouseDemand,
  disciplineSpouse,
  initialSpouseState,
  moodForGrievance,
  satisfySpouseDemand,
  stepSpouseDynamics,
} from './spouseDynamics';
import { evaluateEnding } from './strategyEngine';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function withSpouse(campaign: CampaignState): CampaignState {
  const heir: DynastyHeir = {
    id: 'heir_test_augustus',
    name: 'Augustus Minor',
    gender: 'male',
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    generation: 2,
    bornCycle: campaign.cycle,
    ageCycles: 3,
    parentSpouseName: 'Livia',
    inheritedTraitIds: [],
    potentialStats: { might: 1 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 1,
    affinity: 10,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
  };
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      spouseName: 'Livia',
      spouseAgentId: 'agent_livia',
      heirs: [heir],
    },
  };
}

test('moodForGrievance maps grievance to mood bands', () => {
  assert.equal(moodForGrievance(0), 'content');
  assert.equal(moodForGrievance(30), 'restless');
  assert.equal(moodForGrievance(60), 'resentful');
  assert.equal(moodForGrievance(85), 'vengeful');
  assert.equal(moodForGrievance(99), 'broken');
});

test('a neglected spouse escalates from grievance to abuse and flight', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  let state: CampaignState = { ...base, spouseState: initialSpouseState() };
  for (let i = 0; i < 40; i += 1) {
    state = stepSpouseDynamics({ ...state, cycle: state.cycle + 1 });
  }
  // Eventually neglect drives the spouse away, or leaves them near the brink.
  assert.ok(
    state.dynasty.spouseName == null || (state.spouseState != null && state.spouseState.grievance >= 60),
    'long neglect escalates grievance or drives the spouse to flee'
  );
});

test('stepSpouseDynamics is idempotent within a cycle', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const once = stepSpouseDynamics({ ...base, spouseState: initialSpouseState() });
  const twice = stepSpouseDynamics(once);
  assert.equal(twice.spouseState!.grievance, once.spouseState!.grievance, 'no double-step per cycle');
});

test('satisfying a demand pays its cost and soothes the spouse', () => {
  const base = withSpouse({ ...createInitialCampaign(PROFILE), dinarii: 1000 });
  const state: CampaignState = {
    ...base,
    spouseState: {
      ...initialSpouseState(),
      grievance: 55,
      mood: 'resentful',
      demand: { kind: 'money', label: 'demands a sum', amount: 200 },
    },
  };
  const res = satisfySpouseDemand(state);
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 1000 - 200);
  assert.equal(res.state.spouseState!.demand, null);
  assert.ok(res.state.spouseState!.grievance < 55);
});

test('discipline changes the grievance one way or the other', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const state: CampaignState = {
    ...base,
    spouseState: { ...initialSpouseState(), grievance: 50, mood: 'resentful' },
  };
  const res = disciplineSpouse(state);
  assert.equal(res.ok, true);
  assert.notEqual(res.state.spouseState!.grievance, 50, 'discipline has an effect');
  assert.equal(res.state.spouseState!.mood, moodForGrievance(res.state.spouseState!.grievance));
});

test('consultChildren reports abuse and may lie to protect a parent', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const abused: CampaignState = {
    ...base,
    spouseState: { ...initialSpouseState(), abuseHousehold: true, grievance: 70, mood: 'resentful' },
  };
  const report = consultChildren(abused);
  assert.ok(report, 'children can be consulted');
  assert.ok(report!.accuses === 'spouse' || report!.accuses === 'player', 'a report names a party');
});

test('defying a demand spares the children but enrages the spouse', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const state: CampaignState = {
    ...base,
    spouseState: {
      ...initialSpouseState(),
      grievance: 40,
      mood: 'restless',
      demand: { kind: 'eliminate_heirs', label: 'demands the removal of the heir(s)', amount: 1 },
    },
  };
  const res = defySpouseDemand(state);
  assert.ok(res.state.dynasty.heirs.length === 1, 'the heirs are spared');
  assert.ok(res.state.spouseState!.grievance > 40, 'the spouse is enraged');
});

test('obeying an eliminate-heirs demand removes the heirs and brands infanticide', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const state: CampaignState = {
    ...base,
    spouseState: {
      ...initialSpouseState(),
      grievance: 40,
      mood: 'restless',
      demand: { kind: 'eliminate_heirs', label: 'demands the removal of the heir(s)', amount: 1 },
    },
  };
  const res = satisfySpouseDemand(state);
  assert.equal(res.ok, true);
  assert.equal(res.state.dynasty.heirs.length, 0, 'the heir is removed');
  assert.ok(res.state.deeds.some((d) => d.kind === 'infanticide'));
});

test('adultery produces a secret offspring or brands the Adulterer', () => {
  const base = { ...withSpouse(createInitialCampaign(PROFILE)), slaves: [{
    id: 'slave_test', name: 'Draven', gender: 'male' as const, origin: 'Raid', capturedCycle: 0,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false, health: 80, workRate: 40, rations: 'full' as const,
  }] };
  const res = attemptAdultery(base, 'slave_test');
  assert.equal(res.ok, true);
  const hadOffspring = res.state.dynasty.heirs.length > base.dynasty.heirs.length;
  const branded = res.state.deeds.some((d) => d.kind === 'adultery');
  assert.ok(hadOffspring || branded, 'either a secret child or an Adulterer brand');
});

test('bribery soothes the spouse at a cost', () => {
  const base = { ...withSpouse(createInitialCampaign(PROFILE)), dinarii: 1000 };
  const state: CampaignState = { ...base, spouseState: { ...initialSpouseState(), grievance: 50, mood: 'resentful' } };
  const res = bribeSpouse(state);
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 900);
  assert.ok(res.state.spouseState!.grievance < 50);
});

test('bribery repairs a legacy marriage with no spouseState instead of rejecting it', () => {
  const base = { ...withSpouse(createInitialCampaign(PROFILE)), dinarii: 1000, spouseState: null };
  const res = bribeSpouse(base);
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 900);
  assert.ok(res.state.spouseState, 'spouseState is materialized');
  assert.equal(res.state.spouseState!.grievance, 0);
});

test('a murdered sovereign triggers the spouse_murder defeat', () => {
  const base = { ...withSpouse(createInitialCampaign(PROFILE)), murderedBySpouse: true };
  assert.equal(evaluateEnding(base), 'spouse_murder');
});
