// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

interface TextureEntry {
  key: string;
  path: string;
  sha256: string;
  bytes: number;
  width: number;
  height: number;
  capBytes: number;
  withinCap: boolean;
  dimensionsOk: boolean;
}

interface EclipseManifest {
  asset: string;
  task: string;
  generatedAt: string;
  generator: string;
  generatorSha256: string;
  blender: { version: string; executable: string };
  gimp: { version: string; script: string; scriptSha256: string };
  prompt: { provider: string; model: string; front: string; wall: string };
  sourcePlates: Record<string, { path: string; sha256: string; width: number; height: number }>;
  summary: {
    triangles: number;
    vertexCount: number;
    materialCount: number;
    materialNames: string[];
    imageCount: number;
    sceneCount: number;
    cameraCount: number;
    animationCount: number;
    skinCount: number;
    primitiveCount: number;
    nodeCount: number;
    bboxGltf: { min: [number, number, number]; max: [number, number, number] };
    glbBytes: number;
    glbSha256: string;
    glbCapBytes: number;
    triangleCap: number;
    targetTriangles: [number, number];
    sizeMetres: { width: number; height: number; depth: number };
    extensionsUsed: string[];
  };
  textures: TextureEntry[];
  materials: Record<string, { maps: string[]; emissionStrength: number; roughness: number; metalness: number; doubleSided: boolean; tileMetres?: number }>;
  site: { x: number; y: number; z: number };
  rebuildCommand: string;
  pixelGate: {
    status: string;
    thresholds: { meanLumaMin: number; darkShareMaxPct: number; brightPxMin: number; changedPxMin: number; changedDeltaLumaMin: number };
    after?: { meanLuma: number; darkSharePct: number; brightPx: number; changedPx: number } | null;
    roi?: { canvas: number[]; fullPage: number[] };
    baseline?: { meanLuma: number; darkSharePct: number; brightPx: number };
  };
  honestLimits: string[];
}

interface GltfDoc {
  scenes?: unknown[];
  nodes?: unknown[];
  meshes?: Array<{ primitives: Array<{ attributes: Record<string, number>; indices?: number; material?: number }> }>;
  materials?: Array<{ name: string; doubleSided?: boolean; emissiveTexture?: unknown; pbrMetallicRoughness?: Record<string, unknown>; extensions?: Record<string, unknown> }>;
  textures?: unknown[];
  images?: unknown[];
  accessors?: Array<{ count: number; min?: number[]; max?: number[]; type: string }>;
  cameras?: unknown[];
  animations?: unknown[];
  skins?: unknown[];
  extensionsUsed?: string[];
}

const ROOT = process.cwd();
const TEXTURE_CAPS: Record<string, [number, number, number]> = {
  front: [768, 1024, 450_000],
  front_emissive: [768, 1024, 250_000],
  wall: [512, 512, 260_000],
  wall_emissive: [512, 512, 120_000],
};

function readManifest(): EclipseManifest {
  return JSON.parse(
    readFileSync(join(ROOT, 'docs/blender/eclipse_cathedral_manifest.json'), 'utf8'),
  ) as EclipseManifest;
}

