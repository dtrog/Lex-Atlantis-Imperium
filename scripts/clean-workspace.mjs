#!/usr/bin/env node
/**
 * Narrow, repeatable workspace cleanup for Lex Atlantis: Imperium.
 *
 * Removes only three kinds of local noise:
 *   - .DS_Store files (skipping .git/ and node_modules/)
 *   - tests/e2e/*.log files (non-recursive)
 *   - artifacts/blender-smoke/ (recursive)
 *
 * Usage:
 *   node scripts/clean-workspace.mjs            # delete
 *   node scripts/clean-workspace.mjs --dry-run  # list only
 *
 * The workspace root is derived from this file's URL, never from process.cwd().
 */
import { existsSync, lstatSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DRY_RUN = process.argv.includes('--dry-run');
const SKIP_DIRS = new Set(['.git', 'node_modules']);

if (!existsSync(ROOT) || !existsSync(path.join(ROOT, 'package.json'))) {
  console.error(`clean-workspace: refusing to run, workspace root not found (${ROOT})`);
  process.exit(1);
}

const relative = (absolute) => path.relative(ROOT, absolute).split(path.sep).join('/') || '.';

/** Every removal target must be strictly inside the workspace root. */
function assertInsideRoot(target) {
  const resolved = path.resolve(target);
  const rel = path.relative(ROOT, resolved);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`clean-workspace: refusing to touch a path outside the workspace: ${resolved}`);
  }
  return resolved;
}

const dsStoreFiles = [];
const unreadableDirs = [];

function collectDsStore(dir) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    unreadableDirs.push(relative(dir));
    return;
  }
  for (const entry of entries) {
    const target = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Never descend into VCS internals or installed dependencies.
      if (!SKIP_DIRS.has(entry.name)) collectDsStore(target);
    } else if (entry.name === '.DS_Store') {
      dsStoreFiles.push(target);
    }
  }
}
collectDsStore(ROOT);
dsStoreFiles.sort();

const e2eDir = path.join(ROOT, 'tests', 'e2e');
const e2eLogFiles = [];
let e2eKeptFiles = 0;
if (existsSync(e2eDir)) {
  for (const entry of readdirSync(e2eDir, { withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    if (entry.name.endsWith('.log')) e2eLogFiles.push(path.join(e2eDir, entry.name));
    else e2eKeptFiles += 1;
  }
}
e2eLogFiles.sort();

const smokeDir = path.join(ROOT, 'artifacts', 'blender-smoke');
let smokeExists = false;
try {
  lstatSync(smokeDir);
  smokeExists = true;
} catch {
  smokeExists = false;
}

const total = dsStoreFiles.length + e2eLogFiles.length + (smokeExists ? 1 : 0);

console.log(`clean-workspace${DRY_RUN ? ' (dry run)' : ''} — workspace root: ${ROOT}`);

if (DRY_RUN && total > 0) {
  console.log('Candidates that would be deleted:');
  for (const file of dsStoreFiles) console.log(`  ${relative(file)}`);
  for (const file of e2eLogFiles) console.log(`  ${relative(file)}`);
  if (smokeExists) console.log(`  ${relative(smokeDir)}/ (recursive)`);
}

if (!DRY_RUN) {
  for (const file of dsStoreFiles) rmSync(assertInsideRoot(file), { force: true });
  for (const file of e2eLogFiles) rmSync(assertInsideRoot(file), { force: true });
  if (smokeExists) {
    rmSync(assertInsideRoot(smokeDir), { recursive: true, force: true });
  }
}

const verb = DRY_RUN ? 'would delete' : 'deleted';
console.log(
  `${verb}: ${dsStoreFiles.length} .DS_Store file(s), ${e2eLogFiles.length} tests/e2e/*.log file(s), ` +
    `${smokeExists ? 1 : 0} artifacts/blender-smoke director${smokeExists ? 'y' : 'ies'}.`,
);
console.log(
  `${DRY_RUN ? 'kept (dry run)' : 'kept'}: all other files untouched; ` +
    `${e2eKeptFiles} non-log file(s) in tests/e2e; .git/ and node_modules/ not scanned.`,
);
if (unreadableDirs.length > 0) {
  console.log(`could not scan: ${unreadableDirs.join(', ')}`);
}
