// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Acceptance for The Purse and the Odds (Wave 2 §1).
 *
 * Covers odds finiteness and clamps, every documented rejection, the
 * exactly-once deduction, both winning markets, a lost stake, the settle-once
 * guard, NaN-proofing and a JSON save round-trip.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPECTACLE_PAYOUT_FLOOR,
  WAGER_LIMITS,
  computeWagerOdds,
  placeArenaWager,
  projectArenaWagerResult,
  quoteArenaWager,
  settleArenaWager,
} from './arenaWager';
import { createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import { startArenaShow } from './arenaShow';
import type {
  ArenaBetKind,
  CampaignState,
  CombatOutcome,
  CombatState,
  CombatUnit,
  SpectacleGrade,
} from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

function makeCampaign(dinarii = 1000): CampaignState {
  return { ...createInitialCampaign(PROFILE), dinarii };
}

/** A real gladiator_games bout: turn 1, player phase, `lastActionSeq: 0`. */
function makeCombat(campaign: CampaignState): CombatState {
  return createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
}

let unitSeq = 0;
function unit(
  faction: CombatUnit['faction'],
  overrides: Partial<CombatUnit> = {}
): CombatUnit {
  unitSeq += 1;
  return {
    id: `test_${faction}_${unitSeq}`,
    name: `Test ${faction} ${unitSeq}`,
    faction,
    roleTag: 'Test Fighter',
    x: 0,
    y: 0,
    hp: 100,
    maxHp: 100,
    shield: 0,
    ap: 2,
    maxAp: 2,
    attack: 10,
    armor: 5,
    moveRange: 3,
    hasMoved: false,
    prime: null,
    stunned: false,
    abilityIds: [],
    facing: 'right',
    ...overrides,
  };
}

function withUnits(combat: CombatState, units: CombatUnit[]): CombatState {
  return { ...combat, units };
}

function outcome(victory: boolean): CombatOutcome {
  return {
    victory,
    nationId: 'europa',
    missionType: 'gladiator_games',
    turnsTaken: 3,
    combosTriggered: 0,
    enemiesDefeated: victory ? 1 : 0,
    regulatorsAssassinated: 0,
    xpEarned: 0,
    dinariiEarned: 0,
    lootDrop: null,
    materialsEarned: {},
  };
}

function gradeAt(spectacle: number): SpectacleGrade {
  return { spectacle } as SpectacleGrade;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the wager limits are the documented table limits', () => {
  assert.deepEqual(WAGER_LIMITS, { min: 25, max: 500, maxShare: 0.25 });
  assert.equal(SPECTACLE_PAYOUT_FLOOR, 65);
}],
  ['win odds follow the power ratio and clamp to 1.4–3.5', () => {
  const combat = makeCombat(makeCampaign());

  const even = computeWagerOdds(
    withUnits(combat, [unit('player'), unit('enemy')])
  );
  assert.equal(even.win, 1.5, 'equal power (ratio 1) pays 0.8 + 0.7 = 1.5');

  const playerStrong = computeWagerOdds(
    withUnits(combat, [unit('player'), unit('player'), unit('enemy')])
  );
  assert.equal(playerStrong.win, 1.4, 'a stronger player card clamps the win odds down');

  const enemyDouble = computeWagerOdds(
    withUnits(combat, [unit('player'), unit('enemy'), unit('enemy')])
  );
  assert.equal(enemyDouble.win, 2.2, 'double enemy power pays 0.8 + 1.4 = 2.2');

  const overwhelming = computeWagerOdds(
    withUnits(combat, [
      unit('player'),
      ...Array.from({ length: 10 }, () => unit('enemy', { hp: 1000, attack: 1000, armor: 1000 })),
    ])
  );
  assert.equal(overwhelming.win, 3.5, 'the win odds cap at 3.5');
}],
  ['spectacle odds follow enemy count and elite presence, clamped to 1.6–2.4', () => {
  const combat = makeCombat(makeCampaign());

  const solo = computeWagerOdds(withUnits(combat, [unit('player'), unit('enemy')]));
  assert.equal(solo.spectacle, 1.6, 'one ordinary enemy is the 1.6 floor');

  const pair = computeWagerOdds(
    withUnits(combat, [unit('player'), unit('enemy'), unit('enemy')])
  );
  assert.equal(pair.spectacle, 1.75, 'each extra enemy adds 0.15');

  const elite = computeWagerOdds(
    withUnits(combat, [unit('player'), unit('enemy', { roleTag: 'Arena Executioner' })])
  );
  assert.equal(elite.spectacle, 2.05, 'an elite commander adds 0.45');

  const crowd = computeWagerOdds(
    withUnits(combat, [
      unit('player'),
      ...Array.from({ length: 10 }, () => unit('enemy')),
    ])
  );
  assert.equal(crowd.spectacle, 2.4, 'the spectacle odds cap at 2.4');
}],
  ['dead units are excluded from power and from the spectacle card', () => {
  const combat = makeCombat(makeCampaign());
  const odds = computeWagerOdds(
    withUnits(combat, [
      unit('player', { hp: 100 }),
      unit('player', { hp: 0, attack: 999, armor: 999 }),
      unit('enemy', { hp: 0 }),
      unit('enemy', { hp: 100 }),
    ])
  );
  assert.equal(odds.win, 1.5, 'a dead enemy with huge stats contributes nothing');
  assert.equal(odds.spectacle, 1.6, 'a dead enemy is not on the card');
}],
  ['odds stay finite and clamped on empty, missing and NaN-corrupt state', () => {
  const combat = makeCombat(makeCampaign());
  const cases: CombatState[] = [
    withUnits(combat, []),
    withUnits(combat, [
      unit('player', { hp: NaN, attack: NaN, armor: NaN }),
      unit('enemy', { hp: NaN, attack: NaN, armor: NaN }),
    ]),
    { ...combat, units: undefined as unknown as CombatUnit[] },
    {
      ...combat,
      units: [
        unit('enemy', { roleTag: undefined as unknown as string, hp: Infinity }),
        unit('player', { attack: -Infinity }),
      ],
    },
  ];

  for (const state of cases) {
    const odds = computeWagerOdds(state);
    assert.ok(Number.isFinite(odds.win), 'win odds are always finite');
    assert.ok(Number.isFinite(odds.spectacle), 'spectacle odds are always finite');
    assert.ok(odds.win >= 1.4 && odds.win <= 3.5, 'win odds stay in 1.4–3.5');
    assert.ok(odds.spectacle >= 1.6 && odds.spectacle <= 2.4, 'spectacle odds stay in 1.6–2.4');
  }
}],
  ['placement rejects a non-gladiator-games bout', () => {
  const campaign = makeCampaign();
  const combat: CombatState = { ...makeCombat(campaign), missionType: 'siege' };
  const result = placeArenaWager(campaign, combat, 'win', 100);
  assert.equal(result.ok, false);
  assert.match(result.message, /gladiator games/i);
  assert.equal(result.campaign, campaign, 'a rejection never clones or charges the campaign');
  assert.equal(result.combat, combat, 'a rejection never rewrites the combat');
  assert.equal(result.campaign.dinarii, 1000);
}],
  ['placement rejects outside the player phase or on a later turn', () => {
  const campaign = makeCampaign();
  const base = makeCombat(campaign);

  const enemyPhase: CombatState = { ...base, phase: 'enemy' };
  const phaseResult = placeArenaWager(campaign, enemyPhase, 'win', 100);
  assert.equal(phaseResult.ok, false);
  assert.match(phaseResult.message, /sand moves/i);

  const laterTurn: CombatState = { ...base, turn: 2 };
  const turnResult = placeArenaWager(campaign, laterTurn, 'win', 100);
  assert.equal(turnResult.ok, false);
  assert.match(turnResult.message, /turn 1/i);
}],
  ['real-time show: the pre-fight purse stays open past the 8 s turn clock until the first fall', () => {
  const campaign = makeCampaign();
  const started = startArenaShow(makeCombat(campaign), campaign);
  assert.ok(started.arenaShow, 'the launch opens a real-time show');
  assert.equal(started.arenaShow?.liveMarket.round, 0);
  // advanceArenaShow bumps combat.turn every 8 s even before any fighter falls.
  const afterEightSeconds: CombatState = { ...started, turn: 2 };
  const result = placeArenaWager(campaign, afterEightSeconds, 'win', 100);
  assert.equal(result.ok, true, 'round 0 stays open regardless of the show turn clock');
  assert.equal(result.campaign.dinarii, 900);
  assert.equal(result.combat.arenaWager?.amount, 100);
  assert.equal(result.combat.arenaWager?.placedTurn, 2);
}],
  ['real-time show: the pre-fight purse closes at the first fall and at the finish', () => {
  const campaign = makeCampaign();
  const started = startArenaShow(makeCombat(campaign), campaign);
  assert.ok(started.arenaShow);
  const show = started.arenaShow!;
  const afterFirstFall: CombatState = {
    ...started,
    turn: 2,
    arenaShow: {
      ...show,
      liveMarket: { ...show.liveMarket, round: 1, lastFallSide: 'house', lastFallCycle: 2 },
      lastFall: { side: 'house', victimId: 'victim', victimName: 'Victim', cycle: 2 },
    },
  };
  const fall = placeArenaWager(campaign, afterFirstFall, 'win', 100);
  assert.equal(fall.ok, false, 'the live book takes over once a fighter has fallen');
  assert.match(fall.message, /first fall/i);
  assert.equal(fall.campaign, campaign);
  assert.equal(fall.combat, afterFirstFall);

  const finished: CombatState = {
    ...started,
    turn: 2,
    arenaShow: {
      ...show,
      finished: true,
      liveMarket: { ...show.liveMarket, round: 0 },
    },
  };
  const done = placeArenaWager(campaign, finished, 'win', 100);
  assert.equal(done.ok, false, 'a finished show never accepts a pre-fight wager');
  assert.match(done.message, /first fall/i);
  assert.equal(done.campaign, campaign);
}],
  ['an opening ally exchange on turn 1 does not close the purse', () => {
  const campaign = makeCampaign();
  // Every real gladiator launch auto-resolves the retinue before the player can
  // click, which sets lastActionSeq > 0 while the bout is still on turn 1.
  const opened: CombatState = { ...makeCombat(campaign), lastActionSeq: 1 };
  const result = placeArenaWager(campaign, opened, 'win', 100);
  assert.equal(result.ok, true, 'turn 1 stays open after the opening ally exchange');
  assert.equal(result.campaign.dinarii, 900);
  assert.equal(result.combat.arenaWager?.amount, 100);
}],
  ['placement rejects a second wager on the same bout', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign);
  const first = placeArenaWager(campaign, combat, 'win', 100);
  assert.ok(first.ok);

  const second = placeArenaWager(first.campaign, first.combat, 'spectacle', 50);
  assert.equal(second.ok, false);
  assert.match(second.message, /already staked/i);
  assert.equal(second.campaign.dinarii, 900, 'a second wager never charges again');
  assert.equal(second.combat.arenaWager?.amount, 100);
  assert.equal(second.combat.arenaWager?.kind, 'win');
}],
  ['placement rejects invalid kinds, non-integer stakes and out-of-range stakes', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign);

  const badKind = placeArenaWager(campaign, combat, 'place' as ArenaBetKind, 100);
  assert.equal(badKind.ok, false);
  assert.match(badKind.message, /win or spectacle/i);

  for (const amount of [25.5, NaN, Infinity, -50]) {
    const result = placeArenaWager(campaign, combat, 'win', amount);
    assert.equal(result.ok, false, `stake ${amount} is refused`);
    assert.match(result.message, /whole denarii|at least/i);
  }

  const below = placeArenaWager(campaign, combat, 'win', 24);
  assert.equal(below.ok, false);
  assert.match(below.message, /at least 25 DA/);

  const above = placeArenaWager(campaign, combat, 'win', 501);
  assert.equal(above.ok, false);
  assert.match(above.message, /at most 500 DA/);
}],
  ['placement enforces the quarter-purse share of floor(dinarii × 0.25)', () => {
  const combat = makeCombat(makeCampaign());

  const tightCampaign = makeCampaign(200);
  const overShare = placeArenaWager(tightCampaign, combat, 'win', 100);
  assert.equal(overShare.ok, false);
  assert.match(overShare.message, /at most 50 DA/);
  assert.equal(overShare.campaign.dinarii, 200);

  const atCap = placeArenaWager(makeCampaign(200), combat, 'win', 50);
  assert.ok(atCap.ok);
  assert.equal(atCap.campaign.dinarii, 150);

  const midCampaign = makeCampaign(1000);
  const midShare = placeArenaWager(midCampaign, combat, 'win', 250);
  assert.ok(midShare.ok, '25% of 1000 DA is exactly 250 DA');

  const tooMuch = placeArenaWager(makeCampaign(1000), combat, 'win', 251);
  assert.equal(tooMuch.ok, false);
  assert.match(tooMuch.message, /at most 250 DA/);
}],
  ['placement deducts the stake exactly once and locks the odds on the combat', () => {
  const campaign = makeCampaign(1000);
  const combat = makeCombat(campaign);
  const odds = computeWagerOdds(combat);

  const result = placeArenaWager(campaign, combat, 'spectacle', 100);
  assert.equal(result.ok, true);
  assert.equal(result.odds, odds.spectacle);
  assert.equal(result.campaign.dinarii, 900);
  assert.equal(campaign.dinarii, 1000, 'the original campaign is untouched');
  assert.equal(combat.arenaWager, undefined, 'the original combat is untouched');
  assert.deepEqual(result.combat.arenaWager, {
    kind: 'spectacle',
    amount: 100,
    odds: odds.spectacle,
    placedTurn: 1,
  });
  assert.match(result.message, new RegExp(`pays ${Math.round(100 * odds.spectacle)} DA`));
}],
  ['the win market pays round(amount × odds) on victory and nothing on defeat', () => {
  const placed = placeArenaWager(makeCampaign(1000), makeCombat(makeCampaign(1000)), 'win', 100);
  assert.ok(placed.ok);

  const won = settleArenaWager(placed.campaign, placed.combat, outcome(true), null);
  assert.equal(won.won, true);
  assert.equal(won.payout, Math.round(100 * placed.odds));
  assert.equal(won.campaign.dinarii, 900 + won.payout);
  assert.equal(won.combat.arenaWager?.settled, true);

  const lost = settleArenaWager(placed.campaign, placed.combat, outcome(false), gradeAt(99));
  assert.equal(lost.won, false);
  assert.equal(lost.payout, 0);
  assert.equal(lost.campaign.dinarii, 900, 'the losing stake stays lost');
  assert.equal(lost.combat.arenaWager?.settled, true);
  assert.match(lost.message, /lost/);
}],
  ['the spectacle market pays only on a graded bout at 65 or above', () => {
  const placed = placeArenaWager(makeCampaign(1000), makeCombat(makeCampaign(1000)), 'spectacle', 100);
  assert.ok(placed.ok);

  const paid = settleArenaWager(placed.campaign, placed.combat, outcome(false), gradeAt(65));
  assert.equal(paid.won, true, 'a losing bout can still pay the spectacle market at 65');
  assert.equal(paid.payout, Math.round(100 * placed.odds));

  const short = settleArenaWager(placed.campaign, placed.combat, outcome(true), gradeAt(64));
  assert.equal(short.won, false);
  assert.equal(short.payout, 0);

  const ungraded = settleArenaWager(placed.campaign, placed.combat, outcome(true), null);
  assert.equal(ungraded.won, false);
  assert.equal(ungraded.payout, 0);
}],
  ['settlement is a no-op without a wager and never pays twice', () => {
  const campaign = makeCampaign(1000);
  const bare = settleArenaWager(campaign, makeCombat(campaign), outcome(true), null);
  assert.equal(bare.won, false);
  assert.equal(bare.payout, 0);
  assert.equal(bare.campaign, campaign, 'no wager leaves the campaign untouched');

  const placed = placeArenaWager(campaign, makeCombat(campaign), 'win', 100);
  assert.ok(placed.ok);
  const first = settleArenaWager(placed.campaign, placed.combat, outcome(true), null);
  assert.ok(first.payout > 0);

  const second = settleArenaWager(first.campaign, first.combat, outcome(true), null);
  assert.equal(second.won, false);
  assert.equal(second.payout, 0);
  assert.equal(second.campaign.dinarii, first.campaign.dinarii, 'the purse does not pay twice');
  assert.match(second.message, /already been paid/);
}],
  ['NaN-corrupt wagers and purses never leak NaN into the treasury', () => {
  const campaign = makeCampaign(1000);
  const combat = makeCombat(campaign);

  const nanStake = placeArenaWager({ ...campaign, dinarii: NaN }, combat, 'win', 100);
  assert.equal(nanStake.ok, false, 'a NaN purse cannot back a stake');

  const corruptWager: CombatState = {
    ...combat,
    arenaWager: { kind: 'win', amount: NaN, odds: NaN, placedTurn: 1 },
  };
  const result = settleArenaWager(campaign, corruptWager, outcome(true), null);
  assert.ok(Number.isFinite(result.campaign.dinarii), 'the treasury stays finite');
  assert.ok(Number.isFinite(result.payout), 'the payout stays finite');
  assert.equal(result.combat.arenaWager?.settled, true);

  const nanCampaignResult = settleArenaWager(
    { ...campaign, dinarii: NaN },
    { ...combat, arenaWager: { kind: 'spectacle', amount: 100, odds: 2, placedTurn: 1 } },
    outcome(false),
    gradeAt(80)
  );
  assert.ok(Number.isFinite(nanCampaignResult.campaign.dinarii));
}],
  ['a placed wager is save-safe across a JSON round-trip and settles once', () => {
  const placed = placeArenaWager(makeCampaign(1000), makeCombat(makeCampaign(1000)), 'win', 100);
  assert.ok(placed.ok);

  const restored = JSON.parse(
    JSON.stringify({ campaign: placed.campaign, combat: placed.combat })
  ) as { campaign: CampaignState; combat: CombatState };

  assert.deepEqual(restored.combat.arenaWager, placed.combat.arenaWager);
  assert.equal(restored.campaign.dinarii, 900);

  const settled = settleArenaWager(restored.campaign, restored.combat, outcome(true), null);
  assert.equal(settled.won, true);
  assert.equal(settled.combat.arenaWager?.settled, true);

  const reloaded = JSON.parse(JSON.stringify(settled.combat)) as CombatState;
  const again = settleArenaWager(settled.campaign, reloaded, outcome(true), null);
  assert.equal(again.payout, 0, 'the settled flag survives the save');
}],
  ['quoteArenaWager: stake → total return (profit), matching the placement payout', () => {
  assert.deepEqual(quoteArenaWager(100, 2.35), { stake: 100, payout: 235, profit: 135 });
  // The same rounding placeArenaWager uses: round(stake × odds).
  assert.deepEqual(quoteArenaWager(35, 1.55), { stake: 35, payout: 54, profit: 19 });
  assert.deepEqual(quoteArenaWager(25, 1.4), { stake: 25, payout: 35, profit: 10 });

  const placed = placeArenaWager(makeCampaign(1000), makeCombat(makeCampaign(1000)), 'win', 100);
  assert.ok(placed.ok);
  const quote = quoteArenaWager(100, placed.odds);
  assert.equal(quote.payout, Math.round(100 * placed.odds));
  assert.match(placed.message, new RegExp(`pays ${quote.payout} DA`));

  // A losing outcome never pays less than zero, and garbage never leaks NaN.
  assert.deepEqual(quoteArenaWager(NaN, 2), { stake: 0, payout: 0, profit: 0 });
  assert.deepEqual(quoteArenaWager(100, NaN), { stake: 100, payout: 0, profit: -100 });
  assert.deepEqual(quoteArenaWager(-50, 2), { stake: 0, payout: 0, profit: 0 });
  assert.deepEqual(quoteArenaWager(100, -3), { stake: 100, payout: 0, profit: -100 });
}],
  ['projectArenaWagerResult: null without a wager, and a pure win projection', () => {
  assert.equal(projectArenaWagerResult(null, true, gradeAt(90)), null);
  assert.equal(projectArenaWagerResult(undefined, true, gradeAt(90)), null);

  const campaign = makeCampaign(1000);
  const placed = placeArenaWager(campaign, makeCombat(campaign), 'win', 100);
  assert.ok(placed.ok);
  assert.ok(placed.combat.arenaWager);

  const projected = projectArenaWagerResult(placed.combat.arenaWager, true, null);
  assert.ok(projected);
  assert.equal(projected.kind, 'win');
  assert.equal(projected.stake, 100);
  assert.equal(projected.odds, placed.odds);
  assert.equal(projected.won, true);
  assert.equal(projected.payout, Math.round(100 * placed.odds));
  assert.equal(projected.net, projected.payout - 100);
  assert.equal(projected.settled, false);
  assert.equal(placed.combat.arenaWager.settled, undefined, 'the projection never settles the wager');

  const lost = projectArenaWagerResult(placed.combat.arenaWager, false, gradeAt(99));
  assert.ok(lost);
  assert.equal(lost.won, false);
  assert.equal(lost.payout, 0);
  assert.equal(lost.net, -100, 'a lost stake shows as a negative net');
}],
  ['projectArenaWagerResult: the spectacle market pays exactly at the 65 floor', () => {
  const wager = { kind: 'spectacle' as const, amount: 50, odds: 2.4, placedTurn: 1 };
  const atFloor = projectArenaWagerResult(wager, false, gradeAt(SPECTACLE_PAYOUT_FLOOR));
  assert.equal(atFloor?.won, true, 'a defeat can win the spectacle market');
  assert.equal(atFloor?.payout, 120);
  assert.equal(atFloor?.net, 70);

  const below = projectArenaWagerResult(wager, true, gradeAt(SPECTACLE_PAYOUT_FLOOR - 1));
  assert.equal(below?.won, false);
  assert.equal(below?.payout, 0);
  assert.equal(below?.net, -50);

  const ungraded = projectArenaWagerResult(wager, true, null);
  assert.equal(ungraded?.won, false, 'no grade means no spectacle payout');
}],
  ['projectArenaWagerResult agrees with settleArenaWager and stays finite/settled-aware', () => {
  const campaign = makeCampaign(1000);
  const placed = placeArenaWager(campaign, makeCombat(campaign), 'win', 100);
  assert.ok(placed.ok && placed.combat.arenaWager);

  for (const victory of [true, false]) {
    const settled = settleArenaWager(placed.campaign, placed.combat, outcome(victory), null);
    const projected = projectArenaWagerResult(placed.combat.arenaWager, victory, null);
    assert.equal(projected?.won, settled.won);
    assert.equal(projected?.payout, settled.payout);
    assert.equal(projected?.net, settled.payout - projected!.stake);
  }

  const settledWager = { ...placed.combat.arenaWager, settled: true };
  assert.equal(projectArenaWagerResult(settledWager, true, null)?.settled, true);

  const corrupt = projectArenaWagerResult(
    { kind: 'win', amount: NaN, odds: NaN, placedTurn: 1 },
    true,
    null
  );
  assert.ok(corrupt);
  assert.ok(Number.isFinite(corrupt.payout) && Number.isFinite(corrupt.net));
  assert.equal(corrupt.payout, 0);
}],
];























test('arenaWager.test.ts — 23 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaWager.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
