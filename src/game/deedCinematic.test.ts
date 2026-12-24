// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  announceDeedCinematic,
  clearDeedCinematicListeners,
  deedCinematicCopy,
  deedCinematicScene,
  statusCinematicScene,
  subscribeDeedCinematic,
  takeFreshDeeds,
  type DeedCinematicScene,
} from './deedCinematic';
import type { DeedEntry } from './types';

function deed(partial: Partial<DeedEntry> = {}): DeedEntry {
  return {
    id: 'deed_1_infanticide_0',
    kind: 'infanticide',
    label: 'Killed a child',
    epithet: 'Child Killer',
    ethical: -40,
    cycle: 3,
    note: 'A foundling left on the marble.',
    ...partial,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a negative deed brands the player in the Censor’s Ledger', () => {
  const scene = deedCinematicScene(deed(), 80);
  assert.equal(scene.kind, 'deed');
  assert.equal(scene.deedKind, 'infanticide');
  const copy = deedCinematicCopy(scene);
  assert.equal(copy.virtue, false);
  assert.equal(copy.heading, 'A BRAND IS EARNED');
  assert.equal(copy.title, 'Child Killer');
  assert.equal(copy.primaryLabel, 'THE BRAND');
  assert.equal(copy.eyebrow, "THE CENSOR'S LEDGER · CYCLE 3");
  assert.deepEqual(
    copy.ledger.map((r) => `${r.label}:${r.value}`),
    ['DEED WEIGHT:40', 'NOTORIETY:+20 · 80 / 100', 'CYCLE:3']
  );
  assert.ok(copy.phases[1].line.includes('brands you "Child Killer"'));
}],
  ['a positive deed records a virtue with the gold palette', () => {
  const scene = deedCinematicScene(
    deed({ kind: 'mercy', label: 'Showed mercy', epithet: 'Merciful', ethical: 20 }),
    0
  );
  const copy = deedCinematicCopy(scene);
  assert.equal(copy.virtue, true);
  assert.equal(copy.heading, 'A VIRTUE IS RECORDED');
  assert.equal(copy.primaryLabel, 'THE VIRTUE');
  assert.ok(copy.phases[1].line.includes('records the virtue: Merciful'));
  assert.deepEqual(
    copy.ledger.map((r) => `${r.label}:${r.value}`),
    ['DEED WEIGHT:20', 'NOTORIETY:+0 · 0 / 100', 'CYCLE:3']
  );
}],
  ['the ledger separates the deed weight from the applied penalty (heir eugenics −18 vs weight 40)', () => {
  const scene = deedCinematicScene(
    deed({ kind: 'infanticide', label: 'Consumed an heir in the splicing theatre', epithet: 'Child Killer', ethical: -18 }),
    12
  );
  const copy = deedCinematicCopy(scene);
  assert.deepEqual(
    copy.ledger.map((r) => `${r.label}:${r.value}`),
    ['DEED WEIGHT:40', 'NOTORIETY:+9 · 12 / 100', 'CYCLE:3']
  );
}],
  ['the alcoholic household status maps into a status scene', () => {
  const scene = statusCinematicScene('alcoholic', 4, 12);
  assert.equal(scene.kind, 'status');
  assert.equal(scene.statusId, 'alcoholic');
  assert.equal(scene.epithet, 'Alcoholic');
  assert.equal(scene.ethical, -8);
  const copy = deedCinematicCopy(scene);
  assert.equal(copy.eyebrow, 'THE HOUSEHOLD LEDGER · CYCLE 4');
  assert.equal(copy.title, 'Alcoholic');
  assert.equal(copy.secondaryValue, 'Lost to the bottle');
  // W2-PSY-16 — a household status is not a deed: no weight, no notoriety gain.
  assert.deepEqual(
    copy.ledger.map((r) => `${r.label}:${r.value}`),
    ['CYCLE:4'],
    'a status scene prints no DEED WEIGHT or NOTORIETY row (nothing records them)'
  );
}],
  ['W2-PSY-16 — a real deed keeps its weight and notoriety rows (the status fix never touches deeds)', () => {
  const scene = deedCinematicScene(deed({ kind: 'adultery', ethical: -12 }), 6);
  const copy = deedCinematicCopy(scene);
  assert.deepEqual(
    copy.ledger.map((r) => `${r.label}:${r.value}`),
    ['DEED WEIGHT:12', 'NOTORIETY:+6 · 6 / 100', 'CYCLE:3']
  );
}],
  ['announceDeedCinematic broadcasts to subscribers and clearDetaches them', () => {
  const g = globalThis as unknown as { window?: unknown };
  const hadWindow = Object.prototype.hasOwnProperty.call(g, 'window');
  const previousWindow = g.window;
  try {
    delete g.window;
    assert.doesNotThrow(() => announceDeedCinematic(deedCinematicScene(deed(), 55))); // no-op without a DOM

    g.window = globalThis;
    const got: DeedCinematicScene[] = [];
    const unsubscribe = subscribeDeedCinematic((scene) => got.push(scene));
    const scene = deedCinematicScene(deed(), 55);
    announceDeedCinematic(scene);
    assert.deepEqual(got, [scene]);

    unsubscribe();
    announceDeedCinematic(scene);
    assert.equal(got.length, 1, 'an unsubscribed listener must not fire');

    clearDeedCinematicListeners();
    subscribeDeedCinematic((s) => got.push(s));
    clearDeedCinematicListeners();
    announceDeedCinematic(scene);
    assert.equal(got.length, 1, 'cleared listeners must not fire');
  } finally {
    clearDeedCinematicListeners();
    if (hadWindow) g.window = previousWindow;
    else delete g.window;
  }
}],
  ['takeFreshDeeds announces each ledger id once and survives reorder, duplicates and reloads', () => {
  const a = deed({ id: 'deed_a' });
  const b = deed({ id: 'deed_b' });
  const c = deed({ id: 'deed_c' });
  const seen = new Set<string>(['deed_a']);
  assert.deepEqual(takeFreshDeeds([a, b], seen).map((d) => d.id), ['deed_b']);
  assert.deepEqual(takeFreshDeeds([b, a, b], seen), [], 'already shown ids never re-fire');
  assert.deepEqual(takeFreshDeeds([c, b, a], seen).map((d) => d.id), ['deed_c']);
  assert.deepEqual(takeFreshDeeds([c, b, a], new Set([a.id, b.id, c.id])), [], 'a loaded ledger is already seen');
}],
];








test('deedCinematic.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'deedCinematic.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
