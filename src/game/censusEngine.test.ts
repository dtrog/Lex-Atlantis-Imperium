// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
  applyCensusDeclaration,
  assessCensusWealth,
  CENSUS_AUDIT_THRESHOLD,
  CENSUS_CLASS_THRESHOLDS,
  CENSUS_INTERVAL_CYCLES,
  CENSUS_OFFICE_MIN_CLASS,
  censusClassFor,
  censusClassLabel,
  censusDocket,
  censusDue,
  censusOfficeShortfall,
  censusTierWord,
  nextCensusCycle,
  stepCensus,
} from './censusEngine';
import { censusTributum, transferToImperial, transferToPersonal } from './financeEngine';
import { deriveProgressionStage } from './progressionGuide';
import { normalizeCampaign } from './saveSystem';
import { createInitialCampaign } from './strategyEngine';
import type {
  BeastCompanion,
  CampaignState,
  CensusRecord,
  CharacterStats,
  PowerPlant,
  Slave,
  TradeRoute,
} from './types';

const PROFILE = {
  name: 'Valeria Corvus',
  gender: 'female' as const,
  roleId: 'inquisitor' as const,
  companionId: 'sentinel' as const,
  sigilId: 'eclipse' as const,
  traitIds: ['shadow_fingered' as const, 'ruthless_machiavellian' as const],
};

const NEUTRAL_STATS: CharacterStats = {
  might: 6,
  agility: 6,
  intellect: 6,
  charisma: 6,
  cunning: 6,
  resilience: 6,
};

/** A vetted citizen with a legitimate Trial of Spirit record (survives normalize). */
function vettedCampaign(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const inquiryIds = (base.vetting.inquiries ?? []).map((inquiry) => inquiry.id);
  return {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: inquiryIds,
    },
    cycle: 5,
    ...overrides,
  };
}

function slave(id: string, workRate: number, health: number): Slave {
  return {
    id,
    name: `Slave ${id}`,
    gender: 'male',
    origin: 'Raid',
    capturedCycle: 1,
    stats: { ...NEUTRAL_STATS },
    working: true,
    health,
    workRate,
    rations: 'full',
  };
}

function beast(id: string): BeastCompanion {
  return {
    id,
    name: `Beast ${id}`,
    species: 'Lupus',
    origin: 'Pet',
    summary: 'A tamed wolf.',
    costDinarii: 200,
    tamed: true,
    loyalty: 50,
    stats: { maxHp: 10, attack: 5, armor: 2, moveRange: 2 },
    abilityId: 'rend',
  };
}

function plant(id: string): PowerPlant {
  return { id, name: `Plant ${id}`, tier: 1, output: 10, builtCycle: 1 };
}

function route(id: string, active: boolean): TradeRoute {
  return {
    id,
    fromNationId: 'europa',
    toNationId: 'north_atlantic',
    resource: 'promethium',
    grossYield: 100,
    semanticTax: 5,
    netYield: 95,
    active,
  };
}

/**
 * The contract's worked example (t1 §2.5): purse 1,450; slaves appraised
 * 87 + 72 + 95 + 60; two plants; one beast; two active routes (plus one severed
 * route that must not count) → assessed 2,964.
 */
function workedExample(overrides: Partial<CampaignState> = {}): CampaignState {
  return vettedCampaign({
    dinarii: 1450,
    personalDebt: 0,
    slaves: [slave('s1', 43, 88), slave('s2', 20, 40), slave('s3', 75, 100), slave('s4', 0, 0)],
    powerPlants: [plant('p1'), plant('p2')],
    pets: [beast('b1')],
    tradeRoutes: [route('r1', true), route('r2', true), route('r3', false)],
    ...overrides,
  });
}

