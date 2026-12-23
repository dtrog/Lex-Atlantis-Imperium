#!/usr/bin/env node
/**
 * asset-provenance — offline provenance gate for the Atlantis forge asset pipeline.
 *
 * Discovers every *manifest*.json under docs/ (docs/blender/*_manifest.json and
 * docs/art/living-atmosphere-manifest.json today) and verifies that what the
 * manifest advertises about disk is true:
 *
 *   - sha256 / sha1 / md5 digests and `bytes` sizes on file records
 *   - generator / texture-builder / script hashes against the generator file
 *   - sibling summary digests (glbSha256, previewSha256, sourceArtSha256, ...)
 *   - path -> digest maps (sourceArtSha256)
 *
 * The result separates three things that are easy to conflate:
 *
 *   mismatch   advertised bytes/hash disagree with disk (fatal, exit 1)
 *   advisory   non-fatal: evidence-screenshot drift and a claim superseded by a
 *              later adoption record in the same manifest
 *   missing    provenance the manifest simply does not advertise (warn list,
 *              exit 0): no generatorSha256, no rebuild recipe, no digest, ...
 *
 * Supersession: records are read in document order. When the same path is
 * claimed twice with different expectations, the LAST record is authoritative
 * (e.g. texture_seams textures[0] records the pre-adoption arena_sand baseline
 * and candidates[0].adopted records what was actually adopted). The earlier
 * claim is reported as a superseded advisory; the final claim is still checked
 * against disk. A superseded record never hides a disagreement in the record
 * that wins.
 *
 * docs/screenshots/* are review evidence captured from the running game, not
 * forged artifacts: their hash drift is reported as an advisory, never fatal.
 *
 * Usage:
 *   node scripts/asset-provenance.mjs                 # human summary
 *   node scripts/asset-provenance.mjs --json          # machine-readable report
 *   node scripts/asset-provenance.mjs --root <dir>    # scan another tree (tests)
 *   node scripts/asset-provenance.mjs --strict        # also fail on missing/advisory
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HEX_RE = { sha256: /^[a-f0-9]{64}$/i, sha1: /^[a-f0-9]{40}$/i, md5: /^[a-f0-9]{32}$/i };
const HASH_ALGORITHMS = ['sha256', 'sha1', 'md5'];
const RECORD_PATH_FIELDS = ['path', 'file', 'output'];
const GENERATOR_BASE_RE = /(generator|builder|script)$/i;
const GENERATOR_REF_KEYS = new Set(['generator', 'generatedBy', 'script', 'textureBuilder']);

function parseArgs(argv) {
  const args = { json: false, strict: false, help: false, root: DEFAULT_ROOT };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') args.json = true;
    else if (arg === '--strict') args.strict = true;
    else if (arg === '--help' || arg === '-h') args.help = true;
    else if (arg === '--root') {
      i += 1;
      if (i >= argv.length) throw new Error('--root needs a directory');
      args.root = argv[i];
    } else if (arg.startsWith('--root=')) args.root = arg.slice('--root='.length);
    else throw new Error(`unknown argument: ${arg}`);
  }
  args.root = path.resolve(args.root);
  return args;
}

function usage() {
  return [
    'usage: node scripts/asset-provenance.mjs [--json] [--root <dir>] [--strict]',
    '',
    'Verifies docs/**/ *manifest*.json against the files on disk.',
    'Exit 0 when every advertised hash/byte count matches; exit 1 on a mismatch',
    'or an unreadable manifest. Missing provenance and advisories are warnings.',
  ].join('\n');
}

/** Discover manifest-family JSON under docs/ (recursively). */
function discoverManifests(root) {
  const docs = path.join(root, 'docs');
  if (!existsSync(docs) || !statSync(docs).isDirectory()) {
    throw new Error(`no docs/ directory under ${root}`);
  }
  const found = [];
  const walk = (dir) => {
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

const isPathLike = (value) =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  !/\s/.test(value.trim()) &&
  !/^https?:\/\//i.test(value.trim()) &&
  /[./]/.test(value);

function walkNode(value, pointer, visit) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => walkNode(item, `${pointer}[${index}]`, visit));
    return;
  }
  if (!value || typeof value !== 'object') return;
  visit(value, pointer);
  for (const [key, child] of Object.entries(value)) {
    walkNode(child, pointer ? `${pointer}.${key}` : key, visit);
  }
}

