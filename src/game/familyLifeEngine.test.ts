// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { initialSpouseState, moodForGrievance } from './spouseDynamics';
import { ensureTavern } from './tavernEngine';
import { initialViceState } from './viceEngine';
import {
  brawlHouseholdMember,
  generateHouseholdEvent,
  initialFamilyGoals,
  resolveHouseholdEvent,
  stepFamilyLife,
} from './familyLifeEngine';
import type { AutonomousAgent, CampaignState, DynastyHeir, FamilyGoal, HouseholdEvent } from './types';

const PROFILE = {
  name: 'Luca Vex',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function withFamily(base: CampaignState): CampaignState {
  const spouse: AutonomousAgent = {
    id: 'agent_spouse_test',
    name: 'Livia Vex',
    gender: 'female',
    stats: { might: 4, agility: 5, intellect: 8, charisma: 8, cunning: 6, resilience: 5 },
    designation: 'CON-1',
    role: 'consiliarius_ethicorum',
    officeTitle: 'Consort of the Domus',
    clauseRef: '§4.4 Matrimonium',
    status: 'Living Civic Life',
    location: 'Domus Vex',
    energy: 80,
    loyalty: 80,
    dinarii: 100,
    ethicalScore: 25,
    currentActivity: 'Managing the household.',
    activeMission: {
      id: 'am_spouse', title: 'Household Duty', kind: 'audit', targetNationId: 'europa',
      progress: 20, rewardDinarii: 50, summary: 'Keeps the Domus in order.',
    },
    completedMissions: 1,
    relationship: { affinity: 60, bondStatus: 'Confidant', owedFavors: 0, lastInteraction: 'Shared dinner.' },
  };
  const heir: DynastyHeir = {
    id: 'heir_test_1', name: 'Aulus Vex', gender: 'male',
    stats: { might: 5, agility: 5, intellect: 6, charisma: 4, cunning: 5, resilience: 5 },
    generation: 2, bornCycle: 1, ageCycles: 4, parentSpouseName: 'Livia Vex', inheritedTraitIds: [],
    potentialStats: {}, doctrineFocus: 'Martial', isDesignatedHeir: true, tutoringLevel: 1,
    affinity: 40, politicalStance: 'Civic Reform', autonomyMood: 'Harmonious', willingToJoinMission: true,
  };
  return {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
    autonomousAgents: [spouse, ...base.autonomousAgents],
    dynasty: { ...base.dynasty, spouseAgentId: spouse.id, spouseName: spouse.name, heirs: [heir] },
    spouseState: initialSpouseState(),
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['household events generate and resolve with real consequences', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const event = generateHouseholdEvent(campaign);
  assert.ok(event);
  assert.ok(['dispute', 'celebration', 'goal', 'behavior', 'confession', 'emergency'].includes(event!.kind));

  const res = resolveHouseholdEvent({ ...campaign, householdEvents: [event!] }, event!.id, event!.choices[0].id);
  assert.equal(res.ok, true);
  assert.equal((res.state.householdEvents ?? [])[0].resolved, true);
  assert.equal((res.state.householdEventLog ?? []).length, 1);
  assert.match(res.state.markusBriefing, /Household/);
}],
  ['family goals initialize and advance', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const goals = initialFamilyGoals(campaign);
  assert.ok(goals.length >= 2);
  const next = stepFamilyLife({ ...campaign, cycle: 2, familyGoals: goals });
  assert.ok((next.familyGoals ?? []).length >= 2);
  assert.ok((next.familyGoals ?? []).some((g) => g.progress > 0));
}],
  ['a citadel brawl scars the household and records a deed', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const beforeAffinity = campaign.autonomousAgents.find((a) => a.id === 'agent_spouse_test')!.relationship.affinity;
  const res = brawlHouseholdMember(campaign, 'spouse');
  assert.equal(res.ok, true);
  assert.ok(res.state.ethicalScore < campaign.ethicalScore);
  assert.ok(res.state.autonomousAgents.find((a) => a.id === 'agent_spouse_test')!.relationship.affinity < beforeAffinity);
  assert.ok(res.state.deeds.some((d) => d.kind === 'spouse_beater'));
}],
  ['a household choice that costs Dinarii is refused when the purse cannot pay', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const poor: CampaignState = { ...campaign, dinarii: 10, householdEvents: [HOUSEHOLD_EVENT] };
  const res = resolveHouseholdEvent(poor, HOUSEHOLD_EVENT.id, 'celebration_fund');
  assert.equal(res.ok, false, 'an unaffordable choice is rejected rather than clamped to a free feast');
  assert.equal(res.state, poor, 'the state is untouched on rejection');
  assert.equal(res.state.dinarii, 10);
  assert.equal((res.state.householdEvents ?? [])[0].resolved, false);

  // The zero-cost alternative still resolves normally.
  const affordable = resolveHouseholdEvent(poor, HOUSEHOLD_EVENT.id, 'celebration_skip');
  assert.equal(affordable.ok, true);
  assert.equal(affordable.state.dinarii, 10);
}],
  ['simultaneously completed household goals reward each owner their own affinity, not the sum', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const spouseGoal: FamilyGoal = {
    id: 'goal_spouse_test',
    ownerKind: 'spouse',
    ownerId: campaign.dynasty.spouseAgentId!,
    ownerName: campaign.dynasty.spouseName!,
    kind: 'career',
    title: 'A Seat of Their Own',
    description: 'A real office.',
    progress: 3,
    target: 3,
    rewardDinarii: 120,
    rewardAffinity: 12,
    status: 'active',
    startedCycle: 1,
  };
  const heirGoal: FamilyGoal = {
    id: 'goal_heir_test',
    ownerKind: 'heir',
    ownerId: campaign.dynasty.heirs[0].id,
    ownerName: campaign.dynasty.heirs[0].name,
    kind: 'military',
    title: 'The Heir\'s First Command',
    description: 'A command.',
    progress: 3,
    target: 3,
    rewardDinarii: 90,
    rewardAffinity: 10,
    status: 'active',
    startedCycle: 1,
  };
  const spouseBefore = campaign.autonomousAgents.find((a) => a.id === spouseGoal.ownerId)!.relationship.affinity;
  const heirBefore = campaign.dynasty.heirs[0].affinity;

  const stepped = stepFamilyLife({
    ...campaign,
    dinarii: 1000,
    cycle: 1,
    familyGoals: [spouseGoal, heirGoal],
  });

  const spouseAfter = stepped.autonomousAgents.find((a) => a.id === spouseGoal.ownerId)!.relationship.affinity;
  const heirAfter = stepped.dynasty.heirs[0].affinity;
  assert.equal(spouseAfter, spouseBefore + spouseGoal.rewardAffinity, 'the spouse gets their own 12 affinity');
  assert.equal(heirAfter, heirBefore + heirGoal.rewardAffinity, 'the heir gets their own 10 affinity, not 12+10');
  assert.ok(stepped.dinarii >= 1000 + spouseGoal.rewardDinarii + heirGoal.rewardDinarii);
}],
  ['behavioural discipline and treatment reduce addiction; indulgence deepens it', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const dependent = (choiceId: string): CampaignState => ({
    ...campaign,
    dinarii: 1000,
    spouseState: {
      ...initialSpouseState(),
      grievance: 60,
      mood: 'resentful',
      alcoholism: 40,
      drugAddiction: 30,
    },
    householdEvents: [behaviorEvent(choiceId)],
  });

  const disciplined = resolveHouseholdEvent(dependent('behavior_discipline'), 'household_behavior_test', 'behavior_discipline');
  assert.equal(disciplined.ok, true);
  assert.equal(disciplined.state.spouseState!.alcoholism, 35, 'discipline breaks the habit (−5)');
  assert.equal(disciplined.state.spouseState!.drugAddiction, 25);
  assert.equal(
    disciplined.state.spouseState!.mood,
    moodForGrievance(disciplined.state.spouseState!.grievance),
    'the mood tracks the new grievance'
  );

  const treated = resolveHouseholdEvent(dependent('behavior_treat'), 'household_behavior_test', 'behavior_treat');
  assert.equal(treated.state.spouseState!.alcoholism, 34);
  assert.equal(treated.state.spouseState!.drugAddiction, 24);

  const indulged = resolveHouseholdEvent(dependent('behavior_indulge'), 'household_behavior_test', 'behavior_indulge');
  assert.equal(indulged.state.spouseState!.alcoholism, 44, 'joining the vice deepens the habit');
  assert.equal(indulged.state.spouseState!.drugAddiction, 35);

  // An heir-speaker's incident applies the same addiction shifts.
  const withHeirSpeaker: CampaignState = {
    ...dependent('behavior_discipline'),
    householdEvents: [behaviorEvent('behavior_discipline')].map((event) => ({
      ...event,
      speakerName: campaign.dynasty.heirs[0].name,
      speakerRelation: 'Child' as const,
    })),
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) => ({ ...h, alcoholism: 30, drugAddiction: 20 })),
    },
  };
  const heirDisciplined = resolveHouseholdEvent(
    withHeirSpeaker,
    'household_behavior_test',
    'behavior_discipline'
  );
  assert.equal(heirDisciplined.state.dynasty.heirs[0].alcoholism, 25);
  assert.equal(heirDisciplined.state.dynasty.heirs[0].drugAddiction, 15);
}],
  ['striking the spouse recalculates mood with grievance', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const tense: CampaignState = {
    ...campaign,
    spouseState: { ...initialSpouseState(), grievance: 72, mood: 'resentful' },
  };
  const res = brawlHouseholdMember(tense, 'spouse');
  assert.equal(res.ok, true);
  assert.equal(res.state.spouseState!.grievance, 86);
  assert.equal(res.state.spouseState!.mood, 'vengeful', 'mood follows the new grievance band');
}],
  ['a content spouse yields the documented periodic DA and Dominance', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const content: CampaignState = {
    ...campaign,
    cycle: 3,
    dinarii: 500,
    dominance: 20,
    spouseState: { ...initialSpouseState(), grievance: 10, mood: 'content' },
  };
  const stepped = stepFamilyLife(content);
  assert.equal(stepped.dinarii, 520, '+20 DA on a content cycle');
  assert.equal(stepped.dominance, 21, '+1 Dominance on a content cycle');

  const estranged: CampaignState = {
    ...content,
    spouseState: { ...initialSpouseState(), grievance: 40, mood: 'restless' },
  };
  const estrangedStep = stepFamilyLife(estranged);
  assert.equal(estrangedStep.dinarii, 500, 'a restless spouse yields nothing');
  assert.equal(estrangedStep.dominance, 20);
}],
  ['neglect and taverns push heirs toward drink; a loved heir is untouched', () => {
  const campaign = ensureTavern(withFamily(createInitialCampaign(PROFILE)));
  const neglected: CampaignState = {
    ...campaign,
    cycle: 1,
    spouseState: { ...initialSpouseState(), grievance: 10, mood: 'content' },
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) => ({ ...h, affinity: 10 })),
    },
  };
  const stepped = stepFamilyLife(neglected);
  assert.equal(stepped.dynasty.heirs[0].alcoholism, 1, 'a neglected heir with tavern access starts drinking');

  const loved: CampaignState = {
    ...neglected,
    dynasty: {
      ...neglected.dynasty,
      heirs: neglected.dynasty.heirs.map((h) => ({ ...h, affinity: 80 })),
    },
  };
  assert.equal(stepFamilyLife(loved).dynasty.heirs[0].alcoholism ?? 0, 0, 'a loved heir does not drift');
}],
  ['the content-spouse stipend pays only every third cycle and never to an absent consort', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const content = (cycle: number, overrides: Partial<CampaignState> = {}): CampaignState => ({
    ...campaign,
    cycle,
    dinarii: 500,
    dominance: 20,
    spouseState: { ...initialSpouseState(), grievance: 20, mood: 'content' },
    ...overrides,
  });

  // Grievance 20 is still content: the stipend pays on the third cycle.
  const third = stepFamilyLife(content(3));
  assert.equal(third.dinarii, 520, '+20 DA on a content third cycle');
  assert.equal(third.dominance, 21, '+1 Dominance on a content third cycle');

  // The cadence is every third cycle, not every cycle.
  const second = stepFamilyLife(content(2));
  assert.equal(second.dinarii, 500, 'no stipend off the cadence');
  assert.equal(second.dominance, 20);
  assert.equal(stepFamilyLife(content(6)).dinarii, 520, 'the sixth cycle pays again');

  // Grievance 21 is no longer content.
  const restless = stepFamilyLife(
    content(3, { spouseState: { ...initialSpouseState(), grievance: 21, mood: 'restless' } })
  );
  assert.equal(restless.dinarii, 500, 'a restless spouse yields nothing');

  // A consort who has fled or been committed is not of the household to pay.
  for (const absent of ['runaway', 'committedToAsylum'] as const) {
    const stepped = stepFamilyLife(
      content(3, { spouseState: { ...initialSpouseState(), grievance: 10, mood: 'content', [absent]: true } })
    );
    assert.equal(stepped.dinarii, 500, `${absent} spouse yields no stipend`);
    assert.equal(stepped.dominance, 20);
  }
}],
  ['heir drift follows tavern and Comfort District access, and an absent spouse accumulates nothing', () => {
  const base = withFamily(createInitialCampaign(PROFILE));
  const neglected = (affinity = 10): CampaignState => ({
    ...base,
    cycle: 1,
    spouseState: { ...initialSpouseState(), grievance: 10, mood: 'content' },
    dynasty: {
      ...base.dynasty,
      heirs: base.dynasty.heirs.map((h) => ({ ...h, affinity, alcoholism: 0, drugAddiction: 0 })),
    },
  });

  // Tavern access alone starts the neglected heir drinking, not dosing.
  const tavernStep = stepFamilyLife(ensureTavern({ ...neglected(), viceState: undefined }));
  assert.equal(tavernStep.dynasty.heirs[0].alcoholism, 1);
  assert.equal(tavernStep.dynasty.heirs[0].drugAddiction ?? 0, 0);

  // The Comfort District alone pushes the neglected heir toward drugs.
  const comfortStep = stepFamilyLife({
    ...neglected(),
    tavernState: undefined,
    viceState: { ...initialViceState(base), comfortDistrict: true },
  });
  assert.equal(comfortStep.dynasty.heirs[0].alcoholism ?? 0, 0);
  assert.equal(comfortStep.dynasty.heirs[0].drugAddiction, 1);

  // A miserable spouse drags even a loved heir toward both habits.
  const miserableBase: CampaignState = {
    ...neglected(80),
    tavernState: ensureTavern(base).tavernState,
    viceState: { ...initialViceState(base), comfortDistrict: true },
    spouseState: {
      ...initialSpouseState(),
      grievance: 60,
      mood: 'resentful',
      alcoholism: 10,
      drugAddiction: 10,
    },
  };
  const miserableStep = stepFamilyLife(miserableBase);
  assert.equal(miserableStep.dynasty.heirs[0].alcoholism, 1);
  assert.equal(miserableStep.dynasty.heirs[0].drugAddiction, 1);

  // A fled or committed consort does not keep accumulating habits.
  for (const absent of ['runaway', 'committedToAsylum'] as const) {
    const stepped = stepFamilyLife({
      ...miserableBase,
      spouseState: { ...miserableBase.spouseState!, [absent]: true },
    });
    assert.equal(stepped.spouseState!.alcoholism, 10, `${absent} spouse does not accumulate alcoholism`);
    assert.equal(stepped.spouseState!.drugAddiction, 10, `${absent} spouse does not accumulate drug dependence`);
  }
}],
  ['behaviour events shift an heir speaker’s addictions exactly as the spouse’s', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const withHeirSpeaker = (choiceId: string): CampaignState => ({
    ...campaign,
    dinarii: 1000,
    householdEvents: [behaviorEvent(choiceId)].map((event) => ({
      ...event,
      speakerName: campaign.dynasty.heirs[0].name,
      speakerRelation: 'Child' as const,
    })),
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) => ({ ...h, alcoholism: 30, drugAddiction: 20 })),
    },
  });
  const cases = [
    ['behavior_treat', 24, 14],
    ['behavior_discipline', 25, 15],
    ['behavior_indulge', 34, 25],
  ] as const;
  for (const [choice, alcohol, drugs] of cases) {
    const res = resolveHouseholdEvent(withHeirSpeaker(choice), 'household_behavior_test', choice);
    assert.equal(res.ok, true);
    assert.equal(res.state.dynasty.heirs[0].alcoholism, alcohol, `${choice}: alcoholism`);
    assert.equal(res.state.dynasty.heirs[0].drugAddiction, drugs, `${choice}: drug dependence`);
  }
}],
  ['the generated indulgence choice advertises its real +4 alcohol / +5 drug shift', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const event = generateHouseholdEvent({
    ...campaign,
    stats: { ...campaign.stats, brawlsWon: 0 },
    spouseState: { ...initialSpouseState(), grievance: 70, mood: 'resentful' },
  });
  assert.ok(event);
  assert.equal(event.kind, 'behavior', 'a resentful spouse generates a behaviour incident');
  const indulge = event.choices.find((choice) => choice.id === 'behavior_indulge');
  assert.ok(indulge);
  assert.match(indulge!.effectHint, /\+4 alcohol \/ \+5 drugs/, 'the UI hint matches the engine deltas');
}],
  ['striking a spouse can push relationship affinity below zero', () => {
  const campaign = withFamily(createInitialCampaign(PROFILE));
  const tense: CampaignState = {
    ...campaign,
    autonomousAgents: campaign.autonomousAgents.map((a) =>
      a.id === 'agent_spouse_test' ? { ...a, relationship: { ...a.relationship, affinity: 10 } } : a
    ),
  };
  const res = brawlHouseholdMember(tense, 'spouse');
  assert.equal(res.ok, true);
  assert.equal(
    res.state.autonomousAgents.find((a) => a.id === 'agent_spouse_test')!.relationship.affinity,
    -6,
    'affinity is clamped to -100..100, not floored at 0'
  );
  // The spouse's relationship drops by the full strike, so hostility is reachable.
  assert.ok((res.state.spouseState?.grievance ?? 0) > (tense.spouseState?.grievance ?? 0));
}],
];



