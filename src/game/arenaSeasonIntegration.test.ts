// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 6 integration coverage — Ludus Magni across the real engines.
 *
 * These cases deliberately do NOT hand-build season state for the paths under
 * test: they open a real season, stage a real card, create a real combat
 * encounter, build its outcome and settle it through `applyCombatOutcome`.
 * That exercises the whole chain the App uses:
 *   arenaSeason → arenaStipulations/arenaRivals → combatEngine →
 *   strategyEngine (circuit + demand + season) → saveSystem.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_SEASON_CHAMPION_PURSE,
  ARENA_SEASON_RUNNER_UP_PURSE,
  normalizeArenaSeason,
  openArenaSeason,
  recordArenaSeasonBout,
  stageArenaSeasonCard,
  stepArenaSeason,
} from './arenaSeason';
import { normalizeArenaRecord } from './arenaCircuitEngine';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { arenaStipulationStipend, applyArenaStipulation } from './arenaStipulations';
import {
  loadGameFromSlot,
  normalizeCampaign,
  saveGameToSlot,
  StorageLike,
} from './saveSystem';
import { advanceGlobalCycle, applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import type {
  ArenaBoutRecord,
  ArenaRecord,
  CampaignState,
  CombatOutcome,
  CombatState,
  CrowdDemand,
} from './types';
import type { ArenaSeasonLaunch } from './arenaSeason';

const PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'inquisitor' as const,
  companionId: 'sentinel' as const,
  sigilId: 'eclipse' as const,
  traitIds: ['shadow_fingered' as const, 'ruthless_machiavellian' as const],
};

/** The same fixed demand the Wave 3 tests use; met by two fallen enemies. */
const DEMAND: CrowdDemand = {
  id: 'crowd_demand_test_butcher',
  kind: 'butcher',
  label: "The Butcher's Toll",
  line: 'Two bodies, minimum. The sand is thirsty and the mob counts.',
  rewardDinarii: 45,
  rewardFervor: 8,
  rewardFame: 3,
  failureBoredom: 6,
};

/** A vetted sovereign at the magistrate stage (cycle 3, low dominance). */
function magistrateCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const passedInquiries = (base.vetting.inquiries ?? []).map((inquiry) => inquiry.id);
  return {
    ...base,
    cycle: 3,
    // A genuinely vetted sovereign: save repair recomputes completion from
    // the docket and the duel, so a bare `completed: true` would be demoted.
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: passedInquiries,
    },
    // Deterministic low-sand arena state so circuit / fervor arithmetic is known.
    arenaRecord: {
      ...normalizeArenaRecord(base.arenaRecord),
      tournamentsWon: 0,
      tournamentsHeld: 0,
      crowdFervor: 10,
      arenaFame: 0,
      crowdBoredom: 0,
      lastBouts: [],
    },
    ...overrides,
  };
}

/** A real gladiator card with `launch`'s opponent, season card and stipulation. */
function seasonCombat(
  campaign: CampaignState,
  launch: ArenaSeasonLaunch | null,
  overrides: Partial<CombatState> = {}
): CombatState {
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  let state: CombatState = {
    ...encounter,
    phase: 'victory',
    // One kill meets the encounter's auto-issued first-blood crowd demand.
    enemiesDefeated: 1,
    ...overrides,
  };
  if (launch) {
    state = {
      ...state,
      arenaOpponent: launch.opponent,
      arenaSeasonCard: launch.card,
    };
    state = applyArenaStipulation(state, launch.stipulationId);
  }
  return state;
}

/** Build an outcome with a good spectacle and (optionally) a met crowd demand. */
function goodOutcome(
  state: CombatState,
  campaign: CampaignState,
  patch: Partial<CombatOutcome> = {}
): CombatOutcome {
  return {
    ...buildCombatOutcome(state, campaign),
    spectacle: 85,
    ...patch,
  };
}