function normalizeRel(value) {
  return value.replaceAll('\\', '/').replace(/^\.\//, '');
}

function hashesFrom(obj, suffix = '') {
  const hashes = {};
  const prefix = suffix ? suffix[0].toLowerCase() + suffix.slice(1) : '';
  for (const alg of HASH_ALGORITHMS) {
    const field = `${prefix}${alg}`;
    const value = obj[field];
    if (typeof value === 'string' && HEX_RE[alg].test(value)) hashes[alg] = value.toLowerCase();
  }
  return hashes;
}

/**
 * Extract every file claim from one manifest, in document order.
 * Returns { observations, generatorClaims, generatorRefs }.
 */
function collectClaims(manifest, doc) {
  const observations = [];
  const generatorClaims = [];
  const generatorRefs = [];
  const unresolvedDigestFields = [];

  const pushObservation = (rawPath, pointer, hashes, bytes, extra = {}) => {
    if (Object.keys(hashes).length === 0 && bytes === null) return;
    observations.push({
      manifest,
      pointer,
      path: normalizeRel(rawPath),
      hashes,
      bytes: Number.isInteger(bytes) ? bytes : null,
      ...extra,
    });
  };

  walkNode(doc, '', (node, pointer) => {
    const at = (key) => (pointer ? `${pointer}.${key}` : key);

    // 1. Explicit record objects: { path|file|output, bytes, sha256|md5 }.
    for (const field of RECORD_PATH_FIELDS) {
      const rawPath = node[field];
      if (!isPathLike(rawPath)) continue;
      const hashes = hashesFrom(node);
      const bytes = Number.isInteger(node.bytes) ? node.bytes : null;
      pushObservation(rawPath, at(field), hashes, bytes);
    }

    // 2. Sidecar source pairs used by texture_sources entries: sourcePath + sourceSha256.
    if (isPathLike(node.sourcePath)) {
      const hashes = {};
      for (const alg of HASH_ALGORITHMS) {
        const value = node[`source${alg[0].toUpperCase()}${alg.slice(1)}`];
        if (typeof value === 'string' && HEX_RE[alg].test(value)) hashes[alg] = value.toLowerCase();
      }
      pushObservation(node.sourcePath, at('sourcePath'), hashes, Number.isInteger(node.sourceBytes) ? node.sourceBytes : null);
    }

    // 3. living-atmosphere source pairs: source + sourceMd5 (+ sourceBytes).
    if (isPathLike(node.source)) {
      const value = node.sourceMd5;
      const hashes = typeof value === 'string' && HEX_RE.md5.test(value) ? { md5: value.toLowerCase() } : {};
      pushObservation(node.source, at('source'), hashes, Number.isInteger(node.sourceBytes) ? node.sourceBytes : null);
    }

    // 4. Prefixed sibling digests and path -> digest maps
    //    (summary.glbSha256 + summary.glb, sourceArtSha256, entries[].sourceSha256, ...).
    for (const [key, value] of Object.entries(node)) {
      const match = /^(.*?)(Sha256|Sha1|Md5)$/.exec(key);
      if (!match) continue;
      const [, base, suffix] = match;
      const alg = suffix.toLowerCase();
      if (typeof value === 'string') {
        if (!HEX_RE[alg].test(value)) continue;
        const pathCandidates = [node[base], node[`${base}Path`]].filter(isPathLike);
        if (pathCandidates.length === 0) {
          unresolvedDigestFields.push({ manifest, pointer: at(key), algorithm: alg, digest: value.toLowerCase() });
          continue;
        }
        const rawPath = pathCandidates[0];
        if (GENERATOR_BASE_RE.test(base)) {
          generatorClaims.push({ manifest, pointer: at(key), path: normalizeRel(rawPath), algorithm: alg, digest: value.toLowerCase() });
          continue;
        }
        const bytesField = node[`${base}Bytes`];
        const hashes = { [alg]: value.toLowerCase() };
        pushObservation(rawPath, at(key), hashes, Number.isInteger(bytesField) ? bytesField : null);
      } else if (value && typeof value === 'object' && !Array.isArray(value)) {
        for (const [mapPath, digest] of Object.entries(value)) {
          if (isPathLike(mapPath) && typeof digest === 'string' && HEX_RE[alg].test(digest)) {
            pushObservation(mapPath, `${at(key)}[${JSON.stringify(mapPath)}]`, { [alg]: digest.toLowerCase() }, null);
          }
        }
      }
    }

    // 5. Generator references without a hash: generator, generatedBy, script, textureBuilder.
    //    (`glb.check.generator` is a tool string such as "Khronos glTF Blender I/O v5.3.43";
    //    isPathLike rejects it because it contains spaces.)
    for (const key of GENERATOR_REF_KEYS) {
      const ref = node[key];
      if (!isPathLike(ref) || !/\.(py|mjs|cjs|js|ts|sh)$/i.test(ref)) continue;
      const hasSibling = HASH_ALGORITHMS.some((alg) => {
        const label = alg[0].toUpperCase() + alg.slice(1);
        return typeof node[`${key}${label}`] === 'string' || `${key}Sha256` in node;
      });
      generatorRefs.push({ manifest, pointer: at(key), path: normalizeRel(ref), hashed: hasSibling });
    }
  });

  return { observations, generatorClaims, generatorRefs, unresolvedDigestFields };
}

function digestFile(abs, need) {
  const buffer = readFileSync(abs);
  const actual = { bytes: buffer.length };
  for (const alg of need) actual[alg] = createHash(alg).update(buffer).digest('hex');
  return actual;
}

function inspectPath(root, rel) {
  const abs = path.resolve(root, rel);
  const rootWithSep = root.endsWith(path.sep) ? root : root + path.sep;
  if (abs !== root && !abs.startsWith(rootWithSep)) return { exists: false, reason: 'path-outside-root' };
  if (!existsSync(abs)) return { exists: false, reason: 'missing-file' };
  let stat;
  try {
    stat = statSync(abs);
  } catch {
    return { exists: false, reason: 'missing-file' };
  }
  if (!stat.isFile()) return { exists: false, reason: 'not-a-file' };
  return { exists: true, abs };
}

/** Verify one expectation (digest(s) + optional bytes) against disk. */
function verifyExpectation(root, rel, hashes, bytes) {
  const inspected = inspectPath(root, rel);
  if (!inspected.exists) {
    return { ok: false, exists: false, reasons: [inspected.reason], expected: { bytes, ...hashes }, actual: null };
  }
  const need = new Set(Object.keys(hashes));
  need.add('sha256');
  const actual = digestFile(inspected.abs, need);
  const reasons = [];
  if (bytes !== null && bytes !== undefined && bytes !== actual.bytes) reasons.push('bytes');
  for (const [alg, expected] of Object.entries(hashes)) {
    if (expected.toLowerCase() !== actual[alg]) reasons.push(`${alg}`);
  }
  const expectedView = { bytes, ...hashes };
  return {
    ok: reasons.length === 0,
    exists: true,
    reasons,
    expected: expectedView,
    actual: { bytes: actual.bytes, ...(hashes.sha256 ? { sha256: actual.sha256 } : {}), ...pick(actual, Object.keys(hashes)) },
  };
}

function pick(obj, keys) {
  const out = {};
  for (const key of keys) if (key !== 'bytes' && key in obj) out[key] = obj[key];
  return out;
}

function agrees(a, b) {
  for (const alg of new Set([...Object.keys(a.hashes), ...Object.keys(b.hashes)])) {
    if (a.hashes[alg] && b.hashes[alg] && a.hashes[alg] !== b.hashes[alg]) return false;
  }
  if (a.bytes !== null && b.bytes !== null && a.bytes !== b.bytes) return false;
  return true;
}

function mergeExpectation(base, newer) {
  return {
    ...base,
    hashes: { ...base.hashes, ...newer.hashes },
    bytes: base.bytes !== null ? base.bytes : newer.bytes,
  };
}

function analyze(root, manifestPaths) {
  const mismatches = [];
  const advisories = [];
  const missing = [];
  const generators = [];
  const invalid = [];
  const unresolvedDigestFields = [];
  const perManifest = [];
  const artifactPaths = new Set();
  const knownDigests = new Set();
  let observationCount = 0;

  for (const manifest of manifestPaths) {
    let doc;
    try {
      doc = JSON.parse(readFileSync(path.join(root, manifest), 'utf8'));
    } catch (error) {
      invalid.push({ manifest, error: String(error.message || error) });
      continue;
    }

    const collected = collectClaims(manifest, doc);
    unresolvedDigestFields.push(...collected.unresolvedDigestFields);
    const manifestArtifacts = new Set();

    for (const obs of collected.observations) {
      for (const [alg, digest] of Object.entries(obs.hashes)) knownDigests.add(`${alg}:${digest}`);
    }

    // Group observations by path, preserving document order (last claim wins).
    const byPath = new Map();
    for (const obs of collected.observations) {
      observationCount += 1;
      if (!byPath.has(obs.path)) byPath.set(obs.path, []);
      byPath.get(obs.path).push(obs);
    }

    const manifestMismatches = [];
    const manifestAdvisories = [];
    const manifestMissing = [];

    for (const [rel, observations] of byPath) {
      manifestArtifacts.add(rel);
      artifactPaths.add(rel);

      let current = observations[0];
      const superseded = [];
      for (let i = 1; i < observations.length; i += 1) {
        const next = observations[i];
        if (agrees(current, next)) {
          current = mergeExpectation(current, next);
          if (next.pointer !== current.pointer && !current.pointers) current.pointers = [current.pointer];
          continue;
        }
        superseded.push(current);
        current = next;
      }

      const verdict = verifyExpectation(root, rel, current.hashes, current.bytes);
      if (!verdict.ok) {
        const item = {
          manifest,
          pointer: current.pointer,
          path: rel,
          reasons: verdict.reasons,
          expected: verdict.expected,
          actual: verdict.actual ?? null,
        };
        if (rel.startsWith('docs/screenshots/')) {
          manifestAdvisories.push({
            kind: 'screenshot-drift',
            manifest,
            pointer: current.pointer,
            path: rel,
            expected: verdict.expected,
            actual: verdict.actual ?? null,
            note: 'review-evidence screenshot: hash drift is advisory, not a forged-asset mismatch',
          });
        } else {
          manifestMismatches.push(item);
        }
      }

      for (const old of superseded) {
        const oldVerdict = verifyExpectation(root, rel, old.hashes, old.bytes);
        manifestAdvisories.push({
          kind: 'superseded-claim',
          manifest,
          pointer: old.pointer,
          path: rel,
          expected: oldVerdict.expected,
          actual: oldVerdict.actual ?? null,
          supersededBy: current.pointer,
          note: `earlier record superseded by later record at ${current.pointer}; the final record is the one verified against disk`,
        });
      }

      if (Object.keys(current.hashes).length === 0) {
        manifestMissing.push({
          kind: 'artifact-digest',
          manifest,
          pointer: current.pointer,
          path: rel,
          detail: `sizes-only claim (bytes=${current.bytes}) has no sha256/md5 digest`,
        });
      }
    }

    // Generator hash claims are verified as code provenance, not counted as artifacts.
    for (const claim of collected.generatorClaims) {
      const inspected = inspectPath(root, claim.path);
      if (!inspected.exists) {
        generators.push({ ...claim, ok: false, reason: inspected.reason });
        manifestMismatches.push({
          manifest,
          pointer: claim.pointer,
          path: claim.path,
          reasons: [inspected.reason],
          expected: { [claim.algorithm]: claim.digest },
          actual: null,
        });
        continue;
      }
      const actual = digestFile(inspected.abs, [claim.algorithm]);
      const ok = actual[claim.algorithm] === claim.digest;
      generators.push({ ...claim, ok, actual: actual[claim.algorithm] });
      if (!ok) {
        manifestMismatches.push({
          manifest,
          pointer: claim.pointer,
          path: claim.path,
          reasons: [claim.algorithm],
          expected: { [claim.algorithm]: claim.digest },
          actual: { [claim.algorithm]: actual[claim.algorithm] },
        });
      }
    }

    // Generator referenced without any hash.
    const seenUnhashed = new Set();
    for (const ref of collected.generatorRefs) {
      if (ref.hashed) continue;
      if (seenUnhashed.has(ref.path)) continue;
      seenUnhashed.add(ref.path);
      manifestMissing.push({
        kind: 'generator-sha256',
        manifest,
        pointer: ref.pointer,
        path: ref.path,
        detail: `generator ${ref.path} is named without a sha256 pin`,
      });
    }

    // Rebuild recipe (a rebuild object or a rebuildCommand anywhere).
    const text = JSON.stringify(doc);
    const hasRebuildRecipe = /"rebuild(?:Command|Step|Steps|Notes|Recipe)?"\s*:/.test(text) || /"rebuild"\s*:/.test(text);
    if (!hasRebuildRecipe) {
      manifestMissing.push({
        kind: 'rebuild-recipe',
        manifest,
        pointer: '',
        path: manifest,
        detail: 'manifest has no rebuild / rebuildCommand recipe',
      });
    }

    if (manifestArtifacts.size === 0) {
      manifestMissing.push({
        kind: 'no-artifacts',
        manifest,
        pointer: '',
        path: manifest,
        detail: 'manifest makes no file provenance claim (no hashed path records found)',
      });
    }

    missing.push(...manifestMissing);
    advisories.push(...manifestAdvisories);
    mismatches.push(...manifestMismatches);
    perManifest.push({
      path: manifest,
      artifacts: manifestArtifacts.size,
      artifactPaths: [...manifestArtifacts].sort(),
      observations: collected.observations.length,
      mismatches: manifestMismatches.length,
      advisories: manifestAdvisories.length,
      missing: manifestMissing.length,
    });
  }

  const ok = mismatches.length === 0 && invalid.length === 0;
  const unresolvedAfterLookup = unresolvedDigestFields.filter(
    (field) => !knownDigests.has(`${field.algorithm}:${field.digest}`),
  );
  return {
    ok,
    root,
    summary: {
      manifests: manifestPaths.length,
      artifacts: artifactPaths.size,
      observations: observationCount,
      mismatches: mismatches.length,
      missing: missing.length,
      advisories: advisories.length,
      generators: generators.length,
      generatorsOk: generators.filter((item) => item.ok).length,
    },
    manifests: perManifest,
    mismatches,
    missing,
    advisories,
    generators,
    invalid,
    unresolvedDigestFields: unresolvedAfterLookup,
  };
}

function compact(hashes) {
  const parts = [];
  if (hashes.bytes !== undefined && hashes.bytes !== null) parts.push(`${hashes.bytes} B`);
  for (const alg of HASH_ALGORITHMS) if (hashes[alg]) parts.push(`${alg} ${hashes[alg].slice(0, 12)}…`);
  return parts.join(' · ');
}

function printHuman(report) {
  const s = report.summary;
  console.log(`asset-provenance · ${report.root}`);
  console.log('');
  console.log(`${s.manifests} manifests · ${s.artifacts} artifacts · ${s.mismatches} mismatches`);
  console.log(
    `generator pins ${s.generatorsOk}/${s.generators} verified · ${s.missing} missing provenance (warn) · ${s.advisories} advisor${s.advisories === 1 ? 'y' : 'ies'} (non-fatal)`,
  );

  if (report.mismatches.length) {
    console.log('\nMISMATCHES (fatal — advertised provenance disagrees with disk):');
    for (const item of report.mismatches) {
      console.log(`  ✗ ${item.manifest} ${item.pointer}: ${item.path}`);
      console.log(`      expected ${compact(item.expected)}`);
      console.log(`      actual   ${item.actual ? compact(item.actual) : '(file missing)'} [${item.reasons.join(', ')}]`);
    }
  }

  console.log('\nMissing provenance (warnings — not advertised by the manifest, not failures):');
  if (!report.missing.length) console.log('  (none)');
  for (const item of report.missing) {
    const where = item.pointer ? `${item.manifest} ${item.pointer}` : item.manifest;
    console.log(`  ! ${where}: ${item.kind}${item.path ? ` — ${item.path}` : ''}`);
  }

  console.log('\nAdvisories (non-fatal, not counted as mismatches):');
  if (!report.advisories.length) console.log('  (none)');
  for (const item of report.advisories) {
    if (item.kind === 'superseded-claim') {
      console.log(
        `  ~ ${item.manifest} ${item.pointer}: superseded ${item.path} baseline — advertised ${compact(item.expected)}; disk ${item.actual ? compact(item.actual) : '(missing)'}; superseded by ${item.supersededBy}`,
      );
    } else {
      console.log(
        `  ~ ${item.manifest} ${item.pointer}: ${item.kind} — ${item.path} advertised ${compact(item.expected)}; disk ${item.actual ? compact(item.actual) : '(missing)'}`,
      );
    }
  }

  if (report.unresolvedDigestFields.length) {
    console.log(`\nNote: ${report.unresolvedDigestFields.length} digest field(s) could not be attributed to a path (e.g. summary.previewSha256).`);
  }
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`asset-provenance: ${error.message}\n${usage()}`);
    process.exit(2);
  }
  if (args.help) {
    console.log(usage());
    return;
  }

  let manifestPaths;
  try {
    manifestPaths = discoverManifests(args.root);
  } catch (error) {
    console.error(`asset-provenance: ${error.message}`);
    process.exit(2);
  }

  const report = analyze(args.root, manifestPaths);

  if (args.json) console.log(JSON.stringify(report, null, 2));
  else printHuman(report);

  if (report.invalid.length) {
    console.error(`asset-provenance: ${report.invalid.length} unreadable manifest(s):`);
    for (const item of report.invalid) console.error(`  ${item.manifest}: ${item.error}`);
  }

  if (!report.ok) process.exit(1);
  if (args.strict && (report.summary.missing > 0 || report.summary.advisories > 0)) process.exit(1);
}

main();
