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

test('a new identity launders Notoriety — not only the visible brand chips', () => {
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
    computeNotorietyFromDeeds(res.state.deeds ?? [], res.state.clearedStigmaDeeds),
    'the stored Notoriety equals the laundered recomputation',
  );
  assert.equal(res.state.notoriety, 6, 'only the surviving Adulterer weight (12/2) remains');
  assert.ok(res.state.notoriety < branded.notoriety, 'Notoriety actually fell');
});

test('laundering everything leaves a clean ledger at zero, never negative', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), currentOfficeId: 'torturer', dinarii: 3000 };
  let state = recordDeed(base, 'torture', 'A graded act.');
  state = recordDeed(state, 'execution', 'A public execution.');
  assert.equal(state.notoriety, 20, '(22 + 18) / 2 = 20');
  const res = requestNewIdentity(state);
  assert.equal(res.state.notoriety, 0, 'a clean ledger reads zero');
  assert.equal(computeBrands(res.state).length, 0, 'no chip survives');
});

test('a Psychiatrist absolving the household also lightens Notoriety for the cleared stigmas', () => {
  const base = createInitialCampaign(PROFILE);
  let state = recordDeed(base, 'weakling', 'Tolerated household abuse.');
  state = recordDeed(state, 'spouse_beater', 'Beat your spouse.');
  state = recordDeed(state, 'theft', 'Stole from a citizen.');
  assert.equal(state.notoriety, 21, '(6 + 20 + 15 = 41) / 2 → 21');
  const absolved: CampaignState = {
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
  const res = clearSpouseStigma(absolved);
  assert.equal(res.ok, true);
  assert.ok(!computeBrands(res.state).includes('Doormat'));
  assert.ok(!computeBrands(res.state).includes('Spouse-Beater'));
  assert.ok(computeBrands(res.state).includes('Thief'), 'an unrelated theft is not absolved');
  assert.equal(res.state.notoriety, 8, 'only the Thief weight (15/2 → 8) remains');
});

test('a save reload keeps the laundered Notoriety (old saves with a cleared list are repaired)', () => {
  const branded = brandedTorturer();
  const laundered = requestNewIdentity(branded).state;
  const reloaded = normalizeCampaign(JSON.parse(JSON.stringify(laundered)));
  assert.equal(reloaded.notoriety, 6, 'the forged ledger survives JSON round-trip');

  // An older save kept the cleared list but the pre-fix stale Notoriety.
  const stale = normalizeCampaign({ ...JSON.parse(JSON.stringify(laundered)), notoriety: 38 });
  assert.equal(stale.notoriety, 6, 'an old stale notoriety is recomputed on load');
  assert.deepEqual(computeBrands(stale).sort(), ['Adulterer']);
});

test('Notoriety without cleared stigmas is unchanged (cleared set only removes weight)', () => {
  const branded = brandedTorturer();
  assert.equal(computeNotorietyFromDeeds(branded.deeds ?? []), branded.notoriety);
  // A forged, non-finite weight is still ignored.
  assert.equal(computeNotorietyFromDeeds([{ ...branded.deeds![0], ethical: Number.NaN }]), 0);
});
