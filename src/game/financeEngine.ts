/**
 * Finance — a strict separation between the player's personal purse and debts
 * and the Imperium's state fiscus and debts. Borrowing, repayment, transfers
 * (embezzlement / investment), and interest all run through here.
 */
import type { CampaignState } from './types';
import { canUseStageGatedFeature } from './actionGating';
import { recordDeed } from './deedsEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const PERSONAL_INTEREST = 0.05; // 5% per cycle on personal debt
export const IMPERIAL_INTEREST = 0.03; // 3% per cycle on state debt
export const DEBT_CRISIS_THRESHOLD = 400; // personal debt above this is a crisis
export const DEBT_CRISIS_CYCLES = 2; // cycles above the threshold before the brand lands

/* -------------------------------------------------------------------------- */
/* Standing upkeep. The fiscus used to be a pure double-integrator: taxes in,  */
/* nothing out, so the treasury grew without bound while the dearest sink in    */
/* the game cost 1,400 DA. These four constants make power cost money.         */
/* -------------------------------------------------------------------------- */

/** The court, the curia and the administrative offices eat half of every receipt. */
export const IMPERIAL_UPKEEP_REVENUE_SHARE = 0.5;
/** Every point of Dominance is a legion cohort or an office that must be paid. */
export const IMPERIAL_UPKEEP_PER_DOMINANCE = 0.2;
/** Each occupied nation needs a garrison that the fiscus maintains. */
export const IMPERIAL_UPKEEP_PER_OCCUPATION = 25;
/** Each active AMS corridor draws escorts out of the fiscus. */
export const IMPERIAL_UPKEEP_PER_ROUTE = 1;
/** Each subjugated nation pays tribute, so conquest is not a pure fiscal loss. */
export const IMPERIAL_TRIBUTE_PER_SUBJUGATION = 40;

/**
 * The fiscus's per-cycle bill: a share of its own receipts plus the standing
 * cost of every source of power it has accumulated. Deterministic and exported
 * so UI, tests and future tuning all read the same number.
 */
export function imperialUpkeep(c: CampaignState, revenue = 0): number {
  const dominance = clamp(c.dominance ?? 0, 0, 100);
  const routes = (c.tradeRoutes ?? []).filter((r) => r.active !== false).length;
  const subjugated = (c.nations ?? []).filter((n) => n.stance === 'subjugated').length;
  return Math.round(
    Math.max(0, revenue) * IMPERIAL_UPKEEP_REVENUE_SHARE +
      dominance * IMPERIAL_UPKEEP_PER_DOMINANCE +
      subjugated * IMPERIAL_UPKEEP_PER_OCCUPATION +
      routes * IMPERIAL_UPKEEP_PER_ROUTE
  );
}

/* -------------------------------------------------------------------------- */
/* Aether hoarding. The Aether Grid's `energyStockpile` is the campaign's      */
/* Aether reserve. Anything above 500 is idle hoard: 5% of the excess is lost  */
/* each cycle, so a hoarded reserve cannot be carried forever.                 */
/* -------------------------------------------------------------------------- */

export const AETHER_HOARDING_THRESHOLD = 500;
export const AETHER_HOARDING_DECAY_RATE = 0.05;

/** Aether lost this cycle: 5% of the stock above 500; non-finite/negative → 0. */
export function aetherHoardingDecay(aether: number): number {
  if (!Number.isFinite(aether) || aether <= AETHER_HOARDING_THRESHOLD) return 0;
  return AETHER_HOARDING_DECAY_RATE * (aether - AETHER_HOARDING_THRESHOLD);
}

/** Bleed hoarded Aether from the existing field (no new save field needed). */
export function decayAetherHoarding(c: CampaignState): CampaignState {
  const aether = c.energyStockpile;
  // Broken saves (NaN/Infinity) or negative reserves are repaired to zero.
  if (!Number.isFinite(aether) || aether < 0) return { ...c, energyStockpile: 0 };
  const decay = aetherHoardingDecay(aether);
  if (decay <= 0) return c;
  return { ...c, energyStockpile: Math.max(0, aether - decay) };
}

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
  const gate = canUseStageGatedFeature(c);
  if (!gate.allowed) return { state: c, ok: false, message: gate.reason };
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
  const subjugated = (c.nations ?? []).filter((n) => n.stance === 'subjugated').length;
  const tribute = subjugated * IMPERIAL_TRIBUTE_PER_SUBJUGATION;
  const upkeep = imperialUpkeep(c, tax);
  const withInterest = accrueInterest(c);
  const debt = withInterest.personalDebt ?? 0;
  const debtCrisisCycles = debt > DEBT_CRISIS_THRESHOLD ? (c.debtCrisisCycles ?? 0) + 1 : 0;
  const debtCrisis = debtCrisisCycles >= DEBT_CRISIS_CYCLES;
  let state: CampaignState = {
    ...withInterest,
    imperialTreasury: clamp((withInterest.imperialTreasury ?? 0) + tax + tribute - upkeep, 0, 1_000_000),
    debtCrisisCycles,
    debtCrisis,
  };
  if (debtCrisis && !(state.deeds ?? []).some((d) => d.kind === 'gambling_addict')) {
    state = recordDeed(state, 'gambling_addict', 'Amassed ruinous personal debt from gambling.');
  }
  return state;
}
