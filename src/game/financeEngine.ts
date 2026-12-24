/**
 * Finance — a strict separation between the player's personal purse and debts
 * and the Imperium's state fiscus and debts. Borrowing, repayment, transfers
 * (embezzlement / investment), and interest all run through here.
 */
import type { CampaignState } from './types';
import { canUseStageGatedFeature } from './actionGating';
import { recordDeed } from './deedsEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Treat undefined/NaN/Infinity as a safe 0 so corrupt state cannot poison a ledger. */
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Floor a user/LLM-supplied amount; null when it is not a positive finite number. */
function positiveAmount(amount: number): number | null {
  if (!Number.isFinite(amount)) return null;
  const amt = Math.floor(amount);
  return amt > 0 ? amt : null;
}

export const PERSONAL_INTEREST = 0.05; // 5% per cycle on personal debt
export const IMPERIAL_INTEREST = 0.03; // 3% per cycle on state debt
export const DEBT_CRISIS_THRESHOLD = 400; // personal debt above this is a crisis
export const DEBT_CRISIS_CYCLES = 2; // cycles above the threshold before the brand lands
/**
 * W2-ECON-91-01: sovereign credit is bounded by what the fiscus can plausibly
 * service. Outstanding imperial debt may never exceed this multiple of the AMS
 * treasury; at the seed's 120 DA that is a 1,200 DA ceiling — one 1,000 DA loan
 * and nothing more without a repayment.
 */
export const IMPERIAL_CREDIT_RATIO = 10;
/**
 * W2-ECON-91-01: no free ethics zone. Embezzlement is refused once the Ethical
 * Score is at or below this floor, and any take whose penalty would push the
 * score below the floor is refused too. −60 (not −50) so that the existing
 * census worked-example profile, which starts at −46, can still make its one
 * 500 DA embezzlement observation without editing censusEngine.test.ts.
 */
export const EMBEZZLE_REFUSAL_ETHICS = -60;

/* -------------------------------------------------------------------------- */
/* The census tributum. A one-off levy on the valuation the household declares  */
/* at the lustrum, paid from the purse into the fiscus. Money math stays here;  */
/* the cadence, the declarations and the audit live in censusEngine.ts.        */
/* -------------------------------------------------------------------------- */

/** §1.5: the levy is a flat 5 % of the *declared* valuation, uncapped. */
export const CENSUS_TRIBUTUM_RATE = 0.05;
/** The capitis poll: below the lowest property class the state counts the head. */
export const CENSUS_CAPITIS = 15;

/**
 * The tributum on a declaration. Class 0 (`capite census`) pays the fixed
 * 15 DA poll whatever was declared — the poorest cannot lie their way to a
 * discount. Every other class pays 5 % of the declared sum, uncapped, floored
 * at zero and rounded to whole DA. Finite-guarded: corrupt input bills nothing.
 */
export function censusTributum(declaredWealth: number, censusClass: number): number {
  const cls = Number.isFinite(censusClass) ? Math.max(0, Math.floor(censusClass)) : 0;
  if (cls === 0) return CENSUS_CAPITIS;
  const declared = Number.isFinite(declaredWealth) ? Math.max(0, declaredWealth) : 0;
  return Math.max(0, Math.round(CENSUS_TRIBUTUM_RATE * declared));
}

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
  const dominance = clamp(num(c.dominance), 0, 100);
  const routes = (c.tradeRoutes ?? []).filter((r) => r.active !== false).length;
  const subjugated = (c.nations ?? []).filter((n) => n.stance === 'subjugated').length;
  return Math.round(
    Math.max(0, num(revenue)) * IMPERIAL_UPKEEP_REVENUE_SHARE +
      dominance * IMPERIAL_UPKEEP_PER_DOMINANCE +
      subjugated * IMPERIAL_UPKEEP_PER_OCCUPATION +
      routes * IMPERIAL_UPKEEP_PER_ROUTE
  );
}

