import assert from 'node:assert/strict';
import test from 'node:test';
import { checkOfficeEligibility } from './polityEngine';
import { applyZersetzung } from './propagandaEngine';
import { normalizeCampaign } from './saveSystem';
import { createInitialCampaign } from './strategyEngine';
import type { CampaignState, DoctrinalOfficeId } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const UNLOCKED: DoctrinalOfficeId[] = [
  'civis',
  'legifer',
  'custos_umbrae',
  'consiliarius_ethicorum',
];

/** A campaign that meets every Legifer requirement except the Operations gate. */
function readyForLegifer(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 1000,
    energyStockpile: 100,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'custos_umbrae',
    unlockedOfficeIds: [...UNLOCKED],
    dominance: 90,
    characterStats: { ...base.characterStats, intellect: 10, charisma: 10 },
    stats: { ...base.stats, lawsDrafted: 4 },
    ...overrides,
  };
}

function operationsReason(campaign: CampaignState, officeId: DoctrinalOfficeId): string | undefined {
  return checkOfficeEligibility(campaign, officeId).unmetReasons.find((reason) =>
    reason.includes('Sieges/Assassinations/Schemes')
  );
}

test('rival-faction Zersetzung counts as an executed scheme and opens the Legifer Operations gate', () => {
  const fresh = readyForLegifer();
  const before = checkOfficeEligibility(fresh, 'legifer');
  assert.equal(before.eligible, false);
  assert.deepEqual(
    before.unmetReasons,
    ['Requires 1 Sieges/Assassinations/Schemes (current: 0).'],
    'the pre-fix report is exactly the Operations shortfall'
  );

  const rival = fresh.rivalFactions[0];
  assert.ok(rival, 'the starting world has a rival legation');
  const applied = applyZersetzung(fresh, rival.id, 'rival_faction', 'rumor_seeding');
  assert.equal(applied.ok, true, applied.message);
  assert.equal(applied.state.stats.schemesExecuted, 1, 'a rival scheme is an executed scheme');
  assert.equal(applied.state.stats.rivalSchemesExecuted, 1, 'the rival subset is recorded');
  assert.equal(applied.state.zersetzungRecords?.[0]?.targetKind, 'rival_faction');

  const after = checkOfficeEligibility(applied.state, 'legifer');
  assert.equal(operationsReason(applied.state, 'legifer'), undefined);
  assert.equal(after.eligible, true, after.unmetReasons.join(' | '));
  assert.equal(fresh.stats.schemesExecuted, 0, 'the input campaign is untouched');
});

test('two rival schemes now satisfy a rank-4 office that requires two Operations', () => {
  const fresh = readyForLegifer();
  assert.equal(operationsReason(fresh, 'consiliarius_ethicorum'), 'Requires 2 Sieges/Assassinations/Schemes (current: 0).');
  const first = applyZersetzung(fresh, fresh.rivalFactions[0].id, 'rival_faction', 'rumor_seeding');
  assert.equal(first.ok, true);
  const second = applyZersetzung(first.state, fresh.rivalFactions[1].id, 'rival_faction', 'character_assassination');
  assert.equal(second.ok, true, second.message);
  assert.equal(second.state.stats.schemesExecuted, 2);
  assert.equal(second.state.stats.rivalSchemesExecuted, 2);
  assert.equal(operationsReason(second.state, 'consiliarius_ethicorum'), undefined);
  assert.equal(
    checkOfficeEligibility(second.state, 'consiliarius_ethicorum').eligible,
    true,
    checkOfficeEligibility(second.state, 'consiliarius_ethicorum').unmetReasons.join(' | ')
  );
});

test('non-rival Zersetzung and refused strikes do not count as Operations', () => {
  const fresh = readyForLegifer();
  const agent = fresh.autonomousAgents[0];
  assert.ok(agent, 'the starting polity has citizens');
  const agentStrike = applyZersetzung(fresh, agent.id, 'agent', 'rumor_seeding');
  assert.equal(agentStrike.ok, true, agentStrike.message);
  assert.equal(agentStrike.state.stats.schemesExecuted, 0);
  assert.equal(agentStrike.state.stats.rivalSchemesExecuted, 0);
  assert.equal(operationsReason(agentStrike.state, 'legifer'), 'Requires 1 Sieges/Assassinations/Schemes (current: 0).');

  const unknown = applyZersetzung(fresh, 'rival_that_does_not_exist', 'rival_faction', 'rumor_seeding');
  assert.equal(unknown.ok, false);
  assert.equal(unknown.state, fresh, 'a refused strike returns the original campaign');
});

test('legacy saves recover rival schemes from Zersetzung history exactly once', () => {
  const fresh = readyForLegifer();
  const first = applyZersetzung(fresh, fresh.rivalFactions[0].id, 'rival_faction', 'rumor_seeding').state;
  const second = applyZersetzung(first, fresh.rivalFactions[1].id, 'rival_faction', 'character_assassination').state;
  assert.equal(second.stats.schemesExecuted, 2);

  // Simulate an old-build save: the two rival strikes exist in the durable
  // history, one older Shadow scheme is already in schemesExecuted, and the
  // new rival counter/marker has never been written.
  const legacy = JSON.parse(JSON.stringify(second)) as CampaignState;
  legacy.stats.schemesExecuted = 1;
  delete (legacy.stats as Partial<CampaignState['stats']>).rivalSchemesExecuted;

  const repaired = normalizeCampaign(legacy);
  assert.equal(repaired.stats.schemesExecuted, 3, '1 old Shadow scheme + 2 recovered rival schemes');
  assert.equal(repaired.stats.rivalSchemesExecuted, 2);
  // The fixture's hand-ticked vetting is stripped by the save legitimacy
  // repair, so only the Operations reason is meaningful after normalization.
  assert.equal(operationsReason(repaired, 'legifer'), undefined);
  assert.equal(operationsReason(repaired, 'consiliarius_ethicorum'), undefined);

  const again = normalizeCampaign(repaired);
  assert.equal(again.stats.schemesExecuted, 3, 'normalization is idempotent — no double count');
  assert.equal(again.stats.rivalSchemesExecuted, 2);
});

test('saves with no rival schemes and saves from the fixed build need no backfill', () => {
  const fresh = readyForLegifer();
  const legacyClean = JSON.parse(JSON.stringify(fresh)) as CampaignState;
  legacyClean.stats.schemesExecuted = 4;
  delete (legacyClean.stats as Partial<CampaignState['stats']>).rivalSchemesExecuted;
  const normalizedClean = normalizeCampaign(legacyClean);
  assert.equal(normalizedClean.stats.schemesExecuted, 4);
  assert.equal(normalizedClean.stats.rivalSchemesExecuted, 0);

  const applied = applyZersetzung(fresh, fresh.rivalFactions[0].id, 'rival_faction', 'rumor_seeding').state;
  const normalizedNew = normalizeCampaign(applied);
  assert.equal(normalizedNew.stats.schemesExecuted, 1, 'new saves already carry the counted rival scheme');
  assert.equal(normalizedNew.stats.rivalSchemesExecuted, 1);
});
