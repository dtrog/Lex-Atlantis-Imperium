import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  BATTLE_XP_WIN,
  fighterLevel,
  fighterPowerBonus,
  getFighterCombatStats,
  grantDeployedFighterXp,
  grantFighterXp,
} from './fighterProgression';
import { snapshotFighter, startTournament, resolveTournament } from './arenaTournamentEngine';
import { createCombatEncounter } from './combatEngine';
import type { CampaignState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const STATS = { might: 7, agility: 6, intellect: 5, charisma: 5, cunning: 5, resilience: 8 };

function withChild(campaign: CampaignState): CampaignState {
  const heir: DynastyHeir = {
    id: 'heir_test_augustus',
    name: 'Augustus Minor',
    gender: 'male',
    stats: STATS,
    generation: 2,
    bornCycle: campaign.cycle,
    ageCycles: 3,
    parentSpouseName: 'Livia',
    inheritedTraitIds: [],
    potentialStats: { might: 1 },
    doctrineFocus: 'Martial',
    isDesignatedHeir: true,
    tutoringLevel: 1,
    affinity: 50,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
  };
  return {
    ...campaign,
    dynasty: { ...campaign.dynasty, spouseAgentId: 'agent_spouse_livia', spouseName: 'Livia', heirs: [heir] },
  };
}

function withSlave(campaign: CampaignState): CampaignState {
  return {
    ...campaign,
    slaves: [
      {
        id: 'slave_test_draven',
        name: 'Draven the Pit-Fighter',
        gender: 'male',
        origin: 'Barbarian Raid',
        capturedCycle: campaign.cycle,
        stats: STATS,
        working: false,
        health: 90,
        workRate: 40,
        rations: 'full',
      },
    ],
  };
}

test('level and power bonus follow the XP curve', () => {
  assert.equal(fighterLevel(0), 1);
  assert.equal(fighterLevel(99), 1);
  assert.equal(fighterLevel(100), 2);
  assert.equal(fighterLevel(250), 3);
  assert.equal(fighterPowerBonus(1), 0);
  assert.equal(fighterPowerBonus(3), 6);
});

test('grantFighterXp writes experience onto the owning roster per kind', () => {
  const base = withSlave(withChild(createInitialCampaign(PROFILE)));
  const beastId = base.pets.find((p) => p.tamed)!.id;

  let s = grantFighterXp(base, 'beast', beastId, 150);
  assert.equal(s.pets.find((p) => p.id === beastId)!.combatLevel, 2);

  s = grantFighterXp(base, 'child', 'heir_test_augustus', 100);
  assert.equal(s.dynasty.heirs[0].combatLevel, 2);

  const spouseAgentId = base.autonomousAgents[0].id;
  s = grantFighterXp(base, 'spouse', spouseAgentId, 100);
  assert.equal(s.autonomousAgents.find((a) => a.id === spouseAgentId)!.combatLevel, 2);

  s = grantFighterXp(base, 'slave', 'slave_test_draven', 100);
  assert.equal(s.slaves[0].combatLevel, 2);
});

test('getFighterCombatStats returns live stats plus level bonus, null when missing', () => {
  const base = withSlave(createInitialCampaign(PROFILE));
  const slaveId = 'slave_test_draven';
  const before = getFighterCombatStats(base, 'slave', slaveId)!;
  assert.ok(before.attack > 0 && before.maxHp > 0);

  const leveled = grantFighterXp(base, 'slave', slaveId, 100);
  const after = getFighterCombatStats(leveled, 'slave', slaveId)!;
  assert.equal(after.attack, before.attack + 3, 'level bonus added to attack');
  assert.equal(after.maxHp, before.maxHp + 3, 'level bonus added to maxHp');

  assert.equal(getFighterCombatStats(base, 'slave', 'missing'), null);
});

test('grantDeployedFighterXp grants to the full battle retinue', () => {
  const base = {
    ...withSlave(withChild(createInitialCampaign(PROFILE))),
    activePetId: createInitialCampaign(PROFILE).pets.find((p) => p.tamed)!.id,
    activeAllySupport: { id: 'heir_test_augustus', name: 'Augustus Minor', roleTag: 'Child', source: 'Child' as const, attack: 10, maxHp: 50 },
    activeSlaveId: 'slave_test_draven',
  };
  const out = grantDeployedFighterXp(base, true);
  assert.equal(out.pets.find((p) => p.id === base.activePetId)!.combatXp, BATTLE_XP_WIN);
  assert.equal(out.dynasty.heirs[0].combatXp, BATTLE_XP_WIN);
  assert.equal(out.slaves[0].combatXp, BATTLE_XP_WIN);
});

test('snapshotFighter power includes combat level bonus', () => {
  const base = withSlave(createInitialCampaign(PROFILE));
  const slaveId = 'slave_test_draven';
  const before = snapshotFighter(base, 'slave', slaveId)!.power;
  const leveled = grantFighterXp(base, 'slave', slaveId, 100);
  const after = snapshotFighter(leveled, 'slave', slaveId)!.power;
  assert.equal(after, before + 3);
});

test('createCombatEncounter deploys an enslaved fighter as an npc unit', () => {
  const base = { ...withSlave(createInitialCampaign(PROFILE)), activeSlaveId: 'slave_test_draven' };
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const state = createCombatEncounter(nation, 'siege', base);
  const slaveUnit = state.units.find((u) => u.id === 'slave_slave_test_draven');
  assert.ok(slaveUnit, 'slave unit deployed');
  assert.equal(slaveUnit!.controller, 'npc');
  assert.equal(slaveUnit!.faction, 'player');
});

test('arena tournament resolution grants experience to the player fighter', () => {
  const base = createInitialCampaign(PROFILE);
  const beast = base.pets.find((p) => p.tamed)!;
  const started = startTournament(base, 'beast_venatio', `beast:${beast.id}`, 100);
  assert.ok(started.ok);
  const resolved = resolveTournament(started.state);
  const fighter = resolved.state.pets.find((p) => p.id === beast.id)!;
  assert.ok((fighter.combatXp ?? 0) > 0, 'tournament fighter earned XP');
});
