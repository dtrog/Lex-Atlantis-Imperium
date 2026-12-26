// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 138 — the heaviest shareholder reaches the bronze and the panel.
 *
 * Wave 137 named the son who carries the heaviest share of the shadow's bill
 * on the Acta Diurna board and in the cycle digest. Wave 138 cuts that name
 * into the fourth line of the bronze Acta face, prints it in the Jungen
 * ledger panel, and adds the compact four-line painter layout the face needs.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createInitialCampaign } from './strategyEngine';
import { enrollInJungen, settleJungenHeat } from './jungenEngine';
import { jungenLedgerShareFaceLine, jungenLedgerShareLine, jungenLedgerShareSubject } from './jungenStory';
import { ACTA_FACE_LINE_MAX, actaDiurnaBoard, actaDiurnaInscription } from './actaDiurna';
import JungenOperationsPanel from '../components/JungenOperationsPanel';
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
const withLedger = (
  sons: JungenLedgerSon[] | undefined,
  ids: string[] = ['heir_a', 'heir_b'],
  names: Record<string, string> = {}
): CampaignState => {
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

const settledState = () => settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 200)).state;

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['the share subject names the same heaviest son as the line, with charged and billed figures', () => {
    const settled = settledState();
    assert.deepEqual(jungenLedgerShareSubject(settled), {
      heirId: 'heir_a',
      name: 'Octavius heir_a',
      charged: 60,
      billed: 60,
    });
    assert.equal(
      jungenLedgerShareLine(settled),
      "The heaviest share of the shadow's bill: Octavius heir_a — 60 DA charged of 60 DA billed."
    );
    const short = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 30)).state;
    assert.deepEqual(jungenLedgerShareSubject(short), {
      heirId: 'heir_a',
      name: 'Octavius heir_a',
      charged: 26,
      billed: 60,
    });
  }],

  ['the subject falls back to the heir id and keeps the ledger tie order', () => {
    const missing = withLedger([heatSon('heir_absent', 10, 10)], ['heir_a']);
    assert.deepEqual(jungenLedgerShareSubject(missing), {
      heirId: 'heir_absent',
      name: 'heir_absent',
      charged: 10,
      billed: 10,
    });
    const tie = withLedger([heatSon('heir_b', 10, 10), heatSon('heir_a', 10, 10)]);
    assert.equal(jungenLedgerShareSubject(tie)?.heirId, 'heir_b');
    const byBill = withLedger([heatSon('heir_a', 50, 10), heatSon('heir_b', 30, 10)]);
    assert.equal(jungenLedgerShareSubject(byBill)?.heirId, 'heir_a');
  }],

  ['the face line is the share in a face-sized voice, and null when no share is named', () => {
    assert.equal(
      jungenLedgerShareFaceLine(settledState()),
      'HEAVIEST SHARE — Octavius heir_a: 60 DA charged of 60 DA'
    );
    const short = settleJungenHeat(enrolled({ heir_a: 100, heir_b: 50 }, 30)).state;
    assert.equal(jungenLedgerShareFaceLine(short), 'HEAVIEST SHARE — Octavius heir_a: 26 DA charged of 60 DA');
    const base = withLedger(undefined);
    assert.equal(jungenLedgerShareFaceLine(base), null);
    assert.equal(jungenLedgerShareFaceLine({ ...base, jungenCycleLedger: null }), null);
    assert.equal(
      jungenLedgerShareFaceLine({ ...base, jungenCycleLedger: { cycle: base.cycle + 1, sons: [heatSon('heir_a', 60, 60)] } }),
      null,
      'a ledger from another cycle names no one'
    );
    assert.equal(jungenLedgerShareFaceLine(withLedger([])), null);
    assert.equal(
      jungenLedgerShareFaceLine(withLedger([{ heirId: 'heir_a', psychiatrist: { sessions: 1, paid: 25 } }])),
      null,
      'a fee-only son has no heat share'
    );
  }],

  ['actaDiurnaInscription cuts a fourth line only when this cycle names a heaviest shareholder', () => {
    const settled = settledState();
    const face = actaDiurnaInscription(settled);
    assert.equal(face.lines.length, 4);
    assert.equal(face.lines[3], 'HEAVIEST SHARE — Octavius heir_a: 60 DA charged of 60 DA');
    assert.equal(face.key, face.lines.join('\n'));
    for (const line of face.lines) assert.ok(line.length <= ACTA_FACE_LINE_MAX, 'fits: ' + line);
    const plain = actaDiurnaInscription({ ...settled, jungenCycleLedger: null });
    assert.equal(plain.lines.length, 3, 'no ledger keeps the three-line bronze');
    assert.deepEqual(face.lines.slice(0, 3), plain.lines, 'the first three lines are unchanged');
    assert.notEqual(face.key, plain.key, 'the share line moves the face key');
    const stale = actaDiurnaInscription({ ...settled, cycle: settled.cycle + 1 });
    assert.equal(stale.lines.length, 3, 'a stale ledger names no one');
    assert.equal(actaDiurnaBoard(settled).jungenShareLine, jungenLedgerShareLine(settled));
    assert.equal(actaDiurnaBoard(settled).jungenShareLine?.includes('Octavius heir_a'), true);
  }],

  ['a long share name is clipped at a word boundary and never overruns the face', () => {
    const longName = 'Quintus Flavius Aurelianus Maximus Decimus the Younger';
    const state = withLedger([heatSon('heir_long', 60, 60)], ['heir_long'], { heir_long: longName });
    const face = actaDiurnaInscription(state);
    assert.equal(face.lines.length, 4);
    const line = face.lines[3];
    assert.ok(line.length <= ACTA_FACE_LINE_MAX, `share face line ${line.length} <= ${ACTA_FACE_LINE_MAX}: ${line}`);
    assert.ok(line.startsWith('HEAVIEST SHARE — Quintus Flavius'), line);
    assert.ok(line.endsWith('…'), 'the clipped share line ends in an ellipsis: ' + line);
    assert.ok(!line.includes('undefined') && !line.includes('NaN'));
    const huge = withLedger([heatSon('heir_a', 999999999, 999999999)]);
    for (const l of actaDiurnaInscription(huge).lines) {
      assert.ok(l.length <= ACTA_FACE_LINE_MAX, 'huge figures still fit: ' + l);
    }
  }],

  ['the bronze painter gained a compact four-line layout and kept the three-line one', () => {
    const view = readFileSync(new URL('../components/ImperiumWorld3DView.tsx', import.meta.url), 'utf8');
    assert.ok(view.includes("const [line1 = '', line2 = '', line3 = '', line4 = ''] = lines;"));
    assert.ok(view.includes('const four = lines.length > 3;'));
    assert.ok(view.includes('let size1 = four ? 30 : 34;'));
    assert.ok(view.includes('ctx.fillText(line1, w / 2, four ? 106 : 118);'));
    assert.ok(view.includes('let size2 = four ? 22 : 25;'));
    assert.ok(view.includes('drawActaSpacedText(ctx, line2, w / 2, four ? 152 : 178, track2);'));
    assert.ok(view.includes('let size3 = four ? 20 : 24;'));
    assert.ok(view.includes('ctx.fillText(line3, w / 2, four ? 196 : 226);'));
    assert.ok(view.includes('if (four) {'));
    assert.ok(view.includes('ctx.fillText(line4, w / 2, 240);'));
    assert.ok(view.includes('paintActaFace(actaNextCtx, nextActa.lines);'));
  }],

  ['the inscription source wires the share face line and the panel source carries the share text', () => {
    const actaSource = readFileSync(new URL('./actaDiurna.ts', import.meta.url), 'utf8');
    assert.ok(actaSource.includes('jungenLedgerShareFaceLine,'));
    assert.ok(actaSource.includes('const shareFaceLine = jungenLedgerShareFaceLine(campaign);'));
    assert.ok(actaSource.includes('...(shareFaceLine ? [shareFaceLine] : [])'));
    const panelSource = readFileSync(new URL('../components/JungenOperationsPanel.tsx', import.meta.url), 'utf8');
    assert.ok(panelSource.includes('jungenLedgerShareLine, jungenShadowTier'));
    assert.ok(panelSource.includes('const ledgerShareLine = shadowLedger ? jungenLedgerShareLine(campaign) : null;'));
    assert.ok(panelSource.includes('data-testid="jungen-ledger-share"'));
    assert.ok(panelSource.includes('{ledgerShareLine}'));
    const storySource = readFileSync(new URL('./jungenStory.ts', import.meta.url), 'utf8');
    assert.ok(storySource.includes('export function jungenLedgerShareSubject(campaign: CampaignState): JungenLedgerShareSubject | null {'));
    assert.ok(storySource.includes('export function jungenLedgerShareFaceLine(campaign: CampaignState): string | null {'));
  }],

  ['the Jungen ledger panel renders the heaviest-share line for this cycle only (SSR)', () => {
    const settled = settledState();
    const html = renderToStaticMarkup(React.createElement(JungenOperationsPanel, { campaign: settled }));
    assert.ok(html.includes('data-testid="jungen-ledger-share"'), 'the ledger panel shows the share line');
    assert.ok(html.includes('Octavius heir_a — 60 DA charged of 60 DA billed.'));
    const plain = renderToStaticMarkup(
      React.createElement(JungenOperationsPanel, { campaign: { ...settled, jungenCycleLedger: null } })
    );
    assert.equal(plain.includes('jungen-ledger-share'), false, 'no ledger, no share line');
    const stale = renderToStaticMarkup(
      React.createElement(JungenOperationsPanel, { campaign: { ...settled, cycle: settled.cycle + 1 } })
    );
    assert.equal(stale.includes('jungen-ledger-share'), false, 'a stale ledger shows no share line');
  }],
];

test('jungenShare138.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenShare138.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
