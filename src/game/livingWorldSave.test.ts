// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeArenaRecord } from './arenaCircuitEngine';
import {
  activeWorldDispatches,
  characterBondValue,
  createEmptyLivingWorld,
  ensureLivingWorld,
  extraEffectsOf,
  nationRelationValue,
  normalizeLivingWorld,
  pendingWorldDispatchCount,
  respondToWorldDispatch,
  WORLD_PLAYER_ACTOR_ID,
  worldDispatchById,
  worldPairKey,
} from './livingWorld/model';
import { stepLivingWorld } from './livingWorld/step';
import type { LivingWorldDeps } from './livingWorld/model';
import { normalizeCampaign } from './saveSystem';
import { createInitialCampaign } from './strategyEngine';
import type { ArenaRecord, CampaignState, LivingWorldState } from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const EMPTY: LivingWorldState = {
  version: 1,
  seq: 0,
  dispatches: [],
  history: [],
  relations: [],
  bonds: [],
  lastStepCycle: 0,
};

/** A response menu entry; `extra` lets a case corrupt one field at a time. */
function option(id: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id,
    label: id,
    hint: '',
    requiresDinarii: 0,
    effects: {},
    outcomeText: id,
    ...extra,
  };
}

/** A structurally valid tribute demand; `overrides` corrupts it for a case. */
function rawDispatch(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 'wd_1_1_tribute_demand',
    cycle: 1,
    expiresCycle: 3,
    seq: 1,
    source: 'nation',
    actorId: 'n1',
    actorName: 'Nation One',
    title: 'Tribute',
    body: '',
    participants: [{ kind: 'nation', id: 'n1', name: 'Nation One', role: 'actor' }],
    responses: [option('pay'), option('refuse')],
    status: 'pending',
    chosenResponseId: null,
    resolvedCycle: null,
    consequenceNote: null,
    chainId: null,
    linkedMissionId: null,
    linkedRouteIds: [],
    seed: 1,
    kind: 'tribute_demand',
    payload: { nationId: 'n1', amountDinarii: 90 },
    ...overrides,
  };
}

