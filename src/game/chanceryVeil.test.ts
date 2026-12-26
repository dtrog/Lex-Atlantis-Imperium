// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import { forceMarkusTakeover } from './markusTutorEngine';
import { normalizeCampaign } from './saveSystem';
import { madchenOperationReadiness, performMadchenOperation } from './madchenOperations';
import {
  CHANCERY_VEIL_CHANCE_BONUS,
  CHANCERY_VEIL_COST_DA,
  CHANCERY_VEIL_DELAY,
  CHANCERY_VEIL_DISAPPROVAL_RELIEF,
  CHANCERY_VEIL_ETHICAL_COST,
  CHANCERY_VEIL_EXPOSURE_DISPLEASURE,
  CHANCERY_VEIL_EXPOSURE_DOMINANCE,
  CHANCERY_VEIL_EXPOSURE_HEAT,
  CHANCERY_VEIL_EXPOSURE_SUSPICION,
  CHANCERY_VEIL_MAX_RECORDS,
  CHANCERY_VEIL_SHADOW_GAIN,
  CHANCERY_VEIL_STATE_CONTROL_SHIELD,
  chanceryVeilChanceBonus,
  chanceryVeilEligibility,
  chanceryVeilHeatDelta,
  chanceryVeilOffers,
  chanceryVeilPendingFor,
  chanceryVeilViews,
  declineChanceryVeil,
  sealChanceryVeil,
  stepChanceryVeils,
} from './chanceryVeil';
import type { CampaignState, ChanceryVeilRecord, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const TARGET = 'europa';
const HEIR_ID = 'heir_blade';

const GIRL: DynastyHeir = {
  id: HEIR_ID,
  name: 'Sexta Vex',
  gender: 'female',
  stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
  generation: 2,
  bornCycle: 0,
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
  madchen: {
    enrolled: true,
    trainingCycles: 4,
    graduated: true,
    firstBloodCycle: 5,
    bloodlust: 50,
    heat: 0,
    operations: [],
  },
};

/** A taken-over campaign on cycle 5 with one newly blooded Mädchen and a full purse. */
function campaign(over: Partial<CampaignState> = {}): CampaignState {
  const initial = createInitialCampaign(PROFILE);
  const inPower = forceMarkusTakeover(initial);
  return {
    ...inPower,
    cycle: 5,
    dinarii: 1000,
    ethicalScore: 0,
    stateControl: 10,
    imperialSuspicion: 10,
    dominance: 50,
    markusDispleasure: 20,
    alignment: { ...(inPower.alignment ?? { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 0 }), shadow: 0 },
    dynasty: { ...inPower.dynasty, heirs: [{ ...GIRL, madchen: { ...GIRL.madchen! } }] },
    deeds: [],
    polityChronicle: [],
    chanceryVeils: [],
    ...over,
  };
}

function sealed(over: Partial<CampaignState> = {}): CampaignState {
  const res = sealChanceryVeil(campaign(), HEIR_ID);
  assert.equal(res.ok, true);
  return { ...res.state, ...over };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the offer is gated: Markus in power, enrolled Elite, first blood this cycle, one record per girl, 50 DA', () => {
  const base = campaign();
  assert.equal(chanceryVeilOffers(base).length, 1);
  assert.equal(chanceryVeilEligibility(base, HEIR_ID).eligible, true);

  // Not in power: no offer, no seal.
  const noSeat = campaign({ markusTakeover: null, markusAttention: { ...base.markusAttention!, takenOver: false } });
  assert.deepEqual(chanceryVeilOffers(noSeat), []);
  assert.equal(chanceryVeilEligibility(noSeat, HEIR_ID).eligible, false);
  assert.equal(sealChanceryVeil(noSeat, HEIR_ID).state, noSeat, 'a refused seal returns the input untouched');

  // Not graduated / not enrolled: no offer.
  for (const madchen of [
    { ...GIRL.madchen!, graduated: false },
    { ...GIRL.madchen!, enrolled: false },
  ]) {
    const notElite = campaign({
      dynasty: { ...base.dynasty, heirs: [{ ...GIRL, madchen }] },
    });
    assert.equal(chanceryVeilEligibility(notElite, HEIR_ID).eligible, false);
    assert.deepEqual(chanceryVeilOffers(notElite), []);
  }

  // First blood from another cycle: no offer (the offer lapses with the cycle).
  const oldBlood = campaign({
    dynasty: { ...base.dynasty, heirs: [{ ...GIRL, madchen: { ...GIRL.madchen!, firstBloodCycle: 4 } }] },
  });
  assert.equal(chanceryVeilEligibility(oldBlood, HEIR_ID).eligible, false);
  assert.deepEqual(chanceryVeilOffers(oldBlood), []);

  // First blood never drawn: no offer.
  const noBlood = campaign({
    dynasty: { ...base.dynasty, heirs: [{ ...GIRL, madchen: { ...GIRL.madchen!, firstBloodCycle: undefined } }] },
  });
  assert.equal(chanceryVeilEligibility(noBlood, HEIR_ID).eligible, false);

  // 49 DA: the purse gate names the price; the offer is still visible but disabled.
  const poor = campaign({ dinarii: CHANCERY_VEIL_COST_DA - 1 });
  const gate = chanceryVeilEligibility(poor, HEIR_ID);
  assert.equal(gate.eligible, false);
  assert.ok(gate.reasons[0].startsWith('Requires 50 DA'), gate.reasons[0]);
  assert.equal(chanceryVeilOffers(poor)[0].eligible, false);
  const refused = sealChanceryVeil(poor, HEIR_ID);
  assert.equal(refused.ok, false);
  assert.equal(refused.state, poor, 'an unaffordable seal changes nothing');

  // Exactly 50 DA is enough.
  assert.equal(chanceryVeilEligibility(campaign({ dinarii: CHANCERY_VEIL_COST_DA }), HEIR_ID).eligible, true);

  // Once a record exists (sealed or declined) the girl is never offered again.
  const after = sealed();
  assert.equal(chanceryVeilEligibility(after, HEIR_ID).eligible, false);
  assert.deepEqual(chanceryVeilOffers(after), []);
  assert.equal(sealChanceryVeil(after, HEIR_ID).state, after, 'one record per girl');

  // A finished reign cannot seal.
  const ended = campaign({ endingReached: 'sovereign_leviathan' });
  assert.equal(chanceryVeilEligibility(ended, HEIR_ID).eligible, false);
  assert.equal(stepChanceryVeils(ended), ended);
}],
  ['sealing costs 50 DA, +3 shadow, -2 ethical and -6 displeasure, and writes no deed and no public name', () => {
  const before = campaign();
  const res = sealChanceryVeil(before, HEIR_ID);
  assert.equal(res.ok, true);
  const after = res.state;

  assert.equal(after.dinarii, 1000 - CHANCERY_VEIL_COST_DA);
  assert.equal(after.alignment.shadow, CHANCERY_VEIL_SHADOW_GAIN);
  assert.equal(after.ethicalScore, -CHANCERY_VEIL_ETHICAL_COST);
  assert.equal(after.markusDispleasure, 20 - CHANCERY_VEIL_DISAPPROVAL_RELIEF);
  assert.equal(after.imperialSuspicion, before.imperialSuspicion, 'no suspicion is raised at the seal');
  assert.equal(after.dominance, before.dominance, 'dominance is untouched at the seal');

  // No public trace: no deed, no Chronicle entry, no mention of her.
  assert.deepEqual(after.deeds, before.deeds, 'no deed is recorded at the seal');
  assert.deepEqual(after.polityChronicle, before.polityChronicle, 'no Chronicle entry at the seal');
  assert.equal(JSON.stringify(after.polityChronicle).includes('Sexta Vex'), false);

  // The blood-rite ledger is not touched by the seal.
  const heirBefore = before.dynasty.heirs[0].madchen!;
  const heirAfter = after.dynasty.heirs[0].madchen!;
  assert.equal(heirAfter.firstBloodCycle, heirBefore.firstBloodCycle);
  assert.equal(heirAfter.bloodlust, heirBefore.bloodlust);
  assert.equal(heirAfter.heat, heirBefore.heat);
  assert.deepEqual(heirAfter.operations, heirBefore.operations);

  const record = after.chanceryVeils?.[0] as ChanceryVeilRecord;
  assert.equal(record.id, 'veil_5_' + HEIR_ID);
  assert.equal(record.cycle, 5);
  assert.equal(record.heirId, HEIR_ID);
  assert.equal(record.heirName, 'Sexta Vex');
  assert.equal(record.firstBloodCycle, 5);
  assert.equal(record.exposesOnCycle, 5 + CHANCERY_VEIL_DELAY);
  assert.equal(record.shielded, false);
  assert.equal(record.exposed, false);
  assert.equal(record.witnessHash, 'veil:5:' + HEIR_ID);
  assert.equal(chanceryVeilPendingFor(after, HEIR_ID), true);

  // Pure: the input is untouched, and the same seal is deterministic.
  assert.equal(before.dinarii, 1000);
  assert.deepEqual(before.chanceryVeils, []);
  const again = sealChanceryVeil(before, HEIR_ID);
  assert.deepEqual(again.state, after);
}],
  ['displeasure relief clamps at zero; the seal cap keeps the newest 12 records', () => {
  const low = sealChanceryVeil(campaign({ markusDispleasure: 2 }), HEIR_ID);
  assert.equal(low.state.markusDispleasure, 0);

  const filler: ChanceryVeilRecord[] = Array.from({ length: CHANCERY_VEIL_MAX_RECORDS }, (_, i) => ({
    id: 'old_' + i,
    cycle: 1,
    heirId: 'old_heir_' + i,
    heirName: 'Old ' + i,
    firstBloodCycle: 1,
    witnessHash: 'veil:1:old_heir_' + i,
    exposesOnCycle: 0,
    shielded: true,
    exposed: false,
  }));
  const full = campaign({ chanceryVeils: filler });
  const res = sealChanceryVeil(full, HEIR_ID);
  assert.equal(res.ok, true);
  assert.equal(res.state.chanceryVeils?.length, CHANCERY_VEIL_MAX_RECORDS);
  assert.equal(res.state.chanceryVeils?.[0].heirId, HEIR_ID, 'newest first');
}],
  ['a seal under State Control 70+ is shielded: exposesOnCycle 0 and the chain never speaks', () => {
  const before = campaign({ stateControl: CHANCERY_VEIL_STATE_CONTROL_SHIELD });
  const res = sealChanceryVeil(before, HEIR_ID);
  assert.equal(res.ok, true);
  const record = res.state.chanceryVeils?.[0] as ChanceryVeilRecord;
  assert.equal(record.shielded, true);
  assert.equal(record.exposesOnCycle, 0);
  assert.equal(chanceryVeilPendingFor(res.state, HEIR_ID), true, 'a shielded veil still binds');
  assert.equal(chanceryVeilViews(res.state)[0].status, 'shielded');
  assert.match(res.message, /never speak/i);

  const farFuture = { ...res.state, cycle: 999 };
  assert.equal(stepChanceryVeils(farFuture), farFuture, 'shielded seals never surface');
}],
  ['declining costs nothing, writes no deed, and stops the offer (even with an empty purse)', () => {
  const poor = campaign({ dinarii: 3 });
  const res = declineChanceryVeil(poor, HEIR_ID);
  assert.equal(res.ok, true);
  const after = res.state;

  assert.equal(after.dinarii, poor.dinarii, 'declining spends no DA');
  assert.equal(after.alignment.shadow, poor.alignment.shadow);
  assert.equal(after.ethicalScore, poor.ethicalScore);
  assert.equal(after.markusDispleasure, poor.markusDispleasure);
  assert.deepEqual(after.deeds, poor.deeds);
  assert.deepEqual(after.polityChronicle, poor.polityChronicle);

  const record = after.chanceryVeils?.[0] as ChanceryVeilRecord;
  assert.equal(record.declined, true);
  assert.equal(record.exposed, false);
  assert.equal(chanceryVeilPendingFor(after, HEIR_ID), false);
  assert.equal(chanceryVeilChanceBonus(after, HEIR_ID), 0);
  assert.deepEqual(chanceryVeilOffers(after), []);
  assert.equal(chanceryVeilViews(after)[0].status, 'declined');

  const later = { ...after, cycle: 50 };
  assert.equal(stepChanceryVeils(later), later, 'a declined offer never surfaces');
}],
  ['while the veil holds: +0.05 operation chance and ceil(half) heat; unchanged without a veil', () => {
  const before = campaign();
  const baseReady = madchenOperationReadiness(before, HEIR_ID, 'sabotage', TARGET);
  assert.equal(baseReady.ok, true);
  // Wave 118: chance rises above the rung price with bloodlust (sabotage bloodCost 15):
  // the 35 points above the price earn +0.004 each, heat still cools at 0.002 per point.
  const formula = 0.62 + (50 - 15) * 0.004 - 0 * 0.002;
  assert.ok(Math.abs(baseReady.chance - formula) < 1e-12, 'no veil: the bloodlust chance formula is untouched');

  const after = sealed();
  const veiledReady = madchenOperationReadiness(after, HEIR_ID, 'sabotage', TARGET);
  assert.equal(veiledReady.ok, true);
  assert.ok(
    Math.abs(veiledReady.chance - (baseReady.chance + CHANCERY_VEIL_CHANCE_BONUS)) < 1e-12,
    'pending veil adds exactly +0.05 before the clamp'
  );
  assert.equal(chanceryVeilChanceBonus(after, HEIR_ID), CHANCERY_VEIL_CHANCE_BONUS);

  // Heat: 4 -> 2 on a successful sabotage, 14 -> 7 on a failure, 25 -> 13, 10 -> 5.
  assert.equal(chanceryVeilHeatDelta(after, HEIR_ID, 4), 2);
  assert.equal(chanceryVeilHeatDelta(after, HEIR_ID, 14), 7);
  assert.equal(chanceryVeilHeatDelta(after, HEIR_ID, 25), 13);
  assert.equal(chanceryVeilHeatDelta(after, HEIR_ID, 10), 5);
  assert.equal(chanceryVeilHeatDelta(before, HEIR_ID, 4), 4, 'no veil: heat is untouched');

  const win = performMadchenOperation(after, HEIR_ID, 'sabotage', TARGET, { roll: 0 });
  assert.equal(win.success, true);
  assert.equal(win.state.dynasty.heirs[0].madchen?.heat, 2, 'successful sabotage heat is halved');
  const winNoVeil = performMadchenOperation(before, HEIR_ID, 'sabotage', TARGET, { roll: 0 });
  assert.equal(winNoVeil.state.dynasty.heirs[0].madchen?.heat, 4, 'no veil: heat is unchanged');

  const lose = performMadchenOperation(after, HEIR_ID, 'sabotage', TARGET, { roll: 0.999 });
  assert.equal(lose.success, false);
  assert.equal(lose.state.dynasty.heirs[0].madchen?.heat, 7, 'failure heat 14 is halved to 7');
}],
  ['exposure on cycle+4: public zersetzung deed, Chronicle lacuna, +12 suspicion, -4 dominance, +8 displeasure, +10 heat', () => {
  const start = sealed();
  const due = start.chanceryVeils![0].exposesOnCycle;
  assert.equal(due, 9);

  const early = { ...start, cycle: due - 1 };
  assert.equal(stepChanceryVeils(early), early, 'not a cycle early');
  assert.equal(chanceryVeilPendingFor(early, HEIR_ID), true);

  const atDue = { ...start, cycle: due };
  const exposed = stepChanceryVeils(atDue);
  assert.notEqual(exposed, atDue);
  const record = exposed.chanceryVeils?.[0] as ChanceryVeilRecord;
  assert.equal(record.exposed, true);

  assert.equal(exposed.imperialSuspicion, start.imperialSuspicion + CHANCERY_VEIL_EXPOSURE_SUSPICION);
  assert.equal(exposed.dominance, start.dominance - CHANCERY_VEIL_EXPOSURE_DOMINANCE);
  assert.equal(exposed.markusDispleasure, (start.markusDispleasure ?? 0) + CHANCERY_VEIL_EXPOSURE_DISPLEASURE);
  assert.equal(exposed.dynasty.heirs[0].madchen?.heat, CHANCERY_VEIL_EXPOSURE_HEAT);

  const deed = exposed.deeds[exposed.deeds.length - 1];
  assert.equal(deed.kind, 'zersetzung', 'the public brand is a zersetzung deed');
  assert.ok(deed.note.includes('Sexta Vex'), 'the deed names her publicly');

  const entry = exposed.polityChronicle[0];
  assert.equal(entry.id, 'chron_witness_' + due + '_veil_5_' + HEIR_ID);
  assert.equal(entry.headline, 'The Witness Chain Surfaces a Lacuna (§5.3)');
  assert.match(entry.clauseRef ?? '', /§5.3/);
  assert.match(entry.clauseRef ?? '', /§2\.10/);
  assert.ok(entry.body.includes('Sexta Vex'), 'the lacuna names her publicly');
  assert.match(exposed.markusBriefing, /Nomen Indictum/);

  // The blessing is gone once the veil lifts.
  assert.equal(chanceryVeilPendingFor(exposed, HEIR_ID), false);
  assert.equal(chanceryVeilChanceBonus(exposed, HEIR_ID), 0);
  assert.equal(chanceryVeilHeatDelta(exposed, HEIR_ID, 14), 14);
  assert.equal(chanceryVeilViews(exposed)[0].status, 'exposed');

  // Idempotent: a second step changes nothing and never double-charges.
  assert.equal(stepChanceryVeils(exposed), exposed);
  assert.equal(exposed.deeds.length, 1);
}],
  ['exposure heat clamps at 100 and the cycle tail actually runs the step', () => {
  const start = sealed();
  const hot: CampaignState = {
    ...start,
    cycle: 9,
    dynasty: {
      ...start.dynasty,
      heirs: start.dynasty.heirs.map((h) => ({
        ...h,
        madchen: { ...h.madchen!, heat: 96 },
      })),
    },
  };
  const exposed = stepChanceryVeils(hot);
  assert.equal(exposed.dynasty.heirs[0].madchen?.heat, 100);

  // Wired into advanceGlobalCycle: a seal due next cycle surfaces through the real cycle.
  const dueNext = sealed({ cycle: 8 });
  assert.equal(dueNext.chanceryVeils![0].exposesOnCycle, 9);
  const cycled = advanceGlobalCycle(dueNext);
  const record = cycled.chanceryVeils?.find((r) => r.heirId === HEIR_ID);
  assert.equal(record?.exposed, true, 'advanceGlobalCycle runs stepChanceryVeils at the tail');
  assert.ok(cycled.deeds.some((d) => d.kind === 'zersetzung' && d.note.includes('Sexta Vex')));
}],
  ['save normalizer backfills, repairs and caps chanceryVeils (persistence round-trip)', () => {
  const start = sealed();
  const loaded = normalizeCampaign(JSON.parse(JSON.stringify(start)) as CampaignState);
  assert.deepEqual(loaded.chanceryVeils, start.chanceryVeils, 'a sealed veil survives a save/load');

  const fresh = normalizeCampaign(createInitialCampaign(PROFILE));
  assert.deepEqual(fresh.chanceryVeils, [], 'legacy saves read as an empty, defined array');
  assert.equal(Object.prototype.hasOwnProperty.call(fresh, 'chanceryVeils'), true);

  const garbage = normalizeCampaign({ ...campaign(), chanceryVeils: 'not-a-list' } as unknown as CampaignState);
  assert.deepEqual(garbage.chanceryVeils, []);

  const repaired = normalizeCampaign({
    ...campaign(),
    chanceryVeils: [
      { heirId: 'heir_x' },
      { heirId: 'heir_y', cycle: 'x', exposesOnCycle: -3, shielded: 'yes', exposed: 1, declined: true, exposed2: true },
      { heirName: 'no id is dropped' },
    ],
  } as unknown as CampaignState);
  assert.equal(repaired.chanceryVeils?.length, 2);
  const first = repaired.chanceryVeils![0];
  assert.equal(first.id, 'veil_0_heir_x');
  assert.equal(first.heirName, '');
  assert.equal(first.cycle, 0);
  assert.equal(first.exposesOnCycle, 0);
  assert.equal(first.shielded, false);
  assert.equal(first.exposed, false);
  assert.ok(!('unknownField' in first));
  const declined = repaired.chanceryVeils![1];
  assert.equal(declined.declined, true);
  assert.equal(declined.exposesOnCycle, 0);
  assert.equal(declined.exposed, false, 'a declined record can never be exposed');
  assert.equal(declined.shielded, false);

  const many = normalizeCampaign({
    ...campaign(),
    chanceryVeils: Array.from({ length: 20 }, (_, i) => ({ id: 'v' + i, heirId: 'h' + i })),
  } as unknown as CampaignState);
  assert.equal(many.chanceryVeils?.length, CHANCERY_VEIL_MAX_RECORDS);
  assert.equal(many.chanceryVeils?.[0].id, 'v0');
}],
  ['wiring: the Council card carries the four testids and App wires both handlers', () => {
  const root = join(process.cwd(), 'src');
  const council = readFileSync(join(root, 'components/CouncilView.tsx'), 'utf8');
  for (const id of ['chancery-veil-offer', 'chancery-veil-seal', 'chancery-veil-decline', 'chancery-veil-receipt']) {
    assert.ok(council.includes('data-testid="' + id + '"'), 'CouncilView carries ' + id);
  }
  assert.ok(council.includes('onSealChanceryVeil'), 'CouncilView accepts the seal handler');
  assert.ok(council.includes('onDeclineChanceryVeil'), 'CouncilView accepts the decline handler');
  assert.ok(council.includes('isMarkusInPower(campaign)'), 'the card is gated by Markus holding the seat');
  const app = readFileSync(join(root, 'App.tsx'), 'utf8');
  assert.ok(app.includes('onSealChanceryVeil={'), 'App wires the seal handler');
  assert.ok(app.includes('onDeclineChanceryVeil={'), 'App wires the decline handler');
}],
];










test('chanceryVeil.test.ts — 10 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'chanceryVeil.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
