import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { computePublicMood, publicMoodLine } from './npcSentiment';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

test('public mood: virtue and peace earn trust; surveillance and hunger breed fear and resentment', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const good: CampaignState = {
    ...base,
    ethicalScore: 80,
    stateControl: 10,
    oppositionPower: 5,
    legioHunger: 0,
    imperialSuspicion: 0,
    imperatorWickedness: -30,
    alignment: { ...base.alignment, tyranny: 0, symbiosis: 60, ethicalDebt: 0 },
  };
  const bad: CampaignState = {
    ...base,
    ethicalScore: -80,
    stateControl: 90,
    oppositionPower: 80,
    legioHunger: 80,
    imperialSuspicion: 70,
    imperatorWickedness: 80,
    alignment: { ...base.alignment, tyranny: 70, symbiosis: 0, ethicalDebt: 60 },
  };
  const gm = computePublicMood(good);
  const bm = computePublicMood(bad);
  assert.ok(gm.trust > bm.trust, 'virtue earns trust');
  assert.ok(bm.fear > gm.fear, 'surveillance + terror breeds fear');
  assert.ok(bm.resentment > gm.resentment, 'grievance breeds resentment');
  assert.equal(gm.dominant, 'trust');
  assert.ok(bm.dominant === 'fear' || bm.dominant === 'resentment', 'a cruel, hungry realm is feared or resented');
});

test('stateControl is now consumed: raising surveillance shifts the mood', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const low = computePublicMood({ ...base, stateControl: 10 });
  const high = computePublicMood({ ...base, stateControl: 90 });
  assert.ok(high.fear > low.fear, 'surveillance raises fear');
  assert.ok(high.trust < low.trust, 'surveillance erodes trust');
});

test('publicMoodLine is silent on quiet cycles and speaks when the mood is intense', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const quiet = publicMoodLine({
    ...base,
    cycle: 1,
    ethicalScore: 0,
    stateControl: 0,
    oppositionPower: 40,
    legioHunger: 0,
    imperialSuspicion: 0,
    imperatorWickedness: 0,
    alignment: { ...base.alignment, tyranny: 0, symbiosis: 0, ethicalDebt: 0 },
  });
  assert.equal(quiet, null, 'quiet, unremarkable cycle stays silent');

  const trustful = publicMoodLine({
    ...base,
    cycle: 4,
    ethicalScore: 80,
    stateControl: 10,
    oppositionPower: 2,
    legioHunger: 0,
    imperialSuspicion: 0,
    imperatorWickedness: -20,
    alignment: { ...base.alignment, tyranny: 0, symbiosis: 80, ethicalDebt: 0 },
  });
  assert.equal(typeof trustful, 'string');
  assert.ok(trustful!.includes('affection'), 'a trusted realm speaks of affection');
});