/** Wrap raw dispatch records into a persistable container. */
function wrap(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: 1,
    seq: 0,
    dispatches: [],
    history: [],
    relations: [],
    bonds: [],
    lastStepCycle: 0,
    ...overrides,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['an absent or garbage living world reads as the empty container', () => {
  assert.deepEqual(createEmptyLivingWorld(), EMPTY);
  const garbage: unknown[] = [
    undefined,
    null,
    [],
    'garbage',
    42,
    true,
    { version: 1 },
    { dispatches: 'nope' },
    { dispatches: [null, 1, 'x'], history: 'nope', relations: {}, bonds: 7 },
  ];
  for (const value of garbage) {
    assert.deepEqual(normalizeLivingWorld(value), EMPTY, `normalized ${String(value)}`);
  }
  const campaign = createInitialCampaign(PROFILE);
  campaign.livingWorld = undefined;
  assert.deepEqual(ensureLivingWorld(campaign), EMPTY);
  assert.deepEqual(ensureLivingWorld({} as CampaignState), EMPTY);
}],
  ['createInitialCampaign seeds a pristine living world the save registry preserves', () => {
  const campaign = createInitialCampaign(PROFILE);
  assert.deepEqual(campaign.livingWorld, EMPTY);

  const normalized = normalizeCampaign(campaign);
  assert.deepEqual(normalized.livingWorld, EMPTY);
  assert.equal(Object.prototype.hasOwnProperty.call(normalized, 'livingWorld'), true);

  // A save written before the sprint: the registry row still backfills a
  // defined container, so canonical-key parity holds without touching the test.
  const legacy = { ...campaign } as Record<string, unknown>;
  delete legacy.livingWorld;
  const repaired = normalizeCampaign(legacy as unknown as CampaignState);
  assert.deepEqual(repaired.livingWorld, EMPTY);
  assert.deepEqual(Object.keys(repaired).sort(), Object.keys(normalized).sort());
}],
  ['version is forced to 1 and every counter is a clamped integer', () => {
  const state = normalizeLivingWorld({ version: 9, seq: -4.7, lastStepCycle: 'x' });
  assert.equal(state.version, 1);
  assert.equal(state.seq, 0);
  assert.equal(state.lastStepCycle, 0);

  const fractional = normalizeLivingWorld({ seq: 12.9, lastStepCycle: 3.4 });
  assert.equal(fractional.seq, 12);
  assert.equal(fractional.lastStepCycle, 3);

  const [dispatch] = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({
          cycle: 0,
          expiresCycle: 0,
          seq: -2,
          seed: -1,
          participants: 'x',
          linkedRouteIds: ['a', 'a', '', 3],
        }),
      ],
    })
  ).dispatches;
  assert.equal(dispatch.cycle, 1);
  assert.equal(dispatch.expiresCycle, 1);
  assert.equal(dispatch.seq, 0);
  assert.equal(dispatch.seed, 4294967295);
  assert.deepEqual(dispatch.participants, []);
  assert.deepEqual(dispatch.linkedRouteIds, ['a']);
}],
  ['unknown dispatch kinds, sources and statuses are dropped', () => {
  const state = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({ id: 'keep' }),
        rawDispatch({ id: 'unknown-kind', kind: 'alliance_offer' }),
        rawDispatch({ id: 'unknown-source', source: 'faction' }),
        rawDispatch({ id: 'unknown-status', status: 'exploded' }),
        rawDispatch({ id: 'one-response', responses: [option('pay')] }),
        rawDispatch({ id: 'no-responses', responses: 'none' }),
        'garbage',
        null,
        rawDispatch({ id: 'dupe', title: 'first' }),
        rawDispatch({ id: 'dupe', title: 'second' }),
      ],
    })
  );
  assert.deepEqual(
    state.dispatches.map((dispatch) => dispatch.id),
    ['keep', 'dupe']
  );
  assert.equal(state.dispatches[1].title, 'first');
}],
  ['responses stay within 2..4, ids are unique and chosen ids must exist', () => {
  const [six] = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({
          id: 'six',
          responses: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => option(id)),
        }),
      ],
    })
  ).dispatches;
  assert.deepEqual(
    six.responses.map((response) => response.id),
    ['a', 'b', 'c', 'd']
  );

  const [deduped] = normalizeLivingWorld(
    wrap({
      dispatches: [rawDispatch({ id: 'dedupe', responses: [option('a'), option('a'), option('b')] })],
    })
  ).dispatches;
  assert.deepEqual(
    deduped.responses.map((response) => response.id),
    ['a', 'b']
  );

  // Passing 2 responses but only 1 unique leaves no real choice.
  const collapsed = normalizeLivingWorld(
    wrap({ dispatches: [rawDispatch({ id: 'collapsed', responses: [option('a'), option('a')] })] })
  );
  assert.equal(collapsed.dispatches.length, 0);

  const [kept, dropped] = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({
          id: 'chosen-kept',
          responses: [option('pay'), option('refuse'), option('counter'), option('extra')],
          chosenResponseId: 'counter',
        }),
        rawDispatch({
          id: 'chosen-dropped',
          responses: [
            option('pay'),
            option('refuse'),
            option('counter'),
            option('fourth'),
            option('fifth'),
          ],
          chosenResponseId: 'fifth',
        }),
      ],
    })
  ).dispatches;
  assert.equal(kept.chosenResponseId, 'counter');
  assert.equal(dropped.chosenResponseId, null);

  const [costs] = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({
          id: 'costs',
          responses: [option('pay', { requiresDinarii: -20 }), option('refuse', { requiresDinarii: 999_999 })],
        }),
      ],
    })
  ).dispatches;
  assert.deepEqual(
    costs.responses.map((response) => response.requiresDinarii),
    [0, 100_000]
  );
}],
  ['kind-specific payloads are validated before a dispatch is kept', () => {
  const state = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({ id: 'tribute-ok' }),
        rawDispatch({ id: 'tribute-bad', payload: { amountDinarii: 10 } }),
        rawDispatch({
          id: 'raid-ok',
          kind: 'border_raid',
          payload: {
            nationId: 'n1',
            targetKind: 'power_plant',
            targetId: null,
            energyLoss: 120,
          },
        }),
        rawDispatch({
          id: 'raid-bad-kind',
          kind: 'border_raid',
          payload: { nationId: 'n1', targetKind: 'fortress' },
        }),
        rawDispatch({
          id: 'war-ok',
          kind: 'inter_nation_war',
          payload: { aggressorId: 'a', defenderId: 'b', warId: 'war_1' },
        }),
        rawDispatch({
          id: 'war-bad',
          kind: 'inter_nation_war',
          payload: { aggressorId: 'a', defenderId: 'b' },
        }),
        rawDispatch({
          id: 'petition-ok',
          kind: 'npc_petition',
          source: 'character',
          payload: { agentId: 'ag1', petitionKind: 'mercy', amountDinarii: 0, targetId: null },
        }),
        rawDispatch({
          id: 'petition-bad',
          kind: 'npc_petition',
          payload: { agentId: 'ag1', petitionKind: 'bribe' },
        }),
        rawDispatch({
          id: 'rivalry-ok',
          kind: 'npc_rivalry',
          source: 'character',
          payload: { aId: 'ag1', bId: 'ag2', ask: 'expose' },
        }),
        rawDispatch({
          id: 'rivalry-bad',
          kind: 'npc_rivalry',
          source: 'character',
          payload: { aId: 'ag1', bId: 'ag1', ask: 'expose' },
        }),
        rawDispatch({
          id: 'challenge-ok',
          kind: 'arena_challenge',
          source: 'character',
          payload: {
            challengerAgentId: null,
            challengerName: 'Champion',
            target: 'player',
            stakes: 'purse',
            category: 'beast_venatio',
          },
        }),
        rawDispatch({
          id: 'challenge-bad',
          kind: 'arena_challenge',
          source: 'character',
          payload: {
            challengerName: 'Champion',
            target: 'player',
            stakes: 'purse',
            category: 'naval_battle',
          },
        }),
      ],
    })
  );
  assert.deepEqual(
    state.dispatches.map((dispatch) => dispatch.id),
    ['tribute-ok', 'raid-ok', 'war-ok', 'petition-ok', 'rivalry-ok', 'challenge-ok']
  );

  const [raid] = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({
          id: 'raid-numbers',
          kind: 'border_raid',
          payload: {
            nationId: 'n1',
            targetKind: 'data_sanctuary',
            targetId: 9,
            energyLoss: Number.NaN,
          },
        }),
      ],
    })
  ).dispatches;
  assert.equal(raid.kind, 'border_raid');
  if (raid.kind === 'border_raid') {
    assert.equal(raid.payload.energyLoss, 0);
    assert.equal(raid.payload.targetId, null);
    assert.equal(raid.payload.targetKind, 'data_sanctuary');
  }
}],
  ['arrays are capped at their documented sizes, keeping the newest', () => {
  const dispatches = Array.from({ length: 12 }, (_, index) =>
    rawDispatch({
      id: `active-${index}`,
      cycle: index + 1,
      expiresCycle: index + 3,
      seq: index + 1,
    })
  );
  const activeState = normalizeLivingWorld(wrap({ dispatches }));
  assert.equal(activeState.dispatches.length, 8);
  assert.deepEqual(
    activeState.dispatches.map((dispatch) => dispatch.cycle),
    [5, 6, 7, 8, 9, 10, 11, 12]
  );

  const history = Array.from({ length: 25 }, (_, index) =>
    rawDispatch({
      id: `history-${index}`,
      cycle: index + 1,
      expiresCycle: index + 3,
      seq: index + 1,
      status: 'resolved',
      resolvedCycle: index + 1,
    })
  );
  const historyState = normalizeLivingWorld(wrap({ history }));
  assert.equal(historyState.history.length, 20);
  assert.deepEqual(
    historyState.history.map((dispatch) => dispatch.cycle),
    Array.from({ length: 20 }, (_, index) => index + 6)
  );

  const relations = Array.from({ length: 70 }, (_, index) => ({
    pairKey: `imperium|n${index}`,
    value: 0,
    casusBelli: null,
    atWarWith: null,
    warSinceCycle: null,
    lastEventCycle: 0,
  }));
  assert.equal(normalizeLivingWorld(wrap({ relations })).relations.length, 64);

  const bonds = Array.from({ length: 40 }, (_, index) => ({
    pairKey: `ag${index * 2}|ag${index * 2 + 1}`,
    value: 0,
    lastCycle: 0,
  }));
  assert.equal(normalizeLivingWorld(wrap({ bonds })).bonds.length, 32);
}],
  ['relations and bonds are canonical, de-duped and clamped', () => {
  const state = normalizeLivingWorld(
    wrap({
      relations: [
        {
          pairKey: 'n2|n1',
          value: 250,
          casusBelli: 'border_incident',
          atWarWith: 'n2',
          warSinceCycle: 0,
          lastEventCycle: -3,
        },
        { pairKey: 'n1|n2', value: -250, casusBelli: null },
        { pairKey: 'imperium|n3', value: Number.NaN },
        { pairKey: 'n4|n4', value: 10 },
        { pairKey: 'n5|n6|n7', value: 10 },
        { pairKey: 42, value: 10 },
        'garbage',
      ],
      bonds: [
        { pairKey: 'ag2|ag1', value: 400, lastCycle: -1 },
        { pairKey: 'ag1|ag2', value: -400, lastCycle: 1 },
        { pairKey: 'imperium|ag3', value: 5, lastCycle: 2 },
        { pairKey: 'ag4|ag4', value: 1, lastCycle: 0 },
      ],
    })
  );

  assert.deepEqual(
    state.relations.map((relation) => relation.pairKey),
    ['n1|n2', 'imperium|n3']
  );
  assert.equal(state.relations[0].value, 100);
  assert.equal(state.relations[0].casusBelli, 'border_incident');
  assert.equal(state.relations[0].atWarWith, 'n2');
  assert.equal(state.relations[0].warSinceCycle, null);
  assert.equal(state.relations[0].lastEventCycle, 0);
  assert.equal(state.relations[1].value, 0);

  assert.deepEqual(
    state.bonds.map((bond) => bond.pairKey),
    ['ag1|ag2', 'ag3|imperium']
  );
  assert.equal(state.bonds[0].value, 100);
  assert.equal(state.bonds[0].lastCycle, 0);
  assert.equal(state.bonds[1].value, 5);
}],
  ['normalization is idempotent and survives a JSON round-trip', () => {
  const effects = {
    player: {
      dinarii: -90,
      dominance: 999,
      ethicalScore: -1000,
      fortifiedCycles: 99_999,
    },
    nation: { nationId: 'n1', stance: 'hostile', stability: 500 },
    agent: { agentId: 'ag1', loyalty: -500 },
    arena: { crowdFervor: 300 },
    relation: {
      aId: 'n1',
      bId: 'n2',
      delta: -20,
      casusBelli: 'unpaid_tribute',
      declareWar: true,
    },
    bond: { aId: 'ag1', bId: 'ag2', delta: 4 },
    commands: [
      { kind: 'set_trade_route', nationId: 'n2', active: false },
      { kind: 'issue_standing_mission', nationId: 'n2' },
      { kind: 'launch_arena_bout', challengeId: 'wd_1', category: 'beast_venatio' },
      { kind: 'not_a_command' },
    ],
  };
  const raw = wrap({
    version: 7,
    seq: 3.7,
    lastStepCycle: 'later',
    dispatches: [
      rawDispatch({
        id: 'effects',
        cycle: 2,
        expiresCycle: 4,
        source: 'character',
        responses: [
          option('pay', { requiresDinarii: -5, effects }),
          option('refuse', { effects: { bogus: true, player: 'nope', commands: 'nope' } }),
        ],
      }),
      rawDispatch({ id: 'plain' }),
    ],
    history: [
      rawDispatch({ id: 'archived', status: 'resolved', resolvedCycle: 1, consequences: 'x' }),
    ],
    relations: [
      {
        pairKey: 'n2|n1',
        value: 40,
        casusBelli: null,
        atWarWith: null,
        warSinceCycle: null,
        lastEventCycle: 2,
      },
    ],
    bonds: [{ pairKey: 'ag2|ag1', value: -10, lastCycle: 2 }],
  });

  const once = normalizeLivingWorld(raw);
  assert.deepEqual(normalizeLivingWorld(once), once, 'second pass is a no-op');
  assert.deepEqual(JSON.parse(JSON.stringify(once)), once, 'JSON round-trip is stable');
  assert.deepEqual(normalizeLivingWorld(JSON.parse(JSON.stringify(raw))), once);

  const [dispatch] = once.dispatches;
  const [pay] = dispatch.responses;
  assert.equal(pay.requiresDinarii, 0);
  assert.equal(pay.effects.player?.dinarii, -90);
  assert.equal(pay.effects.player?.dominance, 100);
  assert.equal(pay.effects.player?.ethicalScore, -100);
  assert.equal(pay.effects.player?.fortifiedCycles, 1000);
  assert.equal(pay.effects.nation?.stability, 100);
  assert.equal(pay.effects.nation?.stance, 'hostile');
  assert.equal(pay.effects.agent?.loyalty, -100);
  assert.equal(pay.effects.arena?.crowdFervor, 100);
  assert.equal(pay.effects.relation?.declareWar, true);
  assert.equal(pay.effects.relation?.casusBelli, 'unpaid_tribute');
  assert.equal(pay.effects.bond?.delta, 4);
  assert.deepEqual(
    pay.effects.commands?.map((command) => command.kind),
    ['set_trade_route', 'issue_standing_mission', 'launch_arena_bout']
  );
  assert.deepEqual(dispatch.responses[1].effects, {});
}],
  ['repairing a living world never applies its stored effects', () => {
  const campaign = createInitialCampaign(PROFILE);
  campaign.livingWorld = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({
          id: 'should-not-pay',
          responses: [
            option('pay', {
              requiresDinarii: 90,
              effects: {
                player: { dinarii: -90 },
                relation: { aId: 'n1', bId: 'imperium', delta: 50, declareWar: true },
                commands: [
                  { kind: 'set_trade_route', nationId: 'n1', active: false },
                  { kind: 'issue_standing_mission', nationId: 'n1' },
                ],
              },
            }),
            option('refuse'),
          ],
        }),
      ],
    })
  );

  const dinarii = campaign.dinarii;
  const tradeRoutes = JSON.stringify(campaign.tradeRoutes);
  const nations = JSON.stringify(campaign.nations);
  const repaired = normalizeCampaign(campaign);

  assert.equal(repaired.dinarii, dinarii);
  assert.equal(JSON.stringify(repaired.tradeRoutes), tradeRoutes);
  assert.equal(JSON.stringify(repaired.nations), nations);
  assert.deepEqual(repaired.livingWorld?.relations, []);
  assert.equal(repaired.livingWorld?.dispatches.length, 1);
  assert.equal(repaired.livingWorld?.dispatches[0].status, 'pending');
}],
  ['selectors are pure, total and resolve pair values by canonical key', () => {
  const state = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({ id: 'pending-1', cycle: 4, expiresCycle: 6 }),
        rawDispatch({ id: 'accepted-1', status: 'accepted' }),
        rawDispatch({ id: 'resolved-1', status: 'resolved', resolvedCycle: 2 }),
        rawDispatch({ id: 'lapsed-1', status: 'lapsed' }),
      ],
      history: [rawDispatch({ id: 'history-1', status: 'resolved', resolvedCycle: 1 })],
      relations: [
        {
          pairKey: 'imperium|n1',
          value: 42,
          casusBelli: null,
          atWarWith: null,
          warSinceCycle: null,
          lastEventCycle: 2,
        },
      ],
      bonds: [{ pairKey: 'ag1|ag2', value: -30, lastCycle: 2 }],
    })
  );
  const campaign = { ...createInitialCampaign(PROFILE), livingWorld: state };

  assert.deepEqual(
    activeWorldDispatches(campaign).map((dispatch) => dispatch.id),
    ['pending-1', 'accepted-1']
  );
  assert.equal(pendingWorldDispatchCount(campaign), 1);
  assert.equal(worldDispatchById(campaign, 'accepted-1')?.id, 'accepted-1');
  assert.equal(worldDispatchById(campaign, 'history-1')?.id, 'history-1');
  assert.equal(worldDispatchById(campaign, 'missing'), null);

  assert.equal(nationRelationValue(state, 'n1', 'imperium'), 42);
  assert.equal(nationRelationValue(state, 'n2', 'n3'), 0);
  assert.equal(characterBondValue(state, 'ag2', 'ag1'), -30);
  assert.equal(characterBondValue(state, 'ag3', 'ag4'), 0);
  assert.equal(worldPairKey('z', 'a'), 'a|z');
  assert.equal(worldPairKey('a', 'a'), 'a|a');
  assert.equal(WORLD_PLAYER_ACTOR_ID, 'imperium');

  // A legacy campaign with no field at all still answers every selector.
  const legacy = createInitialCampaign(PROFILE);
  delete legacy.livingWorld;
  assert.deepEqual(activeWorldDispatches(legacy), []);
  assert.equal(pendingWorldDispatchCount(legacy), 0);
  assert.equal(worldDispatchById(legacy, 'anything'), null);
}],
  ['normalizeArenaRecord backfills arenaFame for legacy records and clamps it', () => {
  assert.equal(normalizeArenaRecord(undefined).arenaFame, 0);
  assert.equal(
    normalizeArenaRecord({
      tournamentsHeld: 1,
      tournamentsWon: 1,
      spectacleHigh: 50,
      crowdFervor: 40,
    } as ArenaRecord).arenaFame,
    0
  );
  assert.equal(
    normalizeArenaRecord({
      tournamentsHeld: 0,
      tournamentsWon: 0,
      spectacleHigh: 0,
      crowdFervor: 0,
      arenaFame: 250,
    } as ArenaRecord).arenaFame,
    100
  );
  assert.equal(
    normalizeArenaRecord({
      tournamentsHeld: 0,
      tournamentsWon: 0,
      spectacleHigh: 0,
      crowdFervor: 0,
      arenaFame: -5.9,
    } as ArenaRecord).arenaFame,
    0
  );
}],
  ['plural effect groups are stored, normalized and survive a JSON round-trip', () => {
  const extras = {
    agent: { agentId: 'ag1', loyalty: 4 },
    bond: { aId: 'ag1', bId: 'ag2', delta: -3 },
  };
  const dispatch = rawDispatch({
    responses: [
      option('back_a', {
        effects: {
          ...extras,
          agents: [
            { agentId: 'ag2', loyalty: -6 },
            { agentId: 'ag3', psyche: -2 },
            { agentId: '', loyalty: 9 },
          ],
          relations: [{ aId: 'n1', bId: 'imperium', delta: 5 }],
          bonds: [{ aId: 'ag2', bId: 'ag3', delta: -1 }],
          nations: [{ nationId: 'n1', stability: -2 }],
        },
      }),
      option('refuse'),
    ],
  });
  const state = normalizeLivingWorld(wrap({ dispatches: [dispatch] }));
  const [kept] = state.dispatches;
  const groups = extraEffectsOf(kept.responses[0].effects);
  assert.deepEqual(groups.agents, [
    { agentId: 'ag2', loyalty: -6 },
    { agentId: 'ag3', psyche: -2 },
  ]);
  assert.deepEqual(groups.relations, [{ aId: 'n1', bId: 'imperium', delta: 5 }]);
  assert.deepEqual(groups.bonds, [{ aId: 'ag2', bId: 'ag3', delta: -1 }]);
  assert.deepEqual(groups.nations, [{ nationId: 'n1', stability: -2 }]);
  // The groups are part of the persisted record, not a render-time invention.
  assert.deepEqual(JSON.parse(JSON.stringify(kept)), kept);
  assert.deepEqual(normalizeLivingWorld(JSON.parse(JSON.stringify(state))), state);
}],
  ['a resolved living world re-normalizes to itself (save → load is a no-op)', () => {
  const campaign = createInitialCampaign(PROFILE);
  campaign.cycle = 3;
  campaign.dinarii = 500;
  campaign.livingWorld = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({
          responses: [option('pay', { requiresDinarii: 90 }), option('refuse')],
        }),
      ],
    })
  );

  const result = respondToWorldDispatch(campaign, 'wd_1_1_tribute_demand', 'pay', DEPS);
  assert.equal(result.ok, true);
  assert.equal(result.state.dinarii, 410);

  const reloaded = normalizeCampaign(result.state);
  assert.deepEqual(reloaded.livingWorld, result.state.livingWorld);
  assert.deepEqual(JSON.parse(JSON.stringify(result.state.livingWorld)), result.state.livingWorld);
  assert.deepEqual(normalizeCampaign(reloaded).livingWorld, reloaded.livingWorld);
}],
  ['a corrupt stored effect cannot inject NaN through a resolve', () => {
  const campaign = createInitialCampaign(PROFILE);
  campaign.cycle = 2;
  campaign.dinarii = 500;
  campaign.livingWorld = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({
          responses: [
            option('pay', {
              requiresDinarii: Number.NaN,
              effects: {
                player: { dinarii: Number.NaN, dominance: Number.NaN },
                relation: { aId: 'n1', bId: 'imperium', delta: Number.NaN },
                arena: { crowdFervor: Number.NaN, streak: 'x' },
                commands: [{ kind: 'set_trade_route', nationId: 'n1', active: 'yes' }],
              },
            }),
            option('refuse'),
          ],
        }),
      ],
    })
  );
  const result = respondToWorldDispatch(campaign, 'wd_1_1_tribute_demand', 'pay', DEPS);
  assert.equal(result.ok, true);
  const state = ensureLivingWorld(result.state);
  assert.ok(Number.isFinite(result.state.dinarii));
  assert.ok(Number.isFinite(result.state.dominance));
  for (const relation of state.relations) assert.ok(Number.isFinite(relation.value));
  assert.ok(Number.isFinite(result.state.arenaRecord?.crowdFervor ?? 0));
  assert.equal(state.history.length, 1);

  // And the repaired save itself loads without a throw.
  assert.deepEqual(normalizeCampaign(result.state).livingWorld, state);
}],
  ['a legacy save steps into a seeded living world that then round-trips', () => {
  const legacy = createInitialCampaign(PROFILE);
  delete legacy.livingWorld;
  legacy.cycle = 6;
  legacy.autonomousAgents = [];
  const repaired = normalizeCampaign(legacy);
  assert.deepEqual(repaired.livingWorld, EMPTY);

  const stepped = stepLivingWorld(legacy, DEPS);
  const state = ensureLivingWorld(stepped);
  assert.ok(state.relations.length > 0, 'seeded relations');
  assert.equal(state.bonds.length, 0, 'no citizens, no bonds');
  assert.equal(state.lastStepCycle, 6);
  assert.deepEqual(normalizeCampaign(stepped).livingWorld, state);
  assert.deepEqual(normalizeLivingWorld(JSON.parse(JSON.stringify(state))), state);
}],
];












// ---------------------------------------------------------------------------
// Living-world save compatibility (W-10, W-11 — extends the schema seed cases)
// ---------------------------------------------------------------------------

const DEPS: LivingWorldDeps = {
  stage: 'magistrate',
  createStandingMission: () => null,
};





test('livingWorldSave.test.ts — 16 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'livingWorldSave.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
