// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ASSET_PATHS } from './data';
import { getCharacterPortrait } from './characterPortraits';

const REPO_ROOT = process.cwd();
const IMAGES_DIR = path.join(REPO_ROOT, 'src', 'assets', 'images');

function resolveAsset(webPath: string): string {
  // Repository asset strings look like "/src/assets/images/foo.jpg".
  const rel = webPath.replace(/^\//, '');
  return path.join(REPO_ROOT, rel);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['every ASSET_PATHS entry resolves to a real file', () => {
  const entries = Object.entries(ASSET_PATHS) as Array<[string, string]>;
  const missing: string[] = [];
  for (const [key, webPath] of entries) {
    if (!fs.existsSync(resolveAsset(webPath))) missing.push(`${key} -> ${webPath}`);
  }
  assert.deepEqual(missing, [], `missing artwork files: ${missing.join(', ')}`);
}],
  ['the generated lore-artwork plates are all present', () => {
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
}],
  ['all 23 new character portrait and system diagram plates resolve and map via getCharacterPortrait', () => {
  const requiredKeys: Array<keyof typeof ASSET_PATHS> = [
    'spouseFemalePortrait',
    'spouseMalePortrait',
    'heirSonPortrait',
    'heirDaughterPortrait',
    'heirMartialPortrait',
    'heirScholarPortrait',
    'examinatorPortrait',
    'imperatorThronePortrait',
    'sentinelPortrait',
    'justiciarPortrait',
    'logicianPortrait',
    'citizenMagistratePortrait',
    'citizenAgentPortrait',
    'beastLionPortrait',
    'beastHoundPortrait',
    'beastPantherPortrait',
    'beastWolfPortrait',
    'enemyGladiatorPortrait',
    'enemyRegulatorPortrait',
    'diagramShadowRule',
    'diagramProgressionFlow',
    'diagramCombatAp3d',
    'diagramDomusDynasty',
  ];
  for (const key of requiredKeys) {
    const file = resolveAsset(ASSET_PATHS[key]);
    assert.ok(fs.existsSync(file), `missing asset for ${key}: ${file}`);
    assert.ok(fs.statSync(file).size > 10_000, `asset ${key} too small`);
  }

  assert.equal(getCharacterPortrait('spouse', { gender: 'female' }), ASSET_PATHS.spouseFemalePortrait);
  assert.equal(getCharacterPortrait('spouse', { gender: 'male' }), ASSET_PATHS.spouseMalePortrait);
  assert.equal(getCharacterPortrait('heir', { gender: 'male' }), ASSET_PATHS.heirSonPortrait);
  assert.equal(getCharacterPortrait('heir', { gender: 'female' }), ASSET_PATHS.heirDaughterPortrait);
  assert.equal(getCharacterPortrait('heir', { doctrineFocus: 'Martial' }), ASSET_PATHS.heirMartialPortrait);
  assert.equal(getCharacterPortrait('heir', { doctrineFocus: 'Jurisprudence', gender: 'male' }), ASSET_PATHS.heirScholarPortrait);
  assert.equal(getCharacterPortrait('heir', { madchen: true }), ASSET_PATHS.heirDaughterPortrait);
  assert.equal(getCharacterPortrait('examinator'), ASSET_PATHS.examinatorPortrait);
  assert.equal(getCharacterPortrait('imperator'), ASSET_PATHS.imperatorThronePortrait);
  assert.equal(getCharacterPortrait('companion', { companionId: 'sentinel' }), ASSET_PATHS.sentinelPortrait);
  assert.equal(getCharacterPortrait('companion', { companionId: 'justiciar' }), ASSET_PATHS.justiciarPortrait);
  assert.equal(getCharacterPortrait('companion', { companionId: 'logician' }), ASSET_PATHS.logicianPortrait);
  assert.equal(getCharacterPortrait('companion', { companionId: 'markus' }), ASSET_PATHS.markusPortrait);
  assert.equal(getCharacterPortrait('beast', { species: 'Arena Lion' }), ASSET_PATHS.beastLionPortrait);
  assert.equal(getCharacterPortrait('beast', { species: 'Molossian Hound' }), ASSET_PATHS.beastHoundPortrait);
  assert.equal(getCharacterPortrait('beast', { species: 'Shadow Panther' }), ASSET_PATHS.beastPantherPortrait);
  assert.equal(getCharacterPortrait('beast', { species: 'Dire Wolf' }), ASSET_PATHS.beastWolfPortrait);
  assert.equal(getCharacterPortrait('enemy', { archetype: 'murmillo' }), ASSET_PATHS.enemyGladiatorPortrait);
  assert.equal(getCharacterPortrait('enemy', { archetype: 'regulator' }), ASSET_PATHS.enemyRegulatorPortrait);
}],
];



test('artwork.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'artwork.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
