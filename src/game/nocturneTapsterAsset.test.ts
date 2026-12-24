// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

interface TapsterManifest {
  character: {
    asset: string;
    triangles: number;
    vertices: number;
    heightM: number;
    materialCount: number;
    glb: { path: string; bytes: number; sha256: string };
    preview: { path: string; width: number; height: number; bytes: number; sha256: string };
    audit: { mesh: { state?: string } | string; scene: { state?: string } | string };
    auditVerdict?: string;
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Nocturne Tapster GLB matches its manifest, is grounded/static and passed audit', () => {
  const root = process.cwd();
  const manifest = JSON.parse(
    readFileSync(join(root, 'docs/blender/nocturne_tapster_manifest.json'), 'utf8'),
  ) as TapsterManifest;
  const character = manifest.character;
  assert.equal(character.asset, 'nocturne_tapster');
  assert.ok(character.triangles > 12_000 && character.triangles < 17_000, 'triangle budget');
  assert.ok(character.vertices > 6_000, 'detail vertex count');
  assert.ok(character.heightM >= 1.7 && character.heightM <= 1.85, 'stocky keeper stature');
  assert.ok(character.materialCount >= 12, 'rich material palette');

  const glbPath = join(root, character.glb.path);
  assert.equal(existsSync(glbPath), true, 'GLB exists');
  assert.equal(statSync(glbPath).size, character.glb.bytes, 'GLB byte count');
  const sha = createHash('sha256').update(readFileSync(glbPath)).digest('hex');
  assert.equal(sha, character.glb.sha256, 'GLB sha256 matches manifest');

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
  const previewSha = createHash('sha256').update(readFileSync(preview)).digest('hex');
  assert.equal(previewSha, character.preview.sha256, 'preview sha256 matches manifest');
}],
];


test('nocturneTapsterAsset.test.ts — 1 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'nocturneTapsterAsset.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
