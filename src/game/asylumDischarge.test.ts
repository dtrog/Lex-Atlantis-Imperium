import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { dischargeInmate } from './benevolenceEngine';
import { psychStateOf, stateOf } from './officePractices';
import { arenaCallingSpectacleSubjects } from './arenaCallings';
import type { AsylumInmate, CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

function inmate(over: Partial<AsylumInmate>): AsylumInmate {
  return {
    id: 'inm1',
    name: 'Kael',
    originKind: 'heir',
    originId: 'heir_kael',
    psyche: 100,
    disorder: 'Paranoid delusions',
    criminalRecord: 40,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: 1,
    ...over,
  };
}

test('W2-PSYCH-01 — a steady, whole inmate is discharged and returns to the household as the same heir', () => {
  const base: CampaignState = { ...createInitialCampaign(PROFILE), dynasty: { ...createInitialCampaign(PROFILE).dynasty, heirs: [] } };
  const withInmate: CampaignState = { ...base, asylumInmates: [inmate({})] };

  const res = dischargeInmate(withInmate, 'inm1');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.state.asylumInmates.length, 0, 'the ward row is gone');
  assert.equal(
    res.state.asylumInmates.some((i) => i.originId === 'heir_kael'),
    false,
    'no asylumInmates row with that originId remains'
  );

  const returned = res.state.dynasty.heirs.find((h) => h.id === 'heir_kael');
  assert.ok(returned, 'the heir is back in the dynasty roster with the same id');
  assert.equal(returned.psychState, 'steady');
  assert.equal(returned.psyche, 100);
  assert.equal(returned.disorder, null);
  assert.equal(returned.name, 'Kael');
  assert.equal(withInmate.asylumInmates.length, 1, 'input state is untouched');

  // The next reading of the person is steady as well.
  assert.equal(psychStateOf(returned.psychState), 'steady');
  assert.ok(res.state.deeds.some((d) => d.kind === 'mercy'), 'a discharge is a mercy deed');
  assert.equal(res.state.markusBriefing, res.message);
  assert.match(res.message, /steady and whole/i);

  // The Psychiatrist's arena spectacle list no longer offers the discharged patient.
  const withCompany: CampaignState = {
    ...base,
    asylumInmates: [inmate({}), inmate({ id: 'inm2', name: 'Mira', originId: 'heir_mira', psyche: 40 })],
  };
  const before = arenaCallingSpectacleSubjects(withCompany, 'psychiatrist').map((s) => s.id);
  assert.deepEqual(before, ['inm1', 'inm2']);
  const after = dischargeInmate(withCompany, 'inm1').state;
  assert.deepEqual(
    arenaCallingSpectacleSubjects(after, 'psychiatrist').map((s) => s.id),
    ['inm2'],
    'the spectacle list is derived from asylumInmates and drops the discharged id'
  );
});

test('W2-PSYCH-01 — below the band and enslaved inmates are refused with the state untouched', () => {
  const base = createInitialCampaign(PROFILE);
  const below: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'inm99', originId: 'heir_99', psyche: 99 })],
  };
  const refused = dischargeInmate(below, 'inm99');
  assert.equal(refused.ok, false);
  assert.equal(refused.state, below, 'refusal returns the same state');
  assert.match(refused.message, /psyche 99\/100/);
  assert.equal(refused.state.asylumInmates.length, 1);

  const owned: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'inm_owned', originId: 'heir_owned', enslaved: true })],
  };
  const ownedRefused = dischargeInmate(owned, 'inm_owned');
  assert.equal(ownedRefused.ok, false);
  assert.equal(ownedRefused.state, owned, 'refusal returns the same state');
  assert.match(ownedRefused.message, /enslaved/);
  assert.equal(ownedRefused.state.asylumInmates.length, 1);

  // A condition that is not steady is refused too, even at full psyche.
  const feral: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'inm_feral', originId: 'heir_feral', psychState: 'feral' })],
  };
  const feralRefused = dischargeInmate(feral, 'inm_feral');
  assert.equal(feralRefused.ok, false);
  assert.equal(feralRefused.state, feral);
  assert.match(feralRefused.message, /not steady/);

  assert.equal(dischargeInmate(base, 'ghost').ok, false);
});

test('W2-PSYCH-01 — a legacy save with no psychState reads steady and discharges', () => {
  const base = createInitialCampaign(PROFILE);
  const legacy: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'inm_legacy', originId: 'heir_legacy' })],
  };
  assert.equal(legacy.asylumInmates[0].psychState, undefined, 'legacy record carries no psychState');
  assert.equal(stateOf(legacy, 'inm_legacy'), 'steady', 'a missing psychState reads as steady');

  const res = dischargeInmate(legacy, 'inm_legacy');
  assert.equal(res.ok, true, res.message);
  const returned = res.state.dynasty.heirs.find((h) => h.id === 'heir_legacy');
  assert.ok(returned);
  assert.equal(returned.psychState, 'steady');
});

test('W2-PSYCH-01 — citizens and spouses return to their own roster, not to somebody else’s', () => {
  const base = createInitialCampaign(PROFILE);
  const citizenInmate: CampaignState = {
    ...base,
    asylumInmates: [inmate({ id: 'inm_cit', name: 'Mira', originKind: 'citizen', originId: 'agent_mira' })],
  };
  const citizen = dischargeInmate(citizenInmate, 'inm_cit');
  assert.equal(citizen.ok, true, citizen.message);
  const agent = citizen.state.autonomousAgents.find((a) => a.id === 'agent_mira');
  assert.ok(agent, 'the citizen re-enters autonomousAgents under the same id');
  assert.equal(agent.psychState, 'steady');
  assert.equal(agent.psyche, 100);
  assert.equal(citizen.state.asylumInmates.length, 0);
  assert.equal(dischargeInmate(citizen.state, 'inm_cit').ok, false);

  const spouseAgentId = base.dynasty.spouseAgentId;
  if (spouseAgentId) {
    const spouseInmate: CampaignState = {
      ...base,
      spouseState: base.spouseState ? { ...base.spouseState, committedToAsylum: true } : base.spouseState,
      asylumInmates: [inmate({ id: 'inm_sp', name: 'Livia', originKind: 'spouse', originId: spouseAgentId })],
    };
    const spouse = dischargeInmate(spouseInmate, 'inm_sp');
    assert.equal(spouse.ok, true, spouse.message);
    assert.equal(spouse.state.spouseState?.committedToAsylum, false, 'the spouse is no longer committed to the ward');
    assert.equal(spouse.state.spouseState?.psychState, 'steady');
    assert.equal(spouse.state.asylumInmates.length, 0);
    assert.equal(spouse.state.dynasty.heirs.length, base.dynasty.heirs.length, 'no stray heir is created for a spouse');
  }
});
