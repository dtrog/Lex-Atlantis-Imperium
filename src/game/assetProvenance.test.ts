// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

/**
 * W2-FORGE-PROVENANCE-01 — the offline forge provenance gate.
 *
 * The real repository is scanned end-to-end via a child process; fixtures are
 * built under os.tmpdir() so one changed byte proves the gate actually reads
 * the bytes rather than trusting manifest numbers.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCRIPT = path.join(ROOT, 'scripts', 'asset-provenance.mjs');

interface ProvenanceReport {
  ok: boolean;
  root: string;
  summary: {
    manifests: number;
    artifacts: number;
    observations: number;
    mismatches: number;
    missing: number;
    advisories: number;
    generators: number;
    generatorsOk: number;
  };
  manifests: Array<{
    path: string;
    artifacts: number;
    artifactPaths: string[];
    observations: number;
    mismatches: number;
    advisories: number;
    missing: number;
  }>;
  mismatches: Array<{ manifest: string; pointer: string; path: string; reasons: string[] }>;
  missing: Array<{ kind: string; manifest: string; pointer: string; path: string }>;
  advisories: Array<{ kind: string; manifest: string; pointer: string; path: string; supersededBy?: string }>;
}

interface RunResult {
  status: number | null;
  report: ProvenanceReport;
  stdout: string;
  stderr: string;
}

function runProvenance(root: string, extraArgs: string[] = []): RunResult {
  const result = spawnSync(process.execPath, [SCRIPT, '--json', '--root', root, ...extraArgs], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.equal(result.error, undefined, `could not spawn ${SCRIPT}: ${result.error}`);
  let report: ProvenanceReport;
  try {
    report = JSON.parse(result.stdout) as ProvenanceReport;
  } catch {
    throw new Error(`asset-provenance did not emit JSON (status=${result.status})\nstdout: ${result.stdout}\nstderr: ${result.stderr}`);
  }
  return { status: result.status, report, stdout: result.stdout, stderr: result.stderr };
}

function sha256(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}

/** The same discovery rule as the gate: *manifest*.json anywhere under docs/. */
function listManifests(root: string): string[] {
  const docs = path.join(root, 'docs');
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && /manifest.*\.json$/i.test(entry.name)) {
        found.push(path.relative(root, full).split(path.sep).join('/'));
      }
    }
  };
  walk(docs);
  return found.sort();
}

const FIXTURE_GENERATOR = 'scripts/fixture_gen.py';

function fixtureManifest(): Record<string, unknown> {
  return {
    schema: 'lex-atlantis.asset-provenance-fixture/v1',
    generator: FIXTURE_GENERATOR,
    generatorSha256: '',
    exports: { glb: { path: 'public/models/fixture_export.glb' } },
    glb: { path: 'public/models/fixture_glb.glb' },
    files: [{ path: 'public/models/fixture_files.glb' }],
    assets: [
      {
        asset: 'fixture-asset',
        glb: { path: 'public/models/fixture_assets.glb' },
        preview: { path: 'docs/visuals/fixture_preview.png' },
      },
    ],
    rebuild: { note: 'fixture only' },
  };
}

/**
 * Build a small valid tree exercising every schema adapter the gate supports:
 * exports.glb, top-level glb, files[] and assets[].glb. Returns the temp dir.
 */
