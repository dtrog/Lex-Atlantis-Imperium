// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  WORLD_TEXTURES,
  WORLD_TEXTURE_KEYS,
  WORLD_TEXTURE_PLACEMENTS,
  type WorldTextureKey,
} from '../components/world3d/worldTextures';

const ROOT = process.cwd();
const sha256 = (buf: Buffer) => createHash('sha256').update(buf).digest('hex');

interface GeneratedManifest {
  files: Array<{ path: string; bytes: number; sha256: string }>;
  prompts: Record<string, string>;
  wave6?: { note?: string };
}
interface SourceManifest {
  entries: Array<{ id: string; output: string; bytes: number; sha256: string; status?: string }>;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Wave 6 world texture manifest is well-formed: six unique sheets, six marker pairs, anisotropy <= 4', () => {
  assert.equal(WORLD_TEXTURE_KEYS.length, 6, 'exactly six Wave-6 surfaces are declared');
  assert.deepEqual(
    [...WORLD_TEXTURE_KEYS].sort(),
    ['arenaSand', 'basaltAshlar', 'marblePaving', 'nocturneBarBronze', 'nocturneBarMural', 'oxbloodDamask'],
  );
  const ids = new Set<string>();
  const urls = new Set<string>();
  const attrs = new Set<string>();
  const fallbacks = new Set<string>();
  for (const key of WORLD_TEXTURE_KEYS) {
    const spec = WORLD_TEXTURES[key as WorldTextureKey];
    assert.ok(spec, `${key} has a spec`);
    assert.equal(ids.has(spec.id), false, `duplicate id ${spec.id}`);
    assert.equal(urls.has(spec.url), false, `duplicate url ${spec.url}`);
    ids.add(spec.id);
    urls.add(spec.url);
    assert.match(spec.url, /^\/textures\/[a-z0-9_]+\.jpg$/, `${key} URL is served from /textures/`);
    assert.match(spec.attr, /^data-[a-z0-9-]+-texture-loaded$/, `${key} success attr shape`);
    assert.match(spec.fallbackAttr, /^data-[a-z0-9-]+-texture-fallback$/, `${key} fallback attr shape`);
    assert.equal(spec.attr.replace(/-loaded$/, ''), spec.fallbackAttr.replace(/-fallback$/, ''), `${key} marker pair shares a stem`);
    assert.equal(attrs.has(spec.attr), false, `duplicate success attr ${spec.attr}`);
    assert.equal(fallbacks.has(spec.fallbackAttr), false, `duplicate fallback attr ${spec.fallbackAttr}`);
    // The Wave-5 markers are owned by the existing loaders — Wave 6 must not clobber them.
    assert.notEqual(spec.attr, 'data-rose-texture-loaded');
    assert.notEqual(spec.attr, 'data-marble-texture-loaded');
    attrs.add(spec.attr);
    fallbacks.add(spec.fallbackAttr);
    assert.equal(spec.srgb, true, `${key} requests sRGB`);
    assert.ok(spec.anisotropy > 0 && spec.anisotropy <= 4, `${key} anisotropy stays capped at 4`);
    assert.equal(spec.wrap, 'repeat', `${key} enables RepeatWrapping`);
    assert.ok(spec.repeat[0] > 0 && spec.repeat[1] > 0, `${key} repeat is positive`);
    assert.ok(spec.repeat[0] <= 4 && spec.repeat[1] <= 4, `${key} repeat stays gentle (<= 4) so tiling seams do not show`);
    assert.ok(spec.purpose.length > 20, `${key} documents its purpose`);
  }
  // Every key has a documented placement, and no placement references an unknown texture.
  const placed = new Set(WORLD_TEXTURE_PLACEMENTS.map((p) => p.texture));
  for (const key of WORLD_TEXTURE_KEYS) assert.ok(placed.has(key as WorldTextureKey), `${key} has a documented placement`);
  for (const placement of WORLD_TEXTURE_PLACEMENTS) {
    assert.ok(WORLD_TEXTURE_KEYS.includes(placement.texture), `placement texture ${placement.texture} exists`);
    assert.equal(placement.center.length, 3, `${placement.texture} centre is xyz`);
    assert.equal(placement.center.every((n) => Number.isFinite(n)), true, `${placement.texture} centre is finite`);
    assert.ok(placement.surface.length > 3, `${placement.texture} names the mesh/material`);
    assert.ok(placement.fallback.length > 10, `${placement.texture} documents its fallback`);
    assert.ok(['new-plane', 'new-box', 'material-swap'].includes(placement.method));
  }
  // The E2E script mirrors the same six markers and files (it is plain .mjs so cannot import the TS manifest).
  const e2e = readFileSync(join(ROOT, 'tests/e2e/texture-expansion.mjs'), 'utf8');
  for (const key of WORLD_TEXTURE_KEYS) {
    const spec = WORLD_TEXTURES[key as WorldTextureKey];
    assert.ok(e2e.includes(`'${spec.attr}'`), `E2E asserts ${spec.attr}`);
    assert.ok(e2e.includes(`'${spec.fallbackAttr}'`), `E2E asserts ${spec.fallbackAttr}`);
    assert.ok(e2e.includes(`'${spec.url.replace('/textures/', '')}'`), `E2E checks the transfer of ${spec.url}`);
  }
  assert.ok(e2e.includes("'data-marble-texture-loaded'"), 'E2E asserts the Wave-5 marble backdrop marker');
  assert.ok(e2e.includes("'data-rose-texture-loaded'"), 'E2E asserts the Wave-5 rose decal marker');
}],
  ['each Wave-6 texture is a real JPEG in public/textures and matches its provenance manifest', () => {
  const generated = JSON.parse(readFileSync(join(ROOT, 'docs/blender/generated_textures_manifest.json'), 'utf8')) as GeneratedManifest;
  const sources = JSON.parse(readFileSync(join(ROOT, 'docs/blender/texture_sources_manifest.json'), 'utf8')) as SourceManifest;
  for (const key of WORLD_TEXTURE_KEYS) {
    const spec = WORLD_TEXTURES[key as WorldTextureKey];
    const publicRel = `public${spec.url}`;
    const file = join(ROOT, publicRel);
    assert.equal(existsSync(file), true, `${publicRel} exists`);
    const buf = readFileSync(file);
    assert.ok(buf.length > 50_000, `${publicRel} is a non-trivial texture (${buf.length} B)`);
    assert.equal(buf[0], 0xff, `${publicRel} starts with JPEG SOI`);
    assert.equal(buf[1], 0xd8, `${publicRel} starts with JPEG SOI`);
    assert.equal(buf[2], 0xff, `${publicRel} has a JPEG marker`);
    assert.equal(statSync(file).size, buf.length);
    const digest = sha256(buf);
    if (key === 'nocturneBarMural') {
      // Delivered crop: public copy must be byte-identical to the plate crop in scripts/.
      assert.equal(publicRel, 'public/textures/nocturne_bar_still.jpg');
      const sourceRel = 'scripts/blender/textures/nocturne_bar_still.jpg';
      assert.equal(existsSync(join(ROOT, sourceRel)), true, `${sourceRel} exists`);
      assert.equal(sha256(readFileSync(join(ROOT, sourceRel))), digest, 'public copy equals the source crop');
      const entry = sources.entries.find((e) => e.id === 'nocturne_bar_still');
      assert.ok(entry, 'texture_sources_manifest has nocturne_bar_still');
      assert.equal(entry!.output, sourceRel);
      assert.equal(entry!.bytes, buf.length, 'bytes match the crop provenance');
      assert.equal(entry!.sha256, digest, 'sha256 matches the crop provenance');
    } else {
      // Generated sheet: public copy must match the generated manifest entry byte-for-byte.
      const entry = generated.files.find((f) => f.path === publicRel);
      assert.ok(entry, `generated_textures_manifest lists ${publicRel}`);
      assert.equal(entry!.bytes, buf.length, `${publicRel} bytes match the manifest`);
      assert.equal(entry!.sha256, digest, `${publicRel} sha256 matches the manifest`);
      assert.ok(typeof generated.prompts[publicRel.replace('public/textures/', '')] === 'string', `${publicRel} keeps its prompt provenance`);
    }
  }
}],
  ['the world view wires every Wave-6 key through the single marker-setting loader', () => {
  const view = readFileSync(join(ROOT, 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
  // The loader is the only place texture markers may be set for Wave 6.
  assert.ok(view.includes("containerRef.current?.setAttribute(spec.attr, '1')"), 'loader sets spec.attr after onReady');
  assert.ok(view.includes("containerRef.current?.setAttribute(spec.fallbackAttr, '1')"), 'loader sets spec.fallbackAttr on error');
  assert.ok(view.includes('texture.colorSpace = THREE.SRGBColorSpace'), 'loader requests sRGB');
  assert.ok(view.includes('Math.min(spec.anisotropy, renderer.capabilities.getMaxAnisotropy())'), 'loader caps anisotropy');
  assert.ok(view.includes('THREE.RepeatWrapping'), 'loader enables repeat wrapping');
  assert.ok(view.includes('for (const texture of wave6Textures)'), 'unmount disposes Wave-6 textures');
  for (const key of WORLD_TEXTURE_KEYS) {
    assert.ok(view.includes(`loadWorldTexture('${key}'`), `view loads ${key} via loadWorldTexture`);
  }
  // Wave-5 P2 regression guard: the documented marble backdrop marker is set on success…
  assert.ok(view.includes("containerRef.current?.setAttribute('data-marble-texture-loaded', '1')"), 'Wave-5 marble backdrop success marker is set');
  // …and both Wave-5 loaders expose a failure marker instead of failing silently.
  assert.ok(view.includes("containerRef.current?.setAttribute('data-marble-texture-fallback', '1')"), 'Wave-5 marble backdrop fallback marker is set');
  assert.ok(view.includes("containerRef.current?.setAttribute('data-rose-texture-fallback', '1')"), 'Wave-5 rose decal fallback marker is set');
  assert.ok(view.includes("containerRef.current?.setAttribute('data-rose-texture-loaded', '1')"), 'Wave-5 rose decal success marker is set');
}],
];



test('worldTextures.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'worldTextures.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
