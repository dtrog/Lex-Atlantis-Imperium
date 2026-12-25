// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 103 (Lane E, E6) — the keeper / full-time psychiatrist.
 *
 * A staffed, funded quality-3+ keeper is a full-time psychiatrist: −10
 * bloodlust per cycle and the outburst roll suppressed. A failing keeper
 * (empty, unfunded, or quality below her bloodlust/notoriety tier) loses one
 * outburst per cycle once she is Berserk or notoriety ≥ 75, escalating
 * citizen → authority figure → sibling with the higher ladder.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MADCHEN_KEEPER_COST_BY_QUALITY,
  dismissMadchenKeeper,
  keeperBloodlustTierIndex,
  keeperCycleCost,
  keeperIsFullTime,
  keeperNotorietyTier,
  keeperOutburstTier,
  madchenKeeperFailing,
  madchenKeeperLine,
  madchenKeeperOf,
  madchenKeeperRequiredQuality,
  madchenKeeperStanding,
  madchenKeeperSuppressing,
  madchenNotorietyOf,
  normalizeMadchenKeeper,
  runMadchenKeeperStep,
  setMadchenKeeper,
  staffMadchenKeeper,
  stepMadchenKeeper,
} from './madchenKeeper';
import { createInitialCampaign, advanceGlobalCycle } from './strategyEngine';
import type { CampaignState, DynastyHeir, MadchenKeeper } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const baseHeir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
  id: 'heir_keeper',
  name: 'Julia Vex',
  gender: 'female',
  stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Civic Reform',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  ...overrides,
});

const madchen = (
  overrides: Partial<NonNullable<DynastyHeir['madchen']>> = {}
): NonNullable<DynastyHeir['madchen']> => ({
  enrolled: true,
  trainingCycles: 2,
  graduated: false,
  bloodlust: 10,
  heat: 0,
  notoriety: 0,
  ...overrides,
});

/** One enrolled Mädchen with explicit bloodlust/notoriety/keeper. */
const girl = (opts: {
  id?: string;
  name?: string;
  bloodlust?: number;
  notoriety?: number;
  heat?: number;
  keeper?: MadchenKeeper;
} = {}): DynastyHeir =>
  baseHeir({
    id: opts.id ?? 'heir_keeper',
    name: opts.name ?? 'Julia Vex',
    madchen: madchen({
      bloodlust: opts.bloodlust ?? 10,
      notoriety: opts.notoriety ?? 0,
      heat: opts.heat ?? 0,
      ...(opts.keeper ? { keeper: opts.keeper } : {}),
    }),
  });

/** A non-enrolled sibling, target of the tier-3 outburst. */
const sibling = (id = 'heir_sibling', name = 'Claudia Vex'): DynastyHeir =>
  baseHeir({ id, name, madchen: undefined });

const campaignWith = (
  heirs: DynastyHeir[],
  overrides: Partial<CampaignState> = {}
): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dinarii: 1000, ...overrides, dynasty: { ...base.dynasty, ...overrides.dynasty, heirs } };
};

