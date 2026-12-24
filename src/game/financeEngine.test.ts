// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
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
  aetherUpkeep,
  chargeAetherUpkeep,
  AETHER_UPKEEP_PER_PLANT,
  AETHER_UPKEEP_PER_DRUG_LAB,
  AETHER_UPKEEP_GENE_VATS,
  censusTributum,
  CENSUS_CAPITIS,
  CENSUS_TRIBUTUM_RATE,
  personalUpkeep,
  chargePersonalUpkeep,
  HOUSEHOLD_UPKEEP_PER_CYCLE,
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['personal and imperial funds are distinct and net-worth tracked', () => {
  const state: CampaignState = createInitialCampaign(PROFILE);
  assert.equal(state.personalDebt, 0);
  assert.ok(state.imperialTreasury > 0, 'imperial fiscus is seeded');
  assert.equal(state.imperialDebt, 0);
  assert.equal(personalNetWorth(state), state.dinarii);
  assert.equal(imperialNetWorth(state), state.imperialTreasury);
}],
  ['borrow and repay personal debt against your own purse', () => {
  let state: CampaignState = vettedCampaign();
  const purseBefore = state.dinarii;

  state = borrowPersonal(state, 500).state;
  assert.equal(state.dinarii, purseBefore + 500);
  assert.equal(state.personalDebt, 500);
  assert.equal(personalNetWorth(state), purseBefore, 'net worth unchanged by borrowing');

  state = repayPersonalDebt(state, 500).state;
  assert.equal(state.personalDebt, 0);
  assert.equal(state.dinarii, purseBefore);
}],
  ['the imperium borrows, repays, and can be embezzled from or invested into', () => {
  let state: CampaignState = vettedCampaign();
  const fiscus = state.imperialTreasury;

  state = borrowImperial(state, 1000).state;
  assert.equal(state.imperialTreasury, fiscus + 1000);
  assert.equal(state.imperialDebt, 1000);

  // W2-ECON-91-01: while imperial debt is outstanding, embezzlement is refused
  // (the debt seal) — the old expectation that this call succeeded was the leak.
  const blocked = transferToPersonal(state, 500);
  assert.equal(blocked.ok, false, 'the debt seal refuses embezzlement while the fiscus owes money');
  assert.equal(blocked.state, state, 'the refused embezzlement leaves the state untouched');

  // Repay the loan first; only then is the fiscus open to theft again.
  state = repayImperialDebt(state, 1000).state;
  assert.equal(state.imperialDebt, 0);
  assert.equal(state.imperialTreasury, fiscus);

  // Embezzle 500: fiscus down, purse up, ethics down.
  const ethicsBefore = state.ethicalScore;
  const purseBefore = state.dinarii;
  state = transferToPersonal(state, 500).state;
  assert.equal(state.imperialTreasury, fiscus - 500);
  assert.equal(state.dinarii, purseBefore + 500);
  assert.ok(state.ethicalScore < ethicsBefore, 'embezzlement stains the soul');

  // Invest 500 back.
  const domBefore = state.dominance;
  state = transferToImperial(state, 500).state;
  assert.equal(state.dinarii, purseBefore);
  assert.equal(state.imperialTreasury, fiscus);
  assert.ok(state.dominance > domBefore, 'investment raises dominance');

  // Borrow again (repayment lifted the seal), then settle the ledger.
  state = borrowImperial(state, 1000).state;
  state = repayImperialDebt(state, 1000).state;
  assert.equal(state.imperialDebt, 0);
}],
  ['interest accrues on debts and the fiscus grows each cycle', () => {
  let state: CampaignState = vettedCampaign();
  state = borrowPersonal(state, 1000).state;
  state = borrowImperial(state, 1000).state;

  const withInterest = accrueInterest(state);
  assert.ok(withInterest.personalDebt > 1000, 'personal interest accrues');
  assert.ok(withInterest.imperialDebt > 1000, 'imperial interest accrues');

  // W2-ECON-91-01: with imperial debt outstanding the fiscus now pays the 3%
  // interest (30 DA on 1,000) instead of the debt merely capitalising it. The
  // old expectation ('fiscus grows from tax + dominance') held only while the
  // interest was never debited; the debt-free step still grows.
  const fiscusBefore = state.imperialTreasury;
  const stepped = stepImperialFinance(state);
  const debtFree = stepImperialFinance({ ...state, imperialDebt: 0 });
  assert.ok(debtFree.imperialTreasury > fiscusBefore, 'fiscus grows from tax + dominance when debt-free');
  assert.equal(
    stepped.imperialTreasury,
    debtFree.imperialTreasury - 30,
    'the fiscus pays round(1000 × 3%) = 30 DA interest, ending 30 DA below the debt-free baseline (W2-ECON-91-01)'
  );
  assert.equal(stepped.imperialDebt, 1000, 'the paid interest is applied to the accrued debt, leaving the principal at 1,000');
}],
  ['non-finite loan and transfer amounts are refused without touching a ledger', () => {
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
}],
  ['embezzle ethics and investment dominance scale with the amount', () => {
  const base: CampaignState = {
    ...vettedCampaign(),
    imperialTreasury: 20_000,
    dinarii: 20_000,
    ethicalScore: 50,
    dominance: 10,
  };

  const small = transferToPersonal(base, 500);
  const large = transferToPersonal(base, 5000);
  assert.equal(small.ok, true);
  assert.equal(large.ok, true);
  assert.ok(
    large.state.ethicalScore <= small.state.ethicalScore - 4,
    '5000 DA embezzlement must cost at least 4 more ethics than 500 DA'
  );
  assert.ok(small.state.ethicalScore < base.ethicalScore, 'petty embezzlement still stings');
  assert.match(small.message, /−\d+ Ethical Score/, 'the message names the ethics actually lost');
  assert.match(large.message, /−\d+ Ethical Score/);

  // Splitting an amount must not beat one transfer: 100 × 1 DA → same as 100 DA.
  const once = transferToImperial(base, 100);
  let drip = base;
  for (let i = 0; i < 100; i++) {
    const step = transferToImperial(drip, 1);
    assert.equal(step.ok, true);
    drip = step.state;
  }
  assert.equal(drip.dominance, once.state.dominance);
  assert.equal(once.state.dominance, base.dominance, '100 DA does not move Dominance');

  const invest = transferToImperial(base, 5000);
  assert.equal(invest.state.dominance, base.dominance + 10);
  assert.match(invest.message, /\+10% Dominance/, 'the message names the real dominance gain');
  assert.doesNotMatch(once.message, /\+1% Dominance/);
}],
  ['transfer refusals (non-positive, over-fiscus, over-purse) leave the state untouched', () => {
  const base: CampaignState = {
    ...vettedCampaign(),
    imperialTreasury: 100,
    dinarii: 100,
    ethicalScore: 40,
    dominance: 20,
  };
  for (const bad of [0, -1, -500, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const embezzled = transferToPersonal(base, bad);
    assert.equal(embezzled.ok, false, `embezzle ${bad} refused`);
    assert.equal(embezzled.state, base, `embezzle ${bad} leaves the state untouched`);
    const invested = transferToImperial(base, bad);
    assert.equal(invested.ok, false, `invest ${bad} refused`);
    assert.equal(invested.state, base, `invest ${bad} leaves the state untouched`);
  }
  const overFiscus = transferToPersonal(base, 101);
  assert.equal(overFiscus.ok, false, 'amount above the fiscus is refused');
  assert.equal(overFiscus.state, base);
  const overPurse = transferToImperial(base, 101);
  assert.equal(overPurse.ok, false, 'amount above the purse is refused');
  assert.equal(overPurse.state, base);
}],
  ['non-finite repayments are refused without touching either ledger', () => {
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
}],
  ['repayments clamp to the outstanding balance and refuse a settled debt', () => {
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
}],
  ['non-finite finance fields are repaired rather than propagated', () => {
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
}],
  ['aether grid upkeep bills every standing facility per cycle', () => {
  const base = createInitialCampaign(PROFILE);
  assert.deepEqual(
    aetherUpkeep(base),
    { plants: 0, drugLabs: 0, geneVats: 0, total: 0 },
    'a fresh campaign has no grid draw'
  );

  const plant: CampaignState = {
    ...base,
    powerPlants: [{ id: 'p1', name: 'Aether Coil', tier: 1, output: 40, builtCycle: 0 }],
  };
  assert.equal(aetherUpkeep(plant).total, AETHER_UPKEEP_PER_PLANT);

  const sabotagedPlant: CampaignState = {
    ...plant,
    powerPlants: [{ ...plant.powerPlants[0], sabotaged: true }],
  };
  assert.equal(
    aetherUpkeep(sabotagedPlant).total,
    AETHER_UPKEEP_PER_PLANT,
    'a sabotaged plant still draws maintenance until repaired'
  );

  const lab: CampaignState = {
    ...base,
    drugLabs: [
      {
        id: 'lab1',
        name: 'Nocturne Still',
        level: 1,
        capacity: 2,
        assignedSlaveIds: [],
        assignedHeirIds: [],
        produces: 'soma',
        purity: 80,
      },
    ],
  };
  assert.equal(aetherUpkeep(lab).total, AETHER_UPKEEP_PER_DRUG_LAB);

  const geneVats: CampaignState = {
    ...base,
    eugenicsPolicy: { ...base.eugenicsPolicy, active: true },
  };
  assert.equal(aetherUpkeep(geneVats).total, AETHER_UPKEEP_GENE_VATS);

  const all: CampaignState = {
    ...base,
    powerPlants: plant.powerPlants,
    drugLabs: lab.drugLabs,
    eugenicsPolicy: geneVats.eugenicsPolicy,
  };
  const breakdown = aetherUpkeep(all);
  assert.equal(breakdown.total, AETHER_UPKEEP_PER_PLANT + AETHER_UPKEEP_PER_DRUG_LAB + AETHER_UPKEEP_GENE_VATS);
  assert.equal(breakdown.total, breakdown.plants + breakdown.drugLabs + breakdown.geneVats);
}],
  ['aether upkeep is deterministic, floor-at-zero and never mutates its input', () => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = {
    ...base,
    energyStockpile: 5,
    powerPlants: [{ id: 'p1', name: 'Aether Coil', tier: 1, output: 40, builtCycle: 0 }],
    drugLabs: [
      {
        id: 'lab1',
        name: 'Nocturne Still',
        level: 1,
        capacity: 2,
        assignedSlaveIds: [],
        assignedHeirIds: [],
        produces: 'soma',
        purity: 80,
      },
    ],
  };
  const first = chargeAetherUpkeep(state);
  const second = chargeAetherUpkeep(state);
  assert.equal(first.energyStockpile, 2, '5 stock − 1 plant − 2 lab = 2');
  assert.deepEqual(first.energyStockpile, second.energyStockpile, 'deterministic');
  assert.equal(state.energyStockpile, 5, 'source state is untouched');

  const broked: CampaignState = { ...state, energyStockpile: 1 };
  assert.equal(chargeAetherUpkeep(broked).energyStockpile, 0, 'brownout floors at zero, never negative');

  const idle: CampaignState = { ...base, energyStockpile: 40 };
  assert.equal(chargeAetherUpkeep(idle), idle, 'no facilities is a same-state no-op');
}],
  ['corrupt facility data cannot poison the aether upkeep ledger', () => {
  const base = createInitialCampaign(PROFILE);
  const corrupt = {
    ...base,
    energyStockpile: Number.NaN,
    powerPlants: 'not-an-array',
    drugLabs: 7,
    eugenicsPolicy: { ...base.eugenicsPolicy, active: true },
  } as unknown as CampaignState;
  const breakdown = aetherUpkeep(corrupt);
  assert.ok(Number.isFinite(breakdown.total));
  assert.equal(breakdown.plants, 0);
  assert.equal(breakdown.drugLabs, 0);
  assert.equal(breakdown.total, AETHER_UPKEEP_GENE_VATS);
  assert.equal(chargeAetherUpkeep(corrupt).energyStockpile, 0, 'NaN reserve is repaired by the charge');
}],
  ['T6/T11 censusTributum: 5 % of the declared valuation, uncapped, 15 DA capitis poll', () => {
  assert.equal(CENSUS_TRIBUTUM_RATE, 0.05);
  assert.equal(CENSUS_CAPITIS, 15);
  assert.equal(censusTributum(100, 0), 15, 'class 0 pays the poll, not 5 %');
  assert.equal(censusTributum(300, 0), 15);
  assert.equal(censusTributum(450, 1), 23);
  assert.equal(censusTributum(2964, 3), 148);
  assert.equal(censusTributum(8000, 5), 400);
  assert.equal(censusTributum(10_000, 5), 500, 'no 350 DA cap');
  assert.equal(censusTributum(0, 3), 0);
  assert.equal(censusTributum(Number.NaN, 3), 0, 'corrupt input bills nothing');
}],
  ['T11 the census never touches stepImperialFinance or the documented revenue formula', () => {
  const plain = vettedCampaign();
  const withCensus: CampaignState = {
    ...plain,
    census: {
      lastCensusCycle: 5,
      censusClass: 5,
      peakClass: 5,
      declaredWealth: 9000,
      assessedWealth: 9000,
      heat: 80,
    },
  };
  const { census: _a, ...plainFinance } = stepImperialFinance(plain);
  const { census: _b, ...censusFinance } = stepImperialFinance(withCensus);
  assert.deepEqual(censusFinance, plainFinance, 'the census is not an input to the fiscal step');
  assert.equal(stepImperialFinance(plain).imperialTreasury, stepImperialFinance(withCensus).imperialTreasury);
  assert.equal(stepImperialFinance(plain).dinarii, stepImperialFinance(withCensus).dinarii);
}],
  ['W2-ECON-98-01 personalUpkeep is a deterministic flat 300 DA integer for every campaign', () => {
  const seed = createInitialCampaign(PROFILE);
  assert.equal(HOUSEHOLD_UPKEEP_PER_CYCLE, 300);
  assert.equal(personalUpkeep(seed), 300);
  assert.ok(personalUpkeep(seed) > 0, 'the court is not free to hold');
  assert.ok(Number.isInteger(personalUpkeep(seed)), 'whole DA, never a fraction');
  assert.ok(Number.isFinite(personalUpkeep(seed)));
  const rich: CampaignState = { ...seed, dinarii: 100_000, dominance: 100, imperialTreasury: 50_000 };
  assert.equal(personalUpkeep(rich), 300, 'flat: rank, Dominance and purse do not change the bill');
  assert.equal(personalUpkeep(seed), personalUpkeep(seed), 'deterministic');
  assert.equal(seed.dinarii, 460, 'seed starting purse untouched');
}],
  ['W2-ECON-98-01 advanceGlobalCycle applies one household charge (dinarii 100_000 → 100_068)', () => {
  const seed = createInitialCampaign(PROFILE);
  const big: CampaignState = { ...seed, dinarii: 100_000 };
  const upkeep = personalUpkeep(big);
  assert.ok(upkeep > 0);
  assert.equal(big.dinarii - chargePersonalUpkeep(big).dinarii, upkeep, 'deduction alone lowers dinarii by exactly personalUpkeep');

  const after = advanceGlobalCycle(big);
  // The untouched seed's gross idle inflow is 368 DA (460 → 828 before this
  // wave); the settlement hands that over and the household takes 300 once.
  assert.equal(after.dinarii, 100_068, '100,000 + 368 − 300 = 100,068');
  assert.equal(100_000 + 368 - after.dinarii, upkeep, 'the settlement is lowered by exactly the 300 DA charge');
  assert.ok(after.dinarii <= 100_000 + 368 - upkeep, 'the charge is applied by the cycle, not just computed');
  const richer = advanceGlobalCycle({ ...seed, dinarii: 100_000 + upkeep });
  assert.equal(richer.dinarii, after.dinarii + upkeep, 'exactly one 300 DA charge per cycle, not two');
}],
  ['W2-ECON-98-01 40 and 60 idle cycles: upkeep halves the faucet without ever going broke', () => {
  let state = createInitialCampaign(PROFILE);
  assert.equal(state.dinarii, 460, 'seed starting purse untouched');
  let min = state.dinarii;
  let at40 = 0;
  let at60 = 0;
  for (let i = 1; i <= 60; i++) {
    state = advanceGlobalCycle(state);
    assert.ok(state.dinarii >= 300, `dinarii ${state.dinarii} stays ≥ 300 at cycle ${state.cycle}`);
    assert.ok(Number.isFinite(state.dinarii), 'purse stays finite');
    min = Math.min(min, state.dinarii);
    if (i === 40) at40 = state.dinarii;
    if (i === 60) at60 = state.dinarii;
  }
  assert.equal(at40, 8126, 'exact idle purse after 40 cycles with the 300 DA flat charge');
  assert.ok(at40 - 460 <= 9833, '40-cycle idle gain ≤ 9,833 (at most half of the old +19,666 faucet)');
  assert.equal(at60, 11388, 'exact idle purse after 60 cycles');
  assert.ok(min >= 300, 'never goes broke');
}],
  ['W2-ECON-98-01 household upkeep floors at zero for broke and corrupt purses', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(chargePersonalUpkeep({ ...base, dinarii: 0 }).dinarii, 0, '0 DA purse stays 0');
  assert.equal(chargePersonalUpkeep({ ...base, dinarii: 50 }).dinarii, 0, '50 DA purse floors at 0');
  assert.equal(chargePersonalUpkeep({ ...base, dinarii: -200 }).dinarii, 0, 'negative purse is repaired to 0');
  assert.equal(chargePersonalUpkeep({ ...base, dinarii: Number.NaN }).dinarii, 0, 'NaN purse is repaired to 0');
  assert.equal(chargePersonalUpkeep({ ...base, dinarii: Number.POSITIVE_INFINITY }).dinarii, 0);
  assert.equal(chargePersonalUpkeep({ ...base, dinarii: Number.NEGATIVE_INFINITY }).dinarii, 0);

  const broke: CampaignState = { ...base, dinarii: 0, personalDebt: 400, imperialDebt: 1000 };
  const chargedBroke = chargePersonalUpkeep(broke);
  assert.equal(chargedBroke, broke, 'a zero purse is a no-op: no debt is created');
  assert.equal(chargedBroke.personalDebt, 400);
  assert.equal(chargedBroke.imperialDebt, 1000);

  for (const purse of [0, 50, -200, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const state: CampaignState = { ...base, dinarii: purse, personalDebt: 0, imperialDebt: 0 };
    const swept = advanceGlobalCycle(state);
    assert.ok(
      Number.isFinite(swept.dinarii) && swept.dinarii >= 0,
      `one cycle on dinarii ${purse} leaves a finite non-negative purse (got ${swept.dinarii})`
    );
    assert.equal(swept.personalDebt, 0, `dinarii ${purse}: no personal debt created`);
    assert.equal(swept.imperialDebt, 0, `dinarii ${purse}: no imperial debt created`);
  }
}],
  ['W2-ECON-98-01 the deduction alone leaves fiscus, AMS, dominance, polityTick and debts untouched', () => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = { ...base, dinarii: 100_000, personalDebt: 120, imperialDebt: 340 };
  const after = chargePersonalUpkeep(state);
  assert.equal(after.dinarii, 100_000 - personalUpkeep(state));
  for (const key of ['imperialTreasury', 'amsTreasury', 'dominance', 'polityTick', 'personalDebt', 'imperialDebt', 'ethicalScore', 'cycle'] as const) {
    assert.equal(after[key], state[key], `${key} unchanged by the deduction alone`);
  }
  const { dinarii: _before, ...restBefore } = state;
  const { dinarii: _after, ...restAfter } = after;
  assert.deepEqual(restAfter, restBefore, 'no field other than dinarii is written by the charge');
}],
];















test('financeEngine.test.ts — 20 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'financeEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
