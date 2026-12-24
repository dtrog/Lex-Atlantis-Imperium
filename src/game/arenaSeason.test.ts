// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Ludus Magni — the Patron Season (Wave 6) engine tests.
 *
 * Covers normalization, the programme/finale lifecycle, patron met/failed/lapse
 * settlement, the literal laurel table, once-only payouts and the standings /
 * next-action selectors.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_SEASON_CHAMPION_FERVOR,
  ARENA_SEASON_CHAMPION_PURSE,
  ARENA_SEASON_FORFEIT_FERVOR,
  ARENA_SEASON_HONOUR_CAP,
  ARENA_SEASON_PROGRAMME_CYCLES,
  ARENA_SEASON_RIVAL_COUNT,
  ARENA_SEASON_RUNNER_UP_FERVOR,
  ARENA_SEASON_RUNNER_UP_PURSE,
  arenaSeasonFinaleRival,
  arenaSeasonNextAction,
  arenaSeasonStandings,
  normalizeArenaSeason,
  openArenaSeason,
  recordArenaSeasonBout,
  stageArenaSeasonCard,
  stepArenaSeason,
} from './arenaSeason';
import {
  arenaStipulationStipend,
  ARENA_STIPULATIONS,
} from './arenaStipulations';
import { evaluatePatronRequest } from './arenaPatronage';
import { normalizeArenaRecord } from './arenaCircuitEngine';
import { opponentFromRival } from './arenaRivals';
import {
  ensureLivingWorld,
  nationRelationValue,
  WORLD_PLAYER_ACTOR_ID,
} from './livingWorld/model';
import { createInitialCampaign } from './strategyEngine';
import type {
  ArenaPatronRequest,
  ArenaSeasonCard,
  ArenaSeasonState,
  CampaignState,
  CombatOutcome,
  RivalChampion,
  SpectacleGrade,
  SpectacleGradeId,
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

/** A vetted magistrate at cycle 3 (deriveProgressionStage needs the flag). */
function magistrate(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 3,
    vetting: { ...base.vetting, completed: true },
    ...overrides,
  };
}

function outcome(overrides: Partial<CombatOutcome> = {}): CombatOutcome {
  return {
    victory: true,
    nationId: 'europa',
    missionType: 'gladiator_games',
    turnsTaken: 3,
    combosTriggered: 0,
    enemiesDefeated: 1,
    regulatorsAssassinated: 0,
    xpEarned: 100,
    dinariiEarned: 0,
    lootDrop: null,
    materialsEarned: {},
    ...overrides,
  };
}

