// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

interface ScribeManifest {
  character: {
    asset: string;
    triangles: number;
    vertices: number;
    heightM: number;
    materialCount: number;
    glb: {
      path: string;
      bytes: number;
      sha256: string;
      check: { nodes: number; meshes: number; materialCount: number; animations: number; skins: number };
    };
    preview: { path: string; width: number; height: number; bytes: number; sha256: string };
    audit: { mesh: { state?: string } | string; scene: { state?: string } | string };
    auditVerdict?: string;
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['The Margin GLB matches its manifest, parses as a static 358-node mesh and passed audit', () => {
  const root = process.cwd();
  const manifest = JSON.parse(
    readFileSync(join(root, 'docs/blender/chancery_scribe_manifest.json'), 'utf8'),
  ) as ScribeManifest;
  const character = manifest.character;
  assert.equal(character.asset, 'chancery_scribe');
  assert.ok(character.triangles > 12_000 && character.triangles < 17_000, 'triangle budget');
  assert.ok(character.vertices > 7_000, 'detail vertex count');
  assert.ok(character.heightM >= 1.7 && character.heightM <= 1.85, 'slender scribe stature');
  assert.ok(character.materialCount >= 15, 'rich material palette');

  const glbPath = join(root, character.glb.path);
  assert.equal(existsSync(glbPath), true, 'GLB exists');
  const glbBytes = readFileSync(glbPath);
  assert.equal(glbBytes.length, character.glb.bytes, 'GLB byte count');
  const sha = createHash('sha256').update(glbBytes).digest('hex');
  assert.equal(sha, character.glb.sha256, 'GLB sha256 matches manifest');

  // Parse the real GLB JSON chunk, not just the manifest.
  assert.equal(glbBytes.readUInt32LE(0), 0x46546c67, 'glTF magic');
  assert.equal(glbBytes.readUInt32LE(4), 2, 'glTF version 2');
  assert.equal(glbBytes.readUInt32LE(8), glbBytes.length, 'declared GLB length');
  assert.equal(glbBytes.readUInt32LE(16), 0x4e4f534a, 'first chunk is JSON');
  const jsonLength = glbBytes.readUInt32LE(12);
  const gltf = JSON.parse(glbBytes.subarray(20, 20 + jsonLength).toString('utf8')) as {
    nodes: unknown[];
    meshes: unknown[];
    materials: unknown[];
    animations?: unknown[];
    skins?: unknown[];
  };
  assert.equal(gltf.nodes.length, character.glb.check.nodes);
  assert.equal(gltf.meshes.length, character.glb.check.meshes);
  assert.equal(gltf.materials.length, character.glb.check.materialCount);
  assert.equal(gltf.animations?.length ?? 0, 0, 'static display — no animation');
  assert.equal(gltf.skins?.length ?? 0, 0, 'static display — no skin');
  assert.equal(gltf.nodes.length, 358);
  assert.equal(gltf.meshes.length, 358);

  const meshState =
    typeof character.audit.mesh === 'string' ? character.audit.mesh : character.audit.mesh.state;
  const sceneState =
    typeof character.audit.scene === 'string' ? character.audit.scene : character.audit.scene.state;
  assert.equal(meshState, 'pass', 'mesh audit passed');
  assert.equal(sceneState, 'pass', 'scene audit passed');
  assert.equal(character.auditVerdict, 'pass');

  const preview = join(root, character.preview.path);
  assert.equal(existsSync(preview), true, 'preview exists');
  assert.equal(character.preview.width, 1200);
  assert.equal(character.preview.height, 1200);
  assert.equal(statSync(preview).size, character.preview.bytes, 'preview byte size matches manifest');
  assert.equal(
    createHash('sha256').update(readFileSync(preview)).digest('hex'),
    character.preview.sha256,
    'preview sha256 matches manifest',
  );
}],
];


test('chanceryScribeAsset.test.ts — 1 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'chanceryScribeAsset.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
