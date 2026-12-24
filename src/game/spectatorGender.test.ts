// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalRoleGender, canonicalSpectatorGender } from './combatEngine';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Mädchen stay female while Unterkind keep their recorded sex', () => {
  assert.equal(canonicalSpectatorGender('madchen', 'male'), 'female');
  assert.equal(canonicalSpectatorGender('unterkind', 'female'), 'female');
  assert.equal(canonicalSpectatorGender('unterkind', 'male'), 'male');
  assert.equal(canonicalSpectatorGender('slave', 'female'), 'female');
  assert.equal(canonicalSpectatorGender(undefined, undefined), undefined);
  assert.equal(canonicalRoleGender('Atlantis Mädchen Elite Cadet', 'male'), 'female');
  assert.equal(canonicalRoleGender('Unterkind Branded Child', 'female'), 'female');
  assert.equal(canonicalRoleGender('Unterkind Branded Child', 'male'), 'male');
  assert.equal(canonicalRoleGender('Atlantis Heir', 'female'), 'female');
  assert.equal(canonicalRoleGender('War Captive'), undefined);
}],
  ['battle portrait and rig code consume the canonical role gender', async () => {
  const fs = await import('node:fs/promises');
  const path = new URL('../components/CombatArena3D.tsx', import.meta.url);
  const source = await fs.readFile(path, 'utf8');
  assert.match(source, /canonicalRoleGender\(unit\.roleTag, unit\.gender\)/);
  assert.match(source, /const gender = canonicalRoleGender\(unit\.roleTag, unit\.gender\)/);
  assert.doesNotMatch(source, /case 'sovereign':\n      return \(unit\.gender/);
}],
];


test('spectatorGender.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'spectatorGender.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
