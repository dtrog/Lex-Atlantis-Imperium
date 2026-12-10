import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { startTournament } from './arenaTournamentEngine';
import { sentenceUnfitToOrphanage } from './eugenicsEngine';
import type { AsylumInmate, CampaignState, DynastyHeir, UnterkindChild } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

test('the asylum, war captives and Unterkind can be sent to the sand', () => {
  const base = createInitialCampaign(PROFILE);
  const inmate: AsylumInmate = {
    id: 'inmate_a',
    name: 'Mad Livia',
    originKind: 'citizen',
    originId: 'c1',
    psyche: 20,
    disorder: 'Paranoia',
    criminalRecord: 60,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 0,
  };
  const prisoner = {
    id: 'pr_cap',
    name: 'Vex the Captive',
    originNationId: 'europa',
    originNationName: 'Europa',
    source: 'siege' as const,
    capturedCycle: 0,
    infoValue: 40,
    broken: false,
  };
  const unterkind: UnterkindChild = { id: 'unterkind_x', name: 'Branded Child', ageCycles: 5, brand: 'Unterkind' };
  const campaign: CampaignState = {
    ...base,
    dinarii: 1000,
    asylumInmates: [inmate],
    prisoners: [prisoner],
    unterkind: [unterkind],
  };

  const cases = [
    ['ludi_asyli', 'asylum:inmate_a'],
    ['captivi_arena', 'prisoner:pr_cap'],
    ['unterkind_practice', 'unterkind:unterkind_x'],
  ] as const;
  for (const [category, key] of cases) {
    const res = startTournament(campaign, category, key, 20);
    assert.equal(res.ok, true, `${category}: ${res.message}`);
    assert.equal(res.tournament!.lethal, true, `${category} is lethal`);
  }
});

test('eugenics brands unfit children UNTERKIND and sends them to the orphanage', () => {
  const base = createInitialCampaign(PROFILE);
  const heir: DynastyHeir = {
    id: 'heir_u',
    name: 'Unfit Child',
    gender: 'male',
    stats: { might: 4, agility: 4, intellect: 4, charisma: 4, cunning: 4, resilience: 4 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 2,
    parentSpouseName: 'X',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: false,
    tutoringLevel: 0,
    affinity: 40,
    politicalStance: 'Civic Reform',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
  };
  const res = sentenceUnfitToOrphanage({
    ...base,
    eugenicsPolicy: { active: true, approvedTraits: ['iron_blooded'], rejectedTraits: [] },
    dynasty: { ...base.dynasty, heirs: [heir] },
  });
  assert.equal(res.ok, true, res.message);
  assert.equal(res.state.unterkind?.length, 1);
  assert.equal(res.state.unterkind?.[0].brand, 'Unterkind');
  assert.equal(res.state.unterkind?.[0].name, 'Unfit Child');
  assert.equal(res.state.dynasty.heirs.length, 0, 'the branded child leaves the dynasty');
});
