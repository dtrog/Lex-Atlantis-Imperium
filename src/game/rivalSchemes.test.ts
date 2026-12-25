// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkOfficeEligibility } from './polityEngine';
import { applyZersetzung } from './propagandaEngine';
import { normalizeCampaign } from './saveSystem';
import { createInitialCampaign } from './strategyEngine';
import { whisperOffer } from './worldRites';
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['rival-faction Zersetzung counts as an executed scheme and opens the Legifer Operations gate', () => {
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
}],
  ['two rival schemes now satisfy a rank-4 office that requires two Operations', () => {
  const fresh = readyForLegifer();
  assert.equal(operationsReason(fresh, 'consiliarius_ethicorum'), 'Requires 2 Sieges/Assassinations/Schemes (current: 0).');
  const first = applyZersetzung(fresh, fresh.rivalFactions[0].id, 'rival_faction', 'rumor_seeding');
  assert.equal(first.ok, true);
  const second = applyZersetzung({ ...first.state, cycle: first.state.cycle + 1 }, fresh.rivalFactions[1].id, 'rival_faction', 'character_assassination');
  assert.equal(second.ok, true, second.message);
  assert.equal(second.state.stats.schemesExecuted, 2);
  assert.equal(second.state.stats.rivalSchemesExecuted, 2);
  assert.equal(operationsReason(second.state, 'consiliarius_ethicorum'), undefined);
  assert.equal(
    checkOfficeEligibility(second.state, 'consiliarius_ethicorum').eligible,
    true,
    checkOfficeEligibility(second.state, 'consiliarius_ethicorum').unmetReasons.join(' | ')
  );
}],
  ['non-rival Zersetzung and refused strikes do not count as Operations', () => {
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
}],
  ['legacy saves recover rival schemes from Zersetzung history exactly once', () => {
  const fresh = readyForLegifer();
  const first = applyZersetzung(fresh, fresh.rivalFactions[0].id, 'rival_faction', 'rumor_seeding').state;
  const second = applyZersetzung({ ...first, cycle: first.cycle + 1 }, fresh.rivalFactions[1].id, 'rival_faction', 'character_assassination').state;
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
}],
  ['saves with no rival schemes and saves from the fixed build need no backfill', () => {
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
}],
  ['a disenfranchised rival refuses Zersetzung before any DA, Shadow, ledger or Operations write', () => {
  const base = readyForLegifer();
  const target = base.rivalFactions[0];
  assert.ok(target, 'the starting world has a rival legation');
  const dead: CampaignState = {
    ...base,
    rivalFactions: base.rivalFactions.map((f) =>
      f.id === target.id ? { ...f, influence: 15, disenfranchised: true } : f
    ),
  };
  const snapshot = structuredClone(dead);
  const refused = applyZersetzung(dead, target.id, 'rival_faction', 'simple_sabotage');
  assert.equal(refused.ok, false);
  assert.equal(refused.state, dead, 'the refusal returns the input campaign itself');
  assert.deepEqual(refused.state, snapshot, 'no DA, Shadow, ledger or counter changed');
  assert.equal(refused.state.dinarii, snapshot.dinarii);
  assert.equal(refused.state.alignment.shadow, snapshot.alignment.shadow);
  assert.equal(refused.state.stats.schemesExecuted, snapshot.stats.schemesExecuted);
  assert.equal(refused.state.stats.rivalSchemesExecuted, snapshot.stats.rivalSchemesExecuted);
  assert.equal(
    (refused.state.zersetzungRecords ?? []).length,
    (snapshot.zersetzungRecords ?? []).length,
    'no Zersetzung record is appended'
  );

  const active: CampaignState = {
    ...base,
    rivalFactions: base.rivalFactions.map((f) =>
      f.id === target.id ? { ...f, influence: 25, disenfranchised: false } : f
    ),
  };
  const applied = applyZersetzung(active, target.id, 'rival_faction', 'simple_sabotage');
  assert.equal(applied.ok, true, applied.message);
  const after = applied.state.rivalFactions.find((f) => f.id === target.id);
  assert.equal(after?.influence, 16, 'an active 25-influence faction still falls to 16');
  assert.equal(applied.state.stats.schemesExecuted, active.stats.schemesExecuted + 1);
}],
  ['no Whisper offer targets a disenfranchised rival and the Council option list filters it out', () => {
  const base = readyForLegifer();
  const rival = base.rivalFactions[0];
  assert.ok(rival, 'the starting world has a rival legation');
  const dead: CampaignState = {
    ...base,
    dinarii: 1000,
    rivalFactions: base.rivalFactions.map((f) =>
      f.id === rival.id ? { ...f, influence: 15, disenfranchised: true } : f
    ),
  };
  const before = JSON.stringify(dead);
  const offer = whisperOffer(dead, rival.id);
  assert.equal(offer.status, 'no_rival');
  assert.equal(offer.offer, null, 'no before → after preview for a dead rival');
  assert.ok(offer.reason.length > 0, 'the refusal explains itself');
  assert.equal(JSON.stringify(dead), before, 'whisperOffer stays read-only');

  // Omitting the id picks the first active rival instead of the dead first one.
  const unnamed = whisperOffer(dead);
  assert.equal(unnamed.status, 'ready', unnamed.reason);
  assert.notEqual(unnamed.offer?.rivalId, rival.id);
  assert.notEqual(unnamed.offer?.influenceAfter, undefined);

  // Active rivals remain whisperable: the guard only closes the dead door.
  const live = whisperOffer(base, rival.id);
  assert.equal(live.status, 'ready', live.reason);
  assert.equal(live.offer?.rivalId, rival.id);

  const council = readFileSync(new URL('../components/CouncilView.tsx', import.meta.url), 'utf8');
  assert.ok(
    council.includes('const activeRivals = campaign.rivalFactions.filter((f) => !f.disenfranchised);'),
    'CouncilView filters disenfranchised rivals out of the Zersetzung target list'
  );
  const selectBlock = council.slice(
    council.indexOf('aria-label="Rival faction to decompose"'),
    council.indexOf('aria-label="Zersetzung technique"')
  );
  assert.ok(selectBlock.includes('activeRivals.map((f) => ('), 'option list renders activeRivals');
  assert.ok(
    !selectBlock.includes('campaign.rivalFactions.map((f) => ('),
    'no unfiltered rival list remains in the Zersetzung faction picker'
  );
  const doc = readFileSync(new URL('../../doctrine/zersetzung-and-propaganda.md', import.meta.url), 'utf8');
  assert.ok(doc.includes('A disenfranchised rival cannot be targeted.'), 'docs sentence present');
}],
];







test('rivalSchemes.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'rivalSchemes.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
