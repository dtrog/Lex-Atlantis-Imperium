import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';

function getAllDocPaths(root: string): string[] {
  const docsDir = join(root, 'docs');
  const guideFiles = readdirSync(docsDir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => join(docsDir, f));
  return [join(root, 'DOCUMENTATION.md'), join(root, 'README.md'), ...guideFiles];
}

/** Every docs/*.md file must be listed in DOCUMENTATION.md's completeness table. */
test('DOCUMENTATION.md completeness table lists every guide in docs/', () => {
  const root = process.cwd();
  const docsDir = join(root, 'docs');
  const masterPath = join(root, 'DOCUMENTATION.md');
  assert.ok(existsSync(docsDir) && existsSync(masterPath), 'run from the repo root');

  const master = readFileSync(masterPath, 'utf8');
  const guideFiles = readdirSync(docsDir).filter((f) => f.endsWith('.md'));

  for (const file of guideFiles) {
    const ref = `docs/${file}`;
    assert.ok(
      master.includes(ref),
      `${ref} is missing from DOCUMENTATION.md's completeness table`
    );
  }
});

/** No docs/*.md reference in DOCUMENTATION.md may point at a file that doesn't exist. */
test('DOCUMENTATION.md references only existing guide files', () => {
  const root = process.cwd();
  const master = readFileSync(join(root, 'DOCUMENTATION.md'), 'utf8');
  const refs = master.match(/docs\/[a-z0-9-]+\.md/g) ?? [];
  for (const ref of refs) {
    assert.ok(existsSync(join(root, ref)), `${ref} is referenced but does not exist`);
  }
});

/** Every codex document carries the uniform Imperial Codex header and Markus Vellus archival voice. */
test('all consolidated documentation files follow the uniform Lex Atlantis Codex format', () => {
  const root = process.cwd();
  const docPaths = getAllDocPaths(root);
  assert.ok(docPaths.length >= 15, `expected at least 15 consolidated docs, found ${docPaths.length}`);

  for (const fullPath of docPaths) {
    const body = readFileSync(fullPath, 'utf8');
    const rel = fullPath.slice(root.length + 1);
    const lines = body.trim().split('\n').length;
    assert.ok(body.includes('**Codex Classification:**'), `${rel} is missing **Codex Classification:** header`);
    assert.ok(body.includes('**Principium:**'), `${rel} is missing **Principium:** epigraph`);
    assert.ok(body.includes('Markus Vellus'), `${rel} is missing Markus Vellus doctrinal annotation`);
    assert.ok(lines >= 60, `${rel} is too short (${lines} lines); expected extensive codex >= 60 lines`);

    // Ensure no internal cross-link points to a removed/missing docs/*.md file
    const docRefs = body.match(/docs\/[a-z0-9-]+\.md/g) ?? [];
    for (const ref of docRefs) {
      assert.ok(existsSync(join(root, ref)), `${rel} links to missing doc "${ref}"`);
    }
  }
});

/** Every codex document embeds at least 2 verified artwork plates and zero broken local image links. */
test('every documentation file has verified artwork plates with zero broken local paths', () => {
  const root = process.cwd();
  const docPaths = getAllDocPaths(root);
  const imgRegex = /!\[[^\]]*\]\(([^)]+)\)/g;

  for (const fullPath of docPaths) {
    const body = readFileSync(fullPath, 'utf8');
    const rel = fullPath.slice(root.length + 1);
    const matches = Array.from(body.matchAll(imgRegex));
    assert.ok(
      matches.length >= 2,
      `${rel} has only ${matches.length} artwork plate(s); expected at least 2`
    );
    for (const m of matches) {
      const rawUrl = m[1].trim();
      if (/^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('data:')) continue;
      const resolved = resolve(dirname(fullPath), rawUrl);
      assert.ok(
        existsSync(resolved),
        `${rel} references missing image "${rawUrl}" (resolved: ${resolved})`
      );
    }
  }
});
