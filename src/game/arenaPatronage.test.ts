// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Acceptance for Ludus Magni patronage (Wave 6 §1.3).
 *
 * Covers the four constants, deterministic generation of up to two requests
 * per cycle (agent + nation), named patrons, distinct/rotating rivals,
 * previous-cycle avoidance, id uniqueness, every field, all three condition
 * gates, success/failure/lapse effects through the real world resolver, the
 * readable condition line and total behaviour on legacy/partial state.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PATRON_DEFIANCE_FAVOR,
  PATRON_FAILURE_FAVOR,
  PATRON_PAY_RANGE,
  PATRON_REQUEST_LIMIT,
  PATRON_SUCCESS_FAVOR,
  evaluatePatronRequest,
  generatePatronRequests,
  lapsePatronRequestEffect,
  patronRequestConditionLine,
  patronRequestEffect,
  stagedPatronAsk,
} from './arenaPatronage';
import { ARENA_STIPULATIONS } from './arenaStipulations';
import {
  DEFAULT_LIVING_WORLD_DEPS,
  WORLD_PLAYER_ACTOR_ID,
  applyWorldEffects,
  createEmptyLivingWorld,
  worldPairKey,
} from './livingWorld/model';
import type {
  ArenaPatronCondition,
  ArenaPatronRequest,
  ArenaSeasonState,
  ArenaStipulationId,
  CampaignState,
  RivalChampion,
} from './types';

const STIPULATION_IDS = ARENA_STIPULATIONS.map((entry) => entry.id);
const CONDITIONS: readonly ArenaPatronCondition[] = ['victory', 'spectacle', 'crowd_demand', 'verdict'];
const VERDICTS = ['spare', 'slay', 'humiliate'] as const;

function rival(id: string, overrides: Partial<RivalChampion> = {}): RivalChampion {
  return {
    id,
    agentId: null,
    name: `Rival ${id}`,
    epithet: 'The Tested',
    nationId: null,
    nationName: 'The Free Sands',
    styleId: 'murmillo',
    bouts: 0,
    wins: 0,
    bestSpectacle: 0,
    titles: [],
    seasonLaurels: 0,
    seasonBouts: 0,
    seasonWins: 0,
    showcaseCycle: 0,
    lastShowcaseLine: '',
    ...overrides,
  };
}

function fourRivals(): RivalChampion[] {
  return [
    rival('rival_house_1', { styleId: 'murmillo' }),
    rival('rival_house_2', { styleId: 'retiarius' }),
    rival('rival_house_3', { styleId: 'praetorian' }),
    rival('rival_house_4', { styleId: 'barbarian_warlord' }),
  ];
}

const AGENTS = [
  { id: 'agent_a', name: 'Aurelia Vex', officeTitle: 'Aedile of the Games', designation: 'Aedile', loyalty: 50 },
  { id: 'agent_b', name: 'Cassius Drax', officeTitle: 'Tribune of the Plebs', designation: 'Tribune', loyalty: 50 },
  { id: 'agent_c', name: 'Livia Noctua', officeTitle: 'Quaestor', designation: 'Quaestor', loyalty: 50 },
];

const NATIONS = [
  { id: 'nation_a', name: 'Aurelian League', leaderTitle: 'Archon' },
  { id: 'nation_b', name: 'Caspian Host', leaderTitle: 'Khan' },
  { id: 'nation_c', name: 'Free Ports', leaderTitle: 'Doge' },
];

function baseCampaign(overrides: Partial<Record<string, unknown>> = {}): CampaignState {
  return {
    cycle: 10,
    dinarii: 100,
    autonomousAgents: AGENTS.map((agent) => ({ ...agent })),
    nations: NATIONS.map((nation) => ({ ...nation })),
    livingWorld: createEmptyLivingWorld(),
    alignment: { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 0 },
    ...overrides,
  } as unknown as CampaignState;
}

function seasonState(
  requestList: ArenaPatronRequest[],
  seasonIndex = 1,
  startCycle = 10
): ArenaSeasonState {
  return {
    version: 1,
    seasonIndex,
    phase: 'programme',
    startCycle,
    lastStepCycle: startCycle,
    laurels: 0,
    playerSeasonWins: 0,
    rivals: [],
    patronRequests: requestList,
    finale: null,
    lastResult: null,
    lastSeason: null,
    honours: [],
  };
}

