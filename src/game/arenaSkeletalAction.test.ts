import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { skeletalAttackLeadSeconds } from '../components/world3d/skinnedCastAnimation';

const source = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');

test('the skinned attack peak leads the arena impact with the hand-mounted gear', () => {
  assert.ok(Math.abs(skeletalAttackLeadSeconds('humanoid') - 0.2304) < 1e-9);
  assert.ok(Math.abs(skeletalAttackLeadSeconds('quadruped') - 0.2432) < 1e-9);
  const arena = source('../components/CombatArena3D.tsx');
  assert.match(arena, /const attackStart = skinnedAttacker[\s\S]{0,160}skeletalAttackLeadSeconds\(attacker\.isBeast \? 'quadruped' : 'humanoid'\)/);
  assert.match(arena, /beat\(attackStart, \(\) => \{/);
  assert.match(arena, /getObjectByName\('hires_cast_override'\)/);
  assert.match(arena, /getObjectByName\('handR'\)/);
  assert.match(arena, /legacy\.clone\(true\)/);
  assert.match(arena, /hand\.attach\(weapon\)/);
  assert.match(arena, /data-arena-cinematic-gear/);
  assert.match(arena, /const held = humTargets\.find\(/);
});

test('an armed heir reuses her wardrobe weapon for slay and swaps it for a mock prop in humiliation', () => {
  const arena = source('../components/CombatArena3D.tsx');
  assert.match(arena, /const wardrobeWeapon = cloneRoot\.getObjectByName\('heir_weapon'\)/);
  assert.match(arena, /wardrobeWeapon\.visible = false;[\s\S]{0,80}hiddenWardrobeWeapon = wardrobeWeapon/);
  assert.match(arena, /if \(hiddenWardrobeWeapon\) \{[\s\S]{0,100}hiddenWardrobeWeapon\.visible = true/);
  assert.match(arena, /\} else if \(wardrobeWeapon\) \{[\s\S]{0,400}return label;/);
});
