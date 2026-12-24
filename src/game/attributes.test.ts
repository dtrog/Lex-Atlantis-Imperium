// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COURTSHIP_MIN_CHARISMA,
  COURTSHIP_MIN_INTELLECT,
  FRIENDSHIP_MIN_CHARISMA,
  FRIENDSHIP_MIN_INTELLECT,
  IMPERATOR_MIN_CHARISMA,
  LUCK_BIAS_CAP,
  LUCK_NEUTRAL,
  MIGHT_WEAK_THRESHOLD,
  OFFICE_MIN_INTELLECT,
  POLITICAL_MIN_CHARISMA,
  courtshipGate,
  favourRoll,
  friendshipGate,
  luckBias,
  luckOf,
  officeAttributeShortfalls,
  statValue,
  weaknessExposure,
} from './attributes';

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['statValue and luckOf fall back safely on partial or non-finite records', () => {
  assert.equal(statValue(undefined, 'might'), 6);
  assert.equal(statValue({ might: Number.NaN }, 'might', 5), 5);
  assert.equal(statValue({ might: 11 }, 'might'), 11);
  assert.equal(luckOf(undefined), LUCK_NEUTRAL);
  assert.equal(luckOf({ might: 9 }), LUCK_NEUTRAL);
  assert.equal(luckOf({ luck: 10 }), 10);
}],
  ['luckBias scales linearly from neutral 6 and clamps at +/- 0.10', () => {
  assert.equal(luckBias(undefined), 0);
  assert.equal(luckBias({ luck: LUCK_NEUTRAL }), 0);
  assert.ok(Math.abs(luckBias({ luck: 8 }) - 0.05) < 1e-9);
  assert.ok(Math.abs(luckBias({ luck: 4 }) + 0.05) < 1e-9);
  assert.equal(luckBias({ luck: 12 }), LUCK_BIAS_CAP);
  assert.equal(luckBias({ luck: 1 }), -LUCK_BIAS_CAP);
}],
  ['favourRoll tilts rolls toward the favoured side and clamps to [0, 1)', () => {
  assert.equal(favourRoll(0.5, 0, true), 0.5);
  assert.equal(favourRoll(0.5, 0, false), 0.5);
  assert.ok(Math.abs(favourRoll(0.5, 0.05, true) - 0.45) < 1e-9);
  assert.ok(Math.abs(favourRoll(0.5, 0.05, false) - 0.55) < 1e-9);
  assert.equal(favourRoll(0.02, 0.1, true), 0);
  assert.equal(favourRoll(0.98, 0.1, false), 0.999999);
}],
  ['courtshipGate and friendshipGate enforce Intellect and Charisma floors', () => {
  const lowInt = courtshipGate({ intellect: COURTSHIP_MIN_INTELLECT - 1, charisma: 9 }, 'Livia', 'Valerius');
  assert.equal(lowInt.allowed, false);
  assert.match(lowInt.reason, /Intellect/);

  const lowCha = courtshipGate({ intellect: 8, charisma: COURTSHIP_MIN_CHARISMA - 1 }, 'Livia', 'Valerius');
  assert.equal(lowCha.allowed, false);
  assert.match(lowCha.reason, /Charisma/);

  assert.equal(
    courtshipGate({ intellect: COURTSHIP_MIN_INTELLECT, charisma: COURTSHIP_MIN_CHARISMA }, 'Livia', 'Valerius').allowed,
    true
  );

  assert.equal(friendshipGate({ intellect: FRIENDSHIP_MIN_INTELLECT - 1, charisma: 9 }, 'Cassian').allowed, false);
  assert.equal(friendshipGate({ intellect: 8, charisma: FRIENDSHIP_MIN_CHARISMA - 1 }, 'Cassian').allowed, false);
  assert.equal(
    friendshipGate({ intellect: FRIENDSHIP_MIN_INTELLECT, charisma: FRIENDSHIP_MIN_CHARISMA }, 'Cassian').allowed,
    true
  );
}],
  ['officeAttributeShortfalls checks rank-3+ Intellect, Political Charisma, and Imperator Charisma', () => {
  assert.deepEqual(officeAttributeShortfalls('civis', 2, { intellect: 3, charisma: 3 }), []);

  const lowIntRank3 = officeAttributeShortfalls('scientist', 3, {
    intellect: OFFICE_MIN_INTELLECT - 1,
    charisma: 8,
  });
  assert.equal(lowIntRank3.length, 1);
  assert.match(lowIntRank3[0], /Intellect/);

  const lowChaPol = officeAttributeShortfalls('diplomat', 4, {
    intellect: 7,
    charisma: POLITICAL_MIN_CHARISMA - 1,
  });
  assert.equal(lowChaPol.length, 1);
  assert.match(lowChaPol[0], /Political office/);

  const lowImperator = officeAttributeShortfalls('imperator', 8, {
    intellect: 8,
    charisma: IMPERATOR_MIN_CHARISMA - 1,
  });
  assert.equal(lowImperator.length, 1);
  assert.match(lowImperator[0], /throne requires Charisma/);

  assert.deepEqual(
    officeAttributeShortfalls('imperator', 8, { intellect: 8, charisma: IMPERATOR_MIN_CHARISMA }),
    []
  );
}],
  ['weaknessExposure is zero at or above Might 5 and +0.1 per point below', () => {
  assert.equal(weaknessExposure({ might: MIGHT_WEAK_THRESHOLD }), 0);
  assert.equal(weaknessExposure({ might: 9 }), 0);
  assert.ok(Math.abs(weaknessExposure({ might: 4 }) - 0.1) < 1e-9);
  assert.ok(Math.abs(weaknessExposure({ might: 3 }) - 0.2) < 1e-9);
}],
];






test('attributes.test.ts — 6 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'attributes.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
