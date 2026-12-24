// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  activeWorldDispatches,
  applyWorldEffects,
  createEmptyLivingWorld,
  ensureLivingWorld,
  extraEffectsOf,
  hashString32,
  pendingWorldDispatchCount,
  recentWorldConsequences,
  respondToWorldDispatch,
  roll01,
  settleArenaChallenge,
  withExtraEffects,
  worldDispatchId,
  worldPairKey,
  worldResponseAvailability,
  WORLD_LIMITS,
  type LivingWorldDeps,
} from './livingWorld/model';
import { planNationDispatch } from './livingWorld/nationAgency';
import { planCharacterDispatch } from './livingWorld/characterAgency';
import { stepLivingWorld } from './livingWorld/step';
import { createInitialCampaign } from './strategyEngine';
import { interactWithCitizen } from './lifeSimEngine';
import type {
  AutonomousAgent,
  CampaignState,
  ProgressionStage,
  WorldDispatch,
  WorldEffectDelta,
} from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

/** Deps whose mission builder records every call (so "exactly one" is provable). */
function makeDeps(stage: ProgressionStage = 'hegemon'): LivingWorldDeps & { calls: string[] } {
  const calls: string[] = [];
  return {
    stage,
    calls,
    createStandingMission: (nationId, cycle) => {
      calls.push(`${nationId}@${cycle}`);
      return {
        id: `mission_${nationId}_${cycle}`,
        title: 'Siege',
        targetNationId: nationId,
        missionType: 'siege',
        markusBriefing: 'A siege is prepared.',
        tacticalObjective: 'Break the garrison.',
        bonusDinarii: 50,
        historicalPrecedent: '§7.4',
        source: 'war_table',
        generatedCycle: cycle,
      };
    },
  };
}

function makeAgent(id: string, name: string, overrides: Partial<AutonomousAgent> = {}): AutonomousAgent {
  return {
    id,
    name,
    designation: 'Clerk of the rolls',
    role: 'legifer',
    officeTitle: 'Clerk',
    clauseRef: '§1.2',
    status: 'Living Civic Life',
    location: 'Atlantis',
    energy: 80,
    loyalty: 55,
    dinarii: 10,
    ethicalScore: 0,
    currentActivity: 'counting grain',
    activeMission: null as unknown as AutonomousAgent['activeMission'],
    completedMissions: 0,
    relationship: {
      affinity: 20,
      bondStatus: 'Acquaintance',
      owedFavors: 0,
      lastInteraction: '',
    },
    ...overrides,
  };
}

/** A campaign standing at `cycle` with four named citizens. */
function fixture(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 5,
    dinarii: 500,
    autonomousAgents: [
      makeAgent('ag1', 'Aulus Blandus'),
      makeAgent('ag2', 'Livia the Denominator', { loyalty: 48 }),
      makeAgent('ag3', 'Numerius Tappo'),
      makeAgent('ag4', 'Marcia Vex'),
    ],
    nations: base.nations.map((nation, index) => ({
      ...nation,
      stance: index === 0 ? 'hostile' : 'neutral',
      stability: index === 0 ? 80 : 40,
      garrisonPower: index === 0 ? 4 : 2,
      tradeValue: 100,
    })),
    tradeRoutes: [],
    powerPlants: [],
    arenaRecord: {
      tournamentsHeld: 0,
      tournamentsWon: 0,
      spectacleHigh: 0,
      crowdFervor: 55,
    },
    ...overrides,
  };
}

function withDispatches(campaign: CampaignState, dispatches: WorldDispatch[]): CampaignState {
  const state = ensureLivingWorld(campaign);
  return {
    ...campaign,
    livingWorld: {
      ...state,
      seq: dispatches.reduce((max, dispatch) => Math.max(max, dispatch.seq), state.seq),
      dispatches: [...state.dispatches, ...dispatches],
    },
  };
}

type TributeDispatch = Extract<WorldDispatch, { kind: 'tribute_demand' }>;

