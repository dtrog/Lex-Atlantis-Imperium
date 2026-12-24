#!/usr/bin/env node
/**
 * Wave 95 — W2-TEST-94-01 parity checker against the committed baseline manifest.
 *
 * `scripts/test-parity-manifest.json` was captured BEFORE the wholesale
 * conversion from the JUnit run (per-file registered case names) plus
 * `consolidate-tests.mjs --scan --json` (per-file raw/lexical assertion counts).
 *
 * For every file the checker verifies:
 *   - assertion-call parity under both counters (raw regex and lexical tokens),
 *   - every original logical case name is still a literal string/template token
 *     at least as many times as it occurred before,
 *   - the file carries the consolidation marker and its `CASES` table has
 *     exactly the original logical case count,
 *   - no test file appeared or disappeared.
 *
 * Usage: node scripts/test-parity.mjs [--json]
 *
 * Exit code 0 when parity holds, 1 otherwise. `--json` writes one JSON
 * document ({ summary, rows }) to stdout; the canonical one-line summary
 * (`files=... raw=.../... lexical=.../... nameChecks=... missingFiles=...
 * extraFiles=... problems=...`), any per-file failure lines and the final
 * PARITY OK / PARITY FAILED line go to stderr, so stdout stays parseable
 * while `npm run --silent test:parity` still shows what drifted.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tokenize, countAssertionCalls, countAssertionCallsRaw, CONSOLIDATED_MARKER } from './consolidate-tests.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEST_DIR = resolve(ROOT, 'src/game');

function decodeStringLiteral(raw) {
  if (raw[0] === '"') {
    try { return JSON.parse(raw); } catch { return null; }
  }
  if (raw[0] !== "'") return null;
  let out = '';
  for (let k = 1; k < raw.length - 1; k += 1) {
    const c = raw[k];
    if (c !== '\\') { out += c; continue; }
    k += 1;
    const e = raw[k];
    out += ({ n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"' }[e] ?? e);
  }
  return out;
}

/** Literal textual values of every string and template token (templates keep their raw body). */
export function literalValues(tokens) {
  const values = [];
  for (const t of tokens) {
    if (t.type === 'string') {
      const decoded = decodeStringLiteral(t.value);
      if (decoded !== null) values.push(decoded);
    } else if (t.type === 'template') {
      values.push(t.value.slice(1, -1));
    }
  }
  return values;
}

/** Locate the top-level `const CASES: [...] = [...]` array and return its entry names. */
export function casesEntries(tokens) {
  let i = 0;
  for (; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.type === 'ident' && t.value === 'const' && tokens[i + 1] && tokens[i + 1].value === 'CASES') break;
  }
  if (i >= tokens.length) return null;
  let j = i + 2;
  while (j < tokens.length && !(tokens[j].type === 'punct' && tokens[j].value === '=')) j += 1;
  while (j < tokens.length && !(tokens[j].type === 'punct' && tokens[j].value === '[')) j += 1;
  const open = j;
  let depth = 0;
  let close = -1;
  for (let k = open; k < tokens.length; k += 1) {
    const u = tokens[k];
    if (u.type !== 'punct') continue;
    if (u.value === '[' || u.value === '{' || u.value === '(') depth += 1;
    else if (u.value === ']' || u.value === '}' || u.value === ')') {
      depth -= 1;
      if (depth === 0) { close = k; break; }
    }
  }
  if (close < 0) return null;
  const entries = [];
  let start = open + 1;
  depth = 0;
  for (let k = open + 1; k < close; k += 1) {
    const u = tokens[k];
    if (u.type !== 'punct') continue;
    if (u.value === '[' || u.value === '{' || u.value === '(') depth += 1;
    else if (u.value === ']' || u.value === '}' || u.value === ')') depth -= 1;
    else if (u.value === ',' && depth === 0) {
      if (k > start) entries.push(tokens.slice(start, k));
      start = k + 1;
    }
  }
  if (start < close) entries.push(tokens.slice(start, close));
  return entries.map((entry) => {
    // Entry shapes: `['case name', callback]` or `parityCase('case name')` / `runRow(...)`.
    let name = null;
    if (entry[0] && entry[0].value === '[' && entry[1] && entry[1].type === 'string') {
      name = decodeStringLiteral(entry[1].value);
    } else if (entry[0] && entry[0].type === 'ident' && entry[1] && entry[1].value === '(' && entry[2] && entry[2].type === 'string') {
      name = decodeStringLiteral(entry[2].value);
    }
    return { name, tokens: entry };
  });
}

