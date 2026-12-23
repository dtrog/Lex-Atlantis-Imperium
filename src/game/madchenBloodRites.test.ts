import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, applyCombatOutcome } from './strategyEngine';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { sentenceUnfitToOrphanage } from './eugenicsEngine';
import { graduateMadchenIfReady } from './madchenEngine';
import { madchenBloodlust, recordMadchenArenaVictory } from './madchenOperations';
import {
  MADCHEN_BLOOD_RITES,
  madchenBloodRiteRecord,
  madchenBloodRites,
  madchenBloodRitesComplete,
  madchenFirstBloodOpponent,
  nextMadchenBloodRite,
  recordMadchenBloodRiteBout,
} from './madchenBloodRites';
import type { CampaignState, DynastyHeir, SpectacleVerdict } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

function heir(overrides: Partial<DynastyHeir> = {}): DynastyHeir {
  return {
    id: 'heir_blade',
    name: 'Sexta Vex',
    gender: 'female',
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
    generation: 2,
    bornCycle: 0,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 40,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    psyche: 100,
    madchen: { enrolled: true, trainingCycles: 4, graduated: false },
    combatXp: 0,
    combatLevel: 1,
    ...overrides,
  };
}

function fresh(overrides: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return { ...base, dinarii: 1000, dynasty: { ...base.dynasty, heirs: [heir()] }, unterkind: [], ...overrides };
}

function maleUnterkind(id: string) {
  return { id, name: `Branded Child ${id}`, ageCycles: 5, brand: 'Unterkind' as const, gender: 'male' as const };
}

function playLudiBout(campaign: CampaignState, verdict: SpectacleVerdict, round: number): CampaignState {
  const victim = maleUnterkind(`blood_male_${round}`);
  const ready = { ...campaign, unterkind: [...(campaign.unterkind ?? []).filter((u) => u.id !== victim.id), victim] };
  const state = createCombatEncounter(ready.nations[0], 'gladiator_games', ready, {
    spectator: true,
    spectatorBout: {
      category: 'unterkind_practice',
      fighter: { kind: 'madchen', id: 'heir_blade', name: 'Sexta Vex', heirId: 'heir_blade' },
      victim: { kind: 'unterkind', id: victim.id, name: victim.name, gender: 'male' },
    },
  });
  assert.equal(state.units.find((u) => u.id === 'enemy_bout_unterkind')?.gender, 'male');
  const won = { ...state, phase: 'victory' as const, spectacleVerdict: verdict };
  const outcome = buildCombatOutcome(won, ready);
  assert.ok(outcome.spectatorBout?.boutId, 'each outcome gets a stable settlement id');
  assert.equal(outcome.spectacleVerdict, verdict, 'the chosen thumbs verdict reaches settlement');
  return applyCombatOutcome(ready, outcome);
}

test('the Ludi selects an explicitly male Unterkind and never promotes a female child into First Blood', () => {
  const female = { ...maleUnterkind('unterkind_female'), gender: 'female' as const };
  const male = maleUnterkind('unterkind_male');
  assert.deepEqual(madchenFirstBloodOpponent(fresh({ unterkind: [female, male] })), {
    id: male.id, name: male.name, gender: 'male', fromRoster: true,
  });
  assert.deepEqual(madchenFirstBloodOpponent(fresh({ unterkind: [female] })), {
    id: 'arena_unterkind_orphan', name: 'Unterkind Orphan', gender: 'male', fromRoster: false,
  }, 'the arena provides a male opponent only when no eligible child is in the orphanage');
  const preserved = fresh({
    eugenicsPolicy: { active: true, approvedTraits: [], rejectedTraits: ['silver_tongued'] },
    dynasty: { ...fresh().dynasty, heirs: [
      heir({ id: 'daughter_reject', name: 'Daughter Reject', gender: 'female', inheritedTraitIds: ['silver_tongued'] }),
      heir({ id: 'son_reject', name: 'Son Reject', gender: 'male', inheritedTraitIds: ['silver_tongued'] }),
    ] },
  });
  const branded = sentenceUnfitToOrphanage(preserved);
  assert.equal(branded.ok, true);
  assert.deepEqual(branded.state.unterkind?.map((u) => u.gender), ['female', 'male'], 'eugenics brands a child without changing her or his sex');
});

