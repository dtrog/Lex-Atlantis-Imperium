/**
 * Finance — a strict separation between the player's personal purse and debts
 * and the Imperium's state fiscus and debts. Borrowing, repayment, transfers
 * (embezzlement / investment), and interest all run through here.
 */
import type { CampaignState } from './types';
import { recordDeed } from './deedsEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const PERSONAL_INTEREST = 0.05; // 5% per cycle on personal debt
export const IMPERIAL_INTEREST = 0.03; // 3% per cycle on state debt
export const DEBT_CRISIS_THRESHOLD = 400; // personal debt above this is a crisis
export const DEBT_CRISIS_CYCLES = 2; // cycles above the threshold before the brand lands

/** Personal net worth: purse minus debts. */
export function personalNetWorth(c: CampaignState): number {
  return c.dinarii - (c.personalDebt ?? 0);
}

/** Imperial net worth: state fiscus minus state debts. */
export function imperialNetWorth(c: CampaignState): number {
  return (c.imperialTreasury ?? 0) - (c.imperialDebt ?? 0);
}

/** Take a personal loan (adds to your purse and to your personal debt). */
export function borrowPersonal(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = Math.max(0, Math.floor(amount));
  if (amt <= 0) return { state: c, ok: false, message: 'Enter a positive amount.' };
  return {
    state: { ...c, dinarii: c.dinarii + amt, personalDebt: (c.personalDebt ?? 0) + amt },
    ok: true,
    message: `Borrowed ${amt} DA against your own name. Debt now ${(c.personalDebt ?? 0) + amt} DA.`,
  };
}

/** Repay personal debt from your purse. */
export function repayPersonalDebt(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = Math.max(0, Math.floor(amount));
  if (amt <= 0 || c.dinarii < amt) return { state: c, ok: false, message: 'Insufficient personal funds.' };
  const pay = Math.min(amt, c.personalDebt ?? 0);
  return {
    state: { ...c, dinarii: c.dinarii - pay, personalDebt: (c.personalDebt ?? 0) - pay },
    ok: true,
    message: `Repaid ${pay} DA of personal debt.`,
  };
}

/** The Imperium borrows against its own fiscus. */
export function borrowImperial(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = Math.max(0, Math.floor(amount));
  if (amt <= 0) return { state: c, ok: false, message: 'Enter a positive amount.' };
  return {
    state: {
      ...c,
      imperialTreasury: (c.imperialTreasury ?? 0) + amt,
      imperialDebt: (c.imperialDebt ?? 0) + amt,
    },
    ok: true,
    message: `The Imperium borrowed ${amt} DA. State debt now ${(c.imperialDebt ?? 0) + amt} DA.`,
  };
}

/** Repay imperial debt from the fiscus. */
export function repayImperialDebt(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = Math.max(0, Math.floor(amount));
  if (amt <= 0 || (c.imperialTreasury ?? 0) < amt) return { state: c, ok: false, message: 'Insufficient imperial funds.' };
  const pay = Math.min(amt, c.imperialDebt ?? 0);
  return {
    state: {
      ...c,
      imperialTreasury: (c.imperialTreasury ?? 0) - pay,
      imperialDebt: (c.imperialDebt ?? 0) - pay,
    },
    ok: true,
    message: `Repaid ${pay} DA of imperial debt.`,
  };
}

/** Embezzle state funds into your own purse (an unethical deed). */
export function transferToPersonal(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = Math.max(0, Math.floor(amount));
  if (amt <= 0 || (c.imperialTreasury ?? 0) < amt) return { state: c, ok: false, message: 'Insufficient imperial funds.' };
  return {
    state: {
      ...c,
      imperialTreasury: (c.imperialTreasury ?? 0) - amt,
      dinarii: c.dinarii + amt,
      ethicalScore: clamp(c.ethicalScore - 4, -100, 100),
      alignment: { ...c.alignment, shadow: c.alignment.shadow + 3, ethicalDebt: clamp(c.alignment.ethicalDebt + 1, 0, 30) },
    },
    ok: true,
    message: `Embezzled ${amt} DA from the fiscus into your purse. The court will not forget.`,
  };
}

/** Invest personal funds into the Imperium (loyal, +Dominance). */
export function transferToImperial(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = Math.max(0, Math.floor(amount));
  if (amt <= 0 || c.dinarii < amt) return { state: c, ok: false, message: 'Insufficient personal funds.' };
  return {
    state: {
      ...c,
      dinarii: c.dinarii - amt,
      imperialTreasury: (c.imperialTreasury ?? 0) + amt,
      dominance: clamp(c.dominance + 1, 0, 100),
    },
    ok: true,
    message: `Invested ${amt} DA into the Imperium (+1% Dominance).`,
  };
}

/** Accrue interest on both debts; run each cycle. */
export function accrueInterest(c: CampaignState): CampaignState {
  const personalDebt = (c.personalDebt ?? 0) > 0 ? Math.round((c.personalDebt ?? 0) * (1 + PERSONAL_INTEREST)) : 0;
  const imperialDebt = (c.imperialDebt ?? 0) > 0 ? Math.round((c.imperialDebt ?? 0) * (1 + IMPERIAL_INTEREST)) : 0;
  if (personalDebt === (c.personalDebt ?? 0) && imperialDebt === (c.imperialDebt ?? 0)) return c;
  return { ...c, personalDebt, imperialDebt };
}

/** Grow the imperial fiscus from taxation and Dominance; accrue interest. Run each cycle. */
export function stepImperialFinance(c: CampaignState): CampaignState {
  const tax = Math.round((c.amsTreasury ?? 0) * 0.1) + Math.round(c.dominance / 10);
  const withInterest = accrueInterest(c);
  const debt = withInterest.personalDebt ?? 0;
  const debtCrisisCycles = debt > DEBT_CRISIS_THRESHOLD ? (c.debtCrisisCycles ?? 0) + 1 : 0;
  const debtCrisis = debtCrisisCycles >= DEBT_CRISIS_CYCLES;
  let state: CampaignState = {
    ...withInterest,
    imperialTreasury: clamp((withInterest.imperialTreasury ?? 0) + tax, 0, 1_000_000),
    debtCrisisCycles,
    debtCrisis,
  };
  if (debtCrisis && !(state.deeds ?? []).some((d) => d.kind === 'gambling_addict')) {
    state = recordDeed(state, 'gambling_addict', 'Amassed ruinous personal debt from gambling.');
  }
  return state;
}
