import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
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
  assert.ok(docPaths.length >= 14, `expected at least 14 consolidated docs, found ${docPaths.length}`);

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

/** Every codex document embeds at least 2 unique verified artwork plates and zero broken local image links. */
test('every documentation file has verified artwork plates with zero broken local paths or duplicates', () => {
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
    const seenInDoc = new Set<string>();
    for (const m of matches) {
      const rawUrl = m[1].trim();
      if (/^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('data:')) continue;
      const resolved = resolve(dirname(fullPath), rawUrl);
      assert.ok(
        existsSync(resolved),
        `${rel} references missing image "${rawUrl}" (resolved: ${resolved})`
      );
      assert.ok(
        !seenInDoc.has(resolved),
        `${rel} embeds duplicate artwork plate "${rawUrl}"`
      );
      seenInDoc.add(resolved);
    }
  }
});

/** Every image asset in src/assets/images/ is non-empty and catalogued in docs/artwork-gallery.md. */
test('every artwork asset in src/assets/images/ is non-empty and embedded in docs/artwork-gallery.md', () => {
  const root = process.cwd();
  const imgDir = join(root, 'src/assets/images');
  const gallery = readFileSync(join(root, 'docs/artwork-gallery.md'), 'utf8');
  const assets = readdirSync(imgDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
  assert.ok(assets.length > 0, 'expected image assets in src/assets/images/');

  for (const file of assets) {
    const fullPath = join(imgDir, file);
    assert.ok(statSync(fullPath).size > 0, `artwork file ${file} is empty`);
    assert.ok(
      gallery.includes(`src/assets/images/${file}`),
      `artwork asset src/assets/images/${file} is missing from docs/artwork-gallery.md`
    );
  }
});

/** Single upfront satire framing in DOCUMENTATION.md; zero repeated disclaimers or self-links inside docs/. */
test('docs/ files stay in Markus Vellus voice with zero repeated disclaimers or self-links', () => {
  const root = process.cwd();
  const master = readFileSync(join(root, 'DOCUMENTATION.md'), 'utf8');
  assert.ok(
    /satire/i.test(master) && /human and ai/i.test(master),
    'DOCUMENTATION.md must state the upfront satire & human/AI collaboration premise once'
  );

  const forbiddenBoilerplate = [
    'In-game imperial doctrine.',
    'Content warning.',
    'OFFICIAL PROPAGANDA DESIGNATION (SATIRICAL',
    'fictional regime satire',
    'Fictional totalitarian satire',
    'Fictional satirical regime doctrine',
  ];

  const guideFiles = readdirSync(join(root, 'docs')).filter((f) => f.endsWith('.md'));
  for (const file of guideFiles) {
    const body = readFileSync(join(root, 'docs', file), 'utf8');
    for (const phrase of forbiddenBoilerplate) {
      assert.ok(!body.includes(phrase), `docs/${file} still contains repeated disclaimer "${phrase}"`);
    }
    const seeAlsoLines = body.split('\n').filter((l) => /^-\s*See also:|^\s*See also:/i.test(l));
    for (const line of seeAlsoLines) {
      assert.ok(!line.includes(file), `docs/${file} has a self-link in See also: ${line}`);
    }
  }
});
