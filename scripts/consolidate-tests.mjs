#!/usr/bin/env node
/**
 * Wave 94/95 — test-consolidation converter (task-43 pilot, task-48 wholesale).
 *
 * Collapses a node:test file's top-level `test('name', fn)` cases into ONE
 * registered node:test case that runs every logical case in order. Case bodies
 * and assertions are copied verbatim; only the registration changes. A failing
 * case still names itself in the thrown error (all failing cases are listed).
 *
 * Usage:
 *   node scripts/consolidate-tests.mjs --scan            # fleet census + blockers
 *   node scripts/consolidate-tests.mjs --scan --json     # same, machine readable
 *   node scripts/consolidate-tests.mjs <file>            # transformed source -> stdout
 *   node scripts/consolidate-tests.mjs --count <file>    # per-file census (cases / assertion calls)
 *   node scripts/consolidate-tests.mjs --write <file>    # in place (two-file pilot allowlist only)
 *   node scripts/consolidate-tests.mjs --write --all <file...>
 *                                                        # in place, any transform-eligible
 *                                                        # src/game/*.test.ts (no args = all)
 *   node scripts/consolidate-tests.mjs --write --all     # convert every eligible file
 *
 * Safety: the transform refuses (non-zero exit, no output) when a file uses
 * hooks, test options, a test-context parameter, `this`, a callback parameter,
 * dynamic/template test names, test calls inside loops/functions, top-level
 * await, top-level code between test calls, or is already consolidated.
 * `--write` refuses any path outside PILOT_ALLOWLIST unless `--all` is passed;
 * `--all` still refuses anything that is not a src/game/*.test.ts file or that
 * the scanner cannot transform (blocked / already consolidated files are skipped).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const TEST_DIR = resolve(ROOT, 'src/game');
export const PILOT_ALLOWLIST = [
  'src/game/asceticEngine.test.ts',
  'src/game/suspicionEscalation.test.ts',
];
export const CONSOLIDATED_MARKER = '// @consolidated-by scripts/consolidate-tests.mjs';
const REGISTRATION_PREFIX = 'const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [';
const HOOK_NAMES = new Set(['before', 'after', 'beforeEach', 'afterEach']);
const MODIFIER_NAMES = new Set(['skip', 'only', 'todo', 'before', 'after']);
const REGEX_PRECEDING_PUNCT = new Set([
  '(', '{', '[', ',', ';', ':', '=', '!', '&', '|', '?', '+', '-', '*', '%', '<', '>', '~', '^',
  '=>', '&&', '||', '??', '...', '+=', '-=', '*=', '/=', '%=', '**', '<<', '>>',
]);
const REGEX_PRECEDING_IDENT = new Set([
  'return', 'typeof', 'case', 'in', 'of', 'new', 'delete', 'void', 'throw', 'yield', 'await',
  'else', 'do', 'instanceof',
]);
// Longest first; only operators that can precede a regex or matter for structure.
const PUNCTUATORS = [
  '>>>=', '===', '!==', '>>>', '**=', '<<=', '>>=', '&&=', '||=', '??=', '...',
  '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=',
  '&=', '|=', '^=', '**', '<<', '>>',
];

const isIdStart = (ch) => /[A-Za-z_$]/.test(ch);
const isIdPart = (ch) => /[A-Za-z0-9_$]/.test(ch);

function scanLineComment(src, i) {
  let j = i + 2;
  while (j < src.length && src[j] !== '\n') j += 1;
  return j;
}
function scanBlockComment(src, i) {
  const end = src.indexOf('*/', i + 2);
  return end < 0 ? src.length : end + 2;
}
function scanQuoted(src, i, quote) {
  let j = i + 1;
  while (j < src.length) {
    const ch = src[j];
    if (ch === '\\') { j += 2; continue; }
    if (ch === quote) return j + 1;
    if (ch === '\n') return -1;
    j += 1;
  }
  return -1;
}
function scanRegex(src, i) {
  let j = i + 1;
  let inClass = false;
  while (j < src.length) {
    const ch = src[j];
    if (ch === '\\') { j += 2; continue; }
    if (ch === '\n') return -1;
    if (ch === '[') inClass = true;
    else if (ch === ']') inClass = false;
    else if (ch === '/' && !inClass) {
      j += 1;
      while (j < src.length && /[a-z]/i.test(src[j])) j += 1;
      return j;
    }
    j += 1;
  }
  return -1;
}
/** Scan a `${ ... }` template expression starting just after `${`; returns the index after its `}`. */
function scanTemplateExpression(src, i) {
  let depth = 1;
  let j = i;
  while (j < src.length) {
    const ch = src[j];
    if (ch === '\\') { j += 2; continue; }
    if (ch === "'" || ch === '"') { const e = scanQuoted(src, j, ch); if (e < 0) return -1; j = e; continue; }
    if (ch === '`') { const e = scanTemplate(src, j); if (e < 0) return -1; j = e; continue; }
    if (ch === '/' && src[j + 1] === '/') { j = scanLineComment(src, j); continue; }
    if (ch === '/' && src[j + 1] === '*') { j = scanBlockComment(src, j); continue; }
    if (ch === '{') { depth += 1; j += 1; continue; }
    if (ch === '}') { depth -= 1; j += 1; if (depth === 0) return j; continue; }
    j += 1;
  }
  return -1;
}
function scanTemplate(src, i) {
  let j = i + 1;
  while (j < src.length) {
    const ch = src[j];
    if (ch === '\\') { j += 2; continue; }
    if (ch === '`') return j + 1;
    if (ch === '$' && src[j + 1] === '{') {
      const e = scanTemplateExpression(src, j + 2);
      if (e < 0) return -1;
      j = e;
      continue;
    }
    j += 1;
  }
  return -1;
}

