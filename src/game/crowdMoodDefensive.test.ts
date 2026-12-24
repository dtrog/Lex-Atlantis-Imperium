// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Defensive reads for partial narrative input (verifier R3).
 *
 * `deriveCrowd`'s docstring promises that legacy states with no events or no
 * ledger return the seeded crowd and never throw; these tests pin that promise
 * for a caller that reaches the engine with `events`/`interventions` missing
 * (a shape a legacy in-memory caller or a corrupt App state can produce).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import { createCrowd, deriveCrowd } from './crowdMoodEngine';
import { gradeBout } from './spectacleGrade';
import type { BoutNarrativeInput, CampaignState, CombatState, CombatVisualEvent } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

function fixture(): { campaign: CampaignState; combat: CombatState } {
  const campaign = createInitialCampaign(PROFILE);
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'poultry_spectacle',
      fighter: { kind: 'asylum', id: 'inmate_defensive', name: 'Inmate Defensive' },
    },
  });
  return { campaign, combat };
}

function narrative(
  campaign: CampaignState,
  combat: CombatState,
  events: unknown[],
  interventions: unknown[]
): BoutNarrativeInput {
  return {
    combat,
    campaign,
    events: events as BoutNarrativeInput['events'],
    interventions: interventions as BoutNarrativeInput['interventions'],
    card: combat.spectatorBout,
  };
}

function visualEvent(
  kind: CombatVisualEvent['kind'],
  extra: Partial<CombatVisualEvent> = {}
): CombatVisualEvent {
  return {
    id: `ev_defensive_${kind}`,
    seq: 1,
    stepIndex: 0,
    turn: 1,
    kind,
    unitId: 'hero',
    toX: 0,
    toY: 0,
    ...extra,
  };
}

/** Saved bout elements a corrupt save can carry: null, primitives, kind-less objects. */
const CORRUPT_ELEMENTS: unknown[] = [
  null,
  undefined,
  'x',
  42,
  {},
  [],
  { kind: undefined },
  { kind: null },
  { kind: 7 },
];

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['R3: deriveCrowd tolerates missing events/interventions like a legacy state', () => {
  const { campaign, combat } = fixture();
  const partial = { combat, campaign } as unknown as BoutNarrativeInput;
  assert.doesNotThrow(() => deriveCrowd(partial));
  assert.deepEqual(deriveCrowd(partial), createCrowd(campaign, undefined));
}],
  ['R3: gradeBout tolerates a partial input without minting a NaN purse', () => {
  const { campaign, combat } = fixture();
  const partial = { combat, campaign } as unknown as BoutNarrativeInput;
  const grade = gradeBout(partial);
  assert.ok(Number.isFinite(grade.spectacle));
  assert.ok(Number.isFinite(grade.bonusDinarii));
  assert.ok(Number.isFinite(grade.fervorDelta));
  assert.ok(Number.isFinite(grade.fameDelta));
  assert.ok(Number.isFinite(grade.boredomDelta));
  // The legacy read is the uncapped purse; grading never invents income.
  const purse = buildCombatOutcome(combat, campaign).dinariiEarned;
  assert.ok(grade.bonusDinarii <= purse * 0.35);
}],
  ['M5: deriveCrowd skips null, primitive and kind-less event elements and matches a clean bout', () => {
  const { campaign, combat } = fixture();
  const clean = deriveCrowd(narrative(campaign, combat, [], []));
  for (const corrupt of CORRUPT_ELEMENTS) {
    assert.doesNotThrow(
      () => deriveCrowd(narrative(campaign, combat, [corrupt], [])),
      `event ${String(corrupt)} never throws`
    );
    assert.deepEqual(
      deriveCrowd(narrative(campaign, combat, [corrupt], [])),
      clean,
      `event ${String(corrupt)} is skipped`
    );
  }
  const hit = visualEvent('hit', { damage: 12 });
  const combo = visualEvent('combo', { damage: 4 });
  const defeat = visualEvent('defeat', {});
  const cleanMixed = deriveCrowd(narrative(campaign, combat, [hit, combo, defeat], []));
  const corruptedMixed = deriveCrowd(
    narrative(
      campaign,
      combat,
      [null, hit, undefined, 'x', {}, combo, [], defeat, 42, { kind: undefined }],
      []
    )
  );
  assert.deepEqual(corruptedMixed, cleanMixed, 'readable events fold exactly as in the clean bout');
  assert.notDeepEqual(cleanMixed, clean, 'the valid events did move the meter');
}],
  ['M5: deriveCrowd skips corrupt intervention entries and matches a clean ledger', () => {
  const { campaign, combat } = fixture();
  const cleanEmpty = deriveCrowd(narrative(campaign, combat, [], []));
  for (const corrupt of CORRUPT_ELEMENTS) {
    assert.doesNotThrow(
      () => deriveCrowd(narrative(campaign, combat, [], [corrupt])),
      `intervention ${String(corrupt)} never throws`
    );
    assert.deepEqual(
      deriveCrowd(narrative(campaign, combat, [], [corrupt])),
      cleanEmpty,
      `intervention ${String(corrupt)} is skipped`
    );
  }
  const beast: BoutNarrativeInput['interventions'][number] = {
    kind: 'unleash_beast',
    turn: 1,
    cost: 25,
    note: 'A beast is loosed.',
  };
  const cleanBeast = deriveCrowd(narrative(campaign, combat, [], [beast]));
  const corrupted = deriveCrowd(
    narrative(campaign, combat, [], [null, { kind: undefined }, beast, 'x', {}, undefined, { kind: 7 }, 42])
  );
  assert.deepEqual(corrupted, cleanBeast, 'only readable paid interventions move the meter');
  assert.notDeepEqual(cleanBeast, cleanEmpty, 'the valid intervention did lift the meter');
}],
  ['M5: gradeBout tolerates corrupt bout events and ledger entries without a crash or a poisoned purse', () => {
  const { campaign, combat } = fixture();
  const hit = visualEvent('hit', { damage: 12 });
  const clean = gradeBout(narrative(campaign, combat, [hit], []));
  for (const corrupt of CORRUPT_ELEMENTS) {
    // Corrupt events alone grade exactly like the clean bout.
    assert.doesNotThrow(() => gradeBout(narrative(campaign, combat, [corrupt, hit], [])));
    assert.deepEqual(
      gradeBout(narrative(campaign, combat, [corrupt, hit], [])),
      clean,
      `gradeBout with corrupt event ${String(corrupt)} matches the clean grade`
    );
    // A corrupt ledger placeholder never throws, leaves the crowd clean and mints no NaN.
    let grade: ReturnType<typeof gradeBout> | undefined;
    assert.doesNotThrow(() => {
      grade = gradeBout(narrative(campaign, combat, [corrupt, hit], [corrupt]));
    });
    assert.ok(grade, 'the grade was produced');
    assert.deepEqual(grade!.crowd, clean.crowd, 'the crowd matches the clean fold');
    for (const value of [
      grade!.spectacle,
      grade!.bonusDinarii,
      grade!.fervorDelta,
      grade!.fameDelta,
      grade!.boredomDelta,
    ]) {
      assert.ok(Number.isFinite(value), 'the grade never mints a NaN');
    }
  }
}],
];


// ── M5 (Wave 42) — corrupt elements inside saved boutEvents / spectacleLedger ─




test('crowdMoodDefensive.test.ts — 5 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'crowdMoodDefensive.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
