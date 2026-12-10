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
