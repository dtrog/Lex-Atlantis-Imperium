import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { buildSwarmAgentGuide, describeSwarmDomain } from './companionGuide';
import { getActiveCompanionDef } from './companionLore';
import type { CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const fresh = (): CampaignState => createInitialCampaign(PROFILE);

test('the companion guide explains swarms and agents in the companion voice', () => {
  const state = fresh();
  const guide = buildSwarmAgentGuide(state);
  const companion = getActiveCompanionDef(state);

  assert.equal(guide.companionName, companion.codeName);
  assert.ok(guide.steps.length >= 8, 'a full guided tour');
  assert.ok(guide.intro.includes(companion.codeName), 'intro is spoken by the companion');

  for (const step of guide.steps) {
    assert.ok(step.title.length > 0);
    assert.ok(step.body.length > 40, `step ${step.id} has substantive body`);
    assert.ok(step.tip.length > 0);
  }

  const ids = guide.steps.map((s) => s.id);
  for (const required of ['what', 'taskforces', 'agents', 'autonomy', 'operations', 'bft', 'handoffs', 'cadre', 'next']) {
    assert.ok(ids.includes(required), `guide covers ${required}`);
  }
});

test('the guide is grounded in the live campaign (task forces + operatives)', () => {
  const state = fresh();
  const guide = buildSwarmAgentGuide(state);
  const taskForceStep = guide.steps.find((s) => s.id === 'taskforces')!;
  // Seeded campaign has the three task forces.
  assert.ok(/TF-UMBRA|TF-LEX|TF-MORUM/.test(taskForceStep.body), 'names the seeded task forces');

  const cadre = guide.steps.find((s) => s.id === 'cadre')!;
  assert.ok(/Operative Cadre/i.test(cadre.title));
  assert.match(cadre.body, /Interrogator|Saboteur|Zersetzer/);
});

test('swarm domains are described in plain purpose language', () => {
  assert.match(describeSwarmDomain('geopolitics'), /destabilis/i);
  assert.match(describeSwarmDomain('council'), /statutory|BFT|scandal/i);
  assert.match(describeSwarmDomain('polity'), /symbiosis|provenance|sanctuar/i);
});
