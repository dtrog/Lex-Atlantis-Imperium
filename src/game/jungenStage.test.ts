// @consolidated-by scripts/consolidate-tests.mjs
// Wave 113 — the Atlantis Jungen stage their first visible agent: Junge Umbra.
// Source pins for the world-view cast slot and the Blender-built GLB, plus the
// measured height of the model and the clearances of his shadow post.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { isWalkableWorldPoint } from '../components/world3d/worldSimulators';
import { MADCHEN_YARD_FOOTPRINT, MADCHEN_YARD_SITE } from './madchenYardStory';

const readWorld = () =>
  readFile(new URL('../../src/components/ImperiumWorld3DView.tsx', import.meta.url), 'utf8');

const GLB_URL = new URL('../../public/models/jungen_umbra.glb', import.meta.url);

/** The post at the east flank of the Atlantis Mädchen training yard (metres). */
const JUNGEN_SITE = { x: 9.78, z: 11.8 };
/** Watch-post dais footprint (0.84 × 0.7 m box, 0.1 m tall). */
const DAIS_HALF_X = 0.42;
const DAIS_HALF_Z = 0.35;
/** Main island walk mask: centre (0, 1), radius 15.2. */
const ISLAND = { x: 0, z: 1, radius: 15.2 };
/** Arena wall radius around the Amphitheatrum centre (10.2, 6.2). */
const ARENA = { x: 10.2, z: 6.2, radius: 4.92 };

function readGlbJson(url: URL): any {
  const buf = readFileSync(url);
  assert.equal(buf.readUInt32LE(0), 0x46546c67, 'glTF magic');
  assert.equal(buf.readUInt32LE(4), 2, 'glTF version 2');
  const chunkLen = buf.readUInt32LE(12);
  assert.equal(buf.readUInt32LE(16), 0x4e4f534a, 'first chunk is JSON');
  return JSON.parse(buf.subarray(20, 20 + chunkLen).toString('utf8'));
}

/** World-space axis-aligned bounds of one node's local AABB (R·S·v + T). */
function rotatedExtents(
  quat: number[] | undefined,
  scale: number[],
  translation: number[],
  min: number[],
  max: number[],
): { min: number[]; max: number[] } {
  const [x, y, z, w] = quat ?? [0, 0, 0, 1];
  const r = [
    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
  ];
  const outMin = [Infinity, Infinity, Infinity];
  const outMax = [-Infinity, -Infinity, -Infinity];
  for (const ix of [min[0], max[0]]) {
    for (const iy of [min[1], max[1]]) {
      for (const iz of [min[2], max[2]]) {
        const v = [ix * scale[0], iy * scale[1], iz * scale[2]];
        for (let row = 0; row < 3; row++) {
          const world = r[row][0] * v[0] + r[row][1] * v[1] + r[row][2] * v[2] + translation[row];
          outMin[row] = Math.min(outMin[row], world);
          outMax[row] = Math.max(outMax[row], world);
        }
      }
    }
  }
  return { min: outMin, max: outMax };
}

