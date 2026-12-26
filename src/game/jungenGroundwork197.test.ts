// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 197 — the player's extra action on the Jungen mission board: lay groundwork.
 *
 * The board's roll is deterministic (hashUnit), so these cases assert the published
 * constants and the chance delta, never a lucky draw. Pure functions only.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  applyJungenMissionGroundwork,
  ensureJungenMissionBoard,
  jungenMissionGroundworkCount,
  jungenMissionQueue,
  jungenMissionTargetOutcome,
  JUNGEN_MISSION_GROUNDWORK_CHANCE,
  JUNGEN_MISSION_GROUNDWORK_COST,
  JUNGEN_MISSION_GROUNDWORK_MAX,
} from './jungenMissionBoard';
import { jungenBoardView } from './jungenBoardUi';
import { normalizeJungenMissionBoard } from './saveSystem';
import type { CampaignState, DynastyHeir, JungenRecord } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const JUNGE_ID = 'heir_197';

const graduateRecord = (over: Partial<JungenRecord> = {}): JungenRecord => ({
  enrolled: true,
  trainingCycles: 4,
  graduated: true,
  darkness: 10,
  heat: 0,
  operations: [],
  ...over,
});

const heir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id: JUNGE_ID,
  name: 'Octavius Vex',
  gender: 'male',
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Intrigue',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Shadow Intrigue',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  ...overrides,
});

const drawn = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [heir({ jungen: graduateRecord() })] },
  };
  return ensureJungenMissionBoard(state, JUNGE_ID).state;
};

