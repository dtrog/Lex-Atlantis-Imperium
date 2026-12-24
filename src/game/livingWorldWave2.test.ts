// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 2 schema coverage: the two new dispatch kinds (`alliance_offer`,
 * `npc_scandal`) and the durable arena wager. These tests only exercise the
 * schema/normalizer layer — the planners and the wager engine are tested where
 * they live.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCombatEncounter } from './combatEngine';
import {
  createEmptyLivingWorld,
  ensureLivingWorld,
  normalizeLivingWorld,
} from './livingWorld/model';
import { isValidCombatState } from './saveSystem';
import { createInitialCampaign } from './strategyEngine';
import type {
  CampaignState,
  LivingWorldState,
  WorldDispatch,
  WorldResponse,
} from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

/** A response menu entry; `extra` lets a case corrupt one field at a time. */
function option(id: string): WorldResponse {
  return {
    id,
    label: id,
    hint: '',
    requiresDinarii: 0,
    effects: {},
    outcomeText: id,
  };
}

const BASE = {
  cycle: 4,
  expiresCycle: 6,
  seq: 1,
  actorId: 'n1',
  actorName: 'Nation One',
  title: 'An Offer',
  body: '',
  participants: [{ kind: 'nation' as const, id: 'n1', name: 'Nation One', role: 'actor' as const }],
  responses: [option('accept'), option('decline')],
  status: 'pending' as const,
  chosenResponseId: null,
  resolvedCycle: null,
  consequenceNote: null,
  chainId: null,
  linkedMissionId: null,
  linkedRouteIds: [],
  seed: 7,
};

/** A structurally valid dispatch of any kind; `overrides` corrupts it. */
function rawDispatch(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...BASE,
    id: 'wd_4_1_tribute_demand',
    source: 'nation',
    kind: 'tribute_demand',
    payload: { nationId: 'n1', amountDinarii: 90 },
    ...overrides,
  };
}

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

/** Typed fixtures prove the new variants are members of the `WorldDispatch` union. */
const ALLIANCE_OFFER: WorldDispatch = {
  ...BASE,
  id: 'wd_4_1_alliance_offer',
  source: 'nation',
  kind: 'alliance_offer',
  payload: { nationId: 'n1', terms: 'pact' },
};

