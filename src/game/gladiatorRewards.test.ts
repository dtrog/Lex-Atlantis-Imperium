// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { initialSpouseState } from './spouseDynamics';
import type { CampaignState, CombatOutcome, MissionType } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const gladiatorOutcome = (victory: boolean, xpEarned: number, dinariiEarned: number): CombatOutcome => ({
  victory,
  nationId: 'europa',
  missionType: 'gladiator_games' as MissionType,
  turnsTaken: 5,
  combosTriggered: 1,
  enemiesDefeated: victory ? 2 : 0,
  regulatorsAssassinated: 0,
  xpEarned,
  dinariiEarned,
  lootDrop: null,
  materialsEarned: {},
});

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['gladiator victory grants XP, income, Dominance and a win', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const next = applyCombatOutcome(base, gladiatorOutcome(true, 150, 230));

  assert.ok(next.xp > base.xp, 'gladiator combat grants experience');
  assert.ok(next.dinarii > base.dinarii, 'gladiator combat grants income');
  assert.ok(next.dominance > base.dominance, 'gladiator victory raises Dominance');
  assert.equal(next.gladiatorWins, base.gladiatorWins + 1, 'arena win is recorded');
  assert.ok(next.civicSkills.brawling > base.civicSkills.brawling, 'brawling sharpens');
}],
  ['gladiator defeat still grants a purse and experience', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const next = applyCombatOutcome(base, gladiatorOutcome(false, 25, 0));

  assert.equal(next.xp, base.xp + 25, 'a lost fight still teaches (XP)');
  assert.ok(next.dinarii > base.dinarii, 'a lost fight still pays a consolation purse');
  assert.ok(next.dominance < base.dominance, 'but the crowd sees you lose');
  assert.ok(next.civicSkills.brawling > base.civicSkills.brawling, 'and you still learn brawling');
}],
  ['leveling up grants the sovereign more Action Points (capped at 6)', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const nation = base.nations.find((n) => n.stance === 'hostile')!;
  const heroMaxAp = (level: number) => Math.min(6, 2 + Math.floor(level / 3));

  const lvl1 = createCombatEncounter(nation, 'gladiator_games', { ...base, level: 1 });
  assert.equal(lvl1.units.find((u) => u.id === 'hero')!.maxAp, heroMaxAp(1), 'level 1 → 2 AP');

  const lvl3 = createCombatEncounter(nation, 'gladiator_games', { ...base, level: 3 });
  assert.equal(lvl3.units.find((u) => u.id === 'hero')!.maxAp, heroMaxAp(3), 'level 3 → 3 AP');

  const lvl9 = createCombatEncounter(nation, 'gladiator_games', { ...base, level: 9 });
  assert.equal(lvl9.units.find((u) => u.id === 'hero')!.maxAp, heroMaxAp(9), 'level 9 → 5 AP');

  const lvl20 = createCombatEncounter(nation, 'gladiator_games', { ...base, level: 20 });
  assert.equal(lvl20.units.find((u) => u.id === 'hero')!.maxAp, 6, 'AP capped at 6');
}],
  ['a gladiator victory yields arena promethium rather than a foreign resource', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const nation = base.nations[0];
  const state = createCombatEncounter(nation, 'gladiator_games', base);
  const won = { ...state, phase: 'victory' as const, enemiesDefeated: 3 };

  const outcome = buildCombatOutcome(won, base);
  assert.equal(outcome.materialsEarned.promethium, 2, 'the Munera always feeds the arena stockpile');

  const next = applyCombatOutcome(base, outcome);
  assert.equal(next.resources.promethium, (base.resources.promethium ?? 0) + 2);
}],
  ['lethal own-fighter spectacle defeats pay the documented toll for every household fighter', () => {
  const base = spectacleRoster();
  const pet = base.pets.find((p) => p.id === base.activePetId && p.tamed)!;
  const heir = base.dynasty.heirs[0];
  const spouseAgent = base.autonomousAgents[0];
  const slave = base.slaves[0];

  const cases = [
    {
      category: 'beast_venatio' as const,
      fighter: { kind: 'beast' as const, id: pet.id, name: pet.name },
      removed: (state: CampaignState) => !state.pets.some((p) => p.id === pet.id),
      extra: (state: CampaignState) => assert.equal(state.activePetId, null, 'the active pet slot is cleared'),
    },
    {
      category: 'child_ludus' as const,
      fighter: { kind: 'child' as const, id: heir.id, name: heir.name, heirId: heir.id },
      removed: (state: CampaignState) => !state.dynasty.heirs.some((h) => h.id === heir.id),
      extra: (_state: CampaignState) => undefined,
    },
    {
      category: 'spouse_arena' as const,
      fighter: { kind: 'spouse' as const, id: spouseAgent.id, name: spouseAgent.name },
      removed: (state: CampaignState) => !state.autonomousAgents.some((a) => a.id === spouseAgent.id),
      extra: (state: CampaignState) => assert.equal(state.spouseState, null, 'the spouse grievance dies with her'),
    },
    {
      category: 'slave_ludus' as const,
      fighter: { kind: 'slave' as const, id: slave.id, name: slave.name },
      removed: (state: CampaignState) => !state.slaves.some((s) => s.id === slave.id),
      extra: (state: CampaignState) => assert.equal(state.activeSlaveId, null, 'the active slave slot is cleared'),
    },
  ];

  for (const c of cases) {
    const campaign: CampaignState = { ...base, activeSlaveId: slave.id };
    const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
      spectator: true,
      spectatorBout: { category: c.category, fighter: c.fighter },
    });
    const lost = { ...encounter, phase: 'defeat' as const };
    const outcome = buildCombatOutcome(lost, campaign);
    assert.equal(outcome.dinariiEarned, 0, `${c.category}: a loss pays no purse`);
    const after = applyCombatOutcome(campaign, outcome);
    assert.equal(c.removed(after), true, `${c.category}: the fallen fighter leaves the roster`);
    assert.equal(
      (after.remains ?? []).length,
      (campaign.remains ?? []).length + 1,
      `${c.category}: the body queues for the Libitinarius`
    );
    assert.equal(after.dominance, clamp(campaign.dominance - 2, 0, 100), `${c.category}: −2 Dominance`);
    assert.equal(after.ethicalScore, clamp(campaign.ethicalScore - 8, -100, 100), `${c.category}: −8 Ethical`);
    assert.equal(after.alignment.tyranny, campaign.alignment.tyranny + 4, `${c.category}: +4 Tyranny`);
    c.extra(after);
  }
}],
  ['an own-fighter spectacle victory pays the purse, +2 Dominance, −4 Ethics and keeps the fighter XP', () => {
  const campaign = spectacleRoster();
  const pet = campaign.pets.find((p) => p.id === campaign.activePetId && p.tamed)!;
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'beast_venatio',
      fighter: { kind: 'beast', id: pet.id, name: pet.name },
    },
  });
  const won = { ...encounter, phase: 'victory' as const, combosTriggered: 3 };
  const outcome = buildCombatOutcome(won, campaign);
  assert.equal(outcome.dinariiEarned, 140, 'the Beast Hunt purse, fixed against combo inflation');
  const after = applyCombatOutcome(campaign, outcome);
  assert.equal(after.dinarii, campaign.dinarii + 140);
  assert.equal(after.dominance, clamp(campaign.dominance + 2, 0, 100));
  assert.equal(after.ethicalScore, clamp(campaign.ethicalScore - 4, -100, 100));
  assert.equal(after.pets.some((p) => p.id === pet.id), true, 'the winner stays on the roster');
  assert.ok(
    (after.pets.find((p) => p.id === pet.id)?.combatXp ?? 0) > (pet.combatXp ?? 0),
    'the fighter keeps their combat XP'
  );
}],
  ['a gladiator victory fulfils a beast-hunt demand at the cinematic spectacle floor', () => {
  const base: CampaignState = createInitialCampaign(PROFILE);
  const beast = base.pets.find((p) => p.id === base.activePetId && p.tamed)!;
  const campaign: CampaignState = {
    ...base,
    imperatorArenaDemand: {
      id: 'demand_reward_beast',
      cycle: 1,
      title: 'The Monstrum Edict',
      description: 'A monster must be seen on the sand.',
      category: 'beast_venatio',
      requiredTags: ['monstrous'],
      minSpectacle: 30,
      rewardDinarii: 120,
      rewardFervor: 6,
      suspicionOnFail: 10,
      tone: 'monstrous',
    },
  };
  const next = applyCombatOutcome(campaign, gladiatorOutcome(true, 0, 0));
  assert.equal(next.imperatorArenaDemand, null, 'the demand is fulfilled');
  assert.equal(next.arenaRecord?.demandsFulfilled, 1);
  assert.ok((next.arenaRecord?.spectacleHigh ?? 0) >= 30, 'a cinematic victory clears the floor');
  assert.equal(next.dinarii - campaign.dinarii, 85 + 120, 'base +85 purse plus the Imperator\'s Purse');
  assert.equal(next.pets.some((p) => p.id === beast.id && p.tamed), true);
}],
];




