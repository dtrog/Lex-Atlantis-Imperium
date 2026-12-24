// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  BATTLE_XP_WIN,
  fighterLevel,
  fighterLethality,
  fighterPowerBonus,
  getFighterCombatStats,
  grantDeployedFighterXp,
  grantFighterXp,
} from './fighterProgression';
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

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['level and power bonus follow the XP curve', () => {
  assert.equal(fighterLevel(0), 1);
  assert.equal(fighterLevel(99), 1);
  assert.equal(fighterLevel(100), 2);
  assert.equal(fighterLevel(250), 3);
  assert.equal(fighterPowerBonus(1), 0);
  assert.equal(fighterPowerBonus(3), 6);
}],
  ['grantFighterXp writes experience onto the owning roster per kind', () => {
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
}],
  ['getFighterCombatStats returns live stats plus level bonus, null when missing', () => {
  const base = withSlave(createInitialCampaign(PROFILE));
  const slaveId = 'slave_test_draven';
  const before = getFighterCombatStats(base, 'slave', slaveId)!;
  assert.ok(before.attack > 0 && before.maxHp > 0);

  const leveled = grantFighterXp(base, 'slave', slaveId, 100);
  const after = getFighterCombatStats(leveled, 'slave', slaveId)!;
  assert.equal(after.attack, before.attack + 3, 'level bonus added to attack');
  assert.equal(after.maxHp, before.maxHp + 3, 'level bonus added to maxHp');

  assert.equal(getFighterCombatStats(base, 'slave', 'missing'), null);
}],
  ['grantDeployedFighterXp grants to the full battle retinue', () => {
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
}],
  ['createCombatEncounter deploys an enslaved fighter as an npc unit', () => {
  const base = { ...withSlave(createInitialCampaign(PROFILE)), activeSlaveId: 'slave_test_draven' };
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const state = createCombatEncounter(nation, 'siege', base);
  const slaveUnit = state.units.find((u) => u.id === 'slave_slave_test_draven');
  assert.ok(slaveUnit, 'slave unit deployed');
  assert.equal(slaveUnit!.controller, 'npc');
  assert.equal(slaveUnit!.faction, 'player');
}],
  ['fighterLethality ranks consorts, heirs and graduated Mädchen', () => {
  assert.equal(fighterLethality('madchen', true), 0.08);
  assert.equal(fighterLethality('madchen', false), 0);
  assert.equal(fighterLethality('heir', false), 0.15);
  assert.equal(fighterLethality('heir', true), 0.15);
  assert.equal(fighterLethality('consort', false), 0.15);
}],
  ['a graduated Mädchen adds +8 attack and HP to child combat stats', () => {
  const base = createInitialCampaign(PROFILE);
  const makeHeir = (id: string, madchen?: DynastyHeir['madchen']): DynastyHeir => ({
    id,
    name: 'Julia Vex',
    gender: 'female',
    stats: STATS,
    generation: 2,
    bornCycle: base.cycle,
    ageCycles: 4,
    parentSpouseName: 'Livia',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial',
    isDesignatedHeir: false,
    tutoringLevel: 1,
    affinity: 50,
    politicalStance: 'Iron Tyranny',
    autonomyMood: 'Harmonious',
    willingToJoinMission: true,
    madchen,
  });
  const plain = makeHeir('heir_plain');
  const graduated = makeHeir('heir_graduated', { enrolled: true, trainingCycles: 4, graduated: true });
  const campaign = { ...base, dynasty: { ...base.dynasty, heirs: [plain, graduated] } };

  const a = getFighterCombatStats(campaign, 'child', 'heir_plain')!;
  const b = getFighterCombatStats(campaign, 'child', 'heir_graduated')!;
  assert.equal(b.attack, a.attack + 8, '+8 attack for a graduated Mädchen');
  assert.equal(b.maxHp, a.maxHp + 8, '+8 HP for a graduated Mädchen');
}],
  ['old saves without tutoring data keep finite child combat stats', () => {
  const base = withChild(createInitialCampaign(PROFILE));
  const raw: Partial<DynastyHeir> = { ...base.dynasty.heirs[0] };
  delete raw.tutoringLevel;
  const campaign: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, heirs: [raw as DynastyHeir] },
  };
  const stats = getFighterCombatStats(campaign, 'child', 'heir_test_augustus')!;
  assert.ok(Number.isFinite(stats.attack), `attack became ${stats.attack}`);
  assert.ok(Number.isFinite(stats.maxHp), `maxHp became ${stats.maxHp}`);
}],
  ['non-finite XP is ignored instead of poisoning the fighter level', () => {
  const base = withChild(createInitialCampaign(PROFILE));
  const after = grantFighterXp(base, 'child', 'heir_test_augustus', Number.NaN);
  assert.equal(after, base, 'a broken XP award leaves the campaign untouched');
  assert.equal(fighterLevel(Number.NaN), 1);
}],
];









test('fighterProgression.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'fighterProgression.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