/** A census record for fixtures that need a prior lustrum. */
function priorCensus(overrides: Partial<CensusRecord> = {}): CensusRecord {
  return {
    lastCensusCycle: 5,
    censusClass: 3,
    peakClass: 3,
    declaredWealth: 2964,
    assessedWealth: 2964,
    heat: 0,
    ...overrides,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['T1 cadence: the docket opens at cycle 5, closes on declaration, and reopens at 10', () => {
  assert.equal(CENSUS_INTERVAL_CYCLES, 5);
  assert.equal(censusDue(vettedCampaign({ cycle: 4 })), false);
  assert.equal(nextCensusCycle(vettedCampaign({ cycle: 4 })), 5);

  const open = workedExample();
  assert.equal(censusDue(open), true, 'first lustrum opens at cycle 5');
  assert.equal(censusDue({ ...open, vetting: { ...open.vetting, completed: false } }), false);

  const closed = applyCensusDeclaration(open, 'honest').state;
  assert.equal(closed.census?.lastCensusCycle, 5);
  assert.equal(censusDue(closed), false, 'the docket is closed for the rest of the cycle');
  assert.equal(censusDue({ ...closed, cycle: 9 }), false);
  assert.equal(censusDue({ ...closed, cycle: 10 }), true);

  // Silence is an honest declaration: the advance that leaves cycle 5 closes it.
  const leftOpen = stepCensus({ ...open, cycle: 6 });
  assert.equal(leftOpen.census?.lastCensusCycle, 5, 'the scheduled cycle is stamped, not the current one');
  assert.equal(leftOpen.census?.censusClass, 3);
  assert.equal(leftOpen.census?.declaredWealth, 2964);
  assert.equal(leftOpen.dinarii, 1450 - 148, 'the honest tributum is charged from the purse');
  assert.equal(censusDue(leftOpen), false);
}],
  ['T2 assessment: the Chancery reads the household, not the state', () => {
  assert.equal(assessCensusWealth(workedExample()), 2964);

  const richState = workedExample({ imperialTreasury: 999_999, dominance: 100 });
  assert.equal(assessCensusWealth(richState), 2964, 'the fiscus and Dominance are not wealth');

  const corrupt = {
    ...workedExample(),
    slaves: [
      slave('nan', Number.NaN, Number.NaN),
      null,
    ] as unknown as Slave[],
    pets: undefined,
    dinarii: Number.NaN,
  } as unknown as CampaignState;
  const assessed = assessCensusWealth(corrupt);
  assert.ok(Number.isFinite(assessed), 'a corrupt slave cannot poison the sum');
  assert.ok(assessed >= 0);

  const broke = workedExample({ dinarii: -900, personalDebt: 400, slaves: [], powerPlants: [], pets: [], tradeRoutes: [] });
  assert.equal(assessCensusWealth(broke), 0, 'a negative net worth is assessed at zero, never below');
}],
  ['T3 honest close: one bill on the worked example, paid into the fiscus', () => {
  const start = workedExample();
  const fiscus = start.imperialTreasury;
  const res = applyCensusDeclaration(start, 'honest');
  assert.equal(res.ok, true);
  assert.equal(res.state.dinarii, 1450 - 148);
  assert.equal(res.state.imperialTreasury, fiscus + 148);
  assert.equal(res.state.census?.censusClass, 3);
  assert.equal(res.state.census?.assessedWealth, 2964);
  assert.equal(res.state.census?.declaredWealth, 2964);
  assert.equal(res.state.census?.heat, 0);
  assert.equal(res.state.dominance, start.dominance + 2, 'a first class-3 record grants the dignity once');
  assert.match(res.message, /2,?964|2964/);
  assert.match(res.message, /classis tertia/);
  assert.match(res.message, /148 DA/);
}],
  ['T4 low close: a smaller bill, a lower class, and the censor notices', () => {
  const start = workedExample();
  const res = applyCensusDeclaration(start, 'low');
  assert.equal(res.state.census?.declaredWealth, 1778); // round(0.6 × 2964)
  assert.equal(res.state.census?.censusClass, 2);
  assert.equal(res.state.dinarii, 1450 - 89); // 5 % of 1778
  assert.equal(res.state.census?.heat, 40);
  assert.equal(censusTierWord(res.state.census?.heat ?? 0), 'noted');
}],
  ['T5 high close: buys class and dignity, bills the larger sum, and never caps', () => {
  const start = workedExample();
  const res = applyCensusDeclaration(start, 'high');
  assert.equal(res.state.census?.declaredWealth, 4446); // round(1.5 × 2964)
  assert.equal(res.state.census?.censusClass, 4);
  assert.equal(res.state.dinarii, 1450 - 222);
  assert.equal(res.state.census?.heat, 17);
  assert.equal(res.state.dominance, start.dominance + 2, 'first peak class grants +2');

  // A second high filing at the same class grants no second dignity.
  const second = applyCensusDeclaration(
    { ...res.state, cycle: 10, census: { ...res.state.census!, heat: 0 } },
    'high'
  );
  assert.equal(second.state.census?.censusClass, 4);
  assert.equal(second.state.dominance, res.state.dominance, 'the peak class was already reached');

  // Uncapped: 5 % of 10,000 is 500, not a 350 cap.
  assert.equal(censusTributum(10_000, 5), 500);
  assert.deepEqual(CENSUS_CLASS_THRESHOLDS, [400, 1000, 2000, 4000, 8000]);
}],
  ['T6 class 0 poll: the poorest cannot lie their way to a discount', () => {
  const poor = vettedCampaign({ dinarii: 300, personalDebt: 0, slaves: [], powerPlants: [], pets: [], tradeRoutes: [] });
  const honest = applyCensusDeclaration(poor, 'honest').state;
  assert.equal(honest.census?.censusClass, 0);
  assert.equal(assessCensusWealth(poor), 300);
  assert.equal(censusTributum(300, 0), 15);

  const low = applyCensusDeclaration(poor, 'low').state;
  assert.equal(low.census?.declaredWealth, 180);
  assert.equal(low.census?.censusClass, 0);
  assert.equal(low.dinarii, 300 - 15, 'the capitis poll is 15 whatever was declared');

  const high = applyCensusDeclaration(poor, 'high').state;
  assert.equal(high.census?.declaredWealth, 450);
  assert.equal(high.census?.censusClass, 1);
  assert.equal(high.dinarii, 300 - 23);
}],
  ['T7 audit, one cycle later: two lies are fatal, never immediate and never twice', () => {
  const first = applyCensusDeclaration(workedExample(), 'low').state;
  assert.equal(first.census?.heat, 40);
  const afterFirst = stepCensus({ ...first, cycle: 6 });
  assert.equal(afterFirst.census?.heat, 40, 'one lie is survivable; the ledger is not yet doubtful');

  const second = applyCensusDeclaration({ ...afterFirst, cycle: 10 }, 'low').state;
  assert.equal(second.census?.heat, 70, 'the decade decays 10 and the second lie adds 40');

  // The declaration cycle is never audited, even above the threshold.
  const sameCycle = stepCensus(second);
  assert.equal(sameCycle.census?.heat, 70);
  assert.equal(sameCycle.census?.censusClass, 2);
  assert.equal(
    sameCycle.polityChronicle.filter((entry) => entry.headline.startsWith('Audit of the Lustrum')).length,
    0
  );

  const suspicionBefore = second.imperialSuspicion;
  const audited = stepCensus({ ...second, cycle: 11 });
  assert.equal(audited.census?.heat, 0, 'the ledger is settled');
  assert.equal(audited.census?.censusClass, 1, 'one class struck');
  assert.equal(audited.imperialSuspicion, Math.min(100, suspicionBefore + 8));
  assert.equal(audited.dinarii, second.dinarii - 200, 'fine = min(200, round(0.5 × 1186))');
  assert.equal(
    audited.polityChronicle.filter((entry) => entry.headline.startsWith('Audit of the Lustrum')).length,
    1,
    'exactly one audit entry'
  );
  assert.ok(audited.culturaeEntries.some((entry) => entry.category === 'Exemplum Infamiae'));

  // Two advances later nothing audits the same census again.
  const later = stepCensus({ ...audited, cycle: 12 });
  assert.equal(
    later.polityChronicle.filter((entry) => entry.headline.startsWith('Audit of the Lustrum')).length,
    1
  );
  assert.equal(later.imperialSuspicion, audited.imperialSuspicion);
}],
  ['T8 the audit vacates the seat, never the stage', () => {
  const start = workedExample({
    cycle: 6,
    currentOfficeId: 'custos_umbrae',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent', 'legifer', 'custos_umbrae'],
    census: priorCensus({
      censusClass: 3,
      peakClass: 3,
      declaredWealth: 1778,
      assessedWealth: 2964,
      heat: 70,
    }),
  });
  const stageBefore = deriveProgressionStage(start);

  const audited = stepCensus(start);
  assert.equal(audited.census?.censusClass, 2);
  assert.equal(audited.currentOfficeId, 'civis', 'the rank-6 seat needs classis tertia and is vacated');
  assert.deepEqual(audited.unlockedOfficeIds, start.unlockedOfficeIds, 'offices once held stay earned');
  assert.equal(audited.progressionStage, start.progressionStage);
  assert.equal(deriveProgressionStage(audited), stageBefore, 'the derived stage is identical');

  // A save round-trip must not regress the stage either.
  const reloaded = normalizeCampaign(JSON.parse(JSON.stringify(audited)) as CampaignState);
  assert.equal(deriveProgressionStage(reloaded), stageBefore);
  assert.deepEqual(reloaded.unlockedOfficeIds, start.unlockedOfficeIds);
  assert.equal(reloaded.currentOfficeId, 'civis');
}],
  ['T12 conservation: the tributum is a transfer, and only pride creates debt', () => {
  const start = workedExample();
  const before = start.dinarii + start.imperialTreasury + start.personalDebt;
  const honest = applyCensusDeclaration(start, 'honest').state;
  assert.equal(honest.dinarii + honest.imperialTreasury + honest.personalDebt, before);

  const poorPurse = workedExample({ dinarii: 100 });
  const proud = applyCensusDeclaration(poorPurse, 'high').state;
  const assessed = assessCensusWealth(poorPurse);
  const declared = Math.round(assessed * 1.5);
  const tributum = censusTributum(declared, censusClassFor(declared));
  const paid = Math.min(100, tributum);
  assert.equal(proud.dinarii, 100 - paid);
  assert.equal(proud.imperialTreasury, poorPurse.imperialTreasury + paid);
  assert.equal(proud.personalDebt, tributum - paid, 'the unpaid remainder is personal debt');
  assert.equal(
    proud.dinarii + proud.imperialTreasury + proud.personalDebt,
    poorPurse.dinarii + poorPurse.imperialTreasury + poorPurse.personalDebt + (tributum - paid)
  );

  const emptyPurse = workedExample({ dinarii: 0 });
  const floored = applyCensusDeclaration(emptyPurse, 'honest').state;
  assert.equal(floored.dinarii, 0, 'the levy never makes the purse negative');
  assert.equal(floored.personalDebt, 0, 'an honest filing is waived, never borrowed');
}],
  ['T13 emergence: the assessor sees embezzlement and patriotic investment', () => {
  const start = workedExample();
  const assessed = assessCensusWealth(start);
  const embezzled = transferToPersonal(start, 500);
  assert.equal(embezzled.ok, true);
  assert.equal(assessCensusWealth(embezzled.state), assessed + 500);

  const invested = transferToImperial(start, 500);
  assert.equal(invested.ok, true);
  assert.equal(assessCensusWealth(invested.state), assessed - 500);
}],
  ['T14 determinism: two identical campaigns produce identical censuses and audits', () => {
  const run = () => {
    const first = applyCensusDeclaration(workedExample(), 'low').state;
    const second = applyCensusDeclaration({ ...first, cycle: 10 }, 'low').state;
    return stepCensus({ ...second, cycle: 11 });
  };
  const a = run();
  const b = run();
  assert.deepEqual(a.census, b.census);
  assert.equal(a.dinarii, b.dinarii);
  assert.equal(a.imperialTreasury, b.imperialTreasury);
  assert.equal(a.imperialSuspicion, b.imperialSuspicion);
  assert.equal(a.census?.censusClass, b.census?.censusClass);

  const source = readFileSync(join(process.cwd(), 'src/game/censusEngine.ts'), 'utf8');
  assert.doesNotMatch(source, /Math\.random/);
  assert.doesNotMatch(source, /Date\.now/);
}],
  ['the docket previews all three declarations before the choice', () => {
  const docket = censusDocket(workedExample());
  assert.equal(docket.due, true);
  assert.equal(docket.assessedWealth, 2964);
  assert.equal(docket.currentClass, null);
  assert.equal(docket.currentTierWord, 'quiet');
  assert.deepEqual(
    docket.options.map((option) => [option.choice, option.declaredWealth, option.censusClass, option.tributum, option.heatAfter]),
    [
      ['honest', 2964, 3, 148, 0],
      ['low', 1778, 2, 89, 40],
      ['high', 4446, 4, 222, 17],
    ]
  );

  const withRecord = censusDocket(
    workedExample({ census: priorCensus({ censusClass: 2, heat: 55 }) })
  );
  assert.equal(withRecord.currentClass, 2);
  assert.equal(withRecord.currentTierWord, 'watched');
}],
  ['the class ladder renders as Latin ordinals, never the stored integer', () => {
  assert.equal(censusClassFor(0), 0);
  assert.equal(censusClassFor(399), 0);
  assert.equal(censusClassFor(400), 1);
  assert.equal(censusClassFor(999), 1);
  assert.equal(censusClassFor(1000), 2);
  assert.equal(censusClassFor(8000), 5);
  assert.deepEqual(censusClassLabel(0), { latin: 'capite census', gloss: 'counted by the head' });
  assert.deepEqual(censusClassLabel(2), { latin: 'classis quarta', gloss: 'fourth class' });
  assert.deepEqual(censusClassLabel(5), { latin: 'classis prima', gloss: 'first class' });
  assert.equal(censusTierWord(24), 'quiet');
  assert.equal(censusTierWord(25), 'noted');
  assert.equal(censusTierWord(50), 'watched');
  assert.equal(censusTierWord(75), 'marked');
}],
  ['the office gate is grandfathered and names the class and the remedy', () => {
  assert.deepEqual(CENSUS_OFFICE_MIN_CLASS, { 4: 2, 5: 2, 6: 3, 7: 4 });

  const neverCensused = workedExample({ census: priorCensus({ lastCensusCycle: 0, censusClass: 0 }) });
  assert.equal(censusOfficeShortfall(neverCensused, 6), null, 'no census yet means no gate');

  const classOne = workedExample({ census: priorCensus({ censusClass: 1 }) });
  const reason = censusOfficeShortfall(classOne, 4);
  assert.ok(reason);
  assert.match(reason!, /fourth-class valuation/);
  assert.match(reason!, /fifth class/);
  assert.match(reason!, /next lustrum/);
  assert.equal(censusOfficeShortfall(classOne, 3), null, 'rank 3 is never gated');
  assert.equal(censusOfficeShortfall(workedExample({ census: priorCensus({ censusClass: 2 }) }), 4), null);
  assert.ok(censusOfficeShortfall(workedExample({ census: priorCensus({ censusClass: 2 }) }), 6));
  assert.equal(censusOfficeShortfall(workedExample({ census: priorCensus({ censusClass: 4 }) }), 7), null);
}],
  ['an unopened or ending lustrum cannot be declared in', () => {
  const early = workedExample({ cycle: 4 });
  const refused = applyCensusDeclaration(early, 'honest');
  assert.equal(refused.ok, false);
  assert.equal(refused.state, early);
  assert.match(refused.message, /not open/);

  const ended = { ...workedExample(), endingReached: 'codex_infamiae_exile' as const };
  assert.equal(stepCensus(ended), ended, 'no census work after the ending');
}],
];















test('censusEngine.test.ts — 15 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'censusEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
