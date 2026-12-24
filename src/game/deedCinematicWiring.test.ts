// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['App watches the deed ledger and the household for new brands', () => {
  const app = source('../App.tsx');
  assert.match(app, /subscribeDeedCinematic\(\(scene\) => \{/);
  assert.match(app, /deedQueueRef\.current\.push\(scene\)/);
  assert.match(app, /const fresh = takeFreshDeeds\(deeds, seenDeedIdsRef\.current\);/);
  assert.match(app, /for \(const deed of fresh\) announceDeedCinematic\(deedCinematicScene\(deed, campaign\.notoriety\)\);/);
  assert.match(app, /deedCinematicOpenRef\.current = true;/);
  assert.ok(!app.includes('deedInitializedRef'), 'the old last-id cursor must not remain');
  assert.match(app, /announceDeedCinematic\(statusCinematicScene\('alcoholic', campaign\.cycle, campaign\.notoriety\)\)/);
  assert.match(app, /nocturneLedger\(campaign\)\.alcoholDependents/);
  assert.match(app, /const \[deedCinematic, setDeedCinematic\] = useState<DeedCinematicScene \| null>\(null\);/);
  assert.match(app, /\{deedCinematic && \(\s*<DeedCinematic3D \{\.\.\.deedCinematic\}/);
  assert.ok(app.includes('flushDeedQueue'), 'queued brands flush after a heavier overlay closes');
}],
  ['loading a saved ledger rebaselines the watcher without replaying a brand', () => {
  const app = source('../App.tsx');
  assert.match(
    app,
    /seenDeedIdsRef\.current = new Set\(\(payload\.campaign\.deeds \?\? \[\]\)\.map\(\(deed\) => deed\.id\)\);\s*deedQueueRef\.current = \[\];\s*deedCinematicOpenRef\.current = false;\s*setDeedCinematic\(null\);\s*householdAlcoholicRef\.current = true;\s*setCampaign\(payload\.campaign\);/,
    'applyLoadedPayload must seed every saved deed as seen and clear stale cinematic queues',
  );
}],
  ['the branding chamber has the three scheduled beats and stable test hooks', () => {
  const chamber = source('../components/DeedCinematic3D.tsx');
  assert.match(chamber, /const AT: Record<Phase, number> = \{ one: 0, two: 2\.4, three: 4\.8 \};/);
  assert.match(chamber, /const DONE_AT = 6\.6;/);
  for (const hook of [
    'deed-cinematic',
    'deed-cinematic-phase-label',
    'deed-cinematic-close',
    'deed-cinematic-canvas-wrap',
    'deed-cinematic-primary',
    'deed-cinematic-secondary',
    'deed-cinematic-ledger',
    'deed-ledger-value',
    'deed-phase-label',
    'deed-phase-line',
  ]) {
    assert.ok(chamber.includes(`data-testid="${hook}"`), `hook ${hook}`);
  }
  assert.match(chamber, /data-kind=\{props\.kind\}/);
  assert.match(chamber, /data-deed=\{props\.deedKind \?\? props\.statusId \?\? ''\}/);
  assert.match(chamber, /data-virtue=\{copy\.virtue\}/);
  assert.match(chamber, /deed_ring/);
}],
  ['the branding chamber has its sound spine and lifts the duck only on a deliberate close', () => {
  const chamber = source('../components/DeedCinematic3D.tsx');
  assert.match(
    chamber,
    /const beat: DeedCueBeat = done \? 'done' : phase;[\s\S]{0,120}audioEngine\.playDeedCue\(copy\.virtue, beat\);/,
    'one cue per scheduled beat, with done resolving the brand',
  );
  assert.match(
    chamber,
    /const closeLedger = useCallback\(\(\) => \{\s*musicEngine\.releaseDuck\(\);\s*onClose\(\);\s*\}, \[onClose\]\);/,
    'Close lifts the score duck before leaving the chamber',
  );
  assert.match(chamber, /onClick=\{closeLedger\}/);
  // W2-PSY-01: after the first beat the brand can be skipped with Escape too.
  assert.match(chamber, /if \(event\.key === 'Escape' && \(done \|\| skippable\)\) closeLedger\(\);/);
  assert.equal(
    (chamber.match(/releaseDuck\(\)/g) ?? []).length,
    1,
    'releaseDuck lives only in closeLedger — never in effect cleanup',
  );
}],
];




test('deedCinematicWiring.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'deedCinematicWiring.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
