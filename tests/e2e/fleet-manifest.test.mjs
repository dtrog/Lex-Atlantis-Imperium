#!/usr/bin/env node
/**
 * Fleet-manifest honesty self-test (Wave 116 Lane E) — no browser, ~instant.
 *
 * Wave 115 found tests/e2e holding 75 .mjs files while fleet-manifest.json and
 * the README both claimed 71 (and 57 focused proofs). That drift was silent:
 * nothing compared the directory listing with the manifest. This node:test
 * file does exactly that and fails with the concrete mismatch:
 *
 *   node --test tests/e2e/fleet-manifest.test.mjs
 *
 * Three sources of truth are checked against each other:
 *   1. the .mjs files actually on disk in tests/e2e/
 *   2. fleet-manifest.json (entries + counts + registeredTestsBySuite)
 *   3. README.md's fleet inventory line, focused heading and group lists
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(await readFile(path.join(HERE, 'fleet-manifest.json'), 'utf8'));
const readme = await readFile(path.join(HERE, 'README.md'), 'utf8');
const disk = (await readdir(HERE)).filter((f) => f.endsWith('.mjs')).sort();
const listed = manifest.entries.map((e) => e.file);
const KIND_TO_COUNT = { focused: 'focused', harness: 'harness', suite: 'suites', manifest: 'manifest', selftest: 'selftest' };
const focusedByGroup = (entries) => {
  const out = {};
  for (const e of entries.filter((x) => x.kind === 'focused')) out[e.group] = (out[e.group] || 0) + 1;
  return out;
};

test('every tests/e2e/*.mjs on disk is registered in fleet-manifest.json (no drift either way, no duplicates)', () => {
  const onDisk = new Set(disk);
  const inManifest = new Set(listed);
  const unregistered = disk.filter((f) => !inManifest.has(f));
  const missingFromDisk = [...inManifest].filter((f) => !onDisk.has(f)).sort();
  assert.deepEqual(unregistered, [], 'on disk but missing from fleet-manifest.json: ' + unregistered.join(', '));
  assert.deepEqual(missingFromDisk, [], 'listed in fleet-manifest.json but not on disk: ' + missingFromDisk.join(', '));
  assert.equal(inManifest.size, listed.length, 'duplicate file entries in fleet-manifest.json');
});

test('manifest counts agree with the entries and with registeredTestsBySuite', () => {
  const counts = manifest.counts;
  assert.equal(counts.total, manifest.entries.length, 'counts.total vs entries.length');
  for (const [kind, key] of Object.entries(KIND_TO_COUNT)) {
    const actual = manifest.entries.filter((e) => e.kind === kind).length;
    assert.equal(counts[key], actual, 'counts.' + key + ' vs ' + kind + ' entries');
  }
  const unknownKinds = [...new Set(manifest.entries.map((e) => e.kind))].filter((k) => !(k in KIND_TO_COUNT));
  assert.deepEqual(unknownKinds, [], 'unknown manifest kinds: ' + unknownKinds.join(', '));
  assert.equal(counts.total, counts.focused + counts.harness + counts.suites + counts.manifest + counts.selftest, 'counts.total vs sum of kind counts');

  const suites = manifest.entries.filter((e) => e.kind === 'suite');
  const suiteTests = suites.reduce((n, e) => n + (Number(e.tests) || 0), 0);
  assert.equal(counts.registeredTests, suiteTests, 'counts.registeredTests vs sum of suite tests');
  assert.equal(Object.values(manifest.registeredTestsBySuite).reduce((a, b) => a + b, 0), suiteTests, 'registeredTestsBySuite sum vs suite tests');
  assert.deepEqual(Object.keys(manifest.registeredTestsBySuite).sort(), suites.map((e) => e.file).sort(), 'registeredTestsBySuite keys vs suite entries');
  for (const e of suites) {
    assert.ok(e.registeredBy, 'suite ' + e.file + ' has no registeredBy');
    assert.ok(Number.isInteger(e.tier), 'suite ' + e.file + ' has no numeric tier');
    assert.equal(manifest.registeredTestsBySuite[e.file], e.tests, 'registeredTestsBySuite[' + e.file + '] vs entry.tests');
  }
  for (const e of manifest.entries) {
    if (e.kind === 'focused') assert.ok(e.group, 'focused ' + e.file + ' has no group');
    if (e.kind === 'harness') assert.ok(e.purpose, 'harness ' + e.file + ' has no purpose');
  }
});

test('README inventory line, focused heading and group lists agree with the manifest', () => {
  const flat = readme.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ');
  const inv = flat.match(/(\d+) `\.mjs` files — (\d+) registered suites, (\d+) harness modules, (\d+) smoke manifest, (\d+) self-tests?, (\d+) focused standalone proofs/);
  assert.ok(inv, 'README fleet inventory paragraph not found or no longer matches the expected wording');
  assert.equal(Number(inv[1]), manifest.counts.total, 'README total .mjs files');
  assert.equal(Number(inv[2]), manifest.counts.suites, 'README registered suites');
  assert.equal(Number(inv[3]), manifest.counts.harness, 'README harness modules');
  assert.equal(Number(inv[4]), manifest.counts.manifest, 'README smoke manifest');
  assert.equal(Number(inv[5]), manifest.counts.selftest, 'README self-tests');
  assert.equal(Number(inv[6]), manifest.counts.focused, 'README focused standalone proofs');

  const head = readme.match(/^## Focused standalone proofs \((\d+)\)/m);
  assert.ok(head, 'README focused heading not found');
  assert.equal(Number(head[1]), manifest.counts.focused, 'README focused heading count');

  const section = readme.slice(readme.indexOf('## Focused standalone proofs'));
  const nextHeading = section.indexOf('\n## ', 10);
  const body = nextHeading > 0 ? section.slice(0, nextHeading) : section;
  const bullets = [...body.matchAll(/^- \*\*(.+?) \((\d+)\):\*\*([\s\S]*?)(?=^- \*\*|^$)/gm)];
  assert.equal(bullets.length, 3, 'expected the three focused group bullets, found ' + bullets.length);
  const readmeGroups = {};
  const readmeNames = [];
  for (const b of bullets) {
    const title = b[1];
    const stated = Number(b[2]);
    const names = [...b[3].matchAll(/`([^`]+)`/g)].map((m) => m[1].endsWith('.mjs') ? m[1] : m[1] + '.mjs');
    assert.equal(names.length, stated, 'README group "' + title + '" says ' + stated + ' but lists ' + names.length + ' scripts');
    const gid = /Arena/i.test(title) ? 'arena-theatre' : /Civic|Domus/i.test(title) ? 'civic-domus-dark-verbs' : /World3D/i.test(title) ? 'world3d-art-perf' : null;
    assert.ok(gid, 'README focused group "' + title + '" has no manifest group mapping');
    readmeGroups[gid] = (readmeGroups[gid] || 0) + stated;
    readmeNames.push(...names);
  }
  assert.deepEqual(readmeGroups, focusedByGroup(manifest.entries), 'README group counts vs manifest focused groups');
  assert.equal(new Set(readmeNames).size, readmeNames.length, 'a focused proof is listed twice in README.md');
  assert.deepEqual(readmeNames.sort(), manifest.entries.filter((e) => e.kind === 'focused').map((e) => e.file).sort(), 'README focused names vs manifest focused entries');

  for (const e of manifest.entries.filter((x) => x.kind !== 'focused')) {
    assert.ok(readme.includes(e.file), 'README.md never names ' + e.file);
  }
});
