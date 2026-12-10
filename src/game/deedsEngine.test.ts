import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  computeBrands,
  computeNotorietyFromDeeds,
  conversationSuccess,
  recordDeed,
} from './deedsEngine';
import type { CampaignState, DeedEntry } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

test('the Deeds Ledger brands the player for unethical acts', () => {
  let state: CampaignState = createInitialCampaign(PROFILE);
  assert.equal(state.notoriety, 0);
  assert.equal(computeBrands(state).length, 0);

  state = recordDeed(state, 'slave_raid', 'Led a raid on Europa');
  assert.ok(state.notoriety > 0, 'a slave raid raises notoriety');
  assert.ok(computeBrands(state).includes('Slaver'), 'branded a Slaver');

  state = recordDeed(state, 'infanticide', 'Cast a child to the beasts');
  const brands = computeBrands(state);
  assert.ok(brands.includes('Child Killer'), 'branded a Child Killer');
  assert.ok(state.notoriety > 10, 'notoriety compounds');
});

test('conversation success depends on charisma and moral alignment', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);

  const lowCharisma: CampaignState = { ...base, characterStats: { ...base.characterStats, charisma: 4 } };
  const highCharisma: CampaignState = { ...base, characterStats: { ...base.characterStats, charisma: 12 } };
  assert.ok(
    conversationSuccess(highCharisma, 0) > conversationSuccess(lowCharisma, 0),
    'high charisma converses more successfully'
  );

  // An evil player finds more kinship with an evil interlocutor.
  const evil: CampaignState = { ...base, ethicalScore: -80 };
  assert.ok(
    conversationSuccess(evil, -80) > conversationSuccess(evil, 80),
    'evil matches evil better than good'
  );
});

test('notoriety ignores non-finite deed weights from imported or forged ledgers', () => {
  const deed = (over: Partial<DeedEntry>): DeedEntry => ({
    id: 'deed_test',
    kind: 'torture',
    label: 'Tortured an enemy',
    epithet: 'Torturer',
    ethical: -20,
    cycle: 1,
    note: '',
    ...over,
  });

  const ledger = [
    deed({ id: 'deed_nan', ethical: Number.NaN }),
    deed({ id: 'deed_inf', ethical: Number.POSITIVE_INFINITY }),
    deed({ id: 'deed_valid', ethical: -20 }),
    deed({ id: 'deed_positive', ethical: 20 }),
  ];

  const notoriety = computeNotorietyFromDeeds(ledger);
  assert.ok(Number.isFinite(notoriety), 'notoriety stays finite');
  assert.equal(notoriety, 10, 'only the −20 weight counts (20 / 2)');
});
