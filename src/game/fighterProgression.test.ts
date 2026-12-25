// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import {
  BATTLE_XP_WIN,
  fighterLegendByname,
  fighterLevel,
  fighterLethality,
  fighterPowerBonus,
  getFighterCombatStats,
  grantDeployedFighterXp,
  grantFighterXp,
  madchenLegendByname,
} from './fighterProgression';
import { createCombatEncounter } from './combatEngine';
import type { CampaignState, DynastyHeir, MadchenOperationRecord } from './types';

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

/** A Mädchen child heir builder shared by the Wave 103 gladius / legend cases. */
function madchenChild(
  base: CampaignState,
  id: string,
  madchen?: DynastyHeir['madchen'],
  combatLevel?: number,
): DynastyHeir {
  return {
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
    ...(combatLevel !== undefined ? { combatLevel } : {}),
    madchen,
  };
}

/** A ledger of successful sabotage operations for legend-ladder tests. */
function sabotageOps(count: number): MadchenOperationRecord[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `op_${i}`,
    kind: 'sabotage' as const,
    targetId: 'n_test',
    targetName: 'Test',
    cycle: i + 1,
    success: true,
  }));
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
  ['the gladius discipline adds an effective combat level for every two levels', () => {
  const base = createInitialCampaign(PROFILE);
  const madchen = (gladius: number, graduated = false): NonNullable<DynastyHeir['madchen']> => ({
    enrolled: true,
    trainingCycles: gladius,
    graduated,
    disciplines: { gladius, silence: 0, venom: 0, beastmastery: 0 },
  });
  const heirs = [
    madchenChild(base, 'heir_plain'),
    madchenChild(base, 'heir_g1', madchen(1)),
    madchenChild(base, 'heir_g2', madchen(2)),
    madchenChild(base, 'heir_g3', madchen(3)),
    madchenChild(base, 'heir_g4', madchen(4)),
    madchenChild(base, 'heir_elite3', { ...madchen(4, true) }, 3),
    madchenChild(base, 'heir_veteran3', undefined, 3),
  ];
  const campaign: CampaignState = { ...base, dynasty: { ...base.dynasty, heirs } };
  const stats = (id: string) => getFighterCombatStats(campaign, 'child', id)!;
  const plain = stats('heir_plain');

  assert.equal(stats('heir_g1').attack, plain.attack, 'gladius 1 adds no effective level yet');
  assert.equal(stats('heir_g1').maxHp, plain.maxHp);
  assert.equal(stats('heir_g2').attack, plain.attack + 3, 'gladius 2 → +1 effective level → +3 attack');
  assert.equal(stats('heir_g2').maxHp, plain.maxHp + 3, 'gladius 2 → +3 maxHp');
  assert.equal(stats('heir_g3').attack, plain.attack + 3, 'gladius 3 stays at +1 effective level');
  assert.equal(stats('heir_g4').attack, plain.attack + 6, 'gladius 4 → +2 effective levels → +6 attack');
  assert.equal(stats('heir_g4').maxHp, plain.maxHp + 6, 'gladius 4 → +6 maxHp');
  assert.equal(
    stats('heir_elite3').attack - stats('heir_veteran3').attack,
    6 + 8,
    'at combatLevel 3 the gladius mastery (+6) and the Elite bonus (+8) stack without double-counting'
  );
  // The discipline survives an XP grant and keeps its effective-level bonus.
  const trained = grantFighterXp(campaign, 'child', 'heir_g4', 100);
  assert.equal(trained.dynasty.heirs.find((h) => h.id === 'heir_g4')!.madchen?.disciplines?.gladius, 4);
  const leveled = getFighterCombatStats(trained, 'child', 'heir_g4')!;
  assert.equal(leveled.attack, stats('heir_g4').attack + 3, 'combatLevel 1 → 2 adds +3 on top of the gladius bonus');
}],
  ['legend bynames ascend with rank and stay off candidates and other fighters', () => {
  const base = createInitialCampaign(PROFILE);
  const mk = (id: string, madchen?: DynastyHeir['madchen']): DynastyHeir => madchenChild(base, id, madchen);
  const baseMadchen = { enrolled: true, trainingCycles: 4, graduated: true };
  const heirs = [
    mk('heir_knife', baseMadchen),
    mk('heir_silent', { ...baseMadchen, operations: sabotageOps(5) }),
    mk('heir_night', { ...baseMadchen, operations: sabotageOps(15) }),
    mk('heir_legend', { ...baseMadchen, operations: sabotageOps(30) }),
    mk('heir_candidate', { enrolled: true, trainingCycles: 4, graduated: false, operations: sabotageOps(40) }),
    mk('heir_plain_legend'),
  ];
  const campaign: CampaignState = { ...base, dynasty: { ...base.dynasty, heirs } };

  assert.equal(madchenLegendByname(campaign, 'heir_knife'), 'the Knife');
  assert.equal(madchenLegendByname(campaign, 'heir_silent'), 'the Silent Knife');
  assert.equal(madchenLegendByname(campaign, 'heir_night'), 'the Night Regulator');
  assert.equal(madchenLegendByname(campaign, 'heir_legend'), 'the Legend');
  assert.equal(madchenLegendByname(campaign, 'heir_candidate'), null, 'a candidate with 40 ops carries no byname');
  assert.equal(madchenLegendByname(campaign, 'heir_plain_legend'), null, 'a non-Mädchen heir carries no byname');
  assert.equal(madchenLegendByname(campaign, 'no_such_heir'), null);

  assert.equal(fighterLegendByname(campaign, 'child', 'heir_legend'), 'the Legend');
  assert.equal(fighterLegendByname(campaign, 'child', 'heir_candidate'), null);
  assert.equal(fighterLegendByname(campaign, 'slave', 'heir_legend'), null, 'the byname helper never labels non-child kinds');
  assert.equal(fighterLegendByname(campaign, 'spouse', 'heir_knife'), null);
}],
];









test('fighterProgression.test.ts — 11 cases', async () => {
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
