// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ASSET_PATHS } from './data';
import {
  ARTWORK_BY_KEY,
  ARTWORK_CATEGORIES,
  ARTWORK_PLATES,
  getArtworkPlate,
  getArtworkPlates,
} from './artworkCatalog';

const REPO_ROOT = process.cwd();
const IMAGES_DIR = path.join(REPO_ROOT, 'src', 'assets', 'images');
const GALLERY_DOC = path.join(REPO_ROOT, 'docs', 'dev', 'artwork-gallery.md');

function fileNameOf(webPath: string): string {
  return webPath.slice(webPath.lastIndexOf('/') + 1);
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the artwork catalogue covers every ASSET_PATHS plate exactly once', () => {
  const assetKeys = Object.keys(ASSET_PATHS);
  assert.equal(assetKeys.length, 113, 'expected the documented 113-plate archive');
  assert.equal(ARTWORK_PLATES.length, assetKeys.length, 'catalogue must list every plate');
  assert.equal(new Set(ARTWORK_PLATES.map((p) => p.key)).size, ARTWORK_PLATES.length, 'duplicate keys');

  for (const key of assetKeys) {
    const plate = ARTWORK_BY_KEY[key];
    assert.ok(plate, `catalogue is missing plate ${key}`);
    assert.equal(plate.image, ASSET_PATHS[key as keyof typeof ASSET_PATHS]);
  }
}],
  ['every catalogued plate maps to a real non-empty .jpg in src/assets/images', () => {
  const files = fs.readdirSync(IMAGES_DIR).filter((f) => f.toLowerCase().endsWith('.jpg'));
  assert.equal(files.length, 113, 'src/assets/images should hold exactly the 113 catalogued plates');
  for (const plate of ARTWORK_PLATES) {
    const fileName = fileNameOf(plate.image);
    const full = path.join(IMAGES_DIR, fileName);
    assert.ok(fs.existsSync(full), `missing artwork file for ${plate.key}: ${fileName}`);
    assert.ok(fs.statSync(full).size > 10_000, `artwork file too small: ${fileName}`);
  }
}],
  ['every category is valid and populated, and plate numbers/ids are unique', () => {
  const categoryIds = new Set(ARTWORK_CATEGORIES.map((c) => c.id));
  assert.ok(categoryIds.size >= 8, 'expected the archive to be grouped into multiple categories');
  for (const category of ARTWORK_CATEGORIES) {
    assert.ok(category.label && category.blurb, `category ${category.id} needs label + blurb`);
    assert.ok(
      ARTWORK_PLATES.some((plate) => plate.category === category.id),
      `category ${category.id} has no plates`
    );
  }
  for (const plate of ARTWORK_PLATES) {
    assert.ok(categoryIds.has(plate.category), `unknown category ${plate.category} on ${plate.id}`);
    assert.ok(plate.title.trim().length > 0, `empty title on ${plate.id}`);
    assert.ok(plate.caption.trim().length > 0, `empty caption on ${plate.id}`);
    assert.match(plate.plate, /^[IVXLC]+$/, `plate number must be Roman numerals, got ${plate.plate}`);
  }
  const romanNumbers = ARTWORK_PLATES.map((p) => p.plate);
  assert.equal(new Set(romanNumbers).size, romanNumbers.length, 'duplicate archival plate numbers');
}],
  ['the catalogue matches docs/dev/artwork-gallery.md plate-for-plate', () => {
  const lines = fs.readFileSync(GALLERY_DOC, 'utf8').replace(/\r\n/g, '\n').split('\n');
  const documented = new Map<string, { title: string; category: string }>();
  let category = '';
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    const heading = line.match(/^##\s+(.+)$/);
    if (heading) {
      category = heading[1];
      continue;
    }
    const img = line.match(/^!\[[^\]]*\]\(\.\.\/src\/assets\/images\/([^)]+)\)$/);
    if (!img) continue;
    const caption = lines[i + 1]?.trim().match(/^\*Plate [^—]+—\s*\*\*(.+?)\*\*/);
    assert.ok(caption, `plate ${img[1]} has no archival caption line`);
    documented.set(img[1], { title: caption[1].trim(), category });
  }

  assert.equal(documented.size, 113, 'artwork gallery doc should document all 113 plates');
  for (const plate of ARTWORK_PLATES) {
    const entry = documented.get(fileNameOf(plate.image));
    assert.ok(entry, `plate ${plate.key} is missing from docs/dev/artwork-gallery.md`);
    assert.equal(plate.title, entry.title, `title drift for ${fileNameOf(plate.image)} — regenerate the catalogue`);
  }
}],
  ['every plate ships a lightweight gallery thumbnail', () => {
  const thumbsDir = path.join(IMAGES_DIR, 'thumbs');
  for (const plate of ARTWORK_PLATES) {
    const fileName = fileNameOf(plate.image);
    const thumbPath = path.join(thumbsDir, fileName);
    assert.ok(fs.existsSync(thumbPath), `missing thumbnail for ${plate.key}: ${fileName}`);
    const thumbSize = fs.statSync(thumbPath).size;
    const fullSize = fs.statSync(path.join(IMAGES_DIR, fileName)).size;
    assert.ok(thumbSize > 2_000, `thumbnail for ${plate.key} is suspiciously small`);
    assert.ok(thumbSize < fullSize, `thumbnail for ${plate.key} should be lighter than the full plate`);
    assert.equal(plate.thumb, `/src/assets/images/thumbs/${fileName}`);
  }
  assert.equal(
    fs.readdirSync(thumbsDir).filter((f) => f.toLowerCase().endsWith('.jpg')).length,
    113,
    'thumbnail folder should mirror the 113-plate archive'
  );
}],
  ['catalogue lookup helpers resolve plates and filter by category', () => {
  const plate = getArtworkPlate('loreSwarmConsensus');
  assert.equal(plate.title, 'The BFT Collegium');
  assert.equal(getArtworkPlates('all').length, ARTWORK_PLATES.length);

  const civic = getArtworkPlates('civic');
  assert.ok(civic.length > 0);
  assert.ok(civic.every((p) => p.category === 'civic'));

  assert.throws(() => getArtworkPlate('not_a_plate'), /Unknown artwork plate/);
}],
  ['the in-game Illustrated Atlas is driven by the catalogue rather than a hardcoded list', () => {
  const source = fs.readFileSync(
    path.join(REPO_ROOT, 'src', 'components', 'ImperiumWorld3DView.tsx'),
    'utf8'
  );
  assert.match(source, /ARTWORK_PLATES/, 'Atlas must import the canonical plate catalogue');
  assert.doesNotMatch(source, /GALLERY_PLATES/, 'no hardcoded duplicate gallery list should remain');
}],
];







test('artworkCatalog.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'artworkCatalog.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
