// @consolidated-by scripts/consolidate-tests.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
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
const EXPANDED_SEATS = [
  ...CORE_SEATS,
  '11-player-kinds.md',
  '12-crime-economics.md',
  '13-chemist.md',
  '14-zersetzung-officer.md',
  '15-propagandist.md',
  '16-economist.md',
];
// Wave 74 (user direction 2026-12-23) adds the dark-gamers seat and the
// dedicated Psychiatrist; expanded review waves from 74 require all eighteen.
const EXPANDED_74_SEATS = [
  ...EXPANDED_SEATS,
  '17-wicked-sadistic-machiavellian-gamers.md',
  '18-psychiatrist.md',
];
// Wave 87 adds the nineteenth seat, the Asset Forge seat; full review waves
// from Wave 87 on require all nineteen reports.
const ASSET_FORGE_SEAT = '19-asset-forge.md';
const EXPANDED_87_SEATS = [...EXPANDED_74_SEATS, ASSET_FORGE_SEAT];
// Wave 91 (user direction 2026-12-24) consolidated the panel back to sixteen
// actors for the sixteen-agent concurrency ceiling: seats 17–18 merged into
// seat 03 and seat 19 into seat 06. Waves 87–90 keep the nineteen-seat roster.
const CONSOLIDATED_91_SEATS = [...EXPANDED_SEATS];

const report = (title = 'W2-FIXTURE-01 — A fixture task') => `# Wave 99 — Fixture Review

## Verdict
Pass. The fixture is long enough to clear the gate.

## Evidence inspected
- src/game/fixture.ts:1 — a real anchor for the fixture.

## Findings
| ID | Sev | Evidence | Impact | Fix |
| :--- | :---: | :--- | :--- | :--- |
| F-01 | P2 | fixture:1 | none | keep |

## Wave-2 task
### ${title}
- **Goal:** A concrete fixture task description that clearly exceeds the minimum wave-two length check.
- **Files:** src/game/fixture.ts
- **Acceptance:** the fixture gate passes

## Confidence
High for the fixture; no browser run.
`;