function readGlb() {
  const bytes = readFileSync(join(ROOT, 'public/models/eclipse_cathedral.glb'));
  assert.equal(bytes.readUInt32LE(0), 0x46546c67, 'glTF magic');
  assert.equal(bytes.readUInt32LE(4), 2, 'glTF version 2');
  assert.equal(bytes.readUInt32LE(8), bytes.length, 'declared GLB length');
  assert.equal(bytes.readUInt32LE(16), 0x4e4f534a, 'first chunk is JSON');
  const jsonLength = bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8')) as GltfDoc;
  return { bytes, doc };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Eclipse Cathedral GLB parses as one static two-material mesh inside every budget', () => {
  const manifest = readManifest();
  const { bytes, doc } = readGlb();
  const summary = manifest.summary;

  assert.equal(manifest.asset, 'eclipse_cathedral');
  assert.equal(manifest.task, 'W2-ECLIPSE-CATHEDRAL-01');
  assert.equal(bytes.length, summary.glbBytes, 'GLB byte count matches manifest');
  assert.equal(bytes.length, statSync(join(ROOT, 'public/models/eclipse_cathedral.glb')).size);
  assert.ok(bytes.length <= 500_000, 'GLB is within the 500,000 B cap');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), summary.glbSha256, 'GLB sha256 matches manifest');

  assert.equal(doc.scenes?.length, 1, 'exactly one scene');
  assert.equal(summary.sceneCount, 1);
  assert.equal(doc.materials?.length, 2, 'two material slots');
  assert.deepEqual(summary.materialNames.slice().sort(), ['EclipseFront', 'EclipseWall']);
  assert.equal(doc.cameras?.length ?? 0, 0, 'no cameras');
  assert.equal(doc.animations?.length ?? 0, 0, 'no animations');
  assert.equal(doc.skins?.length ?? 0, 0, 'no skins');
  assert.ok((doc.images?.length ?? 0) <= 4, 'at most four embedded images');
  assert.equal(summary.imageCount, doc.images?.length ?? 0);
  assert.equal(doc.meshes?.length, 1, 'one merged mesh');

  // Triangles counted from the real index accessors, not the manifest.
  let triangles = 0;
  let vertices = 0;
  const gmin = [Infinity, Infinity, Infinity];
  const gmax = [-Infinity, -Infinity, -Infinity];
  for (const primitive of doc.meshes![0].primitives) {
    assert.equal(typeof primitive.attributes.TEXCOORD_0, 'number', 'primitive carries texcoords');
    const indices = doc.accessors![primitive.indices!];
    triangles += indices.count / 3;
    const pos = doc.accessors![primitive.attributes.POSITION];
    vertices += pos.count;
    for (let i = 0; i < 3; i += 1) {
      gmin[i] = Math.min(gmin[i], pos.min![i]);
      gmax[i] = Math.max(gmax[i], pos.max![i]);
    }
  }
  assert.equal(triangles, summary.triangles, 'triangle count matches manifest');
  assert.equal(triangles, Math.trunc(triangles));
  assert.ok(triangles <= 9_000, 'hard triangle cap 9,000');
  assert.ok(triangles >= 4_500, 'above the 4,500 triangle floor of the recipe');
  assert.equal(vertices, summary.vertexCount);
  assert.equal(doc.meshes![0].primitives.length, 2, 'one primitive per material');

  // Bounding box tolerance for both width and height (report: 8.4 x 9.2 +/- 0.15 m).
  const dims = [gmax[0] - gmin[0], gmax[1] - gmin[1], gmax[2] - gmin[2]];
  assert.ok(Math.abs(dims[0] - 8.4) <= 0.15, `width 8.4 +/- 0.15, got ${dims[0]}`);
  assert.ok(Math.abs(dims[1] - 9.2) <= 0.15, `height 9.2 +/- 0.15, got ${dims[1]}`);
  assert.ok(Math.abs(dims[2] - 4.6) <= 0.15, `depth 4.6 +/- 0.15, got ${dims[2]}`);
  assert.ok(Math.abs(gmin[1]) < 0.01, 'sits on its ground plane (gltf Y-up)');
  assert.deepEqual(bboxOf(summary.bboxGltf.min, summary.bboxGltf.max), dims.map((v) => Math.round(v * 100) / 100));

  // Materials: named, single-sided, emissive pair + strength, textures referenced.
  const names = doc.materials!.map((m) => m.name);
  assert.ok(names.includes('EclipseFront') && names.includes('EclipseWall'));
  for (const material of doc.materials!) {
    assert.equal(material.doubleSided ?? false, false, `${material.name} is single-sided`);
    assert.ok(material.pbrMetallicRoughness?.baseColorTexture, `${material.name} has a base map`);
    assert.ok(material.emissiveTexture, `${material.name} has an emissive map`);
    const strength = (material.extensions as { KHR_materials_emissive_strength?: { emissiveStrength?: number } } | undefined)
      ?.KHR_materials_emissive_strength?.emissiveStrength;
    assert.ok(Math.abs((strength ?? 0) - 1.6) < 1e-4, `${material.name} emissive strength 1.6`);
  }
  assert.ok(doc.extensionsUsed?.includes('KHR_materials_emissive_strength'));

  // Texture wiring.
  assert.equal(manifest.site.x, 0);
  assert.equal(manifest.site.y, -0.45);
  assert.equal(manifest.site.z, -32);
  assert.equal(manifest.materials.EclipseFront.emissionStrength, 1.6);
  assert.equal(manifest.materials.EclipseWall.tileMetres ?? 2, 2);
}],
  ['All four Eclipse Cathedral JPEGs are real, correctly sized and under their byte caps, with matching shas', () => {
  const manifest = readManifest();
  assert.equal(manifest.textures.length, 4);
  for (const entry of manifest.textures) {
    const [width, height, cap] = TEXTURE_CAPS[entry.key];
    const path = join(ROOT, entry.path);
    assert.equal(existsSync(path), true, `${entry.path} exists`);
    const bytes = readFileSync(path);
    assert.equal(bytes[0], 0xff, `${entry.key} JPEG SOI 0`);
    assert.equal(bytes[1], 0xd8, `${entry.key} JPEG SOI 1`);
    assert.ok(bytes.length <= cap, `${entry.key} <= ${cap} B (got ${bytes.length})`);
    assert.equal(bytes.length, entry.bytes, `${entry.key} byte count matches manifest`);
    assert.equal(bytes.length, statSync(path).size);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, `${entry.key} sha256`);
    assert.equal(entry.withinCap, true);
    assert.equal(entry.dimensionsOk, true);

    const dims = jpegDimensions(bytes);
    assert.deepEqual(dims, [width, height], `${entry.key} dimensions`);
    assert.deepEqual([entry.width, entry.height], [width, height]);
    assert.equal(entry.capBytes, cap);
  }
  // report wording: "all five files exist" -> GLB + 4 JPEGs
  for (const rel of ['public/models/eclipse_cathedral.glb', ...manifest.textures.map((t) => t.path)]) {
    assert.equal(existsSync(join(ROOT, rel)), true, rel);
  }
  // Full deliverables referenced by the acceptance.
  for (const rel of [
    'scripts/gimp/eclipse_cathedral_atlas.py',
    'scripts/blender/eclipse_cathedral.py',
    'docs/blender/eclipse_cathedral_manifest.json',
    'docs/visuals/eclipse_cathedral_preview.png',
    'src/game/eclipseCathedralAsset.test.ts',
  ]) {
    assert.equal(existsSync(join(ROOT, rel)), true, rel);
  }
}],
  ['Manifest records provenance, GIMP build inputs, site, rebuild command and honest limits', () => {
  const manifest = readManifest();
  assert.ok(manifest.prompt.provider.length > 0, 'prompt provider');
  assert.ok(manifest.prompt.model.length > 0, 'prompt model');
  assert.ok(manifest.prompt.front.includes('rose window') && manifest.prompt.wall.includes('tileable'));
  assert.equal(manifest.gimp.version, '3.2.8');
  assert.equal(manifest.gimp.script, 'scripts/gimp/eclipse_cathedral_atlas.py');
  assert.equal(
    createHash('sha256').update(readFileSync(join(ROOT, manifest.gimp.script))).digest('hex'),
    manifest.gimp.scriptSha256,
    'GIMP script sha256',
  );
  assert.equal(
    createHash('sha256').update(readFileSync(join(ROOT, manifest.generator))).digest('hex'),
    manifest.generatorSha256,
    'generator sha256',
  );
  assert.ok(manifest.generator.endsWith('scripts/blender/eclipse_cathedral.py'));
  assert.ok(manifest.blender.version.startsWith('5.'), 'built with Blender 5.x');
  assert.ok(manifest.rebuildCommand.includes('scripts/gimp/eclipse_cathedral_atlas.py'));
  assert.ok(manifest.rebuildCommand.includes('scripts/blender/eclipse_cathedral.py'));
  assert.ok(manifest.rebuildCommand.includes('--batch-interpreter=python-fu-eval'));

  for (const plate of Object.values(manifest.sourcePlates)) {
    assert.equal(existsSync(join(ROOT, plate.path)), true, plate.path);
    assert.equal(
      createHash('sha256').update(readFileSync(join(ROOT, plate.path))).digest('hex'),
      plate.sha256,
      `${plate.path} sha256`,
    );
  }
  assert.ok(manifest.honestLimits.length >= 4, 'honest limits are recorded');
  const limits = manifest.honestLimits.join(' ').toLowerCase();
  for (const word of ['skyline', 'interior', 'lod']) assert.ok(limits.includes(word), `honestLimits mentions ${word}`);

  // pixel gate: thresholds fixed in the manifest before the run; a measured gate must pass them.
  assert.equal(manifest.pixelGate.thresholds.meanLumaMin, 33);
  assert.equal(manifest.pixelGate.thresholds.darkShareMaxPct, 55);
  assert.equal(manifest.pixelGate.thresholds.brightPxMin, 600);
  assert.equal(manifest.pixelGate.thresholds.changedPxMin, 2500);
  assert.equal(manifest.pixelGate.thresholds.changedDeltaLumaMin, 30);
  const after = manifest.pixelGate.after;
  if (manifest.pixelGate.status === 'measured' && after) {
    assert.ok(after.meanLuma >= manifest.pixelGate.thresholds.meanLumaMin, 'mean luma gate');
    assert.ok(after.darkSharePct <= manifest.pixelGate.thresholds.darkShareMaxPct, 'dark share gate');
    assert.ok(after.brightPx >= manifest.pixelGate.thresholds.brightPxMin, 'bright pixel gate');
    assert.ok(after.changedPx >= manifest.pixelGate.thresholds.changedPxMin, 'changed pixel gate');
  } else {
    assert.ok(['pending', 'not_measured'].includes(manifest.pixelGate.status), 'pixelGate must be measured or explicitly pending');
  }
}],
  ['Wiring: loader, texture disposal and both cleanup markers exist in ImperiumWorld3DView and the E2E asserts the marker', () => {
  const component = readFileSync(join(ROOT, 'src/components/ImperiumWorld3DView.tsx'), 'utf8');
  assert.ok(component.includes("'/models/eclipse_cathedral.glb'"), 'GLTFLoader block loads the new GLB');
  assert.ok(component.includes('eclipseCathedralTextures'), 'texture disposal array exists');
  assert.ok(component.includes("'data-eclipse-cathedral-loaded'"), 'loaded marker');
  assert.ok(component.includes("'data-eclipse-cathedral-fallback'"), 'fallback marker');
  assert.ok(component.includes('eclipseCathedralDisposed = true'), 'disposed flag set in cleanup');
  assert.ok(component.includes('eclipseCathedralTextures.length = 0'), 'texture array emptied in cleanup');
  assert.ok(component.includes('eclipseCathedralTextures.push'), 'maps collected for disposal');
  assert.ok(component.includes("root.position.set(0, -0.45, -32.0)"), 'placed at the report seam site');
  assert.ok(component.includes("root.name = 'eclipse_cathedral_glb'"));

  const e2e = readFileSync(join(ROOT, 'tests/e2e/city-story-truth.mjs'), 'utf8');
  assert.ok(e2e.includes('data-eclipse-cathedral-loaded'), 'E2E asserts the eclipse cathedral loaded marker');
  assert.ok(e2e.includes('EXPECTED_PICKABLES = 45'), 'pickable budget is 45 after the Acta Diurna board (W2-LORE-01)');

  const doc = readFileSync(join(ROOT, 'docs/dev/civic-art-direction.md'), 'utf8');
  assert.ok(doc.includes('Eclipse Cathedral'), 'art direction paragraph exists');
  assert.ok(doc.includes('eclipse_cathedral.py'), 'rebuild command is documented');
}],
];

function bboxOf(min: number[], max: number[]) {
  return [max[0] - min[0], max[1] - min[1], max[2] - min[2]].map((v) => Math.round(v * 100) / 100);
}




function jpegDimensions(bytes: Buffer): [number, number] {
  let i = 2;
  while (i < bytes.length - 9) {
    if (bytes[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = bytes[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) {
      return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
    }
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    const length = bytes.readUInt16BE(i + 2);
    i += 2 + length;
  }
  throw new Error('JPEG has no SOF marker');
}

test('eclipseCathedralAsset.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'eclipseCathedralAsset.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