const HOUSEHOLD_EVENT: HouseholdEvent = {
  id: 'household_test',
  cycle: 1,
  kind: 'celebration',
  headline: 'A Feast in the Domus',
  dialogue: 'A private celebration has been arranged.',
  speakerName: 'Livia Vex',
  speakerRelation: 'Spouse',
  resolved: false,
  choices: [
    {
      id: 'celebration_fund',
      label: 'Fund the Feast (60 DA)',
      effectHint: '-60 DA',
      dinariiDelta: -60,
      affinityDelta: 18,
      ethicalDelta: 4,
      outcomeText: 'The Domus glowed.',
    },
    {
      id: 'celebration_skip',
      label: 'Return to the Ledger',
      effectHint: '-8 Affinity',
      dinariiDelta: 0,
      affinityDelta: -8,
      ethicalDelta: -2,
      outcomeText: 'They ate alone.',
    },
  ],
};



function behaviorEvent(choiceId: string): HouseholdEvent {
  const deltas =
    choiceId === 'behavior_treat'
      ? { dinariiDelta: -50, affinityDelta: 12, ethicalDelta: 6 }
      : choiceId === 'behavior_discipline'
        ? { dinariiDelta: 0, affinityDelta: -14, ethicalDelta: -8 }
        : { dinariiDelta: -30, affinityDelta: 4, ethicalDelta: -10 };
  return {
    id: 'household_behavior_test',
    cycle: 1,
    kind: 'behavior',
    headline: 'A Household Behaviour Turns Ugly',
    dialogue: 'The household is in a spiral.',
    speakerName: 'Livia Vex',
    speakerRelation: 'Spouse',
    resolved: false,
    choices: [{ id: choiceId, label: choiceId, effectHint: '', outcomeText: 'It ended.', ...deltas }],
  };
}










test('familyLifeEngine.test.ts — 14 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'familyLifeEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
