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
// seat 03 and seat 19 into seat 06. On 2026-12-26 Crime Economics (seat 12)
// folded into Economist (seat 16) and the freed slot 12 went to Markus Vellus
// as the in-fiction author critic (Deus Ex Machina), keeping sixteen reports.
const CONSOLIDATED_91_SEATS = EXPANDED_SEATS.map((file) => (file === '12-crime-economics.md' ? '12-deus-ex-machina.md' : file));

const report = (title = 'W2-FIXTURE-01 — A fixture task', wave = 73) => `# Wave ${wave} — Fixture Review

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
High for the fixture. Unverified: no browser run.

Only file written is this report. No app/tests/git changes.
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

const fullFixture = (seats: string[], wave: number) =>
  Object.fromEntries(seats.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`, wave)]));

const pad = (text: string, extraLines: number) => {
  const footer = 'Only file written is this report. No app/tests/git changes.\n';
  const filler = '- Reviewed fixture evidence line with no placeholder token.\n'.repeat(extraLines);
  return text.replace(footer, `${filler}${footer}`);
};

const synthesis = (wave: number) =>
  `# Wave ${wave} — Synthesis\n\n` + 'Accepted fixture content. '.repeat(15);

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
  const full = Object.fromEntries(EXPANDED_74_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`, 74)]));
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
    EXPANDED_74_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`, 87)]),
  );
  withRoot(eighteen, 87, (root) => {
    const { status, parsed } = runGate(root, 87);
    assert.equal(status, 1);
    assert.equal(parsed.reports.length, 18);
    assert.deepEqual(parsed.missing, [ASSET_FORGE_SEAT]);
    assert.ok(parsed.issues.some((issue: string) => issue.includes('19-asset-forge.md: missing seat report')));
  });

  const nineteen = Object.fromEntries(
    EXPANDED_87_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`, 87)]),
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
    EXPANDED_74_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`, 86)]),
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
    CONSOLIDATED_91_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`, 91)]),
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

  const sixteenAt90 = Object.fromEntries(
    CONSOLIDATED_91_SEATS.map((file, i) => [file, report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`, 90)]),
  );
  withRoot(sixteenAt90, 90, (root) => {
    const { status, parsed } = runGate(root, 90);
    assert.equal(status, 1);
    assert.equal(parsed.missing.length, 4);
    assert.ok(parsed.missing.includes(ASSET_FORGE_SEAT));
    assert.ok(parsed.missing.includes('12-crime-economics.md'));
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
  withRoot({ '01-fix.md': report('W2-FIXTURE-01 — A landed implementation fix', 20) }, 20, (root) => {
    const review = runGate(root, 20);
    assert.equal(review.status, 1, 'without --implementation the expanded review roster still fails closed');
    const run = runGate(root, 20, '--implementation');
    assert.equal(run.status, 0);
    assert.equal(run.parsed.reports.length, 1);
    assert.deepEqual(run.parsed.missing, []);
  });
}],
  ['an implementation wave does not validate a 00-brief.md as a seat report', () => {
  withRoot(
    {
      '00-brief.md': '# Wave 20 brief\n\nA brief without a report contract.\n',
      '01-fix.md': report('W2-FIXTURE-01 — A landed implementation fix', 20),
    },
    20,
    (root) => {
      const run = runGate(root, 20, '--implementation');
      assert.equal(run.status, 0);
      assert.equal(run.parsed.reports.length, 1);
      assert.ok(run.parsed.reports.every((item: { file: string }) => item.file !== '00-brief.md'));
    }
  );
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
  ['report contract: headings-only stub fails naming H1, Unverified, footer and evidence anchor', () => {
  const stub = `# Wave 98 Stub Review

## Verdict
Good.

## Evidence inspected
Nothing read. Filled after the read-only pass returns.

## Findings
No findings.

## Wave-2 task
### W2-STUB-01 — A stub task title that is long enough to pass the eighty character minimum check.
- **Goal:** A concrete stub task description that clearly exceeds the minimum wave-two length check.
- **Files:** src/game/fixture.ts
- **Acceptance:** none yet

## Confidence
High.
`;
  const files = fullFixture(CONSOLIDATED_91_SEATS, 98);
  files[CONSOLIDATED_91_SEATS[0]] = stub;
  withRoot(files, 98, (root) => {
    const { status, parsed } = runGate(root, 98);
    assert.equal(status, 1);
    assert.equal(parsed.ok, false);
    assert.equal(parsed.issues.length, 5);
    const first = parsed.issues.filter((issue: string) => issue.startsWith(`${EXPANDED_SEATS[0]}:`));
    assert.ok(first.some((issue: string) => issue.includes('H1')));
    assert.ok(first.some((issue: string) => issue.includes('Unverified')));
    assert.ok(first.some((issue: string) => issue.includes('footer')));
    assert.ok(first.some((issue: string) => issue.includes('evidence anchor')));
    assert.ok(first.some((issue: string) => issue.includes('unfilled placeholder phrase')));
  });
}],
  ['report contract: each single-clause removal fails exactly once', () => {
  const mutations: Array<[string, (text: string) => string, string]> = [
    ['H1', (text) => text.replace(/^# Wave 73 — Fixture Review/, '# Fixture Review'), 'H1'],
    ['evidence anchor', (text) => text.replace('- src/game/fixture.ts:1 — a real anchor for the fixture.\n', ''), 'evidence anchor'],
    ['Unverified', (text) => text.replace(' Unverified: no browser run.', ''), 'Unverified'],
    ['footer', (text) => text.replace('Only file written is this report. No app/tests/git changes.\n', ''), 'footer'],
  ];
  for (const [label, mutate, needle] of mutations) {
    const files = fullFixture(EXPANDED_SEATS, 73);
    files[EXPANDED_SEATS[0]] = mutate(files[EXPANDED_SEATS[0]]);
    withRoot(files, 73, (root) => {
      const { status, parsed } = runGate(root, 73);
      assert.equal(status, 1, `${label} removal fails the gate`);
      assert.equal(parsed.issues.length, 1, `${label} removal fails exactly once`);
      assert.ok(parsed.issues[0].startsWith(`${EXPANDED_SEATS[0]}:`), `${label}: ${parsed.issues[0]}`);
      assert.ok(parsed.issues[0].includes(needle), `${label}: ${parsed.issues[0]}`);
    });
  }
}],
  ['report contract: unfilled placeholder phrase fails while lowercase and quoted prose passes', () => {
  const files = fullFixture(EXPANDED_SEATS, 73);
  files[EXPANDED_SEATS[0]] = files[EXPANDED_SEATS[0]].replace(
    '- src/game/fixture.ts:1 — a real anchor for the fixture.',
    '- probe: Filled after the read-only pass returns.\n- src/game/fixture.ts:1 — a real anchor for the fixture.',
  );
  withRoot(files, 73, (root) => {
    const { status, parsed } = runGate(root, 73);
    assert.equal(status, 1);
    assert.equal(parsed.issues.length, 1);
    assert.ok(parsed.issues[0].includes('unfilled placeholder phrase'));
  });

  const clean = fullFixture(EXPANDED_SEATS, 73);
  clean[EXPANDED_SEATS[0]] = clean[EXPANDED_SEATS[0]].replace(
    'High for the fixture. Unverified: no browser run.',
    'High for the fixture. Unverified: no browser run. Lowercase todo tbd fixme are prose, and the quoted probe "Filled after the pass" / `lorem ipsum` is cited, not a placeholder.',
  );
  withRoot(clean, 73, (root) => {
    const { status, parsed } = runGate(root, 73);
    assert.equal(status, 0);
    assert.equal(parsed.ok, true);
    assert.deepEqual(parsed.issues, []);
  });
}],
  ['report contract: compliant sixteen-report fixture passes with no warnings', () => {
  const files = Object.fromEntries(
    EXPANDED_SEATS.map((file, i) => [file, pad(report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`, 73), 130)]),
  );
  files['00-synthesis.md'] = synthesis(73);
  withRoot(files, 73, (root) => {
    const { status, parsed } = runGate(root, 73);
    assert.equal(status, 0);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.reports.length, 16);
    assert.deepEqual(parsed.issues, []);
    assert.deepEqual(parsed.warnings, []);
    assert.ok(parsed.reports.every((item: { lines: number }) => item.lines >= 150 && item.lines <= 250));
  });
}],
  ['report contract: historical waves 87 and 91 still pass', () => {
  const files87 = { ...fullFixture(EXPANDED_87_SEATS, 87), '00-synthesis.md': synthesis(87) };
  withRoot(files87, 87, (root) => {
    const { status, parsed } = runGate(root, 87);
    assert.equal(status, 0);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.reports.length, 19);
    assert.deepEqual(parsed.issues, []);
  });

  const files91 = {
    ...fullFixture(CONSOLIDATED_91_SEATS, 91),
    '00-synthesis.md': synthesis(91),
  };
  withRoot(files91, 91, (root) => {
    const { status, parsed } = runGate(root, 91, '--require-synthesis');
    assert.equal(status, 0);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.reports.length, 16);
    assert.deepEqual(parsed.issues, []);
  });
}],
  ['report contract: line count outside 150–250 warns but does not fail', () => {
  withRoot({ ...fullFixture(EXPANDED_SEATS, 73), '00-synthesis.md': synthesis(73) }, 73, (root) => {
    const { status, parsed } = runGate(root, 73);
    assert.equal(status, 0);
    assert.deepEqual(parsed.issues, []);
    assert.equal(parsed.warnings.length, 16);
    assert.ok(parsed.warnings.every((warning: string) => warning.includes('outside 150–250')));
  });

  const longFiles = Object.fromEntries(
    EXPANDED_SEATS.map((file, i) => [file, pad(report(`W2-FIXTURE-${i + 1} — Seat ${i + 1}`, 73), 240)]),
  );
  longFiles['00-synthesis.md'] = synthesis(73);
  withRoot(longFiles, 73, (root) => {
    const { status, parsed } = runGate(root, 73);
    assert.equal(status, 0);
    assert.deepEqual(parsed.issues, []);
    assert.ok(parsed.warnings.some((warning: string) => warning.includes('outside 150–250')));
  });
}],
];












test('gamedevWaveGate.test.ts — 18 cases', async () => {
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