/**
 * Tokenise TypeScript source well enough to find top-level `test(...)` calls.
 * Comments and whitespace are skipped; strings, template literals (with nested
 * `${}` expressions), regex literals and punctuators become single tokens.
 * Throws on an unterminated string / template / regex.
 */
export function tokenize(src) {
  const tokens = [];
  let i = 0;
  let prev = null;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    if (ch === '/' && src[i + 1] === '/') { i = scanLineComment(src, i); continue; }
    if (ch === '/' && src[i + 1] === '*') { i = scanBlockComment(src, i); continue; }
    if (ch === "'" || ch === '"') {
      const e = scanQuoted(src, i, ch);
      if (e < 0) throw new Error(`unterminated string at offset ${i}`);
      prev = { type: 'string', value: src.slice(i, e), start: i, end: e };
      tokens.push(prev); i = e; continue;
    }
    if (ch === '`') {
      const e = scanTemplate(src, i);
      if (e < 0) throw new Error(`unterminated template literal at offset ${i}`);
      prev = { type: 'template', value: src.slice(i, e), start: i, end: e };
      tokens.push(prev); i = e; continue;
    }
    if (ch === '/') {
      let regexAllowed = !prev;
      if (prev) {
        if (prev.type === 'punct') regexAllowed = REGEX_PRECEDING_PUNCT.has(prev.value);
        else if (prev.type === 'ident') regexAllowed = REGEX_PRECEDING_IDENT.has(prev.value);
      }
      if (regexAllowed) {
        const e = scanRegex(src, i);
        if (e > 0) {
          prev = { type: 'regex', value: src.slice(i, e), start: i, end: e };
          tokens.push(prev); i = e; continue;
        }
      }
    }
    if (isIdStart(ch)) {
      let j = i + 1;
      while (j < src.length && isIdPart(src[j])) j += 1;
      prev = { type: 'ident', value: src.slice(i, j), start: i, end: j };
      tokens.push(prev); i = j; continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      let j = i;
      while (j < src.length && /[0-9a-fA-FxXoObB_.]/.test(src[j])) j += 1;
      if (src[j] === 'n') j += 1;
      prev = { type: 'number', value: src.slice(i, j), start: i, end: j };
      tokens.push(prev); i = j; continue;
    }
    let op = ch;
    for (const candidate of PUNCTUATORS) {
      if (src.startsWith(candidate, i)) { op = candidate; break; }
    }
    prev = { type: 'punct', value: op, start: i, end: i + op.length };
    tokens.push(prev); i += op.length;
  }
  return tokens;
}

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