function main() {
  const manifest = JSON.parse(readFileSync(resolve(ROOT, 'scripts/test-parity-manifest.json'), 'utf8'));
  const argv = process.argv.slice(2);
  const json = argv.includes('--json');
  const filesOnDisk = readdirSync(TEST_DIR).filter((f) => f.endsWith('.test.ts')).map((f) => `src/game/${f}`).sort();
  const manifestFiles = Object.keys(manifest.files).sort();
  const missing = manifestFiles.filter((f) => !filesOnDisk.includes(f));
  const extra = filesOnDisk.filter((f) => !manifestFiles.includes(f));
  const problems = [];
  let rawTotal = 0;
  let lexicalTotal = 0;
  let nameChecks = 0;
  const rows = [];
  for (const file of manifestFiles) {
    const expected = manifest.files[file];
    if (missing.includes(file)) continue;
    const source = readFileSync(resolve(ROOT, file), 'utf8');
    const tokens = tokenize(source);
    const raw = countAssertionCallsRaw(source);
    const lexical = countAssertionCalls(tokens);
    rawTotal += raw;
    lexicalTotal += lexical;
    const rowProblems = [];
    if (raw !== expected.assertCallsRaw) rowProblems.push(`raw assertions ${raw} != baseline ${expected.assertCallsRaw}`);
    if (lexical !== expected.assertCallsLexical) rowProblems.push(`lexical assertions ${lexical} != baseline ${expected.assertCallsLexical}`);
    if (!source.includes(CONSOLIDATED_MARKER)) rowProblems.push('missing consolidation marker');
    const entries = casesEntries(tokens);
    if (!entries) rowProblems.push('no CASES table found');
    else if (entries.length !== expected.logicalCaseCount) rowProblems.push(`CASES entries ${entries.length} != baseline logical cases ${expected.logicalCaseCount}`);
    const counts = new Map();
    for (const value of literalValues(tokens)) counts.set(value, (counts.get(value) ?? 0) + 1);
    const needed = new Map();
    for (const name of expected.caseNames) needed.set(name, (needed.get(name) ?? 0) + 1);
    for (const [name, n] of needed) {
      nameChecks += 1;
      if ((counts.get(name) ?? 0) < n) rowProblems.push(`case name missing or reduced (${counts.get(name) ?? 0}/${n}): ${JSON.stringify(name)}`);
    }
    if (rowProblems.length > 0) problems.push({ file, problems: rowProblems });
    rows.push({ file, raw, lexical, entries: entries ? entries.length : null, logicalCases: expected.logicalCaseCount, ok: rowProblems.length === 0 });
  }
  const summary = {
    ok: problems.length === 0 && missing.length === 0 && extra.length === 0,
    files: manifestFiles.length,
    rawAssertions: rawTotal,
    lexicalAssertions: lexicalTotal,
    baselineRawAssertions: manifest.baseline.assertCallsRaw,
    baselineLexicalAssertions: manifest.baseline.assertCallsLexical,
    nameChecks,
    missingFiles: missing,
    extraFiles: extra,
    problems,
  };
  const summaryLine = `files=${summary.files} raw=${rawTotal}/${manifest.baseline.assertCallsRaw} lexical=${lexicalTotal}/${manifest.baseline.assertCallsLexical} nameChecks=${nameChecks} missingFiles=${missing.length} extraFiles=${extra.length} problems=${problems.length}`;
  const detailLines = [
    ...missing.map((file) => `  - missing test file: ${file}`),
    ...extra.map((file) => `  - unregistered test file: ${file}`),
    ...problems.map((p) => `  - ${p.file}: ${p.problems.join('; ')}`),
  ];
  const statusLine = summary.ok ? 'PARITY OK' : 'PARITY FAILED';
  if (json) {
    // stdout stays one machine-parseable JSON document; the canonical one-line
    // summary and any per-file failures go to stderr so a terminal or CI log
    // of `npm run --silent test:parity` still names what drifted.
    console.log(JSON.stringify({ summary, rows }, null, 2));
    console.error([summaryLine, ...detailLines, statusLine].join('\n'));
  } else {
    console.log(summaryLine);
    for (const line of detailLines) console.log(line);
    console.log(statusLine);
  }
  if (!summary.ok) process.exitCode = 1;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();
