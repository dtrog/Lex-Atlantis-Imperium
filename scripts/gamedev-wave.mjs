#!/usr/bin/env node
/**
 * gamedev-wave — offline gate for the Atlantis gamedevelopment team reports.
 *
 *   npm run wave:check -- --wave 1 [--json] [--require-synthesis] [--root <dir>]
 *   npm run wave:check -- --wave 20 --implementation [--require-synthesis]
 *
 * Dependency-free. Validates the expected seat files, the required report
 * headings, a non-empty Wave-2 task, leftover placeholders, local links and a
 * synthesis file when required. Exits 1 with a readable issue list, or 0 when
 * the wave is complete. `--root` exists so the gate can be smoke-tested against
 * a temporary fixture without touching the real wave directory.
 *
 * Since Wave 96 (W2-TEST-95-01) the gate also runs the unit-test parity check
 * (`scripts/test-parity.mjs --json`) when the checker and its committed
 * manifest exist under `--root`, and reports it under `parity`. A red parity
 * run fails the gate. Fixture roots / historical roots without the checker or
 * manifest skip parity (never required); `--no-parity` skips it explicitly,
 * `--parity` requires it and fails when the checker or manifest is missing.
 *
 * Since Wave 102 (W2-PROGRAMMER-101-01) the gate also runs the unit fleet
 * (`node_modules/.bin/tsx --test --test-reporter=tap` over `src/game/*.test.ts`)
 * and reports it under `unit`. A PASS now needs a green TAP summary: the runner
 * must exit 0, emit a summary block whose `# tests` matches the plan and the
 * unit-file count, with tests > 0 and pass === tests and fail/cancelled/skipped/
 * todo all zero, and no top-level `not ok`. A red suite therefore blocks PASS.
 * If unit files exist under `root` but `node_modules/.bin/tsx` is missing the
 * gate fails (it never silently passes a suite it did not run); fixture roots
 * with no unit fleet skip this step. `--no-unit` skips explicitly, `--unit`
 * requires the fleet and a runner and fails when either is missing.
 *
 * Since Wave 99 (W2-HARNESS-REPORT-CONTRACT-01) full review waves (wave >= 19,
 * not --implementation) also enforce the report contract per seat report: an
 * H1 `# Wave <N> — …` naming the wave, at least one executed-evidence
 * `file:line` anchor, the word `Unverified`, a read-only footer, and no
 * placeholder hit (uppercase-only TODO/TBD/FIXME, template markers, unfilled
 * phrases). Seat reports outside 150–250 lines warn only.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const CORE_SEATS = [
  '01-redteam-and-testing.md',
  '02-gameplay-and-onboarding.md',
  '03-player-psychology-personas.md',
  '04-eugenicist-doctrine.md',
  '05-storyteller-lore.md',
  '06-art-director.md',
  '07-art-refiner.md',
  '08-programmer.md',
  '09-audio-engineer.md',
  '10-deepseek-harness.md',
];

// At the user's direction Wave 19 expanded the panel from ten to sixteen seats.
// Waves 1 and 13 keep their historical ten-report roster; expanded review waves
// (Wave 19+) must have all sixteen reports, so a silent missing seat can no
// longer pass the gate. Implementation-only waves (e.g. Wave 20, where four
// seats implement the accepted queue) declare themselves with --implementation
// and keep present-file validation.
const EXPANDED_SEATS = [
  ...CORE_SEATS,
  '11-player-kinds.md',
  '12-crime-economics.md',
  '13-chemist.md',
  '14-zersetzung-officer.md',
  '15-propagandist.md',
  '16-economist.md',
];

// At the user's direction (2026-12-23) Wave 74 added two more seats: the
// dark-gamers panel (seat 17) and the dedicated Psychiatrist (seat 18).
// Expanded review waves from Wave 74 require all eighteen reports.
const EXPANDED_74_SEATS = [
  ...EXPANDED_SEATS,
  '17-wicked-sadistic-machiavellian-gamers.md',
  '18-psychiatrist.md',
];

// Wave 87 added the nineteenth seat: the Asset Forge seat, which owns the
// offline provenance gate for manifests, hashes and rebuild recipes.
// Full review waves from Wave 87 on require all nineteen reports; Waves 74–86
// keep their historical eighteen-seat roster.
const EXPANDED_87_SEATS = [...EXPANDED_74_SEATS, '19-asset-forge.md'];

// At the user's direction (2026-12-24) Wave 91 consolidated the review panel
// back to sixteen actors to match the sixteen-agent concurrency ceiling:
// former seats 17–18 (dark-triad gamers, Psychiatrist) are merged into seat 03,
// and former seat 19 (Asset Forge) is merged into seat 06. Review waves from
// Wave 91 require all sixteen reports; Waves 87–90 keep their nineteen-seat
// historical roster.
const CONSOLIDATED_91_SEATS = [...EXPANDED_SEATS];

const REQUIRED_HEADINGS = [
  { key: 'verdict', pattern: /^##\s+Verdict\b/im },
  { key: 'wave2', pattern: /^##\s+Wave-2 task\b/im },
  { key: 'confidence', pattern: /^##\s+Confidence\b/im },
];

// The expanded review waves also require evidence and a findings table.
const EXPANDED_HEADINGS = [
  { key: 'evidence', pattern: /^##\s+Evidence inspected\b/im },
  { key: 'findings', pattern: /^##\s+Findings\b/im },
];

// W2-HARNESS-REPORT-CONTRACT-01 (Wave 99): full review waves enforce the
// report contract the skill advertises, not just the five headings. These
// checks run only when `expandedWave` is true (wave >= 19 and not
// --implementation), so implementation waves and the earlier waves keep the
// shape-only gate they had before.
const EVIDENCE_ANCHOR = /\b[A-Za-z0-9_./-]+\.[A-Za-z][A-Za-z0-9]*:\d+\b/;
const UNVERIFIED_WORD = /\bunverified\b/i;
const READ_ONLY_FOOTER = /only file [a-z]+ is this report|no app\/tests\/git/i;
const PLACEHOLDER_MARKER = /\b(?:TODO|TBD|FIXME)\b/; // uppercase only: lowercase TAP summary words are not placeholders
const PLACEHOLDER_TEMPLATE = /\{\{[^}]+\}\}|\[PLACEHOLDER\]/i;
const UNFILLED_PHRASE = /filled after|to be filled|lorem ipsum/i;
// Reports that cite the stub probe quote the unfilled phrases inside backticks
// or quotation marks (Waves 91/98); only unquoted prose counts as unfilled.
const stripQuotedAndCode = (text) =>
  text
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/"[^"\n]*"/g, ' ')
    .replace(/“[^”\n]*”/g, ' ')
    .replace(/‘[^’\n]*’/g, ' ');

const args = process.argv.slice(2);
const readArg = (name, fallback = null) => {
  const eq = args.find((arg) => arg.startsWith(`${name}=`));
  if (eq) return eq.slice(name.length + 1);
  const at = args.indexOf(name);
  return at >= 0 && args[at + 1] && !args[at + 1].startsWith('--') ? args[at + 1] : fallback;
};

const wave = Number(readArg('--wave', '1'));
const root = path.resolve(readArg('--root', process.cwd()));
const json = args.includes('--json');
const requireSynthesis = args.includes('--require-synthesis');
const implementation = args.includes('--implementation');
const noParity = args.includes('--no-parity');
const requireParity = args.includes('--parity');
const noUnit = args.includes('--no-unit');
const requireUnit = args.includes('--unit');
const waveDir = path.join(root, 'docs', 'gamedev-team', `wave-${wave}`);

const issues = [];
const warnings = [];
const missing = [];
const reports = [];
let synthesis = null;
let parity = null;
let unit = null;

/** Parse the trailing node:test TAP summary block; null unless every count is present. */
function parseTapSummary(stdout) {
  const lines = String(stdout ?? '').split(/\r?\n/);
  const counts = {};
  for (const line of lines) {
    const m = line.match(/^# (tests|pass|fail|cancelled|skipped|todo) (\d+)\s*$/);
    if (m) counts[m[1]] = Number(m[2]);
    const plan = line.match(/^1\.\.(\d+)\s*$/);
    if (plan) counts.plan = Number(plan[1]);
  }
  const required = ['tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo', 'plan'];
  if (!required.every((key) => Number.isInteger(counts[key]))) return null;
  return {
    ...counts,
    header: lines.some((line) => /^TAP version \d+\s*$/.test(line)),
    topLevelFailure: lines.some((line) => /^not ok \d+ - /.test(line)),
  };
}

/** Green means every planned top-level test ran, passed, and nothing was skipped/todo/cancelled. */
function tapIsGreen(tap, expectedFiles) {
  if (!tap) return false;
  return (
    tap.header === true &&
    tap.tests > 0 &&
    tap.tests === expectedFiles &&
    tap.plan === tap.tests &&
    tap.pass === tap.tests &&
    tap.fail === 0 &&
    tap.cancelled === 0 &&
    tap.skipped === 0 &&
    tap.todo === 0 &&
    tap.topLevelFailure === false
  );
}

if (!Number.isInteger(wave) || wave < 1) {
  issues.push('--wave must be a positive integer');
  process.exitCode = 1;
}

if (!issues.length && !existsSync(waveDir)) {
  issues.push(`wave directory not found: ${path.relative(root, waveDir)}`);
} else if (!issues.length) {
  const present = readdirSync(waveDir).filter((f) => f.endsWith('.md'));
  const expandedWave = wave >= 19 && !implementation;
  const expected =
    wave === 1 || wave === 13
      ? CORE_SEATS
      : expandedWave
        ? wave >= 91
          ? CONSOLIDATED_91_SEATS
          : wave >= 87
            ? EXPANDED_87_SEATS
            : wave >= 74
              ? EXPANDED_74_SEATS
              : EXPANDED_SEATS
        : present.filter((f) => f !== '00-synthesis.md').sort();
  if (wave !== 1 && wave !== 13 && expected.length === 0) {
    issues.push(`no seat reports found in docs/gamedev-team/wave-${wave}`);
  }

  for (const file of expected) {
    const full = path.join(waveDir, file);
    if (!existsSync(full)) {
      missing.push(file);
      issues.push(`${file}: missing seat report`);
      continue;
    }
    const text = readFileSync(full, 'utf8');
    const lines = text.split('\n').length;
    const headings = {};
    const headingsToCheck = expandedWave
      ? [...REQUIRED_HEADINGS, ...EXPANDED_HEADINGS]
      : REQUIRED_HEADINGS;
    for (const { key, pattern } of headingsToCheck) {
      headings[key] = pattern.test(text);
      if (!headings[key]) {
        const label =
          { verdict: 'Verdict', wave2: 'Wave-2 task', confidence: 'Confidence', evidence: 'Evidence inspected', findings: 'Findings' }[key] ?? key;
        issues.push(`${file}: missing required heading "${label}"`);
      }
    }

    const wave2Match = text.match(/^##\s+Wave-2 task\b[^\n]*\n([\s\S]*?)(?=\n##\s+|(?![\s\S]))/im);
    const wave2Text = (wave2Match?.[1] ?? '').trim();
    if (wave2Text.length < 80) {
      issues.push(`${file}: Wave-2 task section is empty or too short (${wave2Text.length} chars)`);
    }

    if (expandedWave) {
      const first = text.split(/\r?\n/, 1)[0];
      if (!new RegExp(`^# Wave ${wave} — \\S`).test(first)) {
        issues.push(`${file}: H1 must start with "# Wave ${wave} — <title>" (found "${first.slice(0, 80)}")`);
      }
      if (!EVIDENCE_ANCHOR.test(text)) {
        issues.push(`${file}: missing executed-evidence anchor (no file:line token found)`);
      }
      if (!UNVERIFIED_WORD.test(text)) {
        issues.push(`${file}: missing Unverified word in the report`);
      }
      if (!READ_ONLY_FOOTER.test(text)) {
        issues.push(`${file}: missing read-only footer ("only file <x> is this report" or "no app/tests/git")`);
      }
    }

    if (PLACEHOLDER_MARKER.test(text) || PLACEHOLDER_TEMPLATE.test(text)) {
      issues.push(`${file}: leftover placeholder token`);
    }
    if (expandedWave && UNFILLED_PHRASE.test(stripQuotedAndCode(text))) {
      issues.push(`${file}: unfilled placeholder phrase ("Filled after" / "to be filled" / "lorem ipsum")`);
    }

    for (const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const raw = match[1].trim().replace(/^<|>$/g, '');
      if (!raw || /^(https?:|mailto:|tel:|#|data:)/i.test(raw)) continue;
      const target = raw.split('#')[0];
      if (!target) continue;
      const candidates = [
        path.resolve(path.dirname(full), target),
        path.resolve(root, target),
      ];
      if (!candidates.some((candidate) => existsSync(candidate))) {
        issues.push(`${file}: broken local link -> ${raw}`);
      }
    }

    if (expandedWave) {
      if (lines < 150 || lines > 250) {
        warnings.push(`${file}: ${lines} lines (outside 150–250); seat report target is 150–250`);
      }
    } else if (lines > 300) {
      warnings.push(`${file}: ${lines} lines (>300); consider trimming for synthesis`);
    }
    reports.push({ file, lines, headings });
  }

  const titles = new Map();
  for (const file of expected) {
    const full = path.join(waveDir, file);
    if (!existsSync(full)) continue;
    const text = readFileSync(full, 'utf8');
    const match = text.match(/^##\s+Wave-2 task\b[^\n]*\n([\s\S]*?)(?=\n##\s+|(?![\s\S]))/im);
    if (!match) continue;
    const titleLine = match[1]
      .split('\n')
      .map((line) => line.trim())
      .find((line) => /^###\s+|^\*\*[^*].+\*\*/.test(line));
    if (!titleLine) continue;
    const title = titleLine.replace(/^###\s+|^\*\*|\*\*$/g, '').replace(/\s+/g, ' ').trim();
    if (titles.has(title)) {
      issues.push(`${file}: duplicate Wave-2 task title "${title}" (also in ${titles.get(title)})`);
    } else {
      titles.set(title, file);
    }
  }

  const synthesisPath = path.join(waveDir, '00-synthesis.md');
  if (existsSync(synthesisPath) && statSync(synthesisPath).size > 200) {
    synthesis = {
      file: '00-synthesis.md',
      lines: readFileSync(synthesisPath, 'utf8').split('\n').length,
    };
  } else if (requireSynthesis) {
    missing.push('00-synthesis.md');
    issues.push('00-synthesis.md: missing or too short (required by --require-synthesis)');
  } else {
    warnings.push('00-synthesis.md is not present yet');
  }

  // Unit fleet (W2-PROGRAMMER-101-01): a PASS is only allowed over a green
  // TAP summary. Runs the tree under `root`, not the gate's own repository.
  const unitDir = path.join(root, 'src', 'game');
  const unitRunner = path.join(
    root,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'tsx.cmd' : 'tsx',
  );
  const unitFiles = existsSync(unitDir)
    ? readdirSync(unitDir).filter((f) => f.endsWith('.test.ts')).sort().map((f) => `src/game/${f}`)
    : [];
  const unitFleetPresent = unitFiles.length > 0;
  if (!noUnit && unitFleetPresent && existsSync(unitRunner)) {
    const run = spawnSync(unitRunner, ['--test', '--test-reporter=tap', ...unitFiles], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 128 * 1024 * 1024,
      env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' },
    });
    const tap = parseTapSummary(run.stdout);
    const unitOk = run.status === 0 && !run.error && tapIsGreen(tap, unitFiles.length);
    unit = {
      ran: true,
      ok: unitOk,
      exitCode: run.status,
      summary: tap
        ? {
            files: unitFiles.length,
            tests: tap.tests,
            pass: tap.pass,
            fail: tap.fail,
            cancelled: tap.cancelled,
            skipped: tap.skipped,
            todo: tap.todo,
            plan: tap.plan,
          }
        : null,
    };
    if (!unitOk) {
      const bits = [];
      if (tap) {
        bits.push(
          `TAP tests=${tap.tests}/${unitFiles.length} plan=${tap.plan} pass=${tap.pass} fail=${tap.fail} cancelled=${tap.cancelled} skipped=${tap.skipped} todo=${tap.todo}${tap.header ? '' : ' missing-TAP-header'}${tap.topLevelFailure ? ' not-ok-present' : ''}`,
        );
      } else {
        bits.push('no parseable TAP summary');
      }
      if (run.error) bits.push(`spawn error: ${run.error.message}`);
      const failing = String(run.stdout ?? '')
        .split(/\r?\n/)
        .filter((line) => /^\s*not ok \d+ - /.test(line))
        .map((line) => line.trim())
        .slice(0, 8);
      if (failing.length) bits.push(`failing: ${failing.join('; ')}`);
      const stderrTail = String(run.stderr ?? '').trim().split(/\r?\n/).filter(Boolean).slice(-2).join(' ').slice(0, 240);
      if (stderrTail) bits.push(`stderr: ${stderrTail}`);
      issues.push(`unit: unit suite is not green (exit ${run.status}${run.signal ? `, signal ${run.signal}` : ''}) — ${bits.join(' · ')}`);
    }
  } else if (!noUnit && requireUnit && (!unitFleetPresent || !existsSync(unitRunner))) {
    unit = {
      ran: false,
      ok: false,
      reason: !unitFleetPresent
        ? 'no src/game/*.test.ts unit fleet under root'
        : 'node_modules/.bin/tsx is missing under root',
    };
    issues.push(`unit: --unit was requested but ${unit.reason}`);
  } else if (!noUnit && unitFleetPresent) {
    // The fleet exists but the runner is missing: fail closed instead of
    // reporting PASS over tests that were never executed.
    unit = { ran: false, ok: false, reason: 'node_modules/.bin/tsx is missing under root' };
    issues.push(`unit: ${unitFiles.length} unit test file(s) found but ${unit.reason} — run npm install or pass --no-unit`);
  } else {
    unit = {
      ran: false,
      ok: null,
      reason: noUnit ? '--no-unit' : 'no src/game/*.test.ts unit fleet under root',
    };
  }

  // Unit-test parity (W2-TEST-95-01): additive, only when the tree under
  // `root` ships both the checker and its committed manifest. The parity
  // script resolves its own repository root from its file path, so `root`
  // (not the gate's cwd) decides which tree is checked.
  const parityScript = path.join(root, 'scripts', 'test-parity.mjs');
  const parityManifest = path.join(root, 'scripts', 'test-parity-manifest.json');
  if (!noParity && existsSync(parityScript) && existsSync(parityManifest)) {
    const run = spawnSync(process.execPath, [parityScript, '--json'], {
      cwd: root,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    let summary = null;
    try {
      summary = JSON.parse(run.stdout || '').summary ?? null;
    } catch {
      summary = null;
    }
    const parityOk = run.status === 0 && summary !== null && summary.ok === true;
    parity = { ran: true, ok: parityOk, exitCode: run.status, summary };
    if (!parityOk) {
      const detail = summary
        ? [
            ...(summary.missingFiles ?? []).map((file) => `missing test file ${file}`),
            ...(summary.extraFiles ?? []).map((file) => `unregistered test file ${file}`),
            ...(summary.problems ?? []).flatMap((problem) =>
              (problem.problems ?? []).map((text) => `${problem.file}: ${text}`),
            ),
          ]
        : [`parity checker produced no JSON summary (exit ${run.status}${run.signal ? `, signal ${run.signal}` : ''})`];
      const shown = detail.slice(0, 6).join('; ');
      const rest = detail.length > 6 ? `; … ${detail.length - 6} more` : '';
      issues.push(`parity: test-parity.mjs exited ${run.status}${detail.length ? ` — ${shown}${rest}` : ''}`);
    }
  } else if (!noParity && requireParity) {
    parity = { ran: false, ok: false, reason: 'scripts/test-parity.mjs or scripts/test-parity-manifest.json is missing under root' };
    issues.push(`parity: --parity was requested but ${parity.reason}`);
  } else {
    parity = {
      ran: false,
      ok: null,
      reason: noParity ? 'skipped by --no-parity' : 'checker or manifest not present under root',
    };
  }
}

const ok = issues.length === 0;
if (json) {
  console.log(JSON.stringify({ wave, ok, reports, missing, issues, warnings, synthesis, parity, unit }, null, 2));
} else {
  console.log(`gamedev-wave check · wave ${wave} · ${ok ? 'PASS' : 'FAIL'}`);
  console.log(`  reports: ${reports.length} checked · missing: ${missing.length} · issues: ${issues.length}`);
  for (const report of reports) {
    console.log(`  ok  ${report.file} (${report.lines} lines)`);
  }
  if (unit) {
    const u = unit.summary;
    const label = unit.ok === true ? 'PASS' : unit.ok === false ? (unit.ran ? 'FAIL' : 'FAIL (not run)') : `skipped (${unit.reason})`;
    console.log(
      `  unit: ${label}${
        u
          ? ` · files=${u.files} tests=${u.tests} plan=${u.plan} pass=${u.pass} fail=${u.fail} cancelled=${u.cancelled} skipped=${u.skipped} todo=${u.todo}`
          : ''
      }`,
    );
  }
  if (parity) {
    const p = parity.summary;
    const label = !parity.ran ? `skipped (${parity.reason})` : parity.ok ? 'PASS' : 'FAIL';
    console.log(
      `  parity: ${label}${
        p
          ? ` · files=${p.files} raw=${p.rawAssertions}/${p.baselineRawAssertions} lexical=${p.lexicalAssertions}/${p.baselineLexicalAssertions} nameChecks=${p.nameChecks} missingFiles=${p.missingFiles.length} extraFiles=${p.extraFiles.length} problems=${p.problems.length}`
          : ''
      }`,
    );
  }
  for (const issue of issues) console.log(`  !!  ${issue}`);
  for (const warning of warnings) console.log(`  ~   ${warning}`);
}
process.exit(ok ? 0 : 1);
