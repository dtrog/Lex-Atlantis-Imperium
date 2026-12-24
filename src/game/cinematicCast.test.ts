// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = (relative: string) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8');
const components = fileURLToPath(new URL('../components', import.meta.url));

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['W2-CAST-02 — the Censor\'s Ledger reads its brand around a human cast', () => {
  const deed = source('../components/DeedCinematic3D.tsx');
  assert.match(deed, /buildArticulatedHumanoid/, 'the chamber builds real humanoid rigs');
  assert.match(deed, /data-cast="censor,accused,witness-1,witness-2"/, 'the cast is declared on the stage root');
  assert.match(deed, /const censorRig = addCast\('councillor'/, 'the Censor is a robed councillor at the lectern');
  assert.match(deed, /const accusedRig = addCast\(\s*'citizen'/, 'the accused stands inside the ring');
  assert.equal((deed.match(/\baddCast\(/g) ?? []).length, 4, 'Censor, accused and two witnesses are staged');
  assert.match(deed, /setState\('attack'/, 'the Censor drives the brand on beat II');
  assert.match(deed, /setState\('hit'/, 'the accused takes the blow on beat II');
  assert.match(deed, /addInkOutline\(scene/, 'the cast takes the Ink Stage Kit contour');
  assert.match(deed, /for \(const rig of castRigs\) rig\.dispose\(\)/, 'the cast is disposed with the chamber');
}],
  ['W2-CAST-03 — the breeding laboratory has its Magister and assistant', () => {
  const lab = source('../components/BeastBreeding3D.tsx');
  assert.match(lab, /buildArticulatedHumanoid/, 'the lab builds humanoid rigs beside the beasts');
  assert.match(lab, /data-testid="beast-breeding"/, 'the stage exposes a stable root');
  assert.match(lab, /data-cast="magister,assistant"/, 'the cast is declared on the stage root');
  assert.match(lab, /const magister = buildArticulatedHumanoid\(\{[\s\S]{0,160}archetype: 'councillor'/, 'the Magister watches from the ledger desk');
  assert.match(lab, /const assistant = buildArticulatedHumanoid\(\{[\s\S]{0,160}archetype: 'citizen'/, 'the assistant attends the other side');
  assert.match(lab, /magisterCtrl\.setState\('attack'/, 'the Magister calls the bloom and the birth');
  assert.match(lab, /assistantCtrl\.setState\('hit'/, 'the assistant flinches at the bloom');
  assert.match(lab, /magister\.dispose\(\)[\s\S]{0,40}assistant\.dispose\(\)/, 'both rigs dispose with the lab');
}],
  ['W2-CAST-01 — every 3D stage component has people, with the shared torture stage proved by its two parents', () => {
  const files = readdirSync(components).filter((file) => file.endsWith('3D.tsx')).sort();
  assert.ok(files.length >= 15, `expected the full 3D stage family, found ${files.length}`);
  const castless = files.filter((file) => !source(`../components/${file}`).includes('buildArticulatedHumanoid'));
  assert.deepEqual(
    castless,
    ['TortureStage3D.tsx'],
    'TortureStage3D is the shared prop/rig builder, not a stage of its own; every other 3D stage must build humanoids',
  );
  const shared = source('../components/TortureStage3D.tsx');
  assert.match(shared, /staging realism for the stylized low-poly rigs/, 'the shared stage documents its low-poly human cast');
  for (const parent of ['TortureDungeon3D.tsx', 'Interrogation3D.tsx']) {
    const stage = source(`../components/${parent}`);
    assert.match(stage, /buildArticulatedHumanoid/, `${parent} supplies the prisoners/examiner to TortureStage3D`);
    assert.match(stage, /TortureStage3D|buildTortureStage/, `${parent} reuses the shared torture stage`);
  }
}],
];



test('cinematicCast.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'cinematicCast.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
