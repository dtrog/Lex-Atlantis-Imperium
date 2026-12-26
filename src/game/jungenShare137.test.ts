// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 137 — the shadow's heaviest share is named.
 *
 * Wave 136 shares a short heat purse by bill, but the split was only visible
 * as raw sons[] numbers. Wave 137 names the son who carried the heaviest
 * share on the Acta Diurna board and prints one digest line per son.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import { enrollInJungen, settleJungenHeat } from './jungenEngine';
import { jungenLedgerShareLine } from './jungenStory';
import { actaDiurnaBoard } from './actaDiurna';
import { buildCycleDigest, captureCycleSnapshot } from '../components/CycleLedgerDigest';
import type { CampaignState, DynastyHeir, JungenLedgerSon } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (id: string, name = 'Octavius ' + id): DynastyHeir => ({
  id,
  name,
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

const enrolled = (heats: Record<string, number>, dinarii = 200): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  const ids = Object.keys(heats);
  let state: CampaignState = { ...base, dinarii, dynasty: { ...base.dynasty, heirs: ids.map((id) => heir(id)) } };
  for (const id of ids) {
    const res = enrollInJungen(state, id);
    assert.equal(res.ok, true, 'fixture enrolment succeeds: ' + id);
    state = res.state;
  }
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) =>
        h.jungen ? { ...h, jungen: { ...h.jungen, heat: heats[h.id] ?? 0 } } : h
      ),
    },
  };
};

/** A bare campaign with the given heirs and a ledger of this cycle's sons. */
const withLedger = (sons: JungenLedgerSon[] | undefined, ids: string[] = ['heir_a', 'heir_b'], names: Record<string, string> = {}): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: ids.map((id) => heir(id, names[id])) },
  };
  return { ...state, jungenCycleLedger: { cycle: state.cycle, ...(sons ? { sons } : {}) } };
};

