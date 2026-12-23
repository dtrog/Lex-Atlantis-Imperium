import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ASCETIC_REWARD_DINARII,
  ASCETIC_REWARD_ETHICS,
  EMPTY_CUP_OBSERVANCE_ID,
  OBSERVANCES,
  asceticAuctoritas,
  asceticStreak,
  asceticTitle,
  canKeepObservance,
  keepObservance,
  normalizeAsceticAuctoritas,
  normalizeAsceticVow,
  reconcileAsceticVow,
  tookDoseThisCycle,
} from './asceticEngine';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import { consumeSubstance } from './viceEngine';
import { normalizeCampaign } from './saveSystem';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

/** A clean, defaulted ascetic campaign: 500 DA, no vow kept yet, 0 Auctoritas. */
const baseCampaign = (extra: Partial<CampaignState> = {}): CampaignState => ({
  ...createInitialCampaign(PROFILE),
  dinarii: 500,
  asceticVow: { streak: 0, total: 0, lastCycle: -1 },
  auctoritas: 0,
  ...extra,
});

test('W2-PK-01 (1): one observance per cycle — a second vow is refused and the campaign stays deep-equal', () => {
  const start = baseCampaign({ cycle: 3 });
  const first = keepObservance(start, 'vigil-of-the-cold-lamp');
  assert.equal(first.ok, true, first.message);
  assert.notEqual(first.state, start);
  assert.equal(first.state.asceticVow!.lastCycle, 3);
  assert.equal(first.state.asceticVow!.streak, 1);
  assert.equal(first.state.dinarii, start.dinarii - 10);
  assert.equal(first.state.auctoritas, 3);

  const second = keepObservance(first.state, 'vow-of-alms');
  assert.equal(second.ok, false);
  assert.equal(second.state, first.state, 'a refusal returns the same campaign reference');
  assert.deepEqual(second.state, first.state);
  assert.equal(second.state.dinarii, first.state.dinarii, 'the refused vow never charges the purse');
  const check = canKeepObservance(first.state, 'vow-of-alms');
  assert.equal(check.ok, false);
  assert.match(check.message, /already kept/i);

  // Unknown ids are refused too, untouched.
  const unknown = keepObservance(first.state, 'vow-of-no-such-thing');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.state, first.state);

  // The next cycle may keep a vow again, and the streak grows on consecutive cycles.
  const next = keepObservance({ ...first.state, cycle: 4 }, 'vow-of-alms');
  assert.equal(next.ok, true, next.message);
  assert.equal(next.state.asceticVow!.streak, 2);
  assert.equal(next.state.asceticVow!.total, 2);
  assert.equal(next.state.asceticVow!.lastCycle, 4);
});

test('W2-PK-01 (2): an unaffordable observance is refused and the state stays unchanged', () => {
  const start = baseCampaign({ cycle: 2, dinarii: 29 });
  const check = canKeepObservance(start, 'vow-of-alms');
  assert.equal(check.ok, false);
  assert.match(check.message, /30 DA/);
  const attempt = keepObservance(start, 'vow-of-alms');
  assert.equal(attempt.ok, false);
  assert.equal(attempt.state, start);
  assert.deepEqual(attempt.state, start);
  assert.equal(attempt.state.dinarii, 29);
  assert.deepEqual(attempt.state.asceticVow, { streak: 0, total: 0, lastCycle: -1 });

  // Exactly affordable: pays the cost and leaves 0 DA.
  const exact = keepObservance({ ...start, dinarii: 30 }, 'vow-of-alms');
  assert.equal(exact.ok, true, exact.message);
  assert.equal(exact.state.dinarii, 0);
  assert.equal(exact.state.auctoritas, 8);

  // A zero-cost vow (Empty Cup) is still allowed when broke.
  const broke = keepObservance({ ...start, dinarii: 0 }, 'vow-of-the-empty-cup');
  assert.equal(broke.ok, true, broke.message);
  assert.equal(broke.state.dinarii, 0);
});

