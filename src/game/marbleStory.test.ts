// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bierCountFor,
  libitinariusLine,
  marbleRemainsBoard,
  remainsRiteDetail,
} from './marbleStory';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, RemainsRecord } from './types';

const PROFILE = {
  name: 'Aurelia Vex',
  gender: 'female' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const remains: RemainsRecord[] = [
  { id: 'r1', name: 'Titus Varro', kind: 'other', cause: 'fell by the lion', cycle: 2, location: 'the sand' },
  { id: 'r2', name: 'A slave of the house', kind: 'slave', cause: 'worked to death', cycle: 2, location: 'the marble' },
  { id: 'r3', name: 'An unnamed witness', kind: 'citizen', cause: 'executed by the Carnifex (Public Example)', cycle: 3, location: 'the marble' },
  { id: 'r4', name: 'A prisoner of war', kind: 'prisoner', cause: 'strangled in the cells', cycle: 4, location: 'the marble' },
];

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['bierCountFor caps the shrouds at three and zero leaves the slabs clean', () => {
  assert.equal(bierCountFor(0), 0);
  assert.equal(bierCountFor(1), 1);
  assert.equal(bierCountFor(3), 3);
  assert.equal(bierCountFor(9), 3);
  assert.equal(bierCountFor(Number.NaN), 0);
}],
  ['the Libitinarius has a distinct line for empty, few and many remains', () => {
  assert.match(libitinariusLine(0), /marble is clean/i);
  assert.match(libitinariusLine(1), /1 body waits/);
  assert.match(libitinariusLine(2), /2 bodies wait/);
  assert.match(libitinariusLine(6), /6 wait on the marble/i);
  assert.match(libitinariusLine(2, 'burn'), /went to ash/);
  assert.match(libitinariusLine(2, 'bury'), /went into the stone/);
  assert.notEqual(libitinariusLine(0), libitinariusLine(3));
}],
  ['the Remains board uses the office-practica wording and newest-first three', () => {
  const empty = createInitialCampaign(PROFILE);
  const emptyBoard = marbleRemainsBoard(empty);
  assert.equal(emptyBoard.count, 0);
  assert.equal(emptyBoard.bierCount, 0);
  assert.deepEqual(emptyBoard.lines, []);
  assert.equal(emptyBoard.emptyLine, 'No remains await the rites.');

  const seeded: CampaignState = { ...empty, remains };
  const board = marbleRemainsBoard(seeded);
  assert.equal(board.count, 4);
  assert.equal(board.bierCount, 3);
  assert.equal(board.lines.length, 3);
  assert.deepEqual(board.lines.map((line) => line.id), ['r4', 'r3', 'r2']);
  assert.equal(board.lines[0].detail, 'awaiting the rites · Prisoner · strangled in the cells · cycle 4');
  assert.equal(board.lines[1].detail, 'awaiting the rites · Citizen · executed by the Carnifex (Public Example) · cycle 3');
  assert.equal(board.emptyLine, null);
  assert.equal(
    remainsRiteDetail({ id: 'x', name: 'x', kind: 'other', cause: 'unknown', cycle: 1, location: 'the marble' }),
    'awaiting the rites · Other · unknown · cycle 1',
  );
}],
];



test('marbleStory.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'marbleStory.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