const NPC_SCANDAL: WorldDispatch = {
  ...BASE,
  id: 'wd_4_2_npc_scandal',
  source: 'character',
  actorId: 'ag1',
  actorName: 'Cassia',
  participants: [
    { kind: 'agent', id: 'ag1', name: 'Cassia', role: 'actor' },
    { kind: 'agent', id: 'ag2', name: 'Drusus', role: 'target' },
  ],
  kind: 'npc_scandal',
  payload: { agentId: 'ag1', targetId: 'ag2', severity: 42 },
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the normalizer accepts minimal valid alliance_offer and npc_scandal dispatches', () => {
  const state = normalizeLivingWorld(wrap({ dispatches: [ALLIANCE_OFFER, NPC_SCANDAL] }));
  assert.equal(state.dispatches.length, 2);

  const [offer, scandal] = state.dispatches;
  assert.equal(offer.kind, 'alliance_offer');
  if (offer.kind === 'alliance_offer') {
    assert.equal(offer.payload.nationId, 'n1');
    assert.equal(offer.payload.terms, 'pact');
  }
  assert.equal(scandal.kind, 'npc_scandal');
  if (scandal.kind === 'npc_scandal') {
    assert.equal(scandal.payload.agentId, 'ag1');
    assert.equal(scandal.payload.targetId, 'ag2');
    assert.equal(scandal.payload.severity, 42);
  }

  // Both survive a JSON round-trip unchanged, and a second pass is a no-op.
  const roundTripped = normalizeLivingWorld(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(roundTripped, state);
  assert.deepEqual(normalizeLivingWorld(state), state);
}],
  ['alliance_offer accepts every documented term and rejects a malformed payload', () => {
  const terms = ['pact', 'trade', 'tribute'] as const;
  const dispatches = terms.map((term, index) =>
    rawDispatch({
      id: `offer-${term}`,
      seq: index + 1,
      kind: 'alliance_offer',
      payload: { nationId: 'n1', terms: term },
    })
  );
  const state = normalizeLivingWorld(wrap({ dispatches }));
  assert.deepEqual(
    state.dispatches.map((dispatch) =>
      dispatch.kind === 'alliance_offer' ? dispatch.payload.terms : null
    ),
    [...terms]
  );

  const rejected = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({ id: 'offer-no-payload', kind: 'alliance_offer', payload: undefined }),
        rawDispatch({ id: 'offer-null-payload', kind: 'alliance_offer', payload: null }),
        rawDispatch({ id: 'offer-no-nation', kind: 'alliance_offer', payload: { terms: 'pact' } }),
        rawDispatch({
          id: 'offer-empty-nation',
          kind: 'alliance_offer',
          payload: { nationId: '', terms: 'pact' },
        }),
        rawDispatch({
          id: 'offer-numeric-nation',
          kind: 'alliance_offer',
          payload: { nationId: 9, terms: 'pact' },
        }),
        rawDispatch({
          id: 'offer-bad-terms',
          kind: 'alliance_offer',
          payload: { nationId: 'n1', terms: 'marriage' },
        }),
        rawDispatch({
          id: 'offer-missing-terms',
          kind: 'alliance_offer',
          payload: { nationId: 'n1' },
        }),
      ],
    })
  );
  assert.deepEqual(rejected.dispatches, []);
}],
  ['npc_scandal rejects a missing agent and clamps severity to 0..100', () => {
  const rejected = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({ id: 'scandal-no-payload', kind: 'npc_scandal', payload: undefined }),
        rawDispatch({ id: 'scandal-no-agent', kind: 'npc_scandal', payload: { severity: 10 } }),
        rawDispatch({
          id: 'scandal-empty-agent',
          kind: 'npc_scandal',
          payload: { agentId: '', severity: 10 },
        }),
      ],
    })
  );
  assert.deepEqual(rejected.dispatches, []);

  const state = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({
          id: 'scandal-negative',
          kind: 'npc_scandal',
          seq: 1,
          payload: { agentId: 'ag1', targetId: 'ag2', severity: -50 },
        }),
        rawDispatch({
          id: 'scandal-huge',
          kind: 'npc_scandal',
          seq: 2,
          payload: { agentId: 'ag1', targetId: 'ag2', severity: 999 },
        }),
        rawDispatch({
          id: 'scandal-nan',
          kind: 'npc_scandal',
          seq: 3,
          payload: { agentId: 'ag1', targetId: 'ag2', severity: Number.NaN },
        }),
        rawDispatch({
          id: 'scandal-string',
          kind: 'npc_scandal',
          seq: 4,
          payload: { agentId: 'ag1', targetId: 'ag2', severity: 'loud' },
        }),
        rawDispatch({
          id: 'scandal-fractional',
          kind: 'npc_scandal',
          seq: 5,
          payload: { agentId: 'ag1', targetId: 'ag2', severity: 19.9 },
        }),
      ],
    })
  );
  assert.deepEqual(
    state.dispatches.map((dispatch) =>
      dispatch.kind === 'npc_scandal' ? dispatch.payload.severity : null
    ),
    [0, 100, 0, 0, 19]
  );

  // `targetId` is nullable but must be a non-empty string when present.
  const targets = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({
          id: 'scandal-target-null',
          kind: 'npc_scandal',
          seq: 1,
          payload: { agentId: 'ag1', targetId: null, severity: 20 },
        }),
        rawDispatch({
          id: 'scandal-target-empty',
          kind: 'npc_scandal',
          seq: 2,
          payload: { agentId: 'ag1', targetId: '', severity: 20 },
        }),
        rawDispatch({
          id: 'scandal-target-number',
          kind: 'npc_scandal',
          seq: 3,
          payload: { agentId: 'ag1', targetId: 77, severity: 20 },
        }),
      ],
    })
  );
  assert.deepEqual(
    targets.dispatches.map((dispatch) =>
      dispatch.kind === 'npc_scandal' ? dispatch.payload.targetId : undefined
    ),
    [null, null, null]
  );
}],
  ['unknown dispatch kinds still drop and a legacy container normalizes unchanged', () => {
  const legacy: LivingWorldState = normalizeLivingWorld(
    wrap({
      dispatches: [
        rawDispatch({ id: 'tribute', seq: 1 }),
        rawDispatch({
          id: 'raid',
          seq: 2,
          kind: 'border_raid',
          payload: {
            nationId: 'n1',
            targetKind: 'power_plant',
            targetId: null,
            energyLoss: 4,
          },
        }),
        rawDispatch({
          id: 'war',
          seq: 3,
          kind: 'inter_nation_war',
          payload: { aggressorId: 'n1', defenderId: 'n2', warId: 'war1' },
        }),
      ],
      history: [
        rawDispatch({
          id: 'petition',
          seq: 4,
          kind: 'npc_petition',
          source: 'character',
          status: 'resolved',
          resolvedCycle: 4,
          payload: { agentId: 'ag1', petitionKind: 'mercy', amountDinarii: 0, targetId: null },
        }),
        rawDispatch({
          id: 'rivalry',
          seq: 5,
          kind: 'npc_rivalry',
          source: 'character',
          status: 'resolved',
          resolvedCycle: 4,
          payload: { aId: 'ag1', bId: 'ag2', ask: 'expose' },
        }),
        rawDispatch({
          id: 'challenge',
          seq: 6,
          kind: 'arena_challenge',
          source: 'character',
          status: 'resolved',
          resolvedCycle: 4,
          payload: {
            challengerAgentId: null,
            challengerName: 'Champion',
            target: 'player',
            stakes: 'purse',
            category: 'beast_venatio',
          },
        }),
        rawDispatch({
          id: 'unknown-kind',
          seq: 7,
          kind: 'dragon_attack',
          payload: { nationId: 'n1' },
        }),
      ],
    })
  );

  assert.deepEqual(
    legacy.dispatches.map((dispatch) => dispatch.kind),
    ['tribute_demand', 'border_raid', 'inter_nation_war']
  );
  assert.deepEqual(
    legacy.history.map((dispatch) => dispatch.kind),
    ['npc_petition', 'npc_rivalry', 'arena_challenge']
  );
  // A legacy save without the new kinds is left exactly as it was.
  assert.deepEqual(normalizeLivingWorld(JSON.parse(JSON.stringify(legacy))), legacy);
  assert.deepEqual(ensureLivingWorld({ livingWorld: legacy } as CampaignState), legacy);
}],
  ['an arenaWager-bearing CombatState round-trips and stays a valid save', () => {
  const campaign: CampaignState = createInitialCampaign(PROFILE);
  const combat = {
    ...createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign),
    arenaWager: { kind: 'win' as const, amount: 100, odds: 2.1, placedTurn: 1 },
  };

  // Legacy combat states (no wager) remain valid.
  assert.equal(isValidCombatState(createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign)), true);
  assert.equal(isValidCombatState(combat), true);

  const restored = JSON.parse(JSON.stringify(combat));
  assert.equal(isValidCombatState(restored), true);
  assert.deepEqual(restored.arenaWager, {
    kind: 'win',
    amount: 100,
    odds: 2.1,
    placedTurn: 1,
  });

  // A settled wager survives too, and `settled` is optional.
  const settled = { ...restored, arenaWager: { ...restored.arenaWager, settled: true } };
  const settledRestored = JSON.parse(JSON.stringify(settled));
  assert.equal(isValidCombatState(settledRestored), true);
  assert.equal(settledRestored.arenaWager.settled, true);
}],
  ['the empty container still has no dispatches and stays normalize-stable', () => {
  assert.deepEqual(normalizeLivingWorld(undefined), createEmptyLivingWorld());
  assert.deepEqual(normalizeLivingWorld(createEmptyLivingWorld()), createEmptyLivingWorld());
}],
];






test('livingWorldWave2.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'livingWorldWave2.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
