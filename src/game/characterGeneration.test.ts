// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { generatePersona, suggestCitizenCandidates, suggestHeirNames } from './characterGeneration';
import { HEIR_NAMES } from './data';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['generatePersona is deterministic and non-empty', () => {
  const a = generatePersona(123, 'male');
  const b = generatePersona(123, 'male');
  const c = generatePersona(999, 'female');
  assert.ok(a.persona.length > 0 && a.history.length > 0);
  assert.equal(a.persona, b.persona, 'same seed yields the same persona');
  assert.equal(a.history, b.history);
  assert.notEqual(a.persona, c.persona, 'different seeds differ');
}],
  ['suggestHeirNames is deterministic and gender-aware', () => {
  const base = createInitialCampaign(PROFILE);
  const male = suggestHeirNames(base, 'male', 3);
  const female = suggestHeirNames(base, 'female', 3);
  assert.equal(male.length, 3);
  assert.equal(female.length, 3);
  assert.deepEqual(male, suggestHeirNames(base, 'male', 3), 'suggestions are deterministic per cycle');
  assert.ok(male.every((n) => HEIR_NAMES.male.includes(n)));
  assert.ok(female.every((n) => HEIR_NAMES.female.includes(n)));
}],
  ['vetting candidates carry name, gender, stats and a backstory', () => {
  const base = createInitialCampaign(PROFILE);
  const candidates = suggestCitizenCandidates(base, 3);
  assert.equal(candidates.length, 3);
  for (const candidate of candidates) {
    assert.ok(candidate.name.length >= 3);
    assert.ok(candidate.gender === 'male' || candidate.gender === 'female');
    assert.ok(candidate.persona.length > 10);
    assert.ok(candidate.history.length > 20);
    assert.ok(candidate.ambition.length > 0);
    assert.ok(candidate.vice.length > 0);
    assert.equal(typeof candidate.stats.luck, 'number', 'candidates roll Fortune like every other stat');
    assert.ok(
      candidate.stats.luck! >= 3 && candidate.stats.luck! <= 9,
      'deterministic candidates roll Fortune in the documented 3–9 band'
    );
    for (const value of Object.values(candidate.stats)) {
      assert.ok(value >= 1 && value <= 12);
    }
  }
  assert.deepEqual(candidates, suggestCitizenCandidates(base, 3), 'deterministic per campaign');
}],
];


test('characterGeneration.test.ts — 3 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'characterGeneration.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
