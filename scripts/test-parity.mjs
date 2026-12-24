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
 *   - every live `CASES` row is bound, in order, to the manifest's caseNames
 *     entry and has a runnable callback (a non-empty arrow/function, an
 *     in-file helper-call row such as parityCase('…'), or a declared in-file
 *     helper reference),
 *   - exactly one top-level node:test registration exists, and that runner
 *     iterates `CASES` and invokes its `run` callback,
 *   - no test file appeared or disappeared.
 *
 * Since Wave 102 (W2-PROGRAMMER-101-01) the token counts alone are not enough:
 * a row could keep its name literal while its callback was gutted to `{}`, a
 * row could be left with no runner, or the final test() loop could be deleted
 * and the whole table would silently never execute. Those three shortcuts now
 * fail parity. `scripts/test-parity-selftest.mjs` proves each one is caught.
 *
 * Usage: node scripts/test-parity.mjs [--json] [--root <dir>]
 *
 * Exit code 0 when parity holds, 1 otherwise. `--json` writes one JSON
 * document ({ summary, rows }) to stdout; the canonical one-line summary
 * (`files=... raw=.../... lexical=.../... nameChecks=... missingFiles=...
 * extraFiles=... problems=...`), any per-file failure lines and the final
 * PARITY OK / PARITY FAILED line go to stderr, so stdout stays parseable
 * while `npm run --silent test:parity` still shows what drifted.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

/** Is `name` declared in this file as a const/let/var/function? */
function declaredInFile(tokens, name) {
  for (let i = 0; i + 1 < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.type !== 'ident' || !['const', 'let', 'var', 'function'].includes(t.value)) continue;
    if (tokens[i + 1].type === 'ident' && tokens[i + 1].value === name) return true;
  }
  return false;
}

/** Top-level `test(...)` / `it(...)` registrations as token slices. */
function registeredRunners(tokens) {
  const runners = [];
  let depth = 0;
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.type === 'punct') {
      if (t.value === '(' || t.value === '[' || t.value === '{') depth += 1;
      else if (t.value === ')' || t.value === ']' || t.value === '}') depth -= 1;
      continue;
    }
    if (depth !== 0 || t.type !== 'ident' || (t.value !== 'test' && t.value !== 'it')) continue;
    const prev = tokens[i - 1];
    if (prev && prev.type === 'punct' && prev.value === '.') continue;
    if (!tokens[i + 1] || tokens[i + 1].value !== '(') continue;
    let inner = 0;
    let close = -1;
    for (let k = i + 1; k < tokens.length; k += 1) {
      const u = tokens[k];
      if (u.type !== 'punct') continue;
      if (u.value === '(') inner += 1;
      else if (u.value === ')') {
        inner -= 1;
        if (inner === 0) { close = k; break; }
      }
    }
    runners.push(close >= 0 ? tokens.slice(i, close + 1) : tokens.slice(i));
  }
  return runners;
}

/**
 * A `CASES` row must carry a runnable callback, not just a name:
 *   - `['name', <non-empty arrow/function or declared helper expression>]`
 *   - `helper('name')` where `helper` is declared in the same file
 *     (e.g. `const parityCase = (caseName) => [caseName, () => {...}]`).
 */