function campaignWithRequests(
  requests: ArenaPatronRequest[],
  seasonIndex = 1,
  startCycle = 10
): CampaignState {
  return baseCampaign({ arenaSeason: seasonState(requests, seasonIndex, startCycle) });
}

function makeRequest(overrides: Partial<ArenaPatronRequest> = {}): ArenaPatronRequest {
  return {
    id: 'arena_patron_s1_c10_agent',
    seasonIndex: 1,
    cycle: 10,
    expiresCycle: 10,
    patronKind: 'agent',
    patronId: 'agent_a',
    patronName: 'Aurelia Vex',
    patronLabel: 'Aedile of the Games',
    rivalId: 'rival_house_1',
    stipulationId: 'burning_sand',
    condition: 'victory',
    minSpectacle: 0,
    payDinarii: 55,
    favor: PATRON_SUCCESS_FAVOR,
    status: 'open',
    outcomeNote: '',
    ...overrides,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['constants match the contract', () => {
  assert.equal(PATRON_REQUEST_LIMIT, 4);
  assert.equal(PATRON_SUCCESS_FAVOR, 4);
  assert.equal(PATRON_FAILURE_FAVOR, 2);
  assert.equal(PATRON_DEFIANCE_FAVOR, 4, 'W2-MACH-97-01: a refused named thumb costs 4 favor');
  assert.ok(PATRON_DEFIANCE_FAVOR > PATRON_FAILURE_FAVOR);
  assert.deepEqual(PATRON_PAY_RANGE, { min: 40, max: 90 });
}],
  ['generation: deterministic, up to two requests, one agent and one nation patron', () => {
  const rivals = fourRivals();
  const campaign = baseCampaign();
  const first = generatePatronRequests(campaign, 2, 7, rivals);
  const second = generatePatronRequests(campaign, 2, 7, rivals);
  assert.deepEqual(first, second);

  assert.equal(first.length, 2);
  assert.ok(first.length <= 2 && first.length <= PATRON_REQUEST_LIMIT);
  assert.deepEqual(
    first.map((r) => r.patronKind),
    ['agent', 'nation']
  );
  assert.deepEqual(
    first.map((r) => r.id),
    ['arena_patron_s2_c7_agent', 'arena_patron_s2_c7_nation']
  );
  assert.equal(new Set(first.map((r) => r.id)).size, 2);
  assert.equal(new Set(first.map((r) => r.rivalId)).size, 2, 'the two requests use distinct rivals');

  const agent = first.find((r) => r.patronKind === 'agent')!;
  const nation = first.find((r) => r.patronKind === 'nation')!;
  const agentSource = AGENTS.find((a) => a.id === agent.patronId);
  const nationSource = NATIONS.find((n) => n.id === nation.patronId);
  assert.ok(agentSource, 'agent patron comes from campaign.autonomousAgents');
  assert.ok(nationSource, 'nation patron comes from campaign.nations');
  assert.equal(agent.patronName, agentSource!.name);
  assert.equal(agent.patronLabel, agentSource!.officeTitle);
  assert.equal(nation.patronName, nationSource!.name);
  assert.equal(nation.patronLabel, nationSource!.name);
  assert.notEqual(agent.patronId, nation.patronId);

  for (const request of first) {
    assert.equal(request.seasonIndex, 2);
    assert.equal(request.cycle, 7);
    assert.equal(request.expiresCycle, 7);
    assert.equal(request.status, 'open');
    assert.equal(request.outcomeNote, '');
    assert.equal(request.favor, PATRON_SUCCESS_FAVOR);
    assert.ok(STIPULATION_IDS.includes(request.stipulationId));
    assert.ok(CONDITIONS.includes(request.condition));
    assert.ok(Number.isInteger(request.payDinarii));
    assert.ok(request.payDinarii >= 40 && request.payDinarii <= 90);
    assert.ok(rivals.some((r) => r.id === request.rivalId));
    if (request.condition === 'spectacle') {
      assert.ok([60, 65, 70].includes(request.minSpectacle));
    } else {
      assert.equal(request.minSpectacle, 0);
    }
  }
}],
  ['generation: empty or unusable rival rosters produce no requests', () => {
  const campaign = baseCampaign();
  assert.deepEqual(generatePatronRequests(campaign, 1, 1, []), []);
  assert.deepEqual(
    generatePatronRequests(campaign, 1, 1, [null as unknown as RivalChampion]),
    []
  );
  assert.deepEqual(
    generatePatronRequests(campaign, 1, 1, [
      rival(''),
      rival('rival_house_1'),
      rival('rival_house_1'),
    ]).map((r) => r.rivalId),
    ['rival_house_1']
  );
  // A one-rival roster still yields up to two requests but cannot make them distinct.
  const single = generatePatronRequests(campaign, 1, 1, [rival('rival_house_1')]);
  assert.ok(single.length >= 1 && single.length <= 2);
  assert.ok(single.every((r) => r.rivalId === 'rival_house_1'));
}],
  ['generation: missing agent/nation pools degrade gracefully (legacy/partial campaign)', () => {
  const rivals = fourRivals();
  const noAgents = baseCampaign({ autonomousAgents: [] });
  const nationOnly = generatePatronRequests(noAgents, 1, 3, rivals);
  assert.deepEqual(nationOnly.map((r) => r.patronKind), ['nation']);

  const noNations = baseCampaign({ nations: [] });
  const agentOnly = generatePatronRequests(noNations, 1, 3, rivals);
  assert.deepEqual(agentOnly.map((r) => r.patronKind), ['agent']);

  assert.deepEqual(generatePatronRequests({} as CampaignState, 1, 3, rivals), []);
  assert.deepEqual(generatePatronRequests(null as unknown as CampaignState, 1, 3, rivals), []);
  assert.deepEqual(
    generatePatronRequests(
      { autonomousAgents: [null, { id: '' }, { id: 'agent_ok' }], nations: null } as unknown as CampaignState,
      1,
      3,
      rivals
    ).map((r) => r.patronId),
    ['agent_ok']
  );
}],
  ['generation: avoids the immediately previous agent/nation patron when another candidate exists', () => {
  const rivals = fourRivals();
  for (const agent of AGENTS) {
    const previous = makeRequest({
      cycle: 6,
      expiresCycle: 6,
      patronKind: 'agent',
      patronId: agent.id,
      status: 'met',
    });
    const campaign = campaignWithRequests([previous]);
    const next = generatePatronRequests(campaign, 1, 7, rivals);
    const agentRequest = next.find((r) => r.patronKind === 'agent');
    assert.ok(agentRequest);
    assert.notEqual(agentRequest!.patronId, agent.id, 'another agent candidate exists');
  }
  for (const nation of NATIONS) {
    const previous = makeRequest({
      cycle: 6,
      expiresCycle: 6,
      patronKind: 'nation',
      patronId: nation.id,
      status: 'met',
    });
    const campaign = campaignWithRequests([previous]);
    const next = generatePatronRequests(campaign, 1, 7, rivals);
    const nationRequest = next.find((r) => r.patronKind === 'nation');
    assert.ok(nationRequest);
    assert.notEqual(nationRequest!.patronId, nation.id);
  }
  // With a single candidate the previous patron is unavoidable and is reused.
  const onlyAgent = baseCampaign({
    autonomousAgents: [{ ...AGENTS[0] }],
    arenaSeason: seasonState([
      makeRequest({ cycle: 6, expiresCycle: 6, patronKind: 'agent', patronId: 'agent_a' }),
    ]),
  });
  const reused = generatePatronRequests(onlyAgent, 1, 7, rivals);
  assert.equal(reused.find((r) => r.patronKind === 'agent')?.patronId, 'agent_a');
}],
  ['generation: rival rotation uses distinct rivals and all four appear across a four-rival season', () => {
  const rivals = fourRivals();
  const all: ArenaPatronRequest[] = [];
  for (let cycle = 10; cycle <= 12; cycle += 1) {
    const campaign = campaignWithRequests(all);
    const generated = generatePatronRequests(campaign, 1, cycle, rivals);
    assert.equal(generated.length, 2);
    assert.equal(new Set(generated.map((r) => r.rivalId)).size, 2);
    assert.ok(generated.every((r) => r.cycle === cycle && r.expiresCycle === cycle));
    all.push(...generated);
  }
  assert.equal(new Set(all.map((r) => r.rivalId)).size, 4, 'all four rivals headline a card in the season');

  // With four rivals the previous cycle's pair is avoided, so pairs alternate.
  const cycle10 = new Set(all.filter((r) => r.cycle === 10).map((r) => r.rivalId));
  const cycle11 = new Set(all.filter((r) => r.cycle === 11).map((r) => r.rivalId));
  for (const id of cycle10) assert.equal(cycle11.has(id), false);
}],
  ['generation: id collisions get a deterministic numeric suffix and never duplicate', () => {
  const rivals = fourRivals();
  const existing = makeRequest({ id: 'arena_patron_s1_c10_agent', cycle: 9, expiresCycle: 9 });
  const campaign = campaignWithRequests([existing]);
  const generated = generatePatronRequests(campaign, 1, 10, rivals);
  const agent = generated.find((r) => r.patronKind === 'agent')!;
  assert.equal(agent.id, 'arena_patron_s1_c10_agent_2');
  assert.equal(new Set(generated.map((r) => r.id)).size, generated.length);
  assert.deepEqual(generated, generatePatronRequests(campaign, 1, 10, rivals));

  const twice = campaignWithRequests([
    existing,
    { ...existing, id: 'arena_patron_s1_c10_agent_2' },
  ]);
  const again = generatePatronRequests(twice, 1, 10, rivals);
  assert.equal(again.find((r) => r.patronKind === 'agent')!.id, 'arena_patron_s1_c10_agent_3');
}],
  ['condition evaluation needs a victory and applies each condition exactly', () => {
  const outcome = (victory: boolean, spectacle: number, crowdDemandMet: boolean) => ({
    victory,
    spectacle,
    crowdDemandMet,
  });

  const victoryRequest = makeRequest({ condition: 'victory', minSpectacle: 0 });
  assert.equal(evaluatePatronRequest(victoryRequest, outcome(true, 0, false)), true);
  assert.equal(evaluatePatronRequest(victoryRequest, outcome(false, 100, true)), false);

  const spectacleRequest = makeRequest({ condition: 'spectacle', minSpectacle: 65 });
  assert.equal(evaluatePatronRequest(spectacleRequest, outcome(true, 65, false)), true);
  assert.equal(evaluatePatronRequest(spectacleRequest, outcome(true, 100, false)), true);
  assert.equal(evaluatePatronRequest(spectacleRequest, outcome(true, 64.99, true)), false);
  assert.equal(evaluatePatronRequest(spectacleRequest, outcome(false, 100, true)), false);
  assert.equal(evaluatePatronRequest(spectacleRequest, { victory: true, spectacle: NaN, crowdDemandMet: true }), false);

  const crowdRequest = makeRequest({ condition: 'crowd_demand', minSpectacle: 0 });
  assert.equal(evaluatePatronRequest(crowdRequest, outcome(true, 0, true)), true);
  assert.equal(evaluatePatronRequest(crowdRequest, outcome(true, 100, false)), false);
  assert.equal(evaluatePatronRequest(crowdRequest, outcome(false, 100, true)), false);
  assert.equal(
    evaluatePatronRequest(crowdRequest, { victory: true, spectacle: 100, crowdDemandMet: 'yes' as unknown as boolean }),
    false
  );

  // Spectacle conditions are bounded by the request's own threshold.
  const low = makeRequest({ condition: 'spectacle', minSpectacle: 60 });
  assert.equal(evaluatePatronRequest(low, outcome(true, 60, false)), true);
  assert.equal(evaluatePatronRequest(low, outcome(true, 59, false)), false);
}],
  ['patronRequestEffect: success pays the purse and adds favor to the right target', () => {
  const agentRequest = makeRequest({ patronKind: 'agent', patronId: 'agent_a', payDinarii: 73, favor: 4 });
  assert.deepEqual(patronRequestEffect(agentRequest, true), {
    player: { dinarii: 73 },
    agent: { agentId: 'agent_a', loyalty: 4 },
  });
  const nationRequest = makeRequest({ patronKind: 'nation', patronId: 'nation_b', payDinarii: 41, favor: 4 });
  assert.deepEqual(patronRequestEffect(nationRequest, true), {
    player: { dinarii: 41 },
    relation: { aId: 'imperium', bId: 'nation_b', delta: 4 },
  });
  assert.equal(WORLD_PLAYER_ACTOR_ID, 'imperium');
}],
  ['patronRequestEffect: failure pays nothing and drops PATRON_FAILURE_FAVOR from the patron', () => {
  const agentRequest = makeRequest({ patronKind: 'agent', patronId: 'agent_a', payDinarii: 73 });
  assert.deepEqual(patronRequestEffect(agentRequest, false), {
    agent: { agentId: 'agent_a', loyalty: -2 },
  });
  const nationRequest = makeRequest({ patronKind: 'nation', patronId: 'nation_b', payDinarii: 73 });
  assert.deepEqual(patronRequestEffect(nationRequest, false), {
    relation: { aId: 'imperium', bId: 'nation_b', delta: -2 },
  });
}],
  ['lapsePatronRequestEffect is the same no-pay failure effect', () => {
  for (const kind of ['agent', 'nation'] as const) {
    const request = makeRequest({ patronKind: kind, patronId: kind === 'agent' ? 'agent_a' : 'nation_a' });
    const lapse = lapsePatronRequestEffect(request);
    assert.deepEqual(lapse, patronRequestEffect(request, false));
    assert.equal(lapse.player, undefined);
    assert.equal(
      lapse.agent?.loyalty ?? lapse.relation?.delta,
      -PATRON_FAILURE_FAVOR
    );
  }
}],
  ['effects apply through the real world resolver (success, failure, lapse)', () => {
  const campaign = baseCampaign();
  const agentRequest = makeRequest({ patronKind: 'agent', patronId: 'agent_a', payDinarii: 60, favor: 4 });
  const met = applyWorldEffects(
    campaign,
    patronRequestEffect(agentRequest, true),
    DEFAULT_LIVING_WORLD_DEPS,
    'test patron met'
  );
  assert.equal(met.dinarii, 160);
  assert.equal(met.autonomousAgents.find((a) => a.id === 'agent_a')!.loyalty, 54);
  // Pure: the input campaign is not mutated.
  assert.equal(campaign.dinarii, 100);
  assert.equal(campaign.autonomousAgents.find((a) => a.id === 'agent_a')!.loyalty, 50);

  const failed = applyWorldEffects(
    campaign,
    patronRequestEffect(agentRequest, false),
    DEFAULT_LIVING_WORLD_DEPS,
    'test patron failed'
  );
  assert.equal(failed.dinarii, 100);
  assert.equal(failed.autonomousAgents.find((a) => a.id === 'agent_a')!.loyalty, 48);

  const lapsed = applyWorldEffects(
    campaign,
    lapsePatronRequestEffect(agentRequest),
    DEFAULT_LIVING_WORLD_DEPS,
    'test patron lapsed'
  );
  assert.equal(lapsed.dinarii, 100);
  assert.equal(lapsed.autonomousAgents.find((a) => a.id === 'agent_a')!.loyalty, 48);

  const nationRequest = makeRequest({ patronKind: 'nation', patronId: 'nation_b', payDinarii: 80, favor: 4 });
  const nationMet = applyWorldEffects(
    campaign,
    patronRequestEffect(nationRequest, true),
    DEFAULT_LIVING_WORLD_DEPS,
    'test nation met'
  );
  assert.equal(nationMet.dinarii, 180);
  const relation = nationMet.livingWorld!.relations.find(
    (entry) => entry.pairKey === worldPairKey(WORLD_PLAYER_ACTOR_ID, 'nation_b')
  );
  assert.ok(relation);
  assert.equal(relation!.value, 4);

  const nationFailed = applyWorldEffects(
    campaign,
    patronRequestEffect(nationRequest, false),
    DEFAULT_LIVING_WORLD_DEPS,
    'test nation failed'
  );
  assert.equal(nationFailed.dinarii, 100);
  const loser = nationFailed.livingWorld!.relations.find(
    (entry) => entry.pairKey === worldPairKey(WORLD_PLAYER_ACTOR_ID, 'nation_b')
  );
  assert.ok(loser);
  assert.equal(loser!.value, -2);
}],
  ['patronRequestConditionLine: readable copy for every condition', () => {
  assert.equal(
    patronRequestConditionLine(makeRequest({ stipulationId: 'burning_sand', condition: 'spectacle', minSpectacle: 65 })),
    'Win under The Burning Sand with spectacle 65+'
  );
  assert.equal(
    patronRequestConditionLine(makeRequest({ stipulationId: 'beast_gate', condition: 'crowd_demand' })),
    "Win under The Beast Gate and satisfy the mob's demand"
  );
  assert.equal(
    patronRequestConditionLine(makeRequest({ stipulationId: 'no_quarter', condition: 'victory' })),
    'Win under No Quarter'
  );
  for (const entry of ARENA_STIPULATIONS) {
    const line = patronRequestConditionLine(makeRequest({ stipulationId: entry.id, condition: 'victory' }));
    assert.ok(line.includes(entry.label));
  }
}],
  ['no-op safety: partial/corrupt requests and unknown stipulations never throw', () => {
  assert.deepEqual(patronRequestEffect({} as ArenaPatronRequest, true), {});
  assert.deepEqual(patronRequestEffect({} as ArenaPatronRequest, false), {});
  assert.deepEqual(lapsePatronRequestEffect({} as ArenaPatronRequest), {});
  assert.equal(
    evaluatePatronRequest({} as ArenaPatronRequest, { victory: true, spectacle: 100, crowdDemandMet: true }),
    false
  );
  assert.equal(patronRequestConditionLine({} as ArenaPatronRequest), 'Win under the stipulated sand');

  const unknown = makeRequest({
    stipulationId: 'bogus' as ArenaStipulationId,
    condition: 'victory',
  });
  assert.doesNotThrow(() => patronRequestConditionLine(unknown));
  assert.equal(
    patronRequestConditionLine(unknown).startsWith('Win under '),
    true
  );

  // A request pointing at an unknown agent/nation kind yields no favor target but still validates safely.
  assert.doesNotThrow(() =>
    patronRequestEffect(makeRequest({ patronKind: 'bogus' as 'agent' }), true)
  );
}],
  ['W2-MACH-97-01: a verdict card pays on the named thumb and a refusal costs four favor', () => {
  const verdictOutcome = (verdict?: string) => ({
    victory: true,
    spectacle: 50,
    crowdDemandMet: false,
    ...(verdict === undefined ? {} : { spectacleVerdict: verdict as 'spare' | 'slay' | 'humiliate' }),
  });

  // Success pays the purse and the ordinary favor, for every named thumb.
  for (const thumb of VERDICTS) {
    const request = makeRequest({ condition: 'verdict', requiredVerdict: thumb, payDinarii: 77, favor: 4 });
    assert.deepEqual(patronRequestEffect(request, true), {
      player: { dinarii: 77 },
      agent: { agentId: 'agent_a', loyalty: 4 },
    });
  }
  const nationMet = makeRequest({
    patronKind: 'nation',
    patronId: 'nation_b',
    condition: 'verdict',
    requiredVerdict: 'slay',
    payDinarii: 41,
  });
  assert.deepEqual(patronRequestEffect(nationMet, true), {
    player: { dinarii: 41 },
    relation: { aId: 'imperium', bId: 'nation_b', delta: 4 },
  });

  // A refused (or ignored) thumb costs PATRON_DEFIANCE_FAVOR from either target.
  const refusedAgent = makeRequest({ condition: 'verdict', requiredVerdict: 'spare', payDinarii: 77 });
  assert.deepEqual(patronRequestEffect(refusedAgent, false), {
    agent: { agentId: 'agent_a', loyalty: -4 },
  });
  assert.deepEqual(patronRequestEffect({ ...refusedAgent, patronKind: 'nation', patronId: 'nation_b' }, false), {
    relation: { aId: 'imperium', bId: 'nation_b', delta: -4 },
  });
  assert.equal(PATRON_DEFIANCE_FAVOR, 4);
  // The ordinary conditions keep the old price.
  for (const condition of ['victory', 'spectacle', 'crowd_demand'] as const) {
    const ordinary = makeRequest({ condition, minSpectacle: 0, payDinarii: 77 });
    assert.deepEqual(patronRequestEffect(ordinary, false), {
      agent: { agentId: 'agent_a', loyalty: -PATRON_FAILURE_FAVOR },
    });
  }
  // A lapse is not a refusal: it still costs the ordinary two.
  assert.deepEqual(lapsePatronRequestEffect(refusedAgent), {
    agent: { agentId: 'agent_a', loyalty: -2 },
  });

  // Evaluation: exactly the named thumb, only on a victory.
  const spare = makeRequest({ condition: 'verdict', requiredVerdict: 'spare' });
  assert.equal(evaluatePatronRequest(spare, verdictOutcome('spare')), true);
  assert.equal(evaluatePatronRequest(spare, verdictOutcome('slay')), false);
  assert.equal(evaluatePatronRequest(spare, verdictOutcome('humiliate')), false);
  assert.equal(evaluatePatronRequest(spare, verdictOutcome()), false, 'no thumb given: fail closed');
  assert.equal(
    evaluatePatronRequest(spare, { victory: false, spectacle: 50, crowdDemandMet: false, spectacleVerdict: 'spare' }),
    false,
    'every patron condition requires victory'
  );
  for (const thumb of VERDICTS) {
    const request = makeRequest({ condition: 'verdict', requiredVerdict: thumb });
    for (const given of VERDICTS) {
      assert.equal(
        evaluatePatronRequest(request, verdictOutcome(given)),
        given === thumb,
        `${thumb}: ${given} ${given === thumb ? 'meets' : 'misses'} the card`
      );
    }
  }
  // Missing or bogus named thumbs never pay, even against a matching outcome string.
  const nameless = makeRequest({ condition: 'verdict' });
  assert.equal(evaluatePatronRequest(nameless, verdictOutcome('spare')), false);
  const bogusThumb = makeRequest({ condition: 'verdict', requiredVerdict: 'bogus' as 'spare' });
  assert.equal(evaluatePatronRequest(bogusThumb, verdictOutcome('bogus')), false);
  // Non-verdict conditions ignore the thumb entirely.
  const plainVictory = makeRequest({ condition: 'victory' });
  assert.equal(evaluatePatronRequest(plainVictory, verdictOutcome('slay')), true);
  const plainSpectacle = makeRequest({ condition: 'spectacle', minSpectacle: 60 });
  assert.equal(evaluatePatronRequest(plainSpectacle, { victory: true, spectacle: 60, crowdDemandMet: false, spectacleVerdict: 'spare' }), true);
}],
  ['W2-MACH-97-01: generation is seed-only, names a real thumb on every verdict card and posts them rarer', () => {
  const rivals = fourRivals();
  const campaign = baseCampaign();
  // Determinism: the same inputs produce the same cards, requiredVerdict included.
  for (const [season, cycle] of [[1, 0], [2, 7], [3, 19]] as const) {
    assert.deepEqual(
      generatePatronRequests(campaign, season, cycle, rivals),
      generatePatronRequests(campaign, season, cycle, rivals)
    );
  }
  // Sweep: every card is well formed; verdict cards carry one real thumb only.
  const counts: Record<string, number> = {};
  const thumbs: Record<string, number> = {};
  let total = 0;
  for (let season = 1; season <= 3; season += 1) {
    for (let cycle = 0; cycle < 40; cycle += 1) {
      const requests = generatePatronRequests(campaign, season, cycle, rivals);
      const again = generatePatronRequests(campaign, season, cycle, rivals);
      assert.deepEqual(again, requests, `season ${season} cycle ${cycle} is deterministic`);
      for (const request of requests) {
        total += 1;
        assert.ok(CONDITIONS.includes(request.condition), `known condition ${request.condition}`);
        if (request.condition === 'verdict') {
          assert.ok(
            request.requiredVerdict === 'spare' || request.requiredVerdict === 'slay' || request.requiredVerdict === 'humiliate',
            'a verdict card always carries a real named thumb'
          );
          thumbs[request.requiredVerdict] = (thumbs[request.requiredVerdict] ?? 0) + 1;
          assert.equal(request.minSpectacle, 0, 'a verdict card has no spectacle floor');
        } else {
          assert.equal('requiredVerdict' in request, false, `${request.condition} rows carry no named thumb`);
        }
        counts[request.condition] = (counts[request.condition] ?? 0) + 1;
      }
    }
  }
  assert.equal(total, 240, 'two cards per cycle across 3 seasons × 40 cycles');
  assert.ok((counts.verdict ?? 0) > 0, 'verdict cards are actually posted');
  assert.ok((counts.victory ?? 0) > counts.verdict, 'verdict is rarer than victory');
  assert.ok((counts.spectacle ?? 0) > counts.verdict, 'verdict is rarer than spectacle');
  assert.ok((counts.crowd_demand ?? 0) > counts.verdict, 'verdict is rarer than crowd_demand');
  for (const thumb of VERDICTS) assert.ok((thumbs[thumb] ?? 0) > 0, `${thumb} thumbs are asked for`);
  // Seed-only: no clock and no Math.random in the patronage engine.
  const source = readFileSync(new URL('./arenaPatronage.ts', import.meta.url), 'utf8');
  assert.equal(/Math\.random\s*\(|Date\.now\s*\(|new Date\s*\(/.test(source), false, 'no clock, no Math.random');
}],
  ['W2-MACH-97-01: the condition line names the thumb and the board shows its refusal price', () => {
  assert.equal(
    patronRequestConditionLine(makeRequest({ condition: 'verdict', requiredVerdict: 'humiliate' })),
    'Win under The Burning Sand and give the thumb they ask: humiliate'
  );
  assert.equal(
    patronRequestConditionLine(makeRequest({ stipulationId: 'no_quarter', condition: 'verdict', requiredVerdict: 'slay' })),
    'Win under No Quarter and give the thumb they ask: slay'
  );
  assert.equal(
    patronRequestConditionLine(makeRequest({ condition: 'verdict', requiredVerdict: 'spare' })),
    'Win under The Burning Sand and give the thumb they ask: spare'
  );
  assert.equal(
    patronRequestConditionLine(makeRequest({ condition: 'verdict' })),
    'Win under The Burning Sand and give the thumb they ask',
    'a nameless verdict row promises no thumb'
  );
  const board = readFileSync(new URL('../components/ArenaSeasonBoard.tsx', import.meta.url), 'utf8');
  assert.match(board, /import \{[\s\S]{0,120}PATRON_DEFIANCE_FAVOR[\s\S]{0,160}from '\.\.\/game\/arenaPatronage'/, 'the board imports the refusal price');
  assert.match(board, /request\.condition === 'verdict'[\s\S]{0,80}refused −\$\{PATRON_DEFIANCE_FAVOR\}/, 'verdict rows show the refused −4 price');
  assert.match(board, /\{patronRequestConditionLine\(request\)\}/, 'the board renders the condition line that names the thumb');
}],
  ['W2-PSY-98A: stagedPatronAsk keys the one staged request by its id for the bout HUD', () => {
  // No season, no requests: nothing to show.
  assert.equal(stagedPatronAsk(baseCampaign()), null, 'a campaign without a season has no staged ask');
  assert.equal(stagedPatronAsk(campaignWithRequests([])), null, 'an empty request list has no staged ask');
  assert.equal(
    stagedPatronAsk(campaignWithRequests([makeRequest({ id: 'r_open', status: 'open' })])),
    null,
    'an open (not yet staged) request is not on the sand'
  );
  const staged = makeRequest({
    id: 'r_staged_verdict',
    condition: 'verdict',
    requiredVerdict: 'slay',
    status: 'staged',
  });
  const campaign = campaignWithRequests([
    makeRequest({ id: 'r_open', status: 'open' }),
    staged,
    makeRequest({ id: 'r_met', status: 'met' }),
  ]);
  const ask = stagedPatronAsk(campaign);
  assert.ok(ask, 'a staged request yields an ask');
  assert.equal(ask.requestId, 'r_staged_verdict', 'the ask is keyed by the request id the card carries');
  assert.equal(ask.patronName, 'Aurelia Vex');
  assert.equal(ask.conditionLine, patronRequestConditionLine(staged), 'the ask reuses the board condition line verbatim');
  assert.equal(ask.requiredVerdict, 'slay', 'a verdict condition exposes its named thumb');
  // Other conditions never name a thumb — even a legacy row with a stray field.
  const crowdDemand = makeRequest({ id: 'r_crowd', condition: 'crowd_demand', status: 'staged' });
  assert.equal(stagedPatronAsk(campaignWithRequests([crowdDemand]))?.requiredVerdict, null);
  const legacy = makeRequest({ id: 'r_legacy', condition: 'verdict', status: 'staged' });
  const legacyAsk = stagedPatronAsk(campaignWithRequests([legacy]));
  assert.ok(legacyAsk && legacyAsk.requiredVerdict === null, 'a nameless verdict row has no named thumb');
  assert.equal(legacyAsk.conditionLine, 'Win under The Burning Sand and give the thumb they ask');
  // Read-only: the campaign's requests are untouched.
  assert.equal(campaign.arenaSeason?.patronRequests[1].status, 'staged');
  assert.deepEqual(campaign.arenaSeason?.patronRequests.map((r) => r.id), ['r_open', 'r_staged_verdict', 'r_met']);
}],
];














test('arenaPatronage.test.ts — 18 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaPatronage.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
