import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();
const manifest = JSON.parse(
  readFileSync(join(ROOT, 'docs/blender/civic_characters_manifest.json'), 'utf8'),
) as {
  characters: Record<
    string,
    {
      asset: string;
      sourceArt: string;
      triangles: number;
      vertices: number;
      glb: { path: string; bytes: number; sha256: string };
      preview: { path: string };
      audit: { mesh: { state: string }; scene?: { state: string } };
    }
  >;
};

test('the three Blender character GLBs exist, match the manifest, and passed their audit', () => {
  const expected = ['examinator', 'citizen', 'markus'];
  assert.deepEqual(Object.keys(manifest.characters).sort(), [...expected].sort());

  for (const key of expected) {
    const character = manifest.characters[key];
    assert.ok(character.asset, `${key} asset name`);
    assert.equal(existsSync(join(ROOT, character.sourceArt)), true, `${key} source 2D portrait exists`);
    assert.ok(character.triangles > 1_000 && character.triangles < 25_000, `${key} triangle budget`);
    assert.equal(character.audit.mesh.state, 'pass', `${key} mesh audit`);

    const glbPath = join(ROOT, character.glb.path);
    assert.equal(existsSync(glbPath), true, `${key} GLB exists`);
    assert.equal(statSync(glbPath).size, character.glb.bytes, `${key} GLB byte count`);
    const sha = createHash('sha256').update(readFileSync(glbPath)).digest('hex');
    assert.equal(sha, character.glb.sha256, `${key} GLB sha256 matches manifest`);

    assert.equal(existsSync(join(ROOT, character.preview.path)), true, `${key} preview exists`);
    assert.ok(statSync(join(ROOT, character.preview.path)).size > 1_000, `${key} preview rendered`);
  }
});

