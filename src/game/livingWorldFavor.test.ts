// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ensureLivingWorld,
  normalizeLivingWorld,
  respondToWorldDispatch,
  type LivingWorldDeps,
} from './livingWorld/model';
import { planCharacterDispatch } from './livingWorld/characterAgency';
import { stepLivingWorld } from './livingWorld/step';
import { createInitialCampaign } from './strategyEngine';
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
    prisoners: [],
    ...overrides,
  };
}

function withFavors(source: CampaignState, agentId: string, favors: number): CampaignState {
  return {
    ...source,
    autonomousAgents: source.autonomousAgents.map((agent) =>
      agent.id === agentId
        ? {
            ...agent,
            relationship: { ...agent.relationship, owedFavors: favors },
          }
        : agent
    ),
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

type FavorDispatch = Extract<WorldDispatch, { kind: 'favor_called' }>;

function planFavor(source: CampaignState, seq = 1): FavorDispatch {
  const dispatch = planCharacterDispatch({ campaign: source, seq, stage: 'citizen' });
  if (!dispatch || dispatch.kind !== 'favor_called') {
    throw new Error(`expected a favour_called dispatch (got ${dispatch?.kind ?? 'none'})`);
  }
  return dispatch;
}

function planFavorOfKind(
  source: CampaignState,
  favorKind: 'stipend' | 'release_prisoner'
): FavorDispatch {
  for (let seq = 1; seq <= 40; seq += 1) {
    const dispatch = planCharacterDispatch({ campaign: source, seq, stage: 'citizen' });
    if (dispatch && dispatch.kind === 'favor_called' && dispatch.payload.favorKind === favorKind) {
      return dispatch;
    }
  }
  throw new Error(`no ${favorKind} favour ask found in 40 seeds`);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['only agents with favours owing can call a favour', () => {
  const base = campaign();
  const none = planCharacterDispatch({ campaign: base, seq: 1, stage: 'citizen' });
  assert.ok(none === null || none.kind !== 'favor_called', 'no favours -> no favor_called');

  const owing = withFavors(base, 'ag2', 1);
  const dispatch = planFavor(owing);
  assert.equal(dispatch.actorId, 'ag2');
  assert.equal(dispatch.payload.agentId, 'ag2');
  assert.equal(dispatch.payload.favorKind, 'stipend');
  assert.equal(dispatch.source, 'character');
  assert.deepEqual(
    dispatch.responses.map((response) => response.id),
    ['honour', 'buy_out', 'refuse']
  );
}],
  ['honour spends exactly one favour, pays the stipend and moves affinity and loyalty', () => {
  const owing = withFavors(campaign(), 'ag2', 2);
  const dispatch = planFavor(owing);
  assert.equal(dispatch.payload.favorKind, 'stipend');
  const amount = dispatch.payload.amountDinarii;
  assert.ok(amount >= 60 && amount <= 140, `stipend in band (${amount})`);

  const result = respondToWorldDispatch(
    staged(owing, dispatch),
    dispatch.id,
    'honour',
    makeDeps('citizen')
  );
  assert.equal(result.ok, true, result.message);
  assert.equal(result.state.dinarii, owing.dinarii - amount, 'stipend deducted once');
  const agent = result.state.autonomousAgents.find((entry) => entry.id === 'ag2')!;
  assert.equal(agent.relationship.owedFavors, 1, 'exactly one favour spent');
  assert.equal(agent.relationship.affinity, 20 + 15, 'affinity +15');
  assert.equal(agent.loyalty, 48 + 8, 'loyalty +8');
}],
  ['buy out clears one favour for coin and adds shadow', () => {
  const owing = withFavors(campaign(), 'ag2', 2);
  const dispatch = planFavor(owing);
  const amount = dispatch.payload.amountDinarii;
  const result = respondToWorldDispatch(
    staged(owing, dispatch),
    dispatch.id,
    'buy_out',
    makeDeps('citizen')
  );
  assert.equal(result.ok, true, result.message);
  assert.equal(result.state.dinarii, owing.dinarii - amount, 'buy-out deducted once');
  const agent = result.state.autonomousAgents.find((entry) => entry.id === 'ag2')!;
  assert.equal(agent.relationship.owedFavors, 1, 'bought-out favour spent');
  assert.equal(agent.relationship.affinity, 20 + 4, 'affinity +4');
  assert.equal(
    result.state.alignment.shadow,
    owing.alignment.shadow + 2,
    'shadow +2'
  );
  assert.equal(agent.loyalty, 48, 'loyalty unchanged by a buy-out');
}],
  ['refuse leaves the favour standing and costs only goodwill', () => {
  const owing = withFavors(campaign(), 'ag2', 2);
  const dispatch = planFavor(owing);
  const result = respondToWorldDispatch(
    staged(owing, dispatch),
    dispatch.id,
    'refuse',
    makeDeps('citizen')
  );
  assert.equal(result.ok, true, result.message);
  assert.equal(result.state.dinarii, owing.dinarii, 'refusal costs no coin');
  const agent = result.state.autonomousAgents.find((entry) => entry.id === 'ag2')!;
  assert.equal(agent.relationship.owedFavors, 2, 'the favour stays');
  assert.equal(agent.relationship.affinity, 20 - 10, 'affinity −10');
  assert.equal(agent.loyalty, 48 - 5, 'loyalty −5');
}],
  ['a release_prisoner ask frees the named prisoner and pays ethics', () => {
  const base = withFavors(campaign(), 'ag1', 1);
  const withPrisoner: CampaignState = {
    ...base,
    prisoners: [
      {
        id: 'pr_1',
        name: 'Dama the Smith',
        originNationId: base.nations[0].id,
        originNationName: base.nations[0].name,
        source: 'raid',
        capturedCycle: 3,
        infoValue: 20,
        broken: false,
      },
    ],
  };
  const dispatch = planFavorOfKind(withPrisoner, 'release_prisoner');
  assert.equal(dispatch.payload.targetId, 'pr_1');

  const result = respondToWorldDispatch(
    staged(withPrisoner, dispatch),
    dispatch.id,
    'honour',
    makeDeps('citizen')
  );
  assert.equal(result.ok, true, result.message);
  assert.equal(result.state.prisoners.some((prisoner) => prisoner.id === 'pr_1'), false);
  assert.equal(result.state.dinarii, withPrisoner.dinarii, 'release is free');
  assert.equal(result.state.ethicalScore, withPrisoner.ethicalScore + 3, 'ethical +3');
  const agent = result.state.autonomousAgents.find((entry) => entry.id === 'ag1')!;
  assert.equal(agent.relationship.owedFavors, 0, 'the favour is spent');
  assert.equal(agent.relationship.affinity, 20 + 15, 'affinity +15');
}],
  ['a lapsed favour costs no treasury and leaves the favour standing', () => {
  const owing = withFavors(campaign(), 'ag3', 1);
  const dispatch = planFavor(owing);
  const due: CampaignState = { ...staged(owing, dispatch), cycle: dispatch.expiresCycle };
  const stepped = stepLivingWorld(due, makeDeps('citizen'));
  const record = ensureLivingWorld(stepped).history.find((entry) => entry.id === dispatch.id);
  assert.ok(record, 'the favour moved to history');
  assert.equal(record!.status, 'lapsed');
  assert.equal(stepped.dinarii, owing.dinarii, 'silence costs no treasury');
  const agent = stepped.autonomousAgents.find((entry) => entry.id === 'ag3')!;
  assert.equal(agent.relationship.owedFavors, 1, 'the favour is still owed');
}],
  ['an honoured favour cannot be called again within three cycles', () => {
  const owing = withFavors(campaign(), 'ag2', 2);
  const dispatch = planFavor(owing);
  const answered = respondToWorldDispatch(
    staged(owing, dispatch),
    dispatch.id,
    'honour',
    makeDeps('citizen')
  );
  assert.equal(answered.ok, true, answered.message);
  const next = planCharacterDispatch({ campaign: answered.state, seq: 2, stage: 'citizen' });
  assert.ok(next === null || next.kind !== 'favor_called', 'cooldown blocks a second call');
}],
  ['a malformed favor_called payload is dropped, a valid one survives normalization', () => {
  const owing = withFavors(campaign(), 'ag2', 1);
  const dispatch = planFavor(owing);
  const badKind = {
    ...dispatch,
    payload: { ...dispatch.payload, favorKind: 'bogus' },
  };
  const noAgent = { ...dispatch, payload: { ...dispatch.payload, agentId: '' } };
  const state = normalizeLivingWorld({
    version: 1,
    seq: 5,
    dispatches: [badKind, noAgent, dispatch],
    history: [],
    relations: [],
    bonds: [],
    lastStepCycle: 0,
  });
  assert.equal(state.dispatches.length, 1, 'only the valid favour survives');
  assert.equal(state.dispatches[0].kind, 'favor_called');
  const payload = state.dispatches[0].payload;
  assert.equal(payload.agentId, 'ag2');
  assert.equal(payload.favorKind, 'stipend');
}],
];








test('livingWorldFavor.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'livingWorldFavor.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
