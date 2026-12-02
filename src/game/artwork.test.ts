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
    'lore_eugenicist.svg',
    'lore_genetics_lab.svg',
    'lore_breeding_ledger.svg',
    'lore_organic_plants.svg',
    'lore_beastmaster.svg',
    'lore_menagerie.svg',
    'lore_venatio.svg',
    'lore_sentient_arena.svg',
    'lore_manciparius.svg',
    'lore_zersetzer.svg',
    'lore_propaganda.svg',
    'lore_state_control.svg',
    'lore_legio.svg',
    'lore_faith.svg',
    'lore_operatives.svg',
    'lore_infiltration.svg',
    'lore_elevatio.svg',
    'lore_slave_schola.svg',
    'lore_bellum_totale.svg',
    'lore_broken_charter.svg',
  ];
  const missing = expected.filter((f) => !fs.existsSync(path.join(IMAGES_DIR, f)));
  assert.deepEqual(missing, [], `missing lore art plates: ${missing.join(', ')}`);
  assert.ok(fs.readdirSync(IMAGES_DIR).filter((f) => f.endsWith('.svg')).length >= 20);
});