const clamp100 = (n: number): number => Math.max(0, Math.min(100, n));

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['E6 — keeper normalization is tolerant of legacy saves and corrupted values', () => {
  assert.equal(normalizeMadchenKeeper(undefined), undefined);
  assert.equal(normalizeMadchenKeeper(null), undefined);
  assert.equal(normalizeMadchenKeeper('keeper'), undefined);
  assert.deepEqual(normalizeMadchenKeeper({ staffed: true, quality: 9, cycles: 2.7 }), {
    staffed: true,
    quality: 5,
    cycles: 2,
  });
  assert.deepEqual(normalizeMadchenKeeper({ staffed: 'yes', quality: -4, cycles: -3 }), {
    staffed: false,
    quality: 0,
    cycles: 0,
  });
  assert.deepEqual(normalizeMadchenKeeper({ staffed: true, quality: Number.NaN, cycles: Number.POSITIVE_INFINITY }), {
    staffed: true,
    quality: 0,
    cycles: 0,
  });
  assert.equal(madchenKeeperOf(baseHeir({ madchen: madchen() })), undefined, 'a legacy girl reads as no keeper');
  assert.equal(madchenNotorietyOf(baseHeir({ madchen: madchen() })), 0, 'missing notoriety reads as 0');
}],
  ['E6 — the stipend is quality-scaled and assignment clamps, refuses non-enrolled girls', () => {
  assert.deepEqual([...MADCHEN_KEEPER_COST_BY_QUALITY], [0, 6, 14, 26, 40, 60]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((q) => keeperCycleCost(q)), [0, 6, 14, 26, 40, 60]);
  assert.equal(keeperCycleCost(99), 60, 'out-of-range quality clamps to 5');
  assert.equal(keeperCycleCost(Number.NaN), 0);

  const campaign = campaignWith([girl(), baseHeir({ id: 'heir_child', name: 'Tullia Vex', ageCycles: 2 })]);
  const staffed = staffMadchenKeeper(campaign, 'heir_keeper', 3);
  assert.equal(staffed.ok, true);
  assert.deepEqual(madchenKeeperOf(staffed.state.dynasty.heirs[0]), { staffed: true, quality: 3, cycles: 0 });
  assert.equal(keeperIsFullTime(staffed.state.dynasty.heirs[0]), true);
  assert.ok(staffed.message.includes('full-time psychiatrist'), staffed.message);
  assert.equal(staffed.state.dinarii, campaign.dinarii, 'assignment itself charges nothing');

  const graded = setMadchenKeeper(staffed.state, 'heir_keeper', { quality: 8 });
  assert.equal(madchenKeeperOf(graded.state.dynasty.heirs[0])?.quality, 5, 'quality clamps to 5');

  const refused = staffMadchenKeeper(campaign, 'heir_child', 4);
  assert.equal(refused.ok, false);
  assert.equal(refused.state, campaign, 'a non-enrolled heir is refused untouched');
  assert.equal(staffMadchenKeeper(campaign, 'nobody', 3).ok, false);

  const dismissed = dismissMadchenKeeper(staffed.state, 'heir_keeper');
  assert.equal(dismissed.ok, true);
  assert.deepEqual(madchenKeeperOf(dismissed.state.dynasty.heirs[0]), { staffed: false, quality: 3, cycles: 0 });
  assert.equal(keeperIsFullTime(dismissed.state.dynasty.heirs[0]), false);
}],
  ['E6 — a funded full-time keeper is paid 26 DA, counts the cycle and drains bloodlust by 10', () => {
  const campaign = campaignWith([girl({ bloodlust: 60, keeper: { staffed: true, quality: 3, cycles: 2 } })]);
  const report = runMadchenKeeperStep(campaign);
  assert.deepEqual(report.paid, [{ heirId: 'heir_keeper', cost: 26 }]);
  assert.deepEqual(report.underfunded, []);
  assert.deepEqual(report.drains, [{ heirId: 'heir_keeper', before: 60, after: 50 }]);
  assert.deepEqual(report.suppressed, ['heir_keeper']);
  assert.deepEqual(report.outbursts, []);
  assert.equal(report.state.dinarii, 974);
  assert.equal(report.state.dynasty.heirs[0].madchen?.bloodlust, 50);
  assert.deepEqual(madchenKeeperOf(report.state.dynasty.heirs[0]), { staffed: true, quality: 3, cycles: 3 });
  assert.equal(report.state.deeds.length, campaign.deeds.length, 'no deed from a suppressed girl');
  assert.equal(campaign.dynasty.heirs[0].madchen?.bloodlust, 60, 'the input is never mutated');
}],
  ['E6 — a full-time keeper cannot reach a berserk Mädchen: she outbursts anyway', () => {
  const base = createInitialCampaign(PROFILE);
  const campaign = campaignWith([girl({ bloodlust: 97, notoriety: 80, heat: 5, keeper: { staffed: true, quality: 4, cycles: 0 } })], {
    imperialSuspicion: 10,
    dynasty: { ...base.dynasty, fear: 3 },
  });
  const before = runMadchenKeeperStep(campaign);
  assert.equal(before.paid[0].cost, 40, 'quality 4 costs 40 DA — she is still staffed and paid');
  assert.deepEqual(before.drains, [], 'the psychiatrist cannot drain a berserk Mädchen');
  assert.equal(before.outbursts.length, 1, 'the fugue fires even under a full-time keeper');
  const o = before.outbursts[0];
  assert.equal(o.tier, 'authority');
  assert.equal(o.heatDelta, 12);
  assert.equal(o.stabilityDelta, -6);
  assert.equal(o.suspicionDelta, 0);
  assert.equal(o.fearDelta, 0);
  assert.ok(o.victim, 'a victim is named');
  assert.equal(before.state.imperialSuspicion, 10);
  assert.equal(before.state.dynasty.fear, 3);
  assert.equal(before.state.dynasty.heirs[0].madchen?.heat, 17);
  assert.equal(before.state.dominance, base.dominance - 6);
  assert.equal(before.underfunded.length, 0);
  assert.deepEqual(before.suppressed, []);
}],
  ['E6 — below the gate a failing keeper loses no outburst (bloodlust 94, notoriety 74)', () => {
  const campaign = campaignWith([girl({ bloodlust: 94, notoriety: 74 })]);
  const report = runMadchenKeeperStep(campaign);
  assert.equal(report.state, campaign, 'nothing changed: no keeper, no gate');
  assert.deepEqual(report.paid, []);
  assert.deepEqual(report.outbursts, []);
  assert.equal(keeperOutburstTier(94, 74), 0);
  assert.equal(madchenKeeperFailing(campaign, 'heir_keeper'), true, 'the keeper is empty and failing');
  assert.equal(madchenKeeperFailing(campaign, campaign.dynasty.heirs[0]), true);
}],
  ['E6 — citizen tier at notoriety 75: a random citizen attacked, suspicion +8, a deed recorded', () => {
  const base = createInitialCampaign(PROFILE);
  const campaign = campaignWith([girl({ bloodlust: 10, notoriety: 75 })], {
    imperialSuspicion: 12,
  });
  const report = runMadchenKeeperStep(campaign, { roll: 0 });
  assert.equal(report.outbursts.length, 1);
  const o = report.outbursts[0];
  assert.equal(o.tier, 'citizen');
  assert.equal(o.victim, 'a fishmonger of the Subura');
  assert.equal(o.suspicionDelta, 8);
  assert.equal(o.heatDelta, 0);
  assert.equal(o.stabilityDelta, 0);
  assert.equal(o.fearDelta, 0);
  assert.equal(o.siblingInjured, false);
  assert.equal(o.deedKind, 'torture');
  assert.equal(report.state.imperialSuspicion, clamp100(12 + 8));
  const lastDeed = report.state.deeds[report.state.deeds.length - 1];
  assert.equal(report.state.deeds.length, campaign.deeds.length + 1);
  assert.equal(lastDeed.kind, 'torture');
  assert.ok(lastDeed.note.includes('Julia Vex'), lastDeed.note);
  assert.equal(report.state.dynasty.heirs[0].madchen?.heat, 0, 'no heat on the citizen tier');
  assert.equal(report.state.dominance, campaign.dominance, 'no stability loss on the citizen tier');
  assert.equal(base.dynasty.heirs.length, 0, 'fixture base untouched');
  assert.ok((report.state.markusBriefing ?? '').includes(o.line), 'the outburst is written into the briefing');
}],
  ['E6 — authority tier at notoriety 85 (or Berserk 95–98): heat +12 and stability −6', () => {
  const campaign = campaignWith([girl({ bloodlust: 30, notoriety: 85, heat: 4 })]);
  const dominanceBefore = campaign.dominance;
  const suspicionBefore = campaign.imperialSuspicion;
  const report = runMadchenKeeperStep(campaign, { roll: 0.3 });
  assert.equal(report.outbursts.length, 1);
  const o = report.outbursts[0];
  assert.equal(o.tier, 'authority');
  assert.ok(o.victim.length > 0, 'a named authority figure or Regulator is the victim');
  assert.equal(o.heatDelta, 12);
  assert.equal(o.stabilityDelta, -6);
  assert.equal(o.suspicionDelta, 0);
  assert.equal(o.fearDelta, 0);
  assert.equal(o.deedKind, undefined);
  assert.equal(report.state.dynasty.heirs[0].madchen?.heat, clamp100(4 + 12));
  assert.equal(report.state.dominance, clamp100(dominanceBefore - 6), 'the stability ledger (dominance) drops by 6');
  assert.equal(report.state.imperialSuspicion, suspicionBefore, 'no suspicion on the authority tier');
  assert.equal(report.state.deeds.length, campaign.deeds.length);

  // Berserk alone escalates to the authority tier with low notoriety.
  assert.equal(keeperOutburstTier(95, 0), 2);
  assert.equal(keeperOutburstTier(98, 0), 2);
  assert.equal(keeperOutburstTier(94, 0), 0);
  const berserk = runMadchenKeeperStep(campaignWith([girl({ bloodlust: 96, notoriety: 5 })]), { roll: 0.3 });
  assert.equal(berserk.outbursts[0].tier, 'authority');
  assert.equal(keeperOutburstTier(0, 84), 1);
  assert.equal(keeperOutburstTier(0, 85), 2);
  assert.equal(keeperOutburstTier(0, 94), 2);
}],
  ['E6 — sibling tier at notoriety 95: dynasty fear +8, standing −6 and a possible wound on a low roll', () => {
  const base = createInitialCampaign(PROFILE);
  const campaign = campaignWith([girl({ bloodlust: 20, notoriety: 95 }), sibling()], {
    imperialSuspicion: 20,
    dynasty: { ...base.dynasty, fear: 4 },
  });
  const report = runMadchenKeeperStep(campaign, { roll: 0.1 });
  assert.equal(report.outbursts.length, 1);
  const o = report.outbursts[0];
  assert.equal(o.tier, 'sibling');
  assert.equal(o.victim, 'Claudia Vex');
  assert.equal(o.fearDelta, 8);
  assert.equal(o.suspicionDelta, 6);
  assert.equal(o.siblingInjured, true, 'roll 0.1 is under the injury threshold');
  assert.equal(report.state.dynasty.fear, 12, 'the shared dynasty.fear field is written');
  assert.equal(report.state.imperialSuspicion, 26, '−dynasty standing carried on imperial suspicion');
  assert.equal(report.state.arenaWounds?.length, 1);
  const wound = report.state.arenaWounds![0];
  assert.equal(wound.woundId, 'black_eye');
  assert.equal(wound.fighterKey, 'child:heir_sibling');
  assert.equal(wound.fighterName, 'Claudia Vex');
  assert.equal(wound.healOnCycle, report.state.cycle + 2);
  assert.equal(report.state.dynasty.heirs[1].affinity, 40, 'the sibling keeps her affinity');
  assert.equal(report.state.dynasty.heirs[0].madchen?.heat, 0);
  assert.equal(report.state.deeds.length, campaign.deeds.length);
  assert.equal(keeperOutburstTier(99, 0), 3, 'Berserk 99 reaches the sibling tier without notoriety');
  assert.equal(keeperOutburstTier(98, 0), 2);
}],
  ['E6 — sibling tier on a high roll: same fear and standing cost, no wound', () => {
  const base = createInitialCampaign(PROFILE);
  const campaign = campaignWith([girl({ bloodlust: 20, notoriety: 95 }), sibling()], {
    imperialSuspicion: 20,
    dynasty: { ...base.dynasty, fear: 4 },
  });
  const report = runMadchenKeeperStep(campaign, { roll: 0.6 });
  const o = report.outbursts[0];
  assert.equal(o.tier, 'sibling');
  assert.equal(o.siblingInjured, false, 'roll 0.6 is at or above the injury threshold');
  assert.equal(report.state.dynasty.fear, 12);
  assert.equal(report.state.imperialSuspicion, 26);
  assert.equal(report.state.arenaWounds?.length ?? 0, 0, 'no wound is left');
}],
  ['E6 — an attending keeper fails when her bloodlust tier index outstrips his quality; quality 2 copes at 85', () => {
  assert.equal(keeperBloodlustTierIndex(0), 0);
  assert.equal(keeperBloodlustTierIndex(24), 0);
  assert.equal(keeperBloodlustTierIndex(25), 1);
  assert.equal(keeperBloodlustTierIndex(50), 2);
  assert.equal(keeperBloodlustTierIndex(75), 3);
  assert.equal(keeperBloodlustTierIndex(95), 4);
  assert.equal(keeperNotorietyTier(74), 0);
  assert.equal(keeperNotorietyTier(75), 1);
  assert.equal(keeperNotorietyTier(85), 2);
  assert.equal(keeperNotorietyTier(95), 3);
  assert.equal(madchenKeeperRequiredQuality(10, 85), 2);
  assert.equal(madchenKeeperRequiredQuality(60, 0), 2);

  // Staffed quality 1 at notoriety 85: paid, but below the required tier 2 → fails → authority outburst.
  const weak = campaignWith([girl({ bloodlust: 10, notoriety: 85, keeper: { staffed: true, quality: 1, cycles: 0 } })]);
  const weakReport = runMadchenKeeperStep(weak, { roll: 0.3 });
  assert.deepEqual(weakReport.paid, [{ heirId: 'heir_keeper', cost: 6 }]);
  assert.deepEqual(weakReport.drains, []);
  assert.deepEqual(weakReport.suppressed, []);
  assert.equal(weakReport.outbursts.length, 1);
  assert.equal(weakReport.outbursts[0].tier, 'authority');
  assert.equal(weakReport.state.dinarii, 994);
  assert.equal(weakReport.state.dynasty.heirs[0].madchen?.heat, 12);
  assert.equal(madchenKeeperRequiredQuality(10, 85) > 1, true);
  assert.equal(madchenKeeperFailing(weak, 'heir_keeper'), true);
  assert.equal(keeperIsFullTime(weak.dynasty.heirs[0]), false);

  // Staffed quality 2 at notoriety 85 meets the required tier 2: no outburst, but not full-time.
  const coping = campaignWith([girl({ bloodlust: 10, notoriety: 85, keeper: { staffed: true, quality: 2, cycles: 0 } })]);
  const copingReport = runMadchenKeeperStep(coping, { roll: 0.3 });
  assert.deepEqual(copingReport.paid, [{ heirId: 'heir_keeper', cost: 14 }]);
  assert.equal(copingReport.outbursts.length, 0, 'quality 2 is enough for notoriety 85');
  assert.deepEqual(copingReport.drains, [], 'quality 2 is not a full-time psychiatrist');
  assert.deepEqual(copingReport.suppressed, []);
  assert.equal(copingReport.state.dynasty.heirs[0].madchen?.bloodlust, 10, 'no drain below quality 3');
  assert.equal(madchenKeeperFailing(coping, 'heir_keeper'), false);
}],
  ['E6 — an underfunded full-time keeper neither drains nor suppresses and the outburst fires', () => {
  const campaign = campaignWith(
    [girl({ bloodlust: 60, notoriety: 80, keeper: { staffed: true, quality: 3, cycles: 4 } })],
    { dinarii: 10 }
  );
  const report = runMadchenKeeperStep(campaign, { roll: 0 });
  assert.deepEqual(report.paid, []);
  assert.deepEqual(report.underfunded, ['heir_keeper']);
  assert.deepEqual(report.drains, []);
  assert.deepEqual(report.suppressed, []);
  assert.equal(report.outbursts.length, 1);
  assert.equal(report.outbursts[0].tier, 'citizen');
  assert.equal(report.state.dinarii, 10, 'the stipend is not taken');
  assert.equal(report.state.dynasty.heirs[0].madchen?.bloodlust, 60, 'bloodlust is not drained');
  assert.deepEqual(madchenKeeperOf(report.state.dynasty.heirs[0]), { staffed: true, quality: 3, cycles: 4 });
  assert.equal(report.state.imperialSuspicion, clamp100(campaign.imperialSuspicion + 8));
  assert.equal(madchenKeeperFailing(campaign, 'heir_keeper'), true);
  assert.equal(madchenKeeperSuppressing(campaign, campaign.dynasty.heirs[0]), false);
  assert.equal(madchenKeeperStanding(campaign, campaign.dynasty.heirs[0]), 'unfunded');
}],
  ['E6 — bloodlust drain clamps at zero and a full-time keeper suppresses even a notorious Berserk girl', () => {
  const campaign = campaignWith(
    [girl({ bloodlust: 4, notoriety: 99, keeper: { staffed: true, quality: 5, cycles: 0 } })],
    { imperialSuspicion: 30 }
  );
  const report = runMadchenKeeperStep(campaign);
  assert.deepEqual(report.paid, [{ heirId: 'heir_keeper', cost: 60 }]);
  assert.deepEqual(report.drains, [{ heirId: 'heir_keeper', before: 4, after: 0 }]);
  assert.deepEqual(report.suppressed, ['heir_keeper']);
  assert.deepEqual(report.outbursts, [], 'the full-time keeper suppresses the roll');
  assert.equal(report.state.dynasty.heirs[0].madchen?.bloodlust, 0);
  assert.equal(report.state.dinarii, 940);
  assert.equal(report.state.imperialSuspicion, 30);
  assert.equal(report.state.deeds.length, campaign.deeds.length);
}],
  ['E6 — two enrolled girls are settled independently, at most one outburst each', () => {
  const campaign = campaignWith(
    [
      girl({ id: 'heir_a', name: 'Julia Vex', bloodlust: 50, notoriety: 10, keeper: { staffed: true, quality: 3, cycles: 0 } }),
      girl({ id: 'heir_b', name: 'Claudia Vex', bloodlust: 10, notoriety: 80 }),
      baseHeir({ id: 'heir_c', name: 'Tullia Vex', madchen: madchen({ enrolled: false }) }),
    ],
    { dinarii: 200 }
  );
  const report = runMadchenKeeperStep(campaign, { roll: 0 });
  assert.deepEqual(report.paid, [{ heirId: 'heir_a', cost: 26 }]);
  assert.deepEqual(report.drains, [{ heirId: 'heir_a', before: 50, after: 40 }]);
  assert.deepEqual(report.suppressed, ['heir_a']);
  assert.equal(report.outbursts.length, 1, 'one outburst for the at-risk girl only');
  assert.equal(report.outbursts[0].heirId, 'heir_b');
  assert.equal(report.outbursts[0].tier, 'citizen');
  assert.equal(report.state.dinarii, 174);
  assert.equal(report.state.dynasty.heirs[0].madchen?.bloodlust, 40);
  assert.equal(report.state.dynasty.heirs[1].madchen?.bloodlust, 10, 'the outburst does not drain or add bloodlust');
  assert.equal(report.state.dynasty.heirs[2].madchen?.bloodlust, 10, 'the non-enrolled girl is not drained');
  assert.deepEqual(madchenKeeperOf(report.state.dynasty.heirs[0]), { staffed: true, quality: 3, cycles: 1 });
  assert.deepEqual(report.state.dynasty.heirs[1].madchen?.keeper, undefined, 'no keeper conjured for the empty post');
  assert.equal(report.state.deeds.length, campaign.deeds.length + 1);
}],
  ['E6 — keeper standing, labels, failing and the ward line', () => {
  const funded = campaignWith([girl({ keeper: { staffed: true, quality: 2, cycles: 1 } })], { dinarii: 100 });
  const attending = funded.dynasty.heirs[0];
  assert.equal(madchenKeeperStanding(funded, attending), 'attending');
  assert.equal(keeperIsFullTime(attending), false);
  assert.equal(madchenKeeperSuppressing(funded, attending), false);
  const line = madchenKeeperLine(funded, attending);
  assert.ok(line.startsWith('keeper: Attending keeper'), line);
  assert.ok(line.includes('quality 2/5'), line);
  assert.ok(line.includes('1 cycle ·'), line);
  assert.ok(line.includes('14 DA/cycle'), line);

  const full = campaignWith([girl({ keeper: { staffed: true, quality: 3, cycles: 2 } })], { dinarii: 100 });
  assert.equal(madchenKeeperStanding(full, full.dynasty.heirs[0]), 'full_time');
  assert.equal(madchenKeeperSuppressing(full, full.dynasty.heirs[0]), true);
  const fullLine = madchenKeeperLine(full, full.dynasty.heirs[0]);
  assert.ok(fullLine.startsWith('keeper: Full-time psychiatrist'), fullLine);
  assert.ok(fullLine.includes('quality 3/5'), fullLine);
  assert.ok(fullLine.includes('2 cycles'), fullLine);
  assert.ok(fullLine.includes('26 DA/cycle'), fullLine);

  const lapsed = dismissMadchenKeeper(full, 'heir_keeper').state;
  assert.equal(madchenKeeperStanding(lapsed, lapsed.dynasty.heirs[0]), 'lapsed');
  assert.equal(keeperIsFullTime(lapsed.dynasty.heirs[0]), false);

  const none = campaignWith([girl()]);
  assert.equal(madchenKeeperStanding(none, none.dynasty.heirs[0]), 'none');
  assert.equal(madchenKeeperLine(none, none.dynasty.heirs[0]), 'keeper: No keeper assigned');

  const broke = campaignWith([girl({ keeper: { staffed: true, quality: 3, cycles: 1 } })], { dinarii: 0 });
  assert.equal(madchenKeeperStanding(broke, broke.dynasty.heirs[0]), 'unfunded');
  assert.equal(madchenKeeperFailing(broke, 'heir_keeper'), true);
  assert.equal(madchenKeeperSuppressing(broke, broke.dynasty.heirs[0]), false);
}],
  ['E6 — the cycle step settles the keeper last: stipend, cycles and −10 bloodlust hold through advanceGlobalCycle', () => {
  const base = createInitialCampaign(PROFILE);
  const build = (keeper: MadchenKeeper | undefined): CampaignState => ({
    ...base,
    dinarii: 50000,
    dynasty: {
      ...base.dynasty,
      heirs: [girl({ bloodlust: 50, notoriety: 10, ...(keeper ? { keeper } : {}) })],
    },
  });
  const control = advanceGlobalCycle(build({ staffed: false, quality: 3, cycles: 0 }));
  const staffed = advanceGlobalCycle(build({ staffed: true, quality: 3, cycles: 0 }));
  const controlGirl = control.dynasty.heirs[0];
  const staffedGirl = staffed.dynasty.heirs[0];
  assert.equal(controlGirl.madchen?.bloodlust, 50, 'the control girl gets no drain');
  assert.equal(staffedGirl.madchen?.bloodlust, 40, 'the funded full-time keeper drains 10 through the cycle step');
  assert.deepEqual(madchenKeeperOf(staffedGirl), { staffed: true, quality: 3, cycles: 1 });
  assert.deepEqual(madchenKeeperOf(controlGirl), { staffed: false, quality: 3, cycles: 0 });
  assert.equal(staffed.dinarii, control.dinarii - 26, 'the 26 DA stipend is charged once in the cycle');
  assert.equal(staffed.dynasty.fear ?? 0, control.dynasty.fear ?? 0, 'no outburst: dynasty fear untouched');
  assert.equal(staffed.deeds.length, control.deeds.length, 'no deed from a suppressed girl');
  assert.equal(control.cycle, base.cycle + 1, 'the cycle advanced');
}],
  ['E6 — tier resolution: Berserk with no sibling present falls on an authority figure and raises heat', () => {
  // The ladder itself: notoriety 75 → citizen, 85 → authority, 95 → sibling;
  // Berserk (95+) reaches authority alone, and 99 reaches sibling when one exists.
  assert.deepEqual(
    [keeperOutburstTier(10, 75), keeperOutburstTier(10, 85), keeperOutburstTier(10, 95)],
    [1, 2, 3]
  );
  assert.equal(keeperOutburstTier(95, 5), 2);
  assert.equal(keeperOutburstTier(99, 5), 3);
  assert.equal(keeperOutburstTier(60, 10), 0);

  // Berserk + no sibling in the household, no keeper: the authority tier fires
  // and her heat rises after the 8-point decay (here: 0 + 12 -> 12 via the step;
  // the cycle step's decay runs after the keeper, so 12 − 8 = 4 through advanceGlobalCycle).
  const solo = campaignWith([girl({ bloodlust: 96, notoriety: 5, heat: 0 })]);
  const soloReport = runMadchenKeeperStep(solo, { roll: 0 });
  assert.equal(soloReport.outbursts.length, 1);
  assert.equal(soloReport.outbursts[0].tier, 'authority', 'no sibling to turn on: the tier falls back to authority');
  assert.equal(soloReport.outbursts[0].heatDelta, 12);
  assert.equal(soloReport.outbursts[0].stabilityDelta, -6);
  assert.equal(soloReport.state.dynasty.heirs[0].madchen?.heat, 12, 'the Berserk outburst raises heat');
  assert.equal(soloReport.state.dominance, clamp100(solo.dominance - 6));
  assert.equal(soloReport.state.deeds.length, solo.deeds.length, 'no deed on the authority tier');

  // Even the sibling risk of Berserk 99 falls back to the authority figure when she has no sibling.
  const loneWolf = runMadchenKeeperStep(campaignWith([girl({ bloodlust: 99, notoriety: 0, heat: 2 })]), { roll: 0 });
  assert.equal(loneWolf.outbursts.length, 1);
  assert.equal(loneWolf.outbursts[0].tier, 'authority');
  assert.equal(loneWolf.state.dynasty.heirs[0].madchen?.heat, 14);
  assert.equal(loneWolf.state.dynasty.fear ?? 0, 0, 'no sibling means no dynasty fear');
  assert.equal(loneWolf.state.arenaWounds?.length ?? 0, 0, 'no sibling means no wound');

  // With a sibling present, the same Berserk 99 girl reaches the sibling tier.
  const withSib = runMadchenKeeperStep(
    campaignWith([girl({ bloodlust: 99, notoriety: 0 }), sibling()]),
    { roll: 0.6 }
  );
  assert.equal(withSib.outbursts.length, 1);
  assert.equal(withSib.outbursts[0].tier, 'sibling');
  assert.equal(withSib.state.dynasty.fear, 8);

  // Through the real cycle step: a Berserk girl with no keeper raises heat despite the 8-point decay.
  const base = createInitialCampaign(PROFILE);
  const cycleCampaign: CampaignState = {
    ...base,
    dinarii: 1000,
    dynasty: { ...base.dynasty, heirs: [girl({ bloodlust: 96, notoriety: 5, heat: 2 })] },
  };
  const next = advanceGlobalCycle(cycleCampaign);
  assert.equal(madchenKeeperOf(next.dynasty.heirs[0]), undefined, 'still no keeper');
  assert.ok((next.dynasty.heirs[0].madchen?.heat ?? 0) > 2, 'heat rises: +12 outburst then −8 decay nets +4');
}],
];

test('madchenKeeper.test.ts — 16 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'madchenKeeper.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
