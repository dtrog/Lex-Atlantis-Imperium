// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { skeletalDesiredHeightForRace, skeletalModelForRaceEntrant } from '../components/RaceTrack3D';
import type { RaceEntrant } from './types';

const entrant = (over: Partial<RaceEntrant>): RaceEntrant => ({
  key: 'k', id: 'i', name: 'Runner', kind: 'beast', speed: 50, stamina: 50, comedy: 10,
  humiliation: 10, fatness: 10, hunger: 10, spectacleTags: [], model: 'beast', entrantNote: '', ...over,
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['Ludi Cursus entrants map onto the correct rigged cast archetypes', () => {
  assert.equal(skeletalModelForRaceEntrant(entrant({})), 'hound');
  assert.equal(skeletalModelForRaceEntrant(entrant({ colors: { furColor: 1, bardingColor: 2, eyeColor: 3, hasHorns: true } })), 'lion');
  assert.equal(skeletalModelForRaceEntrant(entrant({ colors: { furColor: 1, bardingColor: 2, eyeColor: 3, scale: 1.25 } })), 'lion');
  assert.equal(skeletalModelForRaceEntrant(entrant({ kind: 'hybrid' })), 'lion');
  assert.equal(skeletalModelForRaceEntrant(entrant({ kind: 'slave', model: 'humanoid' })), 'executioner');
  assert.equal(skeletalModelForRaceEntrant(entrant({ kind: 'spouse', model: 'humanoid' })), 'vanguard');
  assert.equal(skeletalModelForRaceEntrant(entrant({ kind: 'child', model: 'humanoid' })), 'heir_male');
  assert.equal(
    skeletalModelForRaceEntrant(entrant({ kind: 'child', model: 'humanoid', id: 'heir_ariadne' }), { heir_ariadne: 'female' }),
    'heir_female',
    'a daughter racer uses the bespoke heir_female skin',
  );
  assert.equal(
    skeletalModelForRaceEntrant(entrant({ kind: 'child', model: 'humanoid', id: 'heir_draco' }), { heir_draco: 'male' }),
    'heir_male',
    'a son racer uses the bespoke heir_male skin',
  );
  assert.equal(skeletalModelForRaceEntrant(entrant({ kind: 'slave', model: 'humanoid' })), 'executioner');
}],
  ['race skeletal height follows the actual rig scale', () => {
  assert.equal(skeletalDesiredHeightForRace('lion', 1), 2.03);
  assert.equal(skeletalDesiredHeightForRace('hound', 0.8), 1.36);
  assert.equal(skeletalDesiredHeightForRace('executioner', 1.1), 2.035);
  assert.ok(Math.abs(skeletalDesiredHeightForRace('vanguard', 0.75) - 1.3875) < 1e-12);
  assert.equal(skeletalDesiredHeightForRace('heir_female', 1), 1.85);
  assert.equal(skeletalDesiredHeightForRace('heir_male', 1), 1.85);
}],
  ['race track wires real skinned animators and race diagnostics', () => {
  const source = readFileSync(new URL('../components/RaceTrack3D.tsx', import.meta.url), 'utf8');
  assert.match(source, /highResCast\.updateAnimations\(stepDt, reducedMotion\)/);
  for (const attr of ['highres-eligible', 'highres-applied', 'highres-models', 'highres-loaded', 'skeletal-meshes', 'skeletal-animators', 'skeletal-bones', 'skeletal-moving', 'skeletal-motion', 'skeletal-states']) {
    assert.ok(source.includes("'data-race-" + attr + "'"), 'missing race diagnostic ' + attr);
  }
  assert.ok(source.includes('heirGendersRef'), 'child racers join the dynasty heir gender lookup');
  assert.ok(source.includes('skeletalModelForRaceEntrant(entrant, heirGendersRef.current)'));
  assert.ok(source.includes('highResCast.preload()'));
  assert.ok(source.includes('highResCast.pruneAnimators'));
  assert.ok(source.includes('highResCast.dispose()'));
}],
];



test('raceSkeletal.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'raceSkeletal.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
