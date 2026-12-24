// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ensureLivingWorld,
  respondToWorldDispatch,
  settleArenaChallenge,
  worldPairKey,
  worldResponseAvailability,
  type LivingWorldDeps,
} from './livingWorld/model';
import {
  CHARACTER_DISPATCH_LOGIC,
  planCharacterDispatch,
  seedCharacterBonds,
} from './livingWorld/characterAgency';
import { stepLivingWorld } from './livingWorld/step';
import { archetypeForAgent } from './npcDisposition';
import { createInitialCampaign } from './strategyEngine';
import { challengeStakeEffect } from './championCourt';
import type {
  AutonomousAgent,
  CampaignState,
  ProgressionStage,
  WorldDispatch,
} from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function makeDeps(stage: ProgressionStage): LivingWorldDeps {
  return {
    stage,
    createStandingMission: () => null,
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

/** A quiet world (no nation can speak) with the four named citizens. */
function campaign(overrides: Partial<CampaignState> = {}): CampaignState {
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
    nations: base.nations.map((nation) => ({
      ...nation,
      stance: 'neutral',
      stability: 40,
      garrisonPower: 2,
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

function staged(source: CampaignState, dispatch: WorldDispatch): CampaignState {
  const state = ensureLivingWorld(source);
  return {
    ...source,
    livingWorld: {
      ...state,
      seq: Math.max(state.seq, dispatch.seq),
      dispatches: [...state.dispatches, dispatch],
    },
  };
}

/** One pending scandal silences C3 (so C2/C6 become reachable in fixtures). */
function blockScandals(source: CampaignState): CampaignState {
  const state = ensureLivingWorld(source);
  const stub: WorldDispatch = {
    id: 'scandal_stub_1',
    cycle: source.cycle,
    expiresCycle: source.cycle + 2,
    seq: state.seq + 1,
    source: 'character',
    kind: 'npc_scandal',
    actorId: 'scandal_actor',
    actorName: 'A Gossip',
    title: 'A scandal, already before the throne',
    body: '',
    participants: [],
    responses: [
      { id: 'expose', label: 'Expose', hint: '', requiresDinarii: 0, effects: {}, outcomeText: 'ok' },
      { id: 'suppress', label: 'Suppress', hint: '', requiresDinarii: 0, effects: {}, outcomeText: 'no' },
    ],
    status: 'pending',
    chosenResponseId: null,
    resolvedCycle: null,
    consequenceNote: null,
    chainId: null,
    linkedMissionId: null,
    linkedRouteIds: [],
    seed: 1,
    payload: { agentId: 'scandal_actor', targetId: 'scandal_target', severity: 30 },
  };
  return {
    ...source,
    livingWorld: {
      ...state,
      seq: Math.max(state.seq, stub.seq),
      dispatches: [...state.dispatches, stub],
    },
  };
}

/** Petition stubs that block C1 for every agent (so C2/C6 become reachable). */
function blockPetitions(source: CampaignState): CampaignState {
  const dispatches = source.autonomousAgents.map(
    (agent, index): WorldDispatch => ({
      id: `petition_stub_${index}`,
      cycle: source.cycle,
      expiresCycle: source.cycle + 2,
      seq: index + 1,
      source: 'character',
      kind: 'npc_petition',
      actorId: agent.id,
      actorName: agent.name,
      title: 'A petition, already answered',
      body: '',
      participants: [],
      responses: [
        { id: 'grant', label: 'Grant', hint: '', requiresDinarii: 0, effects: {}, outcomeText: 'ok' },
        { id: 'refuse', label: 'Refuse', hint: '', requiresDinarii: 0, effects: {}, outcomeText: 'no' },
      ],
      status: 'pending',
      chosenResponseId: null,
      resolvedCycle: null,
      consequenceNote: null,
      chainId: null,
      linkedMissionId: null,
      linkedRouteIds: [],
      seed: index + 1,
      payload: {
        agentId: agent.id,
        petitionKind: 'stipend',
        amountDinarii: 60,
        targetId: null,
      },
    })
  );
  return {
    ...source,
    livingWorld: {
      ...ensureLivingWorld(source),
      seq: Math.max(ensureLivingWorld(source).seq, dispatches.length),
      dispatches: [...ensureLivingWorld(source).dispatches, ...dispatches],
    },
  };
}

/** Contented citizens: C2's "affinity < 30 || loyalty < 60" cannot fire. */
function contented(source: CampaignState): CampaignState {
  return {
    ...source,
    autonomousAgents: source.autonomousAgents.map((agent) => ({
      ...agent,
      loyalty: 70,
      combatXp: agent.id === 'ag1' ? 40 : 0,
      relationship: { ...agent.relationship, affinity: 60 },
    })),
    arenaRecord: { ...source.arenaRecord!, crowdFervor: 70 },
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['W-3: characters may petition at citizen; the arena waits for magistrate', () => {
  const quiet = campaign();
  assert.equal(planCharacterDispatch({ campaign: quiet, seq: 1, stage: 'vetting' }), null);

  const petition = planCharacterDispatch({ campaign: quiet, seq: 1, stage: 'citizen' });
  assert.ok(petition);
  assert.equal(petition.kind, 'npc_petition');
  assert.equal(petition.source, 'character');
  assert.equal(petition.responses.length, 3);
  assert.deepEqual(
    petition.responses.map((response) => response.id),
    ['grant', 'refuse', 'exploit']
  );
  assert.ok(petition.participants.some((entry) => entry.kind === 'agent'));
  assert.ok(petition.participants.some((entry) => entry.role === 'actor'));

  // Determinism.
  assert.deepEqual(planCharacterDispatch({ campaign: quiet, seq: 1, stage: 'citizen' }), petition);

  // No agents, no character dispatch.
  assert.equal(
    planCharacterDispatch({ campaign: campaign({ autonomousAgents: [] }), seq: 1, stage: 'citizen' }),
    null
  );

  // C6 stays dark at citizen even with a roaring crowd and no rivalries.
  const roaring = contented(blockPetitions(campaign({ autonomousAgents: [] })));
  assert.equal(
    planCharacterDispatch({ campaign: roaring, seq: 9, stage: 'citizen' }),
    null
  );
  const atMagistrate = planCharacterDispatch({ campaign: roaring, seq: 9, stage: 'magistrate' });
  assert.ok(atMagistrate);
  assert.equal(atMagistrate.kind, 'arena_challenge');
}],
  ['C1 draws its petition kind from the agent archetype', () => {
  const expected: Record<string, string> = {
    sycophant: 'stipend',
    reformist: 'patronage',
    clerk: 'patronage',
    denouncer: 'denounce',
    grieving_parent: 'mercy',
  };
  const seen = new Set<string>();
  for (let index = 0; index < 60; index += 1) {
    const agent = makeAgent(`citizen_${index}`, `Citizen ${index}`);
    const dispatch = planCharacterDispatch({
      campaign: campaign({ autonomousAgents: [agent] }),
      seq: 1,
      stage: 'citizen',
    });
    assert.ok(dispatch && dispatch.kind === 'npc_petition');
    const archetype = archetypeForAgent(agent);
    const mapped = expected[archetype.id] ?? 'stipend';
    assert.equal(dispatch.payload.petitionKind, mapped, `archetype ${archetype.id}`);
    assert.equal(dispatch.payload.agentId, agent.id);
    seen.add(archetype.id);
  }
  for (const archetype of ['sycophant', 'clerk', 'denouncer', 'grieving_parent', 'reformist']) {
    assert.ok(seen.has(archetype), `covered ${archetype}`);
  }

  // A denunciation names a real rival in a court that has one.
  const denouncer = Array.from({ length: 60 }, (_, index) => `citizen_${index}`).find(
    (id) => archetypeForAgent(makeAgent(id, id)).id === 'denouncer'
  );
  assert.ok(denouncer);
  const withRival = planCharacterDispatch({
    campaign: campaign({
      autonomousAgents: [makeAgent(denouncer, 'Livia'), makeAgent('rival_1', 'Rivalus')],
    }),
    seq: 1,
    stage: 'citizen',
  });
  assert.ok(withRival && withRival.kind === 'npc_petition');
  assert.ok(withRival.participants.some((entry) => entry.role === 'third_party'));
}],
  ['C1 affordability gates the grant and each answer moves what the guide says', () => {
  const campaignWith = campaign();
  const dispatch = planCharacterDispatch({ campaign: campaignWith, seq: 1, stage: 'citizen' });
  assert.ok(dispatch && dispatch.kind === 'npc_petition');
  const amount = dispatch.payload.amountDinarii;
  assert.ok(amount >= 60 && amount <= 140);
  const agentId = dispatch.payload.agentId;

  const poor = { ...campaignWith, dinarii: 5 };
  const blocked = worldResponseAvailability(
    staged(poor, dispatch),
    dispatch,
    'grant'
  );
  assert.equal(blocked.available, false);
  const refused = respondToWorldDispatch(
    staged(poor, dispatch),
    dispatch.id,
    'grant',
    makeDeps('citizen')
  );
  assert.equal(refused.ok, false);
  assert.deepEqual(refused.state, staged(poor, dispatch));

  const grant = respondToWorldDispatch(
    staged(campaignWith, dispatch),
    dispatch.id,
    'grant',
    makeDeps('citizen')
  );
  assert.equal(grant.ok, true);
  assert.equal(grant.state.dinarii, 500 - amount);
  const agent = grant.state.autonomousAgents.find((entry) => entry.id === agentId);
  assert.equal(agent?.loyalty, 65, 'loyalty +10');
  assert.equal(agent?.relationship.affinity, 38, 'affinity +18');
  assert.equal(grant.state.ethicalScore, campaignWith.ethicalScore + 4);

  const refuse = respondToWorldDispatch(
    staged(campaignWith, dispatch),
    dispatch.id,
    'refuse',
    makeDeps('citizen')
  );
  assert.equal(refuse.ok, true);
  const refusedAgent = refuse.state.autonomousAgents.find((entry) => entry.id === agentId);
  assert.equal(refusedAgent?.loyalty, 47);
  assert.equal(refusedAgent?.relationship.affinity, 8);
  assert.equal(refusedAgent?.psyche, 97);

  const exploit = respondToWorldDispatch(
    staged(campaignWith, dispatch),
    dispatch.id,
    'exploit',
    makeDeps('citizen')
  );
  assert.equal(exploit.ok, true);
  const exploited = exploit.state.autonomousAgents.find((entry) => entry.id === agentId);
  assert.equal(exploited?.relationship.affinity, 0);
  assert.equal(exploit.state.dominance, campaignWith.dominance + 2);
  assert.equal(exploit.state.alignment.shadow, campaignWith.alignment.shadow + 4);
}],
  ['C1 does not pester the same citizen for three cycles', () => {
  const one = campaign({ autonomousAgents: [makeAgent('ag1', 'Aulus Blandus')] });
  const dispatch = planCharacterDispatch({ campaign: one, seq: 1, stage: 'citizen' });
  assert.ok(dispatch);
  const resolved = respondToWorldDispatch(
    staged(one, dispatch),
    dispatch.id,
    'grant',
    makeDeps('citizen')
  );
  assert.equal(resolved.ok, true);
  assert.equal(
    planCharacterDispatch({ campaign: resolved.state, seq: 2, stage: 'citizen' }),
    null,
    'the cooldown quiets the citizen'
  );
  assert.ok(
    planCharacterDispatch({
      campaign: { ...resolved.state, cycle: resolved.state.cycle + 3 },
      seq: 3,
      stage: 'citizen',
    }),
    'the cooldown expires'
  );
}],
  ['C3 is citizen-gated, needs two living agents and a restless pair', () => {
  const one = campaign({ autonomousAgents: [makeAgent('ag1', 'Aulus Blandus')] });
  assert.equal(planCharacterDispatch({ campaign: one, seq: 1, stage: 'vetting' }), null);
  assert.equal(
    planCharacterDispatch({ campaign: blockPetitions(one), seq: 1, stage: 'citizen' }),
    null,
    'one citizen cannot feud with a rival who does not exist'
  );

  // Contented citizens have no shame worth selling.
  const contentedWorld = contented(blockPetitions(campaign()));
  assert.notEqual(
    planCharacterDispatch({ campaign: contentedWorld, seq: 12, stage: 'citizen' })?.kind,
    'npc_scandal'
  );

  const world = blockPetitions(campaign());
  const scandal = planCharacterDispatch({ campaign: world, seq: 12, stage: 'citizen' });
  assert.ok(scandal, 'an ambitious citizen brings a scandal');
  assert.equal(scandal.kind, 'npc_scandal');
  assert.equal(scandal.source, 'character');
  assert.equal(scandal.status, 'pending');
  assert.equal(scandal.expiresCycle, world.cycle + 2);
  assert.equal(scandal.responses.length, 3);
  assert.deepEqual(
    scandal.responses.map((response) => response.id),
    ['expose', 'blackmail', 'suppress']
  );
  assert.ok(['expose', 'blackmail', 'suppress'].every((id) =>
    scandal.responses.some((response) => response.id === id)
  ));

  // Determinism: the same world and sequence produce the same dispatch.
  assert.deepEqual(
    planCharacterDispatch({ campaign: world, seq: 12, stage: 'citizen' }),
    scandal
  );
}],
  ['C3 names two distinct living citizens and a 20–60 severity', () => {
  const ids = new Set(campaign().autonomousAgents.map((agent) => agent.id));
  for (let cycle = 5; cycle < 15; cycle += 1) {
    for (let seq = 1; seq <= 8; seq += 1) {
      const world = blockPetitions(campaign({ cycle }));
      const scandal = planCharacterDispatch({ campaign: world, seq, stage: 'citizen' });
      assert.ok(scandal && scandal.kind === 'npc_scandal', `cycle ${cycle} seq ${seq}`);
      const { agentId, targetId, severity } = scandal.payload;
      assert.notEqual(agentId, targetId, 'two distinct citizens');
      assert.ok(ids.has(agentId));
      assert.ok(targetId !== null && ids.has(targetId));
      assert.ok(severity >= 20 && severity <= 60, `severity ${severity}`);
      assert.ok(Number.isInteger(severity));
      assert.equal(scandal.actorId, agentId);
      assert.ok(
        scandal.participants.some((entry) => entry.id === agentId && entry.role === 'actor')
      );
      assert.ok(
        scandal.participants.some((entry) => entry.id === targetId && entry.role === 'target')
      );

      // The accuser is the ambitious/cruel one (Wave 2 §3).
      const actor = world.autonomousAgents.find((agent) => agent.id === agentId);
      assert.ok(actor);
      const { disposition } = archetypeForAgent(actor);
      assert.ok(
        disposition.ambition >= 60 || disposition.cruelty >= 60,
        `${actor.id} is not the scandalous type`
      );
    }
  }
}],
  ['C3 expose, blackmail and suppress apply the documented deltas exactly once', () => {
  const world = blockPetitions(campaign());
  const scandal = planCharacterDispatch({ campaign: world, seq: 14, stage: 'citizen' });
  assert.ok(scandal && scandal.kind === 'npc_scandal');
  const { agentId, targetId } = scandal.payload;
  assert.ok(targetId);
  const stagedWorld = staged(world, scandal);
  const agentBefore = world.autonomousAgents.find((agent) => agent.id === agentId)!;
  const targetBefore = world.autonomousAgents.find((agent) => agent.id === targetId)!;
  const bondBefore =
    ensureLivingWorld(stagedWorld).bonds.find(
      (bond) => bond.pairKey === worldPairKey(agentId, targetId)
    )?.value ?? 0;

  const expose = respondToWorldDispatch(
    stagedWorld,
    scandal.id,
    'expose',
    makeDeps('citizen')
  );
  assert.equal(expose.ok, true);
  assert.equal(expose.state.oppositionPower, clamp(world.oppositionPower + 4));
  assert.equal(expose.state.ethicalScore, clamp(world.ethicalScore + 2, -100, 100));
  assert.equal(
    expose.state.autonomousAgents.find((agent) => agent.id === targetId)?.loyalty,
    clamp(targetBefore.loyalty - 12)
  );
  assert.equal(
    expose.state.autonomousAgents.find((agent) => agent.id === agentId)?.loyalty,
    agentBefore.loyalty,
    'the accuser is not diminished'
  );
  assert.equal(
    ensureLivingWorld(expose.state).bonds.find(
      (bond) => bond.pairKey === worldPairKey(agentId, targetId)
    )?.value,
    clamp(bondBefore - 10, -100, 100)
  );

  const again = respondToWorldDispatch(
    expose.state,
    scandal.id,
    'expose',
    makeDeps('citizen')
  );
  assert.equal(again.ok, false);
  assert.deepEqual(again.state, expose.state, 'a second answer changes nothing');

  const blackmail = respondToWorldDispatch(
    stagedWorld,
    scandal.id,
    'blackmail',
    makeDeps('citizen')
  );
  assert.equal(blackmail.ok, true);
  assert.equal(blackmail.state.dinarii, world.dinarii + 80);
  assert.equal(blackmail.state.alignment.shadow, world.alignment.shadow + 4);
  assert.equal(blackmail.state.imperialSuspicion, clamp(world.imperialSuspicion + 3));
  assert.equal(
    blackmail.state.autonomousAgents.find((agent) => agent.id === targetId)?.loyalty,
    clamp(targetBefore.loyalty - 8)
  );

  const suppress = respondToWorldDispatch(
    stagedWorld,
    scandal.id,
    'suppress',
    makeDeps('citizen')
  );
  assert.equal(suppress.ok, true);
  assert.equal(
    suppress.state.autonomousAgents.find((agent) => agent.id === targetId)?.loyalty,
    clamp(targetBefore.loyalty + 10)
  );
  assert.equal(
    ensureLivingWorld(suppress.state).bonds.find(
      (bond) => bond.pairKey === worldPairKey(agentId, targetId)
    )?.value,
    clamp(bondBefore + 8, -100, 100)
  );
  assert.equal(suppress.state.ethicalScore, clamp(world.ethicalScore - 2, -100, 100));
  assert.equal(suppress.state.oppositionPower, clamp(world.oppositionPower + 2));
  assert.equal(suppress.state.dinarii, world.dinarii, 'suppression is free');
}],
  ['C3 fails cleanly and lapses safely when a participant disappears', () => {
  const world = blockPetitions(campaign());
  const scandal = planCharacterDispatch({ campaign: world, seq: 16, stage: 'citizen' });
  assert.ok(scandal && scandal.kind === 'npc_scandal');
  const { agentId, targetId } = scandal.payload;
  assert.ok(targetId);

  // The subject vanishes before the throne answers: the order finds nothing.
  const orphaned: CampaignState = {
    ...world,
    autonomousAgents: world.autonomousAgents.filter((agent) => agent.id !== targetId),
  };
  const answered = respondToWorldDispatch(
    staged(orphaned, scandal),
    scandal.id,
    'expose',
    makeDeps('citizen')
  );
  assert.equal(answered.ok, true);
  const answeredHistory = ensureLivingWorld(answered.state).history[0];
  assert.match(String(answeredHistory.consequenceNote), /found nothing to act on/);
  assert.equal(answered.state.oppositionPower, clamp(world.oppositionPower + 4));

  // A lapse with both names alive moves both loyalties by −2, never the purse.
  const expired: WorldDispatch = { ...scandal, expiresCycle: world.cycle };
  const stepped = stepLivingWorld(staged(world, expired), makeDeps('citizen'));
  const lapsed = ensureLivingWorld(stepped).history.find(
    (dispatch) => dispatch.id === scandal.id
  );
  assert.equal(lapsed?.status, 'lapsed');
  assert.equal(stepped.dinarii, world.dinarii);
  assert.equal(
    stepped.autonomousAgents.find((agent) => agent.id === agentId)?.loyalty,
    clamp(world.autonomousAgents.find((agent) => agent.id === agentId)!.loyalty - 2)
  );
  assert.equal(
    stepped.autonomousAgents.find((agent) => agent.id === targetId)?.loyalty,
    clamp(world.autonomousAgents.find((agent) => agent.id === targetId)!.loyalty - 2)
  );

  // The subject vanishes before the lapse: no throw, the survivor still pays.
  const orphanedLapse = stepLivingWorld(
    staged(orphaned, { ...scandal, expiresCycle: world.cycle }),
    makeDeps('citizen')
  );
  const orphanedLapsed = ensureLivingWorld(orphanedLapse).history.find(
    (dispatch) => dispatch.id === scandal.id
  );
  assert.equal(orphanedLapsed?.status, 'lapsed');
  assert.equal(
    orphanedLapse.autonomousAgents.find((agent) => agent.id === agentId)?.loyalty,
    clamp(world.autonomousAgents.find((agent) => agent.id === agentId)!.loyalty - 2)
  );
  assert.equal(orphanedLapse.dinarii, world.dinarii);
}],
  ['C2 seeding is deterministic, idempotent and hostile by construction', () => {
  const seeded = seedCharacterBonds(campaign());
  const bonds = ensureLivingWorld(seeded).bonds;
  assert.ok(bonds.length >= 2 && bonds.length <= 3, `${bonds.length} seeded bonds`);
  assert.deepEqual(seedCharacterBonds(seeded), seeded, 'second seeding is a no-op');
  assert.deepEqual(
    ensureLivingWorld(seedCharacterBonds(campaign())).bonds,
    bonds,
    'deterministic'
  );
  for (const bond of bonds) {
    const [aId, bId] = bond.pairKey.split('|');
    assert.ok(aId && bId && aId < bId, 'canonical pair key');
    assert.ok(bond.value <= -25 && bond.value >= -54, `value ${bond.value}`);
  }
  // No agents, no bonds.
  assert.deepEqual(ensureLivingWorld(seedCharacterBonds(campaign({ autonomousAgents: [] }))).bonds, []);
}],
  ['W-9: back_a shifts both citizens and poisons the bond by exactly 15', () => {
  const world = blockScandals(blockPetitions(seedCharacterBonds(campaign())));
  const rivalry = planCharacterDispatch({ campaign: world, seq: 10, stage: 'citizen' });
  assert.ok(rivalry, 'a feud is planned');
  assert.equal(rivalry.kind, 'npc_rivalry');
  assert.equal(rivalry.responses.length, 4);
  const { aId, bId } = rivalry.payload;
  const bondBefore = ensureLivingWorld(world).bonds.find(
    (bond) => bond.pairKey === worldPairKey(aId, bId)
  );
  assert.ok(bondBefore && bondBefore.value <= -20);

  const result = respondToWorldDispatch(
    staged(world, rivalry),
    rivalry.id,
    'back_a',
    makeDeps('citizen')
  );
  assert.equal(result.ok, true);
  const a = result.state.autonomousAgents.find((agent) => agent.id === aId);
  const b = result.state.autonomousAgents.find((agent) => agent.id === bId);
  const before = (id: string) => world.autonomousAgents.find((agent) => agent.id === id)!;
  assert.equal(a?.loyalty, before(aId).loyalty + 10);
  assert.equal(a?.relationship.affinity, before(aId).relationship.affinity + 8);
  assert.equal(b?.loyalty, before(bId).loyalty - 12);
  assert.equal(b?.psyche, 96);
  assert.equal(
    ensureLivingWorld(result.state).bonds.find((bond) => bond.pairKey === worldPairKey(aId, bId))
      ?.value,
    bondBefore.value - 15
  );

  const mediate = respondToWorldDispatch(
    staged(world, rivalry),
    rivalry.id,
    'mediate',
    makeDeps('citizen')
  );
  assert.equal(mediate.ok, true);
  assert.equal(mediate.state.dinarii, world.dinarii - 50);
  assert.equal(
    ensureLivingWorld(mediate.state).bonds.find((bond) => bond.pairKey === worldPairKey(aId, bId))
      ?.value,
    bondBefore.value + 10
  );
  assert.equal(
    mediate.state.autonomousAgents.find((agent) => agent.id === aId)?.loyalty,
    before(aId).loyalty + 4
  );
  assert.equal(mediate.state.ethicalScore, world.ethicalScore + 3);
}],
  ['W-9/W-8: a vanished agent lapses the dispatch without a throw', () => {
  const world = blockScandals(blockPetitions(seedCharacterBonds(campaign())));
  const rivalry = planCharacterDispatch({ campaign: world, seq: 10, stage: 'citizen' });
  assert.ok(rivalry && rivalry.kind === 'npc_rivalry');
  const { aId, bId } = rivalry.payload;
  const orphaned: CampaignState = {
    ...world,
    autonomousAgents: world.autonomousAgents.filter((agent) => agent.id !== bId),
    livingWorld: {
      ...ensureLivingWorld(world),
      dispatches: [
        { ...rivalry, expiresCycle: world.cycle },
      ],
    },
  };
  const stepped = stepLivingWorld(orphaned, makeDeps('citizen'));
  const state = ensureLivingWorld(stepped);
  assert.equal(state.dispatches.some((dispatch) => dispatch.id === rivalry.id), false);
  assert.equal(state.history[0].id, rivalry.id);
  assert.equal(state.history[0].status, 'lapsed');
  const bond = state.bonds.find((entry) => entry.pairKey === worldPairKey(aId, bId));
  const bondBefore = ensureLivingWorld(world).bonds.find(
    (entry) => entry.pairKey === worldPairKey(aId, bId)
  );
  assert.ok(bondBefore);
  assert.equal(bond?.value, bondBefore.value - 8, 'the lapse still sours the bond once');
}],
  ['W-8: C6 accept returns exactly one launch, settles once and expires to the refuse tier', () => {
  const world = contented(blockPetitions(campaign()));
  const challenge = planCharacterDispatch({ campaign: world, seq: 20, stage: 'magistrate' });
  assert.ok(challenge && challenge.kind === 'arena_challenge');
  assert.equal(challenge.responses.length, 3);
  assert.deepEqual(
    challenge.responses.map((response) => response.id),
    ['accept', 'appoint_champion', 'refuse']
  );
  assert.ok(['beast_venatio', 'slave_ludus', 'child_ludus', 'spouse_arena'].includes(challenge.payload.category));
  const expectedTarget =
    challenge.payload.category === 'beast_venatio' || challenge.payload.category === 'slave_ludus'
      ? 'player'
      : challenge.payload.category === 'child_ludus'
        ? 'heir'
        : 'spouse';
  assert.equal(challenge.payload.target, expectedTarget);
  assert.equal(challenge.payload.challengerAgentId, 'ag1', 'the most seasoned champion');

  const accepted = respondToWorldDispatch(
    staged(world, challenge),
    challenge.id,
    'accept',
    makeDeps('magistrate')
  );
  assert.equal(accepted.ok, true);
  assert.ok(accepted.launch);
  assert.equal(accepted.launch?.challengeId, challenge.id);
  assert.equal(accepted.launch?.category, challenge.payload.category);
  assert.equal(accepted.launch?.challengerName, 'Aulus Blandus');
  const live = ensureLivingWorld(accepted.state).dispatches.find(
    (dispatch) => dispatch.id === challenge.id
  );
  assert.equal(live?.status, 'accepted');
  assert.equal(live?.resolvedCycle, null);
  assert.equal(accepted.state.tradeRoutes.length, world.tradeRoutes.length, 'no side effects yet');

  const settled = settleArenaChallenge(accepted.state, challenge.id, { won: true, spectacle: 80 });
  const settledAgain = settleArenaChallenge(settled, challenge.id, { won: true, spectacle: 80 });
  const stake = challengeStakeEffect(challenge.payload.stakes, true);
  assert.equal(settledAgain, settled, 'settlement is a no-op the second time');
  assert.equal(settled.dominance, allowed(accepted.state.dominance + 2 + stake.dominance));
  assert.equal(settled.arenaRecord?.crowdFervor, 76 + stake.fervor);
  assert.equal(
    settled.autonomousAgents.find((agent) => agent.id === 'ag1')?.loyalty,
    76
  );
  assert.equal(ensureLivingWorld(settled).history[0].status, 'resolved');

  // An accepted challenge that is left on the sand pays the refuse tier once.
  const expired = stepLivingWorld(
    { ...accepted.state, cycle: accepted.state.cycle + 2 },
    makeDeps('magistrate')
  );
  assert.equal(
    ensureLivingWorld(expired).history.some(
      (dispatch) => dispatch.id === challenge.id && dispatch.status === 'lapsed'
    ),
    true
  );
  assert.equal(expired.arenaRecord?.crowdFervor, 60, 'fervor −10 from the accepted state');
  const lapsedState = ensureLivingWorld(expired);
  const afterSecondStep = stepLivingWorld(expired, makeDeps('magistrate'));
  assert.equal(
    ensureLivingWorld(afterSecondStep).relations.length,
    lapsedState.relations.length,
    'the penalty is not replayed'
  );
}],
  ['C6 refuse and appoint_champion are priced and applied', () => {
  const world = contented(blockPetitions(campaign()));
  const challenge = planCharacterDispatch({ campaign: world, seq: 20, stage: 'magistrate' });
  assert.ok(challenge && challenge.kind === 'arena_challenge');

  const refused = respondToWorldDispatch(
    staged(world, challenge),
    challenge.id,
    'refuse',
    makeDeps('magistrate')
  );
  assert.equal(refused.ok, true);
  assert.equal(refused.state.arenaRecord?.crowdFervor, 60, 'fervor −10');
  assert.equal(refused.state.imperialSuspicion, world.imperialSuspicion + 4);
  assert.equal(refused.state.dominance, world.dominance - 2);
  assert.equal(ensureLivingWorld(refused.state).dispatches.length, world.livingWorld!.dispatches.length);

  const poor = { ...world, dinarii: 10 };
  assert.equal(
    worldResponseAvailability(staged(poor, challenge), challenge, 'appoint_champion').available,
    false
  );
  const appoint = respondToWorldDispatch(
    staged(world, challenge),
    challenge.id,
    'appoint_champion',
    makeDeps('magistrate')
  );
  assert.equal(appoint.ok, true);
  assert.equal(appoint.state.dinarii, world.dinarii - 80 + 60);
  assert.equal(appoint.state.arenaRecord?.crowdFervor, 65);
  assert.equal(appoint.state.dominance, world.dominance + 1);
  assert.equal(appoint.launch, undefined, 'appointing a champion launches nothing');
}],
  ['the character lapse templates cover every kind and pay no free win', () => {
  assert.equal(CHARACTER_DISPATCH_LOGIC.npc_petition.agent?.loyalty, -3);
  assert.deepEqual(
    CHARACTER_DISPATCH_LOGIC.npc_scandal.agents?.map((agent) => agent.loyalty),
    [-2, -2]
  );
  assert.equal(CHARACTER_DISPATCH_LOGIC.npc_scandal.player?.dinarii, undefined);
  assert.equal(CHARACTER_DISPATCH_LOGIC.npc_rivalry.bond?.delta, -8);
  assert.equal(CHARACTER_DISPATCH_LOGIC.arena_challenge.arena?.crowdFervor, -10);
  assert.equal(CHARACTER_DISPATCH_LOGIC.arena_challenge.player?.imperialSuspicion, 4);
}],
];




// ---------------------------------------------------------------------------
// C3 — npc_scandal
// ---------------------------------------------------------------------------











function allowed(value: number): number {
  return Math.min(100, Math.max(0, value));
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, value));
}

test('livingWorldCharacters.test.ts — 14 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'livingWorldCharacters.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
