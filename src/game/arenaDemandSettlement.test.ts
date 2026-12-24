// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 3 settlement coverage: the crowd's demand payout and the arena bout
 * ledger, both wired into `applyArenaOutcomePost` (strategyEngine).
 *
 * Every case settles a real `createCombatEncounter` card through
 * `buildCombatOutcome` + `applyCombatOutcome`, so the purse, the circuit bonus,
 * the legacy fervor and the ledger row are exercised together rather than
 * asserting hand-built arithmetic on a synthetic record.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARENA_BOUT_LEDGER_CAP } from './arenaCareer';
import { normalizeArenaRecord } from './arenaCircuitEngine';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { gradeBout } from './spectacleGrade';
import { applyCombatOutcome, clamp, createInitialCampaign } from './strategyEngine';
import type {
  ArenaBoutRecord,
  ArenaRecord,
  CampaignState,
  CombatOutcome,
  CombatState,
  CrowdDemand,
} from './types';

const defaultProfile = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

/**
 * A fixed demand: `butcher` is met by two fallen enemies, which lets a case
 * choose met/unmet purely from the terminal counters while the rewards stay
 * known constants (the real draw is random-looking per campaign seed).
 */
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

/** A low-born record: circuit tier 0 (no purse bonus) with a known fervor. */
function lowSandRecord(overrides: Partial<ArenaRecord> = {}): ArenaRecord {
  return {
    tournamentsHeld: 2,
    tournamentsWon: 0,
    spectacleHigh: 40,
    crowdFervor: 20,
    ...overrides,
  };
}

/** A real Gladiator Games card, with the demand pinned to `DEMAND`. */
function arenaCard(campaign: CampaignState, overrides: Partial<CombatState> = {}): CombatState {
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  return { ...encounter, crowdDemand: DEMAND, ...overrides };
}

/** Settle one card exactly the way the App does. */
function settle(
  campaign: CampaignState,
  overrides: Partial<CombatState> = {}
): { state: CombatState; outcome: CombatOutcome; after: CampaignState } {
  const state = arenaCard(campaign, overrides);
  const outcome = buildCombatOutcome(state, campaign);
  return { state, outcome, after: applyCombatOutcome(campaign, outcome) };
}

/** The one ledger row a single settlement should append. */
function onlyBout(campaign: CampaignState): ArenaBoutRecord {
  const bouts = normalizeArenaRecord(campaign.arenaRecord).lastBouts;
  assert.equal(bouts.length, 1, 'exactly one ledger row per arena outcome');
  return bouts[0];
}

/**
 * What a sovereign gladiator victory pays before the crowd demand: the engine
 * reports `dinariiEarned` and settlement adds the Amphitheatrum's house purse
 * (+85) plus the circuit percentage — untouched by Wave 3.
 */
