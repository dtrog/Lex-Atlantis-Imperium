// @consolidated-by scripts/consolidate-tests.mjs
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Deeds Ledger brands the player for unethical acts', () => {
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
}],
  ['conversation success depends on charisma and moral alignment', () => {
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
}],
  ['notoriety ignores non-finite deed weights from imported or forged ledgers', () => {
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
}],
  ['recording a deed raises Notoriety and brands, never Ethical Score (§0.5 / §M.7)', () => {
  const state: CampaignState = createInitialCampaign(PROFILE);
  const before = state.ethicalScore;

  const next = recordDeed(state, 'torture', 'Interrogated a prisoner with the aether coil.');
  assert.equal(next.ethicalScore, before, 'a deed does not move the ethical score');
  assert.ok(next.notoriety > 0, 'the deed builds notoriety');
  assert.ok(computeBrands(next).includes('Torturer'), 'the brand is earned');

  // Mercy carries positive ethical weight but no brand — and still does not
  // touch Ethical Score; only explicit benevolence engine effects do that.
  const merciful = recordDeed(next, 'mercy', 'Spared a beaten foe.');
  assert.equal(merciful.ethicalScore, before, 'even a mercy deed leaves ethicalScore alone');
  assert.ok(computeBrands(merciful).includes('Torturer'), 'the old brand persists');
  assert.ok(!computeBrands(merciful).includes('Merciful'), 'mercy carries no brand');
}],
];




test('deedsEngine.test.ts — 4 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'deedsEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
