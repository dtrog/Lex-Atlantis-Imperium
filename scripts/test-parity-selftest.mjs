#!/usr/bin/env node
/**
 * Wave 102 — W2-PROGRAMMER-101-01 mutation selftest for scripts/test-parity.mjs.
 *
 * Proves the parity gate rejects the ways a consolidated CASES table can
 * silently stop testing anything while the old token-count checks still pass:
 *   1. the registered top-level test() runner is deleted (rows never execute),
 *   2. a row's callback is gutted to an empty arrow `() => {}` (assertions are
 *      kept only as an unreachable third tuple element, so raw/lexical counts
 *      and name literals stay identical),
 *   3. two row names are swapped (the name multiset is unchanged, but names no
 *      longer bind to the manifest's caseNames at the same row index).
 *   4. a row's callback is replaced with `undefined` (vanishes, not gutted).
 * The clean fixture must pass first. Each mutation keeps assertion counts,
 * name literals and CASES entry count intact, so only the Wave 102 bindings
 * can reject it; the script asserts that too.
 *
 * The target is the preferred `src/game/actaDiurna.test.ts` when it agrees
 * with the frozen manifest; while other Wave 102 lanes are mid-flight it
 * falls back to the first consolidated test file that DOES agree, so the
 * mutation selftest never conflates an unrefreshed snapshot with its own
 * failures. It needs one clean manifest-aligned row table to mutate.
 *
 * Usage: node scripts/test-parity-selftest.mjs
 * Exit code 0 only when the clean fixture passes and all three mutations fail
 * for the right reason. Everything runs against throwaway directories under
 * os.tmpdir(); the repository is never modified.
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkParity, casesEntries } from './test-parity.mjs';
import { tokenize } from './consolidate-tests.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = 'src/game/actaDiurna.test.ts';
const repoManifest = JSON.parse(readFileSync(join(REPO_ROOT, 'scripts', 'test-parity-manifest.json'), 'utf8'));

const roots = [];
/** Write a one-file fixture using the real manifest entry for `target`. */
function writeFixture(target, baseEntry, source) {
  const root = mkdtempSync(join(tmpdir(), 'lex-test-parity-selftest-'));
  roots.push(root);
  mkdirSync(join(root, 'scripts'), { recursive: true });
  mkdirSync(join(root, 'src', 'game'), { recursive: true });
  const fixtureManifest = {
    generatedAt: repoManifest.generatedAt,
    baseline: {
      files: 1,
      registeredCases: baseEntry.registeredCaseCount,
      assertCallsRaw: baseEntry.assertCallsRaw,
      assertCallsLexical: baseEntry.assertCallsLexical,
      logicalCases: baseEntry.logicalCaseCount,
    },
    files: { [target]: baseEntry },
  };
  writeFileSync(join(root, 'scripts', 'test-parity-manifest.json'), JSON.stringify(fixtureManifest));
  writeFileSync(join(root, target), source);
  return root;
}

// Pick a real consolidated test file that currently agrees with the manifest.
// Other lanes edit the fleet concurrently and the lead alone refreshes the
// manifest; the selftest mutates a clean baseline, it does not audit the fleet.
let chosen = null;
const candidates = [TARGET, ...Object.keys(repoManifest.files).filter((f) => f !== TARGET)];
for (const target of candidates) {
  const baseEntry = repoManifest.files[target];
  if (!baseEntry || !Array.isArray(baseEntry.caseNames) || baseEntry.caseNames.length < 2) continue;
  if (baseEntry.registeredCaseCount !== baseEntry.caseNames.length) continue;
  let source;
  try {
    source = readFileSync(join(REPO_ROOT, target), 'utf8');
  } catch {
    continue;
  }
  let entries;
  try {
    entries = casesEntries(tokenize(source));
  } catch {
    continue;
  }
  if (!entries || entries.length < 2 || entries.length !== baseEntry.caseNames.length) continue;
  if (!entries[0].tokens || entries[0].tokens.length < 5 || !entries[1].tokens) continue;
  let root;
  let clean;
  try {
    root = writeFixture(target, baseEntry, source);
    clean = checkParity(root);
  } catch {
    continue;
  }
  if (clean.summary.ok !== true) continue;
  chosen = { target, baseEntry, source, entries, root, clean };
  break;
}
if (!chosen) {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
  console.error('test-parity-selftest: no manifest-aligned consolidated test file is available to mutate');
  process.exit(1);
}
const { baseEntry: chosenEntry, source: cleanSource, entries } = chosen;
function fixture(source) {
  return writeFixture(chosen.target, chosenEntry, source);
}

