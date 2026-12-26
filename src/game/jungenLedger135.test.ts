// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 135 — the ledger is read aloud: per-son bills and an Acta whisper.
 *
 * Wave 134 persisted one aggregate JungenCycleLedger slice (heat totals and a
 * psychiatrist total) that only the Cycle Ledger Digest printed. Wave 135 adds
 * the per-son split (sons[]), the jungenLedgerSonLine wording, a jungenLedgerActaLine
 * for the Acta Diurna board and the shadow-ledger block of the Jungen panel.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import {
  enrollInJungen,
  jungenHeatLedgerLine,
  jungenLedgerSonLine,
  jungenPsychiatristLedgerLine,
  settleJungenHeat,
  treatJungeDarkness,
} from './jungenEngine';
import { jungenLedgerActaLine, jungenLedgerShareLine } from './jungenStory';
import { actaDiurnaBoard } from './actaDiurna';
import { normalizeCampaign, normalizeJungenCycleLedger } from './saveSystem';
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

const enrolled = (heats: Record<string, number>, dinarii = 200, darkness: Record<string, number> = {}): CampaignState => {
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
        h.jungen ? { ...h, jungen: { ...h.jungen, heat: heats[h.id] ?? 0, darkness: darkness[h.id] ?? 0 } } : h
      ),
    },
  };
};

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['settleJungenHeat shares the charged purse son by son, pro-rata by bill', () => {
    const full = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 200));
    assert.equal(full.state.dinarii, 130);
    assert.deepEqual(full.state.jungenCycleLedger, {
      cycle: 1,
      heat: { billed: 70, charged: 70, cooled: 20 },
      sons: [
        { heirId: 'heir_a', heat: { billed: 60, charged: 60, cooled: 10 } },
        { heirId: 'heir_b', heat: { billed: 10, charged: 10, cooled: 10 } },
      ],
    });
    const short = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 30));
    assert.equal(short.state.dinarii, 0);
    // Wave 136 — the 30 DA purse is shared by bill: 60/70*30 = 25.7 and
    // 10/70*30 = 4.3; the largest remainder takes the odd DA → 26 and 4.
    assert.deepEqual(short.state.jungenCycleLedger?.sons, [
      { heirId: 'heir_a', heat: { billed: 60, charged: 26, cooled: 10 } },
      { heirId: 'heir_b', heat: { billed: 10, charged: 4, cooled: 10 } },
    ]);
  }],

  ['a son with no heat is left out of the ledger while the totals still add up', () => {
    const settled = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 0 }, 200));
    assert.deepEqual(settled.state.jungenCycleLedger?.sons?.map((s) => s.heirId), ['heir_a']);
    assert.equal(settled.state.jungenCycleLedger?.heat?.billed, 60);
    const ledger = settled.state.jungenCycleLedger!;
    assert.equal(
      ledger.sons!.reduce((n, s) => n + (s.heat?.billed ?? 0), 0),
      ledger.heat!.billed,
      'son bills should add up to the total billed'
    );
    assert.equal(
      ledger.sons!.reduce((n, s) => n + (s.heat?.charged ?? 0), 0),
      ledger.heat!.charged,
      'son charges should add up to the total charged'
    );
    assert.equal(
      ledger.sons!.reduce((n, s) => n + (s.heat?.cooled ?? 0), 0),
      ledger.heat!.cooled,
      'son cooling should add up to the total cooling'
    );
  }],

  ['the psychiatrist fee is carried son by son and accumulates across sons', () => {
    const state: CampaignState = {
      ...enrolled({ heir_a: 0, heir_b: 0 }, 200, { heir_a: 60, heir_b: 60 }),
      familyPsychiatrist: doctor,
    };
    const first = treatJungeDarkness(state, 'heir_a');
    assert.equal(first.ok, true);
    assert.deepEqual(first.state.jungenCycleLedger?.sons, [
      { heirId: 'heir_a', psychiatrist: { sessions: 1, paid: 25 } },
    ]);
    assert.deepEqual(first.state.jungenCycleLedger?.psychiatrist, { sessions: 1, paid: 25 });
    const second = treatJungeDarkness(first.state, 'heir_b');
    assert.equal(second.ok, true);
    assert.deepEqual(second.state.jungenCycleLedger?.sons, [
      { heirId: 'heir_a', psychiatrist: { sessions: 1, paid: 25 } },
      { heirId: 'heir_b', psychiatrist: { sessions: 1, paid: 25 } },
    ]);
    assert.deepEqual(second.state.jungenCycleLedger?.psychiatrist, { sessions: 2, paid: 50 });
  }],

  ['the settle after a treatment merges the fee and the heat into one son line', () => {
    const state: CampaignState = {
      ...enrolled({ heir_a: 100 }, 300, { heir_a: 60 }),
      familyPsychiatrist: doctor,
    };
    const treated = treatJungeDarkness(state, 'heir_a');
    assert.equal(treated.ok, true);
    assert.equal(treated.state.jungenCycleLedger?.cycle, state.cycle + 1);
    const next = advanceGlobalCycle(treated.state);
    assert.equal(next.cycle, state.cycle + 1);
    assert.deepEqual(next.jungenCycleLedger, {
      cycle: next.cycle,
      heat: { billed: 60, charged: 60, cooled: 10 },
      psychiatrist: { sessions: 1, paid: 25 },
      sons: [
        {
          heirId: 'heir_a',
          heat: { billed: 60, charged: 60, cooled: 10 },
          psychiatrist: { sessions: 1, paid: 25 },
        },
      ],
    });
  }],

  ['jungenLedgerSonLine speaks for one son in the ledger wording', () => {
    assert.equal(
      jungenLedgerSonLine(
        { heirId: 'heir_a', heat: { billed: 60, charged: 60, cooled: 10 }, psychiatrist: { sessions: 1, paid: 25 } },
        'Aurelia-VII'
      ),
      'Aurelia-VII: heat 60 DA billed, 60 DA charged, cooled 10; psychiatrist 1 session, 25 DA.'
    );
    assert.equal(
      jungenLedgerSonLine(
        { heirId: 'heir_a', heat: { billed: 60, charged: 60, cooled: 10 }, psychiatrist: { sessions: 2, paid: 50 } },
        'Aurelia-VII'
      ),
      'Aurelia-VII: heat 60 DA billed, 60 DA charged, cooled 10; psychiatrist 2 sessions, 50 DA.'
    );
    assert.equal(
      jungenLedgerSonLine({ heirId: 'heir_x', psychiatrist: { sessions: 1, paid: 25 } }, ''),
      'heir_x: psychiatrist 1 session, 25 DA.'
    );
    assert.equal(
      jungenLedgerSonLine({ heirId: 'heir_x', heat: { billed: 60, charged: 0, cooled: 10 } }, 'Quintus'),
      'Quintus: heat 60 DA billed, 0 DA charged, cooled 10.'
    );
    assert.equal(jungenLedgerSonLine({ heirId: 'heir_x' }, 'Quintus'), 'Quintus: no bill this cycle.');
    assert.equal(
      jungenLedgerSonLine({ heirId: 'x', heat: { billed: Number.NaN, charged: Number.NaN, cooled: Number.NaN } }, 'Nobody'),
      'Nobody: heat 0 DA billed, 0 DA charged, cooled 0.'
    );
  }],

  ['jungenLedgerActaLine is printed only while the ledger owns the current cycle', () => {
    const base = enrolled({ heir_a: 100 }, 200);
    assert.equal(jungenLedgerActaLine(base), null);
    const settled = settleJungenHeat(base);
    assert.equal(jungenLedgerActaLine(settled.state), jungenHeatLedgerLine({ billed: 60, charged: 60, cooled: 10 }));
    assert.equal(jungenLedgerActaLine({ ...settled.state, cycle: settled.state.cycle + 1 }), null);
    const both: CampaignState = {
      ...settled.state,
      jungenCycleLedger: {
        ...settled.state.jungenCycleLedger!,
        psychiatrist: { sessions: 2, paid: 50 },
      },
    };
    assert.equal(
      jungenLedgerActaLine(both),
      jungenHeatLedgerLine({ billed: 60, charged: 60, cooled: 10 }) +
        ' ' +
        jungenPsychiatristLedgerLine({ sessions: 2, paid: 50 })
    );
    assert.equal(
      jungenLedgerActaLine({
        ...base,
        jungenCycleLedger: { cycle: base.cycle, psychiatrist: { sessions: 1, paid: 25 } },
      }),
      "The family psychiatrist's fee: 25 DA for 1 session."
    );
    assert.equal(
      jungenLedgerActaLine({ ...base, jungenCycleLedger: { cycle: base.cycle, psychiatrist: { sessions: 0, paid: 0 } } }),
      null
    );
    assert.equal(jungenLedgerActaLine({ ...base, jungenCycleLedger: null }), null);
  }],

  ['actaDiurnaBoard prints the shadow ledger as the fifth line and its heaviest share as the sixth', () => {
    const settled = settleJungenHeat(enrolled({ heir_a: 100 }, 200));
    const board = actaDiurnaBoard(settled.state);
    assert.equal(board.jungenLedgerLine, jungenHeatLedgerLine(settled.state.jungenCycleLedger!.heat!));
    assert.equal(board.lines.length, 6);
    assert.equal(board.lines[4], board.jungenLedgerLine);
    assert.equal(board.lines[5], board.jungenShareLine);
    assert.equal(board.jungenShareLine, jungenLedgerShareLine(settled.state));
    assert.equal(board.jungenLedgerLine, jungenLedgerActaLine(settled.state));
    const quiet = actaDiurnaBoard(enrolled({ heir_a: 100 }, 200));
    assert.equal(quiet.jungenLedgerLine, null);
    assert.equal(quiet.jungenShareLine, null);
    assert.equal(quiet.lines.length, 4);
    const stale = actaDiurnaBoard({ ...settled.state, cycle: settled.state.cycle + 1 });
    assert.equal(stale.jungenLedgerLine, null);
    assert.equal(stale.jungenShareLine, null);
    assert.equal(stale.lines.length, 4);
  }],

  ['normalizeJungenCycleLedger keeps the sons and repairs malformed entries', () => {
    const state = advanceGlobalCycle(enrolled({ heir_a: 100 }, 200));
    const normalized = normalizeJungenCycleLedger(JSON.parse(JSON.stringify(state.jungenCycleLedger)));
    assert.deepEqual(normalized, state.jungenCycleLedger);
    const reloaded = normalizeCampaign(JSON.parse(JSON.stringify(state)));
    assert.deepEqual(reloaded.jungenCycleLedger, state.jungenCycleLedger);
    const junk = normalizeJungenCycleLedger({
      cycle: 4,
      heat: { billed: 60, charged: 60, cooled: 10 },
      sons: [
        { heirId: 'a', heat: { billed: 60, charged: 500, cooled: -3 } },
        { heirId: 'a', heat: { billed: 1, charged: 1, cooled: 1 } },
        { heirId: '   ', heat: { billed: 10, charged: 10, cooled: 0 } },
        { heirId: 'b', psychiatrist: { sessions: 1, paid: 25 } },
        { heirId: 'c' },
        'junk',
      ],
    });
    assert.deepEqual(junk?.sons, [
      { heirId: 'a', heat: { billed: 60, charged: 60, cooled: 0 } },
      { heirId: 'b', psychiatrist: { sessions: 1, paid: 25 } },
    ]);
    assert.deepEqual(
      normalizeJungenCycleLedger({ cycle: 4, sons: [{ heirId: 'a', heat: { billed: 10, charged: 10, cooled: 0 } }] }),
      { cycle: 4, sons: [{ heirId: 'a', heat: { billed: 10, charged: 10, cooled: 0 } }] }
    );
  }],

  ['the Jungen panel prints the shadow ledger totals and each son line', () => {
    const panel = readFileSync(new URL('../components/JungenOperationsPanel.tsx', import.meta.url), 'utf8');
    for (const token of [
      'data-testid="jungen-ledger"',
      'jungen-ledger-total',
      'jungen-ledger-son-',
      'Shadow ledger · cycle {shadowLedger.cycle}',
      'jungenLedgerSonLine(son, boys.find((b) => b.id === son.heirId)?.name ?? \'\')',
      'jungenHeatLedgerLine(shadowLedger.heat)',
      'jungenPsychiatristLedgerLine(shadowLedger.psychiatrist)',
      'Math.floor(campaign.jungenCycleLedger.cycle) === cycleNow',
      'jungenLedgerSonLine,',
    ]) {
      assert.ok(panel.includes(token), 'JungenOperationsPanel should carry ' + token);
    }
    const acta = readFileSync(new URL('./actaDiurna.ts', import.meta.url), 'utf8');
    assert.ok(acta.includes('if (jungenLedgerLine) lines.push(jungenLedgerLine);'));
    assert.ok(acta.includes('jungenLedgerLine,'));
    const story = readFileSync(new URL('./jungenStory.ts', import.meta.url), 'utf8');
    assert.ok(story.includes('export function jungenLedgerActaLine(campaign: CampaignState): string | null {'));
    const engine = readFileSync(new URL('./jungenEngine.ts', import.meta.url), 'utf8');
    assert.ok(engine.includes('export function jungenLedgerSonLine(son: JungenLedgerSon, name: string): string {'));
  }],
];

test('jungenLedger135.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenLedger135.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
