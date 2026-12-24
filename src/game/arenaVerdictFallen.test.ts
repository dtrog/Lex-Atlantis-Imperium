// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const arena = readFileSync(fileURLToPath(new URL('../components/CombatArena3D.tsx', import.meta.url)), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['verdict wind-up does not send fallen victims back to idle', () => {
  const start = arena.indexOf('attacker.defeatedAt = undefined');
  const stop = arena.indexOf('const reportFallenPose', start);
  assert.ok(start > 0 && stop > start);
  const hold = arena.slice(start, stop);
  assert.equal((hold.match(/setState\('idle'/g) ?? []).length, 1, 'only the attacker returns to a standing challenge');
  assert.match(hold, /attacker\.defeatedAt = undefined/);
  assert.match(hold, /for \(const actor of cineVictims\) \{[\s\S]{0,180}getState\(\) !== 'defeat'[\s\S]{0,150}setState\('defeat'/);
  assert.match(arena, /const reportFallenPose = \(\) => \{[\s\S]{0,240}'data-arena-verdict-fallen',[\s\S]{0,120}cineVictims\.map\(\(actor\) => actor\.ctrl\.getState\(\)\)\.join\(','\)/);
}],
  ['mockery and execution never play the upright hit clip over an already defeated victim', () => {
  assert.doesNotMatch(arena, /target\.actor\.ctrl\.setState\('hit',/);
  assert.match(arena, /for \(const target of humTargets\) \{[\s\S]{0,180}if \(target\.actor\.ctrl\.getState\(\) !== 'defeat'\) \{[\s\S]{0,140}setState\('defeat', \{ forceRestart: true, duration: 1\.25 \}\)/);
  assert.match(arena, /if \(victim\.ctrl\.getState\(\) !== 'defeat'\) \{\s*\n\s*victim\.ctrl\.setState\('hit', \{ forceRestart: true, duration: 0\.42, hitColor: 0xff6a56 \}\);/);
  assert.match(arena, /if \(cineKind === 'fatality' && victim\.ctrl\.getState\(\) !== 'defeat'\) \{[\s\S]{0,120}victim\.ctrl\.setState\('defeat', \{ forceRestart: true, duration: 1\.25 \}\)/);
  assert.match(arena, /if \(saved\.state === 'defeat'\) \{[\s\S]{0,220}if \(actor\.ctrl\.getState\(\) !== 'defeat'\)/);
  assert.match(arena, /reportFallenPose\(\);[\s\S]{0,220}data-arena-verdict-camera/);
}],
  ['the fallen-pose diagnostic is cleared when the cinematic hands control back', () => {
  assert.match(arena, /removeAttribute\('data-arena-verdict-camera'\);[\s\S]{0,120}removeAttribute\('data-arena-verdict-fallen'\)/);
}],
  ['worn humiliation props follow the defeated body part instead of floating at upright heights', () => {
  const start = arena.indexOf('const buildHumiliationProps = () =>');
  const stop = arena.indexOf('const beat = (delay:', start);
  assert.ok(start > 0 && stop > start);
  const props = arena.slice(start, stop);
  assert.doesNotMatch(props, /bodyHeight|\.position\.set\(localSideX \* off, py,/);
  assert.match(props, /case 'rubber_chicken':[\s\S]{0,250}parent = rig\.parts\.head[\s\S]{0,360}parent = rig\.parts\.rightArm/);
  assert.match(props, /case 'cap_and_bells':[\s\S]{0,120}parent = rig\.parts\.head[\s\S]{0,120}position\.set\(0, 0, 0\)/);
  assert.match(props, /case 'diaper_of_shame':[\s\S]{0,120}parent = rig\.parts\.torso[\s\S]{0,120}position\.set\(0, 0, 0\)/);
  assert.match(props, /parent\.add\(prop\);\s*\n\s*humiliationPropsRef\.current\.push\(prop\);/);
}],
];




test('arenaVerdictFallen.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaVerdictFallen.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
