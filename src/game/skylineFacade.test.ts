// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  WAVE87_TEXTURES,
  WAVE87_TEXTURE_KEYS,
  type Wave87TextureKey,
} from '../components/world3d/worldTexturesWave87';

const ROOT = process.cwd();
const SPEC = WAVE87_TEXTURES.skylineGothicFacade;

/** Minimal JPEG SOF reader: returns [width, height] without any dependency. */
function jpegSize(buf: Buffer): [number, number] {
  assert.equal(buf[0], 0xff, 'JPEG SOI marker 0');
  assert.equal(buf[1], 0xd8, 'JPEG SOI marker 1');
  let offset = 2;
  while (offset < buf.length) {
    assert.equal(buf[offset], 0xff, `marker prefix at ${offset}`);
    const marker = buf[offset + 1];
    if (marker === 0xd9 || marker === 0xda) break;
    const length = buf.readUInt16BE(offset + 2);
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof) {
      return [buf.readUInt16BE(offset + 7), buf.readUInt16BE(offset + 5)];
    }
    offset += 2 + length;
  }
  throw new Error('no JPEG SOF segment found');
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['W87 skyline facade manifest is one well-formed sheet with explicit markers', () => {
  assert.deepEqual([...WAVE87_TEXTURE_KEYS], ['skylineGothicFacade']);
  assert.equal(SPEC.id, 'skyline-gothic-facade');
  assert.equal(SPEC.url, '/textures/skyline_gothic_facade.jpg');
  assert.equal(SPEC.attr, 'data-skyline-facade-texture-loaded');
  assert.equal(SPEC.fallbackAttr, 'data-skyline-facade-texture-fallback');
  assert.equal(SPEC.attr.replace(/-loaded$/, ''), SPEC.fallbackAttr.replace(/-fallback$/, ''));
  assert.deepEqual([...SPEC.repeat], [1, 1]);
  assert.equal(SPEC.srgb, true);
  assert.ok(SPEC.anisotropy > 0 && SPEC.anisotropy <= 4);
  assert.equal(SPEC.wrap, 'repeat');
  assert.ok(SPEC.purpose.length > 20, 'the manifest documents its purpose');
}],
  ['W87 skyline facade sheet exists, is 768x1536 and <= 900,000 bytes', () => {
  const path = join(ROOT, 'public', SPEC.url.replace(/^\//, ''));
  assert.ok(existsSync(path), `missing ${path}`);
  const bytes = statSync(path).size;
  assert.ok(bytes <= 900_000, `facade sheet is ${bytes} B > 900,000 B cap`);
  assert.ok(bytes > 10_000, 'facade sheet is not an empty placeholder');
  const [width, height] = jpegSize(readFileSync(path));
  assert.equal(width, 768);
  assert.equal(height, 1536);
}],
  ['W87 skyline facade is wired into the shared skyline material and the E2E marker', () => {
  const view = readFileSync(join(ROOT, 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
  assert.ok(view.includes("from './world3d/worldTexturesWave87'"), 'the view imports the Wave 87 manifest');
  assert.ok(view.includes("loadWorldTexture('skylineGothicFacade'"), 'the loader is called for the skyline sheet');
  assert.ok(view.includes('skylineMat.map = texture'), 'the shared skyline material takes the sheet as its map');
  assert.ok(view.includes('skylineMat.emissiveMap = texture'), 'the shared skyline material takes the sheet as emissive');
  assert.ok(view.includes('skylineMat.emissiveIntensity = 0.5'), 'the delivered emissive intensity is recorded in the view');
  assert.ok(view.includes('for (const key of WAVE87_TEXTURE_KEYS)'), 'the loader markers are removed on dispose');

  const e2e = readFileSync(join(ROOT, 'tests/e2e/city-story-truth.mjs'), 'utf8');
  assert.ok(e2e.includes(SPEC.attr), 'the E2E waits for the facade loaded marker');
  assert.ok(e2e.includes(SPEC.fallbackAttr), 'the E2E asserts the facade did not fall back');
  assert.ok(e2e.includes('EXPECTED_PICKABLES = 45'), 'the pickable budget is 45 after the Acta Diurna board (W2-LORE-01)');

  const staged = join(ROOT, 'docs/art/skyline-facade/source_a_768x1376.jpg');
  assert.ok(existsSync(staged), 'the generated source plate stays in docs/art/skyline-facade');
  const gimp = readFileSync(join(ROOT, 'scripts/gimp/skyline_facade_atlas.py'), 'utf8');
  assert.ok(gimp.includes('source_a_768x1376.jpg'), 'the GIMP script names its source plate');
  assert.ok(gimp.includes('900_000'), 'the GIMP script enforces the byte cap');
}],
];



test('skylineFacade.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'skylineFacade.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