test('W2-PK-01 (3): three consecutive cycles earn the Ascetic label and the one-time reward — never again on the fourth', () => {
  let campaign = baseCampaign({ cycle: 0, dinarii: 1000 });
  const startEthics = campaign.ethicalScore;

  for (let i = 0; i < 2; i++) {
    const res = keepObservance({ ...campaign, cycle: i }, 'vigil-of-the-cold-lamp');
    assert.equal(res.ok, true, res.message);
    campaign = res.state;
    assert.equal(asceticTitle(campaign), '', 'no title before the third consecutive cycle');
    assert.equal(campaign.ethicalScore, startEthics);
  }
  assert.equal(campaign.asceticVow!.streak, 2);
  assert.equal(campaign.dinarii, 980);

  const third = keepObservance({ ...campaign, cycle: 2 }, 'vigil-of-the-cold-lamp');
  assert.equal(third.ok, true, third.message);
  campaign = third.state;
  assert.equal(campaign.asceticVow!.streak, 3);
  assert.equal(campaign.asceticVow!.total, 3);
  assert.equal(campaign.asceticVow!.lastCycle, 2);
  assert.equal(asceticStreak(campaign), 3);
  assert.equal(asceticTitle(campaign), 'Ascetic', 'the Codex label is earned on the 3-cycle streak');
  assert.equal(campaign.dinarii, 1000 - 30 + ASCETIC_REWARD_DINARII);
  assert.equal(campaign.ethicalScore, startEthics + ASCETIC_REWARD_ETHICS);
  assert.equal(campaign.auctoritas, 9);
  assert.match(third.message, /Ascetic/);

  // Fourth consecutive cycle: the streak keeps growing, the purse is charged,
  // but the civic reward is NOT paid a second time.
  const fourth = keepObservance({ ...campaign, cycle: 3 }, 'vigil-of-the-cold-lamp');
  assert.equal(fourth.ok, true, fourth.message);
  assert.equal(fourth.state.asceticVow!.streak, 4);
  assert.equal(fourth.state.asceticVow!.total, 4);
  assert.equal(fourth.state.dinarii, campaign.dinarii - 10, 'only the 10 DA vow cost, no second reward');
  assert.equal(fourth.state.ethicalScore, campaign.ethicalScore, 'no second ethics reward');
  assert.equal(asceticTitle(fourth.state), 'Ascetic');

  // Even three more cycles pay no additional stipend (only the one-time award at streak === 3).
  let after = fourth.state;
  for (let i = 4; i <= 6; i++) {
    const res = keepObservance({ ...after, cycle: i }, 'vigil-of-the-cold-lamp');
    assert.equal(res.ok, true, res.message);
    after = res.state;
  }
  assert.equal(after.asceticVow!.streak, 7);
  assert.equal(after.dinarii, 1000 - 7 * 10 + ASCETIC_REWARD_DINARII);
  assert.equal(after.ethicalScore, startEthics + ASCETIC_REWARD_ETHICS);
});

test('W2-PK-01 (4): a skipped cycle resets the streak to 0 but keeps the lifetime count', () => {
  // Two vows behind us: kept at cycle 5 (lastCycle 5, streak 2, total 2).
  const afterTwo = baseCampaign({
    cycle: 5,
    asceticVow: { streak: 2, total: 2, lastCycle: 5 },
    auctoritas: 6,
  });

  // Cycle 6 begins: no vow kept yet this cycle, the chain is still live.
  const cycle6 = { ...afterTwo, cycle: 6 };
  assert.equal(asceticStreak(cycle6), 2, 'the chain is live through the following cycle');

  // Cycle 6 is skipped entirely → advancing to cycle 7 breaks the chain.
  const cycle7 = reconcileAsceticVow({ ...cycle6, cycle: 7 });
  assert.equal(cycle7.asceticVow!.streak, 0);
  assert.equal(cycle7.asceticVow!.total, 2, 'lifetime count is kept');
  assert.equal(asceticStreak(cycle7), 0);
  assert.equal(asceticTitle(cycle7), '');

  // A vow after the gap restarts the streak at 1 and extends the lifetime count.
  const restarted = keepObservance(cycle7, 'vow-of-the-empty-cup');
  assert.equal(restarted.ok, true, restarted.message);
  assert.equal(restarted.state.asceticVow!.streak, 1);
  assert.equal(restarted.state.asceticVow!.total, 3);
  assert.equal(restarted.state.asceticVow!.lastCycle, 7);
});

