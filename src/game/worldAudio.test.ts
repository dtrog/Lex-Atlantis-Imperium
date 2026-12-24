// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  examinatorSting,
  nextZoneCue,
  WORLD_ZONES,
  worldZoneFor,
} from './worldAudio';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['worldZoneFor maps the islands, bridge, palace, arena and Examinator gate', () => {
  assert.equal(worldZoneFor(0, 1.8), 'gate');
  assert.equal(worldZoneFor(0, -16.2), 'civic_quarter');
  assert.equal(worldZoneFor(0, -11.2), 'civic_quarter');
  assert.equal(worldZoneFor(21.5, 2), 'asylum_isle');
  assert.equal(worldZoneFor(10.2, 6.2), 'amphitheatrum');
  assert.equal(worldZoneFor(0, -5.5), 'palace');
  assert.equal(worldZoneFor(-12, 12), 'forum');
  assert.equal(worldZoneFor(Number.NaN, 0), 'forum');
  assert.deepEqual([...WORLD_ZONES].sort(), ['amphitheatrum', 'asylum_isle', 'civic_quarter', 'forum', 'gate', 'palace']);
}],
  ['zone cues only fire on change and Examinator attention has entry hysteresis', () => {
  assert.equal(nextZoneCue(null, 'gate'), 'gate');
  assert.equal(nextZoneCue('gate', 'gate'), null);
  assert.equal(nextZoneCue('gate', 'forum'), 'forum');

  assert.deepEqual(examinatorSting(2.8, false), { armed: true, sting: true });
  assert.deepEqual(examinatorSting(3.0, true), { armed: true, sting: false });
  assert.deepEqual(examinatorSting(5.0, true), { armed: true, sting: false });
  assert.deepEqual(examinatorSting(5.6, true), { armed: false, sting: false });
  assert.deepEqual(examinatorSting(4.5, false), { armed: false, sting: false });
  assert.deepEqual(examinatorSting(Number.NaN, true), { armed: true, sting: false });
}],
];



test('worldAudio.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'worldAudio.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