function sovereignVictoryPurse(outcome: CombatOutcome): number {
  return outcome.dinariiEarned + 85 + (outcome.circuitBonus ?? 0);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a met crowd demand pays dinarii, fervor and fame once and records a met bout', () => {
  const campaign: CampaignState = {
    ...createInitialCampaign(defaultProfile),
    arenaRecord: lowSandRecord(),
  };
  const { outcome, after } = settle(campaign, {
    phase: 'victory',
    enemiesDefeated: 2,
    combosTriggered: 0,
    turn: 3,
  });

  assert.equal(outcome.crowdDemandMet, true, 'the Butcher is met by two kills');
  assert.equal(outcome.crowdDemandBonus, DEMAND.rewardDinarii);
  assert.equal(outcome.crowdDemand?.kind, 'butcher', 'the full demand rides on the outcome');
  assert.equal(
    outcome.dinariiEarned,
    230,
    'the reported purse stays the base purse — the demand bonus is never folded in'
  );

  // Paid exactly once: base purse + the demand's dinarii, nothing else.
  assert.equal(
    after.dinarii - campaign.dinarii,
    sovereignVictoryPurse(outcome) + DEMAND.rewardDinarii,
    'the met demand pays its dinarii exactly once'
  );

  const record = normalizeArenaRecord(after.arenaRecord);
  // Legacy fervor on an ungraded win: combos * 2 + 4, then the demand's fervor.
  assert.equal(record.crowdFervor, clamp(20 + 4 + DEMAND.rewardFervor, 0, 100));
  assert.equal(record.arenaFame, DEMAND.rewardFame, 'the met demand pays its arena fame');
  assert.equal(record.crowdBoredom, 0, 'a met demand adds no boredom');

  const bout = onlyBout(after);
  assert.equal(bout.victory, true);
  assert.equal(bout.crowdDemandMet, true);
  assert.equal(bout.label, 'gladiator_games');
  assert.equal(bout.cycle, campaign.cycle);
  assert.equal(bout.purse, outcome.dinariiEarned, 'the row stores the base purse, not the bonus');
  assert.equal(bout.spectacle, 30, 'an ungraded card stores the legacy spectacle (30 + 0 combos)');
  assert.equal(bout.grade, null);
}],
  ['a failed crowd demand adds boredom only and records an unmet bout', () => {
  const campaign: CampaignState = {
    ...createInitialCampaign(defaultProfile),
    arenaRecord: lowSandRecord(),
  };
  const { outcome, after } = settle(campaign, {
    phase: 'victory',
    enemiesDefeated: 0,
    combosTriggered: 0,
    turn: 4,
  });

  assert.equal(outcome.crowdDemandMet, false, 'no kills means the Butcher is unmet');
  assert.equal(outcome.crowdDemandBonus, 0);
  assert.equal(
    after.dinarii - campaign.dinarii,
    sovereignVictoryPurse(outcome),
    'a failed demand pays no coin at all'
  );

  const record = normalizeArenaRecord(after.arenaRecord);
  assert.equal(record.crowdFervor, 24, 'no reward fervor: legacy 4 only');
  assert.equal(record.arenaFame, 0, 'no reward fame');
  assert.equal(record.crowdBoredom, DEMAND.failureBoredom, 'the failed demand costs boredom');

  const bout = onlyBout(after);
  assert.equal(bout.crowdDemandMet, false);
  assert.equal(bout.victory, true);
}],
  ['a defeat still appends a ledger row and pays no victory rewards', () => {
  const campaign: CampaignState = {
    ...createInitialCampaign(defaultProfile),
    arenaRecord: lowSandRecord(),
  };
  const { outcome, after } = settle(campaign, {
    phase: 'defeat',
    enemiesDefeated: 0,
    combosTriggered: 0,
    turn: 4,
  });

  assert.equal(outcome.victory, false);
  assert.equal(outcome.dinariiEarned, 0, 'a lost card pays no purse');
  // The loss still pays the normal consolation (half the defeat XP, no circuit bonus).
  assert.equal(after.dinarii - campaign.dinarii, Math.round(outcome.xpEarned / 2));

  const record = normalizeArenaRecord(after.arenaRecord);
  assert.equal(record.arenaFame, 0, 'a defeat never earns arena fame');
  assert.equal(
    record.crowdFervor,
    20,
    'a defeat earns no legacy fervor and no demand reward, only failure boredom'
  );
  assert.equal(record.crowdBoredom, DEMAND.failureBoredom);

  const bout = onlyBout(after);
  assert.equal(bout.victory, false);
  assert.equal(bout.crowdDemandMet, false);
  assert.equal(bout.purse, 0);
  assert.equal(bout.spectacle, 30);
}],
  ['the bout ledger keeps the last six bouts newest-first', () => {
  let campaign: CampaignState = {
    ...createInitialCampaign(defaultProfile),
    arenaRecord: lowSandRecord(),
  };
  const firstCycle = campaign.cycle;

  for (let i = 0; i < ARENA_BOUT_LEDGER_CAP + 1; i += 1) {
    const { after } = settle(campaign, {
      phase: 'victory',
      enemiesDefeated: 2,
      combosTriggered: 0,
      turn: 3,
    });
    campaign = { ...after, cycle: campaign.cycle + 1 };
  }

  const bouts = normalizeArenaRecord(campaign.arenaRecord).lastBouts;
  assert.equal(bouts.length, ARENA_BOUT_LEDGER_CAP, 'the ledger never grows past six');
  assert.deepEqual(
    bouts.map((b) => b.cycle),
    [firstCycle + 6, firstCycle + 5, firstCycle + 4, firstCycle + 3, firstCycle + 2, firstCycle + 1],
    'newest bout first, oldest dropped'
  );
  assert.ok(
    bouts.every((b) => b.victory && b.crowdDemandMet),
    'every stored bout keeps its own verdict'
  );
}],
  ['a legacy outcome without a demand still appends a row and moves no purse', () => {
  const campaign: CampaignState = {
    ...createInitialCampaign(defaultProfile),
    arenaRecord: lowSandRecord(),
  };
  const legacyState: CombatState = { ...arenaCard(campaign, {
    phase: 'victory',
    enemiesDefeated: 1,
    combosTriggered: 0,
    turn: 3,
  }), crowdDemand: undefined };
  const outcome = buildCombatOutcome(legacyState, campaign);

  assert.equal(outcome.crowdDemand, undefined, 'a legacy state reports no demand');
  assert.equal(outcome.crowdDemandMet, undefined);
  const after = applyCombatOutcome(campaign, outcome);

  assert.equal(
    after.dinarii - campaign.dinarii,
    sovereignVictoryPurse(outcome),
    'a demandless bout changes no purse'
  );
  const record = normalizeArenaRecord(after.arenaRecord);
  assert.equal(record.crowdFervor, 24, 'the legacy fervor is unchanged');
  assert.equal(record.arenaFame, 0);
  assert.equal(record.crowdBoredom, 0);

  const bout = onlyBout(after);
  assert.equal(bout.crowdDemandMet, false, 'a legacy bout is recorded as unmet, not missing');
  assert.equal(bout.victory, true);
  assert.equal(bout.purse, outcome.dinariiEarned);
}],
  ['a corrupt record and corrupt counters never put NaN in the ledger', () => {
  const base = createInitialCampaign(defaultProfile);
  const corruptCounters = {
    tournamentsHeld: Number.NaN,
    tournamentsWon: Number.NaN,
    spectacleHigh: Number.NaN,
    crowdFervor: Number.NaN,
    arenaFame: Number.NaN,
    crowdBoredom: Number.NaN,
    streak: Number.NaN,
  } as unknown as ArenaRecord;
  const campaign: CampaignState = {
    ...base,
    cycle: Number.NaN,
    arenaRecord: corruptCounters,
  };
  const state = arenaCard(campaign, {
    phase: 'victory',
    enemiesDefeated: 2,
    combosTriggered: 0,
    turn: 3,
  });
  const outcome: CombatOutcome = {
    ...buildCombatOutcome(state, campaign),
    combosTriggered: Number.NaN,
    spectacle: Number.NaN,
  };
  const after = applyCombatOutcome(campaign, outcome);

  const record = normalizeArenaRecord(after.arenaRecord);
  for (const key of ['crowdFervor', 'arenaFame', 'crowdBoredom', 'spectacleHigh'] as const) {
    assert.ok(Number.isFinite(record[key]), `${key} stays finite`);
  }
  const bout = onlyBout(after);
  assert.ok(Number.isFinite(bout.cycle) && bout.cycle >= 0, 'the row cycle is finite');
  assert.ok(Number.isFinite(bout.spectacle), 'the row spectacle is finite');
  assert.ok(Number.isFinite(bout.purse) && bout.purse >= 0, 'the row purse is finite');
  assert.equal(bout.spectacle, 30, 'a corrupt spectacle falls back to the legacy value');
  assert.equal(bout.cycle, 1, 'a corrupt campaign cycle falls back to 1');
}],
  ['a graded bout stores its grade and graded spectacle, keeping the purse base-only', () => {
  const campaign: CampaignState = {
    ...createInitialCampaign(defaultProfile),
    arenaRecord: lowSandRecord(),
  };
  const state = arenaCard(campaign, {
    phase: 'victory',
    enemiesDefeated: 2,
    combosTriggered: 0,
    turn: 3,
  });
  const base = buildCombatOutcome(state, campaign);
  // App grades the bout ONCE and attaches the same numbers settlement pays.
  const grade = gradeBout({ combat: state, campaign, events: [], interventions: [] });
  const outcome: CombatOutcome = { ...base, spectacle: grade.spectacle, spectacleGrade: grade };
  const after = applyCombatOutcome(campaign, outcome);

  assert.equal(base.crowdDemandMet, true);
  assert.equal(
    after.dinarii - campaign.dinarii,
    sovereignVictoryPurse(base) + grade.bonusDinarii + DEMAND.rewardDinarii,
    'graded purse bonus and the met demand each pay exactly once'
  );

  const record = normalizeArenaRecord(after.arenaRecord);
  assert.equal(
    record.crowdFervor,
    clamp(20 + grade.fervorDelta + DEMAND.rewardFervor, 0, 100),
    'graded fervor plus the demand reward'
  );
  assert.equal(
    record.arenaFame,
    clamp(grade.fameDelta + DEMAND.rewardFame, 0, 100),
    'graded fame plus the demand reward'
  );
  assert.equal(record.crowdBoredom, clamp(grade.boredomDelta, 0, 100));

  const bout = onlyBout(after);
  assert.equal(bout.grade, grade.grade, 'the ledger stores the grade the crowd saw');
  assert.equal(bout.spectacle, grade.spectacle);
  assert.equal(bout.purse, base.dinariiEarned, 'the graded bonus never inflates the ledger purse');
  assert.equal(bout.crowdDemandMet, true);
}],
];







test('arenaDemandSettlement.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaDemandSettlement.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
