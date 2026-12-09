import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign, hasLegislativeAuthority, petitionLaw } from './strategyEngine';
import { isSpeculator, SPECULATOR_STATE_CONTROL_GAIN, stepStateSecurity } from './stateSecurityEngine';
import { forceMarkusTakeover } from './markusTutorEngine';
import { DOCTRINAL_OFFICES } from './polityEngine';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const base = (): CampaignState => createInitialCampaign(PROFILE);

test('the Speculator (State Security Commission) office exists', () => {
  const office = DOCTRINAL_OFFICES.find((o) => o.id === 'speculator');
  assert.ok(office, 'the State Security agent office is registered');
  assert.match(office!.councilBody, /Commissio Securitatis/i);
});

test('holding the Speculator office tightens State Control each cycle', () => {
  const b = base();
  assert.equal(isSpeculator(b), false);
  const spec: CampaignState = { ...b, currentOfficeId: 'speculator' };
  const next = stepStateSecurity(spec);
  assert.equal(next.stateControl, (spec.stateControl ?? 0) + SPECULATOR_STATE_CONTROL_GAIN);
  assert.equal(stepStateSecurity(b), b, 'no-op without the office');
});

test('forceMarkusTakeover installs Markus and records the old companion (idempotent)', () => {
  const taken = forceMarkusTakeover(base());
  assert.equal(taken.profile.companionId, 'markus');
  assert.equal(taken.markusAttention?.takenOver, true);
  assert.equal(taken.markusTakeover?.previousCompanionId, 'sentinel');
  assert.equal(forceMarkusTakeover(taken), taken, 'idempotent');
});

test('legislation: only the Legifer/Imperator draft directly; everyone else petitions', () => {
  const start: CampaignState = { ...base(), dinarii: 5000 };
  assert.equal(hasLegislativeAuthority(start), false);
  assert.equal(hasLegislativeAuthority({ ...start, currentOfficeId: 'legifer' }), true);
  assert.equal(hasLegislativeAuthority({ ...start, currentOfficeId: 'imperator' }), true);

  // A realm without leverage is declined — but the petition fee is still spent.
  const lowDom = petitionLaw({ ...start, dominance: 5 }, 'law_mimetic_incursion');
  assert.ok(!lowDom.enactedLawIds.includes('law_mimetic_incursion'));
  assert.equal(lowDom.dinarii, start.dinarii - 120, 'the petition fee is spent');

  // A realm of sufficient leverage enacts the law through the petition.
  const enacted = petitionLaw({ ...start, dominance: 40 }, 'law_mimetic_incursion');
  assert.ok(enacted.enactedLawIds.includes('law_mimetic_incursion'));
});