test('W2-PK-01 (4b): advanceGlobalCycle breaks a skipped streak while keeping the lifetime total', () => {
  const base = createInitialCampaign(PROFILE);
  const peaceful = (c: CampaignState): CampaignState => ({
    ...c,
    nations: c.nations.map((n) => ({ ...n, stance: 'allied' as const })),
  });
  // Started at cycle 10 with a live 2-cycle chain (last kept in cycle 10).
  let campaign = peaceful({
    ...base,
    cycle: 10,
    asceticVow: { streak: 2, total: 3, lastCycle: 10 },
    auctoritas: 6,
  });

  // One whole cycle passes with no vow: the chain is still live in cycle 11.
  campaign = advanceGlobalCycle(campaign);
  assert.equal(campaign.cycle, 11);
  assert.equal(asceticStreak(campaign), 2);
  assert.equal(campaign.asceticVow!.total, 3);

  // A second skipped cycle advances to 12 and the stored streak drops to 0.
  campaign = advanceGlobalCycle(campaign);
  assert.equal(campaign.cycle, 12);
  assert.equal(campaign.asceticVow!.streak, 0);
  assert.equal(campaign.asceticVow!.total, 3, 'lifetime total survives the reset');
  assert.equal(asceticStreak(campaign), 0);
  assert.equal(asceticTitle(campaign), '');
  assert.equal(campaign.auctoritas, 6);
});

test('W2-PK-01 (5): an old save without asceticVow normalizes to the defaults without throwing', () => {
  const legacy = createInitialCampaign(PROFILE) as unknown as Record<string, unknown>;
  delete legacy.asceticVow;
  delete legacy.auctoritas;
  const normalized = normalizeCampaign(legacy as unknown as CampaignState);
  assert.deepEqual(normalized.asceticVow, { streak: 0, total: 0, lastCycle: -1 });
  assert.equal(normalized.auctoritas, 0);
  assert.equal(asceticStreak(normalized), 0);
  assert.equal(asceticTitle(normalized), '');
  assert.equal(asceticAuctoritas(normalized), 0);

  // Normalizer contract: finite/clamped, streak ≤ total, total ≥ 0, lastCycle integer ≥ -1.
  assert.deepEqual(normalizeAsceticVow(undefined), { streak: 0, total: 0, lastCycle: -1 });
  assert.deepEqual(normalizeAsceticVow(null), { streak: 0, total: 0, lastCycle: -1 });
  assert.deepEqual(normalizeAsceticVow({ streak: 99, total: 2, lastCycle: 3 }), {
    streak: 2,
    total: 2,
    lastCycle: 3,
  });
  assert.deepEqual(normalizeAsceticVow({ streak: -1, total: -5, lastCycle: -9.9 }), {
    streak: 0,
    total: 0,
    lastCycle: -1,
  });
  assert.deepEqual(normalizeAsceticVow({ streak: Number.NaN, total: Number.POSITIVE_INFINITY, lastCycle: 1.9 }), {
    streak: 0,
    total: 0,
    lastCycle: 1,
  });
  assert.equal(normalizeAsceticAuctoritas(999), 100);
  assert.equal(normalizeAsceticAuctoritas(-5), 0);
  assert.equal(normalizeAsceticAuctoritas(Number.NaN), 0);
  assert.equal(normalizeAsceticAuctoritas('100'), 0);
});

