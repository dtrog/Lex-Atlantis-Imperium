import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  borrowPersonal,
  repayPersonalDebt,
  borrowImperial,
  repayImperialDebt,
  transferToPersonal,
  transferToImperial,
  accrueInterest,
  stepImperialFinance,
  personalNetWorth,
  imperialNetWorth,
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

const vettedCampaign = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'civis',
    unlockedOfficeIds: ['aspirans', 'civis'],
  };
};

test('personal and imperial funds are distinct and net-worth tracked', () => {
  const state: CampaignState = createInitialCampaign(PROFILE);
  assert.equal(state.personalDebt, 0);
  assert.ok(state.imperialTreasury > 0, 'imperial fiscus is seeded');
  assert.equal(state.imperialDebt, 0);
  assert.equal(personalNetWorth(state), state.dinarii);
  assert.equal(imperialNetWorth(state), state.imperialTreasury);
});

test('borrow and repay personal debt against your own purse', () => {
  let state: CampaignState = vettedCampaign();
  const purseBefore = state.dinarii;

  state = borrowPersonal(state, 500).state;
  assert.equal(state.dinarii, purseBefore + 500);
  assert.equal(state.personalDebt, 500);
  assert.equal(personalNetWorth(state), purseBefore, 'net worth unchanged by borrowing');

  state = repayPersonalDebt(state, 500).state;
  assert.equal(state.personalDebt, 0);
  assert.equal(state.dinarii, purseBefore);
});

test('the imperium borrows, repays, and can be embezzled from or invested into', () => {
  let state: CampaignState = vettedCampaign();
  const fiscus = state.imperialTreasury;

  state = borrowImperial(state, 1000).state;
  assert.equal(state.imperialTreasury, fiscus + 1000);
  assert.equal(state.imperialDebt, 1000);

  // Embezzle 500: fiscus down, purse up, ethics down.
  const ethicsBefore = state.ethicalScore;
  const purseBefore = state.dinarii;
  state = transferToPersonal(state, 500).state;
  assert.equal(state.imperialTreasury, fiscus + 500);
  assert.equal(state.dinarii, purseBefore + 500);
  assert.ok(state.ethicalScore < ethicsBefore, 'embezzlement stains the soul');

  // Invest 500 back.
  const domBefore = state.dominance;
  state = transferToImperial(state, 500).state;
  assert.equal(state.dinarii, purseBefore);
  assert.equal(state.imperialTreasury, fiscus + 1000);
  assert.ok(state.dominance > domBefore, 'investment raises dominance');

  state = repayImperialDebt(state, 1000).state;
  assert.equal(state.imperialDebt, 0);
});

test('interest accrues on debts and the fiscus grows each cycle', () => {
  let state: CampaignState = vettedCampaign();
  state = borrowPersonal(state, 1000).state;
  state = borrowImperial(state, 1000).state;

  const withInterest = accrueInterest(state);
  assert.ok(withInterest.personalDebt > 1000, 'personal interest accrues');
  assert.ok(withInterest.imperialDebt > 1000, 'imperial interest accrues');

  const fiscusBefore = state.imperialTreasury;
  const stepped = stepImperialFinance(state);
  assert.ok(stepped.imperialTreasury > fiscusBefore, 'fiscus grows from tax + dominance');
});

test('non-finite loan and transfer amounts are refused without touching a ledger', () => {
  const state: CampaignState = vettedCampaign();
  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const borrowed = borrowPersonal(state, bad);
    assert.equal(borrowed.ok, false, `personal borrow ${bad} refused`);
    assert.equal(borrowed.state.dinarii, state.dinarii);
    assert.equal(borrowed.state.personalDebt, state.personalDebt);

    const imperial = borrowImperial(state, bad);
    assert.equal(imperial.ok, false, `imperial borrow ${bad} refused`);
    assert.equal(imperial.state.imperialTreasury, state.imperialTreasury);

    const embezzled = transferToPersonal(state, bad);
    assert.equal(embezzled.ok, false, `embezzle ${bad} refused`);
    assert.equal(embezzled.state.imperialTreasury, state.imperialTreasury);

    const invested = transferToImperial(state, bad);
    assert.equal(invested.ok, false, `invest ${bad} refused`);
    assert.equal(invested.state.dinarii, state.dinarii);
  }
});