const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function spectacleRoster(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  const spouseAgent = base.autonomousAgents[0];
  const heir = {
    id: 'heir_spectacle_reward',
    name: 'Aurelia Vex',
    gender: 'female' as const,
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 5, resilience: 6 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial' as const,
    isDesignatedHeir: true,
    tutoringLevel: 2,
    affinity: 70,
    politicalStance: 'Civic Reform' as const,
    autonomyMood: 'Harmonious' as const,
    willingToJoinMission: true,
    psyche: 100,
    combatXp: 0,
    combatLevel: 1,
  };
  const slave = {
    id: 'slave_spectacle_reward',
    name: 'Gannicus',
    gender: 'male' as const,
    origin: 'Germania',
    capturedCycle: 0,
    stats: { might: 7, agility: 5, intellect: 4, charisma: 3, cunning: 4, resilience: 6 },
    working: false,
    health: 100,
    workRate: 0,
    rations: 'full' as const,
  };
  return {
    ...base,
    dynasty: {
      ...base.dynasty,
      heirs: [heir],
      spouseAgentId: spouseAgent.id,
      spouseName: spouseAgent.name,
    },
    spouseState: initialSpouseState(),
    slaves: [slave],
  };
}




test('gladiatorRewards.test.ts — 7 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'gladiatorRewards.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
