// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rollToFace } from './diceRoll';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['rollToFace maps 0..1 to 1..sides deterministically', () => {
  assert.equal(rollToFace(0, 6), 1);
  assert.equal(rollToFace(0.999999, 6), 6);
  assert.equal(rollToFace(0.5, 6), 4);
  assert.equal(rollToFace(0, 100), 1);
  assert.equal(rollToFace(0.999999, 100), 100);
  assert.equal(rollToFace(0.25, 20), 6);
}],
  ['rollToFace clamps out-of-range results', () => {
  assert.equal(rollToFace(-0.5, 6), 1);
  assert.equal(rollToFace(1.5, 6), 6);
}],
];


test('diceRoll.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'diceRoll.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