const CASES: Array<[string, () => void | Promise<void>]> = [
  ['the Junge Umbra is a cast entity of the Atlantis Jungen in the 3D world view', async () => {
  const world = await readWorld();
  // The exact names: Atlantis Mädchen and Atlantis Jungen — never translated.
  assert.match(world, /Atlantis Mädchen/);
  assert.match(world, /Atlantis Jungen/);
  assert.match(world, /\| 'Atlantis Jungen'\s*\n/);
  assert.match(world, /const JUNGEN_UMBRA_SITE = \{ x: 9\.78, z: 11\.8 \} as const;/);
  const entity = world.slice(world.indexOf("id: 'entity_jungen_umbra'"), world.indexOf("id: 'entity_jungen_umbra'") + 1400);
  assert.match(entity, /name: JUNGEN_UMBRA_NAME,/);
  assert.match(entity, /category: 'Atlantis Jungen',/);
  assert.match(entity, /imagePath: ASSET_PATHS\.loreAtlantisJungenElite,/);
  assert.match(entity, /position: \[JUNGEN_UMBRA_SITE\.x, 0, JUNGEN_UMBRA_SITE\.z\],/);
  assert.match(entity, /actionLabel: 'Open Civic Dossier',/);
  assert.match(entity, /actionTarget: \{ kind: 'theater', theater: 'polity' \},/);
  assert.match(world, /const JUNGEN_UMBRA_NAME = 'Junge Umbra';/);
  assert.match(world, /Concilium Umbrae · Shadow-Council Aspirant/);
  }],

  ['the Blender-built jungen_umbra.glb swaps into its named slot (Flamen pattern)', async () => {
  const world = await readWorld();
  assert.match(world, /const JUNGEN_UMBRA_MODEL_URL = '\/models\/jungen_umbra\.glb';/);
  assert.match(world, /jungenPostGroup\.position\.set\(JUNGEN_UMBRA_SITE\.x, 0, JUNGEN_UMBRA_SITE\.z\)/);
  assert.match(world, /jungenPostGroup\.name = 'jungen_umbra_post';/);
  assert.match(world, /jungenUmbraSlot\.name = 'jungen_umbra_slot';/);
  assert.match(world, /jungenUmbraLoader\.load\(\s*JUNGEN_UMBRA_MODEL_URL,/);
  assert.match(world, /new GLTFLoader\(\)/);
  assert.match(world, /jungenUmbraSlot\.add\(jungeModel\);/);
  assert.match(world, /jungeModel\.name = 'jungen_umbra_glb';/);
  assert.match(world, /jungenUmbraFallback\.root\.visible = false;/);
  assert.match(world, /addInkOutline\(jungeModel\);/);
  assert.match(world, /addStaticLabel\(jungenUmbraSlot, 'JUNGE UMBRA', JUNGEN_UMBRA_LABEL_COLOR, 2\.14, JUNGEN_UMBRA_SUBTITLE, 0\.5\);/);
  assert.match(world, /staticPickables\.push\(jungeModel\);/);
  assert.match(world, /container\.setAttribute\('data-jungen-umbra-loaded', '1'\);/);
  assert.match(world, /attachPickableTo\(staticPickables, jungenPostGroup, 'entity_jungen_umbra'\)/);
  assert.match(world, /jungenUmbraDisposed = true;/);
  // The GLB is served from public/models and is present on disk.
  assert.ok(existsSync(GLB_URL));
  const buf = readFileSync(GLB_URL);
  assert.equal(statSync(GLB_URL).size, 411636);
  assert.equal(buf.readUInt32LE(8), buf.length, 'GLB length header matches file size');
  }],

  ['jungen_umbra.glb is the measured 1.72 m static display model, grounded at y = 0', () => {
  const gltf = readGlbJson(GLB_URL);
  assert.equal(gltf.nodes.length, 196);
  assert.equal(gltf.meshes.length, 196);
  assert.equal(gltf.materials.length, 26);
  assert.equal(gltf.skins?.length ?? 0, 0, 'static display model, no skins');
  assert.equal(gltf.animations?.length ?? 0, 0, 'no animations');
  assert.equal(gltf.asset?.extras?.jungenUmbra?.heightM, 1.72);
  let minY = Infinity;
  let maxY = -Infinity;
  let maxAbsX = 0;
  let maxAbsZ = 0;
  for (const node of gltf.nodes) {
    assert.equal(node.children, undefined, 'flat root nodes have no children');
    for (const prim of gltf.meshes[node.mesh].primitives) {
      const acc = gltf.accessors[prim.attributes.POSITION];
      assert.equal(acc.type, 'VEC3');
      const box = rotatedExtents(node.rotation, node.scale ?? [1, 1, 1], node.translation ?? [0, 0, 0], acc.min, acc.max);
      minY = Math.min(minY, box.min[1]);
      maxY = Math.max(maxY, box.max[1]);
      maxAbsX = Math.max(maxAbsX, Math.abs(box.min[0]), Math.abs(box.max[0]));
      maxAbsZ = Math.max(maxAbsZ, Math.abs(box.min[2]), Math.abs(box.max[2]));
    }
  }
  // World-space height with node rotations/scales applied = 1.72 m (not the 1.854 m raw accessor).
  assert.ok(Math.abs(maxY - minY - 1.72) < 0.01, `height ${maxY - minY}`);
  assert.ok(Math.abs(minY) < 0.005, `feet at y=${minY}`);
  // The 0.84 × 0.7 m dais clears the 0.751 m × 0.652 m figure footprint on both axes.
  assert.ok(maxAbsX * 2 < 0.84, `model width ${maxAbsX * 2}`);
  assert.ok(maxAbsZ * 2 < 0.7, `model depth ${maxAbsZ * 2}`);
  }],

  ['the shadow post stands on the shore lane, clear of the yard, arena wall and water', () => {
  assert.equal(isWalkableWorldPoint(JUNGEN_SITE.x, JUNGEN_SITE.z), true);
  // Dais clears the training-yard plinth (maxX) and the pell arms (never over x = 9.21).
  assert.ok(JUNGEN_SITE.x - DAIS_HALF_X > MADCHEN_YARD_FOOTPRINT.maxX + 0.2);
  // Every dais corner is inside both the island walk mask and the shore margin.
  for (const dx of [-DAIS_HALF_X, DAIS_HALF_X]) {
    for (const dz of [-DAIS_HALF_Z, DAIS_HALF_Z]) {
      const x = JUNGEN_SITE.x + dx;
      const z = JUNGEN_SITE.z + dz;
      assert.equal(isWalkableWorldPoint(x, z), true, `corner ${x},${z} walkable`);
      const r = Math.hypot(x - ISLAND.x, z - ISLAND.z);
      assert.ok(r < ISLAND.radius - 0.05, `corner ${x},${z} shore margin r=${r}`);
      const wall = Math.hypot(x - ARENA.x, z - ARENA.z);
      assert.ok(wall > ARENA.radius + 0.3, `corner ${x},${z} arena clearance ${wall}`);
    }
  }
  // The Junge keeps the yard (and its Vanguard/drillmaster) inside the interact radius.
  const distVanguard = Math.hypot(JUNGEN_SITE.x - MADCHEN_YARD_SITE.x, JUNGEN_SITE.z - MADCHEN_YARD_SITE.z);
  assert.ok(distVanguard < 2.5, `gap to the yard centre ${distVanguard}`);
  }],
];

test('jungenStage.test.ts — 4 cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'jungenStage.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});