test('non-finite repayments are refused without touching either ledger', () => {
  const personal: CampaignState = borrowPersonal(vettedCampaign(), 100).state;
  const imperial: CampaignState = borrowImperial(vettedCampaign(), 100).state;
  for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const personalRepay = repayPersonalDebt(personal, bad);
    assert.equal(personalRepay.ok, false, `personal repayment ${bad} refused`);
    assert.equal(personalRepay.state.personalDebt, personal.personalDebt);
    assert.equal(personalRepay.state.dinarii, personal.dinarii);

    const imperialRepay = repayImperialDebt(imperial, bad);
    assert.equal(imperialRepay.ok, false, `imperial repayment ${bad} refused`);
    assert.equal(imperialRepay.state.imperialDebt, imperial.imperialDebt);
    assert.equal(imperialRepay.state.imperialTreasury, imperial.imperialTreasury);
  }
});

test('repayments clamp to the outstanding balance and refuse a settled debt', () => {
  let state: CampaignState = vettedCampaign();
  state = borrowPersonal(state, 100).state;
  const purseAfterBorrow = state.dinarii;

  // The purse covers the debt (100) but not the requested 500: paying off the
  // debt must still succeed because the payment is clamped to what is owed.
  const repaid = repayPersonalDebt(state, 500);
  assert.equal(repaid.ok, true, repaid.message);
  assert.equal(repaid.state.personalDebt, 0);
  assert.equal(repaid.state.dinarii, purseAfterBorrow - 100);

  const again = repayPersonalDebt(repaid.state, 100);
  assert.equal(again.ok, false, 'no debt remains to repay');
  assert.equal(again.state.dinarii, repaid.state.dinarii);

  let imperial: CampaignState = vettedCampaign();
  imperial = borrowImperial(imperial, 100).state;
  const fiscus = imperial.imperialTreasury;
  const imperialRepay = repayImperialDebt(imperial, 500);
  assert.equal(imperialRepay.ok, true, imperialRepay.message);
  assert.equal(imperialRepay.state.imperialDebt, 0);
  assert.equal(imperialRepay.state.imperialTreasury, fiscus - 100);

  const imperialAgain = repayImperialDebt(imperialRepay.state, 100);
  assert.equal(imperialAgain.ok, false, 'the settled imperial ledger is refused');
  assert.equal(imperialAgain.state.imperialTreasury, imperialRepay.state.imperialTreasury);
});

test('non-finite finance fields are repaired rather than propagated', () => {
  const state: CampaignState = {
    ...vettedCampaign(),
    amsTreasury: Number.POSITIVE_INFINITY,
    dominance: Number.NaN,
    imperialTreasury: Number.NaN,
    personalDebt: Number.NaN,
    imperialDebt: Number.POSITIVE_INFINITY,
    debtCrisisCycles: Number.NaN,
  };
  const stepped = stepImperialFinance(state);
  assert.ok(Number.isFinite(stepped.imperialTreasury), 'fiscus stays finite');
  assert.ok(Number.isFinite(stepped.amsTreasury), 'AMS treasury repaired');
  assert.ok(Number.isFinite(stepped.dominance), 'dominance repaired');
  assert.ok(Number.isFinite(stepped.personalDebt), 'personal debt repaired');
  assert.ok(Number.isFinite(stepped.imperialDebt), 'imperial debt repaired');
  assert.ok(Number.isFinite(stepped.debtCrisisCycles));
  assert.equal(stepped.personalDebt, 0);
  assert.equal(stepped.imperialDebt, 0);
  assert.equal(stepped.debtCrisis, false);
});
