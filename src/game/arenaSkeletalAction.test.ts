// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { skeletalAttackLeadSeconds } from '../components/world3d/skinnedCastAnimation';
import { FATALITY_ATTACK_DURATION } from './arenaFinisher';

const source = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['each skinned verdict variant leads its own contact frame with the hand-mounted gear', () => {
  assert.ok(Math.abs(skeletalAttackLeadSeconds('humanoid') - 0.32) < 1e-9);
  assert.ok(Math.abs(skeletalAttackLeadSeconds('quadruped') - 0.3328) < 1e-9);
  assert.ok(Math.abs(skeletalAttackLeadSeconds('humanoid', 'overhead', FATALITY_ATTACK_DURATION) - 0.672) < 1e-9);
  assert.ok(Math.abs(skeletalAttackLeadSeconds('humanoid', 'thrust', FATALITY_ATTACK_DURATION) - 0.576) < 1e-9);
  assert.ok(Math.abs(skeletalAttackLeadSeconds('quadruped', 'bite', FATALITY_ATTACK_DURATION) - 0.6) < 1e-9);
  const arena = source('../components/CombatArena3D.tsx');
  assert.match(arena, /const attackStart = skinnedAttacker[\s\S]{0,260}skeletalAttackLeadSeconds\([\s\S]{0,100}finisher\.clip,[\s\S]{0,60}FATALITY_ATTACK_DURATION/);
  assert.match(arena, /beat\(attackStart, \(\) => \{/);
  assert.match(arena, /getObjectByName\('hires_cast_override'\)/);
  assert.match(arena, /getObjectByName\('handR'\)/);
  assert.match(arena, /legacy\.clone\(true\)/);
  assert.match(arena, /hand\.attach\(weapon\)/);
  assert.match(arena, /data-arena-cinematic-gear/);
  assert.match(arena, /const held = humTargets\.find\(/);
}],
  ['an armed heir reuses her wardrobe weapon for slay and swaps it for a mock prop in humiliation', () => {
  const arena = source('../components/CombatArena3D.tsx');
  assert.match(arena, /const wardrobeWeapon = cloneRoot\.getObjectByName\('heir_weapon'\)/);
  assert.match(arena, /wardrobeWeapon\.visible = false;[\s\S]{0,80}hiddenWardrobeWeapon = wardrobeWeapon/);
  assert.match(arena, /if \(hiddenWardrobeWeapon\) \{[\s\S]{0,100}hiddenWardrobeWeapon\.visible = true/);
  assert.match(arena, /\} else if \(wardrobeWeapon\) \{[\s\S]{0,400}return label;/);
}],
];


test('arenaSkeletalAction.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaSkeletalAction.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
