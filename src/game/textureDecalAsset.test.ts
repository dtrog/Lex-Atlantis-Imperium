// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

interface RoseManifest {
  asset: string;
  glb: {
    path: string;
    bytes: number;
    sha256: string;
    check: { nodes: number; meshes: number; imageCount: number; textureCount: number; triangles: number };
  };
  preview: { path: string; bytes: number; sha256: string };
  textureMaps: unknown;
}

interface GeneratedManifest {
  files: Array<{ path: string; bytes: number; sha256: string }>;
  prompts: Record<string, string>;
}

function parseGlbJson(path: string): Record<string, any> {
  const buf = readFileSync(path);
  assert.equal(buf.readUInt32LE(0), 0x46546c67, 'glTF magic');
  assert.equal(buf.readUInt32LE(4), 2, 'glTF version 2');
  assert.equal(buf.readUInt32LE(8), buf.length, 'declared GLB length');
  assert.equal(buf.readUInt32LE(16), 0x4e4f534a, 'first chunk is JSON');
  return JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Basilica rose-window GLB is the first real textured asset: 2 embedded images, 256 tris, real hash', () => {
  const root = process.cwd();
  const manifest = JSON.parse(
    readFileSync(join(root, 'docs/blender/basilica_rose_window_manifest.json'), 'utf8'),
  ) as RoseManifest;
  assert.equal(manifest.asset, 'basilica_rose_window');
  const glbPath = join(root, manifest.glb.path);
  assert.equal(existsSync(glbPath), true, 'textured GLB exists');
  const bytes = readFileSync(glbPath);
  assert.equal(bytes.length, manifest.glb.bytes);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest.glb.sha256);

  const gltf = parseGlbJson(glbPath);
  assert.equal((gltf.images || []).length, 2, 'two embedded images (base colour + emissive)');
  assert.equal((gltf.textures || []).length, 2, 'two glTF textures');
  assert.equal((gltf.meshes || []).length, 1);
  assert.equal(gltf.nodes.length, 1);
  assert.equal(gltf.nodes[0].name, 'GEO-BASILICA-ROSE-DISC');
  assert.equal(JSON.stringify(gltf.images.map((image: { mimeType: string }) => image.mimeType)), JSON.stringify(['image/jpeg', 'image/jpeg']));
  const material = gltf.materials[0];
  assert.equal(material.name, 'MAT_BASILICA_ROSE_GLASS');
  assert.equal(material.pbrMetallicRoughness.baseColorTexture.index, 1, 'base colour map wired');
  assert.equal(material.emissiveTexture.index, 0, 'emissive map wired');
  assert.ok(material.alphaMode === undefined || material.alphaMode === 'OPAQUE', 'opaque glass disc (glTF default)');
  assert.equal(gltf.animations, undefined);
  assert.equal(gltf.cameras, undefined);

  // 256 triangles: index accessor count / 3.
  const primitive = gltf.meshes[0].primitives[0];
  assert.equal(gltf.accessors[primitive.indices].count / 3, 256);
  assert.equal(manifest.glb.check.triangles, 256);

  const preview = join(root, manifest.preview.path);
  assert.equal(existsSync(preview), true, 'rose preview exists');
  assert.equal(statSync(preview).size, manifest.preview.bytes);
  assert.equal(createHash('sha256').update(readFileSync(preview)).digest('hex'), manifest.preview.sha256);
}],
  ['the generated textures are real, hashed and carry their prompts/provenance', () => {
  const root = process.cwd();
  const manifest = JSON.parse(
    readFileSync(join(root, 'docs/blender/generated_textures_manifest.json'), 'utf8'),
  ) as GeneratedManifest;
  assert.ok(manifest.files.length >= 2, 'at least the two marble textures are recorded');
  for (const file of manifest.files) {
    const full = join(root, file.path);
    assert.equal(existsSync(full), true, `${file.path} exists`);
    assert.equal(statSync(full).size, file.bytes);
    assert.equal(createHash('sha256').update(readFileSync(full)).digest('hex'), file.sha256);
    const basename = file.path.split('/').pop() as string;
    assert.ok(
      manifest.prompts[basename] && manifest.prompts[basename].length > 80,
      `generation prompt recorded for ${basename}`,
    );
  }
  const square = manifest.files.find((file) => file.path.endsWith('/atlantean_marble.jpg'));
  assert.ok(square, 'square 1K generated marble exists');
  assert.match(square.sha256, /^adcecb91/);
  assert.ok(manifest.prompts['atlantean_marble.jpg'].length > 80, 'generation prompt recorded');
  const wide = manifest.files.find((file) => file.path.endsWith('/atlantean_marble_wide.jpg'));
  assert.ok(wide, 'wide generated marble variant exists');
  assert.ok(manifest.files.find((file) => file.path.endsWith('/arena_sand.jpg')), 'Wave-6 sand exists');
  assert.ok(manifest.files.find((file) => file.path.endsWith('/oxblood_damask.jpg')), 'Wave-6 damask exists');
}],
];


test('textureDecalAsset.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'textureDecalAsset.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