function makeValidFixture(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'lex-asset-provenance-'));
  const payloads: Record<string, Buffer> = {
    'public/models/fixture_export.glb': Buffer.from('GLB export fixture payload\n'),
    'public/models/fixture_glb.glb': Buffer.from('GLB top-level fixture payload\n'),
    'public/models/fixture_files.glb': Buffer.from('GLB files[] fixture payload\n'),
    'public/models/fixture_assets.glb': Buffer.from('GLB assets[] fixture payload\n'),
    'docs/visuals/fixture_preview.png': Buffer.from('PNG fixture preview bytes\n'),
  };

  for (const [rel, bytes] of Object.entries(payloads)) {
    mkdirSync(path.join(dir, path.dirname(rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), bytes);
  }
  mkdirSync(path.join(dir, path.dirname(FIXTURE_GENERATOR)), { recursive: true });
  const generatorBytes = Buffer.from('# fixture generator\nprint("fixture")\n');
  writeFileSync(path.join(dir, FIXTURE_GENERATOR), generatorBytes);

  const manifest = fixtureManifest() as {
    generatorSha256: string;
    exports: { glb: Record<string, unknown> };
    glb: Record<string, unknown>;
    files: Array<Record<string, unknown>>;
    assets: Array<{ glb: Record<string, unknown>; preview: Record<string, unknown> }>;
  };
  manifest.generatorSha256 = sha256(generatorBytes);

  const addDigest = (record: Record<string, unknown>, rel: string) => {
    const bytes = payloads[rel];
    record.bytes = bytes.length;
    record.sha256 = sha256(bytes);
  };
  addDigest(manifest.exports.glb, 'public/models/fixture_export.glb');
  addDigest(manifest.glb, 'public/models/fixture_glb.glb');
  addDigest(manifest.files[0], 'public/models/fixture_files.glb');
  addDigest(manifest.assets[0].glb, 'public/models/fixture_assets.glb');
  addDigest(manifest.assets[0].preview, 'docs/visuals/fixture_preview.png');

  mkdirSync(path.join(dir, 'docs', 'blender'), { recursive: true });
  writeFileSync(path.join(dir, 'docs', 'blender', 'fixture_manifest.json'), JSON.stringify(manifest, null, 2));
  return dir;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['scan covers every manifest found under docs/ and reports no fatal mismatch', () => {
  const found = listManifests(ROOT);
  assert.ok(found.length >= 12, `expected the manifest families, found ${found.length}`);
  assert.ok(found.includes('docs/art/living-atmosphere-manifest.json'));
  assert.ok(found.some((p) => p.startsWith('docs/blender/') && p.endsWith('_manifest.json')));

  const { status, report } = runProvenance(ROOT);
  assert.equal(status, 0, `gate should pass on the current tree:\n${JSON.stringify(report.mismatches, null, 2)}`);
  assert.equal(report.ok, true);
  assert.equal(report.summary.manifests, found.length);
  assert.deepEqual(
    report.manifests.map((m) => m.path).sort(),
    found,
    'the report must account for every discovered manifest, not a hard-coded subset',
  );
  assert.equal(report.summary.mismatches, 0);
  assert.deepEqual(report.mismatches, []);
  assert.ok(report.summary.artifacts > 0, 'the scan must claim artifacts, not pass vacuously');
  assert.equal(
    report.manifests.reduce((sum, m) => sum + m.artifacts, 0) > 0,
    true,
    'per-manifest artifact counts must be reported',
  );
  assert.ok(report.manifests.every((m) => Array.isArray(m.artifactPaths) && m.artifactPaths.length === m.artifacts));

  // Honest warnings: manifests that do not advertise a hash or a rebuild recipe are listed.
  assert.ok(report.summary.missing > 0, 'missing provenance must be reported, not silently passed');
  assert.ok(report.missing.some((m) => m.kind === 'generator-sha256'));
  assert.ok(report.missing.some((m) => m.kind === 'rebuild-recipe'));

  // Screenshot drift and the superseded arena_sand baseline are advisories, never mismatches.
  const screenshotDrift = report.advisories.filter((a) => a.kind === 'screenshot-drift');
  assert.equal(screenshotDrift.length, 3);
  assert.ok(screenshotDrift.every((a) => a.path.startsWith('docs/screenshots/')));
  const superseded = report.advisories.find((a) => a.kind === 'superseded-claim' && a.path === 'public/textures/arena_sand.jpg');
  assert.ok(superseded, 'the pre-adoption arena_sand record must be reported as superseded');
  assert.ok(superseded.supersededBy?.includes('adopted'), 'the superseding record should be the adopted record');
  assert.ok(report.advisories.every((a) => a.kind !== 'superseded-claim' || a.manifest.endsWith('texture_seams_manifest.json')));
}],
  ['valid manifest + files fixture passes across exports.glb, glb, files[] and assets[]', () => {
  const dir = makeValidFixture();
  try {
    const { status, report } = runProvenance(dir);
    assert.equal(status, 0, JSON.stringify(report, null, 2));
    assert.equal(report.ok, true);
    assert.equal(report.summary.manifests, 1);
    assert.equal(report.summary.artifacts, 5);
    assert.equal(report.summary.mismatches, 0);
    assert.equal(report.summary.missing, 0);
    assert.equal(report.summary.advisories, 0);
    assert.equal(report.summary.generators, 1);
    assert.equal(report.summary.generatorsOk, 1);
    assert.deepEqual(report.manifests[0].artifactPaths, [
      'docs/visuals/fixture_preview.png',
      'public/models/fixture_assets.glb',
      'public/models/fixture_export.glb',
      'public/models/fixture_files.glb',
      'public/models/fixture_glb.glb',
    ]);

    // The human summary carries the accepted `N manifests · M artifacts · 0 mismatches` line.
    const human = spawnSync(process.execPath, [SCRIPT, '--root', dir], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(human.status, 0);
    assert.match(human.stdout, /1 manifests · 5 artifacts · 0 mismatches/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}],
  ['changing one byte makes the gate fail with a reported mismatch', () => {
  const dir = makeValidFixture();
  try {
    const target = path.join(dir, 'public/models/fixture_export.glb');
    const original = readFileSync(target);
    const mutated = Buffer.from(original);
    mutated[0] ^= 0xff; // one changed byte, same length
    writeFileSync(target, mutated);

    const { status, report } = runProvenance(dir);
    assert.equal(status, 1, 'a changed byte must fail the gate');
    assert.equal(report.ok, false);
    assert.equal(report.summary.mismatches, 1);
    assert.equal(report.mismatches.length, 1);
    assert.equal(report.mismatches[0].path, 'public/models/fixture_export.glb');
    assert.deepEqual(report.mismatches[0].reasons, ['sha256']);
    assert.equal(report.mismatches[0].manifest, 'docs/blender/fixture_manifest.json');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}],
  ['changing the byte length reports a bytes mismatch too', () => {
  const dir = makeValidFixture();
  try {
    const target = path.join(dir, 'public/models/fixture_files.glb');
    writeFileSync(target, Buffer.concat([readFileSync(target), Buffer.from('!')]));

    const { status, report } = runProvenance(dir);
    assert.equal(status, 1);
    assert.equal(report.mismatches.length, 1);
    assert.equal(report.mismatches[0].path, 'public/models/fixture_files.glb');
    assert.deepEqual([...report.mismatches[0].reasons].sort(), ['bytes', 'sha256']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}],
  ['a manifest that advertises no hashes is a missing-provenance warning, not a silent pass', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'lex-asset-provenance-empty-'));
  try {
    mkdirSync(path.join(dir, 'docs', 'blender'), { recursive: true });
    writeFileSync(
      path.join(dir, 'docs', 'blender', 'bare_manifest.json'),
      JSON.stringify({ generator: 'scripts/nope.py', files: [{ path: 'public/models/nope.glb' }] }),
    );

    const { status, report } = runProvenance(dir);
    assert.equal(status, 0, 'missing provenance is a warning, not a mismatch');
    assert.equal(report.ok, true);
    assert.equal(report.summary.mismatches, 0);
    const kinds = new Set(report.missing.map((m) => m.kind));
    assert.ok(kinds.has('no-artifacts'));
    assert.ok(kinds.has('generator-sha256'));
    assert.ok(kinds.has('rebuild-recipe'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}],
  ['--strict escalates missing provenance warnings to a non-zero exit', () => {
  const dir = makeValidFixture();
  try {
    writeFileSync(
      path.join(dir, 'docs', 'blender', 'extra_manifest.json'),
      JSON.stringify({ notes: 'manifest with no provenance claims' }),
    );
    assert.equal(runProvenance(dir).status, 0, 'warnings alone do not fail the default gate');
    assert.equal(runProvenance(dir, ['--strict']).status, 1, '--strict fails when provenance is missing');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}],
  ['a referenced file that does not exist is a fatal mismatch', () => {
  const dir = makeValidFixture();
  try {
    const manifestPath = path.join(dir, 'docs', 'blender', 'fixture_manifest.json');
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    manifest.glb.path = 'public/models/vanished.glb';
    writeFileSync(manifestPath, JSON.stringify(manifest));

    const { status, report } = runProvenance(dir);
    assert.equal(status, 1);
    assert.equal(report.mismatches.length, 1);
    assert.equal(report.mismatches[0].path, 'public/models/vanished.glb');
    assert.ok(report.mismatches[0].reasons.includes('missing-file'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}],
];







test('assetProvenance.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'assetProvenance.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
