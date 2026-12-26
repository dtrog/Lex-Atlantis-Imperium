// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 139 — the digest names the heaviest share.
 *
 * Wave 138 put the heaviest shareholder on the bronze face and the panel; Wave
 * 139 puts the same sentence into the Cycle Ledger Digest, after the per-son
 * lines, only while this cycle's ledger names one.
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

const heatSon = (heirId: string, billed: number, charged: number, cooled = 10): JungenLedgerSon => ({
  heirId,
  heat: { billed, charged, cooled },
});

/** A bare campaign with the given heirs and a ledger of this cycle's sons. */
const withLedger = (sons: JungenLedgerSon[], ids: string[] = ['heir_a', 'heir_b']): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  const state: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: ids.map((id) => heir(id)) },
  };
  return { ...state, jungenCycleLedger: { cycle: state.cycle, sons } };
};

const SHARE = "The heaviest share of the shadow's bill: Octavius heir_a — 60 DA charged of 60 DA billed.";

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['the digest prints the heaviest-share sentence after the bill and the per-son lines', () => {
    const state = enrolled({ heir_a: 100, heir_b: 50 }, 200);
    const snapshot = captureCycleSnapshot(state);
    const next = advanceGlobalCycle(state);
    const digest = buildCycleDigest(snapshot, next);
    assert.equal(jungenLedgerShareLine(next), SHARE);
    assert.equal(actaDiurnaBoard(next).jungenShareLine, SHARE, 'digest and board name the same son');
    const shareIndex = digest.notes.indexOf(SHARE);
    assert.ok(shareIndex >= 0, 'the digest prints the heaviest share');
    const billIndex = digest.notes.findIndex((n) => n.startsWith('The shadow sends its bill'));
    const sonA = digest.notes.findIndex((n) => n.startsWith('Octavius heir_a: heat'));
    const sonB = digest.notes.findIndex((n) => n.startsWith('Octavius heir_b: heat'));
    assert.ok(billIndex >= 0 && sonA > billIndex && sonB > sonA, 'bill, then the per-son lines in ledger order');
    assert.equal(shareIndex, digest.notes.length - 1, 'the share note is the last ledger note');
    assert.equal(digest.cycle, next.cycle);
  }],

  ['a short purse still names the heaviest shareholder in the digest', () => {
    const settled = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 30));
    const digest = buildCycleDigest(captureCycleSnapshot(settled.state), settled.state);
    const share = "The heaviest share of the shadow's bill: Octavius heir_a — 26 DA charged of 60 DA billed.";
    assert.equal(jungenLedgerShareLine(settled.state), share);
    assert.equal(digest.notes[digest.notes.length - 1], share);
    assert.ok(digest.notes.includes('Octavius heir_b: heat 10 DA billed, 4 DA charged, cooled 10.'));
  }],

  ['a tie keeps ledger order and the digest prints that same name once', () => {
    const state = withLedger([heatSon('heir_b', 60, 60), heatSon('heir_a', 60, 60)]);
    const digest = buildCycleDigest(captureCycleSnapshot(state), state);
    const share = "The heaviest share of the shadow's bill: Octavius heir_b — 60 DA charged of 60 DA billed.";
    assert.equal(jungenLedgerShareLine(state), share);
    assert.equal(digest.notes.filter((n) => n.startsWith('The heaviest share')).length, 1);
    assert.equal(digest.notes[digest.notes.length - 1], share);
  }],

  ['no ledger, a stale ledger or a fee-only ledger adds no heaviest-share note', () => {
    const base = enrolled({ heir_a: 100 }, 200);
    const quiet = buildCycleDigest(captureCycleSnapshot(base), base);
    assert.ok(!quiet.notes.some((n) => n.includes('heaviest share')));
    assert.ok(!quiet.notes.some((n) => n.includes('HEAVIEST SHARE')));
    const settled = settleJungenHeat(base);
    assert.ok(jungenLedgerShareLine(settled.state) !== null, 'the fixture has a share before it is staled');
    const stale = { ...settled.state, cycle: settled.state.cycle + 1 };
    const staleDigest = buildCycleDigest(captureCycleSnapshot(stale), stale);
    assert.ok(!staleDigest.notes.some((n) => n.includes('heaviest share')));
    const feeOnly = {
      ...settled.state,
      jungenCycleLedger: { cycle: settled.state.cycle, psychiatrist: { sessions: 1, paid: 25 } },
    };
    const feeDigest = buildCycleDigest(captureCycleSnapshot(feeOnly), feeOnly);
    assert.ok(feeDigest.notes.includes("The family psychiatrist's fee: 25 DA for 1 session."));
    assert.ok(!feeDigest.notes.some((n) => n.includes('heaviest share')));
    assert.equal(jungenLedgerShareLine(feeOnly), null);
  }],

  ['an unpaid bill (zero charged) is still named in the digest', () => {
    const settled = settleJungenHeat(enrolled({ heir_a: 100 }, 0));
    const share = "The heaviest share of the shadow's bill: Octavius heir_a — 0 DA charged of 60 DA billed.";
    assert.equal(jungenLedgerShareLine(settled.state), share);
    const digest = buildCycleDigest(captureCycleSnapshot(settled.state), settled.state);
    assert.equal(digest.notes[digest.notes.length - 1], share);
  }],

  ['the digest wiring keeps the share note after the per-son loop', () => {
    const source = readFileSync(new URL('../components/CycleLedgerDigest.tsx', import.meta.url), 'utf8');
    assert.ok(source.includes("import { jungenLedgerShareLine } from '../game/jungenStory';"));
    assert.ok(source.includes('const shareLine = jungenLedgerShareLine(after);'));
    assert.ok(source.includes('if (shareLine) notes.push(shareLine);'));
    const loop = source.indexOf('for (const son of shadowLedger.sons ?? []) {');
    const push = source.indexOf('if (shareLine) notes.push(shareLine);');
    assert.ok(loop >= 0 && push > loop, 'the share note follows the per-son lines');
    assert.ok(source.includes('jungenLedgerSonLine, jungenPsychiatristLedgerLine'), 'the Wave 137 import pin still holds');
  }],
];

test('jungenShare139.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenShare139.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
