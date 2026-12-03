import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  canPerformAction,
  clearExpiredAuthority,
  grantMissionAuthority,
} from './actionGating';
import { suggestNextOffice } from './polityEngine';
import { developWonderWeapon } from './psychwarEngine';
import { expandPowerPlant } from './diplomacyEngine';
import { setSwarmAutonomyMode, stepSwarmSimulation } from './swarmEngine';
import type { AssignedMission, CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const withOffice = (campaign: CampaignState, office: CampaignState['currentOfficeId']): CampaignState => ({
  ...campaign,
  currentOfficeId: office,
});

test('canPerformAction denies below the required office and grants at/above it', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(canPerformAction(base, 'declare_war').allowed, false, 'aspirans cannot declare war');

  const imperator = withOffice(base, 'imperator');
  assert.equal(canPerformAction(imperator, 'declare_war').allowed, true, 'imperator can declare war');
  assert.equal(canPerformAction(imperator, 'swarm_command').allowed, true, 'imperator commands swarms');

  const custos = withOffice(base, 'custos_umbrae');
  assert.equal(canPerformAction(custos, 'slave_raid').allowed, true, 'custos_umbrae raids');
  assert.equal(canPerformAction(custos, 'declare_war').allowed, false, 'custos_umbrae cannot declare war');
});

test('an imperial mandate temporarily grants the office and expires', () => {
  const base = createInitialCampaign(PROFILE);
  const mission: AssignedMission = {
    id: 'm1',
    issuer: 'imperator',
    issuerName: 'The Imperator',
    designation: 'Iron Writ',
    title: 'The Iron Writ',
    postLocation: 'War Table',
    threat: { score: 40, level: 'strained', causes: [] },
    brief: 'b',
    objectives: [],
    constraints: [],
    deadlineCycle: base.cycle + 5,
    assignedCycle: base.cycle,
    rewardDinarii: 900,
    penaltyOpposition: 8,
    status: 'accepted',
    requiredAuthorityOffice: 'imperator',
  };
  const granted = grantMissionAuthority({ ...base, assignedMission: mission }, mission);
  assert.equal(granted.activeAuthorityGrant!.officeId, 'imperator');
  assert.equal(canPerformAction(granted, 'declare_war').allowed, true, 'mandate grants war authority');

  // Expired by cycle.
  const expired = clearExpiredAuthority({ ...granted, cycle: base.cycle + 6 });
  assert.equal(expired.activeAuthorityGrant, null);
  assert.equal(canPerformAction(expired, 'declare_war').allowed, false);

  // Cleared when the mission completes.
  const completed = clearExpiredAuthority({
    ...granted,
    assignedMission: { ...mission, status: 'completed' },
  });
  assert.equal(completed.activeAuthorityGrant, null);
});

test('wonder weapons and power plants are office-gated', () => {
  const base = createInitialCampaign(PROFILE);
  const blocked = developWonderWeapon(base, 'sonnengewehr');
  assert.equal(blocked.ok, false, 'aspirans cannot develop wonder weapons');

  const imperator = withOffice({ ...base, dinarii: 5000, energyStockpile: 1000 }, 'imperator');
  const allowed = developWonderWeapon(imperator, 'sonnengewehr');
  assert.equal(allowed.ok, true, 'imperator develops wonder weapons');

  const plantBlocked = expandPowerPlant(base, 1);
  assert.equal(plantBlocked.ok, false, 'aspirans cannot expand power plants');
  const scientist = withOffice({ ...base, dinarii: 5000, energyStockpile: 1000 }, 'scientist');
  const plantAllowed = expandPowerPlant(scientist, 1);
  assert.equal(plantAllowed.ok, true, 'scientist expands power plants');
});

test('suggestNextOffice points up the ladder with unmet reasons', () => {
  const base = createInitialCampaign(PROFILE);
  const suggestion = suggestNextOffice(base);
  assert.ok(suggestion, 'there is always a next office to suggest');
  assert.ok(suggestion!.officeId === 'civis' || suggestion!.officeId === 'vetting_agent' || suggestion!.officeId === 'legifer');
  if (!suggestion!.eligible) {
    assert.ok(suggestion!.unmetReasons.length > 0, 'ineligible suggestion lists why');
  }
});

test('swarm commands are gated while autonomous simulation still advances', () => {
  const base = createInitialCampaign(PROFILE);
  const swarmId = base.swarms![0].id;
  const blocked = setSwarmAutonomyMode(base, swarmId, 'player_directed');
  assert.equal(blocked.swarms![0].autonomyMode, base.swarms![0].autonomyMode, 'non-imperator cannot change swarm mode');

  const imperator = withOffice(base, 'imperator');
  const allowed = setSwarmAutonomyMode(imperator, swarmId, 'player_directed');
  assert.equal(allowed.swarms!.find((s) => s.id === swarmId)!.autonomyMode, 'player_directed');

  // Autonomous simulation is untouched by the office gate.
  const stepped = stepSwarmSimulation(base);
  assert.ok(stepped.swarms && stepped.swarms.length > 0, 'swarms still simulate');
});
