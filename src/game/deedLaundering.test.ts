// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { computeBrands, computeNotorietyFromDeeds, recordDeed } from './deedsEngine';
import { requestNewIdentity } from './polityEngine';
import { clearSpouseStigma } from './familyRelationships';
import { normalizeCampaign } from './saveSystem';
import { initialSpouseState } from './spouseDynamics';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

/** A Torturer with one deed of each kind the forge promises to clean. */
function brandedTorturer(): CampaignState {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), currentOfficeId: 'torturer', dinarii: 3000 };
  let state = recordDeed(base, 'torture', 'A graded act.');
  state = recordDeed(state, 'execution', 'A public execution.');
  state = recordDeed(state, 'harsh_punishment', 'Punished beyond the sentence.');
  state = recordDeed(state, 'adultery', 'Committed adultery with a slave.');
  return state;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a new identity launders Notoriety — not only the visible brand chips', () => {
  const branded = brandedTorturer();
  assert.deepEqual(
    computeBrands(branded).sort(),
    ['Adulterer', 'Executioner', 'Torturer'],
    'the ledger shows the brands before the forge',
  );
  assert.equal(branded.notoriety, 34, '(22 + 15 + 18 + 12 = 67) / 2 → 34');

  const res = requestNewIdentity(branded);
  assert.equal(res.ok, true);
  assert.ok(!computeBrands(res.state).includes('Torturer'), 'Torturer is struck from the chips');
  assert.ok(!computeBrands(res.state).includes('Executioner'), 'both Executioner deeds are struck');
  assert.ok(computeBrands(res.state).includes('Adulterer'), 'the adulterer brand survives the forgery');

  // The cleared weights (22 + 18 + 15 = 55) must leave Notoriety as well: the
  // remaining Adulterer deed alone is 12 → 6. Anything above that means the
  // city still whispers about a self that no longer exists.
  assert.equal(
    res.state.notoriety,
    computeNotorietyFromDeeds(res.state.deeds ?? [], res.state.clearedDeedIds),
    'the stored Notoriety equals the laundered recomputation',
  );
  assert.equal(res.state.notoriety, 6, 'only the surviving Adulterer weight (12/2) remains');
  assert.ok(res.state.notoriety < branded.notoriety, 'Notoriety actually fell');
}],
  ['laundering everything leaves a clean ledger at zero, never negative', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), currentOfficeId: 'torturer', dinarii: 3000 };
  let state = recordDeed(base, 'torture', 'A graded act.');
  state = recordDeed(state, 'execution', 'A public execution.');
  assert.equal(state.notoriety, 20, '(22 + 18) / 2 = 20');
  const res = requestNewIdentity(state);
  assert.equal(res.state.notoriety, 0, 'a clean ledger reads zero');
  assert.equal(computeBrands(res.state).length, 0, 'no chip survives');
}],
  ['a Psychiatrist absolving the household also lightens Notoriety for the cleared stigmas', () => {
  const base = createInitialCampaign(PROFILE);
  let state = recordDeed(base, 'weakling', 'Tolerated household abuse.');
  state = recordDeed(state, 'spouse_beater', 'Beat your spouse.');
  state = recordDeed(state, 'theft', 'Stole from a citizen.');
  assert.equal(state.notoriety, 21, '(6 + 20 + 15 = 41) / 2 → 21');
  const res = clearSpouseStigma(absolvableHousehold(state));
  assert.equal(res.ok, true);
  assert.ok(!computeBrands(res.state).includes('Doormat'));
  assert.ok(!computeBrands(res.state).includes('Spouse-Beater'));
  assert.ok(computeBrands(res.state).includes('Thief'), 'an unrelated theft is not absolved');
  assert.equal(res.state.notoriety, 8, 'only the Thief weight (15/2 → 8) remains');
}],
  ['a torture deed after requestNewIdentity is branded and adds its full weight', () => {
  const laundered = requestNewIdentity(brandedTorturer()).state;
  assert.equal(laundered.notoriety, 6, 'only the surviving Adulterer weight remains');

  const after = recordDeed(laundered, 'torture', 'A second graded act.');
  assert.ok(computeBrands(after).includes('Torturer'), 'the new torture re-brands the sovereign');
  assert.equal(after.notoriety - laundered.notoriety, 11, 'the −22 deed adds its full weight (22 / 2)');
  assert.equal(after.notoriety, 17, 'Adulterer 12 + new torture 22 = 34 / 2 → 17');
}],
  ['spouse_beater after clearSpouseStigma re-brands the sovereign', () => {
  let state = recordDeed(createInitialCampaign(PROFILE), 'weakling', 'Tolerated household abuse.');
  state = recordDeed(state, 'spouse_beater', 'Beat your spouse.');
  state = recordDeed(state, 'theft', 'Stole from a citizen.');
  const res = clearSpouseStigma(absolvableHousehold(state));
  assert.equal(res.ok, true);
  assert.equal(res.state.notoriety, 8, 'only the Thief weight (15/2 → 8) remains');

  const after = recordDeed(res.state, 'spouse_beater', 'Struck the consort again.');
  assert.ok(computeBrands(after).includes('Spouse-Beater'), 'the brand returns');
  assert.equal(after.notoriety - res.state.notoriety, 10, 'the −20 deed counts its full weight (20 / 2)');
  assert.equal(after.notoriety, 18, 'Thief 15 + new spouse_beater 20 = 35 / 2 → 18');
  assert.ok(!computeBrands(after).includes('Doormat'), 'the old weakling deed stays cleared');
}],
  ['the deeds cleared by the gate stay cleared', () => {
  const branded = brandedTorturer();
  const res = requestNewIdentity(branded);
  const cleared = new Set(res.state.clearedDeedIds ?? []);
  const historical = branded.deeds!.filter((d) => d.kind !== 'adultery');
  assert.equal(cleared.size, historical.length, 'the gate snapshots exactly the matching deeds on the ledger');
  for (const d of historical) assert.ok(cleared.has(d.id), `cleared id keeps ${d.kind} out`);
  assert.ok(!cleared.has(branded.deeds!.find((d) => d.kind === 'adultery')!.id), 'an unrelated deed is not snapshotted');

  const after = recordDeed(res.state, 'torture', 'A second graded act.');
  for (const id of cleared) assert.ok((after.clearedDeedIds ?? []).includes(id), 'the snapshot survives a later deed');
  assert.ok(!cleared.has(after.deeds!.at(-1)!.id), 'the new deed is not covered by the old snapshot');
  assert.ok(!computeBrands(after).includes('Executioner'), 'the historical execution brands stay cleared');
  assert.equal(after.notoriety, 17, 'only the Adulterer and the new torture deed weigh');
}],
  ['an old kind-only cleared save gains no future immunity', () => {
  const branded = brandedTorturer();
  const oldSave = {
    ...JSON.parse(JSON.stringify(branded)),
    clearedStigmaDeeds: ['torture', 'execution', 'harsh_punishment'],
    notoriety: 6,
  };
  const loaded = normalizeCampaign(oldSave);
  assert.equal(loaded.notoriety, 6, 'the veterans keep their laundered past');
  assert.deepEqual(computeBrands(loaded).sort(), ['Adulterer']);
  assert.deepEqual(loaded.clearedStigmaDeeds ?? [], [], 'the legacy kind list is consumed at load');
  assert.equal(loaded.clearedDeedIds?.length, 3, 'it becomes a snapshot of the matching deeds present at load');

  const after = recordDeed(loaded, 'torture', 'A new graded act after the old save.');
  assert.ok(computeBrands(after).includes('Torturer'), 'the old kind list grants no future immunity');
  assert.equal(after.notoriety, 17, 'the new −22 torture deed counts in full');
}],
  ['a save reload keeps the laundered Notoriety (old saves with a cleared list are repaired)', () => {
  const branded = brandedTorturer();
  const laundered = requestNewIdentity(branded).state;
  const reloaded = normalizeCampaign(JSON.parse(JSON.stringify(laundered)));
  assert.equal(reloaded.notoriety, 6, 'the forged ledger survives JSON round-trip');
  assert.deepEqual(reloaded.clearedDeedIds, laundered.clearedDeedIds, 'the cleared-id snapshot survives round-trip');

  // An older save kept the cleared list but the pre-fix stale Notoriety.
  const stale = normalizeCampaign({ ...JSON.parse(JSON.stringify(laundered)), notoriety: 38 });
  assert.equal(stale.notoriety, 6, 'an old stale notoriety is recomputed on load');
  assert.deepEqual(computeBrands(stale).sort(), ['Adulterer']);

  const after = recordDeed(reloaded, 'torture', 'A deed after the reload.');
  assert.ok(computeBrands(after).includes('Torturer'), 'the reloaded snapshot does not shield a new deed');
  assert.equal(after.notoriety, 17);
}],
  ['Notoriety without cleared stigmas is unchanged (cleared set only removes weight)', () => {
  const branded = brandedTorturer();
  assert.equal(computeNotorietyFromDeeds(branded.deeds ?? []), branded.notoriety);
  // A forged, non-finite weight is still ignored.
  assert.equal(computeNotorietyFromDeeds([{ ...branded.deeds![0], ethical: Number.NaN }]), 0);
}],
];


/** Put a fully committed spouse on a campaign so clearSpouseStigma can run. */
function absolvableHousehold(state: CampaignState): CampaignState {
  return {
    ...state,
    currentOfficeId: 'psychiatrist',
    dinarii: 1000,
    dynasty: { ...state.dynasty, spouseName: 'Livia', spouseAgentId: 'agent_livia' },
    autonomousAgents: [
      { id: 'agent_livia', name: 'Livia', role: 'jurist', ethicalScore: 0, completedMissions: 0, loyalty: 50, energy: 50 } as unknown as CampaignState['autonomousAgents'][number],
    ],
    spouseState: { ...initialSpouseState(), grievance: 90, mood: 'broken', committedToAsylum: true },
    asylumInmates: [
      {
        id: 'asylum_spouse_agent_livia',
        name: 'Livia',
        originKind: 'citizen',
        originId: 'agent_livia',
        psyche: 20,
        disorder: 'Domestic derangement',
        criminalRecord: 30,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: 0,
      },
    ],
  };
}








test('deedLaundering.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'deedLaundering.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
