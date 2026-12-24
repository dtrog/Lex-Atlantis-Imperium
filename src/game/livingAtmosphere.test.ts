// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { LIVING_ATMOSPHERE_TEXTURES } from '../components/world3d/livingAtmosphere';

const ROOT = process.cwd();
const digest = (algorithm: string, buffer: Buffer) => createHash(algorithm).update(buffer).digest('hex');
interface ArtAsset {
  key: string;
  file: string;
  source: string;
  mime: 'image/jpeg' | 'image/png';
  width: number;
  height: number;
  bytes: number;
  md5: string;
  sha256: string;
  sourceBytes: number;
  sourceMd5: string;
  loadedMarker: string;
  fallbackMarker: string;
}
interface ArtManifest { assets: ArtAsset[] }
let cachedManifest: ArtManifest | null = null;
function manifest(): ArtManifest {
  if (cachedManifest) return cachedManifest;
  const parsed = JSON.parse(
    readFileSync(join(ROOT, 'docs/art/living-atmosphere-manifest.json'), 'utf8'),
  ) as ArtManifest;
  cachedManifest = parsed;
  return parsed;
}
function imageSize(data: Buffer, mime: ArtAsset['mime']): { width: number; height: number } {
  if (mime === 'image/png') {
    assert.deepEqual([...data.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  }
  assert.equal(data[0], 0xff);
  assert.equal(data[1], 0xd8);
  let pos = 2;
  while (pos < data.length) {
    if (data[pos] !== 0xff) { pos += 1; continue; }
    while (data[pos] === 0xff) pos += 1;
    const marker = data[pos]; pos += 1;
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker === 0xd9 || marker === 0xda) break;
    const length = data.readUInt16BE(pos);
    const sof = (marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf);
    if (sof) return { height: data.readUInt16BE(pos + 3), width: data.readUInt16BE(pos + 5) };
    pos += length;
  }
  throw new Error('No JPEG SOF segment found');
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['living atmosphere declares three unique marker pairs and atlas URLs', () => {
  assert.deepEqual(Object.keys(LIVING_ATMOSPHERE_TEXTURES).sort(), ['aquila', 'sky', 'water']);
  const seen = new Set<string>();
  for (const { url, attr, fallbackAttr } of Object.values(LIVING_ATMOSPHERE_TEXTURES)) {
    assert.match(url, /^\/textures\/living-atmosphere\/[a-z-]+\.(?:jpg|png)$/);
    assert.equal(seen.has(url), false, `duplicate URL ${url}`);
    seen.add(url);
    assert.match(attr, /^data-atmosphere-[a-z]+-loaded$/);
    assert.match(fallbackAttr, /^data-atmosphere-[a-z]+-fallback$/);
    assert.equal(attr.replace('-loaded', ''), fallbackAttr.replace('-fallback', ''));
    assert.equal(seen.has(attr) || seen.has(fallbackAttr), false, `marker collision for ${url}`);
    seen.add(attr);
    seen.add(fallbackAttr);
  }
}],
  ['GIMP-polished living-atmosphere art is present, signed, sized and hash-pinned', () => {
  assert.equal(manifest().assets.length, 3);
  for (const entry of manifest().assets) {
    assert.equal(entry.file, `public${LIVING_ATMOSPHERE_TEXTURES[entry.key as keyof typeof LIVING_ATMOSPHERE_TEXTURES].url}`);
    for (const relative of [entry.file, entry.source]) {
      assert.equal(existsSync(join(ROOT, relative)), true, `${relative} must exist`);
    }
    const data = readFileSync(join(ROOT, entry.file));
    const source = readFileSync(join(ROOT, entry.source));
    assert.equal(data.length, entry.bytes, `${entry.file} byte count`);
    assert.equal(source.length, entry.sourceBytes, `${entry.source} byte count`);
    assert.equal(digest('md5', data), entry.md5, `${entry.file} md5`);
    assert.equal(digest('sha256', data), entry.sha256, `${entry.file} sha256`);
    assert.equal(digest('md5', source), entry.sourceMd5, `${entry.source} md5`);
    assert.deepEqual(imageSize(data, entry.mime), { width: entry.width, height: entry.height });
    const texture = LIVING_ATMOSPHERE_TEXTURES[entry.key as keyof typeof LIVING_ATMOSPHERE_TEXTURES];
    assert.equal(texture.attr, entry.loadedMarker);
    assert.equal(texture.fallbackAttr, entry.fallbackMarker);
  }
}],
  ['world mounts, animates, and disposes the atmosphere while theater mode owns Escape', () => {
  const view = readFileSync(join(ROOT, 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
  assert.ok(view.includes('createLivingAtmosphere(scene, {'), 'world mounts the living atmosphere');
  assert.ok(view.includes('livingAtmosphere.update(dt, camera, reducedMotion);'), 'world advances the atmosphere');
  assert.ok(view.includes('livingAtmosphere.dispose();'), 'world disposes the atmosphere');
  assert.ok(view.includes("data-immersive={immersive ? 'true' : undefined}"), 'world publishes immersive state');
  assert.ok(view.includes('window.addEventListener(\'keydown\', onKeyDown, true)'), 'theater shortcuts run in the capture phase');
  assert.ok(view.includes('event.stopImmediatePropagation();'), 'theater Escape is isolated from the pause menu');
  const css = readFileSync(join(ROOT, 'src/index.css'), 'utf8');
  assert.ok(css.includes(".world-view-root[data-immersive='true']"));
  assert.ok(css.includes("height: 100dvh;"));
}],
];



test('livingAtmosphere.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'livingAtmosphere.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
