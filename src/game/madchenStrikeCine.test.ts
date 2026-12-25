// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { madchenStrikeSceneForExecution, madchenStrikeSceneForOperation, madchenStrikeSeverity } from './madchenStrikeCine';
import { madchenExecutionTargets } from './madchenExecutions';
import type { BeastCompanion, CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function heir(id: string, name: string, bloodlust = 70): DynastyHeir {
  return {
    id,
    name,
    gender: 'female',
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 5, resilience: 5 },
    generation: 2,
    bornCycle: 0,
    ageCycles: 18,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 30,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Restless',
    willingToJoinMission: false,
    psyche: 100,
    madchen: { enrolled: true, trainingCycles: 4, graduated: true, bloodlust, firstBloodCycle: 1 },
  };
}

function campaign(bloodlust = 70): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 7,
    dynasty: { ...base.dynasty, spouseName: 'Livia Vex', heirs: [heir('heir_lyra', 'Lyra Vex', bloodlust), heir('heir_alia', 'Alia Vex', 0)] },
    pets: [{ ...(base.pets[0] ?? {}), id: 'pet_fido', name: 'Fido' } as unknown as BeastCompanion],
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the wound ladder follows bloodlust and a failure is always a miss', () => {
    assert.equal(madchenStrikeSeverity(0, false), 'miss');
    assert.equal(madchenStrikeSeverity(100, false), 'miss');
    assert.equal(madchenStrikeSeverity(29, true), 'blood');
    assert.equal(madchenStrikeSeverity(30, true), 'wound');
    assert.equal(madchenStrikeSeverity(59, true), 'wound');
    assert.equal(madchenStrikeSeverity(60, true), 'dismember');
    assert.equal(madchenStrikeSeverity(84, true), 'dismember');
    assert.equal(madchenStrikeSeverity(85, true), 'decapitate');
    assert.equal(madchenStrikeSeverity(100, true), 'decapitate');
  }],

  ['a family execution names the consort and the household', () => {
    const s = madchenStrikeSceneForExecution(campaign(70), 'heir_lyra', 'spouse', true);
    assert.ok(s);
    assert.equal(s.victimName, 'Livia Vex');
    assert.equal(s.victimKind, 'family');
    assert.equal(s.killerName, 'Lyra Vex');
    assert.equal(s.outcome, 'success');
    assert.equal(s.severity, 'dismember');
    assert.match(s.lines.join(' '), /Bloodlust 70/);
  }],

  ['a pet or a citizen execution reads the right class', () => {
    const pet = madchenStrikeSceneForExecution(campaign(10), 'heir_lyra', 'pet_fido', true);
    assert.ok(pet);
    assert.equal(pet.victimKind, 'pet');
    assert.equal(pet.victimName, 'Fido');
    assert.equal(pet.severity, 'blood');

    const c = campaign(30);
    const citizenTarget = madchenExecutionTargets(c, 'heir_lyra').find((t) => t.kind === 'citizen');
    assert.ok(citizenTarget);
    const citizen = madchenStrikeSceneForExecution(c, 'heir_lyra', citizenTarget!.id, true);
    assert.ok(citizen);
    assert.equal(citizen.victimKind, 'citizen');
  }],

  ['a failed execution is a miss with no blood', () => {
    const s = madchenStrikeSceneForExecution(campaign(70), 'heir_lyra', 'spouse', false);
    assert.ok(s);
    assert.equal(s.outcome, 'failure');
    assert.equal(s.severity, 'miss');
    assert.match(s.title, /wide/i);
  }],

  ['an assassination is an authority, sabotage is a citizen', () => {
    const c = campaign(95);
    const nation = c.nations.find((n) => n.id !== 'imperium');
    assert.ok(nation);
    const kill = madchenStrikeSceneForOperation(c, 'heir_lyra', 'assassination', nation!.id, true);
    assert.ok(kill);
    assert.equal(kill.victimKind, 'authority');
    assert.equal(kill.victimName, nation!.name);
    assert.equal(kill.severity, 'decapitate');
    const sabotage = madchenStrikeSceneForOperation(c, 'heir_lyra', 'sabotage', nation!.id, true);
    assert.ok(sabotage);
    assert.equal(sabotage.victimKind, 'citizen');
  }],

  ['an unknown heir has no scene', () => {
    assert.equal(madchenStrikeSceneForExecution(campaign(), 'heir_nobody', 'spouse', true), null);
    assert.equal(madchenStrikeSceneForOperation(campaign(), 'heir_nobody', 'sabotage', 'europa', true), null);
  }],
];

test('madchenStrikeCine.test.ts — 6 cases', async () => {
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
    return '  - ' + caseName + ': ' + message;
  });
  throw new Error(
    failures.length + ' of ' + CASES.length + ' case(s) failed in ' + 'madchenStrikeCine.test.ts' + ':\n' + lines.join('\n'),
    { cause: failures.map(({ error }) => error) }
  );
});