function withRoot(files: Record<string, string>, wave: number, fn: (root: string) => void) {
  const root = mkdtempSync(path.join(tmpdir(), 'lex-wave-gate-'));
  try {
    const dir = path.join(root, 'docs', 'gamedev-team', `wave-${wave}`);
    mkdirSync(dir, { recursive: true });
    for (const [file, text] of Object.entries(files)) writeFileSync(path.join(dir, file), text);
    fn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function runGate(root: string, wave: number, ...extra: string[]) {
  const result = spawnSync(
    process.execPath,
    ['scripts/gamedev-wave.mjs', '--wave', String(wave), '--root', root, '--json', ...extra],
    { cwd: ROOT, encoding: 'utf8' },
  );
  return { status: result.status, parsed: JSON.parse(result.stdout) };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['expanded review wave fails closed when seats are missing', () => {
  withRoot({ [EXPANDED_SEATS[0]]: report() }, 73, (root) => {
    const { status, parsed } = runGate(root, 73);
    assert.equal(status, 1);
    assert.equal(parsed.reports.length, 1);
    assert.equal(parsed.missing.length, 15);
    assert.ok(parsed.missing.includes('11-player-kinds.md'));
    assert.ok(parsed.missing.includes('16-economist.md'));
  });
}],
  ['wave 74 review waves require all eighteen seats and fail closed', () => {
  const files = Object.fromEntries(EXPANDED_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`)]));
  withRoot(files, 74, (root) => {
    const { status, parsed } = runGate(root, 74);
    assert.equal(status, 1);
    assert.equal(parsed.missing.length, 2);
    assert.ok(parsed.missing.includes('17-wicked-sadistic-machiavellian-gamers.md'));
    assert.ok(parsed.missing.includes('18-psychiatrist.md'));
  });
  const full = Object.fromEntries(EXPANDED_74_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`)]));
  withRoot(full, 74, (root) => {
    const { status, parsed } = runGate(root, 74);
    assert.equal(status, 0);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.reports.length, 18);
    assert.deepEqual(parsed.missing, []);
  });
}],
  ['wave 87 review waves require the 19th asset-forge seat and fail closed without it', () => {
  const eighteen = Object.fromEntries(
    EXPANDED_74_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`)]),
  );
  withRoot(eighteen, 87, (root) => {
    const { status, parsed } = runGate(root, 87);
    assert.equal(status, 1);
    assert.equal(parsed.reports.length, 18);
    assert.deepEqual(parsed.missing, [ASSET_FORGE_SEAT]);
    assert.ok(parsed.issues.some((issue: string) => issue.includes('19-asset-forge.md: missing seat report')));
  });

  const nineteen = Object.fromEntries(
    EXPANDED_87_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`)]),
  );
  withRoot(nineteen, 87, (root) => {
    const { status, parsed } = runGate(root, 87);
    assert.equal(status, 0);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.reports.length, 19);
    assert.deepEqual(parsed.missing, []);
    assert.ok(parsed.reports.some((item: { file: string }) => item.file === ASSET_FORGE_SEAT));
  });
}],
  ['wave 86 keeps its eighteen-seat roster; the 19th seat is only required from wave 87', () => {
  const eighteen = Object.fromEntries(
    EXPANDED_74_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`)]),
  );
  withRoot(eighteen, 86, (root) => {
    const { status, parsed } = runGate(root, 86);
    assert.equal(status, 0);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.reports.length, 18);
    assert.deepEqual(parsed.missing, []);
  });
}],
  ['wave 91 consolidates the roster back to sixteen actors and keeps waves 87–90 at nineteen', () => {
  const sixteen = Object.fromEntries(
    CONSOLIDATED_91_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`)]),
  );
  withRoot(sixteen, 91, (root) => {
    const { status, parsed } = runGate(root, 91);
    assert.equal(status, 0);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.reports.length, 16);
    assert.deepEqual(parsed.missing, []);
    for (const merged of [ASSET_FORGE_SEAT, '17-wicked-sadistic-machiavellian-gamers.md', '18-psychiatrist.md']) {
      assert.ok(
        !parsed.reports.some((item: { file: string }) => item.file === merged),
        `${merged} is merged into seat 03 or 06 from wave 91`,
      );
    }
  });

  const missingMerged = { ...sixteen };
  delete missingMerged['03-player-psychology-personas.md'];
  withRoot(missingMerged, 91, (root) => {
    const { status, parsed } = runGate(root, 91);
    assert.equal(status, 1);
    assert.deepEqual(parsed.missing, ['03-player-psychology-personas.md']);
  });

  withRoot(sixteen, 90, (root) => {
    const { status, parsed } = runGate(root, 90);
    assert.equal(status, 1);
    assert.equal(parsed.missing.length, 3);
    assert.ok(parsed.missing.includes(ASSET_FORGE_SEAT));
  });
}],
  ['a complete sixteen-seat expanded wave passes', () => {
  const files = Object.fromEntries(EXPANDED_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`)]));
  withRoot(files, 73, (root) => {
    const { status, parsed } = runGate(root, 73);
    assert.equal(status, 0);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.reports.length, 16);
    assert.deepEqual(parsed.missing, []);
  });
}],
  ['an expanded report without a Findings section fails', () => {
  const files = Object.fromEntries(EXPANDED_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`)]));
  files[EXPANDED_SEATS[0]] = files[EXPANDED_SEATS[0]].replace(/## Findings[\s\S]*?(?=## Wave-2 task)/, '');
  withRoot(files, 73, (root) => {
    const { status, parsed } = runGate(root, 73);
    assert.equal(status, 1);
    assert.ok(parsed.issues.some((issue: string) => issue.includes('Findings')));
  });
}],
  ['a synthesis alone cannot satisfy an expanded wave', () => {
  withRoot({ '00-synthesis.md': '# Wave 73 synthesis\n\n' + 'Content. '.repeat(40) }, 73, (root) => {
    const { status, parsed } = runGate(root, 73, '--require-synthesis');
    assert.equal(status, 1);
    assert.equal(parsed.reports.length, 0);
    assert.equal(parsed.missing.length, 16);
  });
}],
  ['historical review waves keep their ten-seat roster', () => {
  withRoot({ '01-redteam-and-testing.md': report() }, 13, (root) => {
    const { status, parsed } = runGate(root, 13);
    assert.equal(status, 1);
    assert.equal(parsed.missing.length, 9);
  });
}],
  ['legacy implementation waves keep present-file validation', () => {
  const legacy = report().replace(/## Evidence inspected[\s\S]*?(?=## Wave-2 task)/, '');
  withRoot({ '02-legacy-seat.md': legacy }, 2, (root) => {
    const { status, parsed } = runGate(root, 2);
    assert.equal(status, 0);
    assert.equal(parsed.reports.length, 1);
    assert.deepEqual(parsed.missing, []);
  });
}],
  ['an implementation wave declares itself and validates its present reports', () => {
  withRoot({ '01-fix.md': report('W2-FIXTURE-01 — A landed implementation fix') }, 20, (root) => {
    const review = runGate(root, 20);
    assert.equal(review.status, 1, 'without --implementation the expanded review roster still fails closed');
    const run = runGate(root, 20, '--implementation');
    assert.equal(run.status, 0);
    assert.equal(run.parsed.reports.length, 1);
    assert.deepEqual(run.parsed.missing, []);
  });
}],
  ['duplicate Wave-2 task titles fail in an expanded wave', () => {
  const files = Object.fromEntries(EXPANDED_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`)]));
  files[EXPANDED_SEATS[1]] = report('W2-FIXTURE-1 — Seat 1');
  withRoot(files, 73, (root) => {
    const { status, parsed } = runGate(root, 73);
    assert.equal(status, 1);
    assert.ok(parsed.issues.some((issue: string) => issue.includes('duplicate Wave-2 task title')));
  });
}],
];












test('gamedevWaveGate.test.ts — 12 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'gamedevWaveGate.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