function grade(gradeId: SpectacleGradeId): SpectacleGrade {
  // recordArenaSeasonBout only reads `.grade`; the rest is cosmetic here.
  return { grade: gradeId } as SpectacleGrade;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function opened(overrides: Partial<CampaignState> = {}): CampaignState {
  const res = openArenaSeason(magistrate(overrides));
  assert.equal(res.ok, true, res.message);
  assert.ok(res.campaign.arenaSeason);
  return res.campaign;
}

function stateOf(campaign: CampaignState): ArenaSeasonState {
  assert.ok(campaign.arenaSeason, 'campaign has a season');
  return campaign.arenaSeason;
}

function agentRequest(campaign: CampaignState): ArenaPatronRequest {
  const request = stateOf(campaign).patronRequests.find((r) => r.patronKind === 'agent');
  assert.ok(request, 'an agent patron request exists');
  return request;
}

function nationRequest(campaign: CampaignState): ArenaPatronRequest {
  const request = stateOf(campaign).patronRequests.find((r) => r.patronKind === 'nation');
  assert.ok(request, 'a nation patron request exists');
  return request;
}

function patchRequest(
  campaign: CampaignState,
  requestId: string,
  patch: Partial<ArenaPatronRequest>
): CampaignState {
  const state = stateOf(campaign);
  return {
    ...campaign,
    arenaSeason: {
      ...state,
      patronRequests: state.patronRequests.map((r) =>
        r.id === requestId ? { ...r, ...patch } : r
      ),
    },
  };
}

function setLoyalty(campaign: CampaignState, agentId: string, loyalty: number): CampaignState {
  return {
    ...campaign,
    autonomousAgents: campaign.autonomousAgents.map((a) =>
      a.id === agentId ? { ...a, loyalty } : a
    ),
  };
}

function loyaltyOf(campaign: CampaignState, agentId: string): number {
  return campaign.autonomousAgents.find((a) => a.id === agentId)?.loyalty ?? -1;
}

function relationTo(campaign: CampaignState, nationId: string): number {
  return nationRelationValue(ensureLivingWorld(campaign), WORLD_PLAYER_ACTOR_ID, nationId);
}

function stagePatron(campaign: CampaignState, requestId: string) {
  const res = stageArenaSeasonCard(campaign, { kind: 'patron', requestId });
  assert.equal(res.ok, true, res.message);
  assert.ok(res.launch && res.launch.kind === 'patron');
  return res;
}

/** Step the campaign to the finale at startCycle + 3 with the given laurels. */
function enterFinale(laurels = 99): CampaignState {
  const c = opened();
  const boosted: CampaignState = {
    ...c,
    cycle: stateOf(c).startCycle + ARENA_SEASON_PROGRAMME_CYCLES,
    arenaSeason: { ...stateOf(c), laurels },
  };
  const stepped = stepArenaSeason(boosted);
  assert.equal(stateOf(stepped).phase, 'finale', 'player should have qualified');
  assert.ok(stateOf(stepped).finale);
  return stepped;
}

function stageFinale(campaign: CampaignState) {
  const res = stageArenaSeasonCard(campaign, { kind: 'finale' });
  assert.equal(res.ok, true, res.message);
  assert.ok(res.launch && res.launch.kind === 'finale');
  return res;
}

function cardOutcome(
  launch: { opponent: CombatOutcome['arenaOpponent']; stipulationId: CombatOutcome['arenaStipulation']; card: ArenaSeasonCard },
  patch: Partial<CombatOutcome> = {}
): CombatOutcome {
  return outcome({
    arenaOpponent: launch.opponent,
    arenaStipulation: launch.stipulationId,
    arenaSeasonCard: launch.card,
    ...patch,
  });
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['season constants match the contract', () => {
  assert.equal(ARENA_SEASON_PROGRAMME_CYCLES, 3);
  assert.equal(ARENA_SEASON_RIVAL_COUNT, 4);
  assert.equal(ARENA_SEASON_CHAMPION_PURSE, 150);
  assert.equal(ARENA_SEASON_RUNNER_UP_PURSE, 60);
  assert.equal(ARENA_SEASON_CHAMPION_FERVOR, 10);
  assert.equal(ARENA_SEASON_RUNNER_UP_FERVOR, 2);
  assert.equal(ARENA_SEASON_FORFEIT_FERVOR, -5);
  assert.equal(ARENA_SEASON_HONOUR_CAP, 6);
}],
  ['normalizeArenaSeason returns undefined for missing/invalid input and never throws', () => {
  const junk: unknown[] = [
    undefined,
    null,
    0,
    42,
    'season',
    true,
    [],
    [1, 2, 3],
    {},
    { junk: true },
    { version: 1, phase: 'programme' }, // no season number
    { seasonIndex: 0 },
    { seasonIndex: -4 },
    { seasonIndex: '2' },
    { seasonIndex: Number.NaN },
    { seasonIndex: Infinity },
    () => 1,
    Symbol('x'),
  ];
  for (const value of junk) {
    assert.equal(normalizeArenaSeason(value), undefined, `expected undefined for ${String(value)}`);
  }
  const throwing = {
    seasonIndex: 1,
    get rivals(): unknown {
      throw new Error('boom');
    },
  };
  assert.equal(normalizeArenaSeason(throwing), undefined, 'throwing getter is contained');
}],
  ['normalizeArenaSeason repairs core fields and strips unknown extras', () => {
  const normalized = normalizeArenaSeason({
    version: 7,
    seasonIndex: 4.9,
    phase: 'nonsense',
    startCycle: -5,
    lastStepCycle: Number.NaN,
    laurels: -2,
    playerSeasonWins: 'three',
    unknown: 'strip me',
  });
  assert.ok(normalized);
  assert.deepEqual(Object.keys(normalized).sort(), [
    'finale',
    'honours',
    'lastResult',
    'lastSeason',
    'lastStepCycle',
    'laurels',
    'patronRequests',
    'phase',
    'playerSeasonWins',
    'rivals',
    'seasonIndex',
    'startCycle',
    'version',
  ]);
  assert.equal(normalized.version, 1);
  assert.equal(normalized.seasonIndex, 4);
  assert.equal(normalized.phase, 'programme');
  assert.equal(normalized.startCycle, 0);
  assert.equal(normalized.lastStepCycle, 0);
  assert.equal(normalized.laurels, 0);
  assert.equal(normalized.playerSeasonWins, 0);
  assert.deepEqual(normalized.rivals, []);
  assert.deepEqual(normalized.patronRequests, []);
  assert.equal(normalized.finale, null);
  assert.equal(normalized.lastResult, null);
  assert.equal(normalized.lastSeason, null);
  assert.deepEqual(normalized.honours, []);
  assert.equal('unknown' in normalized, false);
  assert.deepEqual(normalizeArenaSeason(normalized), normalized, 'idempotent');
}],
  ['normalizeArenaSeason repairs rivals, drops unusable entries and caps the roster', () => {
  const good = {
    id: 'rival_a',
    agentId: ' agent_a ',
    name: 'Aurelia-VII',
    epithet: 'The Bronze Bull',
    nationId: 'europa',
    nationName: 'Europa',
    styleId: 'murmillo',
    bouts: 5,
    wins: 3,
    bestSpectacle: 150,
    titles: ['one', 'two', 7, '', 'two'],
    seasonLaurels: 4.8,
    seasonBouts: 2,
    seasonWins: 1,
    showcaseCycle: 3,
    lastShowcaseLine: 'Won at the Ostian gate.',
    junkField: true,
  };
  const normalized = normalizeArenaSeason({
    seasonIndex: 1,
    rivals: [
      good,
      { ...good, id: 'rival_a', name: 'duplicate' },
      { ...good, id: 'rival_bad_style', styleId: 'not-a-style' },
      { ...good, id: '' },
      null,
      'rival',
      {
        ...good,
        id: 'rival_b',
        agentId: '',
        nationId: 99,
        nationName: '',
        name: 123,
        epithet: null,
        bestSpectacle: -4,
        bouts: -2,
        titles: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'],
        seasonLaurels: -1,
      },
      { ...good, id: 'rival_c' },
      { ...good, id: 'rival_d' },
      { ...good, id: 'rival_e' },
    ],
  });
  assert.ok(normalized);
  assert.equal(normalized.rivals.length, 4, 'roster capped at four');
  assert.deepEqual(
    normalized.rivals.map((r) => r.id),
    ['rival_a', 'rival_b', 'rival_c', 'rival_d']
  );
  const a = normalized.rivals[0];
  assert.equal(a.agentId, 'agent_a');
  assert.equal(a.bestSpectacle, 100, 'bestSpectacle clamped');
  assert.equal(a.seasonLaurels, 4, 'floored');
  assert.deepEqual(a.titles, ['one', 'two'], 'non-strings and duplicates dropped');
  assert.equal('junkField' in a, false);
  const b = normalized.rivals[1];
  assert.equal(b.agentId, null);
  assert.equal(b.nationId, null);
  assert.equal(b.nationName, 'The Free Sands');
  assert.equal(b.name, 'rival_b');
  assert.equal(b.epithet, '');
  assert.equal(b.bestSpectacle, 0);
  assert.equal(b.bouts, 0);
  assert.equal(b.titles.length, 8, 'titles capped at eight');
  assert.equal(b.seasonLaurels, 0);
  assert.deepEqual(normalizeArenaSeason(normalized), normalized, 'idempotent');
}],
  ['normalizeArenaSeason repairs patron requests, clamps numbers, drops dangling live cards', () => {
  const c = opened();
  const season = stateOf(c);
  const base = season.patronRequests[0];
  const rivalId = season.rivals[0].id;
  const mk = (overrides: Partial<ArenaPatronRequest> & { id: string }): ArenaPatronRequest => ({
    ...base,
    rivalId,
    cycle: 3,
    expiresCycle: 3,
    ...overrides,
  });
  const dirty: ArenaPatronRequest[] = [
    mk({ id: 'pay_high', payDinarii: 999, favor: 99, minSpectacle: 150 }),
    mk({ id: 'pay_low', payDinarii: 1, favor: 0, minSpectacle: -20, cycle: -4, expiresCycle: 3.9 }),
    mk({ id: 'pay_high', payDinarii: 50 }), // duplicate id
    mk({ id: 'bad_status', status: 'bogus' as ArenaPatronRequest['status'] }),
    mk({ id: 'bad_condition', condition: 'bogus' as ArenaPatronRequest['condition'] }),
    mk({ id: 'bad_kind', patronKind: 'bogus' as ArenaPatronRequest['patronKind'] }),
    mk({ id: 'bad_stip', stipulationId: 'bogus' as ArenaPatronRequest['stipulationId'] }),
    mk({ id: 'bad_pay', payDinarii: Number.NaN }),
    mk({ id: 'no_patron', patronId: '' }),
    mk({ id: 'dangling_live', rivalId: 'ghost' }),
    mk({ id: 'dangling_dead', rivalId: 'ghost', status: 'met' }),
    mk({ id: 'extra', junk: true } as ArenaPatronRequest & { junk: boolean }),
  ];
  const normalized = normalizeArenaSeason({ seasonIndex: season.seasonIndex, rivals: season.rivals, patronRequests: dirty });
  assert.ok(normalized);
  const ids = normalized.patronRequests.map((r) => r.id);
  assert.ok(ids.includes('pay_high'));
  assert.ok(ids.includes('pay_low'));
  assert.ok(ids.includes('dangling_dead'), 'resolved cards may reference a retired rival');
  assert.equal(ids.includes('dangling_live'), false, 'live dangling cards are dropped');
  for (const dropped of ['bad_status', 'bad_condition', 'bad_kind', 'bad_stip', 'bad_pay', 'no_patron']) {
    assert.equal(ids.includes(dropped), false, `${dropped} dropped`);
  }
  assert.equal(ids.filter((id) => id === 'pay_high').length, 1, 'duplicate ids dropped');
  const high = normalized.patronRequests.find((r) => r.id === 'pay_high')!;
  assert.equal(high.payDinarii, 90);
  assert.equal(high.favor, 10);
  assert.equal(high.minSpectacle, 100);
  assert.equal(high.cycle, 3);
  const low = normalized.patronRequests.find((r) => r.id === 'pay_low')!;
  assert.equal(low.payDinarii, 40);
  assert.equal(low.favor, 1);
  assert.equal(low.minSpectacle, 0);
  assert.equal(low.cycle, 0);
  assert.equal(low.expiresCycle, 3);
  const extra = normalized.patronRequests.find((r) => r.id === 'extra');
  assert.ok(extra);
  assert.equal('junk' in extra, false);
  assert.deepEqual(normalizeArenaSeason(normalized), normalized, 'idempotent');
}],
  ['normalizeArenaSeason caps the request ledger at eight and live cards at four', () => {
  const c = opened();
  const season = stateOf(c);
  const base = season.patronRequests[0];
  const mk = (index: number, status: ArenaPatronRequest['status']): ArenaPatronRequest => ({
    ...base,
    id: `req_${index}`,
    rivalId: season.rivals[index % season.rivals.length].id,
    status,
    cycle: index,
    expiresCycle: index,
  });
  const many = [
    mk(0, 'met'),
    mk(1, 'failed'),
    mk(2, 'lapsed'),
    mk(3, 'met'),
    mk(4, 'open'),
    mk(5, 'open'),
    mk(6, 'staged'),
    mk(7, 'open'),
    mk(8, 'open'),
    mk(9, 'staged'),
  ];
  const normalized = normalizeArenaSeason({
    seasonIndex: 1,
    rivals: season.rivals,
    patronRequests: many,
  });
  assert.ok(normalized);
  assert.ok(normalized.patronRequests.length <= 8, 'ledger capped at eight');
  const live = normalized.patronRequests.filter((r) => r.status === 'open' || r.status === 'staged');
  assert.ok(live.length <= 4, 'live cards capped at four');
  assert.ok(live.some((r) => r.id === 'req_7'), 'newer live cards are kept over older ones');
}],
  ['normalizeArenaSeason validates the finale and repairs recap/result/honours', () => {
  const season = stateOf(opened());
  const rivalId = season.rivals[0].id;
  const withFinale = normalizeArenaSeason({
    seasonIndex: 2,
    rivals: season.rivals,
    finale: { rivalId, stipulationId: 'beast_gate', offeredCycle: -3, expiresCycle: 2.9, junk: 1 },
  });
  assert.ok(withFinale?.finale);
  assert.deepEqual(withFinale.finale, {
    rivalId,
    stipulationId: 'beast_gate',
    offeredCycle: 0,
    expiresCycle: 2,
  });
  for (const bad of [
    { rivalId: 'ghost', stipulationId: 'beast_gate', offeredCycle: 1, expiresCycle: 2 },
    { rivalId, stipulationId: 'bogus', offeredCycle: 1, expiresCycle: 2 },
    { rivalId, offeredCycle: 1, expiresCycle: 2 },
    'finale',
    [],
  ]) {
    const normalized = normalizeArenaSeason({ seasonIndex: 2, rivals: season.rivals, finale: bad });
    assert.equal(normalized?.finale, null, `bad finale ${JSON.stringify(bad)} -> null`);
  }

  const normalized = normalizeArenaSeason({
    seasonIndex: 2,
    rivals: season.rivals,
    lastResult: { cycle: -1, title: 7, detail: 'A good day.', laurelsDelta: 3.6, victory: 'yes', extra: 1 },
    lastSeason: {
      seasonIndex: 0,
      cycle: -2,
      champion: 1,
      runnerUp: true,
      forfeited: null,
      qualified: 'yes',
      laurels: -4,
      opponentName: 9,
      purse: -5,
      note: 2,
      extra: 1,
    },
    honours: [
      { seasonIndex: 1, title: 'First', cycle: 4, champion: true, extra: 1 },
      { seasonIndex: 'bad', title: 'bad', cycle: 1, champion: true },
      { seasonIndex: 2, title: '', cycle: 1, champion: true },
      { seasonIndex: 3, title: 'NoChampion', cycle: 1, champion: 'yes' },
      null,
      'x',
    ],
  });
  assert.ok(normalized);
  assert.deepEqual(normalized.lastResult, {
    cycle: 0,
    title: '',
    detail: 'A good day.',
    laurelsDelta: 3,
  });
  assert.equal('victory' in normalized.lastResult!, false);
  assert.deepEqual(normalized.lastSeason, {
    seasonIndex: 1,
    cycle: 0,
    champion: false,
    runnerUp: true,
    forfeited: false,
    qualified: false,
    laurels: 0,
    opponentName: '',
    purse: 0,
    note: '',
  });
  assert.deepEqual(normalized.honours, [
    { seasonIndex: 1, title: 'First', cycle: 4, champion: true },
  ]);
  assert.equal(normalizeArenaSeason({ seasonIndex: 1, lastResult: 'nope', lastSeason: 4 })?.lastResult, null);
  assert.equal(normalizeArenaSeason({ seasonIndex: 1, lastResult: 'nope', lastSeason: 4 })?.lastSeason, null);
}],
  ['normalizeArenaSeason keeps honours newest-first capped at six', () => {
  const honours = Array.from({ length: 9 }, (_, i) => ({
    seasonIndex: i + 1,
    title: `T${i + 1}`,
    cycle: i,
    champion: i % 2 === 0,
  }));
  const normalized = normalizeArenaSeason({ seasonIndex: 9, honours });
  assert.ok(normalized);
  assert.equal(normalized.honours.length, 6);
  assert.deepEqual(
    normalized.honours.map((h) => h.title),
    ['T1', 'T2', 'T3', 'T4', 'T5', 'T6']
  );
}],
  ['normalizeArenaSeason is the identity on an engine-produced state, pure and idempotent', () => {
  const c = opened();
  const before = clone(c.arenaSeason);
  const normalized = normalizeArenaSeason(c.arenaSeason);
  assert.deepEqual(normalized, c.arenaSeason);
  assert.deepEqual(c.arenaSeason, before, 'input state was not mutated');
  assert.deepEqual(normalizeArenaSeason(normalized), normalized);
  // Extra fields are stripped from an engine state too.
  const extra = { ...c.arenaSeason!, junkField: 'x' };
  const clean = normalizeArenaSeason(extra);
  assert.deepEqual(clean, c.arenaSeason);
  assert.equal('junkField' in clean!, false);
}],
  ['openArenaSeason is gated at magistrate and refuses a live season', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(base.vetting.completed, false);
  const refused = openArenaSeason(base);
  assert.equal(refused.ok, false);
  assert.equal(refused.campaign, base, 'below-magistrate campaign is returned unchanged');
  assert.ok(refused.message.length > 0);

  const live = opened();
  const again = openArenaSeason(live);
  assert.equal(again.ok, false);
  assert.equal(again.campaign, live);
  assert.ok(again.message.length > 0);

  const final = enterFinale();
  assert.equal(final.arenaSeason!.phase, 'finale');
  assert.equal(openArenaSeason(final).ok, false, 'a live finale is still a live season');
}],
  ['openArenaSeason creates a deterministic four-rival programme with showcases and cards', () => {
  const c = magistrate();
  const snapshot = clone(c);
  const res = openArenaSeason(c);
  assert.equal(res.ok, true);
  assert.deepEqual(c, snapshot, 'open does not mutate the input campaign');
  const state = stateOf(res.campaign);
  assert.equal(state.version, 1);
  assert.equal(state.seasonIndex, 1);
  assert.equal(state.phase, 'programme');
  assert.equal(state.startCycle, c.cycle);
  assert.equal(state.lastStepCycle, c.cycle);
  assert.equal(state.laurels, 0);
  assert.equal(state.playerSeasonWins, 0);
  assert.equal(state.finale, null);
  assert.equal(state.lastResult, null);
  assert.equal(state.lastSeason, null);
  assert.deepEqual(state.honours, []);
  assert.equal(state.rivals.length, 4);
  assert.equal(new Set(state.rivals.map((r) => r.id)).size, 4);
  assert.equal(state.patronRequests.length, 2, 'one agent and one nation card');
  assert.deepEqual(
    state.patronRequests.map((r) => r.patronKind).sort(),
    ['agent', 'nation']
  );
  for (const request of state.patronRequests) {
    assert.equal(request.seasonIndex, 1);
    assert.equal(request.cycle, c.cycle);
    assert.equal(request.expiresCycle, c.cycle);
    assert.equal(request.status, 'open');
    assert.equal(request.outcomeNote, '');
    assert.ok(state.rivals.some((r) => r.id === request.rivalId));
    assert.ok((['burning_sand', 'beast_gate', 'no_quarter'] as string[]).includes(request.stipulationId));
    assert.ok(request.payDinarii >= 40 && request.payDinarii <= 90);
  }
  assert.equal(new Set(state.patronRequests.map((r) => r.rivalId)).size, 2, 'distinct rival headliners');
  for (const rival of state.rivals) {
    assert.equal(rival.showcaseCycle, c.cycle, 'one showcase round was simulated');
    assert.equal(rival.seasonBouts, 1);
    assert.equal(rival.bouts, 1);
    assert.ok(rival.lastShowcaseLine.length > 0);
  }
  const second = openArenaSeason(magistrate());
  assert.deepEqual(stateOf(second.campaign), state, 'same input -> identical season');
  assert.notEqual(res.campaign, c);
}],
  ['openArenaSeason may recycle a closed season: career and titles survive, season counters reset', () => {
  const c = opened();
  const closedState: ArenaSeasonState = {
    ...stateOf(c),
    phase: 'closed',
    laurels: 22,
    playerSeasonWins: 5,
    lastSeason: {
      seasonIndex: 1,
      cycle: 6,
      champion: true,
      runnerUp: false,
      forfeited: false,
      qualified: true,
      laurels: 22,
      opponentName: 'Aurelia-VII',
      purse: 150,
      note: 'Champion.',
    },
    lastResult: { cycle: 6, title: 'Champion', detail: 'Won.', laurelsDelta: 0, victory: true },
    honours: [{ seasonIndex: 1, title: 'Ludus Magnus, Season 1', cycle: 6, champion: true }],
    rivals: stateOf(c).rivals.map((rival, index) => ({
      ...rival,
      bouts: 9 + index,
      wins: 5,
      bestSpectacle: 77,
      titles: index === 0 ? ['Old Title'] : [],
      seasonBouts: 3,
      seasonWins: 2,
      seasonLaurels: 8,
      showcaseCycle: 6,
      lastShowcaseLine: 'old line',
    })),
  };
  const closedCampaign: CampaignState = {
    ...c,
    cycle: 7,
    arenaSeason: closedState,
  };
  const before = clone(closedCampaign);
  const res = openArenaSeason(closedCampaign);
  assert.equal(res.ok, true, res.message);
  assert.deepEqual(closedCampaign, before, 'input unchanged');
  const state = stateOf(res.campaign);
  assert.equal(state.seasonIndex, 2);
  assert.equal(state.phase, 'programme');
  assert.equal(state.startCycle, 7);
  assert.equal(state.lastStepCycle, 7);
  assert.equal(state.laurels, 0);
  assert.equal(state.playerSeasonWins, 0);
  assert.equal(state.lastResult, null);
  assert.deepEqual(state.lastSeason, closedState.lastSeason);
  assert.deepEqual(state.honours, closedState.honours);
  assert.equal(state.rivals.length, 4);
  for (let i = 0; i < state.rivals.length; i += 1) {
    const beforeRival = closedState.rivals[i];
    const afterRival = state.rivals[i];
    assert.equal(afterRival.id, beforeRival.id, 'roster retained');
    assert.equal(afterRival.agentId, beforeRival.agentId);
    assert.equal(afterRival.styleId, beforeRival.styleId);
    assert.equal(afterRival.bouts, beforeRival.bouts + 1, 'career bouts carried, new showcase added');
    assert.equal(afterRival.wins, beforeRival.wins + (afterRival.seasonWins === 1 ? 1 : 0));
    assert.ok(afterRival.bestSpectacle >= beforeRival.bestSpectacle);
    assert.deepEqual(afterRival.titles, beforeRival.titles, 'titles carried');
    assert.equal(afterRival.seasonBouts, 1, 'season counters reset then one showcase');
    assert.ok(Number.isFinite(afterRival.seasonLaurels));
    assert.ok(afterRival.seasonLaurels === 3 || afterRival.seasonLaurels === 4 || afterRival.seasonLaurels <= 1);
    assert.equal(afterRival.showcaseCycle, 7);
    assert.notEqual(afterRival.lastShowcaseLine, 'old line');
  }
  assert.equal(state.patronRequests.length, 2);
  assert.ok(state.patronRequests.every((r) => r.cycle === 7 && r.status === 'open'));
}],
  ['stepArenaSeason is inert below magistrate and opens Season 1 at magistrate', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(stepArenaSeason(base), base, 'citizen return is the same campaign');
  assert.equal(base.arenaSeason, undefined);

  const c = magistrate();
  const after = stepArenaSeason(c);
  assert.equal(stateOf(after).seasonIndex, 1);
  assert.equal(stateOf(after).phase, 'programme');
  assert.equal(stateOf(after).startCycle, c.cycle);
  assert.equal(stateOf(after).lastStepCycle, c.cycle);
  assert.equal(stateOf(after).rivals.length, 4);
  assert.equal(stateOf(after).patronRequests.length, 2);
  assert.equal(after.cycle, c.cycle, 'open does not advance the clock');
}],
  ['stepArenaSeason has a walkover guard for any repeat call in the same cycle', () => {
  const c = opened();
  assert.equal(stepArenaSeason(c), c, 'same-cycle programme step returns the same object');
  const c1: CampaignState = { ...c, cycle: c.cycle + 1 };
  const stepped = stepArenaSeason(c1);
  assert.notEqual(stepped, c1);
  assert.equal(stepArenaSeason(stepped), stepped, 'repeat call for the new cycle is identical');
  assert.equal(stateOf(stepped).lastStepCycle, c1.cycle);
}],
  ['stepArenaSeason at C+1 lapses cards once, showcases rivals, posts fresh cards and seeds ledgers', () => {
  const c = opened();
  assert.equal(c.livingWorld?.relations.length ?? 0, 0, 'fixture starts with an empty living world');
  assert.equal(c.livingWorld?.bonds.length ?? 0, 0);
  const reqAgent = agentRequest(c);
  const reqNation = nationRequest(c);
  let prepared = setLoyalty(c, reqAgent.patronId, 40);
  prepared = patchRequest(prepared, reqAgent.id, { status: 'staged' });
  const relationBefore = relationTo(prepared, reqNation.patronId);
  const nextCycle = prepared.cycle + 1;
  const before = clone(prepared);
  const stepped = stepArenaSeason({ ...prepared, cycle: nextCycle });
  assert.deepEqual(prepared, before, 'input campaign unchanged');
  const state = stateOf(stepped);
  assert.equal(state.phase, 'programme');
  assert.equal(state.lastStepCycle, nextCycle);
  assert.equal(state.startCycle, 3);
  const oldAgent = state.patronRequests.find((r) => r.id === reqAgent.id)!;
  assert.equal(oldAgent.status, 'lapsed');
  assert.ok(oldAgent.outcomeNote.length > 0);
  assert.equal(state.patronRequests.find((r) => r.id === reqNation.id)!.status, 'lapsed');
  assert.equal(loyaltyOf(stepped, reqAgent.patronId), 38, 'agent patron favor −2 exactly once');
  assert.equal(relationTo(stepped, reqNation.patronId), relationBefore - 2, 'nation patron favor −2');
  assert.equal(state.patronRequests.filter((r) => r.status === 'open').length, 2, 'fresh cards posted');
  for (const request of state.patronRequests.filter((r) => r.status === 'open')) {
    assert.equal(request.cycle, nextCycle);
    assert.equal(request.expiresCycle, nextCycle);
    assert.ok(state.rivals.some((r) => r.id === request.rivalId));
  }
  assert.equal(state.patronRequests.length, 4);
  assert.equal(new Set(state.patronRequests.map((r) => r.id)).size, 4);
  for (const rival of state.rivals) {
    assert.equal(rival.showcaseCycle, nextCycle, 'every rival showcased the new cycle');
    assert.equal(rival.seasonBouts, 2);
    assert.equal(rival.bouts, 2);
  }
  assert.ok((stepped.livingWorld?.relations.length ?? 0) > 0, 'relations seeded before the first lapse write');
  assert.ok((stepped.livingWorld?.bonds.length ?? 0) > 0, 'bonds seeded before the first lapse write');
  const replay = stepArenaSeason(stepped);
  assert.equal(replay, stepped, 'same-cycle replay is inert');
  assert.equal(loyaltyOf(replay, reqAgent.patronId), 38, 'no double lapse');
  assert.equal(relationTo(replay, reqNation.patronId), relationBefore - 2);
}],
  ['stepArenaSeason at C+2 posts round 3 cards; at C+3 it turns the top two into the Grand Munus', () => {
  const c = opened();
  const c4: CampaignState = { ...c, cycle: c.cycle + 1 };
  const s4 = stepArenaSeason(c4);
  const s5 = stepArenaSeason({ ...s4, cycle: c4.cycle + 1 });
  let state = stateOf(s5);
  assert.equal(state.phase, 'programme');
  assert.equal(state.lastStepCycle, c.cycle + 2);
  const round3 = state.patronRequests.filter((r) => r.cycle === c.cycle + 2);
  assert.equal(round3.length, 2);
  assert.ok(state.patronRequests.length <= 8, 'request ledger capped at eight');
  assert.ok(
    state.patronRequests.filter((r) => r.status === 'open' || r.status === 'staged').length <= 4,
    'live requests capped at four'
  );

  const boosted: CampaignState = {
    ...s5,
    cycle: c.cycle + 3,
    arenaSeason: { ...stateOf(s5), laurels: 99 },
  };
  const beforeTopRival = stateOf(s5)
    .rivals.slice()
    .sort(
      (a, b) => b.seasonLaurels - a.seasonLaurels || b.seasonWins - a.seasonWins
    )[0];
  const s6 = stepArenaSeason(boosted);
  state = stateOf(s6);
  assert.equal(state.phase, 'finale');
  assert.equal(state.lastStepCycle, c.cycle + 3);
  assert.ok(state.finale);
  assert.equal(state.finale!.rivalId, beforeTopRival.id, 'the highest-ranked rival headlines');
  assert.equal(state.finale!.offeredCycle, c.cycle + 3);
  assert.equal(state.finale!.expiresCycle, c.cycle + 3);
  assert.ok(
    ARENA_STIPULATIONS.some((stip) => stip.id === state.finale!.stipulationId),
    'a published stipulation is chosen'
  );
  assert.ok(state.patronRequests.every((r) => r.status !== 'open' && r.status !== 'staged'));
  assert.ok(state.lastResult && state.lastResult.title.length > 0 && state.lastResult.detail.length > 0);
  assert.equal(state.laurels, 99);
  assert.equal(s6.cycle, c.cycle + 3);
  // Deterministic choice of vow for the same state.
  const again = stepArenaSeason(clone(boosted));
  assert.deepEqual(stateOf(again).finale, state.finale);
  // No further showcase happens on the qualification step.
  const rivalShowcases = state.rivals.map((r) => r.showcaseCycle);
  assert.ok(rivalShowcases.every((cycle) => cycle === c.cycle + 2));
}],
  ['stepArenaSeason closes a non-qualifier immediately and carries the crown to the top rival', () => {
  const c = opened();
  const at = c.arenaSeason!.startCycle + ARENA_SEASON_PROGRAMME_CYCLES;
  const stepped = stepArenaSeason({ ...c, cycle: at, arenaSeason: { ...c.arenaSeason!, laurels: 0 } });
  const state = stateOf(stepped);
  assert.equal(state.phase, 'closed');
  assert.equal(state.finale, null);
  assert.equal(state.lastStepCycle, at);
  assert.ok(state.lastSeason);
  assert.equal(state.lastSeason!.qualified, false);
  assert.equal(state.lastSeason!.champion, false);
  assert.equal(state.lastSeason!.runnerUp, false);
  assert.equal(state.lastSeason!.forfeited, false);
  assert.equal(state.lastSeason!.purse, 0);
  assert.equal(state.lastSeason!.laurels, 0);
  assert.ok(state.lastSeason!.opponentName.length > 0);
  assert.deepEqual(state.honours, [], 'no player honour for missing the cut');
  assert.ok(state.lastResult && state.lastResult.detail.length > 0);

  const standings = arenaSeasonStandings({ ...state, phase: 'finale' });
  const topRival = state.rivals.find((r) => r.name === state.lastSeason!.opponentName);
  assert.ok(topRival, 'the top rival is on the roster');
  assert.ok(topRival!.titles.includes('Ludus Magnus, Season 1'), 'rival gets the season title');
  for (const other of state.rivals.filter((r) => r !== topRival)) {
    assert.equal(other.titles.includes('Ludus Magnus, Season 1'), false);
  }
  assert.ok(standings.length === 5);
  assert.equal(stepped.dinarii, c.dinarii, 'no purse for a non-qualifier');
  // Same-cycle repeat is inert; the next cycle recycles the season.
  assert.equal(stepArenaSeason(stepped), stepped);
  const nextCycle = { ...stepped, cycle: at + 1 };
  const nextSeason = stepArenaSeason(nextCycle);
  const nextState = stateOf(nextSeason);
  assert.equal(nextState.seasonIndex, 2);
  assert.equal(nextState.phase, 'programme');
  assert.equal(nextState.startCycle, at + 1);
  assert.equal(nextState.lastStepCycle, at + 1);
  assert.equal(nextState.laurels, 0);
  assert.deepEqual(nextState.lastSeason, state.lastSeason);
  assert.deepEqual(nextState.honours, state.honours);
  assert.ok(nextState.rivals.find((r) => r.id === topRival!.id)!.titles.includes('Ludus Magnus, Season 1'));
}],
  ['stepArenaSeason lets a magistrate proclaim after close via openArenaSeason directly', () => {
  const closed = stepArenaSeason({
    ...opened(),
    cycle: 6,
    arenaSeason: { ...opened().arenaSeason!, laurels: 0 },
  });
  assert.equal(stateOf(closed).phase, 'closed');
  const reopened = openArenaSeason(closed);
  assert.equal(reopened.ok, true, reopened.message);
  assert.equal(stateOf(reopened.campaign).seasonIndex, 2);
  assert.equal(stateOf(reopened.campaign).phase, 'programme');
  assert.equal(stateOf(reopened.campaign).startCycle, closed.cycle);
  assert.equal(stateOf(reopened.campaign).lastStepCycle, closed.cycle);
  assert.equal(stateOf(reopened.campaign).patronRequests.length, 2);
}],
  ['in the finale, cycles inside the window only stamp the step; expiry forfeits and opens the next season', () => {
  const final = enterFinale();
  const state = stateOf(final);
  const finale = state.finale!;
  const rival = state.rivals.find((r) => r.id === finale.rivalId)!;
  const at = final.cycle;
  // Extend the card window manually to prove the wait branch.
  const extended: CampaignState = {
    ...final,
    cycle: at + 1,
    arenaRecord: { ...final.arenaRecord!, crowdFervor: 50 },
    arenaSeason: { ...state, finale: { ...finale, expiresCycle: at + 2 } },
  };
  const waiting = stepArenaSeason(extended);
  assert.equal(stateOf(waiting).phase, 'finale');
  assert.equal(stateOf(waiting).lastStepCycle, at + 1);
  assert.deepEqual(stateOf(waiting).finale, stateOf(extended).finale);
  assert.equal(waiting.dinarii, final.dinarii, 'waiting pays nothing');
  assert.equal(stepArenaSeason(waiting), waiting, 'repeat in the same finale cycle is inert');

  const expired: CampaignState = { ...waiting, cycle: at + 3 };
  const forfeited = stepArenaSeason(expired);
  const after = stateOf(forfeited);
  assert.equal(after.seasonIndex, 2, 'next season opens in the same step');
  assert.equal(after.phase, 'programme');
  assert.equal(after.startCycle, at + 3);
  assert.equal(after.lastStepCycle, at + 3);
  assert.equal(after.laurels, 0);
  assert.equal(after.playerSeasonWins, 0);
  assert.equal(after.lastResult, null, 'new season has no recap yet');
  assert.ok(after.lastSeason);
  assert.equal(after.lastSeason!.forfeited, true);
  assert.equal(after.lastSeason!.champion, false);
  assert.equal(after.lastSeason!.runnerUp, false);
  assert.equal(after.lastSeason!.qualified, true);
  assert.equal(after.lastSeason!.purse, 0);
  assert.equal(after.lastSeason!.laurels, state.laurels);
  assert.equal(after.lastSeason!.opponentName, rival.name);
  assert.deepEqual(after.honours, state.honours, 'forfeit adds no honour');
  assert.equal(forfeited.dinarii, final.dinarii, 'forfeit pays no purse');
  assert.equal(forfeited.arenaRecord!.crowdFervor, 45, 'arena fervor falls by five');
  assert.ok(after.rivals.find((r) => r.id === rival.id)!.titles.includes('Ludus Magnus, Season 1'));
  for (const rivalAfter of after.rivals) {
    assert.equal(rivalAfter.showcaseCycle, at + 3, 'new season ran its showcase round');
    assert.equal(rivalAfter.seasonBouts, 1);
    assert.equal(rivalAfter.seasonLaurels >= 0, true);
  }
  assert.equal(after.patronRequests.length, 2);
  assert.ok(after.patronRequests.every((r) => r.cycle === at + 3 && r.status === 'open'));
  assert.equal(stepArenaSeason(forfeited), forfeited, 'same-cycle replay after the new open is inert');
  // Season 2 at C+1 behaves like a normal programme round.
  const c2: CampaignState = { ...forfeited, cycle: at + 4 };
  const s2 = stepArenaSeason(c2);
  assert.equal(stateOf(s2).phase, 'programme');
  assert.equal(stateOf(s2).lastStepCycle, at + 4);
  assert.equal(stateOf(s2).patronRequests.filter((r) => r.cycle === at + 4).length, 2);
}],
  ['a forfeit with a live lingering card lapses it unpaid before opening the next season', () => {
  const final = enterFinale();
  const state = stateOf(final);
  const lingering: ArenaPatronRequest = {
    ...state.patronRequests[0],
    id: 'lingering_card',
    status: 'open',
    cycle: final.cycle,
    expiresCycle: final.cycle + 1,
  };
  const withCard: CampaignState = {
    ...final,
    arenaRecord: { ...final.arenaRecord!, crowdFervor: 50 },
    arenaSeason: {
      ...state,
      phase: 'finale',
      finale: { ...state.finale!, expiresCycle: final.cycle },
      patronRequests: [...state.patronRequests, lingering],
    },
  };
  const agent = agentRequest(withCard);
  const prepared = setLoyalty(withCard, agent.patronId, 40);
  const forfeited = stepArenaSeason({ ...prepared, cycle: final.cycle + 1 });
  assert.equal(loyaltyOf(forfeited, agent.patronId), 38, 'lingering live card lapses once at forfeit');
  assert.equal(stateOf(forfeited).seasonIndex, 2);
  assert.equal(stateOf(forfeited).lastSeason?.forfeited, true);
}],
  ['stageArenaSeasonCard is gated, validates the request and flips it to staged', () => {
  const citizen = createInitialCampaign(PROFILE);
  const gated = stageArenaSeasonCard(citizen, { kind: 'patron', requestId: 'x' });
  assert.equal(gated.ok, false);
  assert.equal(gated.campaign, citizen);
  assert.ok(gated.message.length > 0);
  const noSeason = stageArenaSeasonCard(magistrate(), { kind: 'finale' });
  assert.equal(noSeason.ok, false);
  assert.ok(noSeason.message.length > 0);
  const noSeasonPatron = stageArenaSeasonCard(magistrate(), { kind: 'patron', requestId: 'x' });
  assert.equal(noSeasonPatron.ok, false);

  const c = opened();
  const request = agentRequest(c);
  const rival = stateOf(c).rivals.find((r) => r.id === request.rivalId)!;
  const before = clone(c);
  const res = stageArenaSeasonCard(c, { kind: 'patron', requestId: request.id });
  assert.equal(res.ok, true, res.message);
  assert.deepEqual(c, before, 'input campaign unchanged');
  assert.equal(stateOf(res.campaign).patronRequests.find((r) => r.id === request.id)!.status, 'staged');
  assert.deepEqual(
    stateOf(res.campaign).patronRequests.filter((r) => r.id !== request.id),
    stateOf(c).patronRequests.filter((r) => r.id !== request.id)
  );
  assert.ok(res.launch);
  assert.equal(res.launch!.seasonIndex, stateOf(c).seasonIndex);
  assert.equal(res.launch!.kind, 'patron');
  assert.equal(res.launch!.requestId, request.id);
  assert.equal(res.launch!.rivalId, request.rivalId);
  assert.equal(res.launch!.stipulationId, request.stipulationId);
  assert.deepEqual(res.launch!.opponent, opponentFromRival(rival, false));
  assert.deepEqual(res.launch!.card, {
    seasonIndex: stateOf(c).seasonIndex,
    kind: 'patron',
    patronRequestId: request.id,
    rivalId: request.rivalId,
  });

  const again = stageArenaSeasonCard(res.campaign, { kind: 'patron', requestId: request.id });
  assert.equal(again.ok, false);
  assert.equal(again.campaign, res.campaign);
  assert.ok(again.message.length > 0);
  assert.equal(stateOf(again.campaign).patronRequests.find((r) => r.id === request.id)!.status, 'staged');

  const unknown = stageArenaSeasonCard(c, { kind: 'patron', requestId: 'nope' });
  assert.equal(unknown.ok, false);
  assert.equal(unknown.campaign, c);
}],
  ['stageArenaSeasonCard rejects expired and non-open patron cards', () => {
  const c = opened();
  const request = agentRequest(c);
  const expired = patchRequest(c, request.id, { expiresCycle: c.cycle - 1 });
  const expiredRes = stageArenaSeasonCard(expired, { kind: 'patron', requestId: request.id });
  assert.equal(expiredRes.ok, false);
  assert.equal(expiredRes.campaign, expired);

  for (const status of ['met', 'failed', 'lapsed'] as const) {
    const resolved = patchRequest(c, request.id, { status });
    const res = stageArenaSeasonCard(resolved, { kind: 'patron', requestId: request.id });
    assert.equal(res.ok, false, `${status} card cannot be staged`);
    assert.equal(res.campaign, resolved);
  }

  // No patron card is stageable once the programme has become the finale.
  const final = enterFinale();
  const oldRequest = stateOf(final).patronRequests[0];
  const lateRequest: ArenaPatronRequest = {
    ...oldRequest,
    id: 'late_open_card',
    status: 'open',
    cycle: final.cycle,
    expiresCycle: final.cycle,
  };
  const late: CampaignState = {
    ...final,
    arenaSeason: {
      ...stateOf(final),
      patronRequests: [...stateOf(final).patronRequests, lateRequest],
    },
  };
  const lateRes = stageArenaSeasonCard(late, { kind: 'patron', requestId: lateRequest.id });
  assert.equal(lateRes.ok, false, 'programme-only guard');
  assert.equal(lateRes.campaign, late);
}],
  ['stageArenaSeasonCard stages the finale with the finale banner and no request id', () => {
  const final = enterFinale();
  const state = stateOf(final);
  const finale = state.finale!;
  const rival = state.rivals.find((r) => r.id === finale.rivalId)!;
  const res = stageArenaSeasonCard(final, { kind: 'finale' });
  assert.equal(res.ok, true, res.message);
  assert.equal(res.campaign, final, 'finale staging needs no state marker');
  assert.ok(res.launch);
  assert.equal(res.launch!.seasonIndex, state.seasonIndex);
  assert.equal(res.launch!.kind, 'finale');
  assert.equal(res.launch!.requestId, undefined);
  assert.equal(res.launch!.rivalId, finale.rivalId);
  assert.equal(res.launch!.stipulationId, finale.stipulationId);
  assert.equal(res.launch!.opponent.finale, true);
  assert.deepEqual(res.launch!.opponent, opponentFromRival(rival, true));
  assert.deepEqual(res.launch!.card, {
    seasonIndex: state.seasonIndex,
    kind: 'finale',
    rivalId: finale.rivalId,
  });

  const expired: CampaignState = { ...final, cycle: finale.expiresCycle + 1 };
  const expiredRes = stageArenaSeasonCard(expired, { kind: 'finale' });
  assert.equal(expiredRes.ok, false);
  assert.equal(expiredRes.campaign, expired);

  const notOffered = stageArenaSeasonCard(opened(), { kind: 'finale' });
  assert.equal(notOffered.ok, false);
  assert.ok(notOffered.message.length > 0);

  // After the finale settles, the phase is closed and the card can no longer be entered.
  const settled = recordArenaSeasonBout(final, cardOutcome(res.launch!, { victory: true, spectacle: 80 }));
  assert.equal(stateOf(settled).phase, 'closed');
  const afterRes = stageArenaSeasonCard(settled, { kind: 'finale' });
  assert.equal(afterRes.ok, false);
}],
  ['recordArenaSeasonBout ignores non-arena, spectator, cinematic, stateless and below-magistrate outcomes', () => {
  const c = opened();
  assert.equal(recordArenaSeasonBout(c, outcome({ missionType: 'brawl' })), c);
  assert.equal(recordArenaSeasonBout(c, outcome({ spectator: true })), c);
  const spectatorBout = { category: 'ludi_asyli' } as unknown as CombatOutcome['spectatorBout'];
  assert.equal(recordArenaSeasonBout(c, outcome({ spectatorBout })), c);
  assert.equal(recordArenaSeasonBout(c, { ...outcome(), cinematic: true } as CombatOutcome), c);
  const noState = magistrate();
  assert.equal(recordArenaSeasonBout(noState, outcome()), noState);
  const citizen = createInitialCampaign(PROFILE);
  assert.equal(recordArenaSeasonBout(citizen, outcome()), citizen);
  const closed = stepArenaSeason({
    ...c,
    cycle: 6,
    arenaSeason: { ...c.arenaSeason!, laurels: 0 },
  });
  assert.equal(stateOf(closed).phase, 'closed');
  const afterClosed = recordArenaSeasonBout(closed, outcome({ victory: true, spectacle: 100, crowdDemandMet: true }));
  assert.deepEqual(stateOf(afterClosed), stateOf(closed), 'closed cards earn no laurels or counters');
}],
  ['programme laurels follow the literal table regardless of W/L', () => {
  const c = opened();
  const cases: Array<{
    name: string;
    patch: Partial<CombatOutcome>;
    laurels: number;
    wins: number;
  }> = [
    { name: 'win, no grade, spectacle 59', patch: { victory: true, spectacle: 59 }, laurels: 3, wins: 1 },
    { name: 'win, no grade, spectacle 60', patch: { victory: true, spectacle: 60 }, laurels: 4, wins: 1 },
    {
      name: 'win, no grade, spectacle 60 + crowd',
      patch: { victory: true, spectacle: 60, crowdDemandMet: true },
      laurels: 5,
      wins: 1,
    },
    { name: 'win, no grade, spectacle 50', patch: { victory: true, spectacle: 50 }, laurels: 3, wins: 1 },
    {
      name: 'win, grade good, spectacle 50',
      patch: { victory: true, spectacle: 50, spectacleGrade: grade('good') },
      laurels: 4,
      wins: 1,
    },
    {
      name: 'loss, no grade, spectacle 80',
      patch: { victory: false, spectacle: 80 },
      laurels: 2,
      wins: 0,
    },
    { name: 'loss, no grade, spectacle 59', patch: { victory: false, spectacle: 59 }, laurels: 0, wins: 0 },
    { name: 'loss, no grade, spectacle 60', patch: { victory: false, spectacle: 60 }, laurels: 1, wins: 0 },
    {
      name: 'loss, grade good, spectacle 50',
      patch: { victory: false, spectacle: 50, spectacleGrade: grade('good') },
      laurels: 1,
      wins: 0,
    },
    {
      name: 'loss, grade magnificent, spectacle 50',
      patch: { victory: false, spectacle: 50, spectacleGrade: grade('magnificent') },
      laurels: 2,
      wins: 0,
    },
    {
      name: 'loss, crowd demand met, spectacle 30',
      patch: { victory: false, spectacle: 30, crowdDemandMet: true },
      laurels: 1,
      wins: 0,
    },
    {
      name: 'loss, legendary + spectacle 85 + crowd demand',
      patch: {
        victory: false,
        spectacle: 85,
        spectacleGrade: grade('legendary'),
        crowdDemandMet: true,
      },
      laurels: 3,
      wins: 0,
    },
    {
      name: 'win, no grade, spectacle 90 + crowd',
      patch: { victory: true, spectacle: 90, crowdDemandMet: true },
      laurels: 5,
      wins: 1,
    },
  ];
  for (const testCase of cases) {
    const before = clone(c);
    const after = recordArenaSeasonBout(c, outcome(testCase.patch));
    const state = stateOf(after);
    assert.equal(state.laurels, testCase.laurels, testCase.name);
    assert.equal(state.playerSeasonWins, testCase.wins, `${testCase.name}: wins`);
    assert.deepEqual(c, before, `${testCase.name}: input untouched`);
    assert.ok(Number.isFinite(state.laurels));
    assert.ok(Number.isFinite(state.playerSeasonWins));
    assert.equal(state.rivals.length, 4, 'roster never changes without a rival on the card');
  }
}],
  ['legacy outcomes with no grade fall back to the numeric spectacle thresholds', () => {
  const c = opened();
  const win = recordArenaSeasonBout(c, outcome({ victory: true, spectacle: 60 }));
  assert.equal(stateOf(win).laurels, 4);
  const viaCombos = recordArenaSeasonBout(c, outcome({ victory: true, combosTriggered: 4 }));
  // No spectacle field: legacy display = min(100, 30 + 4*8) = 62 >= 60 -> good laurel.
  assert.equal(stateOf(viaCombos).laurels, 4);
  const lowCombos = recordArenaSeasonBout(c, outcome({ victory: true, combosTriggered: 0 }));
  // Legacy display = 30 < 60 -> just the win's three laurels.
  assert.equal(stateOf(lowCombos).laurels, 3);
}],
  ['programme wins increment playerSeasonWins only on a win', () => {
  const c = opened();
  const loss = recordArenaSeasonBout(c, outcome({ victory: false, spectacle: 90, crowdDemandMet: true }));
  assert.equal(stateOf(loss).playerSeasonWins, 0);
  assert.equal(stateOf(loss).laurels, 3, 'loss: good + magnificent + crowd');
  const win = recordArenaSeasonBout(c, outcome({ victory: true, spectacle: 90 }));
  assert.equal(stateOf(win).playerSeasonWins, 1);
}],
  ['a programme stipend victory pays the catalog stipend once and records it in the recap', () => {
  for (const stipulation of ARENA_STIPULATIONS) {
    const c = opened();
    const stipend = arenaStipulationStipend(stipulation.id, true);
    assert.equal(stipend, stipulation.stipendDinarii);
    const before = c.dinarii;
    const won = recordArenaSeasonBout(
      c,
      outcome({ victory: true, spectacle: 50, arenaStipulation: stipulation.id })
    );
    assert.equal(won.dinarii - before, stipend, `${stipulation.id}: stipend paid on victory`);
    assert.equal(stateOf(won).laurels, 3, 'stipend does not buy laurels');
    assert.match(stateOf(won).lastResult?.detail ?? '', new RegExp(`Stipend \\+${stipend} DA`));

    const lost = recordArenaSeasonBout(
      c,
      outcome({ victory: false, spectacle: 50, arenaStipulation: stipulation.id })
    );
    assert.equal(lost.dinarii, before, `${stipulation.id}: no stipend on defeat`);
    assert.equal(lost.arenaRecord?.crowdFervor, c.arenaRecord?.crowdFervor);
  }
  const c = opened();
  const unknown = recordArenaSeasonBout(
    c,
    outcome({ victory: true, spectacle: 50, arenaStipulation: 'bogus' as never })
  );
  assert.equal(unknown.dinarii, c.dinarii);
}],
  ['rival career W-L moves for player-card appearances but rivals never earn laurels', () => {
  const c = opened();
  const rival = stateOf(c).rivals[0];
  const opponent = opponentFromRival(rival, false);
  const win = recordArenaSeasonBout(
    c,
    outcome({ victory: true, spectacle: 88, arenaOpponent: opponent, arenaStipulation: undefined })
  );
  const afterWin = stateOf(win).rivals.find((r) => r.id === rival.id)!;
  assert.equal(afterWin.bouts, rival.bouts + 1);
  assert.equal(afterWin.wins, rival.wins, 'player won: the rival did not');
  assert.equal(afterWin.seasonBouts, rival.seasonBouts + 1);
  assert.equal(afterWin.seasonWins, rival.seasonWins);
  assert.equal(afterWin.seasonLaurels, rival.seasonLaurels, 'no rival laurels for player cards');
  assert.equal(afterWin.bestSpectacle, Math.max(rival.bestSpectacle, 88));
  assert.ok((stateOf(win).lastResult?.detail ?? '').includes(rival.name));

  const loss = recordArenaSeasonBout(c, outcome({ victory: false, spectacle: 70, arenaOpponent: opponent }));
  const afterLoss = stateOf(loss).rivals.find((r) => r.id === rival.id)!;
  assert.equal(afterLoss.bouts, rival.bouts + 1);
  assert.equal(afterLoss.wins, rival.wins + 1);
  assert.equal(afterLoss.seasonBouts, rival.seasonBouts + 1);
  assert.equal(afterLoss.seasonWins, rival.seasonWins + 1);
  assert.equal(afterLoss.seasonLaurels, rival.seasonLaurels);

  const ghost = opponentFromRival({ ...rival, id: 'rival_ghost' }, false);
  const unknown = recordArenaSeasonBout(c, outcome({ arenaOpponent: ghost }));
  assert.deepEqual(stateOf(unknown).rivals, stateOf(c).rivals, 'unknown rival id is ignored');
}],
  ['met patron card pays once, raises favor and adds the +1 patron laurel', () => {
  let c = opened();
  const request = agentRequest(c);
  c = patchRequest(c, request.id, { condition: 'victory', minSpectacle: 0 });
  c = setLoyalty(c, request.patronId, 40);
  const staged = stagePatron(c, request.id);
  const before = staged.campaign;
  const launch = staged.launch!;
  const stipend = arenaStipulationStipend(launch.stipulationId, true);
  const beforeRival = stateOf(before).rivals.find((r) => r.id === request.rivalId)!;
  const out = cardOutcome(launch, { victory: true, spectacle: 70, crowdDemandMet: false });
  const after = recordArenaSeasonBout(before, out);
  const state = stateOf(after);
  const settled = state.patronRequests.find((r) => r.id === request.id)!;
  assert.equal(settled.status, 'met');
  assert.ok(settled.outcomeNote.length > 0);
  assert.equal(after.dinarii - before.dinarii, stipend + request.payDinarii, 'stipend + patron pay');
  assert.equal(loyaltyOf(after, request.patronId), 44, '+favor to the agent patron');
  // win 3 + good (spectacle 70) 1 + patron met 1 = 5; no crowd-demand laurel here.
  assert.equal(state.laurels, 5);
  assert.equal(state.playerSeasonWins, 1);
  const afterRival = state.rivals.find((r) => r.id === request.rivalId)!;
  assert.equal(afterRival.bouts, beforeRival.bouts + 1);
  assert.equal(afterRival.wins, beforeRival.wins);
  assert.equal(afterRival.seasonWins, beforeRival.seasonWins);
  assert.equal(afterRival.seasonLaurels, beforeRival.seasonLaurels);
  assert.match(state.lastResult?.title ?? '', /Patron/i);
  assert.match(state.lastResult?.detail ?? '', new RegExp(`\\+${stipend} DA`));

  // Replaying the same settled card changes nothing at all.
  const replayed = recordArenaSeasonBout(after, out);
  assert.equal(replayed, after, 'resolved patron card is ignored on re-entry');
  assert.equal(replayed.dinarii, after.dinarii);
  assert.equal(replayed.arenaSeason!.laurels, after.arenaSeason!.laurels);
  assert.deepEqual(stateOf(replayed).patronRequests, stateOf(after).patronRequests);
  assert.deepEqual(stateOf(replayed).rivals, stateOf(after).rivals);
}],
  ['a nation patron success moves the throne relation and a failed card costs two favor', () => {
  const c = opened();
  const request = nationRequest(c);
  const tuned = patchRequest(c, request.id, { condition: 'victory', minSpectacle: 0 });
  const staged = stagePatron(tuned, request.id);
  const before = staged.campaign;
  const relationBefore = relationTo(before, request.patronId);
  const out = cardOutcome(staged.launch!, { victory: true, spectacle: 70, crowdDemandMet: false });
  const after = recordArenaSeasonBout(before, out);
  assert.equal(stateOf(after).patronRequests.find((r) => r.id === request.id)!.status, 'met');
  assert.equal(relationTo(after, request.patronId), relationBefore + request.favor);
  assert.equal(after.dinarii - before.dinarii, arenaStipulationStipend(request.stipulationId, true) + request.payDinarii);

  // Failed card: lose two favor, no pay; a victory still earns its stipend.
  const agentCard = agentRequest(opened());
  const agentC = setLoyalty(opened(), agentCard.patronId, 40);
  const hard = patchRequest(agentC, agentCard.id, { condition: 'spectacle', minSpectacle: 99 });
  const stagedFail = stagePatron(hard, agentCard.id);
  const failBefore = stagedFail.campaign;
  const failOut = cardOutcome(stagedFail.launch!, { victory: true, spectacle: 50, crowdDemandMet: false });
  const failAfter = recordArenaSeasonBout(failBefore, failOut);
  const failedReq = stateOf(failAfter).patronRequests.find((r) => r.id === agentCard.id)!;
  assert.equal(failedReq.status, 'failed');
  assert.ok(failedReq.outcomeNote.length > 0);
  assert.equal(loyaltyOf(failAfter, agentCard.patronId), 38, 'failure favor −2');
  assert.equal(
    failAfter.dinarii - failBefore.dinarii,
    arenaStipulationStipend(agentCard.stipulationId, true),
    'stipend only — no patron pay'
  );
  assert.equal(stateOf(failAfter).laurels, 3, 'win 3 only: spectacle 50 not good, no patron bonus');
  assert.equal(stateOf(failAfter).playerSeasonWins, 1);
}],
  ['a patron failure on defeat costs favor, pays nothing, and a good defeat still earns its laurels', () => {
  let c = opened();
  const request = agentRequest(c);
  c = patchRequest(c, request.id, { condition: 'victory' });
  c = setLoyalty(c, request.patronId, 40);
  const staged = stagePatron(c, request.id);
  const before = staged.campaign;
  const after = recordArenaSeasonBout(
    before,
    cardOutcome(staged.launch!, { victory: false, spectacle: 70 })
  );
  const state = stateOf(after);
  assert.equal(state.patronRequests.find((r) => r.id === request.id)!.status, 'failed');
  assert.equal(loyaltyOf(after, request.patronId), 38);
  assert.equal(after.dinarii, before.dinarii);
  assert.equal(state.laurels, 1, 'good spectacle on a defeat is +1; no win or patron laurels');
  assert.equal(state.playerSeasonWins, 0);
}],
  ['a resolved or lapsed patron card is never paid again even with a fresh card object', () => {
  const c = opened();
  const request = agentRequest(c);
  const tuned = patchRequest(c, request.id, { condition: 'victory' });
  const staged = stagePatron(tuned, request.id);
  const out = cardOutcome(staged.launch!, { victory: true, spectacle: 80 });
  const after = recordArenaSeasonBout(staged.campaign, out);
  const replay = recordArenaSeasonBout(after, out);
  assert.equal(replay, after, 'same-card replay is inert');
  const lapsed = patchRequest(after, request.id, { status: 'lapsed' });
  const withCard = recordArenaSeasonBout(lapsed, out);
  assert.equal(withCard, lapsed, 'lapsed card cannot be settled by a late outcome');
}],
  ['W2-MACH-97-01: a settled verdict card pays only the named thumb and a refusal costs four favor', () => {
  // Agent patron, matching thumb: met, purse paid, favor applied.
  const c = opened();
  const agentCard = agentRequest(c);
  const asked = patchRequest(c, agentCard.id, {
    condition: 'verdict',
    requiredVerdict: 'spare',
    minSpectacle: 0,
  });
  const staged = stagePatron(setLoyalty(asked, agentCard.patronId, 40), agentCard.id);
  const before = staged.campaign;
  const metOut = cardOutcome(staged.launch!, {
    victory: true,
    spectacle: 50,
    crowdDemandMet: false,
    spectacleVerdict: 'spare',
  });
  const after = recordArenaSeasonBout(before, metOut);
  const settled = stateOf(after).patronRequests.find((r) => r.id === agentCard.id)!;
  assert.equal(settled.status, 'met');
  assert.equal(loyaltyOf(after, agentCard.patronId), 44, 'the named thumb was given: +4 favor');
  assert.equal(
    after.dinarii - before.dinarii,
    arenaStipulationStipend(agentCard.stipulationId, true) + agentCard.payDinarii,
    'stipend + patron pay'
  );
  assert.match(settled.outcomeNote, /well pleased/);
  const replay = recordArenaSeasonBout(after, metOut);
  assert.equal(replay, after, 'a settled verdict card is never paid twice');

  // Agent patron, wrong thumb: failed, no pay, favor −4 and a note naming the refused thumb.
  const c2 = opened();
  const wrongCard = agentRequest(c2);
  const askedHumiliate = patchRequest(c2, wrongCard.id, {
    condition: 'verdict',
    requiredVerdict: 'humiliate',
    minSpectacle: 0,
  });
  const stagedWrong = stagePatron(setLoyalty(askedHumiliate, wrongCard.patronId, 40), wrongCard.id);
  const beforeWrong = stagedWrong.campaign;
  const wrongOut = cardOutcome(stagedWrong.launch!, {
    victory: true,
    spectacle: 50,
    crowdDemandMet: false,
    spectacleVerdict: 'spare',
  });
  const afterWrong = recordArenaSeasonBout(beforeWrong, wrongOut);
  const failed = stateOf(afterWrong).patronRequests.find((r) => r.id === wrongCard.id)!;
  assert.equal(failed.status, 'failed');
  assert.equal(
    failed.outcomeNote,
    `${wrongCard.patronName} asked for the humiliate thumb and it was refused; no coin is paid and favor falls.`
  );
  assert.equal(loyaltyOf(afterWrong, wrongCard.patronId), 36, 'a refused named thumb costs −4 favor');
  assert.equal(
    afterWrong.dinarii - beforeWrong.dinarii,
    arenaStipulationStipend(wrongCard.stipulationId, true),
    'stipend only — the patron pays nothing'
  );

  // Victory with no thumb given at all also refuses the verdict card.
  const c3 = opened();
  const bareCard = agentRequest(c3);
  const askedSlay = patchRequest(c3, bareCard.id, {
    condition: 'verdict',
    requiredVerdict: 'slay',
    minSpectacle: 0,
  });
  const stagedBare = stagePatron(setLoyalty(askedSlay, bareCard.patronId, 40), bareCard.id);
  const beforeBare = stagedBare.campaign;
  const bareOut = cardOutcome(stagedBare.launch!, {
    victory: true,
    spectacle: 50,
    crowdDemandMet: false,
  });
  assert.equal(bareOut.spectacleVerdict, undefined);
  const afterBare = recordArenaSeasonBout(beforeBare, bareOut);
  assert.equal(stateOf(afterBare).patronRequests.find((r) => r.id === bareCard.id)!.status, 'failed');
  assert.equal(loyaltyOf(afterBare, bareCard.patronId), 36, 'no thumb is a refusal too');
  assert.match(
    stateOf(afterBare).patronRequests.find((r) => r.id === bareCard.id)!.outcomeNote,
    /asked for the slay thumb and it was refused/
  );

  // Nation patron: a refused thumb moves the throne relation by −4, the match by +favor.
  const c4 = opened();
  const nationCard = nationRequest(c4);
  const askedNation = patchRequest(c4, nationCard.id, {
    condition: 'verdict',
    requiredVerdict: 'slay',
    minSpectacle: 0,
  });
  const stagedNation = stagePatron(askedNation, nationCard.id);
  const beforeNation = stagedNation.campaign;
  const nationRelBefore = relationTo(beforeNation, nationCard.patronId);
  const refusedNation = recordArenaSeasonBout(
    beforeNation,
    cardOutcome(stagedNation.launch!, {
      victory: true,
      spectacle: 50,
      crowdDemandMet: false,
      spectacleVerdict: 'humiliate',
    })
  );
  assert.equal(
    stateOf(refusedNation).patronRequests.find((r) => r.id === nationCard.id)!.status,
    'failed'
  );
  assert.equal(
    relationTo(refusedNation, nationCard.patronId),
    nationRelBefore - 4,
    'a nation patron refusal costs 4 relation'
  );
  assert.match(
    stateOf(refusedNation).patronRequests.find((r) => r.id === nationCard.id)!.outcomeNote,
    /asked for the slay thumb and it was refused/
  );

  const c5 = opened();
  const nationCard2 = nationRequest(c5);
  const askedNation2 = patchRequest(c5, nationCard2.id, {
    condition: 'verdict',
    requiredVerdict: 'humiliate',
    minSpectacle: 0,
  });
  const stagedNation2 = stagePatron(askedNation2, nationCard2.id);
  const beforeNation2 = stagedNation2.campaign;
  const nationRelBefore2 = relationTo(beforeNation2, nationCard2.patronId);
  const metNation = recordArenaSeasonBout(
    beforeNation2,
    cardOutcome(stagedNation2.launch!, {
      victory: true,
      spectacle: 50,
      crowdDemandMet: false,
      spectacleVerdict: 'humiliate',
    })
  );
  assert.equal(
    stateOf(metNation).patronRequests.find((r) => r.id === nationCard2.id)!.status,
    'met'
  );
  assert.equal(
    relationTo(metNation, nationCard2.patronId),
    nationRelBefore2 + nationCard2.favor,
    'the matching thumb pays the nation patron'
  );
  assert.equal(
    metNation.dinarii - beforeNation2.dinarii,
    arenaStipulationStipend(nationCard2.stipulationId, true) + nationCard2.payDinarii
  );

  // The ordinary conditions are untouched: a failed spectacle card still costs only two.
  const c6 = opened();
  const plain = agentRequest(c6);
  const hard = patchRequest(c6, plain.id, { condition: 'spectacle', minSpectacle: 99 });
  const stagedPlain = stagePatron(setLoyalty(hard, plain.patronId, 40), plain.id);
  const plainFail = recordArenaSeasonBout(
    stagedPlain.campaign,
    cardOutcome(stagedPlain.launch!, {
      victory: true,
      spectacle: 50,
      crowdDemandMet: false,
      spectacleVerdict: 'slay',
    })
  );
  assert.equal(
    loyaltyOf(plainFail, plain.patronId),
    38,
    'an ordinary failure stays −2 even when a thumb was given'
  );
}],
  ['W2-MACH-97-01: normalizeArenaSeason keeps requiredVerdict only on verdict rows and fails closed on bogus names', () => {
  const c = opened();
  const season = stateOf(c);
  const base = season.patronRequests[0];
  const rivalId = season.rivals[0].id;
  const mk = (overrides: Partial<ArenaPatronRequest> & { id: string }): ArenaPatronRequest => ({
    ...base,
    rivalId,
    cycle: 3,
    expiresCycle: 3,
    // Resolved rows, so the four-live-card cap cannot shed the one we are pinning.
    status: 'met',
    ...overrides,
  });
  const legacy = mk({ id: 'legacy_victory', condition: 'victory' });
  delete (legacy as Partial<ArenaPatronRequest>).requiredVerdict;
  const dirty: ArenaPatronRequest[] = [
    legacy,
    mk({ id: 'verdict_spare', condition: 'verdict', requiredVerdict: 'spare' }),
    mk({ id: 'verdict_bogus', condition: 'verdict', requiredVerdict: 'bogus' as 'spare' }),
    mk({ id: 'verdict_missing', condition: 'verdict', requiredVerdict: undefined }),
    mk({ id: 'victory_with_thumb', condition: 'victory', requiredVerdict: 'slay' }),
  ];
  const normalized = normalizeArenaSeason({
    seasonIndex: season.seasonIndex,
    rivals: season.rivals,
    patronRequests: dirty,
  });
  assert.ok(normalized);
  const byId = (id: string) => normalized.patronRequests.find((r) => r.id === id)!;
  assert.ok(byId('legacy_victory'), 'survivors: ' + normalized.patronRequests.map((r) => `${r.id}:${r.condition}`).join(','));
  assert.equal(
    'requiredVerdict' in byId('legacy_victory'),
    false,
    'a legacy row round-trips without a named thumb'
  );
  assert.equal(byId('verdict_spare').condition, 'verdict');
  assert.equal(byId('verdict_spare').requiredVerdict, 'spare', 'a valid named thumb survives normalization');
  assert.equal(byId('verdict_bogus').condition, 'verdict', 'the row itself is kept');
  assert.equal('requiredVerdict' in byId('verdict_bogus'), false, 'a bogus thumb name is dropped');
  assert.equal('requiredVerdict' in byId('verdict_missing'), false, 'a missing thumb name is not invented');
  assert.equal('requiredVerdict' in byId('victory_with_thumb'), false, 'non-verdict rows never carry a thumb');
  assert.deepEqual(normalizeArenaSeason(normalized), normalized, 'idempotent');
  // Dropped/bogus names never pay: evaluatePatronRequest fails closed.
  for (const id of ['verdict_bogus', 'verdict_missing']) {
    assert.equal(
      evaluatePatronRequest(byId(id), {
        victory: true,
        spectacle: 100,
        crowdDemandMet: true,
        spectacleVerdict: 'spare',
      }),
      false,
      `${id} can never be met`
    );
  }
}],
  ['a finale win crowns the champion, pays the purse and world effects exactly once', () => {
  const final = enterFinale();
  const state = stateOf(final);
  const stage = stageFinale(final);
  const launch = stage.launch!;
  const rival = state.rivals.find((r) => r.id === launch.rivalId)!;
  const before = stage.campaign;
  // Give the relation/loyalty ledgers known baselines so the deltas are not clamped.
  const rivalAgent = rival.agentId;
  let prepared = before;
  if (rivalAgent) prepared = setLoyalty(prepared, rivalAgent, 40);
  prepared = {
    ...prepared,
    arenaRecord: { ...normalizeArenaRecord(prepared.arenaRecord), crowdFervor: 50 },
  };
  const nationRelationBefore = rival.nationId ? relationTo(prepared, rival.nationId) : null;
  const stipend = arenaStipulationStipend(launch.stipulationId, true);
  const out = cardOutcome(launch, { victory: true, spectacle: 95, crowdDemandMet: true });
  const after = recordArenaSeasonBout(prepared, out);
  const finalState = stateOf(after);
  assert.equal(finalState.phase, 'closed');
  assert.equal(finalState.finale, null);
  assert.equal(finalState.lastSeason!.champion, true);
  assert.equal(finalState.lastSeason!.runnerUp, false);
  assert.equal(finalState.lastSeason!.forfeited, false);
  assert.equal(finalState.lastSeason!.qualified, true);
  assert.equal(finalState.lastSeason!.purse, ARENA_SEASON_CHAMPION_PURSE);
  assert.equal(finalState.lastSeason!.laurels, state.laurels);
  assert.equal(finalState.lastSeason!.opponentName, rival.name);
  assert.equal(
    after.dinarii - prepared.dinarii,
    ARENA_SEASON_CHAMPION_PURSE + stipend,
    'champion purse + stipend only on top of the ordinary settlement'
  );
  assert.equal(
    after.arenaRecord!.crowdFervor,
    50 + ARENA_SEASON_CHAMPION_FERVOR,
    'arena fervor +10'
  );
  if (rival.nationId) assert.equal(relationTo(after, rival.nationId), nationRelationBefore! + 3);
  if (rivalAgent) assert.equal(loyaltyOf(after, rivalAgent), 38, 'rival patron loyalty −2');
  assert.equal(finalState.honours.length, 1);
  assert.deepEqual(finalState.honours[0], {
    seasonIndex: state.seasonIndex,
    title: `Ludus Magnus, Season ${state.seasonIndex}`,
    cycle: final.cycle,
    champion: true,
  });
  assert.equal(finalState.rivals.find((r) => r.id === rival.id)!.titles.includes('Ludus Magnus, Season 1'), false);
  assert.equal(finalState.laurels, state.laurels, 'finale pays no extra laurels');
  assert.equal(finalState.playerSeasonWins, state.playerSeasonWins);
  assert.ok(finalState.lastResult);
  assert.equal(finalState.lastResult!.victory, true);
  assert.equal(finalState.lastResult!.laurelsDelta, 0);
  assert.match(finalState.lastResult!.detail, /Champion/);
  assert.match(finalState.lastResult!.detail, new RegExp(`Stipend \\+${stipend} DA`));
  assert.equal(finalState.lastStepCycle < final.cycle, true, 'the next step may recycle at this cycle');

  const replay = recordArenaSeasonBout(after, out);
  assert.equal(replay, after, 'settled finale card is inert on replay');
  assert.equal(replay.dinarii, after.dinarii);
  assert.equal(stateOf(replay).honours.length, 1);
  // The very next step opens the next season in the same cycle.
  const next = stepArenaSeason(after);
  assert.equal(stateOf(next).seasonIndex, state.seasonIndex + 1);
  assert.equal(stateOf(next).phase, 'programme');
  assert.equal(stateOf(next).startCycle, final.cycle);
  assert.equal(stateOf(next).lastStepCycle, final.cycle);
  assert.deepEqual(stateOf(next).honours, finalState.honours);
  assert.equal(stateOf(next).lastSeason?.champion, true);
  assert.equal(stateOf(next).lastResult, null);
}],
  ['a finale defeat is the paid runner-up, crowns the rival and still writes the world effects', () => {
  const final = enterFinale();
  const state = stateOf(final);
  const res = stageFinale(final);
  const launch = res.launch!;
  const rival = state.rivals.find((r) => r.id === launch.rivalId)!;
  let prepared = res.campaign;
  if (rival.agentId) prepared = setLoyalty(prepared, rival.agentId, 40);
  prepared = {
    ...prepared,
    arenaRecord: { ...normalizeArenaRecord(prepared.arenaRecord), crowdFervor: 50 },
  };
  const relationBefore = rival.nationId ? relationTo(prepared, rival.nationId) : null;
  const before = prepared;
  const out = cardOutcome(launch, { victory: false, spectacle: 70, crowdDemandMet: false });
  const after = recordArenaSeasonBout(before, out);
  const s = stateOf(after);
  assert.equal(s.phase, 'closed');
  assert.equal(s.finale, null);
  assert.equal(s.lastSeason!.champion, false);
  assert.equal(s.lastSeason!.runnerUp, true);
  assert.equal(s.lastSeason!.forfeited, false);
  assert.equal(s.lastSeason!.qualified, true);
  assert.equal(s.lastSeason!.purse, ARENA_SEASON_RUNNER_UP_PURSE);
  assert.equal(after.dinarii - before.dinarii, ARENA_SEASON_RUNNER_UP_PURSE);
  assert.equal(
    after.arenaRecord!.crowdFervor,
    50 + ARENA_SEASON_RUNNER_UP_FERVOR
  );
  if (rival.nationId) assert.equal(relationTo(after, rival.nationId), relationBefore! - 3);
  if (rival.agentId) assert.equal(loyaltyOf(after, rival.agentId), 42, 'rival patron loyalty +2');
  assert.equal(s.honours.length, 1);
  assert.equal(s.honours[0].champion, false);
  assert.equal(s.honours[0].title, `Runner-up, Ludus Magnus Season ${state.seasonIndex}`);
  assert.ok(s.rivals.find((r) => r.id === rival.id)!.titles.includes(`Ludus Magnus, Season ${state.seasonIndex}`), 'rival crowned');
  assert.equal(s.lastSeason!.opponentName, rival.name);
  assert.ok((s.lastResult?.detail ?? '').length > 0);
  assert.equal(s.laurels, state.laurels);

  const replay = recordArenaSeasonBout(after, out);
  assert.equal(replay, after, 'no second runner-up purse or honour');
}],
  ['finale honours are newest-first, capped at six; rival titles are capped at eight', () => {
  const final = enterFinale();
  const state = stateOf(final);
  const res = stageFinale(final);
  const rival = state.rivals.find((r) => r.id === res.launch!.rivalId)!;
  const oldHonours = Array.from({ length: ARENA_SEASON_HONOUR_CAP }, (_, i) => ({
    seasonIndex: 6 - i,
    title: `Old ${i}`,
    cycle: 1,
    champion: i === 0,
  }));
  const oldTitles = Array.from({ length: 8 }, (_, i) => `Old Title ${i + 1}`);
  const seeded: CampaignState = {
    ...res.campaign,
    arenaSeason: {
      ...state,
      honours: oldHonours,
      rivals: state.rivals.map((r) => (r.id === rival.id ? { ...r, titles: oldTitles } : r)),
    },
  };
  const after = recordArenaSeasonBout(seeded, cardOutcome(res.launch!, { victory: false, spectacle: 60 }));
  const s = stateOf(after);
  assert.equal(s.honours.length, ARENA_SEASON_HONOUR_CAP);
  assert.equal(s.honours[0].seasonIndex, state.seasonIndex, 'newest is first');
  assert.equal(s.honours[0].champion, false);
  assert.equal(s.honours[s.honours.length - 1].title, 'Old 4', 'oldest was dropped');
  const crowned = s.rivals.find((r) => r.id === rival.id)!;
  assert.equal(crowned.titles.length, 8, 'titles capped at eight');
  assert.ok(crowned.titles.includes(`Ludus Magnus, Season ${state.seasonIndex}`), 'new title kept');
  assert.equal(crowned.titles.includes('Old Title 1'), false, 'oldest title dropped');
}],
  ['finale settlement seeds the living-world ledgers before its first write', () => {
  // A manually offered finale on a freshly opened season (no step has seeded yet).
  const base = opened();
  const rival = stateOf(base).rivals[0];
  const final: CampaignState = {
    ...base,
    arenaSeason: {
      ...stateOf(base),
      phase: 'finale',
      finale: {
        rivalId: rival.id,
        stipulationId: 'beast_gate',
        offeredCycle: base.cycle,
        expiresCycle: base.cycle,
      },
    },
  };
  assert.equal(final.livingWorld?.relations.length ?? 0, 0, 'no relations before the finale write');
  assert.equal(final.livingWorld?.bonds.length ?? 0, 0, 'no bonds before the finale write');
  const res = stageFinale(final);
  const after = recordArenaSeasonBout(res.campaign, cardOutcome(res.launch!, { victory: true, spectacle: 70 }));
  assert.ok((after.livingWorld?.relations.length ?? 0) > 0, 'nation pair relations seeded');
  assert.ok((after.livingWorld?.bonds.length ?? 0) > 0, 'character bonds seeded');
}],
  ['arenaSeasonStandings ranks laurels, then wins, player before rivals, then roster order', () => {
  const c = opened();
  const state = stateOf(c);
  const [r0, r1, r2, r3] = state.rivals;
  const table: ArenaSeasonState = {
    ...state,
    laurels: 8,
    playerSeasonWins: 5,
    rivals: [
      { ...r0, seasonLaurels: 10, seasonWins: 2 },
      { ...r1, seasonLaurels: 8, seasonWins: 5 },
      { ...r2, seasonLaurels: 8, seasonWins: 5 },
      { ...r3, seasonLaurels: 8, seasonWins: 1 },
    ],
  };
  const rows = arenaSeasonStandings(table);
  assert.equal(rows.length, 5);
  assert.deepEqual(
    rows.map((r) => r.rank),
    [1, 2, 3, 4, 5]
  );
  assert.equal(rows[0].id, r0.id);
  assert.equal(rows[0].laurels, 10);
  assert.equal(rows[1].isPlayer, true, 'player wins the tie against rivals');
  assert.equal(rows[1].wins, 5);
  assert.equal(rows[2].id, r1.id);
  assert.equal(rows[3].id, r2.id);
  assert.equal(rows[4].id, r3.id);
  assert.equal(new Set(rows.map((r) => r.id)).size, 5);
  assert.equal(rows.filter((r) => r.isPlayer).length, 1);
  for (const row of rows) {
    assert.equal(typeof row.name, 'string');
    assert.ok(row.name.length > 0);
    assert.ok(Number.isFinite(row.laurels));
    assert.ok(Number.isFinite(row.wins));
  }

  // Wins break a laurels tie before the player preference.
  const winsTable: ArenaSeasonState = {
    ...table,
    playerSeasonWins: 4,
    rivals: table.rivals.map((r, i) => (i === 1 ? { ...r, seasonWins: 5 } : r)),
  };
  const winsRows = arenaSeasonStandings(winsTable);
  // r1 and r2 have 8/5 and the player has 8/4: more wins rank above the tie.
  assert.equal(winsRows[0].id, r0.id);
  assert.equal(winsRows[1].id, r1.id);
  assert.equal(winsRows[2].id, r2.id);
  assert.equal(winsRows[3].isPlayer, true);

  assert.deepEqual(arenaSeasonStandings(null as unknown as ArenaSeasonState), []);
  assert.deepEqual(arenaSeasonStandings({ seasonIndex: 0 } as unknown as ArenaSeasonState), []);
}],
  ['arenaSeasonNextAction reports the single next step across the lifecycle', () => {
  assert.equal(arenaSeasonNextAction(magistrate()).kind, 'open');
  const c = opened();
  const firstOpen = stateOf(c).patronRequests.find((r) => r.status === 'open')!;
  const stageAction = arenaSeasonNextAction(c);
  assert.equal(stageAction.kind, 'stage_patron');
  assert.equal(stageAction.requestId, firstOpen.id);
  assert.ok(stageAction.label.length > 0 && stageAction.detail.length > 0);

  const allResolved: CampaignState = {
    ...c,
    arenaSeason: {
      ...stateOf(c),
      patronRequests: stateOf(c).patronRequests.map((r) => ({ ...r, status: 'lapsed' as const })),
    },
  };
  const waitAction = arenaSeasonNextAction(allResolved);
  assert.equal(waitAction.kind, 'wait');
  assert.equal(waitAction.requestId, undefined);

  const final = enterFinale();
  const finaleAction = arenaSeasonNextAction(final);
  assert.equal(finaleAction.kind, 'enter_finale');
  const finaleRival = stateOf(final).rivals.find((r) => r.id === stateOf(final).finale!.rivalId)!;
  assert.ok(finaleAction.label.includes(finaleRival.name));
  assert.ok(finaleAction.detail.length > 0);

  const lapsedFinale: CampaignState = { ...final, cycle: final.cycle + 1 };
  assert.equal(arenaSeasonNextAction(lapsedFinale).kind, 'wait');

  const closed = stepArenaSeason({
    ...c,
    cycle: c.cycle + 3,
    arenaSeason: { ...stateOf(c), laurels: 0 },
  });
  const closedAction = arenaSeasonNextAction(closed);
  assert.equal(closedAction.kind, 'closed');
  assert.ok(closedAction.label.length > 0 && closedAction.detail.length > 0);
}],
  ['arenaSeasonFinaleRival returns only the offered finale headliner', () => {
  assert.equal(arenaSeasonFinaleRival(magistrate()), null);
  const c = opened();
  assert.equal(arenaSeasonFinaleRival(c), null);
  const final = enterFinale();
  const state = stateOf(final);
  const rival = state.rivals.find((r) => r.id === state.finale!.rivalId)!;
  assert.deepEqual(arenaSeasonFinaleRival(final), rival);
  const closed = stepArenaSeason({
    ...final,
    cycle: final.cycle + 2,
  });
  assert.equal(stateOf(closed).phase, 'programme', 'expired finale recycled into a new season');
  assert.equal(arenaSeasonFinaleRival(closed), null);
}],
  ['arenaSeasonFinaleRival tolerates a finale that names a missing rival', () => {
  const final = enterFinale();
  const state = stateOf(final);
  const broken: CampaignState = {
    ...final,
    arenaSeason: {
      ...state,
      finale: { ...state.finale!, rivalId: 'ghost_rival' },
    },
  };
  // The normalizer drops a finale whose rival is not on the roster.
  assert.equal(arenaSeasonFinaleRival(broken), null);
}],
  ['full lifecycle: programme → qualification → finale win → closed → next season', () => {
  let c = opened();
  const start = c.arenaSeason!.startCycle;
  const openIds = c.arenaSeason!.rivals.map((r) => r.id);

  // Two regular wins in the opening cycle: +5 laurels and +1 win each.
  c = recordArenaSeasonBout(c, outcome({ victory: true, spectacle: 90, crowdDemandMet: true }));
  c = recordArenaSeasonBout(c, outcome({ victory: true, spectacle: 90, crowdDemandMet: true }));
  assert.equal(c.arenaSeason!.laurels, 10);
  assert.equal(c.arenaSeason!.playerSeasonWins, 2);
  assert.equal(c.arenaSeason!.phase, 'programme');

  // Round 2 and round 3: lapse, showcase, new cards.
  c = { ...c, cycle: start + 1 };
  c = stepArenaSeason(c);
  assert.equal(c.arenaSeason!.lastStepCycle, start + 1);
  c = recordArenaSeasonBout(c, outcome({ victory: true, spectacle: 90, crowdDemandMet: true }));
  assert.equal(c.arenaSeason!.laurels, 15);
  c = { ...c, cycle: start + 2 };
  c = stepArenaSeason(c);
  assert.equal(c.arenaSeason!.phase, 'programme');
  assert.equal(c.arenaSeason!.lastStepCycle, start + 2);
  for (const rival of c.arenaSeason!.rivals) {
    assert.equal(rival.showcaseCycle, start + 2);
    assert.equal(rival.seasonBouts, 3);
    assert.equal(rival.bouts, 3);
  }
  assert.ok(c.arenaSeason!.rivals.every((r) => r.seasonLaurels <= 12), 'three showcases at most 12 laurels');
  assert.ok(c.arenaSeason!.laurels > c.arenaSeason!.rivals[0].seasonLaurels, 'player leads on laurels');

  // Qualification at C+3.
  c = { ...c, cycle: start + 3 };
  c = stepArenaSeason(c);
  let state = c.arenaSeason!;
  assert.equal(state.phase, 'finale');
  assert.equal(state.finale!.rivalId, state.rivals.slice().sort((a, b) => b.seasonLaurels - a.seasonLaurels)[0].id);
  assert.equal(state.finale!.offeredCycle, start + 3);
  assert.equal(state.finale!.expiresCycle, start + 3);

  // Stage and win the finale.
  const launchRes = stageArenaSeasonCard(c, { kind: 'finale' });
  assert.equal(launchRes.ok, true, launchRes.message);
  const launch = launchRes.launch!;
  const laurelsBeforeFinale = state.laurels;
  const dinariiBefore = launchRes.campaign.dinarii;
  const won = recordArenaSeasonBout(
    launchRes.campaign,
    cardOutcome(launch, { victory: true, spectacle: 95, crowdDemandMet: true })
  );
  state = won.arenaSeason!;
  assert.equal(state.phase, 'closed');
  assert.equal(state.finale, null);
  assert.equal(state.lastSeason!.champion, true);
  assert.equal(state.lastSeason!.purse, ARENA_SEASON_CHAMPION_PURSE);
  assert.equal(state.laurels, laurelsBeforeFinale, 'finale grants no laurels');
  assert.equal(state.honours[0].champion, true);
  assert.equal(state.honours[0].title, 'Ludus Magnus, Season 1');
  assert.equal(won.dinarii - dinariiBefore, ARENA_SEASON_CHAMPION_PURSE + arenaStipulationStipend(launch.stipulationId, true));

  // Next step recycles the closed season at the same cycle.
  const cycleAtWin = won.cycle;
  const season2 = stepArenaSeason(won);
  const s2 = season2.arenaSeason!;
  assert.equal(s2.seasonIndex, 2);
  assert.equal(s2.phase, 'programme');
  assert.equal(s2.startCycle, cycleAtWin);
  assert.equal(s2.lastStepCycle, cycleAtWin);
  assert.equal(s2.laurels, 0);
  assert.equal(s2.playerSeasonWins, 0);
  assert.deepEqual(s2.honours, state.honours);
  assert.equal(s2.lastSeason?.champion, true);
  assert.equal(s2.lastResult, null);
  assert.deepEqual(s2.rivals.map((r) => r.id), openIds, 'the same four rivals return');
  for (const rival of s2.rivals) {
    assert.equal(rival.showcaseCycle, cycleAtWin, 'new season showcase ran');
    assert.equal(rival.seasonBouts, 1);
    assert.equal(rival.seasonLaurels <= 4, true);
  }
  assert.equal(s2.patronRequests.length, 2);
  assert.ok(s2.patronRequests.every((r) => r.cycle === cycleAtWin && r.status === 'open'));
  // A second step for the same cycle is inert.
  assert.equal(stepArenaSeason(season2), season2);
}],
  ['malformed numeric outcomes never leak NaN or Infinity into the season state', () => {
  const c = opened();
  const rival = c.arenaSeason!.rivals[0];
  const nasty = outcome({
    victory: true,
    spectacle: Number.NaN,
    combosTriggered: Number.NaN,
    crowdDemandMet: undefined,
    arenaOpponent: opponentFromRival(rival, false),
    spectacleGrade: undefined,
  });
  const after = recordArenaSeasonBout(c, nasty);
  const state = after.arenaSeason!;
  for (const value of [state.laurels, state.playerSeasonWins]) {
    assert.ok(Number.isFinite(value), 'top-level counters finite');
  }
  for (const r of state.rivals) {
    for (const key of ['bouts', 'wins', 'bestSpectacle', 'seasonLaurels', 'seasonBouts', 'seasonWins', 'showcaseCycle'] as const) {
      assert.ok(Number.isFinite(r[key]), `rival.${key} finite`);
    }
  }
  assert.ok(state.lastResult);
  assert.ok(Number.isFinite(state.lastResult!.laurelsDelta));
  assert.ok(Number.isFinite(state.lastResult!.cycle));
  // The repaired state still normalizes to itself.
  assert.deepEqual(normalizeArenaSeason(state), state);
}],
  ['the engine never mutates its inputs', () => {
  const c = opened();
  const snapshot = clone(c);
  stepArenaSeason({ ...c, cycle: c.cycle + 1 });
  recordArenaSeasonBout(c, outcome({ victory: true, spectacle: 70 }));
  stageArenaSeasonCard(c, { kind: 'patron', requestId: agentRequest(c).id });
  arenaSeasonStandings(stateOf(c));
  arenaSeasonNextAction(c);
  arenaSeasonFinaleRival(c);
  normalizeArenaSeason(stateOf(c));
  assert.deepEqual(c, snapshot);
}],
];

// ---------------------------------------------------------------------------
// normalizeArenaSeason
// ---------------------------------------------------------------------------









// ---------------------------------------------------------------------------
// openArenaSeason
// ---------------------------------------------------------------------------




// ---------------------------------------------------------------------------
// stepArenaSeason
// ---------------------------------------------------------------------------









// ---------------------------------------------------------------------------
// stageArenaSeasonCard
// ---------------------------------------------------------------------------




// ---------------------------------------------------------------------------
// recordArenaSeasonBout — guards and the laurel table
// ---------------------------------------------------------------------------







// ---------------------------------------------------------------------------
// Patron settlement
// ---------------------------------------------------------------------------





// ---------------------------------------------------------------------------
// Finale settlement
// ---------------------------------------------------------------------------





// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------





// ---------------------------------------------------------------------------
// Full lifecycle and once-only end-to-end checks
// ---------------------------------------------------------------------------




test('arenaSeason.test.ts — 46 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaSeason.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