export function inspectRowRunner(entry, fileTokens) {
  if (entry[0] && entry[0].value === '[') {
    if (!(entry[1] && entry[1].type === 'string' && entry[2] && entry[2].value === ',')) {
      return { ok: false, reason: 'row is not [name, callback]' };
    }
    const trailing = entry[entry.length - 1];
    const second = entry.slice(3, trailing && trailing.value === ']' ? entry.length - 1 : entry.length);
    if (second.length === 0) return { ok: false, reason: 'row has no callback' };
    if (second.length === 1 && (second[0].value === 'undefined' || second[0].value === 'null')) {
      return { ok: false, reason: 'row callback is empty (undefined/null)' };
    }
    const head = second[0];
    if (head.type === 'ident' && head.value !== 'async' && head.value !== 'function') {
      if (!declaredInFile(fileTokens, head.value)) {
        return { ok: false, reason: `row callback helper "${head.value}" is not declared in this file` };
      }
      return { ok: true, kind: 'helper' };
    }
    if (head.value === '(' || head.value === 'async' || head.value === 'function') {
      // Find the top-level arrow (if any) and the block body that follows.
      let arrow = -1;
      let depth = 0;
      for (let k = 0; k < second.length; k += 1) {
        const u = second[k];
        if (u.type === 'punct') {
          if (u.value === '(' || u.value === '[' || u.value === '{') depth += 1;
          else if (u.value === ')' || u.value === ']' || u.value === '}') depth -= 1;
        }
        if (u.value === '=>' && depth === 0) { arrow = k; break; }
      }
      let body;
      if (arrow >= 0) {
        body = second.slice(arrow + 1);
      } else if (second.some((t) => t.value === 'function')) {
        let open = -1;
        depth = 0;
        for (let k = 0; k < second.length; k += 1) {
          const u = second[k];
          if (u.value === '{' && depth === 0) { open = k; break; }
          if (u.type === 'punct') {
            if (u.value === '(' || u.value === '[') depth += 1;
            else if (u.value === ')' || u.value === ']') depth -= 1;
          }
        }
        if (open < 0) return { ok: false, reason: 'row callback is not a function body' };
        body = second.slice(open);
      } else {
        return { ok: false, reason: 'row callback is not a function' };
      }
      if (body.length === 0) return { ok: false, reason: 'row callback body is empty' };
      if (body[0].value === '{') {
        let d = 0;
        let close = -1;
        for (let k = 0; k < body.length; k += 1) {
          const u = body[k];
          if (u.type !== 'punct') continue;
          if (u.value === '{') d += 1;
          else if (u.value === '}') {
            d -= 1;
            if (d === 0) { close = k; break; }
          }
        }
        if (close === 1) return { ok: false, reason: 'row callback body is empty ({})' };
        if (close < 0) return { ok: false, reason: 'row callback block is unbalanced' };
      } else if (body.length === 1 && (body[0].value === 'undefined' || body[0].value === 'null')) {
        return { ok: false, reason: 'row callback expression is empty' };
      }
      return { ok: true, kind: 'function' };
    }
    return { ok: false, reason: 'row callback is not a runnable function or helper' };
  }
  if (entry[0] && entry[0].type === 'ident' && entry[1] && entry[1].value === '(' && entry[2] && entry[2].type === 'string') {
    if (!declaredInFile(fileTokens, entry[0].value)) {
      return { ok: false, reason: `row helper "${entry[0].value}" is not declared in this file` };
    }
    if (entry[entry.length - 1].value !== ')') return { ok: false, reason: 'helper row call is not closed' };
    return { ok: true, kind: 'helper' };
  }
  return { ok: false, reason: 'unrecognized row shape (no name/callback or helper call)' };
}

/**
 * Run every parity check against the tree at `root` (default: this repository).
 * Exported so `scripts/test-parity-selftest.mjs` can exercise mutated fixtures
 * without spawning a subprocess per mutation or writing into the real tree.
 */
