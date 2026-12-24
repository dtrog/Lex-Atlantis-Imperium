// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  canLaunchCombatMission,
  canPerformAction,
  canPerformStageGatedAction,
  clearExpiredAuthority,
  deriveProgressionStage,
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['canPerformAction denies below the required office and grants at/above it', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(canPerformAction(base, 'declare_war').allowed, false, 'aspirans cannot declare war');

  const imperator = withOffice(base, 'imperator');
  assert.equal(canPerformAction(imperator, 'declare_war').allowed, true, 'imperator can declare war');
  assert.equal(canPerformAction(imperator, 'swarm_command').allowed, true, 'imperator commands swarms');

  const custos = withOffice(base, 'custos_umbrae');
  assert.equal(canPerformAction(custos, 'spy_mission').allowed, true, 'custos_umbrae runs spy missions');
  assert.equal(canPerformAction(custos, 'declare_war').allowed, false, 'custos_umbrae cannot declare war');
  // Slave raids are civilian/delegated work and are deliberately not office-gated.
  assert.equal(canPerformAction(base, 'declare_war').allowed, false, 'slave raids need no office');
}],
  ['an imperial mandate temporarily grants the office and expires', () => {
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
}],
  ['wonder weapons and power plants are office-gated', () => {
  const base = createInitialCampaign(PROFILE);
  const blocked = developWonderWeapon(base, 'sonnengewehr');
  assert.equal(blocked.ok, false, 'aspirans cannot develop wonder weapons');

  const imperator = withOffice({ ...base, dinarii: 5000, energyStockpile: 1000 }, 'imperator');
  const allowed = developWonderWeapon(imperator, 'sonnengewehr');
  assert.equal(allowed.ok, true, 'imperator develops wonder weapons');

  // The Trial of Spirit gates the energy grid: an unvetted aspirans cannot
  // build even the first Aether Coil. Once vetted, Tier 1 is civilian work;
  // tiers 2-5 remain Scientist (or Imperator) works.
  const unvettedCoil = expandPowerPlant(base, 1);
  assert.equal(unvettedCoil.ok, false, 'unvetted aspirans cannot build the first Aether Coil');

  const vetted: CampaignState = { ...base, vetting: { ...base.vetting, completed: true } };
  const civicCoil = expandPowerPlant(vetted, 1);
  assert.equal(civicCoil.ok, true, 'a vetted citizen may build the first Aether Coil');
  const plantBlocked = expandPowerPlant(civicCoil.state, 2);
  assert.equal(plantBlocked.ok, false, 'a vetted citizen without the Scientist seat cannot expand to tier 2');
  const scientist = withOffice(
    { ...base, vetting: { ...base.vetting, completed: true }, dinarii: 5000, energyStockpile: 1000 },
    'scientist'
  );
  const scientistCoil = expandPowerPlant(scientist, 1);
  assert.equal(scientistCoil.ok, true, 'scientist builds the first Aether Coil');
  const plantAllowed = expandPowerPlant(scientistCoil.state, 2);
  assert.equal(plantAllowed.ok, true, 'scientist expands power plants beyond tier 1');
}],
  ['suggestNextOffice points up the ladder with unmet reasons', () => {
  const base = createInitialCampaign(PROFILE);
  const suggestion = suggestNextOffice(base);
  assert.ok(suggestion, 'there is always a next office to suggest');
  assert.ok(suggestion!.officeId === 'civis' || suggestion!.officeId === 'vetting_agent' || suggestion!.officeId === 'legifer');
  if (!suggestion!.eligible) {
    assert.ok(suggestion!.unmetReasons.length > 0, 'ineligible suggestion lists why');
  }
}],
  ['swarm commands are gated while autonomous simulation still advances', () => {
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
}],
  ['an authority grant with a corrupt expiry expires instead of becoming permanent authority', () => {
  const base = createInitialCampaign(PROFILE);
  const mission: AssignedMission = {
    id: 'm_corrupt',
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

  // A JSON round-trip of NaN becomes null; a hand-edited save can carry
  // "never"/missing expiries. None of these may grant permanent authority.
  const corruptGrant = {
    ...base,
    cycle: base.cycle + 50,
    assignedMission: mission,
    activeAuthorityGrant: {
      officeId: 'imperator' as const,
      grantedBy: 'imperator' as const,
      missionId: 'm_corrupt',
      expiresCycle: Number.NaN,
    },
  };
  assert.equal(
    clearExpiredAuthority(corruptGrant).activeAuthorityGrant,
    null,
    'a grant with an unreadable expiry must be cleared'
  );
  assert.equal(canPerformAction(corruptGrant, 'declare_war').allowed, false);

  // Accepting a mission whose deadline is corrupt must not mint a grant with
  // an unreadable expiry either: it is bounded to the current cycle.
  const noDeadline = { ...base, assignedMission: { ...mission, deadlineCycle: Number.NaN } };
  const granted = grantMissionAuthority(noDeadline, noDeadline.assignedMission!);
  const grant = granted.activeAuthorityGrant;
  assert.ok(grant, 'the mission still confers authority');
  assert.ok(Number.isFinite(grant!.expiresCycle), 'the grant expiry is always a finite cycle');
  assert.equal(grant!.expiresCycle, base.cycle, 'a missing deadline is bounded to the current cycle');
}],
  ['a Rank 3 office already held keeps the Domus stage after stepping down a seat', () => {
  const base = createInitialCampaign(PROFILE);
  const heldRank3: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'legifer', // rank 3
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent', 'legifer'],
    dominance: 0,
    cycle: 1,
    courtship: undefined,
    dynasty: { ...base.dynasty, spouseAgentId: null, spouseName: null, heirs: [] },
  };
  assert.equal(deriveProgressionStage(heldRank3), 'domus', 'a Rank 3 seat unlocks Domus');

  // Switching from Legifer to the Rank 2 Vetting Agent must not demote an
  // already-earned stage ("offices already held stay earned").
  const steppedDown: CampaignState = { ...heldRank3, currentOfficeId: 'vetting_agent' };
  assert.equal(
    deriveProgressionStage(steppedDown),
    'domus',
    'the highest held rank, not the current seat, gates Domus'
  );
}],
  ['stage-gated combat and imperial actions reject pre-vetting bypasses', () => {
  const base = createInitialCampaign(PROFILE);
  assert.equal(canLaunchCombatMission(base, 'vetting_duel').allowed, true);
  assert.equal(canLaunchCombatMission(base, 'assassination').allowed, false);
  assert.equal(canLaunchCombatMission(base, 'brawl').allowed, false);

  const tamperedImperator = withOffice(base, 'imperator');
  assert.equal(
    canPerformStageGatedAction(tamperedImperator, 'declare_war').allowed,
    false,
    'unvetted save cannot execute stage-gated imperial actions'
  );

  const vettedCitizen: CampaignState = {
    ...base,
    vetting: { ...base.vetting, completed: true },
    currentOfficeId: 'civis',
    dominance: 20,
    cycle: 1,
  };
  assert.equal(canLaunchCombatMission(vettedCitizen, 'brawl').allowed, true);
  assert.equal(canLaunchCombatMission(vettedCitizen, 'siege').allowed, false);

  const magistrate: CampaignState = { ...vettedCitizen, currentOfficeId: 'vetting_agent' };
  assert.equal(canLaunchCombatMission(magistrate, 'siege').allowed, true);
  assert.equal(canLaunchCombatMission(magistrate, 'gladiator_games').allowed, true);
}],
];








test('roleGating.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'roleGating.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
