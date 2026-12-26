// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 136 — fair share of the shadow's bill.
 *
 * Wave 135 split the charged heat purse son by son, but in heir order: the
 * first son paid until the purse was empty. Wave 136 shares a short purse in
 * proportion to each son's bill (largest-remainder rounding): whole DA, never
 * above a son's bill, always summing to the charged total.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { enrollInJungen, settleJungenHeat, splitJungenHeatCharge } from './jungenEngine';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (id: string): DynastyHeir => ({
  id,
  name: 'Octavius ' + id,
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
});

const enrolled = (heats: Record<string, number>, dinarii = 200): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  const ids = Object.keys(heats);
  let state: CampaignState = { ...base, dinarii, dynasty: { ...base.dynasty, heirs: ids.map((id) => heir(id)) } };
  for (const id of ids) {
    const res = enrollInJungen(state, id);
    assert.equal(res.ok, true, 'fixture enrolment succeeds: ' + id);
    state = res.state;
  }
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) =>
        h.jungen ? { ...h, jungen: { ...h.jungen, heat: heats[h.id] ?? 0 } } : h
      ),
    },
  };
};

const sum = (xs: number[]) => xs.reduce((n, x) => n + x, 0);

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['splitJungenHeatCharge shares a short purse by bill, not by heir order', () => {
    assert.deepEqual(splitJungenHeatCharge([60, 10], 30), [26, 4]);
    assert.deepEqual(splitJungenHeatCharge([60, 10], 35), [30, 5]);
    assert.deepEqual(splitJungenHeatCharge([60, 10], 70), [60, 10]);
    assert.deepEqual(splitJungenHeatCharge([60, 10], 0), [0, 0]);
    assert.deepEqual(splitJungenHeatCharge([50], 20), [20]);
    assert.deepEqual(splitJungenHeatCharge([60, 10], 69), [59, 10], 'the last DA goes to the larger remainder (b, 60 > 10)');
  }],

  ['ties for the last DA go to the earlier heir, deterministically', () => {
    assert.deepEqual(splitJungenHeatCharge([10, 10, 10], 1), [1, 0, 0]);
    assert.deepEqual(splitJungenHeatCharge([10, 10, 10], 2), [1, 1, 0]);
    assert.deepEqual(splitJungenHeatCharge([10, 10, 10], 29), [10, 10, 9]);
    assert.deepEqual(splitJungenHeatCharge([1, 2, 3], 3), [1, 1, 1]);
  }],

  ['a purse at or above the total billed charges every son his whole bill and no more', () => {
    assert.deepEqual(splitJungenHeatCharge([60, 10], 70), [60, 10]);
    assert.deepEqual(splitJungenHeatCharge([60, 10], 1000), [60, 10]);
    assert.deepEqual(splitJungenHeatCharge([7, 3, 11], 21), [7, 3, 11]);
  }],

  ['malformed input is treated as zero rather than a negative or NaN share', () => {
    assert.deepEqual(splitJungenHeatCharge([-5, 10, Number.NaN, Number.POSITIVE_INFINITY], 3), [0, 3, 0, 0]);
    assert.deepEqual(splitJungenHeatCharge([10], -4), [0]);
    assert.deepEqual(splitJungenHeatCharge([10], Number.NaN), [0]);
    assert.deepEqual(splitJungenHeatCharge([], 10), []);
    assert.deepEqual(splitJungenHeatCharge([10.9, 3.2], 5), [4, 1], 'bills are floored to whole DA');
  }],

  ['for every short purse the shares are whole, never over a bill, and add up to the charge', () => {
    let bad = 0;
    for (const bills of [[60, 10], [33, 17, 5], [1, 1, 1, 1, 1], [100], [7, 3, 11, 19]]) {
      const total = sum(bills);
      for (let charged = 0; charged <= total; charged++) {
        const shares = splitJungenHeatCharge(bills, charged);
        if (sum(shares) !== charged) bad++;
        shares.forEach((share, i) => {
          if (!Number.isInteger(share) || share < 0 || share > bills[i]) bad++;
        });
      }
    }
    assert.equal(bad, 0, 'sum/cap/integer invariants held for all tested purses');
  }],

  ['settleJungenHeat pays a short purse 26/4 for bills 60/10 where heir order paid 30/0', () => {
    const short = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 30));
    assert.equal(short.state.dinarii, 0);
    assert.equal(short.state.jungenCycleLedger?.heat?.charged, 30);
    assert.deepEqual(short.state.jungenCycleLedger?.sons, [
      { heirId: 'heir_a', heat: { billed: 60, charged: 26, cooled: 10 } },
      { heirId: 'heir_b', heat: { billed: 10, charged: 4, cooled: 10 } },
    ]);
    assert.equal(sum(short.state.jungenCycleLedger!.sons!.map((s) => s.heat?.charged ?? 0)), 30);
  }],

  ['a three-son short purse is shared 20/7/3 for bills 60/20/10 with 30 DA in the purse', () => {
    const settled = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 60, heir_c: 50 }, 30));
    assert.equal(settled.state.dinarii, 0);
    const sons = settled.state.jungenCycleLedger!.sons!;
    assert.deepEqual(sons.map((s) => s.heirId), ['heir_a', 'heir_b', 'heir_c']);
    assert.deepEqual(sons.map((s) => s.heat?.billed), [60, 20, 10]);
    assert.deepEqual(sons.map((s) => s.heat?.charged), [20, 7, 3]);
    assert.equal(sons.reduce((n, s) => n + (s.heat?.charged ?? 0), 0), 30);
  }],

  ['a son whose heat is under the allowance has a zero bill, takes no share and still cools', () => {
    const settled = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 30 }, 30));
    assert.deepEqual(settled.state.jungenCycleLedger?.sons, [
      { heirId: 'heir_a', heat: { billed: 60, charged: 30, cooled: 10 } },
      { heirId: 'heir_b', heat: { billed: 0, charged: 0, cooled: 10 } },
    ]);
    assert.equal(settled.state.dinarii, 0);
    assert.equal(settled.state.dynasty.heirs[1].jungen?.heat, 20);
  }],

  ['the ledger totals and the returned message are unchanged by the share rule', () => {
    const settled = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 30));
    assert.equal(settled.billed, 70);
    assert.equal(settled.charged, 30);
    assert.equal(settled.cooled, 20);
    assert.deepEqual(settled.state.jungenCycleLedger?.heat, { billed: 70, charged: 30, cooled: 20 });
    assert.equal(
      settled.message,
      'The shadow sends its bill: 30 DA of 70 DA heat; the street cools 20.'
    );
    assert.equal(settled.state.dynasty.heirs[0].jungen?.heat, 90);
    assert.equal(settled.state.dynasty.heirs[1].jungen?.heat, 40);
  }],

  ['settleJungenHeat routes the shares through splitJungenHeatCharge (no heir-order counter left)', () => {
    const engine = readFileSync(new URL('./jungenEngine.ts', import.meta.url), 'utf8');
    assert.ok(engine.includes('export function splitJungenHeatCharge(bills: number[], charged: number): number[] {'));
    assert.ok(engine.includes('const sonBills = heirs.map((h, i) => (heats[i] > 0 ? jungeHeatBill(heats[i]) : 0));'));
    assert.ok(engine.includes('const sonShares = splitJungenHeatCharge(sonBills, charged);'));
    assert.ok(engine.includes('const sonCharged = sonShares[i];'));
    assert.ok(engine.includes('largest-remainder rounding'));
    assert.equal(engine.includes('leftToCharge'), false, 'the heir-order counter should be gone');
    assert.equal(engine.includes('shared out in heir order'), false, 'the heir-order comment should be gone');
  }],
];

test('jungenHeatShare136.test.ts — ' + CASES.length + ' cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenHeatShare136.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