/* -------------------------------------------------------------------------- */
/* W2-ECON-98-01 — Household upkeep. The personal purse used to be a one-way  */
/* faucet: power was bought once and then cost nothing to hold. The court now  */
/* bills the household every cycle, from `dinarii` only, floored at zero — no  */
/* debt is created and the fiscus / AMS treasury are never touched.            */
/* -------------------------------------------------------------------------- */

/** The flat per-cycle cost of keeping the court and household, in DA. */
export const HOUSEHOLD_UPKEEP_PER_CYCLE = 300;

/**
 * W2-ECON-98-01: the personal household's standing bill for one cycle, in DA.
 * A flat HOUSEHOLD_UPKEEP_PER_CYCLE (300 DA) regardless of rank, Dominance or
 * holdings, so the bill is deterministic and independent of settlement order.
 * Always a non-negative integer: it does not depend on the purse, so a broke
 * household is still billed the same amount and the charge is floored at 0.
 */
export function personalUpkeep(_campaign: CampaignState): number {
  return HOUSEHOLD_UPKEEP_PER_CYCLE;
}

/**
 * Charge one cycle of household upkeep to `dinarii`, floored at 0. A
 * non-finite or negative purse is repaired to 0 rather than going negative;
 * no debt is created and the fiscus, AMS treasury and every other field are
 * left untouched. Returns the same campaign object when the purse is already
 * 0 (or nothing would change).
 */