const CASES: Array<[string, () => void]> = [
  ['one action costs 12 DA, adds +8% to the target, and leaves the other target alone', () => {
    const state = drawn();
    const offer = jungenMissionQueue(state, JUNGE_ID)[0];
    const target = offer.targets[0];
    const other = offer.targets.find((t) => t.id !== target.id);
    const before = jungenMissionTargetOutcome(state, JUNGE_ID, offer, target, 'talk');
    const otherBefore = other ? jungenMissionTargetOutcome(state, JUNGE_ID, offer, other, 'talk') : null;
    assert.equal(jungenMissionGroundworkCount(state, JUNGE_ID, target.id), 0);
    const res = applyJungenMissionGroundwork(state, JUNGE_ID, offer.id, target.id);
    assert.equal(res.ok, true, res.message);
    assert.equal(res.cost, JUNGEN_MISSION_GROUNDWORK_COST);
    assert.equal(res.state.dinarii, state.dinarii - JUNGEN_MISSION_GROUNDWORK_COST);
    assert.equal(jungenMissionGroundworkCount(res.state, JUNGE_ID, target.id), 1);
    const after = jungenMissionTargetOutcome(res.state, JUNGE_ID, offer, target, 'talk');
    assert.ok(Math.abs(after.chance - before.chance - JUNGEN_MISSION_GROUNDWORK_CHANCE) < 1e-9, 'chance rises by the published 8%');
    if (other) {
      const otherAfter = jungenMissionTargetOutcome(res.state, JUNGE_ID, offer, other, 'talk');
      assert.equal(otherAfter.chance, otherBefore!.chance, 'the other target on the same petition is untouched');
    }
    assert.match(res.message, /Groundwork laid around .+: 1\/2 · \+8% to the roll · −12 DA\./);
    const view = jungenBoardView(res.state, JUNGE_ID);
    assert.equal(view.offers.find((o) => o.offer.id === offer.id)!.groundwork[target.id], 1, 'the board view exposes the count');
  }],

  ['the cap is two steps per target: the third refusal is free and returns the campaign by reference', () => {
    const state = drawn();
    const offer = jungenMissionQueue(state, JUNGE_ID)[0];
    const target = offer.targets[0];
    const one = applyJungenMissionGroundwork(state, JUNGE_ID, offer.id, target.id);
    assert.equal(one.ok, true);
    const two = applyJungenMissionGroundwork(one.state, JUNGE_ID, offer.id, target.id);
    assert.equal(two.ok, true);
    assert.equal(jungenMissionGroundworkCount(two.state, JUNGE_ID, target.id), JUNGEN_MISSION_GROUNDWORK_MAX);
    assert.equal(two.state.dinarii, state.dinarii - 2 * JUNGEN_MISSION_GROUNDWORK_COST);
    const three = applyJungenMissionGroundwork(two.state, JUNGE_ID, offer.id, target.id);
    assert.equal(three.ok, false);
    assert.match(three.message, /already laid — 2 actions is the limit this cycle/);
    assert.equal(three.state, two.state, 'a refused extra action is not charged');
    assert.equal(jungenMissionGroundworkCount(two.state, JUNGE_ID, target.id), 2);
  }],

  ['the cap is per target and a fresh cycle resets the count', () => {
    const state = drawn();
    const offer = jungenMissionQueue(state, JUNGE_ID).find((o) => o.targets.length >= 2)!;
    const [a, b] = offer.targets;
    const one = applyJungenMissionGroundwork(state, JUNGE_ID, offer.id, a.id);
    const two = applyJungenMissionGroundwork(one.state, JUNGE_ID, offer.id, a.id);
    assert.equal(two.ok, true);
    const bRes = applyJungenMissionGroundwork(two.state, JUNGE_ID, offer.id, b.id);
    assert.equal(bRes.ok, true, 'spending the cap on one target does not block another');
    assert.equal(jungenMissionGroundworkCount(bRes.state, JUNGE_ID, a.id), 2);
    assert.equal(jungenMissionGroundworkCount(bRes.state, JUNGE_ID, b.id), 1);
    const nextCycle: CampaignState = { ...bRes.state, cycle: bRes.state.cycle + 1 };
    assert.equal(jungenMissionGroundworkCount(nextCycle, JUNGE_ID, a.id), 0, 'a stale board cycle reads as zero');
    const redrawn = ensureJungenMissionBoard(nextCycle, JUNGE_ID);
    assert.equal(jungenMissionGroundworkCount(redrawn.state, JUNGE_ID, a.id), 0, 'the new board starts empty');
  }],

  ['a poor purse refuses the action with the price and the balance, without changing the state', () => {
    const state = drawn();
    const offer = jungenMissionQueue(state, JUNGE_ID)[0];
    const target = offer.targets[0];
    const poor: CampaignState = { ...state, dinarii: 7 };
    const res = applyJungenMissionGroundwork(poor, JUNGE_ID, offer.id, target.id);
    assert.equal(res.ok, false);
    assert.match(res.message, /costs 12 DA; you have 7\./);
    assert.equal(res.state, poor);
    assert.equal(jungenMissionGroundworkCount(poor, JUNGE_ID, target.id), 0);
  }],

  ['unknown mission and unknown target are refused without touching a frozen campaign', () => {
    const state = drawn();
    const offer = jungenMissionQueue(state, JUNGE_ID)[0];
    const target = offer.targets[0];
    const frozen = structuredClone(state);
    const helper = (v: unknown): void => {
      if (v && typeof v === 'object' && !Object.isFrozen(v)) {
        Object.freeze(v);
        for (const key of Object.keys(v as object)) helper((v as Record<string, unknown>)[key]);
      }
    };
    helper(frozen);
    assert.equal(applyJungenMissionGroundwork(frozen, JUNGE_ID, 'no_such_mission', target.id).ok, false);
    const badTarget = applyJungenMissionGroundwork(frozen, JUNGE_ID, offer.id, 'no_such_target');
    assert.equal(badTarget.ok, false);
    assert.match(badTarget.message, /No such target on this petition/);
    assert.equal(badTarget.state, frozen);
    assert.equal(applyJungenMissionGroundwork(frozen, 'nobody', offer.id, target.id).ok, false, 'a non-Junge cannot lay groundwork');
    const good = applyJungenMissionGroundwork(frozen, JUNGE_ID, offer.id, target.id);
    assert.equal(good.ok, true, 'a frozen campaign can be read and replaced without mutation');
    assert.notEqual(good.state, frozen);
    assert.equal(jungenMissionGroundworkCount(frozen, JUNGE_ID, target.id), 0, 'the input is untouched');
    assert.equal(jungenMissionGroundworkCount(good.state, JUNGE_ID, target.id), 1);
  }],

  ['the chance helper is the only source: expectedNet takes extraChance without guessing', () => {
    const state = drawn();
    const offer = jungenMissionQueue(state, JUNGE_ID)[0];
    assert.ok(JUNGEN_MISSION_GROUNDWORK_CHANCE > 0 && JUNGEN_MISSION_GROUNDWORK_CHANCE < 1);
    assert.equal(JUNGEN_MISSION_GROUNDWORK_COST, 12);
    assert.equal(JUNGEN_MISSION_GROUNDWORK_MAX, 2);
    const before = jungenMissionTargetOutcome(state, JUNGE_ID, offer, offer.targets[0], 'talk').chance;
    const withBonus = jungenMissionTargetOutcome(
      { ...state, dynasty: { ...state.dynasty, heirs: state.dynasty.heirs.map((h) => h.id === JUNGE_ID ? { ...h, jungen: { ...h.jungen!, missionBoard: { ...h.jungen!.missionBoard!, groundwork: { [offer.targets[0].id]: 2 } } } } : h) } },
      JUNGE_ID,
      offer,
      offer.targets[0],
      'talk'
    ).chance;
    assert.ok(Math.abs(withBonus - before - 2 * JUNGEN_MISSION_GROUNDWORK_CHANCE) < 1e-9);
  }],
  ['Wave 197 — save normalisation keeps the groundwork counts and clamps them to 0..2', () => {
    const state = drawn();
    const offer = jungenMissionQueue(state, JUNGE_ID)[0];
    const target = offer.targets[0];
    const one = applyJungenMissionGroundwork(state, JUNGE_ID, offer.id, target.id);
    assert.equal(one.ok, true);
    const board = one.state.dynasty.heirs[0].jungen!.missionBoard!;
    const kept = normalizeJungenMissionBoard(JSON.parse(JSON.stringify(board)));
    assert.ok(kept, 'the normalised board survives');
    assert.equal(kept!.groundwork?.[target.id], 1, 'the groundwork count is not stripped by the save gate');
    const clamped = normalizeJungenMissionBoard({ ...board, groundwork: { [target.id]: 99, bad: -3, nan: Number.NaN } });
    assert.equal(clamped!.groundwork?.[target.id], JUNGEN_MISSION_GROUNDWORK_MAX, 'untrusted counts clamp to the cap');
    assert.equal(clamped!.groundwork?.bad, undefined);
    assert.equal(clamped!.groundwork?.nan, undefined);
    assert.equal(normalizeJungenMissionBoard({ ...board, groundwork: {} })!.groundwork, undefined);
  }],
];

test('jungenGroundwork197.test.ts — 7 cases', async () => {
  const failures: Array<{ caseName: string; error: unknown }> = [];
  for (const [caseName, run] of CASES) {
    try {
      await run();
    } catch (error) {
      failures.push({ caseName, error });
    }
  }
  if (failures.length === 0) return;
  const linesOut = failures.map(({ caseName, error }) => {
    const message = error instanceof Error ? error.message : String(error);
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(failures.length + ' of ' + CASES.length + ' case(s) failed in jungenGroundwork197.test.ts:\n' + linesOut.join('\n'), {
    cause: failures.map(({ error }) => error),
  });
});
