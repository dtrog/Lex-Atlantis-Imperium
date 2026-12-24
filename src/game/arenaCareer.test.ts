// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Acceptance for arena memory (Wave 3 §2): the title ladder, the newest-first
 * bout ledger slice and the next-milestone copy.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ARENA_TITLES,
  arenaTitle,
  nextArenaMilestone,
  recentBouts,
} from './arenaCareer';
import type { ArenaBoutRecord, ArenaRecord } from './types';

function record(overrides: Partial<ArenaRecord> = {}): ArenaRecord {
  return {
    tournamentsHeld: 1,
    tournamentsWon: 0,
    spectacleHigh: 40,
    crowdFervor: 30,
    demandsFulfilled: 0,
    demandsFailed: 0,
    humiliations: 0,
    streak: 0,
    crowdBoredom: 0,
    arenaFame: 0,
    lastBouts: [],
    ...overrides,
  };
}

function bout(overrides: Partial<ArenaBoutRecord> = {}): ArenaBoutRecord {
  return {
    cycle: 5,
    label: 'gladiator_games',
    victory: true,
    spectacle: 70,
    grade: 'good',
    purse: 230,
    crowdDemandMet: true,
    ...overrides,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the title ladder is the documented five-rung order', () => {
  assert.deepEqual(
    ARENA_TITLES.map((row) => row.title),
    ['Sand-Rookie', "Crowd's Darling", 'Champion of the Sands', 'Pride of the Amphitheatre', 'Legend of Atlantis']
  );
  assert.deepEqual(
    ARENA_TITLES.map((row) => [row.minFame, row.minWins]),
    [
      [0, 0],
      [20, 3],
      [40, 0],
      [65, 0],
      [85, 10],
    ]
  );
}],
  ['arenaTitle walks the ladder boundary by boundary (fame wins the highest rung)', () => {
  // Sand-Rookie: below every threshold.
  assert.equal(arenaTitle(record({ arenaFame: 19, tournamentsWon: 2, streak: 2 })), 'Sand-Rookie');
  assert.equal(arenaTitle(record({ arenaFame: 0, tournamentsWon: 0 })), 'Sand-Rookie');

  // Crowd's Darling: fame 20 OR 3 wins.
  assert.equal(arenaTitle(record({ arenaFame: 20, tournamentsWon: 0 })), "Crowd's Darling");
  assert.equal(arenaTitle(record({ arenaFame: 0, tournamentsWon: 3 })), "Crowd's Darling");

  // Champion of the Sands: fame 40 OR a three-bout streak.
  assert.equal(arenaTitle(record({ arenaFame: 40, tournamentsWon: 0 })), 'Champion of the Sands');
  assert.equal(
    arenaTitle(record({ arenaFame: 0, tournamentsWon: 0, streak: 3 })),
    'Champion of the Sands'
  );

  // Pride of the Amphitheatre: fame 65 (64 is still the Champion rung).
  assert.equal(arenaTitle(record({ arenaFame: 64, tournamentsWon: 0 })), 'Champion of the Sands');
  assert.equal(arenaTitle(record({ arenaFame: 65, tournamentsWon: 0 })), 'Pride of the Amphitheatre');

  // Legend of Atlantis: fame 85 AND 10 wins.
  assert.equal(arenaTitle(record({ arenaFame: 85, tournamentsWon: 9 })), 'Pride of the Amphitheatre');
  assert.equal(arenaTitle(record({ arenaFame: 85, tournamentsWon: 10 })), 'Legend of Atlantis');
  assert.equal(arenaTitle(record({ arenaFame: 100, tournamentsWon: 15 })), 'Legend of Atlantis');

  // A streak cannot leapfrog the AND-rung.
  assert.equal(
    arenaTitle(record({ arenaFame: 85, tournamentsWon: 9, streak: 8 })),
    'Pride of the Amphitheatre'
  );
}],
  ['arenaTitle is null/legacy/NaN safe and deterministic', () => {
  assert.equal(arenaTitle(null), 'Sand-Rookie');
  assert.equal(arenaTitle(undefined), 'Sand-Rookie');
  assert.equal(arenaTitle({} as ArenaRecord), 'Sand-Rookie');

  const legacy: ArenaRecord = {
    tournamentsHeld: 4,
    tournamentsWon: 6,
    spectacleHigh: 66,
    crowdFervor: 51,
  };
  assert.equal(arenaTitle(legacy), "Crowd's Darling");

  const corrupt = record({
    arenaFame: Number.NaN,
    tournamentsWon: Number.POSITIVE_INFINITY,
    streak: Number.NaN,
  } as ArenaRecord);
  assert.equal(arenaTitle(corrupt), 'Sand-Rookie');
  assert.equal(arenaTitle(corrupt), arenaTitle(corrupt));
}],
  ['recentBouts returns the newest slice, capped at the six the record keeps', () => {
  const eight = Array.from({ length: 8 }, (_, index) => bout({ cycle: 8 - index }));
  const stored = record({ lastBouts: eight });

  assert.deepEqual(
    recentBouts(stored).map((row) => row.cycle),
    [8, 7, 6],
    'the default slice is the last three'
  );
  assert.deepEqual(
    recentBouts(stored, 6).map((row) => row.cycle),
    [8, 7, 6, 5, 4, 3],
    'limit six is the ledger cap'
  );
  assert.deepEqual(recentBouts(stored, 100).map((row) => row.cycle), [8, 7, 6, 5, 4, 3]);
  assert.deepEqual(recentBouts(stored, 0), []);
  assert.deepEqual(recentBouts(stored, -4), []);
  assert.equal(recentBouts(stored, Number.NaN).length, 3, 'a corrupt limit falls back to three');

  // Legacy/absent ledgers read as empty; corrupt rows are dropped, not thrown.
  assert.deepEqual(recentBouts(record()), []);
  assert.deepEqual(recentBouts(null), []);
  assert.deepEqual(recentBouts(undefined), []);
  assert.deepEqual(
    recentBouts(record({ lastBouts: [bout({ cycle: 3 }), null, { cycle: 2 }] as unknown as ArenaBoutRecord[] })),
    [bout({ cycle: 3 })]
  );
}],
  ['nextArenaMilestone names the next rung and goes null at the top', () => {
  assert.equal(
    nextArenaMilestone(record({ arenaFame: 0, tournamentsWon: 0 })),
    "Next: Crowd's Darling — 20 arena fame or 3 wins."
  );
  assert.equal(
    nextArenaMilestone(record({ arenaFame: 20, tournamentsWon: 0 })),
    'Next: Champion of the Sands — 40 arena fame or a 3-bout streak.'
  );
  assert.equal(
    nextArenaMilestone(record({ arenaFame: 40, tournamentsWon: 0 })),
    'Next: Pride of the Amphitheatre — 65 arena fame.'
  );
  assert.equal(
    nextArenaMilestone(record({ arenaFame: 65, tournamentsWon: 0 })),
    'Next: Legend of Atlantis — 85 arena fame and 10 wins.'
  );
  assert.equal(nextArenaMilestone(record({ arenaFame: 85, tournamentsWon: 10 })), null);
  assert.equal(nextArenaMilestone(null), "Next: Crowd's Darling — 20 arena fame or 3 wins.");

  // Deterministic and stable across repeated reads.
  const legacy = record({ arenaFame: 20, tournamentsWon: 3 });
  assert.equal(nextArenaMilestone(legacy), nextArenaMilestone(legacy));
}],
];





test('arenaCareer.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaCareer.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
