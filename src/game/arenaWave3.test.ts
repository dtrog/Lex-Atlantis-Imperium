// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 3 schema coverage: the live crowd demand on the combat state and the
 * six-bout arena ledger on the arena record. These tests exercise only the
 * schema/normalizer layer — demand generation, settlement and the career title
 * ladder are tested where they live.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeArenaRecord } from './arenaCircuitEngine';
import { createCombatEncounter } from './combatEngine';
import { isValidCombatState } from './saveSystem';
import { createInitialCampaign } from './strategyEngine';
import type {
  ArenaBoutRecord,
  ArenaRecord,
  CombatOutcome,
  CombatState,
  CrowdDemand,
  CrowdDemandKind,
} from './types';

const PROFILE = {
  name: 'Lucia Vex',
  gender: 'female' as const,
  roleId: 'tactician' as const,
  companionId: 'sentinel' as const,
  sigilId: 'trident' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

/** One valid ledger row; `overrides` lets a case corrupt a single field. */
function bout(overrides: Partial<ArenaBoutRecord> = {}): ArenaBoutRecord {
  return {
    cycle: 5,
    label: 'gladiator_games',
    victory: true,
    spectacle: 70,
    grade: 'magnificent',
    purse: 220,
    crowdDemandMet: true,
    ...overrides,
  };
}

/** A legacy record: every Wave 1/2 counter, no ledger. */
function legacyRecord(overrides: Partial<ArenaRecord> = {}): ArenaRecord {
  return {
    tournamentsHeld: 4,
    tournamentsWon: 3,
    spectacleHigh: 64,
    crowdFervor: 42,
    demandsFulfilled: 1,
    demandsFailed: 0,
    humiliations: 2,
    streak: 2,
    crowdBoredom: 12,
    arenaFame: 33,
    ...overrides,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['normalizeArenaRecord backfills lastBouts for legacy and absent records', () => {
  assert.deepEqual(normalizeArenaRecord(undefined).lastBouts, []);
  assert.deepEqual(normalizeArenaRecord(null).lastBouts, []);
  assert.deepEqual(normalizeArenaRecord({} as ArenaRecord).lastBouts, []);

  // A legacy save keeps every counter and gains an empty ledger.
  const normalized = normalizeArenaRecord(legacyRecord());
  assert.deepEqual(normalized.lastBouts, []);
  assert.equal(normalized.tournamentsHeld, 4);
  assert.equal(normalized.tournamentsWon, 3);
  assert.equal(normalized.arenaFame, 33);
  assert.equal(normalized.crowdBoredom, 12);

  // Corrupt ledgers of the wrong type read as empty rather than throwing.
  for (const junk of [null, 7, 'bouts', { 0: bout() }, true]) {
    assert.deepEqual(
      normalizeArenaRecord({ ...legacyRecord(), lastBouts: junk } as unknown as ArenaRecord).lastBouts,
      []
    );
  }
}],
  ['normalizeArenaRecord sanitizes corrupt ledger rows and drops the unusable ones', () => {
  const raw = [
    bout(), // 0 keeps every value
    null,
    'gladiator_games',
    42,
    true,
    [], // not a plain object
    bout({ cycle: -1 }), // negative
    bout({ cycle: Number.NaN }),
    bout({ cycle: Number.POSITIVE_INFINITY }),
    { ...bout(), cycle: '5' }, // wrong type
    { ...bout(), label: 7 },
    { ...bout(), label: '' },
    { ...bout(), victory: 'yes' as unknown as boolean },
    { ...bout(), spectacle: Number.NaN },
    bout({ spectacle: 150 }), // clamped up
    bout({ spectacle: -20 }), // clamped down
    bout({ grade: 'bogus' as unknown as ArenaBoutRecord['grade'] }),
    { ...bout(), grade: 7 },
    { ...bout(), grade: undefined },
    bout({ grade: null }), // null is legal
    bout({ purse: -1 }),
    bout({ purse: Number.NaN }),
    { ...bout(), purse: '220' },
    { ...bout(), crowdDemandMet: 'yes' },
    { ...bout(), crowdDemandMet: undefined },
  ];

  const rows = normalizeArenaRecord({ ...legacyRecord(), lastBouts: raw as unknown as ArenaBoutRecord[] })
    .lastBouts;

  assert.deepEqual(rows, [
    bout(),
    bout({ spectacle: 100 }),
    bout({ spectacle: 0 }),
    bout({ grade: null }),
  ]);
  // Every surviving row has the exact documented shape.
  for (const row of rows) {
    assert.deepEqual(Object.keys(row).sort(), [
      'crowdDemandMet',
      'cycle',
      'grade',
      'label',
      'purse',
      'spectacle',
      'victory',
    ]);
  }
}],
  ['normalizeArenaRecord caps the ledger at six newest rows and preserves stored order', () => {
  const eight = Array.from({ length: 8 }, (_, index) => bout({ cycle: 8 - index }));

  const capped = normalizeArenaRecord({ ...legacyRecord(), lastBouts: eight }).lastBouts;
  assert.equal(capped.length, 6);
  assert.deepEqual(
    capped.map((row) => row.cycle),
    [8, 7, 6, 5, 4, 3]
  );

  // Exactly six passes through untouched; one more is dropped from the tail.
  assert.equal(normalizeArenaRecord({ ...legacyRecord(), lastBouts: eight.slice(0, 6) }).lastBouts.length, 6);
  assert.equal(
    normalizeArenaRecord({ ...legacyRecord(), lastBouts: [...eight, bout({ cycle: 0 })] }).lastBouts.length,
    6
  );

  // Invalid leading rows are dropped before the cap, so six real bouts still fit.
  const dirty = [null, ...eight.slice(0, 7)] as unknown as ArenaBoutRecord[];
  assert.deepEqual(
    normalizeArenaRecord({ ...legacyRecord(), lastBouts: dirty }).lastBouts.map((row) => row.cycle),
    [8, 7, 6, 5, 4, 3]
  );
}],
  ['the ledger survives a JSON save round-trip and normalization is idempotent', () => {
  const saved: ArenaRecord = legacyRecord({
    lastBouts: [
      bout({ cycle: 7, victory: true, grade: 'legendary', crowdDemandMet: true }),
      bout({ cycle: 6, victory: false, label: 'captivi_arena', spectacle: 12, grade: 'damnatio', purse: 0, crowdDemandMet: false }),
      bout({ cycle: 5, grade: null, spectacle: 44, crowdDemandMet: false }),
    ],
  });

  const restored = normalizeArenaRecord(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(restored.lastBouts, saved.lastBouts);
  assert.deepEqual(normalizeArenaRecord(restored), restored);

  // A corrupt serialized row is dropped on load, the good ones survive in order.
  const corrupt = {
    ...legacyRecord(),
    lastBouts: [saved.lastBouts![0], { ...saved.lastBouts![1], grade: 'nonsense' }, saved.lastBouts![2]],
  };
  assert.deepEqual(
    normalizeArenaRecord(JSON.parse(JSON.stringify(corrupt))).lastBouts.map((row) => row.cycle),
    [7, 5]
  );
}],
  ['a CombatState carries a CrowdDemand and a CombatOutcome reports it, through JSON', () => {
  const kinds: CrowdDemandKind[] = ['first_blood', 'butcher', 'showman', 'beast', 'swift_doom'];
  const demand: CrowdDemand = {
    id: `crowd_demand_1_${kinds[0]}`,
    kind: 'first_blood',
    label: 'First Blood',
    line: 'Open a vein before the third turn, and open it visibly.',
    rewardDinarii: 55,
    rewardFervor: 9,
    rewardFame: 3,
    failureBoredom: 6,
  };
  assert.equal(kinds.length, 5);
  assert.ok(kinds.includes(demand.kind));

  const campaign = createInitialCampaign(PROFILE);
  // Legacy/no-demand case: a non-arena mission is the only combat state that
  // never carries a crowd demand (gladiator_games always draws one in Wave 3).
  const legacyCombat = createCombatEncounter(campaign.nations[0], 'siege', campaign);
  assert.equal(legacyCombat.crowdDemand, undefined);

  const combat: CombatState = { ...legacyCombat, crowdDemand: demand };
  assert.equal(isValidCombatState(combat), true);

  const restored: CombatState = JSON.parse(JSON.stringify(combat));
  assert.equal(isValidCombatState(restored), true);
  assert.deepEqual(restored.crowdDemand, demand);
  assert.equal(restored.crowdDemand?.kind, 'first_blood');

  const outcome: CombatOutcome = {
    victory: true,
    nationId: campaign.nations[0].id,
    missionType: 'gladiator_games',
    turnsTaken: 3,
    combosTriggered: 1,
    enemiesDefeated: 2,
    regulatorsAssassinated: 0,
    xpEarned: 40,
    dinariiEarned: 120,
    lootDrop: null,
    materialsEarned: {},
    spectator: false,
    crowdDemandMet: true,
    crowdDemandBonus: demand.rewardDinarii,
  };

  const restoredOutcome: CombatOutcome = JSON.parse(JSON.stringify(outcome));
  assert.equal(restoredOutcome.crowdDemandMet, true);
  assert.equal(restoredOutcome.crowdDemandBonus, 55);

  // The transient fields stay optional: a legacy outcome has neither.
  const legacyOutcome: CombatOutcome = { ...outcome };
  delete legacyOutcome.crowdDemandMet;
  delete legacyOutcome.crowdDemandBonus;
  const restoredLegacy: CombatOutcome = JSON.parse(JSON.stringify(legacyOutcome));
  assert.equal(restoredLegacy.crowdDemandMet, undefined);
  assert.equal(restoredLegacy.crowdDemandBonus, undefined);
}],
];





test('arenaWave3.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaWave3.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