/** Remove the final top-level `test(...)` registration and its runner body. */
function deleteRunner(source) {
  const at = source.lastIndexOf('\ntest(');
  if (at < 0) throw new Error('could not locate the registered top-level test() runner');
  return `${source.slice(0, at)}\n`;
}

/**
 * Turn `['name', <callback>]` into `['name', () => {}, <callback>]`: the row's
 * callback is an empty arrow, yet the original callback (and its assertions)
 * is still present as an unreachable third tuple element. Token counts, name
 * literals and entry count are all unchanged.
 */
function gutRow(source) {
  const row = entries[0].tokens;
  const open = row[3];
  const close = row[row.length - 2];
  if (!open || !close) throw new Error('could not locate the first row callback span');
  return `${source.slice(0, open.start)}() => {}, ${source.slice(open.start, close.end)}${source.slice(close.end)}`;
}

/** Swap the first two row name literals: same name multiset, wrong row binding. */
function swapNames(source) {
  const a = entries[0].tokens[1];
  const b = entries[1].tokens[1];
  if (a.type !== 'string' || b.type !== 'string') throw new Error('row names are not string literals');
  if (a.value === b.value) throw new Error('first two row names are identical; cannot test swap');
  const first = a.start < b.start ? a : b;
  const second = a.start < b.start ? b : a;
  return `${source.slice(0, first.start)}${second.value}${source.slice(first.end, second.start)}${first.value}${source.slice(second.end)}`;
}

const problemTexts = (result) => (result.summary.problems ?? []).flatMap((p) => p.problems ?? []);
const tokenChecksStillGreen = (result) =>
  result.summary.rawAssertions === chosenEntry.assertCallsRaw &&
  result.summary.lexicalAssertions === chosenEntry.assertCallsLexical &&
  !problemTexts(result).some((t) => /assertions|CASES entries|case name missing|missing consolidation marker/.test(t));

let failed = 0;
function report(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed += 1;
}

try {
  // 0. Clean fixture must pass.
  const clean = chosen.clean;
  report(
    `clean fixture passes (${chosen.target})`,
    clean.summary.ok === true,
    clean.summary.ok ? `caseRows=${clean.summary.caseRows} boundRows=${clean.summary.boundRows} runnableRows=${clean.summary.runnableRows} runners=${clean.summary.runnerChecks}` : clean.detailLines.join(' ; '),
  );

  // 1. Deleted registered test() runner.
  const deleted = checkParity(fixture(deleteRunner(cleanSource)));
  report(
    'mutation: deleted test() runner is rejected',
    deleted.summary.ok === false &&
      tokenChecksStillGreen(deleted) &&
      problemTexts(deleted).some((t) => /no registered top-level test\(\) runner/.test(t)),
    problemTexts(deleted).join(' ; ').slice(0, 220),
  );

  // 2. Gutted row callback (assertions preserved as an unreachable third element).
  const gutted = checkParity(fixture(gutRow(cleanSource)));
  report(
    'mutation: gutted row callback () => {} is rejected',
    gutted.summary.ok === false &&
      tokenChecksStillGreen(gutted) &&
      problemTexts(gutted).some((t) => /row callback body is empty/.test(t)),
    problemTexts(gutted).join(' ; ').slice(0, 220),
  );

  // 3. Swapped row names (same multiset, no longer bound to the right row).
  const swapped = checkParity(fixture(swapNames(cleanSource)));
  report(
    'mutation: swapped row names are rejected',
    swapped.summary.ok === false &&
      tokenChecksStillGreen(swapped) &&
      problemTexts(swapped).some((t) => /name does not bind to manifest caseNames/.test(t)),
    problemTexts(swapped).join(' ; ').slice(0, 220),
  );

  // 4. Edge sanity: row without any callback is rejected too.
  const row = entries[0].tokens;
  const open = row[3];
  const close = row[row.length - 2];
  const callbackRemoved = `${cleanSource.slice(0, open.start)}undefined${cleanSource.slice(close.end)}`;
  const noCallback = checkParity(fixture(callbackRemoved));
  report(
    'mutation: row callback replaced with undefined is rejected',
    noCallback.summary.ok === false &&
      problemTexts(noCallback).some((t) => /row callback is empty \(undefined\/null\)/.test(t)),
    problemTexts(noCallback).join(' ; ').slice(0, 220),
  );
} finally {
  for (const root of roots) rmSync(root, { recursive: true, force: true });
}

if (failed > 0) {
  console.log(`test-parity-selftest: FAILED (${failed} check(s))`);
  process.exitCode = 1;
} else {
  console.log('test-parity-selftest: OK — clean fixture passes; deleted runner, gutted row, swapped names and removed callback all fail parity');
}