const heatSon = (heirId: string, billed: number, charged: number, cooled = 10): JungenLedgerSon => ({
  heirId,
  heat: { billed, charged, cooled },
});

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['the heaviest share is the son charged the most, named by his own name', () => {
    const settled = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 200));
    assert.deepEqual(
      settled.state.jungenCycleLedger?.sons,
      [heatSon('heir_a', 60, 60), heatSon('heir_b', 10, 10)],
      'the fixture must hold a two-son split'
    );
    assert.equal(
      jungenLedgerShareLine(settled.state),
      "The heaviest share of the shadow's bill: Octavius heir_a — 60 DA charged of 60 DA billed."
    );
  }],

  ['a short purse names the son whose share was cut most, with the charged and billed figures', () => {
    const settled = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 30));
    assert.deepEqual(settled.state.jungenCycleLedger?.sons, [heatSon('heir_a', 60, 26), heatSon('heir_b', 10, 4)]);
    assert.equal(
      jungenLedgerShareLine(settled.state),
      "The heaviest share of the shadow's bill: Octavius heir_a — 26 DA charged of 60 DA billed."
    );
  }],

  ['ties fall to the larger bill, then to the earlier heir in the ledger', () => {
    const equalCharged = withLedger([heatSon('heir_a', 50, 10), heatSon('heir_b', 30, 10)]);
    assert.equal(
      jungenLedgerShareLine(equalCharged),
      "The heaviest share of the shadow's bill: Octavius heir_a — 10 DA charged of 50 DA billed."
    );
    const equalBoth = withLedger([heatSon('heir_b', 10, 10), heatSon('heir_a', 10, 10)]);
    assert.equal(
      jungenLedgerShareLine(equalBoth),
      "The heaviest share of the shadow's bill: Octavius heir_b — 10 DA charged of 10 DA billed.",
      'equal charged and billed: the earlier ledger entry keeps the line'
    );
  }],

  ['no ledger, a stale cycle, or sons without a heat bill yield no line', () => {
    const base = withLedger(undefined);
    assert.equal(jungenLedgerShareLine(base), null);
    assert.equal(jungenLedgerShareLine({ ...base, jungenCycleLedger: null }), null);
    assert.equal(jungenLedgerShareLine({ ...base, jungenCycleLedger: { cycle: base.cycle + 1, sons: [heatSon('heir_a', 60, 60)] } }), null, 'a ledger from another cycle');
    assert.equal(jungenLedgerShareLine(withLedger([])), null);
    assert.equal(jungenLedgerShareLine(withLedger([{ heirId: 'heir_a', psychiatrist: { sessions: 1, paid: 25 } }])), null, 'a fee-only son has no heat share');
    assert.equal(jungenLedgerShareLine(withLedger([{ heirId: 'heir_a' }])), null);
  }],

  ['a missing heir record falls back to the son id and names are trimmed', () => {
    const ghost = withLedger([heatSon('ghost_son', 30, 30)], ['ghost_son']); // the heir record is void of this id
    assert.equal(ghost.dynasty.heirs.length, 1);
    assert.equal(
      jungenLedgerShareLine(ghost),
      "The heaviest share of the shadow's bill: Octavius ghost_son — 30 DA charged of 30 DA billed."
    );
    const missing = withLedger([heatSon('ghost_son', 30, 30)], []);
    assert.equal(jungenLedgerShareLine(missing), "The heaviest share of the shadow's bill: ghost_son — 30 DA charged of 30 DA billed.");
    const spaced = withLedger([heatSon('heir_a', 30, 30)], ['heir_a'], { heir_a: '  Lucius Vex  ' });
    assert.equal(
      jungenLedgerShareLine(spaced),
      "The heaviest share of the shadow's bill: Lucius Vex — 30 DA charged of 30 DA billed."
    );
  }],

  ['malformed charged and billed counts are floored and never negative', () => {
    const broken = withLedger([{ heirId: 'heir_a', heat: { billed: Number.NaN, charged: -5, cooled: 10 } }, heatSon('heir_b', 20.9, 3.7)]);
    assert.equal(
      jungenLedgerShareLine(broken),
      "The heaviest share of the shadow's bill: Octavius heir_b — 3 DA charged of 20 DA billed."
    );
    const zeroes = withLedger([{ heirId: 'heir_a', heat: { billed: Number.NaN, charged: Number.NaN, cooled: 10 } }], ['heir_a']);
    assert.equal(jungenLedgerShareLine(zeroes), "The heaviest share of the shadow's bill: Octavius heir_a — 0 DA charged of 0 DA billed.");
  }],

  ['the cycle digest prints one named line per son after the total bill', () => {
    const state = enrolled({ heir_a: 100, heir_b: 50 }, 200);
    const snapshot = captureCycleSnapshot(state);
    const next = advanceGlobalCycle(state);
    assert.equal(next.jungenCycleLedger?.cycle, next.cycle);
    const digest = buildCycleDigest(snapshot, next);
    const totalAt = digest.notes.indexOf('The shadow sends its bill: 70 DA of 70 DA heat; the street cools 20.');
    const aAt = digest.notes.indexOf('Octavius heir_a: heat 60 DA billed, 60 DA charged, cooled 10.');
    const bAt = digest.notes.indexOf('Octavius heir_b: heat 10 DA billed, 10 DA charged, cooled 10.');
    assert.ok(totalAt >= 0, 'total note: ' + JSON.stringify(digest.notes));
    assert.ok(aAt > totalAt, 'son a after total: ' + JSON.stringify(digest.notes));
    assert.ok(bAt > totalAt, 'son b after total: ' + JSON.stringify(digest.notes));
    assert.ok(aAt < bAt, 'sons keep their ledger order');
  }],

  ['a stale or absent ledger adds no son line to the digest', () => {
    const state = enrolled({ heir_a: 100, heir_b: 50 }, 200);
    const snapshot = captureCycleSnapshot(state);
    const next = advanceGlobalCycle(state);
    assert.ok(next.jungenCycleLedger);
    const stale: CampaignState = { ...next, jungenCycleLedger: { ...next.jungenCycleLedger!, cycle: next.cycle - 1 } };
    const noSons = buildCycleDigest(snapshot, stale).notes;
    assert.equal(noSons.some((n) => n.includes(': heat ')), false, JSON.stringify(noSons));
    const absent = buildCycleDigest(snapshot, { ...next, jungenCycleLedger: undefined }).notes;
    assert.equal(absent.some((n) => n.includes('Octavius heir_a: heat')), false, JSON.stringify(absent));
  }],

  ['the Acta Diurna board carries the share line as its sixth line after the ledger line', () => {
    const settled = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 200));
    const board = actaDiurnaBoard(settled.state);
    assert.equal(board.lines.length, 6);
    assert.equal(board.lines[4], board.jungenLedgerLine);
    assert.equal(board.lines[5], board.jungenShareLine);
    assert.equal(board.jungenShareLine, jungenLedgerShareLine(settled.state));
    assert.equal(board.jungenShareLine, "The heaviest share of the shadow's bill: Octavius heir_a — 60 DA charged of 60 DA billed.");
    const quiet = actaDiurnaBoard(enrolled({ heir_a: 100, heir_b: 50 }, 200));
    assert.equal(quiet.jungenShareLine, null);
    assert.equal(quiet.lines.length, 4);
    const stale = actaDiurnaBoard({ ...settled.state, cycle: settled.state.cycle + 1 });
    assert.equal(stale.jungenShareLine, null);
    assert.equal(stale.lines.length, 4);
  }],

  ['the digest and the Acta board name the same heaviest shareholder, and the wiring is in source', () => {
    const state = enrolled({ heir_a: 100, heir_b: 50 }, 200);
    const snapshot = captureCycleSnapshot(state);
    const next = advanceGlobalCycle(state);
    const digest = buildCycleDigest(snapshot, next);
    const board = actaDiurnaBoard(next);
    assert.equal(board.jungenShareLine, jungenLedgerShareLine(next));
    assert.ok(digest.notes.includes('Octavius heir_a: heat 60 DA billed, 60 DA charged, cooled 10.'));
    assert.ok(board.jungenShareLine?.includes('Octavius heir_a'));
    const digestSource = readFileSync(new URL('../components/CycleLedgerDigest.tsx', import.meta.url), 'utf8');
    assert.ok(digestSource.includes('jungenLedgerSonLine, jungenPsychiatristLedgerLine'));
    assert.ok(digestSource.includes('for (const son of shadowLedger.sons ?? []) {'));
    assert.ok(digestSource.includes('notes.push(jungenLedgerSonLine(son, heir?.name ?? son.heirId));'));
    const actaSource = readFileSync(new URL('./actaDiurna.ts', import.meta.url), 'utf8');
    assert.ok(actaSource.includes('if (jungenShareLine) lines.push(jungenShareLine);'));
    assert.ok(actaSource.includes('jungenShareLine,'));
    const storySource = readFileSync(new URL('./jungenStory.ts', import.meta.url), 'utf8');
    assert.ok(storySource.includes('export function jungenLedgerShareLine(campaign: CampaignState): string | null {'));
  }],
];

test('jungenShare137.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenShare137.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
