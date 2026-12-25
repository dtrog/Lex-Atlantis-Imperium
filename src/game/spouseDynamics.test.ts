// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  attemptAdultery,
  applyFamilyChatOutcome,
  bribeSpouse,
  chatWarmth,
  consortTarget,
  consultChildren,
  defySpouseDemand,
  disciplineSpouse,
  initialSpouseState,
  moodForGrievance,
  petHappinessInfluence,
  previewAdultery,
  previewDisciplineSpouse,
  satisfySpouseDemand,
  stepSpouseDynamics,
} from './spouseDynamics';
import { luckBias } from './attributes';
import { evaluateEnding } from './strategyEngine';
import type { BeastCompanion, CampaignState, DynastyHeir } from './types';

function pet(loyalty: number, tamed = true): BeastCompanion {
  return {
    id: `pet_${loyalty}`,
    name: 'Hound',
    species: 'Molossian War Hound',
    origin: 'Pet',
    costDinarii: 50,
    tamed,
    loyalty,
    stats: { maxHp: 40, attack: 5, armor: 1, moveRange: 6 },
    abilityId: 'beast_bite',
  } as BeastCompanion;
}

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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['moodForGrievance maps grievance to mood bands', () => {
  assert.equal(moodForGrievance(0), 'content');
  assert.equal(moodForGrievance(30), 'restless');
  assert.equal(moodForGrievance(60), 'resentful');
  assert.equal(moodForGrievance(85), 'vengeful');
  assert.equal(moodForGrievance(99), 'broken');
}],
  ['a neglected spouse escalates from grievance to abuse and flight', () => {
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
}],
  ['stepSpouseDynamics is idempotent within a cycle', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const once = stepSpouseDynamics({ ...base, spouseState: initialSpouseState() });
  const twice = stepSpouseDynamics(once);
  assert.equal(twice.spouseState!.grievance, once.spouseState!.grievance, 'no double-step per cycle');
}],
  ['satisfying a demand pays its cost and soothes the spouse', () => {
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
}],
  ['discipline changes the grievance one way or the other', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const state: CampaignState = {
    ...base,
    spouseState: { ...initialSpouseState(), grievance: 50, mood: 'resentful' },
  };
  const res = disciplineSpouse(state);
  assert.equal(res.ok, true);
  assert.notEqual(res.state.spouseState!.grievance, 50, 'discipline has an effect');
  assert.equal(res.state.spouseState!.mood, moodForGrievance(res.state.spouseState!.grievance));
}],
  ['consultChildren reports abuse and may lie to protect a parent', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const abused: CampaignState = {
    ...base,
    spouseState: { ...initialSpouseState(), abuseHousehold: true, grievance: 70, mood: 'resentful' },
  };
  const report = consultChildren(abused);
  assert.ok(report, 'children can be consulted');
  assert.ok(report!.accuses === 'spouse' || report!.accuses === 'player', 'a report names a party');
}],
  ['defying a demand spares the children but enrages the spouse', () => {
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
}],
  ['obeying an eliminate-heirs demand removes the heirs and brands infanticide', () => {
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
}],
  ['adultery produces a secret offspring or brands the Adulterer', () => {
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
}],
  ['bribery soothes the spouse at a cost', () => {
  const base = { ...withSpouse(createInitialCampaign(PROFILE)), dinarii: 1000 };
  const state: CampaignState = { ...base, spouseState: { ...initialSpouseState(), grievance: 50, mood: 'resentful' } };
  const res = bribeSpouse(state);
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 900);
  assert.ok(res.state.spouseState!.grievance < 50);
}],
  ['bribery repairs a legacy marriage with no spouseState instead of rejecting it', () => {
  const base = { ...withSpouse(createInitialCampaign(PROFILE)), dinarii: 1000, spouseState: null };
  const res = bribeSpouse(base);
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 900);
  assert.ok(res.state.spouseState, 'spouseState is materialized');
  assert.equal(res.state.spouseState!.grievance, 0);
}],
  ['a murdered sovereign triggers the spouse_murder defeat', () => {
  const base = { ...withSpouse(createInitialCampaign(PROFILE)), murderedBySpouse: true };
  assert.equal(evaluateEnding(base), 'spouse_murder');
}],
  ['chatWarmth scores kind and cruel messages and clamps at +/-15', () => {
  assert.equal(chatWarmth('I love you, my dear.'), 6);
  assert.equal(chatWarmth('I hate you, worthless beast.'), -9);
  assert.equal(chatWarmth('The Lex is the law, and the weather is acceptable.'), 0);
  const effusive = 'love thank proud sorry forgive help support beautiful dear kind wonderful precious faithful cherish apologize gift adore bless honour honor missed';
  assert.equal(chatWarmth(effusive), 15, 'warmth clamps at +15');
  const vile = 'hate divorce punish worthless kill useless shut leave disown ugly failure beat stupid die beast arena sell terrible';
  assert.equal(chatWarmth(vile), -15, 'cold clamps at -15');
}],
  ['applyFamilyChatOutcome eases or inflames the spouse, and does nothing for neutral words', () => {
  const base: CampaignState = {
    ...withSpouse(createInitialCampaign(PROFILE)),
    spouseState: { ...initialSpouseState(), grievance: 40, mood: 'restless', childrenHappy: 50 },
  };

  const kind = applyFamilyChatOutcome(base, null, 'I love you and I am sorry, dear.');
  assert.equal(kind.spouseState!.grievance, 31, 'kind words cut grievance by warmth');
  assert.equal(kind.spouseState!.childrenHappy, 59);
  assert.equal(kind.spouseState!.mood, moodForGrievance(31));

  const cruel = applyFamilyChatOutcome(base, null, 'I hate you, worthless beast.');
  assert.equal(cruel.spouseState!.grievance, 49, 'cold words raise grievance');

  const neutral = applyFamilyChatOutcome(base, null, 'Today is a day.');
  assert.equal(neutral.spouseState!.grievance, 40, 'neutral words change nothing');

  // LLM-provided deltas override the warmth heuristic.
  const override = applyFamilyChatOutcome(base, null, 'I hate you', -40, 0);
  assert.equal(override.spouseState!.grievance, 0, 'LLM grievance delta applies and clamps');
}],
  ['applyFamilyChatOutcome shifts the addressed heir\'s affinity', () => {
  const base: CampaignState = {
    ...withSpouse(createInitialCampaign(PROFILE)),
    spouseState: { ...initialSpouseState(), childrenHappy: 50 },
  };
  const out = applyFamilyChatOutcome(base, 'heir_test_augustus', 'I love you, proud child.');
  const heir = out.dynasty.heirs.find((h) => h.id === 'heir_test_augustus')!;
  assert.equal(heir.affinity, 16, 'affectionate words raise affinity by warmth');
  assert.equal(out.spouseState!.childrenHappy, 56);

  const cold = applyFamilyChatOutcome(base, 'heir_test_augustus', 'You are useless.', 0, -15);
  assert.equal(cold.dynasty.heirs[0].affinity, -5, 'LLM children delta applies directly');
}],
  ['petHappinessInfluence soothes with loyal pets and punishes neglected ones, within caps', () => {
  const base = createInitialCampaign(PROFILE);

  const loyal = { ...base, pets: [pet(80), pet(90)] };
  assert.deepEqual(petHappinessInfluence(loyal), { grievanceDelta: -2, childrenHappyDelta: 4 });

  const neglected = { ...base, pets: [pet(10), pet(5)] };
  assert.deepEqual(petHappinessInfluence(neglected), { grievanceDelta: 2, childrenHappyDelta: -4 });

  const many = { ...base, pets: Array.from({ length: 10 }, (_, i) => pet(90 + i)) };
  assert.deepEqual(petHappinessInfluence(many), { grievanceDelta: -8, childrenHappyDelta: 12 }, 'caps at -8 grievance / +12 devotion');

  const wild = { ...base, pets: [{ ...pet(5), tamed: false }] };
  assert.deepEqual(petHappinessInfluence(wild), { grievanceDelta: 0, childrenHappyDelta: 0 }, 'untamed pets are ignored');
}],
  ['disciplineSpouse follows the seeded roll, and luck tilts it', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const neutralStats = { ...base.characterStats, luck: 6 };
  const unluckyStats = { ...base.characterStats, luck: -10 };

  // cycle 1, grievance 50: roll 0.0030 < 0.20 -> backfire (+18)
  const backfire = disciplineSpouse({ ...base, cycle: 1, spouseState: { ...initialSpouseState(), grievance: 50, mood: 'restless' }, characterStats: neutralStats });
  assert.equal(backfire.roll, 0.0030047870241105556);
  assert.equal(backfire.state.spouseState!.grievance, 68);
  assert.equal(backfire.state.spouseState!.disciplineBackfires, 1);

  // cycle 2, grievance 50: roll 0.9219 -> success (-30)
  const success = disciplineSpouse({ ...base, cycle: 2, spouseState: { ...initialSpouseState(), grievance: 50, mood: 'restless' }, characterStats: neutralStats });
  assert.equal(success.state.spouseState!.grievance, 20);
  assert.equal(success.state.spouseState!.disciplineBackfires, 0);

  // same roll, unlucky luck (-0.10 tilt) turns a success into a backfire
  const tilted = disciplineSpouse({ ...base, cycle: 3, spouseState: { ...initialSpouseState(), grievance: 50, mood: 'restless' }, characterStats: unluckyStats });
  assert.equal(tilted.state.spouseState!.grievance, 68, 'unlucky luck tilts success into backfire');

  // lucky luck cannot be blamed here; verify bias magnitude directly
  assert.equal(luckBias(neutralStats), 0);
  assert.equal(luckBias(unluckyStats), -0.1);

  // three backfires brand the spouse_beater deed
  const third = { ...base, cycle: 1, spouseState: { ...initialSpouseState(), grievance: 50, disciplineBackfires: 2 }, characterStats: neutralStats };
  const branded = disciplineSpouse(third);
  assert.equal(branded.state.spouseState!.disciplineBackfires, 3);
  assert.equal(branded.state.deeds.filter((d) => d.kind === 'spouse_beater').length, 1, 'third backfire brands Spouse-Beater');

  // the Spouse-Beater brand is recorded on the third backfire, not on every later discipline:
  // keep disciplining the same branded campaign — the brand count stays at one.
  const again = disciplineSpouse({ ...branded.state, cycle: 5, spouseState: { ...branded.state.spouseState!, grievance: 50, disciplineBackfires: 3 }, characterStats: neutralStats });
  assert.equal(again.state.spouseState!.disciplineBackfires, 4);
  assert.equal(again.state.deeds.filter((d) => d.kind === 'spouse_beater').length, 1, 'no repeat Spouse-Beater brand once already branded');
}],
  ['the Doormat (weakling) brand is recorded once, not every cycle of tolerated abuse', () => {
  const base = withSpouse({
    ...createInitialCampaign(PROFILE),
    characterStats: { ...createInitialCampaign(PROFILE).characterStats, might: 10 },
  });
  let state: CampaignState = {
    ...base,
    spouseState: { ...initialSpouseState(), grievance: 60, mood: 'resentful' },
  };
  for (let cycle = 1; cycle <= 4; cycle += 1) {
    state = stepSpouseDynamics({ ...state, cycle });
  }
  const brands = state.deeds.filter((d) => d.kind === 'weakling');
  assert.equal(brands.length, 1, 'one Doormat brand across four cycles of tolerated abuse');
  assert.ok(brands[0].note.includes('three cycles'), 'brand note describes the threshold crossing');
}],
  ['previewDisciplineSpouse is exactly the discipline roll, and a preview writes no brand', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const neutralStats = { ...base.characterStats, luck: 6 };
  for (const grievance of [0, 50, 75, 99]) {
    const state: CampaignState = {
      ...base,
      cycle: 2,
      spouseState: { ...initialSpouseState(), grievance, mood: moodForGrievance(grievance) },
      characterStats: neutralStats,
    };
    const preview = previewDisciplineSpouse(state);
    const commit = disciplineSpouse(state);
    assert.equal(preview.ok, true);
    assert.equal(preview.threshold, grievance >= 70 ? 0.5 : 0.2, 'grievance ≥ 70 doubles the backfire threshold');
    assert.equal(preview.chance, preview.threshold, 'neutral Luck leaves the threshold unchanged');
    assert.equal(commit.roll, preview.roll, 'the commit rolls the same die');
    assert.equal(commit.outcome, preview.outcome);
    assert.equal(commit.message, preview.message);
    assert.equal(commit.state.spouseState!.grievance, preview.state.spouseState!.grievance);
    assert.equal(commit.state.deeds.length, preview.state.deeds.length, 'the preview never writes a brand');
    assert.equal(preview.nextGrievance, preview.state.spouseState!.grievance);
    assert.equal(
      preview.nextGrievance,
      Math.max(0, Math.min(100, grievance + (preview.grievanceDelta ?? 0))),
      'the quoted delta is the clamped engine delta'
    );
  }
}],
  ['previewAdultery is exactly the adultery roll and exposes both branches and the deed weight', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const slave = {
    id: 'slave_test',
    name: 'Draven',
    gender: 'male' as const,
    origin: 'Raid',
    capturedCycle: 0,
    stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    working: false,
    health: 80,
    workRate: 40,
    rations: 'full' as const,
  };
  const neutralStats = { ...base.characterStats, luck: 6 };
  let sawCaught = false;
  let sawHidden = false;
  const bastardSexes = new Set<string>();
  for (let cycle = 1; cycle <= 12; cycle += 1) {
    const state: CampaignState = {
      ...base,
      cycle,
      slaves: [slave],
      characterStats: neutralStats,
      spouseState: { ...initialSpouseState(), grievance: 20, mood: 'content' },
    };
    const preview = previewAdultery(state, 'slave_test');
    const commit = attemptAdultery(state, 'slave_test');
    assert.equal(preview.ok, true);
    assert.equal(preview.threshold, 0.5);
    assert.equal(preview.chance, 0.5);
    assert.equal(commit.roll, preview.roll);
    assert.equal(commit.outcome, preview.outcome);
    assert.equal(commit.message, preview.message);
    assert.equal(commit.deedWeight, 12, 'the Adulterer deed weight is quoted from the deed definition');
    assert.equal(commit.brand, 'Adulterer');
    const commitDeeds = commit.state.deeds.filter((d) => d.kind === 'adultery').length;
    const previewDeeds = preview.state.deeds.filter((d) => d.kind === 'adultery').length;
    assert.equal(commitDeeds, previewDeeds);
    const commitHeirs = commit.state.dynasty.heirs.length;
    assert.equal(commitHeirs, preview.state.dynasty.heirs.length);
    if (preview.outcome === 'hidden') {
      sawHidden = true;
      assert.equal(commitDeeds, 0, 'an unseen affair leaves no Adulterer brand');
      assert.equal(commitHeirs, 2, 'an unseen affair adds a secret heir');
      const bastard = commit.state.dynasty.heirs[commit.state.dynasty.heirs.length - 1];
      assert.equal(bastard.isBastard, true, 'Wave 103 E3: the adultery roll flags the child as a bastard');
      assert.equal(bastard.id.startsWith('heir_bastard_'), true, 'the legacy id prefix agrees with the flag');
      bastardSexes.add(bastard.gender);
    } else {
      sawCaught = true;
      assert.equal(commitDeeds, 1, 'a caught affair records the Adulterer deed');
      assert.equal(commit.state.spouseState!.grievance, 60, 'grief rises 20 → 60');
      assert.equal(preview.nextGrievance, 60);
    }
  }
  assert.ok(sawCaught, 'at least one seeded cycle is caught');
  assert.ok(sawHidden, 'at least one seeded cycle is unseen');
  assert.ok(bastardSexes.has('male') && bastardSexes.has('female'), 'Wave 105: adultery produces children of both sexes');
}],
  ['an evil spouse previews a 35% poison exposure and no poison risk for a kind one', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const state: CampaignState = {
    ...base,
    cycle: 1,
    slaves: [{
      id: 'slave_test', name: 'Draven', gender: 'male' as const, origin: 'Raid', capturedCycle: 0,
      stats: { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
      working: false, health: 80, workRate: 40, rations: 'full' as const,
    }],
    spouseState: { ...initialSpouseState(), grievance: 20, mood: 'content' },
  };
  const evil: CampaignState = {
    ...state,
    autonomousAgents: [
      ...state.autonomousAgents,
      { ...state.autonomousAgents[0], id: 'agent_livia', name: 'Livia', ethicalScore: -50 },
    ],
  };
  const evilPreview = previewAdultery(evil, 'slave_test');
  assert.equal(evilPreview.spouseEvil, true);
  assert.equal(evilPreview.poisonRisk, 0.35);
  const kindPreview = previewAdultery(state, 'slave_test');
  assert.equal(kindPreview.spouseEvil, false);
  assert.equal(kindPreview.poisonRisk, 0);
  assert.equal(previewDisciplineSpouse({ ...base, dynasty: { ...base.dynasty, spouseName: null } }).ok, false);
  assert.equal(previewAdultery({ ...state, dynasty: { ...state.dynasty, spouseName: null } }, 'slave_test').ok, false);
}],
  ['E3: consortTarget reads the dynasty consort by agent id, name, legacy name-only, and null when unmarried', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  assert.deepEqual(consortTarget(base), { id: 'agent_livia', agentId: 'agent_livia', name: 'Livia' });
  const nameOnly: CampaignState = { ...base, dynasty: { ...base.dynasty, spouseAgentId: null } };
  assert.deepEqual(consortTarget(nameOnly), { id: 'Livia', agentId: null, name: 'Livia' });
  const agentOnly: CampaignState = { ...base, dynasty: { ...base.dynasty, spouseName: null } };
  assert.equal(consortTarget(agentOnly)?.id, 'agent_livia');
  assert.equal(consortTarget(agentOnly)?.name, 'the consort');
  const single: CampaignState = { ...base, dynasty: { ...base.dynasty, spouseName: null, spouseAgentId: null } };
  assert.equal(consortTarget(single), null);
  const blank: CampaignState = { ...base, dynasty: { ...base.dynasty, spouseName: '   ', spouseAgentId: '  ' } };
  assert.equal(consortTarget(blank), null, 'whitespace is not a consort');
}],
];





















test('spouseDynamics.test.ts — 22 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'spouseDynamics.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
