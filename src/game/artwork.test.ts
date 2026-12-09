import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ASSET_PATHS } from './data';

const REPO_ROOT = process.cwd();
const IMAGES_DIR = path.join(REPO_ROOT, 'src', 'assets', 'images');

function resolveAsset(webPath: string): string {
  // Repository asset strings look like "/src/assets/images/foo.jpg".
  const rel = webPath.replace(/^\//, '');
  return path.join(REPO_ROOT, rel);
}

test('every ASSET_PATHS entry resolves to a real file', () => {
  const entries = Object.entries(ASSET_PATHS) as Array<[string, string]>;
  const missing: string[] = [];
  for (const [key, webPath] of entries) {
    if (!fs.existsSync(resolveAsset(webPath))) missing.push(`${key} -> ${webPath}`);
  }
  assert.deepEqual(missing, [], `missing artwork files: ${missing.join(', ')}`);
});

test('the generated lore-artwork plates are all present', () => {
  const expected = [
    'lore_eugenicist.jpg',
    'lore_genetics_lab.jpg',
    'lore_breeding_ledger.jpg',
    'lore_organic_plants.jpg',
    'lore_beastmaster.jpg',
    'lore_menagerie.jpg',
    'lore_venatio.jpg',
    'lore_sentient_arena.jpg',
    'lore_manciparius.jpg',
    'lore_zersetzer.jpg',
    'lore_propaganda.jpg',
    'lore_state_control.jpg',
    'lore_legio.jpg',
    'lore_faith.jpg',
    'lore_operatives.jpg',
    'lore_infiltration.jpg',
    'lore_elevatio.jpg',
    'lore_slave_schola.jpg',
    'lore_bellum_totale.jpg',
    'lore_broken_charter.jpg',
  ];
  const missing = expected.filter((f) => !fs.existsSync(path.join(IMAGES_DIR, f)));
  assert.deepEqual(missing, [], `missing lore art plates: ${missing.join(', ')}`);
  const files = fs.readdirSync(IMAGES_DIR);
  assert.equal(files.filter((f) => f.endsWith('.svg')).length, 0, 'no legacy .svg image plates should remain');
  assert.ok(files.filter((f) => f.startsWith('lore_') && f.endsWith('.jpg')).length >= 20);
});