function splitArgs(tokens, openIdx, closeIdx) {
  const args = [];
  let start = openIdx + 1;
  let depth = 0;
  for (let k = openIdx + 1; k < closeIdx; k += 1) {
    const t = tokens[k];
    if (t.type !== 'punct') continue;
    if (t.value === '(' || t.value === '[' || t.value === '{') depth += 1;
    else if (t.value === ')' || t.value === ']' || t.value === '}') depth -= 1;
    else if (t.value === ',' && depth === 0) { args.push([start, k]); start = k + 1; }
  }
  if (start < closeIdx) args.push([start, closeIdx]);
  return args.filter(([a, b]) => b > a);
}

/** Static lexical count of `assert.<method>(...)` / `assert(...)` calls. */
export function countAssertionCalls(tokens) {
  let count = 0;
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.type !== 'ident' || t.value !== 'assert') continue;
    const next = tokens[i + 1];
    if (!next || next.type !== 'punct') continue;
    if (next.value === '(') { count += 1; continue; }
    if (next.value !== '.') continue;
    const method = tokens[i + 2];
    const open = tokens[i + 3];
    if (method && method.type === 'ident' && open && open.type === 'punct' && open.value === '(') count += 1;
  }
  return count;
}

/** Raw-text count of `assert.<method>(...)` / `assert(...)` occurrences (for parity checks). */
export function countAssertionCallsRaw(source) {
  const re = /\bassert\s*\.\s*[A-Za-z_$][\w$]*\s*\(|\bassert\s*\(/g;
  return (source.match(re) ?? []).length;
}

function detectNodeTestImport(source) {
  const named = source.match(/import\s*\{([^}]*)\}\s*from\s*['"]node:test['"]/);
  if (named) {
    const names = named[1].split(',').map((part) => part.trim()).filter(Boolean);
    const locals = names.map((part) => part.split(/\s+as\s+/).pop().trim());
    if (locals.includes('test')) {
      const alias = names.find((part) => /\btest\s+as\s+/.test(part));
      return { ok: !alias, hooks: locals.filter((n) => HOOK_NAMES.has(n)), describe: locals.some((n) => n === 'describe' || n === 'suite') };
    }
  }
  if (/import\s+test\s*(?:,|\s)\s*(?:\{[^}]*\}\s*)?from\s*['"]node:test['"]/.test(source)) {
    return { ok: true, hooks: [], describe: false };
  }
  return { ok: false, hooks: [], describe: false };
}

/** Static line-start `test(` count (the fleet's old census grep). */
function countLineStartTests(source) {
  return (source.match(/^test\(/gm) ?? []).length;
}

/**
 * Analyse one test file without changing it.
 * Returns the convertible top-level cases, blocker reasons for the mechanical
 * transform, and hazard flags for the fleet census.
 */
export function analyzeSource(source, fileLabel = '<stdin>') {
  const tokens = tokenize(source);
  const cases = [];
  let depth = 0;
  for (const t of tokens) {
    if (t.type === 'punct' && (t.value === ')' || t.value === ']' || t.value === '}')) depth -= 1;
    t.depth = depth;
    if (t.type === 'punct' && (t.value === '(' || t.value === '[' || t.value === '{')) depth += 1;
  }

  const imp = detectNodeTestImport(source);
  const flags = {
    hooks: new Set(imp.hooks),
    describe: imp.describe,
    callSites: 0,
    nestedCallSites: 0,
    unsupportedTopLevelCalls: 0,
    unsupportedDetails: [],
    dynamicNames: 0,
    optionsOrArity: 0,
    callbackParams: 0,
    asyncCallbacks: 0,
    thisRefs: 0,
    badCallbacks: 0,
    topLevelAwait: 0,
    pendingModifiers: 0,
    topLevelCodeBetweenTests: 0,
    mockApi: /\bmock\s*\.\s*(?:timers|method|fn|module|date|enable|disable|reset|set)\b/.test(source),
    readFile: /\breadFile(?:Sync)?\b/.test(source),
    duplicateNames: 0,
  };
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t.type === 'ident' && t.value === 'await' && t.depth === 0) flags.topLevelAwait += 1;
    if (t.type !== 'ident' || t.value !== 'test') continue;
    const prev = tokens[i - 1];
    if (prev && prev.type === 'punct' && (prev.value === '.' || prev.value === '?.')) continue; // member access like foo.test(...)
    const next = tokens[i + 1];
    if (next && next.type === 'punct' && next.value === '.' && tokens[i + 2] && tokens[i + 2].type === 'ident' && MODIFIER_NAMES.has(tokens[i + 2].value)) {
      flags.pendingModifiers += 1;
      continue;
    }
    if (!next || next.type !== 'punct' || next.value !== '(') continue;
    if (prev && prev.type === 'ident' && prev.value === 'function') continue;
    flags.callSites += 1;

    let paren = 1;
    let closeIdx = -1;
    for (let j = i + 2; j < tokens.length; j += 1) {
      const u = tokens[j];
      if (u.type !== 'punct') continue;
      if (u.value === '(') paren += 1;
      else if (u.value === ')') { paren -= 1; if (paren === 0) { closeIdx = j; break; } }
    }
    if (closeIdx < 0) { flags.unsupportedTopLevelCalls += 1; flags.unsupportedDetails.push({ line: source.slice(0, t.start).split('\n').length, why: 'unbalanced parens' }); continue; }
    const args = splitArgs(tokens, i + 1, closeIdx);

    if (t.depth > 0) {
      flags.nestedCallSites += 1; // dynamically registered inside a loop/function
      continue;
    }

    const info = {
      name: null, nameRaw: null, async: false, arity: args.length, options: false,
      callbackParams: 0, thisRef: false, badCallback: false,
      testTokenIdx: i, openIdx: i + 1, closeIdx,
      line: source.slice(0, t.start).split('\n').length,
    };

    if (args.length >= 1) {
      const [a0, b0] = args[0];
      if (b0 - a0 === 1 && tokens[a0].type === 'string') {
        info.nameRaw = tokens[a0].value;
        info.name = decodeStringLiteral(tokens[a0].value);
      } else {
        flags.dynamicNames += 1;
      }
    }
    if (args.length >= 2) {
      const [a1, b1] = args[1];
      if (tokens[a1].type === 'punct' && tokens[a1].value === '{') {
        info.options = true;
        flags.optionsOrArity += 1;
      } else {
        let k = a1;
        if (tokens[k].type === 'ident' && tokens[k].value === 'async') { info.async = true; k += 1; }
        let okShape = false;
        if (tokens[k].type === 'punct' && tokens[k].value === '(') {
          let p = 1; let m = k + 1;
          for (; m < b1; m += 1) {
            const u = tokens[m];
            if (u.type !== 'punct') continue;
            if (u.value === '(') p += 1;
            else if (u.value === ')') { p -= 1; if (p === 0) break; }
          }
          const params = tokens.slice(k + 1, m);
          if (params.length > 0) { info.callbackParams = params.length; flags.callbackParams += 1; }
          const arrow = tokens[m + 1];
          if (arrow && arrow.type === 'punct' && arrow.value === '=>') okShape = params.length === 0;
        } else if (tokens[k].type === 'ident' && tokens[k + 1] && tokens[k + 1].value === '=>') {
          info.callbackParams = 1; flags.callbackParams += 1;
        }
        if (!okShape) { info.badCallback = true; flags.badCallbacks += 1; }
        if (okShape) {
          for (let m = k; m < b1; m += 1) {
            if (tokens[m].type === 'ident' && tokens[m].value === 'this') { info.thisRef = true; flags.thisRefs += 1; break; }
          }
        }
      }
      if (args.length > 2) flags.optionsOrArity += 1;
    } else {
      flags.optionsOrArity += 1;
    }
    if (info.async) flags.asyncCallbacks += 1;

    // A convertible top-level case: standalone statement, own line, static name,
    // zero-param arrow callback, exactly two args, no `this`.
    const prevTok = tokens[i - 1];
    const standalone = !prevTok || (prevTok.type === 'punct' && (prevTok.value === ';' || prevTok.value === '}' || prevTok.value === ')'));
    const lineStart = source.lastIndexOf('\n', t.start - 1) + 1;
    const atLineStart = /^[ \t]*$/.test(source.slice(lineStart, t.start));
    if (!standalone || !atLineStart || info.options || info.badCallback || info.name === null || info.thisRef || args.length !== 2) {
      const why = [!standalone && 'not-standalone', !atLineStart && 'not-line-start', info.options && 'options-object', info.badCallback && 'callback-shape', info.name === null && 'dynamic-name', info.thisRef && 'this-ref', args.length !== 2 && `arity-${args.length}`].filter(Boolean).join('+');
      flags.unsupportedTopLevelCalls += 1;
      flags.unsupportedDetails.push({ line: info.line, why, name: info.name });
      continue;
    }
    let end = tokens[closeIdx].end;
    const semi = tokens[closeIdx + 1];
    if (semi && semi.type === 'punct' && semi.value === ';') end = semi.end;
    const tail = source.slice(end);
    const tailMatch = tail.match(/^[ \t]*\r?\n/);
    const atEof = /^[ \t]*$/.test(tail);
    if (!tailMatch && !atEof) { flags.unsupportedTopLevelCalls += 1; flags.unsupportedDetails.push({ line: info.line, why: 'not-followed-by-newline', name: info.name, tail: source.slice(end, end + 24) }); continue; }
    info.stmtStart = lineStart;
    info.stmtEnd = atEof ? end : end + tailMatch[0].length;
    info.stmtSource = source.slice(t.start, end);
    info.callbackSource = source.slice(tokens[args[1][0]].start, tokens[args[1][1] - 1].end);
    info.caseName = info.name;
    delete info.name;
    cases.push(info);
  }

  const seen = new Map();
  for (const c of cases) {
    const key = c.caseName;
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  for (const n of seen.values()) if (n > 1) flags.duplicateNames += n - 1;

  const blockers = [];
  if (!imp.ok) blockers.push('no `test` import from node:test (named or default)');
  if (source.includes(CONSOLIDATED_MARKER)) blockers.push('already consolidated (marker present)');
  if (flags.nestedCallSites > 0) blockers.push(`${flags.nestedCallSites} test call site(s) inside loops/functions (dynamic table needed)`);
  if (flags.unsupportedTopLevelCalls > 0) blockers.push(`${flags.unsupportedTopLevelCalls} top-level test call(s) with options/params/non-literal name/not standalone`);
  if (flags.hooks.size > 0) blockers.push(`node:test hooks imported: ${[...flags.hooks].join(', ')}`);
  if (flags.describe) blockers.push('describe/suite imported from node:test');
  if (flags.topLevelAwait > 0) blockers.push('top-level await present');
  if (flags.pendingModifiers > 0) blockers.push('test.<modifier> calls present');
  if (flags.mockApi) blockers.push('node:test mock API present');
  if (cases.length === 0 && flags.unsupportedTopLevelCalls === 0 && flags.nestedCallSites === 0) blockers.push('no top-level test cases found');

  // Top-level code (not comments) between the first and last test statement.
  if (cases.length > 1) {
    const first = cases[0].stmtStart;
    const last = cases[cases.length - 1].stmtEnd;
    let stray = 0;
    for (const tok of tokens) {
      if (tok.start <= first || tok.start >= last) continue;
      const inside = cases.some((c) => tok.start >= c.stmtStart && tok.start < c.stmtEnd);
      if (!inside) stray += 1;
    }
    // Top-level code between tests is NOT a blocker: node:test only runs
    // callbacks after the whole module body has evaluated, so hoisting the
    // callbacks into CASES keeps the same top-level side-effect order.
    flags.topLevelCodeBetweenTests = stray;
  }

  return {
    fileLabel,
    tokens,
    cases,
    blockers,
    canTransform: blockers.length === 0 && cases.length > 0,
    flags,
    imports: { nodeTest: imp.ok, hooks: [...flags.hooks], describe: flags.describe },
    lineStartTests: countLineStartTests(source),
    assertCallsLexical: countAssertionCalls(tokens),
    assertCallsRaw: countAssertionCallsRaw(source),
    caseNames: cases.map((c) => c.caseName),
  };
}

function singleQuoted(text) {
  return `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
}

function buildRunner(fileName, count) {
  const title = singleQuoted(`${fileName} — ${count} cases`);
  return [
    `test(${title}, async () => {`,
    '  const failures: Array<{ caseName: string; error: unknown }> = [];',
    '  for (const [caseName, run] of CASES) {',
    '    try {',
    '      await run();',
    '    } catch (error) {',
    '      failures.push({ caseName, error });',
    '    }',
    '  }',
    '  if (failures.length === 0) return;',
    '  const lines = failures.map(({ caseName, error }) => {',
    '    const message = error instanceof Error ? error.message : String(error);',
    '    return "  - " + caseName + ": " + message;',
    '  });',
    '  throw new Error(',
    `    failures.length + " of " + CASES.length + " case(s) failed in " + ${singleQuoted(fileName)} + ":\\n" + lines.join("\\n"),`,
    '    { cause: failures.map(({ error }) => error) },',
    '  );',
    '});',
  ].join('\n');
}

export class ConsolidationRefused extends Error {
  constructor(fileLabel, blockers) {
    super(`${fileLabel}: refusing to consolidate — ${blockers.join('; ')}`);
    this.name = 'ConsolidationRefused';
    this.blockers = blockers;
  }
}

/** Transform source text; throws ConsolidationRefused if the file is not mechanical-safe. */
export function transformSource(source, fileLabel = '<stdin>') {
  const analysis = analyzeSource(source, fileLabel);
  if (!analysis.canTransform) throw new ConsolidationRefused(fileLabel, analysis.blockers);
  const fileName = basename(fileLabel);
  const { cases } = analysis;
  const entries = cases.map((c) => {
    // Copy the callback BYTE-FOR-BYTE: re-indenting it would also rewrite the
    // contents of multi-line template literals and silently change assertions
    // (e.g. panel source checks that pin indentation).
    return `  [${c.nameRaw}, ${c.callbackSource}],`;
  }).join('\n');
  const block = `${REGISTRATION_PREFIX}\n${entries}\n];\n`;

  let out = '';
  let cursor = 0;
  for (let idx = 0; idx < cases.length; idx += 1) {
    const c = cases[idx];
    out += source.slice(cursor, c.stmtStart);
    if (idx === 0) out += block;
    cursor = c.stmtEnd;
  }
  out += source.slice(cursor);
  if (!out.endsWith('\n')) out += '\n';
  out += `\n${buildRunner(fileName, cases.length)}\n`;
  out = `${CONSOLIDATED_MARKER}\n${out}`;
  return { source: out, analysis };
}

function listTestFiles() {
  return readdirSync(TEST_DIR)
    .filter((f) => f.endsWith('.test.ts'))
    .sort()
    .map((f) => `src/game/${f}`);
}

function fullPath(file) {
  return resolve(ROOT, file);
}

function readSource(file) {
  return readFileSync(fullPath(file), 'utf8');
}

function summarize(file, analysis) {
  return {
    file,
    cases: analysis.cases.length,
    lineStartTests: analysis.lineStartTests,
    assertCallsLexical: analysis.assertCallsLexical,
    assertCallsRaw: analysis.assertCallsRaw,
    asyncCallbacks: analysis.flags.asyncCallbacks,
    nestedCallSites: analysis.flags.nestedCallSites,
    unsupportedTopLevelCalls: analysis.flags.unsupportedTopLevelCalls,
    canTransform: analysis.canTransform,
    blockers: analysis.blockers,
    caseNames: analysis.caseNames,
  };
}

function scan() {
  const files = listTestFiles();
  const rows = [];
  const aggregate = {
    files: files.length,
    lineStartTests: 0,
    convertibleCases: 0,
    assertCallsLexical: 0,
    assertCallsRaw: 0,
    asyncCallbacks: 0,
    nestedCallSites: 0,
    nestedFiles: [],
    unsupportedTopLevelCalls: 0,
    eligibleFiles: 0,
    blockedFiles: [],
    flags: { hooks: 0, describe: 0, topLevelAwait: 0, pendingModifiers: 0, mockApi: 0, readFile: 0 },
  };
  for (const file of files) {
    let analysis;
    try {
      analysis = analyzeSource(readSource(file), file);
    } catch (error) {
      aggregate.blockedFiles.push({ file, blockers: [`lexer error: ${error.message}`] });
      continue;
    }
    const row = summarize(file, analysis);
    rows.push(row);
    aggregate.lineStartTests += analysis.lineStartTests;
    aggregate.convertibleCases += analysis.cases.length;
    aggregate.assertCallsLexical += analysis.assertCallsLexical;
    aggregate.assertCallsRaw += analysis.assertCallsRaw;
    aggregate.asyncCallbacks += analysis.flags.asyncCallbacks;
    aggregate.nestedCallSites += analysis.flags.nestedCallSites;
    aggregate.unsupportedTopLevelCalls += analysis.flags.unsupportedTopLevelCalls;
    if (analysis.flags.nestedCallSites > 0 || analysis.flags.unsupportedTopLevelCalls > 0) {
      aggregate.nestedFiles.push(file);
    }
    for (const key of Object.keys(aggregate.flags)) {
      if (key === 'hooks') aggregate.flags.hooks += analysis.flags.hooks.size;
      else if (key === 'describe') aggregate.flags.describe += analysis.flags.describe ? 1 : 0;
      else if (key === 'readFile') aggregate.flags.readFile += analysis.flags.readFile ? 1 : 0;
      else aggregate.flags[key] += analysis.flags[key];
    }
    if (analysis.canTransform) aggregate.eligibleFiles += 1;
    else aggregate.blockedFiles.push({ file, blockers: analysis.blockers });
  }
  return { aggregate, rows };
}

function printScan(result) {
  const { aggregate: a } = result;
  console.log(`files                                  ${a.files}`);
  console.log(`top-level test( at line start          ${a.lineStartTests}`);
  console.log(`convertible top-level cases            ${a.convertibleCases}`);
  console.log(`test call sites inside loops/functions ${a.nestedCallSites} (${a.nestedFiles.length} files)`);
  console.log(`unsupported top-level test calls       ${a.unsupportedTopLevelCalls}`);
  console.log(`assert calls (lexical)                 ${a.assertCallsLexical}`);
  console.log(`assert calls (raw regex)               ${a.assertCallsRaw}`);
  console.log(`async callbacks                        ${a.asyncCallbacks}`);
  console.log(`files with node:test hooks             ${a.flags.hooks}`);
  console.log(`files importing describe/suite         ${a.flags.describe}`);
  console.log(`files with top-level await             ${a.flags.topLevelAwait}`);
  console.log(`files with test.<modifier> calls       ${a.flags.pendingModifiers}`);
  console.log(`files using node:test mock API         ${a.flags.mockApi}`);
  console.log(`files that read source/docs files      ${a.flags.readFile}`);
  console.log(`files transform-eligible               ${a.eligibleFiles}`);
  console.log(`files blocked                          ${a.blockedFiles.length}`);
  for (const b of a.blockedFiles) console.log(`  - ${b.file} :: ${b.blockers.join('; ')}`);
  console.log(`\nIf every eligible file collapses to ONE registered case: ${a.eligibleFiles} cases from those files.`);
  if (a.nestedFiles.length > 0) {
    console.log(`Blocked files still register their loop-generated cases until hand-converted: ${a.nestedFiles.join(', ')}`);
  }
}

function printCount(rows) {
  for (const row of rows) {
    console.log(`${row.file}: cases=${row.cases} lineStartTests=${row.lineStartTests} ` +
      `assertCalls=${row.assertCallsLexical} assertCallsRaw=${row.assertCallsRaw} ` +
      `canTransform=${row.canTransform}${row.blockers.length ? ` blockers=${JSON.stringify(row.blockers)}` : ''}`);
  }
}

function main() {
  const argv = process.argv.slice(2);
  const flags = new Set(argv.filter((a) => a.startsWith('--')));
  const args = argv.filter((a) => !a.startsWith('--'));

  if (flags.has('--scan')) {
    const result = scan();
    if (flags.has('--json')) console.log(JSON.stringify(result, null, 2));
    else printScan(result);
    return;
  }

  if (flags.has('--count')) {
    if (flags.has('--json')) {
      const rows = args.map((file) => summarize(file, analyzeSource(readSource(file), file)));
      console.log(JSON.stringify(rows, null, 2));
    } else {
      printCount(args.map((file) => summarize(file, analyzeSource(readSource(file), file))));
    }
    return;
  }

  if (args.length === 0) {
    if (!(flags.has('--write') && flags.has('--all'))) {
      console.error('Usage: node scripts/consolidate-tests.mjs [--scan [--json] | --count <file...> [--json] | <file> | --write <file> | --write --all [file...]]');
      process.exitCode = 1;
      return;
    }
  }

  if (flags.has('--write')) {
    const all = flags.has('--all');
    let targets = args;
    if (all && targets.length === 0) {
      targets = listTestFiles().filter((file) => analyzeSource(readSource(file), file).canTransform);
      if (targets.length === 0) console.log('--write --all: no transform-eligible files remain');
    }
    for (const file of targets) {
      const normalized = file.replace(/\\/g, '/').replace(/^\.\//, '');
      const allowed = PILOT_ALLOWLIST.includes(normalized)
        || (all && /^src\/game\/[A-Za-z0-9_.-]+\.test\.ts$/.test(normalized));
      if (!allowed) {
        console.error(all
          ? `refusing --write --all for ${file}: only src/game/*.test.ts files may be written`
          : `refusing --write for ${file}: only the two-file pilot allowlist (${PILOT_ALLOWLIST.join(', ')}) may be written (pass --all for the wholesale allowlist)`);
        process.exitCode = 1;
        return;
      }
      const source = readSource(normalized);
      let result;
      try {
        result = transformSource(source, normalized);
      } catch (error) {
        console.error(error instanceof Error ? error.message : String(error));
        process.exitCode = 1;
        if (!all) return;
        continue;
      }
      writeFileSync(fullPath(normalized), result.source, 'utf8');
      const a = result.analysis;
      console.log(`${normalized}: ${a.cases.length} top-level cases -> 1 registered case; ` +
        `assertion calls ${a.assertCallsRaw} (raw) / ${a.assertCallsLexical} (lexical), unchanged`);
    }
    return;
  }

  if (args.length !== 1) {
    console.error('preview takes exactly one file; use --count/--scan for multiple');
    process.exitCode = 1;
    return;
  }
  const file = args[0];
  let result;
  try {
    result = transformSource(readSource(file), file);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
    return;
  }
  const a = result.analysis;
  console.error(`preview: ${file}: ${a.cases.length} cases -> 1 registered case; ` +
    `assertion calls ${a.assertCallsRaw} (raw) / ${a.assertCallsLexical} (lexical), unchanged`);
  process.stdout.write(result.source);
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) main();

export { scan, summarize };
// Convenience export used by the report's parity check.
export { countLineStartTests };
