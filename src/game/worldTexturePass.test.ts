// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  WAVE18_TEXTURES,
  WAVE18_TEXTURE_KEYS,
  WAVE18_TEXTURE_PLACEMENTS,
  type Wave18TextureKey,
} from '../components/world3d/worldTexturesWave18';
import { WORLD_TEXTURES, WORLD_TEXTURE_KEYS } from '../components/world3d/worldTextures';

const ROOT = process.cwd();
const sha256 = (buf: Buffer) => createHash('sha256').update(buf).digest('hex');

interface GeneratedManifest {
  wave18?: {
    files: Array<{ path: string; bytes: number; sha256: string }>;
    prompts: Record<string, string>;
    provider?: string;
    note?: string;
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 18 declares four more distinct world texture sheets with safe marker pairs', () => {
  assert.equal(WAVE18_TEXTURE_KEYS.length, 4);
  assert.deepEqual(
    [...WAVE18_TEXTURE_KEYS].sort(),
    ['asylumMindwebMosaic', 'chanceryVeilVelvet', 'madchenDrillFloor', 'palacePorphyry'],
  );
  const ids = new Set<string>();
  const urls = new Set<string>();
  const attrs = new Set<string>();
  const existingAttrs = new Set<string>(
    WORLD_TEXTURE_KEYS.flatMap((key) => [WORLD_TEXTURES[key].attr, WORLD_TEXTURES[key].fallbackAttr]),
  );
  for (const key of WAVE18_TEXTURE_KEYS) {
    const spec = WAVE18_TEXTURES[key as Wave18TextureKey];
    assert.equal(ids.has(spec.id), false, `duplicate id ${spec.id}`);
    assert.equal(urls.has(spec.url), false, `duplicate url ${spec.url}`);
    assert.equal(attrs.has(spec.attr), false, `duplicate attr ${spec.attr}`);
    assert.equal(existingAttrs.has(spec.attr), false, `${key} must not clobber a Wave-6 marker`);
    assert.equal(existingAttrs.has(spec.fallbackAttr), false, `${key} must not clobber a Wave-6 fallback`);
    ids.add(spec.id);
    urls.add(spec.url);
    attrs.add(spec.attr);
    assert.match(spec.url, /^\/textures\/[a-z0-9_]+\.jpg$/);
    assert.match(spec.attr, /^data-[a-z0-9-]+-texture-loaded$/);
    assert.match(spec.fallbackAttr, /^data-[a-z0-9-]+-texture-fallback$/);
    assert.equal(spec.attr.replace(/-loaded$/, ''), spec.fallbackAttr.replace(/-fallback$/, ''));
    assert.equal(spec.srgb, true);
    assert.ok(spec.anisotropy > 0 && spec.anisotropy <= 4);
    assert.equal(spec.wrap, 'repeat');
    assert.ok(spec.repeat[0] > 0 && spec.repeat[1] > 0 && spec.repeat[0] <= 4 && spec.repeat[1] <= 4);
    assert.ok(spec.purpose.length > 40);
  }
  const placed = new Set(WAVE18_TEXTURE_PLACEMENTS.map((p) => p.texture));
  for (const key of WAVE18_TEXTURE_KEYS) assert.ok(placed.has(key as Wave18TextureKey));
  for (const p of WAVE18_TEXTURE_PLACEMENTS) {
    assert.equal(p.center.length, 3);
    assert.equal(p.center.every((n) => Number.isFinite(n)), true);
    assert.ok(p.surface.length > 5);
    assert.ok(p.fallback.length > 10);
  }
}],
  ['each Wave 18 texture is a real JPEG matching its provenance entry', () => {
  const manifest = JSON.parse(
    readFileSync(join(ROOT, 'docs/blender/generated_textures_manifest.json'), 'utf8'),
  ) as GeneratedManifest;
  assert.ok(manifest.wave18, 'generated manifest has a wave18 section');
  assert.match(manifest.wave18!.provider ?? '', /google-sub/);
  for (const key of WAVE18_TEXTURE_KEYS) {
    const spec = WAVE18_TEXTURES[key as Wave18TextureKey];
    const publicRel = `public${spec.url}`;
    const file = join(ROOT, publicRel);
    assert.equal(existsSync(file), true, `${publicRel} exists`);
    const buf = readFileSync(file);
    assert.ok(buf.length > 50_000, `${publicRel} is non-trivial (${buf.length} B)`);
    assert.equal(buf[0], 0xff);
    assert.equal(buf[1], 0xd8);
    const entry: { path: string; bytes: number; sha256: string } | undefined =
      manifest.wave18!.files.find((f) => f.path === publicRel);
    assert.ok(entry, `wave18 manifest lists ${publicRel}`);
    assert.equal(entry!.bytes, buf.length);
    assert.equal(entry!.sha256, sha256(buf));
    assert.ok(
      typeof manifest.wave18!.prompts[spec.url.replace('/textures/', '')] === 'string',
      `${spec.url} keeps its prompt provenance`,
    );
  }
}],
  ['the world view loads and cleans all four Wave-18 surfaces through the shared loader', () => {
  const view = readFileSync(join(ROOT, 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
  assert.ok(view.includes("WAVE18_TEXTURE_KEYS"), 'world imports the Wave-18 key list');
  assert.ok(view.includes("worldTexturesWave18"), 'world imports the Wave-18 manifest');
  for (const key of WAVE18_TEXTURE_KEYS) {
    assert.ok(
      view.includes(`loadWorldTexture('${key}'`),
      `${key} is placed through the shared marker-setting loader`,
    );
  }
  assert.ok(view.includes('for (const key of WAVE18_TEXTURE_KEYS)'), 'cleanup removes Wave-18 markers');
  assert.ok(view.includes('asylumCourt.material = [rim, mosaicMat, rim]'));
  assert.ok(view.includes('chanceryBackWall.material = velvetMat'));
  assert.ok(view.includes('madchenYardFloor.material = drillMat'));
  assert.ok(view.includes('palaceSteps.material = porphyryMat'));
  assert.ok(view.includes('acropolisPlinth.material = ['));
}],
  ['Wave 20–21 texture fit: cap-only mosaic, bordered porphyry inlay, measured manifest', () => {
  const view = readFileSync(join(ROOT, 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
  // Asylum cylinder: side/top/bottom array so only the cap (index 1) keeps the mosaic.
  assert.ok(view.includes('const rim = createSurfaceMat(0x22343a, 0.88, 0.12);'));
  assert.ok(view.includes('asylumCourt.material = [rim, mosaicMat, rim];'));
  // Palatium: steps keep the shared porphyry; the plinth top is basalt and
  // porphyry becomes one bordered inlay panel (W2-PALACE-01).
  assert.ok(view.includes('palaceSteps.material = porphyryMat;'));
  assert.ok(view.includes('const inlayTex = texture.clone();'));
  assert.ok(view.includes('inlayTex.repeat.set(1, 0.46);'));
  assert.ok(view.includes("porphyryInlayMat.name = 'acropolis_plinth_imperial_porphyry_inlay';"));
  assert.ok(view.includes('palaceInlay.material = porphyryInlayMat;'));
  // Manifest: Mädchen is centred at [1, 1]; the chancery wall is measured at 3.4 m wide.
  assert.deepEqual(WAVE18_TEXTURES.madchenDrillFloor.repeat, [1, 1]);
  assert.deepEqual(WAVE18_TEXTURES.palacePorphyry.repeat, [1, 1]);
  const chancery = WAVE18_TEXTURE_PLACEMENTS.find((p) => p.texture === 'chanceryVeilVelvet');
  assert.deepEqual(chancery?.face, [3.4, 2.5]);
}],
];




test('worldTexturePass.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'worldTexturePass.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
