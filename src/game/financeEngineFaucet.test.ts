// @consolidated-by scripts/consolidate-tests.mjs
/**
 * W2-ECON-91-01 — Seal the Imperial Loan → Embezzle bridge.
 *
 * Agent: finance-faucet (Wave 92). Acceptance assertions 1–5 from
 * docs/gamedev-team/wave-91/16-economist.md §W2-ECON-91-01.
 *
 * Old behaviour at HEAD 3817920, measured on the seed:
 *   10 × [borrow Imperial 1000, Embezzle 500, Embezzle 500]
 *   → dinarii 460 → 10,460, imperialTreasury 2,000 → 2,000 (net),
 *     imperialDebt 10,000, ethicalScore 36 → −100, debtCrisis false after a step.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  borrowImperial,
  repayImperialDebt,
  transferToPersonal,
  transferToImperial,
  stepImperialFinance,
  accrueInterest,
  embezzleEthicsPenalty,
  imperialCreditRemaining,
  IMPERIAL_CREDIT_RATIO,
  IMPERIAL_INTEREST,
  EMBEZZLE_REFUSAL_ETHICS,
  DEBT_CRISIS_THRESHOLD,
  DEBT_CRISIS_CYCLES,
} from './financeEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const seed = (): CampaignState => createInitialCampaign(PROFILE);

/* -------------------------------------------------------------------------- */
/* A1 — borrowing is bounded by IMPERIAL_CREDIT_RATIO × amsTreasury            */
/* -------------------------------------------------------------------------- */

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['A1 — imperial borrowing is bounded by IMPERIAL_CREDIT_RATIO × amsTreasury', () => {
  const c = seed();
  assert.equal(c.amsTreasury, 120, 'seed AMS treasury');
  assert.equal(c.imperialTreasury, 2000, 'seed fiscus');
  assert.equal(c.imperialDebt, 0);
  assert.ok(IMPERIAL_CREDIT_RATIO >= 5, 'named ratio is at least 5');
  assert.equal(IMPERIAL_CREDIT_RATIO, 10);
  assert.equal(imperialCreditRemaining(c), 1200, '10 × 120 − 0');

  // One 1,000 DA loan fits under the seed's 1,200 DA credit ceiling…
  const first = borrowImperial(c, 1000);
  assert.equal(first.ok, true, first.message);
  assert.equal(first.state.imperialTreasury, 3000);
  assert.equal(first.state.imperialDebt, 1000);
  assert.equal(imperialCreditRemaining(first.state), 200);

  // …a second one without repayment is refused and leaves the state untouched.
  const second = borrowImperial(first.state, 1000);
  assert.equal(second.ok, false);
  assert.equal(second.state, first.state, 'a refused loan must return the exact campaign state');
  assert.equal(second.state.imperialTreasury, 3000);
  assert.equal(second.state.imperialDebt, 1000);
  assert.match(second.message, /200 DA remains/, 'the refusal names the remaining credit');
  assert.match(second.message, /credit/i);

  // A single over-limit ask from the seed is refused the same way.
  const tooMuch = borrowImperial(c, 1201);
  assert.equal(tooMuch.ok, false);
  assert.equal(tooMuch.state, c);
  assert.equal(tooMuch.state.imperialTreasury, 2000);
  assert.equal(tooMuch.state.imperialDebt, 0);

  // The ceiling tracks the AMS treasury, not the fiscus.
  const richer: CampaignState = { ...c, amsTreasury: 240 };
  assert.equal(imperialCreditRemaining(richer), 2400);
  const richerBorrow = borrowImperial(richer, 1000);
  assert.equal(richerBorrow.ok, true, richerBorrow.message);
  const richerSecond = borrowImperial(richerBorrow.state, 1400);
  assert.equal(richerSecond.ok, true, richerSecond.message);
  assert.equal(richerSecond.state.imperialDebt, 2400);
  assert.equal(imperialCreditRemaining(richerSecond.state), 0);
}],
  ['A2 — the debt seal closes [borrow 1000, embezzle 500 × 2] and no one can steal more than the fiscus holds', () => {
  const c = seed();
  assert.equal(c.dinarii, 460, 'seed purse');
  assert.equal(c.ethicalScore, 36, 'seed ethics');

  // With no debt, embezzlement still works (and still costs ethics).
  const noDebt = transferToPersonal(c, 500);
  assert.equal(noDebt.ok, true, noDebt.message);
  assert.equal(noDebt.state.dinarii, 960);

  // The old faucet, verbatim: ten rounds of borrow 1,000 + 2 × embezzle 500.
  let state = c;
  let granted = 0;
  for (let round = 0; round < 10; round++) {
    const borrow = borrowImperial(state, 1000);
    if (borrow.ok) {
      state = borrow.state;
      granted += 1;
    }
    for (let i = 0; i < 2; i++) {
      const theft = transferToPersonal(state, 500);
      assert.equal(theft.ok, false, `round ${round + 1}: embezzlement must be refused while imperial debt is outstanding`);
      assert.equal(theft.state, state, 'a refused embezzlement leaves the state identical');
      assert.match(theft.message, /imperial debt/i);
      state = theft.state;
    }
  }
  // Old loop ended at dinarii 10,460 / debt 10,000 / ethics −100. Now:
  assert.equal(granted, 1, 'only the first, in-limit loan was ever granted');
  assert.equal(state.dinarii, 460, 'dinarii never grew through the loop');
  assert.equal(state.ethicalScore, 36, 'no ethics were spent on refused thefts');
  assert.equal(state.imperialDebt, 1000);
  assert.equal(state.imperialTreasury, 3000);
  assert.equal(
    state.imperialTreasury - state.imperialDebt,
    c.imperialTreasury,
    'the fiscus is unchanged net of the loan'
  );

  // One fiscal step actually services that debt: 3000 + 14 tax − 12 upkeep − 30 interest.
  const stepped = stepImperialFinance(state);
  assert.equal(stepped.imperialTreasury, 2972);
  assert.equal(stepped.imperialDebt, 1000);

  // Repay first, then the most that can leave the fiscus is what it holds.
  let honest = borrowImperial(c, 1000).state;
  honest = repayImperialDebt(honest, 1000).state;
  assert.equal(honest.imperialDebt, 0);
  assert.equal(honest.imperialTreasury, 2000, 'repaid fiscus is the seed fiscus again');

  const overFiscus = transferToPersonal(honest, 2001);
  assert.equal(overFiscus.ok, false, 'cannot embezzle more than the fiscus holds after repaying');
  assert.equal(overFiscus.state, honest);
  assert.match(overFiscus.message, /Insufficient imperial funds/);

  const allowed = transferToPersonal(honest, 500);
  assert.equal(allowed.ok, true, allowed.message);
  assert.equal(allowed.state.dinarii, 460 + 500);
  assert.equal(allowed.state.imperialTreasury, 1500);

  const overRemaining = transferToPersonal(allowed.state, 2000);
  assert.equal(overRemaining.ok, false, 'cannot empty more than the 1,500 DA that remains');
  assert.equal(overRemaining.state, allowed.state);

  // Draining what remains is bounded by the ethics floor, not an open tap.
  let drained = allowed.state;
  let guard = 0;
  while (guard++ < 50) {
    const res = transferToPersonal(drained, 1500);
    if (!res.ok) break;
    drained = res.state;
  }
  assert.ok(drained.imperialTreasury >= 0, 'fiscus never goes negative');
  assert.ok(drained.ethicalScore > EMBEZZLE_REFUSAL_ETHICS, 'ethics never crosses the floor');
  assert.equal(drained.dinarii, 460 + (2000 - drained.imperialTreasury));
}],
  ['A3 — embezzlement refuses at the ethics floor, never crosses it, and the penalty stays positive', () => {
  assert.ok(EMBEZZLE_REFUSAL_ETHICS < 0, 'the refusal floor is a named negative constant');
  assert.equal(EMBEZZLE_REFUSAL_ETHICS, -60);

  const atFloor: CampaignState = { ...seed(), imperialTreasury: 20_000, ethicalScore: EMBEZZLE_REFUSAL_ETHICS };
  const refusedAtFloor = transferToPersonal(atFloor, 500);
  assert.equal(refusedAtFloor.ok, false);
  assert.equal(refusedAtFloor.state, atFloor, 'refusal leaves the state identical');
  assert.match(refusedAtFloor.message, /Ethical Score/i);

  const belowFloor: CampaignState = { ...atFloor, ethicalScore: EMBEZZLE_REFUSAL_ETHICS - 30 };
  const refusedBelow = transferToPersonal(belowFloor, 500);
  assert.equal(refusedBelow.ok, false, 'no free zone below the floor');

  // A take whose penalty would push the score through the floor is refused too.
  const nearFloor: CampaignState = { ...atFloor, ethicalScore: EMBEZZLE_REFUSAL_ETHICS + 1 };
  const refusedBreach = transferToPersonal(nearFloor, 500);
  assert.equal(refusedBreach.ok, false);
  assert.equal(refusedBreach.state, nearFloor);
  assert.match(refusedBreach.message, /floor/i);

  // Repeated 500 DA embezzlement from the seed stops before the floor.
  let state: CampaignState = { ...seed(), imperialTreasury: 20_000 };
  let failures = 0;
  for (let i = 0; i < 200; i++) {
    const res = transferToPersonal(state, 500);
    if (!res.ok) {
      failures += 1;
      assert.equal(res.state, state, 'the refusal that ends the loop leaves the state identical');
      assert.match(res.message, /floor/i, 'the refusal names the floor');
      break;
    }
    state = res.state;
    assert.ok(state.ethicalScore > EMBEZZLE_REFUSAL_ETHICS, 'no allowed embezzlement may cross the floor');
  }
  assert.equal(failures, 1, 'embezzlement must terminate in a refusal');
  assert.ok(state.ethicalScore > -100, `ethics never reaches -100 by embezzling (ended at ${state.ethicalScore})`);
  const stolen = 20_000 - state.imperialTreasury;
  assert.ok(stolen <= 20_000, 'total DA moved never exceeds the fiscus in hand');
  assert.equal(state.dinarii, 460 + stolen, 'every stolen DA is accounted for in the purse');
  assert.equal(state.imperialDebt, 0);
  assert.equal(stolen, 5500, 'from 36 with 8-ethics hits the floor stops the tap at eleven 500-DA takes');
  assert.equal(state.ethicalScore, -52);

  // The penalty formula still rises with the amount and is never free.
  const amounts = [0, 1, 16, 100, 500, 5000, 50_000, 1e9];
  const penalties = amounts.map((a) => embezzleEthicsPenalty(a));
  for (let i = 1; i < amounts.length; i++) {
    assert.ok(penalties[i] >= penalties[i - 1], `penalty is non-decreasing at ${amounts[i]} DA`);
  }
  assert.ok(penalties.slice(1).every((p) => p > 0), 'penalty is never 0 for a positive amount');
  assert.ok(penalties[4] > penalties[3], 'penalty rises from 100 to 500 DA');
  assert.ok(penalties[5] > penalties[4], 'penalty rises from 500 to 5,000 DA');
  assert.equal(embezzleEthicsPenalty(500), 8);
  assert.equal(embezzleEthicsPenalty(5000), 20);
  assert.equal(embezzleEthicsPenalty(0), 4, 'petty theft still costs the named minimum');
}],
  ['A4 — stepImperialFinance debits 3% interest from the fiscus and sustained imperial debt triggers debtCrisis', () => {
  assert.equal(IMPERIAL_INTEREST, 0.03);

  const c = seed();
  const baseline = stepImperialFinance(c);
  assert.equal(baseline.imperialDebt, 0);
  assert.equal(baseline.imperialTreasury, 2002, 'debt-free seed step: +14 tax −12 upkeep');
  assert.ok(baseline.imperialTreasury > c.imperialTreasury, 'debt-free fiscus grows');

  const withDebt: CampaignState = { ...c, imperialDebt: 1000 };
  assert.equal(Math.round(withDebt.imperialDebt * IMPERIAL_INTEREST), 30, 'interest is round(1000 × 3%) = 30');
  // accrueInterest still capitalises 3% (1000 → 1030); the step then pays it.
  assert.equal(accrueInterest(withDebt).imperialDebt, 1030);

  const stepped = stepImperialFinance(withDebt);
  assert.ok(
    baseline.imperialTreasury - stepped.imperialTreasury >= 29,
    `debt 1,000 must end ≥29 DA below the no-debt baseline (baseline ${baseline.imperialTreasury}, with debt ${stepped.imperialTreasury})`
  );
  assert.equal(baseline.imperialTreasury - stepped.imperialTreasury, 30, 'exactly 30 DA debited');
  assert.equal(stepped.imperialTreasury, 1972, 'seed fiscus 2000 + 14 tax − 12 upkeep − 30 interest = 1972');
  assert.equal(stepped.imperialDebt, 1000, 'the 30 DA paid is applied to the accrued 1,030 debt');
  assert.equal(stepped.debtCrisis, false, 'one cycle is not yet a crisis');
  assert.equal(stepped.debtCrisisCycles, 1);

  // Sustained imperial-ONLY debt follows the same rule as personal debt.
  const seedHasNoPersonalDebt = withDebt.personalDebt;
  assert.equal(seedHasNoPersonalDebt, 0);
  assert.ok(withDebt.imperialDebt > DEBT_CRISIS_THRESHOLD);
  assert.equal(DEBT_CRISIS_CYCLES, 2);
  const second = stepImperialFinance(stepped);
  assert.equal(second.debtCrisisCycles, 2);
  assert.equal(second.debtCrisis, true, 'sustained imperial-only debt is a debt crisis');
  assert.equal(second.imperialDebt, 1000, 'interest keeps being paid from the fiscus, principal steady');
  assert.equal(second.imperialTreasury, 1944, '1972 + 14 − 12 − 30');

  // Settling the debt clears the crisis on the next step.
  const cleared = stepImperialFinance({ ...second, imperialDebt: 0 });
  assert.equal(cleared.debtCrisis, false);
  assert.equal(cleared.debtCrisisCycles, 0);

  // When the fiscus cannot cover the interest it pays what it has; the unpaid
  // part stays capitalised in the debt and the treasury floors at zero.
  const broke: CampaignState = { ...c, imperialTreasury: 0, imperialDebt: 1000 };
  const brokeStepped = stepImperialFinance(broke);
  // tax 14 − upkeep 12 = 2 available; accrued 1,030 − 2 paid = 1,028.
  assert.equal(brokeStepped.imperialTreasury, 0, 'fiscus floors at zero');
  assert.equal(brokeStepped.imperialDebt, 1028, 'unpaid interest stays in the debt');
  assert.ok(brokeStepped.imperialDebt > 1000, 'debt grows when the fiscus cannot service it');

  // The debt-free world is untouched: tax + dominance minus upkeep still lands.
  assert.equal(baseline.imperialTreasury, 2002);
}],
  ['A5 — repayImperialDebt works for an honest borrower and restores the credit line and the seal', () => {
  const c = seed();
  const borrowed = borrowImperial(c, 1000);
  assert.equal(borrowed.ok, true, borrowed.message);

  const repaid = repayImperialDebt(borrowed.state, 1000);
  assert.equal(repaid.ok, true, repaid.message);
  assert.equal(repaid.state.imperialDebt, 0);
  assert.equal(repaid.state.imperialTreasury, c.imperialTreasury, 'fiscus restored exactly');
  assert.equal(repaid.state.dinarii, c.dinarii, 'the purse never saw the loan');
  assert.equal(imperialCreditRemaining(repaid.state), 1200, 'credit line fully restored');

  // With debt settled, embezzlement is possible again — at the ethics price.
  const theft = transferToPersonal(repaid.state, 500);
  assert.equal(theft.ok, true, theft.message);
  assert.equal(theft.state.imperialTreasury, 1500);
  assert.equal(theft.state.dinarii, 960);
  assert.equal(theft.state.ethicalScore, 28);
  assert.ok(theft.state.ethicalScore < repaid.state.ethicalScore, 'embezzlement still costs ethics');

  // Investing remains honest and unsealed by debt (it is not theft).
  const invested = transferToImperial(c, 400);
  assert.equal(invested.ok, true, invested.message);
  assert.equal(invested.state.dinarii, c.dinarii - 400);
  assert.equal(invested.state.imperialTreasury, c.imperialTreasury + 400);

  // The two adjusted financeEngine.test.ts expectations exist only where the
  // old behaviour was the leak: the debt seal on embezzlement and the fiscus
  // paying 3% interest. Everything about personal loans, tax or upkeep is
  // unchanged and still asserted there.
}],
];

/* -------------------------------------------------------------------------- */
/* A2 — the debt seal; the ten-round loan → embezzle loop is closed            */
/* -------------------------------------------------------------------------- */


/* -------------------------------------------------------------------------- */
/* A3 — no free ethics zone: refusal at/below the floor and on a breaching hit */
/* -------------------------------------------------------------------------- */


/* -------------------------------------------------------------------------- */
/* A4 — interest is debited from the fiscus, applied to debt; crisis sees it   */
/* -------------------------------------------------------------------------- */


/* -------------------------------------------------------------------------- */
/* A5 — honest borrowers still repay; repayment restores the credit line       */
/* -------------------------------------------------------------------------- */


test('financeEngineFaucet.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'financeEngineFaucet.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
