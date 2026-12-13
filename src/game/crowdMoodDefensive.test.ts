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
import type { BoutNarrativeInput, CampaignState, CombatState } from './types';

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

test('R3: deriveCrowd tolerates missing events/interventions like a legacy state', () => {
  const { campaign, combat } = fixture();
  const partial = { combat, campaign } as unknown as BoutNarrativeInput;
  assert.doesNotThrow(() => deriveCrowd(partial));
  assert.deepEqual(deriveCrowd(partial), createCrowd(campaign, undefined));
});

test('R3: gradeBout tolerates a partial input without minting a NaN purse', () => {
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
});
