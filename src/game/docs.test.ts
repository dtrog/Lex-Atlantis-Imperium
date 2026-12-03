import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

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