test('six wins seal the four bloods only with alternating slay and humiliation behind the bloodlust thresholds', () => {
  const id = 'heir_blade';
  const sequence: SpectacleVerdict[] = ['slay', 'humiliate', 'slay', 'humiliate', 'slay', 'humiliate'];
  const expectedCompleted = [1, 2, 2, 3, 3, 4];
  const expectedLust = [22, 30, 38, 46, 54, 62];
  let state = fresh();
  assert.equal(recordMadchenBloodRiteBout(state, id, 'slay', 'before-first-blood'), state, 'verdicts before First Blood cannot count');
  assert.equal(madchenBloodRites(state.dynasty.heirs[0])[0].requirements[0].current, 0);
  for (let i = 0; i < sequence.length; i += 1) {
    state = recordMadchenArenaVictory(state, id);
    state = recordMadchenBloodRiteBout(state, id, sequence[i], `bout-${i + 1}`);
    const after = state.dynasty.heirs[0];
    const record = madchenBloodRiteRecord(after);
    assert.equal(record.completed, expectedCompleted[i], `completed bloods after win ${i + 1}`);
    assert.equal(madchenBloodlust(after), expectedLust[i], `bloodlust after win ${i + 1}`);
    assert.equal(after.madchen?.graduated, false, 'a win before all four bloods never sets Elite');
    if (i === 0) {
      const views = madchenBloodRites(after);
      assert.equal(views[0].completed, true);
      assert.equal(views[1].active, true);
      assert.equal(views[2].locked, true);
      assert.equal(views[1].requirements.find((r) => r.label === 'Bloodlust')?.current, 22);
      const spare = recordMadchenBloodRiteBout(state, id, 'spare', 'bout-spare');
      assert.equal(madchenBloodRiteRecord(spare.dynasty.heirs[0]).fatalities, 1, 'a spare neither adds a fatality nor a humiliation');
      assert.equal(madchenBloodRiteRecord(spare.dynasty.heirs[0]).completed, 1);
    }
  }
  let maxed = state.dynasty.heirs[0];
  assert.deepEqual(MADCHEN_BLOOD_RITES.map((d) => d.number), [1, 2, 3, 4]);
  assert.equal(madchenBloodRitesComplete(maxed), true);
  assert.equal(nextMadchenBloodRite(maxed), null);
  const dup = recordMadchenBloodRiteBout(state, id, 'humiliate', 'bout-6');
  assert.strictEqual(dup, state, 'settling the same bout id twice is a no-op');
  assert.equal(maxed.madchen?.graduated, false, 'rites still need the training latch');
  state = graduateMadchenIfReady(state, id);
  maxed = state.dynasty.heirs[0];
  assert.equal(maxed.madchen?.graduated, true);
  assert.equal(maxed.madchen?.trainingCycles, 4);
});

test('real combat settlements wire slay and humiliation verdicts into the four bloods and graduate her on the sixth', () => {
  let state = fresh();
  const sequence: SpectacleVerdict[] = ['slay', 'humiliate', 'slay', 'humiliate', 'slay', 'humiliate'];
  const expected = [1, 2, 2, 3, 3, 4];
  for (let i = 0; i < sequence.length; i += 1) {
    state = playLudiBout(state, sequence[i], i + 1);
    const girl = state.dynasty.heirs[0];
    assert.equal(madchenBloodRiteRecord(girl).completed, expected[i]);
    assert.equal(girl.madchen?.firstBloodCycle, state.cycle);
    assert.equal(girl.madchen?.graduated, i === sequence.length - 1, 'only the final blood promotes after four drills');
  }
  const elite = state.dynasty.heirs[0];
  assert.equal(madchenBloodlust(elite), 62);
  assert.equal(madchenBloodRiteRecord(elite).humiliations, 3);
  assert.equal(madchenBloodRiteRecord(elite).fatalities, 3);
  assert.equal(madchenBloodRites(elite).every((mission) => mission.completed), true);
});

test('a pre-rites graduate stays Elite and is not sent back down the blood ladder', () => {
  const legacy = fresh({ dynasty: { ...fresh().dynasty, heirs: [heir({ madchen: { enrolled: true, trainingCycles: 4, graduated: true } })] } });
  assert.equal(madchenBloodRiteRecord(legacy.dynasty.heirs[0]).completed, 4);
  assert.equal(nextMadchenBloodRite(legacy.dynasty.heirs[0]), null);
});

test('a win over a female Unterkind feeds bloodlust but cannot open First Blood or count a rite', () => {
  const female = { ...maleUnterkind('blood_female'), gender: 'female' as const };
  const start = fresh({ unterkind: [female] });
  const state = createCombatEncounter(start.nations[0], 'gladiator_games', start, {
    spectator: true,
    spectatorBout: {
      category: 'unterkind_practice',
      fighter: { kind: 'madchen', id: 'heir_blade', name: 'Sexta Vex', heirId: 'heir_blade' },
      victim: { kind: 'unterkind', id: female.id, name: female.name, gender: 'female' },
    },
  });
  assert.equal(state.units.find((u) => u.id === 'enemy_bout_unterkind')?.gender, 'female', 'a stray female victim is not recast as male');
  const won = { ...state, phase: 'victory' as const, spectacleVerdict: 'slay' as const };
  const outcome = buildCombatOutcome(won, start);
  const after = applyCombatOutcome(start, outcome);
  const girl = after.dynasty.heirs[0];
  assert.equal(girl.madchen?.firstBloodCycle, undefined, 'a female Unterkind is not the First Blood opponent');
  assert.equal(madchenBloodlust(girl), 8, 'the win still feeds bloodlust');
  assert.equal(madchenBloodRiteRecord(girl).completed, 0);
  assert.match(after.markusBriefing, /First Blood still awaits/i);
  const falseStart = recordMadchenArenaVictory(start, 'heir_blade', { firstBloodEligible: false });
  assert.equal(falseStart.dynasty.heirs[0].madchen?.firstBloodCycle, undefined);
});
