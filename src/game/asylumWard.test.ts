// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 82 — Asylum Isle ward board (W2-PSYCH-06).
 * The world dossier must mirror the Polity asylum card: every inmate by name,
 * psyche and twin-aware condition; an empty ward says so.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { asylumWardBoard } from './asylumWard';
import { createInitialCampaign } from './strategyEngine';
import { psychStateLabel, stateOf } from './officePractices';
import type { AsylumInmate, CampaignState, Slave } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const inmate = (overrides: Partial<AsylumInmate> = {}): AsylumInmate => ({
  id: 'inmate_82',
  name: 'Mad Livia',
  originKind: 'citizen',
  originId: 'cit_82',
  psyche: 50,
  disorder: 'Asylum Melancholy',
  criminalRecord: 30,
  institutionalized: true,
  enslaved: false,
  tortured: false,
  committedCycle: 1,
  ...overrides,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 82 — an empty ward reads as empty', () => {
  const board = asylumWardBoard(createInitialCampaign(PROFILE));
  assert.equal(board.count, 0);
  assert.deepEqual(board.lines, []);
  assert.equal(board.emptyLine, 'The ward is empty. No minds await the Medicus.');
}],
  ['Wave 82 — the board mirrors the Polity card wording (psyche · condition)', () => {
  const campaign: CampaignState = {
    ...createInitialCampaign(PROFILE),
    asylumInmates: [inmate({ psychState: 'feral', psyche: 40 })],
  };
  const board = asylumWardBoard(campaign);
  assert.equal(board.count, 1);
  assert.equal(board.emptyLine, null);
  const line = board.lines[0];
  assert.equal(line.id, 'inmate_82');
  assert.equal(line.name, 'Mad Livia');
  assert.equal(line.disorder, 'Asylum Melancholy');
  assert.equal(line.detail, `psyche 40 · ${psychStateLabel(stateOf(campaign, 'inmate_82'))}`);
  assert.ok(line.detail.includes('Feral'), 'the condition label is the shared one');
}],
  ['Wave 82 — an enslaved inmate reads its twin condition and is marked enslaved', () => {
  const campaign: CampaignState = {
    ...createInitialCampaign(PROFILE),
    asylumInmates: [inmate({ id: 'i_twin', enslaved: true, psychState: 'steady' })],
    slaves: [
      { id: 'slave_asylum_i_twin', name: 'Mad Livia', psychState: 'feral' } as unknown as Slave,
    ],
  };
  const line = asylumWardBoard(campaign).lines[0];
  assert.ok(line.detail.startsWith('psyche 50 · Feral'), 'the twin condition is followed');
  assert.ok(line.detail.endsWith(' · enslaved'));
}],
  ['Wave 82 — the world view renders the ward board for both Asylum Isle entities', async () => {
  const view = await readFile(
    new URL('../components/ImperiumWorld3DView.tsx', import.meta.url),
    'utf8',
  );
  for (const token of [
    "import { asylumWardBoard } from '../game/asylumWard';",
    "selectedEntity.id === 'entity_asylum'",
    "selectedEntity.id === 'entity_medicus_animi'",
    'data-testid="asylum-ward-board"',
    'data-testid="asylum-ward-empty"',
    'asylum-ward-${index}',
    'asylumWardBoard(campaign)',
  ]) {
    assert.ok(view.includes(token), `world view missing ${token}`);
  }
}],
];




test('asylumWard.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'asylumWard.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
