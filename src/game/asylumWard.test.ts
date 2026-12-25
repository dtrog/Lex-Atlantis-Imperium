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
import type { AsylumInmate, CampaignState, DynastyHeir, Slave } from './types';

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

const enrolledHeir = (overrides: Partial<DynastyHeir> = {}): DynastyHeir => ({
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
  madchen: { enrolled: true, trainingCycles: 2, graduated: false },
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
  ['Wave 103 (E6) — an enrolled Mädchen prints her full-time keeper line on the ward board', () => {
  const base = createInitialCampaign(PROFILE);
  const campaign: CampaignState = {
    ...base,
    asylumInmates: [inmate()],
    dinarii: 1000,
    dynasty: {
      ...base.dynasty,
      heirs: [
        enrolledHeir({
          madchen: {
            enrolled: true,
            trainingCycles: 2,
            graduated: false,
            keeper: { staffed: true, quality: 3, cycles: 2 },
          },
        }),
      ],
    },
  };
  const board = asylumWardBoard(campaign);
  assert.equal(board.keeperCount, 1);
  assert.equal(board.keeperLines.length, 1);
  const line = board.keeperLines[0];
  assert.equal(line.id, 'heir_keeper');
  assert.equal(line.name, 'Julia Vex');
  assert.equal(line.standing, 'full_time');
  assert.equal(line.quality, 3);
  assert.equal(line.cycles, 2);
  assert.equal(line.staffed, true);
  assert.ok(line.detail.startsWith('keeper: Full-time psychiatrist'), line.detail);
  assert.ok(line.detail.includes('quality 3/5'), line.detail);
  assert.ok(line.detail.includes('2 cycles'), line.detail);
  assert.ok(line.detail.includes('26 DA/cycle'), line.detail);
}],
  ['Wave 103 (E6) — the keeper roll lists only enrolled Mädchen and reads a missing keeper as none', () => {
  const base = createInitialCampaign(PROFILE);
  const campaign: CampaignState = {
    ...base,
    dynasty: {
      ...base.dynasty,
      heirs: [
        enrolledHeir({ id: 'heir_no_keeper', name: 'Claudia Vex' }),
        enrolledHeir({
          id: 'heir_not_enrolled',
          name: 'Tullia Vex',
          madchen: { enrolled: false, trainingCycles: 0, graduated: false },
        }),
      ],
    },
  };
  const board = asylumWardBoard(campaign);
  assert.equal(board.keeperCount, 1);
  assert.equal(board.keeperLines.length, 1);
  assert.equal(board.keeperLines[0].id, 'heir_no_keeper');
  assert.equal(board.keeperLines[0].standing, 'none');
  assert.equal(board.keeperLines[0].staffed, false);
  assert.equal(board.keeperLines[0].quality, 0);
  assert.equal(board.keeperLines[0].detail, 'keeper: No keeper assigned');
  assert.equal(board.count, 0, 'the inmate roll is untouched by the keeper roll');
  assert.equal(board.emptyLine, 'The ward is empty. No minds await the Medicus.');
}],
  ['Wave 103 (E6) — an unfunded keeper post reads unfunded rather than full-time', () => {
  const base = createInitialCampaign(PROFILE);
  const campaign: CampaignState = {
    ...base,
    dinarii: 0,
    dynasty: {
      ...base.dynasty,
      heirs: [
        enrolledHeir({
          madchen: {
            enrolled: true,
            trainingCycles: 2,
            graduated: false,
            keeper: { staffed: true, quality: 4, cycles: 5 },
          },
        }),
      ],
    },
  };
  const line = asylumWardBoard(campaign).keeperLines[0];
  assert.equal(line.standing, 'unfunded');
  assert.equal(line.staffed, true);
  assert.equal(line.quality, 4);
  assert.ok(line.detail.startsWith('keeper: Keeper unfunded'), line.detail);
  assert.ok(line.detail.includes('40 DA/cycle'), line.detail);
}],
];




test('asylumWard.test.ts — 7 cases', async () => {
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
