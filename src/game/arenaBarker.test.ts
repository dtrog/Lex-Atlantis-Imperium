// @consolidated-by scripts/consolidate-tests.mjs
/**
 * The Barker's Box — deterministic commentary derived from structured events.
 *
 * Acceptance coverage: A-1 (byte-identical feed), A-2 (ordering / first blood /
 * lull cadence / finisher gate / no adjacent repeat), A-3 (legacy state).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import { barkerLines, deriveBoutBeats, VISIBLE_BARKER_LINES } from './arenaBarker';
import type { BoutNarrativeInput, CampaignState, CombatState, CombatVisualEvent } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

function makeCampaign(): CampaignState {
  return createInitialCampaign(PROFILE);
}

function makeCombat(campaign: CampaignState): CombatState {
  return createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'beast_venatio',
      fighter: { kind: 'beast', id: 'beast_parity', name: 'Molossian' },
    },
  });
}

let eventSeq = 0;

function ev(
  turn: number,
  kind: CombatVisualEvent['kind'],
  extra: Partial<CombatVisualEvent> = {}
): CombatVisualEvent {
  eventSeq += 1;
  return {
    id: `ev_test_${eventSeq}`,
    seq: eventSeq,
    stepIndex: 0,
    turn,
    kind,
    unitId: 'hero',
    toX: 0,
    toY: 0,
    ...extra,
  };
}

function input(
  combat: CombatState,
  campaign: CampaignState,
  events: CombatVisualEvent[]
): BoutNarrativeInput {
  return {
    combat,
    campaign,
    events,
    interventions: [],
    card: combat.spectatorBout,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the barker feed is byte-identical across runs and structuredClone (A-1)', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign);
  const events = [
    ev(1, 'move', { unitId: 'hero', toX: 1, toY: 1 }),
    ev(1, 'hit', { unitId: 'hero', targetUnitId: 'enemy_bout_wolf', damage: 12 }),
    ev(2, 'hit', { unitId: 'enemy_bout_wolf', targetUnitId: 'hero', damage: 26, isFlank: true }),
    ev(2, 'combo', { unitId: 'hero', targetUnitId: 'enemy_bout_wolf', comboId: 'overload' }),
    ev(3, 'hit', { unitId: 'hero', targetUnitId: 'enemy_bout_wolf', damage: 40, defeated: true }),
    ev(3, 'defeat', { unitId: 'enemy_bout_wolf' }),
  ];
  const base = input(combat, campaign, events);
  const first = barkerLines(base);
  const second = barkerLines(input(combat, campaign, events));
  const cloned = barkerLines(structuredClone(base));
  assert.deepEqual(first, second, 'two identical inputs produce the same feed');
  assert.deepEqual(first, cloned, 'structuredClone does not change the feed');
  assert.ok(first.length > 0, 'the feed is not empty');
  assert.ok(first.length <= VISIBLE_BARKER_LINES, 'the panel feed is capped');
}],
  ['first blood fires once, and a kill precedes card_close (A-2)', () => {
  const campaign = makeCampaign();
  const combat = { ...makeCombat(campaign), phase: 'victory' as const, turn: 4 };
  const events = [
    ev(1, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 5 }),
    ev(2, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 5 }),
    ev(3, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 2, defeated: true }),
    ev(3, 'defeat', { unitId: 'enemy_bout_wolf' }),
  ];
  const beats = deriveBoutBeats(input(combat, campaign, events));
  assert.equal(beats.filter((b) => b.kind === 'first_blood').length, 1, 'first blood fires once');
  const kinds = beats.map((b) => b.kind);
  assert.ok(kinds.includes('kill'), 'a kill is announced');
  const killIndex = kinds.lastIndexOf('kill');
  const closeIndex = kinds.indexOf('card_close');
  assert.ok(killIndex >= 0 && closeIndex > killIndex, 'kill precedes card_close');
}],
  ['the curated feed never repeats a kind or text on adjacent lines (A-2)', () => {
  const campaign = makeCampaign();
  const combat = { ...makeCombat(campaign), phase: 'victory' as const, turn: 6 };
  const events = [
    ev(1, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 24 }),
    ev(1, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 24, isFlank: true }),
    ev(2, 'combo', { comboId: 'overload' }),
    ev(2, 'combo', { comboId: 'overload' }),
    ev(3, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 30 }),
    ev(4, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 10, defeated: true }),
    ev(4, 'defeat', { unitId: 'enemy_bout_wolf' }),
  ];
  const feed = barkerLines(input(combat, campaign, events), { maxLines: 12 });
  for (let i = 1; i < feed.length; i += 1) {
    const prev = feed[i - 1];
    const next = feed[i];
    assert.notEqual(prev.text, next.text, 'adjacent text repeats are dropped');
    const deathPair =
      (prev.kind === 'kill' && next.kind === 'finisher') ||
      (prev.kind === 'finisher' && next.kind === 'kill');
    if (!deathPair) assert.notEqual(prev.kind, next.kind, 'adjacent kind repeats are dropped');
  }
}],
  ['a lull fires only on a completed damage-free turn, at most once per two turns (A-2)', () => {
  const campaign = makeCampaign();
  const combat = { ...makeCombat(campaign), turn: 5 };
  const events = [
    // Turn 1: nothing but a reposition — a lull.
    ev(1, 'move', { toX: 1, toY: 1 }),
    // Turn 2: damage — no lull.
    ev(2, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 9 }),
    // Turn 3: a whiffed attack — a lull (3 - 1 = 2 turns since the last one).
    ev(3, 'attack', { targetUnitId: 'enemy_bout_wolf', damage: 0 }),
    // Turn 4: nothing but movement — suppressed by the two-turn cadence.
    ev(4, 'move', { toX: 2, toY: 2 }),
  ];
  const beats = deriveBoutBeats(input(combat, campaign, events));
  const lulls = beats.filter((b) => b.kind === 'lull');
  assert.deepEqual(lulls.map((b) => b.turn), [1, 3], 'lulls on turns 1 and 3 only');
  assert.equal(lulls[0].speaker, 'crowd', 'the mob owns the lull');
}],
  ['finisher requires the target below 20 % HP; a healthy kill is a plain kill (A-2)', () => {
  const campaign = makeCampaign();
  const combat = { ...makeCombat(campaign), phase: 'victory' as const, turn: 3 };
  // maxHp of the arena wolf in the venatio card is 30: 24 damage leaves 6 (20 %),
  // 25 leaves 5 (< 20 %) and the next blow is the finisher.
  const wolf = combat.units.find((u) => u.faction === 'enemy')!;
  const maxHp = wolf.maxHp;
  const nearLethal = Math.ceil(maxHp * 0.8) + 1;

  const wounded = deriveBoutBeats(
    input(combat, campaign, [
      ev(1, 'hit', { targetUnitId: wolf.id, damage: nearLethal }),
      ev(2, 'hit', { targetUnitId: wolf.id, damage: 5, defeated: true }),
      ev(2, 'defeat', { unitId: wolf.id }),
    ])
  );
  assert.ok(wounded.some((b) => b.kind === 'finisher'), 'a near-dead target is finished');

  const healthy = deriveBoutBeats(
    input(combat, campaign, [
      ev(1, 'hit', { targetUnitId: wolf.id, damage: 4 }),
      ev(2, 'hit', { targetUnitId: wolf.id, damage: maxHp, defeated: true }),
      ev(2, 'defeat', { unitId: wolf.id }),
    ])
  );
  assert.ok(healthy.some((b) => b.kind === 'kill'), 'a healthy kill is a kill');
  assert.ok(!healthy.some((b) => b.kind === 'finisher'), 'a healthy kill is never a finisher');
}],
  ['a legacy CombatState with no events yields just card_open and never throws (A-3)', () => {
  const campaign = makeCampaign();
  const combat = makeCombat(campaign);
  const beats = deriveBoutBeats(input(combat, campaign, []));
  assert.deepEqual(beats.map((b) => b.kind), ['card_open']);
  assert.equal(beats[0].speaker, 'praeco');

  const bare: CombatState = { ...combat, units: [], tiles: [], lastActionEvents: undefined };
  assert.doesNotThrow(() => barkerLines(input(bare, campaign, [])));
  assert.deepEqual(barkerLines(input(bare, campaign, [])).map((b) => b.kind), ['card_open']);
}],
  ['maxLines truncates by lowest priority first, preserving order', () => {
  const campaign = makeCampaign();
  const combat = { ...makeCombat(campaign), phase: 'victory' as const, turn: 3 };
  const events = [
    ev(1, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 6 }),
    ev(2, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 6, defeated: true }),
    ev(2, 'defeat', { unitId: 'enemy_bout_wolf' }),
  ];
  const feed = barkerLines(input(combat, campaign, events), { maxLines: 2 });
  assert.deepEqual(feed.map((b) => b.kind), ['kill', 'card_close']);
}],
  ['the throne only closes the card, and the mob owns kill and mercy (A-2)', () => {
  const campaign = makeCampaign();
  const base = { ...makeCombat(campaign), phase: 'victory' as const, turn: 4 };
  const events = [ev(1, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 40, defeated: true })];

  for (const verdict of [undefined, 'spare', 'slay', 'humiliate'] as const) {
    const combat: CombatState = verdict ? { ...base, spectacleVerdict: verdict } : base;
    const beats = deriveBoutBeats(input(combat, campaign, events));
    for (const beat of beats) {
      if (beat.kind === 'card_close') assert.equal(beat.speaker, 'imperator');
      else assert.notEqual(beat.speaker, 'imperator', `only card_close is imperial (${beat.kind})`);
      if (beat.kind === 'kill' || beat.kind === 'lull') assert.equal(beat.speaker, 'crowd');
      if (beat.kind === 'mercy' || beat.kind === 'mercy_refused' || beat.kind === 'humiliation') assert.equal(beat.speaker, 'crowd');
    }
    if (verdict === 'spare') assert.ok(beats.some((b) => b.kind === 'mercy'));
    if (verdict === 'slay') assert.ok(beats.some((b) => b.kind === 'mercy_refused'));
    if (verdict === 'humiliate') assert.ok(beats.some((b) => b.kind === 'humiliation'));
  }
}],
  ['beat ids are unique, stable and readable', () => {
  const campaign = makeCampaign();
  const combat = { ...makeCombat(campaign), phase: 'victory' as const, turn: 5 };
  const events = [
    ev(1, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 12 }),
    ev(2, 'combo', { comboId: 'overload' }),
    ev(3, 'hit', { targetUnitId: 'enemy_bout_wolf', damage: 30, defeated: true }),
    ev(3, 'defeat', { unitId: 'enemy_bout_wolf' }),
  ];
  const beats = deriveBoutBeats(input(combat, campaign, events));
  const ids = beats.map((b) => b.id);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique React keys');
  for (const beat of beats) {
    assert.match(beat.id, /^barker_\d+_\d+_[a-z_]+$/, 'ids stay readable for tests and logs');
    assert.ok(beat.priority >= 0 && beat.priority <= 10, 'priorities live on the 0..10 scale');
  }
  const reopened = deriveBoutBeats(input(combat, campaign, events));
  assert.deepEqual(ids, reopened.map((b) => b.id), 'ids are stable across runs');
}],
];









test('arenaBarker.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaBarker.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