/** Settle through the public strategyEngine entry, exactly as the App does. */
function settle(
  campaign: CampaignState,
  state: CombatState,
  patch: Partial<CombatOutcome> = {}
): { outcome: CombatOutcome; after: CampaignState } {
  const outcome = goodOutcome(state, campaign, patch);
  return { outcome, after: applyCombatOutcome(campaign, outcome) };
}

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 6: buildCombatOutcome copies the arena card fields and settlement records them', () => {
  const opened = openArenaSeason(magistrateCampaign());
  assert.equal(opened.ok, true, opened.message);
  const request = opened.campaign.arenaSeason!.patronRequests.find((r) => r.status === 'open')!;
  assert.ok(request, 'an open patron request exists');
  const staged = stageArenaSeasonCard(opened.campaign, {
    kind: 'patron',
    requestId: request.id,
  });
  assert.equal(staged.ok, true, staged.message);
  const launch = staged.launch!;

  const state = seasonCombat(staged.campaign, launch, { phase: 'victory' });
  const outcome = goodOutcome(state, staged.campaign);
  assert.deepEqual(outcome.arenaOpponent, launch.opponent);
  assert.equal(outcome.arenaStipulation, request.stipulationId);
  assert.deepEqual(outcome.arenaSeasonCard, launch.card);

  const after = applyCombatOutcome(staged.campaign, outcome);
  const row = normalizeArenaRecord(after.arenaRecord).lastBouts[0];
  assert.equal(row.opponentRivalId, request.rivalId);
  assert.equal(row.opponentName, launch.opponent.name);
  assert.equal(row.stipulationId, request.stipulationId);
}],
  ['Wave 6: a staged patron programme card pays base purse + stipend + patron pay and laurels once', () => {
  const opened = openArenaSeason(magistrateCampaign());
  assert.equal(opened.ok, true, opened.message);
  const request = opened.campaign.arenaSeason!.patronRequests.find((r) => r.status === 'open')!;
  const staged = stageArenaSeasonCard(opened.campaign, {
    kind: 'patron',
    requestId: request.id,
  });
  assert.equal(staged.ok, true, staged.message);
  const launch = staged.launch!;
  const before = staged.campaign;
  const rivalBefore = before.arenaSeason!.rivals.find((r) => r.id === request.rivalId)!;

  const state = seasonCombat(before, launch, { phase: 'victory' });
  const { outcome, after } = settle(before, state);
  assert.equal(outcome.crowdDemandMet, true, 'the opening demand is met by the first kill');

  // The patron request is settled exactly once, with a readable outcome note.
  const settledRequest = after.arenaSeason!.patronRequests.find((r) => r.id === request.id)!;
  assert.equal(settledRequest.status, 'met');
  assert.ok(settledRequest.outcomeNote.length > 0);
  assert.equal(after.arenaSeason!.phase, 'programme');

  // Purse composition: base sovereign purse + circuit + stipend + patron pay.
  const stipend = arenaStipulationStipend(request.stipulationId, true);
  assert.ok(stipend > 0, 'a victory under a stipulation earns its stipend');
  const expectedDelta =
    outcome.dinariiEarned +
    85 +
    (outcome.circuitBonus ?? 0) +
    (outcome.crowdDemandBonus ?? 0) +
    stipend +
    request.payDinarii;
  assert.equal(
    after.dinarii - before.dinarii,
    expectedDelta,
    'base, circuit, demand, stipend and patron payouts all add'
  );

  // Programme laurels: win 3 + good spectacle fallback 1 + met demand 1 + met patron 1.
  assert.equal(after.arenaSeason!.laurels, before.arenaSeason!.laurels + 6);
  assert.equal(after.arenaSeason!.playerSeasonWins, before.arenaSeason!.playerSeasonWins + 1);

  // The headlining rival fought and lost; no laurels are granted to rivals here.
  const rivalAfter = after.arenaSeason!.rivals.find((r) => r.id === request.rivalId)!;
  assert.equal(rivalAfter.bouts, rivalBefore.bouts + 1);
  assert.equal(rivalAfter.seasonBouts, rivalBefore.seasonBouts + 1);
  assert.equal(rivalAfter.wins, rivalBefore.wins);
  assert.equal(rivalAfter.seasonWins, rivalBefore.seasonWins);
  assert.equal(rivalAfter.seasonLaurels, rivalBefore.seasonLaurels);

  // Replaying the same settled card cannot pay the patron or the laurels again.
  const replayed = recordArenaSeasonBout(after, outcome);
  assert.equal(replayed.dinarii, after.dinarii);
  assert.equal(replayed.arenaSeason!.laurels, after.arenaSeason!.laurels);
  assert.equal(
    replayed.arenaSeason!.patronRequests.find((r) => r.id === request.id)!.status,
    'met'
  );
}],
  ['Wave 6: reaching the finale through stepArenaSeason and winning crowns the champion once', () => {
  const opened = openArenaSeason(magistrateCampaign());
  assert.equal(opened.ok, true, opened.message);
  const beforeFinale: CampaignState = {
    ...opened.campaign,
    cycle: 6, // startCycle 3 + 3
    arenaSeason: { ...opened.campaign.arenaSeason!, laurels: 99 },
  };
  const stepped = stepArenaSeason(beforeFinale);
  assert.equal(stepped.arenaSeason!.phase, 'finale');
  assert.ok(stepped.arenaSeason!.finale, 'a finale card was offered');
  const staged = stageArenaSeasonCard(stepped, { kind: 'finale' });
  assert.equal(staged.ok, true, staged.message);
  const launch = staged.launch!;
  assert.equal(launch.kind, 'finale');

  const state = seasonCombat(staged.campaign, launch, { phase: 'victory' });
  const { outcome, after } = settle(staged.campaign, state);

  assert.equal(after.arenaSeason!.phase, 'closed');
  assert.equal(after.arenaSeason!.finale, null);
  assert.equal(after.arenaSeason!.lastSeason?.champion, true);
  assert.equal(after.arenaSeason!.lastSeason?.runnerUp, false);
  assert.equal(after.arenaSeason!.lastSeason?.forfeited, false);
  assert.equal(after.arenaSeason!.lastSeason?.purse, ARENA_SEASON_CHAMPION_PURSE);
  assert.equal(after.arenaSeason!.honours.length, 1);
  assert.equal(after.arenaSeason!.honours[0].champion, true);
  assert.match(after.arenaSeason!.honours[0].title, /Ludus Magnus/);

  const expectedDelta =
    outcome.dinariiEarned +
    85 +
    (outcome.circuitBonus ?? 0) +
    (outcome.crowdDemandBonus ?? 0) +
    arenaStipulationStipend(launch.stipulationId, true) +
    ARENA_SEASON_CHAMPION_PURSE;
  assert.equal(after.dinarii - staged.campaign.dinarii, expectedDelta);

  // A replay of the settled finale card neither pays again nor adds an honour.
  const replayed = recordArenaSeasonBout(after, outcome);
  assert.equal(replayed.dinarii, after.dinarii);
  assert.equal(replayed.arenaSeason!.honours.length, after.arenaSeason!.honours.length);
  assert.equal(replayed.arenaSeason!.phase, 'closed');
}],
  ['Wave 6: a finale defeat is the paid runner-up with no champion honour', () => {
  const opened = openArenaSeason(magistrateCampaign());
  assert.equal(opened.ok, true, opened.message);
  const beforeFinale: CampaignState = {
    ...opened.campaign,
    cycle: 6,
    arenaSeason: { ...opened.campaign.arenaSeason!, laurels: 99 },
  };
  const stepped = stepArenaSeason(beforeFinale);
  assert.equal(stepped.arenaSeason!.phase, 'finale');
  const staged = stageArenaSeasonCard(stepped, { kind: 'finale' });
  assert.equal(staged.ok, true, staged.message);
  const launch = staged.launch!;

  const state = seasonCombat(staged.campaign, launch, { phase: 'defeat', enemiesDefeated: 0 });
  const before = staged.campaign;
  const { outcome, after } = settle(before, state, {});

  assert.equal(outcome.victory, false);
  assert.equal(after.arenaSeason!.phase, 'closed');
  assert.equal(after.arenaSeason!.lastSeason?.champion, false);
  assert.equal(after.arenaSeason!.lastSeason?.runnerUp, true);
  assert.equal(after.arenaSeason!.lastSeason?.purse, ARENA_SEASON_RUNNER_UP_PURSE);
  assert.equal(after.arenaSeason!.honours.length, 1);
  assert.equal(after.arenaSeason!.honours[0].champion, false);
  assert.match(after.arenaSeason!.honours[0].title, /Runner-up/);

  // Losing base consolation (xpEarned / 2, low circuit so no % bonus) + runner-up purse.
  const expectedDelta =
    Math.round(outcome.xpEarned / 2) + ARENA_SEASON_RUNNER_UP_PURSE;
  assert.equal(after.dinarii - before.dinarii, expectedDelta);
}],
  ['Wave 6: circuit + crowd demand + programme laurels compose on a regular arena card', () => {
  const opened = openArenaSeason(magistrateCampaign());
  assert.equal(opened.ok, true, opened.message);
  // A high-circuit record so the circuit bonus is non-zero at settlement.
  const before: CampaignState = {
    ...opened.campaign,
    arenaRecord: {
      ...normalizeArenaRecord(opened.campaign.arenaRecord),
      tournamentsWon: 9,
      crowdFervor: 10,
      lastBouts: [],
    },
  };
  const rivalsBefore = JSON.stringify(before.arenaSeason!.rivals);

  const state = seasonCombat(before, null, {
    phase: 'victory',
    enemiesDefeated: 2,
    combosTriggered: 0,
    turn: 3,
    crowdDemand: DEMAND,
  });
  const { outcome, after } = settle(before, state);

  assert.equal(outcome.crowdDemandMet, true, 'the Butcher demand is met by two kills');
  assert.equal(outcome.crowdDemandBonus, DEMAND.rewardDinarii);
  assert.ok((outcome.circuitBonus ?? 0) > 0, 'the high circuit pays a percentage bonus');

  const expectedDelta =
    outcome.dinariiEarned +
    85 +
    (outcome.circuitBonus ?? 0) +
    DEMAND.rewardDinarii;
  assert.equal(after.dinarii - before.dinarii, expectedDelta);

  // Non-season win: 3 laurels + good-grade fallback + met crowd demand; no patron laurel.
  assert.equal(after.arenaSeason!.laurels, before.arenaSeason!.laurels + 5);
  assert.equal(after.arenaSeason!.playerSeasonWins, before.arenaSeason!.playerSeasonWins + 1);

  // No rival was named on this card: the roster is untouched.
  assert.equal(JSON.stringify(after.arenaSeason!.rivals), rivalsBefore);

  // The ledger row carries the demand result but no Wave 6 card metadata.
  const row = normalizeArenaRecord(after.arenaRecord).lastBouts[0];
  assert.equal(row.crowdDemandMet, true);
  assert.equal(row.opponentRivalId, undefined);
  assert.equal(row.opponentName, undefined);
  assert.equal(row.stipulationId, undefined);

  // The circuit advanced on the same settlement without overwriting the purse.
  assert.ok(normalizeArenaRecord(after.arenaRecord).tournamentsWon > 9);
}],
  ['Wave 6: advanceGlobalCycle steps the season once and keeps the magistrate gate', () => {
  const base = createInitialCampaign(PROFILE);
  const citizen: CampaignState = {
    ...base,
    cycle: 1,
    vetting: { ...base.vetting, completed: true },
    arenaRecord: normalizeArenaRecord(base.arenaRecord),
  };
  let campaign: CampaignState = citizen;
  campaign = advanceGlobalCycle(campaign);
  assert.equal(campaign.cycle, 2);
  assert.equal(campaign.arenaSeason, undefined, 'a citizen below magistrate gets no season');

  campaign = advanceGlobalCycle(campaign);
  assert.equal(campaign.cycle, 3);
  assert.ok(campaign.arenaSeason, 'magistrate stage opens the first season');
  assert.equal(campaign.arenaSeason!.seasonIndex, 1);
  assert.equal(campaign.arenaSeason!.phase, 'programme');
  assert.equal(campaign.arenaSeason!.startCycle, 3);
  assert.equal(campaign.arenaSeason!.lastStepCycle, 3);
  assert.equal(campaign.arenaSeason!.rivals.length, 4);
  assert.ok(campaign.arenaSeason!.patronRequests.length > 0);
  assert.equal(
    campaign.arenaSeason!.lastStepCycle >= campaign.cycle,
    true,
    'the cycle step guard is primed for the new cycle'
  );

  // A second advance from the same cycle steps the season exactly once more
  // (new cycle), not once per nested helper.
  const next = advanceGlobalCycle(campaign);
  assert.equal(next.cycle, 4);
  assert.equal(next.arenaSeason!.lastStepCycle, 4);
}],
  ['Wave 6: save round-trip preserves season state, combat card fields and bout metadata', () => {
  const opened = openArenaSeason(magistrateCampaign());
  assert.equal(opened.ok, true, opened.message);
  const request = opened.campaign.arenaSeason!.patronRequests.find((r) => r.status === 'open')!;
  const staged = stageArenaSeasonCard(opened.campaign, {
    kind: 'patron',
    requestId: request.id,
  });
  assert.equal(staged.ok, true, staged.message);
  const launch = staged.launch!;
  const state = seasonCombat(staged.campaign, launch, { phase: 'victory' });
  const { after } = settle(staged.campaign, state);

  const storage = memoryStorage();
  const saved = saveGameToSlot('slot_1', after, state, 'polity', [], 'wave6', storage);
  assert.equal(saved.ok, true);
  const loaded = loadGameFromSlot('slot_1', storage);
  assert.ok(loaded, 'the wave 6 save loads');

  const expectedSeason = JSON.parse(
    JSON.stringify(normalizeArenaSeason(after.arenaSeason))
  );
  assert.deepEqual(loaded!.campaign.arenaSeason, expectedSeason);
  assert.equal(loaded!.campaign.arenaSeason!.seasonIndex, 1);
  assert.equal(
    loaded!.campaign.arenaSeason!.patronRequests.find((r) => r.id === request.id)!.status,
    'met'
  );

  // The combat season fields survive the archive encode/decode untouched.
  assert.deepEqual(loaded!.combat!.arenaOpponent, launch.opponent);
  assert.equal(loaded!.combat!.arenaStipulation, request.stipulationId);
  assert.deepEqual(loaded!.combat!.arenaSeasonCard, launch.card);

  // The ledger row's optional Wave 6 fields also survive.
  const row = normalizeArenaRecord(loaded!.campaign.arenaRecord).lastBouts[0];
  assert.equal(row.opponentRivalId, request.rivalId);
  assert.equal(row.opponentName, launch.opponent.name);
  assert.equal(row.stipulationId, request.stipulationId);
}],
  ['Wave 6: legacy saves without any season fields still load and the real normalizer runs', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(base.arenaSeason, undefined, 'baseline campaign is a legacy shape');
  const storage = memoryStorage();
  assert.equal(saveGameToSlot('slot_1', base, null, 'polity', [], 'legacy', storage).ok, true);
  const loaded = loadGameFromSlot('slot_1', storage);
  assert.ok(loaded, 'a legacy save without arenaSeason loads');
  assert.equal(loaded!.campaign.arenaSeason, undefined);
  assert.equal(loaded!.combat, null);

  // The placeholder used to keep any object; load repair must now run the
  // engine's total normalizer instead.
  const corrupt = normalizeCampaign({
    ...base,
    arenaSeason: { junk: true },
  } as unknown as CampaignState);
  assert.equal(corrupt.arenaSeason, undefined);
}],
  ['Wave 6: normalizeBoutRecord preserves only valid optional metadata', () => {
  const base = normalizeArenaRecord(undefined);
  const validRow = {
    cycle: 4,
    label: 'gladiator_games',
    victory: true,
    spectacle: 74,
    grade: null,
    purse: 200,
    crowdDemandMet: true,
    opponentRivalId: 'rival_house_1',
    opponentName: 'Brutus',
    stipulationId: 'beast_gate',
  } as ArenaBoutRecord;
  const badRow = {
    cycle: 3,
    label: 'gladiator_games',
    victory: false,
    spectacle: 55,
    grade: null,
    purse: 100,
    crowdDemandMet: false,
    opponentRivalId: '',
    opponentName: 7,
    stipulationId: 'not-a-stipulation',
  } as unknown as ArenaBoutRecord;
  const legacyRow = {
    cycle: 2,
    label: 'gladiator_games',
    victory: true,
    spectacle: 60,
    grade: null,
    purse: 90,
    crowdDemandMet: false,
  } as ArenaBoutRecord;

  const normalized = normalizeArenaRecord({
    ...base,
    lastBouts: [validRow, badRow, legacyRow],
  } as ArenaRecord);

  assert.equal(normalized.lastBouts.length, 3);
  assert.deepEqual(normalized.lastBouts[0], validRow);
  assert.equal('opponentRivalId' in normalized.lastBouts[1], false);
  assert.equal('opponentName' in normalized.lastBouts[1], false);
  assert.equal('stipulationId' in normalized.lastBouts[1], false);
  assert.deepEqual(normalized.lastBouts[2], legacyRow);
  assert.equal('opponentRivalId' in normalized.lastBouts[2], false);
}],
];









test('arenaSeasonIntegration.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaSeasonIntegration.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