export function checkParity(root = ROOT) {
  const testDir = resolve(root, 'src/game');
  const manifest = JSON.parse(readFileSync(resolve(root, 'scripts/test-parity-manifest.json'), 'utf8'));
  const filesOnDisk = existsSync(testDir)
    ? readdirSync(testDir).filter((f) => f.endsWith('.test.ts')).map((f) => `src/game/${f}`).sort()
    : [];
  const manifestFiles = Object.keys(manifest.files).sort();
  const missing = manifestFiles.filter((f) => !filesOnDisk.includes(f));
  const extra = filesOnDisk.filter((f) => !manifestFiles.includes(f));
  const problems = [];
  let rawTotal = 0;
  let lexicalTotal = 0;
  let nameChecks = 0;
  let caseRows = 0;
  let boundRows = 0;
  let runnableRows = 0;
  let runnerChecks = 0;
  const rows = [];
  for (const file of manifestFiles) {
    const expected = manifest.files[file];
    if (missing.includes(file)) continue;
    const source = readFileSync(resolve(root, file), 'utf8');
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
    let runnableInFile = 0;
    if (!entries) rowProblems.push('no CASES table found');
    else {
      if (entries.length !== expected.logicalCaseCount) rowProblems.push(`CASES entries ${entries.length} != baseline logical cases ${expected.logicalCaseCount}`);
      // Bind every live row, in order, to the manifest's caseNames entry.
      const liveNames = entries.map((entry) => entry.name);
      const expectedNames = expected.caseNames ?? [];
      let mismatchReported = false;
      for (let idx = 0; idx < Math.max(entries.length, expectedNames.length); idx += 1) {
        caseRows += 1;
        if (liveNames[idx] === expectedNames[idx]) {
          boundRows += 1;
        } else if (!mismatchReported) {
          mismatchReported = true;
          rowProblems.push(
            `CASES row ${idx} name does not bind to manifest caseNames — expected ${JSON.stringify(expectedNames[idx] ?? null)}, live row ${JSON.stringify(liveNames[idx] ?? null)}`,
          );
        }
      }
      entries.forEach((entry, idx) => {
        const shape = inspectRowRunner(entry.tokens, tokens);
        if (shape.ok) {
          runnableRows += 1;
          runnableInFile += 1;
        }
        else rowProblems.push(`CASES row ${idx} (${JSON.stringify(entry.name ?? null)}): ${shape.reason}`);
      });
    }
    // The table is inert unless a top-level test() runner iterates it and
    // invokes each row's run callback.
    const runners = registeredRunners(tokens);
    let runnerOk = false;
    if (runners.length === 0) {
      rowProblems.push('no registered top-level test() runner — CASES rows are never executed');
    } else if (runners.length > 1) {
      rowProblems.push(`expected exactly 1 registered top-level test() runner, found ${runners.length}`);
    } else {
      const joined = runners[0].map((t) => t.value).join(' ');
      const loops = /for\s*\(\s*const\s+\[[^\]]*\brun\b[^\]]*\]\s+of\s+CASES\s*\)/.test(joined);
      const calls = /\brun\s*\(/.test(joined);
      if (!loops) rowProblems.push('registered test() runner does not iterate CASES with a run callback');
      if (!calls) rowProblems.push('registered test() runner never invokes run()');
      runnerOk = loops && calls;
      if (runnerOk) runnerChecks += 1;
    }
    const counts = new Map();
    for (const value of literalValues(tokens)) counts.set(value, (counts.get(value) ?? 0) + 1);
    const needed = new Map();
    for (const name of expected.caseNames) needed.set(name, (needed.get(name) ?? 0) + 1);
    for (const [name, n] of needed) {
      nameChecks += 1;
      if ((counts.get(name) ?? 0) < n) rowProblems.push(`case name missing or reduced (${counts.get(name) ?? 0}/${n}): ${JSON.stringify(name)}`);
    }
    if (rowProblems.length > 0) problems.push({ file, problems: rowProblems });
    rows.push({
      file,
      raw,
      lexical,
      entries: entries ? entries.length : null,
      logicalCases: expected.logicalCaseCount,
      bound: entries ? entries.every((entry, idx) => entry.name === expected.caseNames?.[idx]) && entries.length === expected.caseNames?.length : false,
      runnableRows: runnableInFile,
      runner: runnerOk,
      ok: rowProblems.length === 0,
    });
  }
  const summary = {
    ok: problems.length === 0 && missing.length === 0 && extra.length === 0,
    files: manifestFiles.length,
    rawAssertions: rawTotal,
    lexicalAssertions: lexicalTotal,
    baselineRawAssertions: manifest.baseline.assertCallsRaw,
    baselineLexicalAssertions: manifest.baseline.assertCallsLexical,
    nameChecks,
    caseRows,
    boundRows,
    runnableRows,
    runnerChecks,
    missingFiles: missing,
    extraFiles: extra,
    problems,
  };
  const summaryLine = `files=${summary.files} raw=${rawTotal}/${manifest.baseline.assertCallsRaw} lexical=${lexicalTotal}/${manifest.baseline.assertCallsLexical} nameChecks=${nameChecks} caseRows=${caseRows} boundRows=${boundRows} runnableRows=${runnableRows} runners=${runnerChecks} missingFiles=${missing.length} extraFiles=${extra.length} problems=${problems.length}`;
  const detailLines = [
    ...missing.map((file) => `  - missing test file: ${file}`),
    ...extra.map((file) => `  - unregistered test file: ${file}`),
    ...problems.map((p) => `  - ${p.file}: ${p.problems.join('; ')}`),
  ];
  const statusLine = summary.ok ? 'PARITY OK' : 'PARITY FAILED';
  return { summary, rows, summaryLine, detailLines, statusLine };
}

function main() {
  const argv = process.argv.slice(2);
  const json = argv.includes('--json');
  let root = ROOT;
  const at = argv.indexOf('--root');
  const eq = argv.find((arg) => arg.startsWith('--root='));
  if (at >= 0) {
    if (!argv[at + 1] || argv[at + 1].startsWith('--')) {
      console.error('--root requires a directory');
      process.exitCode = 2;
      return;
    }
    root = resolve(argv[at + 1]);
  } else if (eq) {
    root = resolve(eq.slice('--root='.length));
  }
  const result = checkParity(root);
  const { summary, rows, summaryLine, detailLines, statusLine } = result;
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