/** The first tribute demand the fixture can produce (N1 is eligible there). */
function tributeDispatch(campaign: CampaignState, seq = 1): TributeDispatch {
  const dispatch = planNationDispatch({ campaign, seq, stage: 'magistrate' });
  assert.ok(dispatch, 'expected a nation dispatch');
  assert.equal(dispatch.kind, 'tribute_demand');
  return dispatch;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['hashString32 and roll01 are stable FNV-1a draws', () => {
  assert.equal(hashString32(''), 2166136261);
  assert.equal(hashString32('a'), 3826002220);
  assert.equal(hashString32('imperium'), 3695682523);
  assert.equal(hashString32('a'), hashString32('a'));
  assert.notEqual(hashString32('a'), hashString32('b'));
  assert.equal(hashString32('a') >>> 0, hashString32('a'));

  assert.equal(roll01(0), 0);
  assert.equal(roll01(9999), 0.9999);
  assert.equal(roll01(12345), 0.2345);
  assert.equal(roll01(Number.NaN), 0);
  for (const seed of [0, 1, 42, 777, 4294967295]) {
    const draw = roll01(seed);
    assert.ok(draw >= 0 && draw < 1, `roll01(${seed}) = ${draw}`);
  }
}],
  ['the composed id names the cycle, the sequence and the kind', () => {
  assert.equal(worldDispatchId(3, 7, 'border_raid'), 'wd_3_7_border_raid');
  assert.equal(worldPairKey('z', 'a'), 'a|z');
}],
  ['W-1: stepLivingWorld is deterministic for identical campaigns', () => {
  const input = fixture();
  const deps = makeDeps('magistrate');
  const first = stepLivingWorld(input, deps);
  const second = stepLivingWorld(input, deps);
  assert.deepEqual(first.livingWorld, second.livingWorld);
  assert.deepEqual(ensureLivingWorld(first).dispatches, ensureLivingWorld(second).dispatches);
  // And the same campaign cloned through JSON still produces the same world.
  const cloned = JSON.parse(JSON.stringify(input)) as CampaignState;
  assert.deepEqual(stepLivingWorld(cloned, deps).livingWorld, first.livingWorld);
}],
  ['W-2: at most one nation and one character dispatch per cycle, seq only on creation', () => {
  const deps = makeDeps('magistrate');
  const stepped = stepLivingWorld(fixture(), deps);
  const created = ensureLivingWorld(stepped).dispatches;
  assert.equal(created.length, 2, 'one nation + one character dispatch');
  assert.equal(created.filter((dispatch) => dispatch.source === 'nation').length, 1);
  assert.equal(created.filter((dispatch) => dispatch.source === 'character').length, 1);
  assert.equal(ensureLivingWorld(stepped).seq, 2, 'seq advanced once per creation');
  assert.equal(ensureLivingWorld(stepped).lastStepCycle, 5);
  assert.deepEqual(
    created.map((dispatch) => dispatch.id),
    ['wd_5_1_tribute_demand', 'wd_5_2_npc_petition']
  );

  // Nothing eligible, nothing created, seq frozen.
  const quiet = stepLivingWorld(fixture(), makeDeps('vetting'));
  assert.deepEqual(ensureLivingWorld(quiet).dispatches, []);
  assert.equal(ensureLivingWorld(quiet).seq, 0);

  // Three unanswered dispatches silence the planners.
  const busy = fixture();
  const three = Array.from({ length: 3 }, (_, index) =>
    tributeDispatch(fixture(), index + 1)
  );
  const busyState = withDispatches(busy, three);
  const afterBusy = stepLivingWorld(busyState, deps);
  assert.equal(
    ensureLivingWorld(afterBusy).dispatches.length,
    3,
    'MAX_PENDING keeps the planners quiet'
  );
  assert.equal(ensureLivingWorld(afterBusy).seq, 3);
}],
  ['W-2: the active list is capped at 8 and history at 20', () => {
  const deps = makeDeps('magistrate');
  let campaign = fixture({ dinarii: 5000 });
  for (let cycle = 5; cycle < 22; cycle += 1) {
    campaign = stepLivingWorld({ ...campaign, cycle }, deps);
    if (cycle < 24) campaign = { ...campaign, dinarii: 5000 };
  }
  const state = ensureLivingWorld(campaign);
  assert.ok(state.dispatches.length <= WORLD_LIMITS.maxActive);
  assert.ok(state.history.length <= WORLD_LIMITS.maxHistory);
  assert.ok(state.relations.length <= WORLD_LIMITS.maxRelations);
  assert.ok(state.bonds.length <= WORLD_LIMITS.maxBonds);
}],
  ['W-4: an unaffordable answer is refused with the unchanged campaign', () => {
  const campaign = { ...fixture({ dinarii: 5 }), cycle: 5 };
  const dispatch = tributeDispatch(campaign);
  const staged = withDispatches(campaign, [dispatch]);
  const pay = dispatch.responses.find((response) => response.id === 'pay');
  assert.ok(pay && pay.requiresDinarii > 5);

  const availability = worldResponseAvailability(staged, dispatch, 'pay');
  assert.equal(availability.available, false);
  assert.match(String(availability.reason), /Requires/);

  const result = respondToWorldDispatch(staged, dispatch.id, 'pay', makeDeps('magistrate'));
  assert.equal(result.ok, false);
  assert.deepEqual(result.state, staged, 'the campaign is returned untouched');
  assert.equal(pendingWorldDispatchCount(staged), 1);

  // An unknown response id and an unknown dispatch id both fail safely.
  assert.equal(
    respondToWorldDispatch(staged, dispatch.id, 'no-such-answer', makeDeps()).ok,
    false
  );
  assert.equal(respondToWorldDispatch(staged, 'wd_9_9_void', 'pay', makeDeps()).ok, false);
}],
  ['W-5: a response applies its delta exactly once', () => {
  const campaign = fixture({ dinarii: 500 });
  const dispatch = tributeDispatch(campaign);
  const staged = withDispatches(campaign, [dispatch]);
  const pay = dispatch.responses.find((response) => response.id === 'pay');
  assert.ok(pay);

  const first = respondToWorldDispatch(staged, dispatch.id, 'pay', makeDeps('magistrate'));
  assert.equal(first.ok, true);
  assert.equal(first.state.dinarii, 500 - pay.requiresDinarii);

  const second = respondToWorldDispatch(first.state, dispatch.id, 'pay', makeDeps('magistrate'));
  assert.equal(second.ok, false);
  assert.deepEqual(second.state, first.state, 'a second answer changes nothing');
  assert.equal(second.state.dinarii, first.state.dinarii);

  const state = ensureLivingWorld(first.state);
  assert.equal(state.dispatches.length, 0, 'the resolved dispatch left the live list');
  assert.equal(state.history.length, 1);
  assert.equal(state.history[0].status, 'resolved');
  assert.equal(state.history[0].chosenResponseId, 'pay');
  assert.equal(state.history[0].resolvedCycle, 5);
  assert.ok(state.history[0].consequenceNote && state.history[0].consequenceNote.length > 0);
  assert.equal(activeWorldDispatches(first.state).some((entry) => entry.id === dispatch.id), false);
}],
  ['W-7: a lapsed dispatch pays its delta once, lands in history and never touches dinarii', () => {
  const campaign = fixture({ dinarii: 321 });
  const dispatch = tributeDispatch(campaign);
  const expired: WorldDispatch = { ...dispatch, expiresCycle: 5 };
  const staged = withDispatches(campaign, [expired]);
  const relationBefore = ensureLivingWorld(staged).relations.length;

  const stepped = stepLivingWorld({ ...staged, cycle: 5 }, makeDeps('magistrate'));
  const state = ensureLivingWorld(stepped);
  assert.equal(
    state.dispatches.some((entry) => entry.id === expired.id),
    false,
    'the lapsed dispatch left the live list'
  );
  assert.ok(state.dispatches.length <= 2, 'the cycle may plan fresh dispatches');
  assert.equal(state.history[0].status, 'lapsed');
  assert.equal(state.history[0].id, expired.id);
  assert.equal(state.history[0].resolvedCycle, 5);
  assert.ok(state.history[0].consequenceNote);
  assert.equal(stepped.dinarii, 321, 'lapse is never a treasury seizure');
  const lapsedRelation = state.relations.find(
    (relation) => relation.pairKey === worldPairKey(expired.actorId, 'imperium')
  );
  assert.ok(lapsedRelation, 'the lapse recorded a relation');
  assert.equal(lapsedRelation.value, -5);
  assert.ok(state.relations.length >= relationBefore);

  // Stepping again cannot replay the lapse.
  const again = stepLivingWorld(stepped, makeDeps('magistrate'));
  const againRelation = ensureLivingWorld(again).relations.find(
    (relation) => relation.pairKey === worldPairKey(expired.actorId, 'imperium')
  );
  assert.equal(againRelation?.value, -5);
  assert.equal(ensureLivingWorld(again).history.length, state.history.length);
}],
  ['W-12: no NaN reaches the campaign, even from a corrupt response delta', () => {
  const campaign = fixture({ dinarii: 500 });
  const dispatch = tributeDispatch(campaign);
  const corrupt: WorldDispatch = {
    ...dispatch,
    responses: [
      {
        id: 'pay',
        label: 'Pay',
        hint: '',
        requiresDinarii: 0,
        effects: {
          player: {
            dinarii: Number.NaN,
            dominance: Number.NaN,
            imperialSuspicion: Number.POSITIVE_INFINITY,
            fortifiedCycles: Number.NaN,
          },
          nation: { nationId: dispatch.payload.nationId, stability: Number.NaN },
          agent: { agentId: 'ag1', loyalty: Number.NaN, affinity: Number.NaN },
          arena: { crowdFervor: Number.NaN },
          relation: { aId: dispatch.payload.nationId, bId: 'imperium', delta: Number.NaN },
          bond: { aId: 'ag1', bId: 'ag2', delta: Number.NaN },
        },
        outcomeText: 'The ledger shrugs.',
      },
      { id: 'refuse', label: 'Refuse', hint: '', requiresDinarii: 0, effects: {}, outcomeText: 'No.' },
    ],
  };
  const result = respondToWorldDispatch(
    withDispatches(campaign, [corrupt]),
    corrupt.id,
    'pay',
    makeDeps('magistrate')
  );
  assert.equal(result.ok, true);
  const state = ensureLivingWorld(result.state);
  const numbers = [
    result.state.dinarii,
    result.state.dominance,
    result.state.oppositionPower,
    result.state.ethicalScore,
    result.state.imperialSuspicion,
    result.state.energyStockpile,
    ...state.relations.map((relation) => relation.value),
    ...state.bonds.map((bond) => bond.value),
    result.state.arenaRecord?.crowdFervor ?? 0,
  ];
  for (const value of numbers) assert.ok(Number.isFinite(value), `finite: ${value}`);
}],
  ['W-13: the step never moves the ending and never writes the briefing', () => {
  const campaign = fixture({
    endingReached: 'sovereign_leviathan',
    markusBriefing: 'The Chancery is watching.',
  });
  const stepped = stepLivingWorld(campaign, makeDeps('hegemon'));
  assert.equal(stepped.endingReached, 'sovereign_leviathan');
  assert.equal(stepped.markusBriefing, 'The Chancery is watching.');

  // A dispatch resolved in the same cycle cannot induce an ending either.
  const dispatch = tributeDispatch(campaign);
  const resolved = respondToWorldDispatch(
    withDispatches(campaign, [dispatch]),
    dispatch.id,
    'refuse',
    makeDeps('hegemon')
  );
  assert.equal(resolved.ok, true);
  assert.equal(resolved.state.endingReached, 'sovereign_leviathan');
}],
  ['plural effect groups apply every named record and survive the resolver', () => {
  const campaign = fixture();
  const delta = withExtraEffects(
    { player: { dominance: 1 }, agent: { agentId: 'ag1', loyalty: 2 } },
    {
      agents: [{ agentId: 'ag2', loyalty: -3 }],
      bonds: [{ aId: 'ag1', bId: 'ag2', delta: -4 }],
      relations: [{ aId: 'ag1', bId: 'imperium', delta: 6 }],
    }
  );
  const applied = applyWorldEffects(campaign, delta, makeDeps('hegemon'), 'test');
  assert.equal(applied.dominance, campaign.dominance + 1);
  assert.equal(
    applied.autonomousAgents.find((agent) => agent.id === 'ag1')?.loyalty,
    campaign.autonomousAgents.find((agent) => agent.id === 'ag1')!.loyalty + 2
  );
  assert.equal(
    applied.autonomousAgents.find((agent) => agent.id === 'ag2')?.loyalty,
    campaign.autonomousAgents.find((agent) => agent.id === 'ag2')!.loyalty - 3
  );
  const state = ensureLivingWorld(applied);
  assert.equal(state.bonds[0].value, -4);
  assert.equal(state.relations[0].value, 6);
  assert.deepEqual(extraEffectsOf(delta).agents, [{ agentId: 'ag2', loyalty: -3 }]);
}],
  ['applyWorldEffects clamps, no-ops on vanished targets and never mutates its input', () => {
  const campaign = fixture();
  const before = JSON.stringify(campaign.livingWorld ?? {});
  const delta: WorldEffectDelta = {
    nation: { nationId: 'not-a-nation', stability: -10 },
    agent: { agentId: 'not-an-agent', loyalty: -10 },
    relation: { aId: 'n1', bId: 'imperium', delta: 400 },
    bond: { aId: 'ag1', bId: 'ag2', delta: -400 },
    commands: [
      { kind: 'set_trade_route', nationId: 'not-a-nation', active: false },
      { kind: 'issue_standing_mission', nationId: 'not-a-nation' },
    ],
  };
  const applied = applyWorldEffects(campaign, delta, makeDeps('hegemon'), 'test');
  assert.equal(JSON.stringify(campaign.livingWorld ?? {}), before, 'input untouched');
  const state = ensureLivingWorld(applied);
  assert.equal(state.relations[0].value, 100);
  assert.equal(state.bonds[0].value, -100);
  assert.equal(applied.nations, campaign.nations, 'a vanished nation leaves the list alone');
}],
  ['recentWorldConsequences returns the newest consequence records', () => {
  const campaign = fixture();
  const dispatch = tributeDispatch(campaign);
  const staged = withDispatches(campaign, [dispatch]);
  const resolved = respondToWorldDispatch(staged, dispatch.id, 'refuse', makeDeps('magistrate'));
  assert.equal(resolved.ok, true);
  const consequences = recentWorldConsequences(resolved.state, 5);
  assert.equal(consequences.length, 1);
  assert.equal(consequences[0].id, dispatch.id);
  assert.ok(consequences[0].consequenceNote);
  assert.deepEqual(recentWorldConsequences(resolved.state, 0), []);
  assert.deepEqual(recentWorldConsequences(createInitialCampaign(PROFILE)), []);
}],
  ['a launch response marks the dispatch accepted and returns exactly one launch intent', () => {
  const campaign = fixture();
  // Block C1 with pending petitions and C2 with contented citizens.
  const contented = campaign.autonomousAgents.map((agent) => ({
    ...agent,
    loyalty: 70,
    relationship: { ...agent.relationship, affinity: 60 },
  }));
  const stubs = contented.map(
    (agent, index): WorldDispatch => ({
      ...tributeDispatch(fixture(), index + 1),
      id: `petition_stub_${index}`,
      actorId: agent.id,
      actorName: agent.name,
      status: 'pending',
      kind: 'npc_petition',
      payload: {
        agentId: agent.id,
        petitionKind: 'stipend',
        amountDinarii: 60,
        targetId: null,
      },
      source: 'character',
    })
  );
  const staged = withDispatches(
    { ...campaign, autonomousAgents: contented, arenaRecord: { ...campaign.arenaRecord!, crowdFervor: 70 } },
    stubs
  );
  const challenge = planCharacterDispatch({ campaign: staged, seq: 20, stage: 'magistrate' });
  assert.ok(challenge);
  assert.equal(challenge.kind, 'arena_challenge');
  const withChallenge = withDispatches(staged, [challenge]);

  const accept = respondToWorldDispatch(
    withChallenge,
    challenge.id,
    'accept',
    makeDeps('magistrate')
  );
  assert.equal(accept.ok, true);
  assert.ok(accept.launch, 'accept returns a launch intent');
  assert.equal(accept.launch?.challengeId, challenge.id);
  assert.ok(accept.launch?.category);
  const live = ensureLivingWorld(accept.state).dispatches.find(
    (dispatch) => dispatch.id === challenge.id
  );
  assert.equal(live?.status, 'accepted');
  assert.equal(live?.resolvedCycle, null);
  assert.equal(ensureLivingWorld(accept.state).history.length, 0);

  // A second answer is refused and changes nothing.
  const second = respondToWorldDispatch(
    accept.state,
    challenge.id,
    'accept',
    makeDeps('magistrate')
  );
  assert.equal(second.ok, false);
  assert.deepEqual(second.state, accept.state);
}],
  ['settleArenaChallenge settles exactly once and the state is unchanged afterwards', () => {
  const campaign = fixture({ dinarii: 500 });
  const contented = campaign.autonomousAgents.map((agent) => ({
    ...agent,
    loyalty: 70,
    relationship: { ...agent.relationship, affinity: 60 },
  }));
  const stubs = contented.map(
    (agent, index): WorldDispatch => ({
      ...tributeDispatch(fixture(), index + 1),
      id: `petition_stub_${index}`,
      actorId: agent.id,
      actorName: agent.name,
      status: 'pending',
      source: 'character',
      kind: 'npc_petition',
      payload: { agentId: agent.id, petitionKind: 'stipend', amountDinarii: 60, targetId: null },
    })
  );
  const staged = withDispatches(
    {
      ...campaign,
      autonomousAgents: contented,
      arenaRecord: { ...campaign.arenaRecord!, crowdFervor: 70 },
    },
    stubs
  );
  const challenge = planCharacterDispatch({ campaign: staged, seq: 20, stage: 'magistrate' });
  assert.ok(challenge && challenge.kind === 'arena_challenge');
  const accepted = respondToWorldDispatch(
    withDispatches(staged, [challenge]),
    challenge.id,
    'accept',
    makeDeps('magistrate')
  );
  assert.equal(accepted.ok, true);

  const settled = settleArenaChallenge(accepted.state, challenge.id, {
    won: true,
    spectacle: 72,
  });
  assert.notEqual(settled, accepted.state);
  const state = ensureLivingWorld(settled);
  assert.equal(state.dispatches.some((dispatch) => dispatch.id === challenge.id), false);
  assert.equal(state.history[0].status, 'resolved');
  assert.equal(state.history[0].resolvedCycle, 5);
  assert.match(String(state.history[0].consequenceNote), /72/);

  const settledAgain = settleArenaChallenge(settled, challenge.id, { won: true, spectacle: 72 });
  assert.equal(settledAgain, settled, 'a second settlement is a no-op');
  assert.equal(settleArenaChallenge(settled, 'no-such-challenge', { won: true, spectacle: 1 }), settled);
}],
  ['a legacy campaign without a living world steps safely', () => {
  const legacy = fixture();
  delete legacy.livingWorld;
  const stepped = stepLivingWorld(legacy, makeDeps('magistrate'));
  assert.ok(stepped.livingWorld);
  assert.equal(ensureLivingWorld(stepped).version, 1);
  assert.equal(createEmptyLivingWorld().seq, 0);
  // Nothing to answer: the resolver refuses without a throw.
  const result = respondToWorldDispatch(legacy, 'wd_1_1_tribute_demand', 'pay', makeDeps());
  assert.equal(result.ok, false);
  assert.equal(result.state, legacy);
}],
  ['Wave 99 — an extortion cycle stamp survives applyWorldEffects', () => {
  const seed = fixture();
  const prepared = fixture({
    ethicalScore: 50,
    characterStats: { ...seed.characterStats, charisma: 10, cunning: 10 },
    civicSkills: { ...seed.civicSkills, persuasion: 5 },
  });
  const extorted = interactWithCitizen(prepared, 'ag1', 'extort');
  assert.equal(extorted.success, true, extorted.summary);
  const stamped = extorted.state.autonomousAgents.find((a) => a.id === 'ag1')!;
  const stamp = stamped.relationship.lastCoercedCycle;
  const affinity = stamped.relationship.affinity;
  assert.equal(stamp, extorted.state.cycle);
  const afterEffect = applyWorldEffects(extorted.state, { agent: { agentId: 'ag1', affinity: -12 } }, makeDeps('hegemon'), 'wave99');
  const agent = afterEffect.autonomousAgents.find((a) => a.id === 'ag1')!;
  assert.equal(agent.relationship.lastCoercedCycle, stamp, 'applyAgentEffect must not drop the stamp');
  assert.equal(agent.relationship.affinity, affinity - 12, 'the delta still applies');
  const second = interactWithCitizen(afterEffect, 'ag1', 'extort');
  assert.equal(second.success, false, 'second extortion in the same cycle is still refused');
  assert.match(second.summary, /already been preyed on this cycle/);
}],
];
















test('livingWorldModel.test.ts — 17 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'livingWorldModel.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
