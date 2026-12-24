// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { HEIR_WARDROBE_STYLES, heirWardrobeStyleAt } from '../components/world3d/heirWardrobe';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the heir wardrobe has eight complete, distinct sibling looks', () => {
  assert.equal(HEIR_WARDROBE_STYLES.length, 8);
  assert.equal(new Set(HEIR_WARDROBE_STYLES.map((style) => style.id)).size, 8);
  assert.equal(new Set(HEIR_WARDROBE_STYLES.map((style) => style.coat)).size, 8);
  for (const style of HEIR_WARDROBE_STYLES) {
    for (const color of [style.coat, style.coatLight, style.coatDark, style.sash, style.linen, style.hair, style.hairDark, style.metal, style.metalDark, style.accent, style.accentGlow]) {
      assert.ok(Number.isInteger(color) && color >= 0 && color <= 0xffffff, style.id + ' has a valid hex colour');
    }
    assert.ok(style.title.length > 2 && style.weaponName.length > 4);
  }
}],
  ['the first five siblings receive five different palettes and five different weapon types', () => {
  const five = [0, 1, 2, 3, 4].map(heirWardrobeStyleAt);
  assert.deepEqual(five.map((style) => style.id), ['tidebound', 'emberbloom', 'jadewarden', 'nocturne', 'sundown']);
  assert.equal(new Set(five.map((style) => style.weapon)).size, 5);
  assert.equal(heirWardrobeStyleAt(8).id, 'tidebound', 'style indices wrap for larger households');
  assert.equal(heirWardrobeStyleAt(-1).id, 'emberbloom', 'negative indices resolve safely instead of returning undefined');
  assert.equal(heirWardrobeStyleAt(Number.NaN).id, 'tidebound');
}],
  ['wardrobe colours and the weapon are applied to the high-res clone and bound to handR', async () => {
  const wardrobe = await readFile(new URL('../components/world3d/heirWardrobe.ts', import.meta.url), 'utf8');
  assert.match(wardrobe, /hand\.attach\(weapon\)/);
  assert.match(wardrobe, /getObjectByName\('handR'\)/);
  assert.match(wardrobe, /userData\.heirWeapon = true/);
  assert.match(wardrobe, /userData\.heirWardrobeApplied = style\.id/);
  const cast = await readFile(new URL('../components/world3d/livingCast.ts', import.meta.url), 'utf8');
  assert.match(cast, /import \{ applyHeirWardrobe \} from '\.\/heirWardrobe'/);
  assert.match(cast, /heirWardrobeIndex\?: number/);
  assert.match(cast, /applyHeirWardrobe\(rigRoot, modelId, options\.heirWardrobeIndex/);
  const world = await readFile(new URL('../components/ImperiumWorld3DView.tsx', import.meta.url), 'utf8');
  assert.match(world, /rig\.root\.userData\.heirWardrobeIndex = idx/);
  assert.match(world, /data-highres-heir-wardrobes/);
  assert.match(world, /data-highres-heir-weapons/);
  assert.match(world, /heirBoutique && typeof rig\.root\.userData\.heirWardrobeIndex === 'number'/);
}],
];



test('heirWardrobe.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'heirWardrobe.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
