// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 134 — the shadow's bill reaches the ledger the player reads.
 *
 * settleJungenHeat already charged the heat bill and treatJungeDarkness the
 * psychiatrist's fee, but both moved the purse in silence: the Cycle Ledger
 * Digest never named them. This suite pins the persisted ledger slice and the
 * digest notes that print it.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import {
  enrollInJungen,
  jungenHeatLedgerLine,
  jungenPsychiatristLedgerLine,
  settleJungenHeat,
  treatJungeDarkness,
} from './jungenEngine';
import { normalizeCampaign, normalizeJungenCycleLedger } from './saveSystem';
import { buildCycleDigest, captureCycleSnapshot } from '../components/CycleLedgerDigest';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (id: string): DynastyHeir => ({
  id,
  name: 'Octavius ' + id,
  gender: 'male',
  stats: { might: 8, agility: 6, intellect: 10, charisma: 5, cunning: 6, resilience: 4 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Intrigue',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Shadow Intrigue',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
});

const doctor = { hired: true, quality: 2, cycles: 0, treated: [] };

const enrolledState = (heat: number, darkness = 0, dinarii = 200, ids: string[] = ['heir_heat']): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  const seeded: CampaignState = { ...base, dinarii, dynasty: { ...base.dynasty, heirs: ids.map((id) => heir(id)) } };
  let state = seeded;
  for (const id of ids) {
    const res = enrollInJungen(state, id);
    assert.equal(res.ok, true, 'fixture enrolment succeeds: ' + id);
    state = res.state;
  }
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) => (h.jungen ? { ...h, jungen: { ...h.jungen, heat, darkness } } : h)),
    },
  };
};

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['the heat line is the sentence settleJungenHeat returns', () => {
    assert.equal(
      jungenHeatLedgerLine({ billed: 60, charged: 60, cooled: 10 }),
      'The shadow sends its bill: 60 DA of 60 DA heat; the street cools 10.'
    );
    assert.equal(
      jungenHeatLedgerLine({ billed: 60, charged: 5, cooled: 10 }),
      'The shadow sends its bill: 5 DA of 60 DA heat; the street cools 10.'
    );
    assert.equal(
      jungenHeatLedgerLine({ billed: 60, charged: 0, cooled: 10 }),
      'The shadow sends its bill: 60 DA due, the purse is empty; heat cools 10.'
    );
    assert.equal(jungenHeatLedgerLine({ billed: 0, charged: 0, cooled: 10 }), 'The heat cools 10 — no DA due.');
    assert.equal(
      jungenHeatLedgerLine({ billed: Number.NaN, charged: Number.NaN, cooled: 5 }),
      'The heat cools 5 — no DA due.'
    );
    const settled = settleJungenHeat(enrolledState(100, 0, 200));
    assert.equal(settled.message, jungenHeatLedgerLine(settled.state.jungenCycleLedger!.heat!));
  }],
  ['the psychiatrist line names the fee in DA and the session count', () => {
    assert.equal(jungenPsychiatristLedgerLine({ sessions: 1, paid: 25 }), "The family psychiatrist's fee: 25 DA for 1 session.");
    assert.equal(jungenPsychiatristLedgerLine({ sessions: 2, paid: 50 }), "The family psychiatrist's fee: 50 DA for 2 sessions.");
    assert.equal(jungenPsychiatristLedgerLine({ sessions: 0, paid: 0 }), '');
    assert.equal(jungenPsychiatristLedgerLine({ sessions: Number.NaN, paid: 25 }), '');
  }],
  ['settleJungenHeat writes the cycle ledger with the billed charged and cooled figures', () => {
    const state = enrolledState(100, 0, 200);
    const res = settleJungenHeat(state);
    assert.deepEqual(res.state.jungenCycleLedger, {
      cycle: 1,
      heat: { billed: 60, charged: 60, cooled: 10 },
      sons: [{ heirId: 'heir_heat', heat: { billed: 60, charged: 60, cooled: 10 } }],
    });
    assert.equal(res.charged, 60);
    assert.equal(res.billed, 60);
    assert.equal(res.cooled, 10);
    assert.equal(res.state.dinarii, 140);
    assert.equal(res.state.dynasty.heirs[0].jungen?.heat, 90);
    const short = settleJungenHeat(enrolledState(100, 0, 5));
    assert.deepEqual(short.state.jungenCycleLedger, {
      cycle: 1,
      heat: { billed: 60, charged: 5, cooled: 10 },
      sons: [{ heirId: 'heir_heat', heat: { billed: 60, charged: 5, cooled: 10 } }],
    });
    assert.equal(short.state.dinarii, 0);
  }],
  ['a clean house is returned by reference and gains no ledger', () => {
    const state = enrolledState(0, 0, 200);
    const res = settleJungenHeat(state);
    assert.equal(res.state, state);
    assert.equal(res.state.jungenCycleLedger, undefined);
    assert.equal(res.message, '');
  }],
  ['advanceGlobalCycle files the bill under the new cycle and the digest prints it', () => {
    const state = enrolledState(100, 0, 200);
    const snapshot = captureCycleSnapshot(state);
    const next = advanceGlobalCycle(state);
    assert.equal(next.cycle, state.cycle + 1);
    assert.deepEqual(next.jungenCycleLedger, {
      cycle: next.cycle,
      heat: { billed: 60, charged: 60, cooled: 10 },
      sons: [{ heirId: 'heir_heat', heat: { billed: 60, charged: 60, cooled: 10 } }],
    });
    const digest = buildCycleDigest(snapshot, next);
    assert.equal(digest.cycle, next.cycle);
    assert.ok(
      digest.notes.includes('The shadow sends its bill: 60 DA of 60 DA heat; the street cools 10.'),
      'the digest notes should name the shadow bill: ' + JSON.stringify(digest.notes)
    );
  }],
  ['a ledger from an older cycle is not printed', () => {
    const state = enrolledState(100, 0, 200);
    const snapshot = captureCycleSnapshot(state);
    const next = advanceGlobalCycle(state);
    const stale: CampaignState = {
      ...next,
      jungenCycleLedger: { cycle: next.cycle - 1, heat: { billed: 60, charged: 60, cooled: 10 } },
    };
    const digest = buildCycleDigest(snapshot, stale);
    assert.equal(digest.notes.some((n) => n.includes('shadow sends its bill')), false);
    const bare: CampaignState = { ...next, jungenCycleLedger: undefined };
    assert.equal(buildCycleDigest(snapshot, bare).notes.some((n) => n.includes('shadow')), false);
  }],
  ['treatJungeDarkness files the fee under the cycle about to close and a second session accumulates', () => {
    const state: CampaignState = { ...enrolledState(0, 60, 100, ['heir_a', 'heir_b']), familyPsychiatrist: doctor };
    const first = treatJungeDarkness(state, 'heir_a');
    assert.equal(first.ok, true);
    assert.equal(first.state.dinarii, 75);
    assert.deepEqual(first.state.jungenCycleLedger, {
      cycle: state.cycle + 1,
      psychiatrist: { sessions: 1, paid: 25 },
      sons: [{ heirId: 'heir_a', psychiatrist: { sessions: 1, paid: 25 } }],
    });
    assert.match(first.message, /Fee 25 DA paid\.$/);
    const again = treatJungeDarkness(first.state, 'heir_a');
    assert.equal(again.ok, false);
    assert.equal(again.state.jungenCycleLedger, first.state.jungenCycleLedger);
    const second = treatJungeDarkness(first.state, 'heir_b');
    assert.equal(second.ok, true);
    assert.deepEqual(second.state.jungenCycleLedger, {
      cycle: state.cycle + 1,
      psychiatrist: { sessions: 2, paid: 50 },
      sons: [
        { heirId: 'heir_a', psychiatrist: { sessions: 1, paid: 25 } },
        { heirId: 'heir_b', psychiatrist: { sessions: 1, paid: 25 } },
      ],
    });
    assert.equal(second.state.dinarii, 50);
    const snapshot = captureCycleSnapshot(second.state);
    const next = advanceGlobalCycle(second.state);
    const digest = buildCycleDigest(snapshot, next);
    assert.ok(
      digest.notes.includes("The family psychiatrist's fee: 50 DA for 2 sessions."),
      'the digest should print the fee: ' + JSON.stringify(digest.notes)
    );
  }],
  ['fee and heat share one digest when the cycle closes', () => {
    const state: CampaignState = { ...enrolledState(100, 60, 300), familyPsychiatrist: doctor };
    const treated = treatJungeDarkness(state, 'heir_heat');
    assert.equal(treated.ok, true);
    const snapshot = captureCycleSnapshot(treated.state);
    const next = advanceGlobalCycle(treated.state);
    assert.ok(next.jungenCycleLedger?.heat, 'heat ledger present');
    assert.equal(next.jungenCycleLedger?.psychiatrist?.sessions, 1);
    const digest = buildCycleDigest(snapshot, next);
    assert.ok(digest.notes.some((n) => n.includes('shadow sends its bill')));
    assert.ok(digest.notes.includes("The family psychiatrist's fee: 25 DA for 1 session."));
    assert.ok(digest.notes.some((n) => n.includes('DA heat; the street cools 10.')), 'both lines: ' + JSON.stringify(digest.notes));
  }],
  ['the ledger survives a save round-trip and malformed entries are repaired', () => {
    const state = enrolledState(100, 0, 200);
    const next = advanceGlobalCycle(state);
    const clone: CampaignState = JSON.parse(JSON.stringify(next));
    const normalized = normalizeJungenCycleLedger(clone.jungenCycleLedger);
    assert.deepEqual(normalized, next.jungenCycleLedger);
    const reloaded = normalizeCampaign(clone);
    assert.deepEqual(reloaded.jungenCycleLedger, next.jungenCycleLedger, 'normalizeCampaign keeps the ledger');
    assert.deepEqual(
      normalizeJungenCycleLedger({ cycle: 4, heat: { billed: 60, charged: 500, cooled: -3 } }),
      { cycle: 4, heat: { billed: 60, charged: 60, cooled: 0 } }
    );
    assert.deepEqual(
      normalizeJungenCycleLedger({ cycle: 4, psychiatrist: { sessions: -1, paid: 'x' } }),
      { cycle: 4, psychiatrist: { sessions: 0, paid: 0 } }
    );
    assert.equal(normalizeJungenCycleLedger(null), null);
    assert.equal(normalizeJungenCycleLedger('nope'), null);
    assert.equal(normalizeJungenCycleLedger({ cycle: -1, heat: { billed: 1, charged: 1, cooled: 0 } }), null);
    assert.equal(normalizeJungenCycleLedger({ cycle: 2 }), null);
    // The save gate forbids undefined: an old save without a ledger normalizes to null.
    assert.equal(normalizeCampaign(createInitialCampaign(PROFILE)).jungenCycleLedger, null);
  }],
  ['the digest component calls both line helpers over the persisted ledger', () => {
    const source = readFileSync(new URL('../components/CycleLedgerDigest.tsx', import.meta.url), 'utf8');
    for (const token of [
      'jungenHeatLedgerLine',
      'jungenPsychiatristLedgerLine',
      'after.jungenCycleLedger',
      'notes.push(jungenHeatLedgerLine(shadowLedger.heat))',
      'notes.push(jungenPsychiatristLedgerLine(shadowLedger.psychiatrist))',
      'finite(shadowLedger.cycle) === finite(after.cycle)',
    ]) {
      assert.ok(source.includes(token), 'CycleLedgerDigest should carry ' + token);
    }
    const engine = readFileSync(new URL('../game/jungenEngine.ts', import.meta.url), 'utf8');
    assert.ok(engine.includes('jungenCycleLedger: {'), 'settle should write the ledger');
    assert.ok(engine.includes('psychiatrist: psychiatristLedger,'));
    assert.ok(engine.includes('sons: feeSons,'));
  }],
];

test('jungenLedger134.test.ts — ' + CASES.length + ' cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenLedger134.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
