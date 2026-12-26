// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 146 — the settled cycle digest survives a cold load.
 *
 * W2-ECON-145-01: after a cycle settles its digest is stored on the campaign
 * (lastCycleDigest), the save normaliser keeps it, and the Jungen ledger
 * panel can reopen it after a cold load. The AppDriver proof is
 * tests/e2e/jungen-ledger-digest-proof.mjs; this suite pins the pure seam.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import { enrollInJungen } from './jungenEngine';
import { buildCycleDigest, captureCycleSnapshot, persistCycleDigest } from '../components/CycleLedgerDigest';
import { normalizeCampaign, normalizeSettledCycleDigest } from './saveSystem';
import type { CampaignState, DynastyHeir, SettledCycleDigest } from './types';
import JungenOperationsPanel from '../components/JungenOperationsPanel';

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

const sampleDigest = (cycle: number): SettledCycleDigest => ({
  cycle,
  rows: [{ label: 'Denarii', text: '−23 DA' }],
  notes: ["The family psychiatrist's fee: 25 DA for 1 session."],
});

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['persistCycleDigest files the built digest on the campaign without mutating next', () => {
    const state = enrolled({ heir_a: 100, heir_b: 50 }, 200);
    const snapshot = captureCycleSnapshot(state);
    const next = advanceGlobalCycle(state);
    const digest = buildCycleDigest(snapshot, next);
    assert.equal(digest.cycle, next.cycle);
    assert.ok(digest.notes.some((n) => n.includes("heaviest share of the shadow's bill")), 'the settled ledger shows in the notes');
    const stored = persistCycleDigest(next, digest);
    assert.deepEqual(stored.lastCycleDigest, digest);
    assert.equal(next.lastCycleDigest, undefined, 'persistCycleDigest returns a copy, it does not mutate next');
    assert.equal(stored.dinarii, next.dinarii);
    assert.equal(stored.cycle, next.cycle);
    const reloaded = normalizeCampaign(stored);
    assert.deepEqual(reloaded.lastCycleDigest, digest, 'a normalise round trip keeps the digest verbatim');
  }],

  ['normalizeSettledCycleDigest rejects junk and bounds the record', () => {
    assert.equal(normalizeSettledCycleDigest(null), null);
    assert.equal(normalizeSettledCycleDigest('nope'), null);
    assert.equal(normalizeSettledCycleDigest({}), null);
    assert.equal(normalizeSettledCycleDigest({ cycle: -1, notes: ['x'] }), null);
    assert.equal(normalizeSettledCycleDigest({ cycle: 'two', notes: ['x'] }), null);
    assert.equal(normalizeSettledCycleDigest({ cycle: 2, rows: [], notes: [] }), null);
    const valid = {
      cycle: 3.9,
      rows: [{ label: 'Denarii', text: '+5 DA' }, { label: '', text: 'x' }, { label: 'A', text: '' }, 7],
      notes: ['a', '', 42, 'b'],
    };
    assert.deepEqual(normalizeSettledCycleDigest(valid), {
      cycle: 3,
      rows: [{ label: 'Denarii', text: '+5 DA' }],
      notes: ['a', 'b'],
    });
    const big = normalizeSettledCycleDigest({
      cycle: 1,
      rows: Array.from({ length: 50 }, (_, i) => ({ label: 'L' + i, text: '+1' })),
      notes: Array.from({ length: 100 }, (_, i) => 'n' + i),
    })!;
    assert.equal(big.rows.length, 24);
    assert.equal(big.notes.length, 64);
    const clipped = normalizeSettledCycleDigest({
      cycle: 1,
      rows: [{ label: 'a'.repeat(200), text: 'b'.repeat(100) }],
      notes: ['c'.repeat(600)],
    })!;
    assert.equal(clipped.rows[0].label.length, 120);
    assert.equal(clipped.rows[0].text.length, 60);
    assert.equal(clipped.notes[0].length, 500);
  }],

  ['a legacy campaign without a digest normalises to null, never undefined', () => {
    const norm = normalizeCampaign(createInitialCampaign(PROFILE));
    assert.equal(norm.lastCycleDigest, null);
    assert.ok(Object.prototype.hasOwnProperty.call(norm, 'lastCycleDigest'));
    const stripped: Record<string, unknown> = { ...norm };
    delete stripped.lastCycleDigest;
    assert.equal(normalizeCampaign(stripped as unknown as CampaignState).lastCycleDigest, null);
    assert.equal(
      normalizeCampaign({ ...norm, lastCycleDigest: { cycle: 'oops' } } as unknown as CampaignState).lastCycleDigest,
      null,
      'a corrupt digest is dropped, not thrown'
    );
    assert.deepEqual(normalizeCampaign({ ...norm, lastCycleDigest: sampleDigest(3) }).lastCycleDigest, sampleDigest(3));
  }],

  ['the reopen button is rendered from the panel only when a same-cycle digest and handler exist', () => {
    const state = enrolled({ heir_a: 100 }, 200);
    const snapshot = captureCycleSnapshot(state);
    const next = advanceGlobalCycle(state);
    const digest = buildCycleDigest(snapshot, next);
    const stored = persistCycleDigest(next, digest);
    const render = (campaign: CampaignState, withHandler = true) =>
      renderToStaticMarkup(
        React.createElement(JungenOperationsPanel, {
          campaign,
          ...(withHandler ? { onReopenCycleDigest: () => {} } : {}),
        })
      );
    const html = render(stored);
    assert.ok(html.includes('data-testid="jungen-reopen-digest"'), 'the ledger panel offers the reopen button');
    assert.ok(html.includes('Reopen the cycle ' + digest.cycle + ' digest'));
    assert.ok(!render(stored, false).includes('data-testid="jungen-reopen-digest"'), 'no handler, no button');
    assert.ok(!render(next).includes('data-testid="jungen-reopen-digest"'), 'no stored digest, no button');
    assert.ok(
      !render({ ...stored, lastCycleDigest: { ...digest, cycle: digest.cycle + 9 } }).includes('data-testid="jungen-reopen-digest"'),
      'a digest from another cycle is not offered'
    );
  }],

  ['the source wires the digest through App, PolityView and the Jungen ledger panel', () => {
    const app = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
    const polity = readFileSync(new URL('../components/PolityView.tsx', import.meta.url), 'utf8');
    const panel = readFileSync(new URL('../components/JungenOperationsPanel.tsx', import.meta.url), 'utf8');
    const digest = readFileSync(new URL('../components/CycleLedgerDigest.tsx', import.meta.url), 'utf8');
    assert.ok(app.includes('const digest = buildCycleDigest(snapshot, next);'));
    assert.ok(app.includes('setCycleDigest(digest);'));
    assert.ok(app.includes('setCampaign(persistCycleDigest(next, digest));'));
    assert.ok(!app.includes('setCycleDigest(buildCycleDigest(snapshot, next))'), 'the old transient-only write is gone');
    assert.ok(app.includes('onReopenCycleDigest={setCycleDigest}'));
    assert.ok(polity.includes('onReopenCycleDigest?: (digest: CycleDigest) => void;'));
    assert.ok(polity.includes('onReopenCycleDigest={onReopenCycleDigest}'));
    assert.ok(panel.includes('data-testid="jungen-reopen-digest"'));
    assert.ok(panel.includes('onClick={() => onReopenCycleDigest(reopenableDigest)}'));
    assert.ok(panel.includes('campaign.lastCycleDigest.cycle === cycleNow'));
    assert.ok(digest.includes('export function persistCycleDigest('));
    assert.ok(digest.includes('lastCycleDigest: digest'));
  }],

  ['the save map normalises lastCycleDigest through the dedicated normaliser', () => {
    const source = readFileSync(new URL('./saveSystem.ts', import.meta.url), 'utf8');
    assert.ok(source.includes('lastCycleDigest: (value) => normalizeSettledCycleDigest(value),'));
    assert.ok(source.includes('export function normalizeSettledCycleDigest(value: unknown): SettledCycleDigest | null'));
  }],
];

test('jungenDigest146.test.ts — ' + CASES.length + ' cases', async () => {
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
    failures.length + ' of ' + CASES.length + ' case(s) failed in jungenDigest146.test.ts:' + String.fromCharCode(10) + lines.join(String.fromCharCode(10)),
    { cause: failures.map(({ error }) => error) }
  );
});
