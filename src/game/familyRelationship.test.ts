// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  arenaPet,
  bribeSpouseSupervisor,
  clearSpouseStigma,
  commitSpouseToAsylum,
  complimentSpouse,
  exilePet,
  familyExecutionTargets,
  giveSpouseGift,
  isBastardHeir,
  resolveFamilyExecutionTarget,
  helpSpouseCareer,
  terminatePetInFrontOfFamily,
  zersetzSpouseRival,
} from './familyRelationships';
import { petHappinessInfluence, initialSpouseState, stepSpouseDynamics } from './spouseDynamics';
import { computeBrands, recordDeed } from './deedsEngine';
import { HEIR_NAMES } from './data';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const spouseAgent = {
  id: 'agent_livia',
  name: 'Livia',
  role: 'jurist',
  ethicalScore: 0,
  completedMissions: 0,
  loyalty: 50,
  energy: 50,
} as unknown as CampaignState['autonomousAgents'][number];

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
    dinarii: 2000,
    activePetId: null,
    autonomousAgents: [spouseAgent],
    dynasty: {
      ...campaign.dynasty,
      spouseName: 'Livia',
      spouseAgentId: 'agent_livia',
      heirs: [heir],
    },
  };
}

function tamedPetId(campaign: CampaignState): string {
  const pet = campaign.pets.find((p) => p.tamed);
  assert.ok(pet, 'a tamed pet exists');
  return pet!.id;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['kindness actions lower spouse grievance', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const grieved: CampaignState = { ...base, spouseState: { ...initialSpouseState(), grievance: 50, mood: 'resentful' } };

  const gift = giveSpouseGift(grieved);
  assert.equal(gift.ok, true);
  assert.equal(gift.state.dinarii, 2000 - 80);
  assert.ok(gift.state.spouseState!.grievance < 50);

  const compliment = complimentSpouse(grieved);
  assert.equal(compliment.ok, true);
  assert.equal(compliment.state.dinarii, 2000, 'a compliment is free');
  assert.ok(compliment.state.spouseState!.grievance < 50);

  const bribe = bribeSpouseSupervisor(grieved);
  assert.equal(bribe.ok, true);
  assert.equal(bribe.state.dinarii, 2000 - 100);
  assert.ok(bribe.state.spouseState!.grievance < 50);
}],
  ['career help advances the spouse and soothes them', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const grieved: CampaignState = { ...base, spouseState: { ...initialSpouseState(), grievance: 50, mood: 'resentful' } };
  const res = helpSpouseCareer(grieved);
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 2000 - 120);
  assert.ok(res.state.spouseState!.grievance < 50);
  assert.equal(res.state.autonomousAgents[0].completedMissions, 1);
}],
  ['zersetzSpouseRival undermines the rival faction and records a deed', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const rival = base.rivalFactions[0];
  assert.ok(rival, 'a rival faction exists');
  const grieved: CampaignState = { ...base, spouseState: { ...initialSpouseState(), grievance: 50, mood: 'resentful' } };
  const beforeInfluence = rival!.influence;
  const res = zersetzSpouseRival(grieved);
  assert.equal(res.ok, true);
  assert.ok(res.state.rivalFactions[0].influence < beforeInfluence);
  assert.ok(res.state.spouseState!.grievance < 50);
  assert.ok(res.state.deeds.some((d) => d.kind === 'zersetzung'));
}],
  ['a content household can yield unexpected offspring', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  // Iterate many deterministic cycles; the 15% offspring roll should fire at least once.
  let anyOffspring = false;
  for (let cycle = 0; cycle < 80 && !anyOffspring; cycle += 1) {
    const grieved: CampaignState = { ...base, cycle, spouseState: { ...initialSpouseState(), grievance: 5, mood: 'content' } };
    const res = giveSpouseGift(grieved);
    if (res.ok && res.state.dynasty.heirs.length > base.dynasty.heirs.length) anyOffspring = true;
  }
  assert.ok(anyOffspring, 'kindness eventually yields an unexpected offspring');
}],
  ['a content cycle yields at most one unexpected heir — free compliments cannot farm', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  // Cycle 3 is a deterministic offspring cycle for this fixture. Start with an
  // empty nursery so the roll is live, then spam the free kindness action.
  const state: CampaignState = {
    ...base,
    cycle: 3,
    dinarii: 5000,
    dynasty: { ...base.dynasty, heirs: [] },
    spouseState: { ...initialSpouseState(), grievance: 5, mood: 'content' },
  };
  let next = state;
  for (let i = 0; i < 8; i += 1) {
    const res = complimentSpouse(next);
    assert.equal(res.ok, true);
    next = res.state;
  }
  assert.equal(next.dynasty.heirs.length, 1, 'only one unexpected heir is born per cycle');
  assert.ok(
    HEIR_NAMES.female.includes(next.dynasty.heirs[0].name),
    'the offspring is auto-named from the gender-aware HEIR_NAMES pool'
  );
}],
  ['the 50 DA lineage-registry endowment gates an unexpected offspring', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  // Cycle 3 is a deterministic offspring cycle for this fixture (see the
  // at-most-one test above). An empty nursery keeps the roll live.
  const state: CampaignState = {
    ...base,
    cycle: 3,
    dinarii: 49,
    dynasty: { ...base.dynasty, heirs: [] },
    spouseState: { ...initialSpouseState(), grievance: 5, mood: 'content' },
  };

  const poor = complimentSpouse(state);
  assert.equal(poor.ok, true, 'the free compliment still lands');
  assert.equal(poor.state.dynasty.heirs.length, 0, 'the purse below 50 DA leaves the roll fruitless');
  assert.equal(poor.state.dinarii, 49, 'no endowment is debited when the birth cannot be registered');

  const funded = complimentSpouse({ ...state, dinarii: 50 });
  assert.equal(funded.state.dynasty.heirs.length, 1, 'the endowment registers the unexpected heir');
  assert.equal(funded.state.dinarii, 0, 'the 50 DA endowment is debited');
}],
  ['a marriage saved without a SpouseState is repaired by the first kindness', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const legacy: CampaignState = { ...base, dinarii: 1000, spouseState: null };
  const res = giveSpouseGift(legacy);
  assert.equal(res.ok, true, 'legacy saves are not locked out of household kindness');
  assert.ok(res.state.spouseState, 'the repaired SpouseState is persisted by the action');
  assert.equal(res.state.dinarii, 920);
}],
  ['commitSpouseToAsylum institutionalizes a broken spouse and drops their demand', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const broken: CampaignState = {
    ...base,
    spouseState: {
      ...initialSpouseState(),
      grievance: 95,
      mood: 'broken',
      substanceAbuse: true,
      demand: { kind: 'money', label: 'demands a sum', amount: 100 },
    },
  };
  const res = commitSpouseToAsylum(broken);
  assert.equal(res.ok, true);
  assert.equal(res.state.spouseState!.committedToAsylum, true);
  assert.equal(res.state.spouseState!.demand, null, 'an inmate makes no household demands');
  const spouseInmate = res.state.asylumInmates.find((i) => i.id === 'asylum_spouse_agent_livia');
  assert.ok(spouseInmate);
  assert.equal((spouseInmate as { originKind?: string }).originKind, 'spouse');
}],
  ['a Psychiatrist clears the household stigma and releases the spouse', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  let state: CampaignState = {
    ...base,
    currentOfficeId: 'psychiatrist',
    spouseState: { ...initialSpouseState(), grievance: 90, mood: 'broken', committedToAsylum: true },
    asylumInmates: [
      {
        id: 'asylum_spouse_agent_livia',
        name: 'Livia',
        originKind: 'citizen',
        originId: 'agent_livia',
        psyche: 20,
        disorder: 'Domestic derangement',
        criminalRecord: 30,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: 0,
      },
    ],
  };
  state = recordDeed(state, 'weakling', 'Tolerated household abuse.');
  state = recordDeed(state, 'spouse_beater', 'Struck the consort.');
  const clearedIds = state.deeds!.map((d) => d.id);
  const res = clearSpouseStigma(state);
  assert.equal(res.ok, true);
  assert.equal(res.state.spouseState!.committedToAsylum, false);
  for (const id of clearedIds) assert.ok(res.state.clearedDeedIds!.includes(id), 'the snapshot names the deed');
  assert.ok(!computeBrands(res.state).includes('Doormat'));
  assert.ok(!computeBrands(res.state).includes('Spouse-Beater'));
  assert.equal(res.state.asylumInmates.length, 0);
}],
  ['cleared stigmas are excluded from computed brands', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const branded = recordDeed(base, 'weakling', 'Tolerated abuse.');
  assert.ok(computeBrands(branded).includes('Doormat'));
  const cleared: CampaignState = { ...branded, clearedDeedIds: branded.deeds!.map((d) => d.id) };
  assert.ok(!computeBrands(cleared).includes('Doormat'));
  // A legacy kind-only list is not a live filter: it is migrated at load only.
  const legacy: CampaignState = { ...branded, clearedStigmaDeeds: ['weakling'] };
  assert.ok(computeBrands(legacy).includes('Doormat'));
}],
  ['pet actions remove the pet and shift the household', () => {
  const base = withSpouse({ ...createInitialCampaign(PROFILE), spouseState: { ...initialSpouseState(), childrenHappy: 60 } });
  const petId = tamedPetId(base);
  const count = base.pets.length;

  const exiled = exilePet(base, petId);
  assert.equal(exiled.ok, true);
  assert.equal(exiled.state.pets.length, count - 1);
  assert.equal(exiled.state.spouseState!.childrenHappy, 50);

  const arenad = arenaPet(base, petId);
  assert.equal(arenad.ok, true);
  assert.equal(arenad.state.pets.length, count - 1);
  assert.ok(arenad.state.dinarii > 2000);
  assert.equal(arenad.state.spouseState!.childrenHappy, 45);
  assert.ok(arenad.state.deeds.some((d) => d.kind === 'harsh_punishment'));

  const terminated = terminatePetInFrontOfFamily(base, petId);
  assert.equal(terminated.ok, true);
  assert.equal(terminated.state.pets.length, count - 1);
  assert.equal(terminated.state.spouseState!.childrenHappy, 35);
  assert.equal(terminated.state.spouseState!.grievance, 10);
}],
  ['tolerating household abuse for three cycles brands the Doormat', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  let state: CampaignState = { ...base, spouseState: { ...initialSpouseState(), grievance: 60, mood: 'resentful' } };
  for (let i = 0; i < 3; i += 1) {
    state = stepSpouseDynamics({ ...state, cycle: state.cycle + 1 });
  }
  assert.ok(state.deeds.some((d) => d.kind === 'weakling'), 'abuse tolerated three cycles brands the Doormat');
}],
  ['petHappinessInfluence reflects healthy and neglected pets and caps the menagerie', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const inf = petHappinessInfluence(base);
  assert.ok(typeof inf.grievanceDelta === 'number' && typeof inf.childrenHappyDelta === 'number');

  const pet = base.pets[0];
  assert.ok(pet, 'the campaign seeds at least one pet');
  const pack = (loyalty: number) =>
    Array.from({ length: 10 }, (_, i) => ({ ...pet, id: `pet_cap_${i}`, tamed: true, loyalty }));
  const healthy = petHappinessInfluence({ ...base, pets: pack(80) });
  assert.equal(healthy.childrenHappyDelta, 12, 'healthy devotion caps at +12');
  assert.equal(healthy.grievanceDelta, -8, 'healthy soothing caps at −8 grievance');
  const neglected = petHappinessInfluence({ ...base, pets: pack(5) });
  assert.equal(neglected.childrenHappyDelta, -12, 'neglected devotion caps at −12');
  assert.equal(neglected.grievanceDelta, 8, 'neglected grievance caps at +8');
}],
  ['E3: family-execution targets are only bastard children and the consort — Imperator and legitimate heirs are refused', () => {
  const base = withSpouse(createInitialCampaign(PROFILE));
  const legitimate = base.dynasty.heirs[0];
  const bastard: DynastyHeir = {
    ...legitimate,
    id: 'heir_bastard_2_7',
    name: 'Bastard of Livia',
    isDesignatedHeir: false,
  };
  const flagged: DynastyHeir = {
    ...legitimate,
    id: 'heir_flagged',
    name: 'Flagged Bastard',
    isBastard: true,
    isDesignatedHeir: false,
  };
  assert.equal(isBastardHeir(bastard), true, 'the legacy heir_bastard_ id prefix marks a bastard');
  assert.equal(isBastardHeir(flagged), true, 'the explicit isBastard flag marks a bastard');
  assert.equal(isBastardHeir(legitimate), false, 'a legitimate heir is never a bastard');
  const state: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [legitimate, bastard, flagged] },
  };
  const targets = familyExecutionTargets(state);
  assert.deepEqual(targets.map((t) => t.id), [bastard.id, flagged.id, 'agent_livia']);
  assert.equal(targets[0].kind, 'bastard');
  assert.equal(targets[2].kind, 'spouse');
  assert.equal(targets[2].name, 'Livia');
  assert.equal(targets.some((t) => t.id === legitimate.id), false, 'the legitimate heir is not even listed');
  const okBastard = resolveFamilyExecutionTarget(state, bastard.id);
  assert.equal(okBastard.ok, true);
  assert.equal(okBastard.target?.kind, 'bastard');
  assert.equal(okBastard.target?.name, 'Bastard of Livia');
  const okFlagged = resolveFamilyExecutionTarget(state, flagged.id);
  assert.equal(okFlagged.ok, true);
  assert.equal(okFlagged.target?.name, 'Flagged Bastard');
  // the consort resolves by spouseAgentId, spouseName or the `spouse` handle.
  assert.equal(resolveFamilyExecutionTarget(state, 'agent_livia').target?.kind, 'spouse');
  assert.equal(resolveFamilyExecutionTarget(state, 'Livia').target?.kind, 'spouse');
  assert.equal(resolveFamilyExecutionTarget(state, 'spouse').target?.kind, 'spouse');
  // a non-bastard legitimate heir is refused with the explicit reason.
  const legit = resolveFamilyExecutionTarget(state, legitimate.id);
  assert.equal(legit.ok, false);
  assert.match(legit.reason, /bastard child or the spouse/);
  assert.equal(legit.target, undefined);
  // the Imperator — reserved handles and the sovereign's own name — is refused.
  for (const handle of ['imperator', 'imperium', 'sovereign', 'player', 'self', PROFILE.name, PROFILE.name.toLowerCase()]) {
    const res = resolveFamilyExecutionTarget(state, handle);
    assert.equal(res.ok, false, `${handle} is refused`);
    assert.match(res.reason, /Imperator/);
  }
  // empty and unknown handles refuse.
  assert.equal(resolveFamilyExecutionTarget(state, '').ok, false);
  assert.equal(resolveFamilyExecutionTarget(state, '  ').ok, false);
  assert.equal(resolveFamilyExecutionTarget(state, 'no_such_heir').ok, false);
  // a marriage-less dynasty has no consort target, only its bastards.
  const widowed: CampaignState = {
    ...state,
    dynasty: { ...state.dynasty, spouseName: null, spouseAgentId: null },
  };
  assert.deepEqual(familyExecutionTargets(widowed).map((t) => t.id), [bastard.id, flagged.id]);
}],
];













test('familyRelationship.test.ts — 14 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'familyRelationship.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
