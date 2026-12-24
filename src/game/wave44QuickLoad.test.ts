// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (rel: string) => readFile(path.join(here, '..', rel), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 44 — F9 quick-loads Ledger Slot 1 through the shared applyLoadedPayload flow', async () => {
  const app = await read('App.tsx');
  assert.match(app, /import \{\n  hasAnySavedGame,\n  loadGameFromSlot,\n  loadMostRecentSave,/);
  assert.match(app, /if \(e\.key === 'F9' && screen === 'playing'\) \{/);
  const start = app.indexOf("if (e.key === 'F9' && screen === 'playing') {");
  const block = app.slice(start, start + 640);
  assert.match(block, /e\.preventDefault\(\);/);
  assert.match(block, /const payload = loadGameFromSlot\('slot_1'\);/);
  assert.match(block, /No Quick-Save in Ledger Slot 1 yet — press F5 to make one\./);
  assert.match(block, /applyLoadedPayload\(payload, 'Quick-Loaded Ledger Slot 1 \[F9\]\.'\);/);
  assert.match(app, /applyLoadedPayload,\n  \]\);/);
  assert.ok(app.includes('F5 quick-save · F9 quick-load'));
  assert.ok(app.includes('F5 Quick-Save · F9 Quick-Load'));
}],
  ['Wave 44 — keyboard shortcut documentation and quick-save copy mention F9', async () => {
  const docs = await read('../DOCUMENTATION.md');
  const guide = await read('../docs/gameplay-complete-guide.md');
  assert.ok(docs.includes('| **`F9`** | Quick-Load Campaign from Ledger Slot 1 (F5 quick-save) | Anywhere in Campaign |'));
  assert.ok(guide.includes('**`[F9]`** to Quick-Load that slot'));
  assert.ok(guide.includes('if no quick-save exists, the toast says to press F5'));
}],
];


test('wave44QuickLoad.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave44QuickLoad.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