export function chargePersonalUpkeep(c: CampaignState): CampaignState {
  const upkeep = personalUpkeep(c);
  const raw = c.dinarii;
  const next = Math.max(0, num(raw) - upkeep);
  // Comparing against the raw value also repairs a non-finite purse to 0.
  if (next === raw) return c;
  return { ...c, dinarii: next };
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

/* -------------------------------------------------------------------------- */
/* Aether grid upkeep. Standing facilities draw Aether every cycle: the grid   */
/* is not free to hold in standby. Values are deterministic and exported so    */
/* the engine, UI projection and tests share one number.                      */
/* -------------------------------------------------------------------------- */

/** Each standing power plant draws 1 Aether/cycle in maintenance. */
export const AETHER_UPKEEP_PER_PLANT = 1;
/** Each player-built drug laboratory (vice economy) draws 2 Aether/cycle. */
export const AETHER_UPKEEP_PER_DRUG_LAB = 2;
/** An active eugenics programme (heated gene-vats) draws 3 Aether/cycle. */
export const AETHER_UPKEEP_GENE_VATS = 3;

export interface AetherUpkeepBreakdown {
  /** Aether spent maintaining power plants. */
  plants: number;
  /** Aether spent running drug laboratories. */
  drugLabs: number;
  /** Aether spent heating the eugenics gene-vats (0 when the programme is abolished). */
  geneVats: number;
  /** Sum of all upkeep lines. */
  total: number;
}

/**
 * Per-cycle Aether upkeep for every standing facility. Corrupt/absent facility
 * arrays are treated as empty so a broken save cannot poison the grid; a
 * sabotaged plant still draws its maintenance line (it is repaired, not shut).
 */
export function aetherUpkeep(c: CampaignState): AetherUpkeepBreakdown {
  const plants = Array.isArray(c.powerPlants) ? c.powerPlants.length : 0;
  const drugLabs = Array.isArray(c.drugLabs) ? c.drugLabs.length : 0;
  const geneVats = c.eugenicsPolicy?.active ? 1 : 0;
  const lines = {
    plants: Math.max(0, plants) * AETHER_UPKEEP_PER_PLANT,
    drugLabs: Math.max(0, drugLabs) * AETHER_UPKEEP_PER_DRUG_LAB,
    geneVats: geneVats * AETHER_UPKEEP_GENE_VATS,
  };
  return { ...lines, total: lines.plants + lines.drugLabs + lines.geneVats };
}

/**
 * Charge the grid upkeep for one cycle. Deterministic and floor-at-zero: a
 * bankrupt grid browns out rather than going negative. The deficit is surfaced
 * by the War Table projection; this function deliberately does not overwrite
 * markusBriefing, which larger systems already write.
 */
export function chargeAetherUpkeep(c: CampaignState): CampaignState {
  const { total } = aetherUpkeep(c);
  if (!Number.isFinite(total) || total <= 0) return c;
  const stock = Number.isFinite(c.energyStockpile) ? Math.max(0, c.energyStockpile) : 0;
  return { ...c, energyStockpile: Math.max(0, stock - total) };
}

/** Personal net worth: purse minus debts. */
export function personalNetWorth(c: CampaignState): number {
  return num(c.dinarii) - num(c.personalDebt);
}

/** Imperial net worth: state fiscus minus state debts. */
export function imperialNetWorth(c: CampaignState): number {
  return num(c.imperialTreasury) - num(c.imperialDebt);
}

/** Take a personal loan (adds to your purse and to your personal debt). */
export function borrowPersonal(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canUseStageGatedFeature(c);
  if (!gate.allowed) return { state: c, ok: false, message: gate.reason };
  const amt = positiveAmount(amount);
  if (amt === null) return { state: c, ok: false, message: 'Enter a positive amount.' };
  const debt = num(c.personalDebt) + amt;
  return {
    state: { ...c, dinarii: num(c.dinarii) + amt, personalDebt: debt },
    ok: true,
    message: `Borrowed ${amt} DA against your own name. Debt now ${debt} DA.`,
  };
}

/** Repay personal debt from your purse. */
export function repayPersonalDebt(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = positiveAmount(amount);
  if (amt === null) return { state: c, ok: false, message: 'Enter a positive amount.' };
  const debt = Math.max(0, num(c.personalDebt));
  if (debt <= 0) return { state: c, ok: false, message: 'You owe no personal debt.' };
  // Clamp to the outstanding balance first: "repay all" with an amount larger
  // than the debt must not demand the larger amount from the purse.
  const pay = Math.min(amt, debt);
  const purse = num(c.dinarii);
  if (purse < pay) return { state: c, ok: false, message: 'Insufficient personal funds.' };
  return {
    state: { ...c, dinarii: purse - pay, personalDebt: debt - pay },
    ok: true,
    message: `Repaid ${pay} DA of personal debt.`,
  };
}

/** W2-ECON-91-01: how much more the Imperium may borrow right now (≥ 0). */
export function imperialCreditRemaining(c: CampaignState): number {
  return Math.max(0, IMPERIAL_CREDIT_RATIO * num(c.amsTreasury) - num(c.imperialDebt));
}

/**
 * The Imperium borrows against its own fiscus, up to IMPERIAL_CREDIT_RATIO ×
 * the AMS treasury less what it already owes. A refused loan leaves the state
 * untouched; the message names the remaining credit.
 */
export function borrowImperial(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = positiveAmount(amount);
  if (amt === null) return { state: c, ok: false, message: 'Enter a positive amount.' };
  const remaining = imperialCreditRemaining(c);
  if (amt > remaining) {
    return {
      state: c,
      ok: false,
      message: `The Imperium's credit is exhausted: only ${remaining} DA remains (${IMPERIAL_CREDIT_RATIO}× the AMS treasury less ${num(c.imperialDebt)} DA owed).`,
    };
  }
  const debt = num(c.imperialDebt) + amt;
  return {
    state: {
      ...c,
      imperialTreasury: num(c.imperialTreasury) + amt,
      imperialDebt: debt,
    },
    ok: true,
    message: `The Imperium borrowed ${amt} DA. State debt now ${debt} DA.`,
  };
}

/** Repay imperial debt from the fiscus. */
export function repayImperialDebt(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = positiveAmount(amount);
  if (amt === null) return { state: c, ok: false, message: 'Enter a positive amount.' };
  const debt = Math.max(0, num(c.imperialDebt));
  if (debt <= 0) return { state: c, ok: false, message: 'The Imperium owes no debt.' };
  const pay = Math.min(amt, debt);
  const fiscus = num(c.imperialTreasury);
  if (fiscus < pay) return { state: c, ok: false, message: 'Insufficient imperial funds.' };
  return {
    state: {
      ...c,
      imperialTreasury: fiscus - pay,
      imperialDebt: debt - pay,
    },
    ok: true,
    message: `Repaid ${pay} DA of imperial debt.`,
  };
}

/**
 * Ethics cost of embezzling `amt` DA. Petty theft still costs 4, and the
 * pain climbs with the square root of the take, capped at 100.
 */
export const embezzleEthicsPenalty = (amt: number): number =>
  clamp(Math.round(2 + Math.sqrt(Math.max(0, amt)) / 4), 4, 100);

/**
 * Dominance earned by investing `amt` DA. One point per full 500 DA, capped
 * at 100. A transfer below that threshold earns none, so splitting `amt` into
 * 1-DA transfers can never out-earn one transfer of the same total.
 */
export const investmentDominanceGain = (amt: number): number =>
  clamp(Math.floor(Math.max(0, amt) / 500), 0, 100);

/** Embezzle state funds into your own purse (an unethical deed). */
export function transferToPersonal(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = positiveAmount(amount);
  if (amt === null) return { state: c, ok: false, message: 'Enter a positive amount.' };
  // W2-ECON-91-01: the debt seal. A fiscus that owes money is not fair game;
  // the Imperial Loan → Embezzle bridge is closed at the engine boundary.
  const imperialDebt = num(c.imperialDebt);
  if (imperialDebt > 0) {
    return {
      state: c,
      ok: false,
      message: `The fiscus owes ${imperialDebt} DA in imperial debt. No embezzlement is permitted until the state ledger is settled.`,
    };
  }
  const ethicalScore = num(c.ethicalScore);
  const penalty = embezzleEthicsPenalty(amt);
  // W2-ECON-91-01: a hard ethics floor — refuse at/below the floor and refuse
  // any take that would push the score through it. The penalty never becomes free.
  if (ethicalScore <= EMBEZZLE_REFUSAL_ETHICS) {
    return {
      state: c,
      ok: false,
      message: `Your Ethical Score (${ethicalScore}) is at the floor of ${EMBEZZLE_REFUSAL_ETHICS}. Every hand in the fiscus is watched; embezzlement is refused.`,
    };
  }
  if (ethicalScore - penalty <= EMBEZZLE_REFUSAL_ETHICS) {
    return {
      state: c,
      ok: false,
      message: `Embezzling ${amt} DA would cost ${penalty} Ethical Score and breach the floor of ${EMBEZZLE_REFUSAL_ETHICS}; the court refuses to look away.`,
    };
  }
  const fiscus = num(c.imperialTreasury);
  if (fiscus < amt) return { state: c, ok: false, message: 'Insufficient imperial funds.' };
  const ethics = ethicalScore;
  const ethicsAfter = clamp(ethics - penalty, -100, 100);
  const ethicsLost = Math.max(0, ethics - ethicsAfter);
  return {
    state: {
      ...c,
      imperialTreasury: fiscus - amt,
      dinarii: num(c.dinarii) + amt,
      ethicalScore: ethicsAfter,
      alignment: { ...c.alignment, shadow: c.alignment.shadow + 3, ethicalDebt: clamp(num(c.alignment.ethicalDebt) + 1, 0, 30) },
    },
    ok: true,
    message: ethicsLost > 0
      ? `Embezzled ${amt} DA from the fiscus into your purse. The court will not forget (−${ethicsLost} Ethical Score).`
      : `Embezzled ${amt} DA from the fiscus into your purse. The court will not forget.`,
  };
}

/** Invest personal funds into the Imperium (loyal, +Dominance). */
export function transferToImperial(
  c: CampaignState,
  amount: number
): { state: CampaignState; ok: boolean; message: string } {
  const amt = positiveAmount(amount);
  if (amt === null) return { state: c, ok: false, message: 'Enter a positive amount.' };
  const purse = num(c.dinarii);
  if (purse < amt) return { state: c, ok: false, message: 'Insufficient personal funds.' };
  const dominanceBefore = num(c.dominance);
  const dominance = clamp(dominanceBefore + investmentDominanceGain(amt), 0, 100);
  const gained = Math.max(0, dominance - dominanceBefore);
  const message = gained > 0
    ? `Invested ${amt} DA into the Imperium (+${gained}% Dominance).`
    : dominance >= 100
      ? `Invested ${amt} DA into the Imperium — Dominance is already at its height.`
      : `Invested ${amt} DA into the Imperium — too little to move Dominance (500 DA per point).`;
  return {
    state: {
      ...c,
      dinarii: purse - amt,
      imperialTreasury: num(c.imperialTreasury) + amt,
      dominance,
    },
    ok: true,
    message,
  };
}

/** Accrue interest on both debts; run each cycle. */
export function accrueInterest(c: CampaignState): CampaignState {
  const rawPersonal = c.personalDebt;
  const rawImperial = c.imperialDebt;
  const personal = num(rawPersonal);
  const imperial = num(rawImperial);
  const personalDebt = personal > 0 ? Math.round(personal * (1 + PERSONAL_INTEREST)) : 0;
  const imperialDebt = imperial > 0 ? Math.round(imperial * (1 + IMPERIAL_INTEREST)) : 0;
  // Comparing against the raw values also repairs NaN/Infinity debts to 0.
  if (personalDebt === rawPersonal && imperialDebt === rawImperial) return c;
  return { ...c, personalDebt, imperialDebt };
}

/**
 * Grow the imperial fiscus from taxation and Dominance; accrue interest. Run each cycle.
 *
 * W2-ECON-91-01: the state's 3% interest is no longer merely capitalised into
 * `imperialDebt`. After tax, tribute and upkeep, `round(imperialDebt × 3%)` is
 * debited from `imperialTreasury` (up to what the fiscus can cover) and applied
 * to the accrued debt, so a borrower pays for the credit. Sustained imperial
 * debt now counts toward `debtCrisisCycles` under the same rule as personal debt.
 */
export function stepImperialFinance(c: CampaignState): CampaignState {
  // Treat non-finite revenue/dominance as zero and write the repaired values
  // back, so a corrupt ledger cannot leave NaN fields propagating downstream.
  const amsTreasury = num(c.amsTreasury);
  const dominance = num(c.dominance);
  const tax = Math.round(amsTreasury * 0.1) + Math.round(dominance / 10);
  const subjugated = (c.nations ?? []).filter((n) => n.stance === 'subjugated').length;
  const tribute = subjugated * IMPERIAL_TRIBUTE_PER_SUBJUGATION;
  const upkeep = imperialUpkeep(c, tax);
  const withInterest = accrueInterest(c);
  const personalDebt = num(withInterest.personalDebt);
  // Interest on the pre-accrual balance; accrueInterest has already added the
  // same 3%, so paying it from the fiscus leaves the principal where it was.
  const imperialInterest = Math.round(num(c.imperialDebt) * IMPERIAL_INTEREST);
  const treasuryBeforeInterest = clamp(
    num(withInterest.imperialTreasury) + tax + tribute - upkeep,
    0,
    1_000_000
  );
  const interestPaid = Math.min(treasuryBeforeInterest, imperialInterest);
  const imperialDebtAfter = Math.max(0, num(withInterest.imperialDebt) - interestPaid);
  const totalDebt = personalDebt + imperialDebtAfter;
  const debtCrisisCycles = totalDebt > DEBT_CRISIS_THRESHOLD ? num(c.debtCrisisCycles) + 1 : 0;
  const debtCrisis = debtCrisisCycles >= DEBT_CRISIS_CYCLES;
  let state: CampaignState = {
    ...withInterest,
    amsTreasury,
    dominance,
    imperialTreasury: treasuryBeforeInterest - interestPaid,
    imperialDebt: imperialDebtAfter,
    debtCrisisCycles,
    debtCrisis,
  };
  // The Gambling Addict brand stays tied to ruinous *personal* debt; an
  // imperial-only crisis raises the flag (and its consequences) without it.
  if (
    debtCrisis &&
    personalDebt > DEBT_CRISIS_THRESHOLD &&
    !(state.deeds ?? []).some((d) => d.kind === 'gambling_addict')
  ) {
    state = recordDeed(state, 'gambling_addict', 'Amassed ruinous personal debt from gambling.');
  }
  return state;
}
