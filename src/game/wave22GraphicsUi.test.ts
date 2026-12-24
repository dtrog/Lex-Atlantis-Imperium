// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const read = (path: string) => readFile(new URL(`../../${path}`, import.meta.url), 'utf8');
const repoRoot = fileURLToPath(new URL('../../', import.meta.url));

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['wave 22 office crests: six distinct image files exist and officeCrests.ts paths match', async () => {
  const source = await read('src/game/officeCrests.ts');
  const paths = Array.from(source.matchAll(/['"](\/src\/assets\/images\/crests\/[^'"]+\.(?:jpg|jpeg|png|webp))['"]/g)).map(
    (match) => match[1]
  );
  // Five playable offices + the Chancery/Markus crest.
  assert.equal(paths.length, 6, 'officeCrests.ts declares six crest image paths');
  assert.equal(new Set(paths).size, 6, 'no crest path is reused');
  assert.ok(paths.some((path) => path.includes('office_crest_chancery_markus.')), 'Chancery crest path is declared');

  for (const relative of paths) {
    assert.ok(relative.startsWith('/src/assets/images/crests/'), `${relative} lives in the crests folder`);
    const absolute = `${repoRoot}${relative.slice(1)}`;
    const info = await stat(absolute).catch(() => null);
    assert.ok(info, `crest image exists on disk: ${relative}`);
    assert.ok(info!.isFile(), `${relative} is a regular file`);
    assert.ok(info!.size > 1000, `${relative} is a non-trivial image`);
  }
  const officeIds = ['eugenicist', 'chemist', 'psychiatrist', 'executioner', 'libitinarius'];
  for (const id of officeIds) {
    assert.ok(paths.includes(`/src/assets/images/crests/office_crest_${id}.jpg`), `crest declared for ${id}`);
  }
}],
  ['officeCrests.ts exports typed OFFICE_CRESTS and OFFICE_CHANCERY_CREST without touching ASSET_PATHS', async () => {
  const source = await read('src/game/officeCrests.ts');
  assert.ok(source.includes('export const OFFICE_CRESTS: Record<OfficePracticeId, string> = {'));
  assert.ok(source.includes('export const OFFICE_CHANCERY_CREST ='));
  for (const id of ['eugenicist', 'chemist', 'psychiatrist', 'executioner', 'libitinarius']) {
    assert.ok(source.includes(`${id}: '/src/assets/images/crests/office_crest_${id}.jpg',`), `typed entry for ${id}`);
  }
  const data = await read('src/game/data.ts');
  assert.equal(data.includes('office_crest_'), false, 'crests are kept out of the ASSET_PATHS catalog');
}],
];


test('wave22GraphicsUi.test.ts — 2 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'wave22GraphicsUi.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