test('W2-PK-01: Auctoritas is clamped to 0–100 and does not replace the other economy fields', () => {
  const almost = { ...baseCampaign({ cycle: 1 }), auctoritas: 97 };
  const first = keepObservance(almost, 'vow-of-alms');
  assert.equal(first.ok, true, first.message);
  assert.equal(first.state.auctoritas, 100, '97 + 8 clamps to 100');

  const full = { ...baseCampaign({ cycle: 2 }), auctoritas: 100 };
  const second = keepObservance(full, 'vow-of-alms');
  assert.equal(second.ok, true, second.message);
  assert.equal(second.state.auctoritas, 100);
  assert.equal(second.state.dinarii, full.dinarii - 30);

  const low = { ...baseCampaign({ cycle: 3 }), auctoritas: -5 };
  const third = keepObservance(low, 'vigil-of-the-cold-lamp');
  assert.equal(third.ok, true, third.message);
  assert.equal(third.state.auctoritas, 3, 'a negative stored value reads as 0, then the vow adds 3');
});

test('W2-PK-01: the Empty Cup is refused after a dose this cycle; consumeSubstance stamps the cycle', () => {
  const base = createInitialCampaign(PROFILE);
  const hegemon: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    dominance: 50,
    cycle: 7,
    dinarii: 500,
  };

  const before = canKeepObservance(hegemon, EMPTY_CUP_OBSERVANCE_ID);
  assert.equal(before.ok, true, 'an empty cup is fine before any dose');

  // A real player dose through the vice engine stamps the cycle (gate passes at hegemon).
  const dosed = consumeSubstance(hegemon, 'soma', 'player');
  assert.equal(dosed.ok, true, dosed.message);
  assert.equal(dosed.state.viceState!.lastPlayerDoseCycle, 7);
  assert.equal(tookDoseThisCycle(dosed.state), true);

  const refused = keepObservance(dosed.state, EMPTY_CUP_OBSERVANCE_ID);
  assert.equal(refused.ok, false);
  assert.match(refused.message, /dose/i);
  assert.equal(refused.state, dosed.state, 'refusal leaves the dosed campaign untouched');

  // Another vow is still allowed after a dose (only the Empty Cup objects).
  const alms = keepObservance(dosed.state, 'vow-of-alms');
  assert.equal(alms.ok, true, alms.message);

  // Next cycle the stamp no longer applies and the Empty Cup is keepable again.
  const nextCycle = { ...dosed.state, cycle: 8 };
  assert.equal(tookDoseThisCycle(nextCycle), false);
  assert.equal(canKeepObservance(nextCycle, EMPTY_CUP_OBSERVANCE_ID).ok, true);
  const cup = keepObservance(nextCycle, EMPTY_CUP_OBSERVANCE_ID);
  assert.equal(cup.ok, true, cup.message);
  assert.equal(cup.state.dinarii, dosed.state.dinarii, 'the Empty Cup is free in dinarii');
  assert.equal(cup.state.auctoritas, asceticAuctoritas(dosed.state) + 5);
});

test('W2-PK-01: the three vows are exported with stable ids, costs, and Auctoritas values', () => {
  assert.equal(OBSERVANCES.length, 3);
  const byId = new Map(OBSERVANCES.map((o) => [o.id, o]));
  assert.deepEqual(
    OBSERVANCES.map((o) => [o.id, o.dinariiCost, o.auctoritas]),
    [
      ['vow-of-alms', 30, 8],
      ['vow-of-the-empty-cup', 0, 5],
      ['vigil-of-the-cold-lamp', 10, 3],
    ]
  );
  for (const o of OBSERVANCES) {
    assert.ok(o.label.length > 0);
    assert.ok(o.summary.length > 0);
  }
});
