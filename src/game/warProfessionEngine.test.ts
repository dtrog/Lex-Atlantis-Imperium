// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import { createCombatEncounter } from './combatEngine';
import {
  GLADIATOR_PAY,
  MADCHEN_CONTRACT_BONUS_DA,
  MADCHEN_CONTRACT_GLORY_BONUS,
  stepWarProfessions,
  takeUpWarProfession,
  warProfessionals,
} from './warProfessionEngine';
import type { CampaignState, CombatOutcome, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const heir = (): DynastyHeir => ({
  id: 'heir_war',
  name: 'Aulus Vex',
  gender: 'female',
  stats: { might: 5, agility: 6, intellect: 5, charisma: 4, cunning: 5, resilience: 5 },
  generation: 2,
  bornCycle: 1,
  ageCycles: 3,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: true,
  tutoringLevel: 1,
  affinity: 40,
  politicalStance: 'Civic Reform',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
});

const readyCampaign = (): CampaignState => {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    vetting: { ...base.vetting, completed: true, duelWon: true },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'],
  };
};

const withHeir = (): CampaignState => {
  const base = readyCampaign();
  return { ...base, dynasty: { ...base.dynasty, heirs: [heir()] } };
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the player can assume either trade; a child-heir of any gender can be sent (no discrimination)', () => {
  const merc = takeUpWarProfession(readyCampaign(), 'mercenary', 'player');
  assert.equal(merc.ok, true);
  assert.equal(warProfessionals(merc.state)[0].profession, 'mercenary');

  const sent = takeUpWarProfession(withHeir(), 'gladiator', 'heir', 'heir_war');
  assert.equal(sent.ok, true);
  assert.equal(warProfessionals(sent.state)[0].profession, 'gladiator');
  assert.equal(warProfessionals(sent.state)[0].targetKind, 'heir');
}],
  ['idle professionals become combat-ready without an auto-resolved bout', () => {
  const base = takeUpWarProfession(readyCampaign(), 'gladiator', 'player').state;
  const hot: CampaignState = { ...base, warProfessionals: warProfessionals(base).map((p) => ({ ...p, bloodlust: 95 })) };
  const next = stepWarProfessions(hot);
  assert.equal(warProfessionals(next)[0].bloodlust, 100, 'readiness is preserved at full bloodlust');
  assert.equal(warProfessionals(next)[0].fights, 0, 'the cycle does not resolve a hidden bout');
  assert.match(next.markusBriefing, /ready for a 3D AP contract|No bout was auto-resolved/i);
}],
  ['a completed 3D arena contract credits fights, pay, glory and bloodlust', () => {
  const enlisted = takeUpWarProfession(readyCampaign(), 'gladiator', 'player').state;
  const withBlood: CampaignState = {
    ...enlisted,
    warProfessionals: warProfessionals(enlisted).map((p) => ({ ...p, bloodlust: 80 })),
  };
  const before = warProfessionals(withBlood)[0];
  const outcome: CombatOutcome = {
    victory: true,
    nationId: '',
    missionType: 'gladiator_games',
    turnsTaken: 3,
    combosTriggered: 0,
    enemiesDefeated: 2,
    regulatorsAssassinated: 0,
    xpEarned: 0,
    dinariiEarned: 0,
    lootDrop: null,
    materialsEarned: {},
  };

  const after = applyCombatOutcome(withBlood, outcome);
  const control = applyCombatOutcome({ ...withBlood, warProfessionals: [] }, outcome);
  const settled = warProfessionals(after)[0];
  assert.equal(settled.fights, before.fights + 1);
  assert.equal(settled.wins, before.wins + 1);
  assert.equal(settled.glory, before.glory + 3);
  assert.equal(settled.bloodlust, Math.max(0, before.bloodlust - 45));
  assert.equal(
    after.dinarii,
    control.dinarii + before.payPerFight,
    'the contract purse is paid on top of the mission reward'
  );
  assert.match(after.markusBriefing, /settled a contract/i);

  const lost = applyCombatOutcome(withBlood, { ...outcome, victory: false });
  const lostFighter = warProfessionals(lost)[0];
  assert.equal(lostFighter.wins, before.wins, 'a loss does not count as a win');
  assert.equal(lostFighter.injuries, before.injuries + 1);
  assert.equal(lostFighter.glory, before.glory + 1);

  const heirEnlisted = takeUpWarProfession(withHeir(), 'gladiator', 'heir', 'heir_war').state;
  const heirSettled = applyCombatOutcome(heirEnlisted, outcome);
  assert.equal(
    warProfessionals(heirSettled)[0].fights,
    1,
    'an enlisted heir of any gender also settles the contract'
  );
}],
  ['spectator retinue engagements credit only the professionals who actually deployed', () => {
  // The sovereign is in the stands; only the enlisted heir takes the sand.
  let state = takeUpWarProfession(withHeir(), 'gladiator', 'player').state;
  state = takeUpWarProfession(state, 'gladiator', 'heir', 'heir_war').state;
  const outcome: CombatOutcome = {
    victory: true,
    nationId: '',
    missionType: 'gladiator_games',
    turnsTaken: 4,
    combosTriggered: 0,
    enemiesDefeated: 1,
    regulatorsAssassinated: 0,
    xpEarned: 0,
    dinariiEarned: 0,
    lootDrop: null,
    materialsEarned: {},
    spectator: true,
  };

  const after = applyCombatOutcome(state, outcome);
  const control = applyCombatOutcome({ ...state, warProfessionals: [] }, outcome);
  const sovereign = warProfessionals(after).find((p) => p.targetKind === 'player')!;
  const heirPro = warProfessionals(after).find((p) => p.targetKind === 'heir')!;
  assert.equal(sovereign.fights, 0, 'a sovereign watching from the stands does not settle a contract');
  assert.equal(heirPro.fights, 1, 'the deployed heir settles her contract');
  assert.equal(after.dinarii - control.dinarii, GLADIATOR_PAY, 'only the deployed contract is paid');

  // A cinematic spectacle bout deploys no contract retinue at all.
  const bout: CombatOutcome = {
    ...outcome,
    spectatorBout: {
      category: 'child_ludus',
      fighter: { kind: 'child', id: 'heir_war', name: 'Aulus Vex', heirId: 'heir_war' },
    },
  };
  const boutAfter = applyCombatOutcome(state, bout);
  assert.equal(
    warProfessionals(boutAfter).find((p) => p.targetKind === 'heir')!.fights,
    0,
    'spectacle bouts are not enlistment contracts'
  );
}],
  ['a graduated Mädchen earns the elite +30 DA / +5 Glory contract bonus', () => {
  const enlisted = takeUpWarProfession(withHeir(), 'gladiator', 'heir', 'heir_war').state;
  const graduated: CampaignState = {
    ...enlisted,
    dynasty: {
      ...enlisted.dynasty,
      heirs: enlisted.dynasty.heirs.map((h) =>
        h.id === 'heir_war' ? { ...h, madchen: { enrolled: true, trainingCycles: 4, graduated: true } } : h
      ),
    },
  };
  const outcome: CombatOutcome = {
    victory: true,
    nationId: '',
    missionType: 'gladiator_games',
    turnsTaken: 3,
    combosTriggered: 0,
    enemiesDefeated: 1,
    regulatorsAssassinated: 0,
    xpEarned: 0,
    dinariiEarned: 0,
    lootDrop: null,
    materialsEarned: {},
  };

  const after = applyCombatOutcome(graduated, outcome);
  const control = applyCombatOutcome({ ...graduated, warProfessionals: [] }, outcome);
  const fighter = warProfessionals(after)[0];
  assert.equal(
    after.dinarii - control.dinarii,
    GLADIATOR_PAY + MADCHEN_CONTRACT_BONUS_DA,
    'the elite Mädchen rates are paid on top of the standard contract'
  );
  assert.equal(fighter.glory, 3 + MADCHEN_CONTRACT_GLORY_BONUS);

  const lost = applyCombatOutcome(graduated, { ...outcome, victory: false });
  const lostControl = applyCombatOutcome({ ...graduated, warProfessionals: [] }, {
    ...outcome,
    victory: false,
  });
  assert.equal(
    warProfessionals(lost)[0].glory,
    1 + MADCHEN_CONTRACT_GLORY_BONUS,
    'the glory bonus is part of the contract, not a win-only reward'
  );
  assert.equal(
    lost.dinarii - lostControl.dinarii,
    GLADIATOR_PAY + MADCHEN_CONTRACT_BONUS_DA,
    'the elite DA rate is paid on defeat too'
  );
}],
  ['a contract whose fighter has left the roster closes as dead', () => {
  const enlisted = takeUpWarProfession(withHeir(), 'gladiator', 'heir', 'heir_war').state;
  const orphaned: CampaignState = {
    ...enlisted,
    dynasty: { ...enlisted.dynasty, heirs: [] },
  };
  const stepped = stepWarProfessions(orphaned);
  assert.equal(warProfessionals(stepped)[0].status, 'dead');
}],
  ['a consort contract closes as dead once the spouse has left the roster', () => {
  const base = readyCampaign();
  const spouseAgent = base.autonomousAgents[0];
  const married: CampaignState = {
    ...base,
    dynasty: { ...base.dynasty, spouseAgentId: spouseAgent.id, spouseName: spouseAgent.name },
  };
  const enlisted = takeUpWarProfession(married, 'gladiator', 'spouse').state;
  assert.equal(warProfessionals(enlisted)[0].status, 'active');

  const widowed: CampaignState = {
    ...enlisted,
    autonomousAgents: enlisted.autonomousAgents.filter((a) => a.id !== spouseAgent.id),
    dynasty: { ...enlisted.dynasty, spouseAgentId: null, spouseName: null },
  };
  const stepped = stepWarProfessions(widowed);
  assert.equal(warProfessionals(stepped)[0].status, 'dead');
}],
  ['a legacy consort name without an agent id cannot be enlisted', () => {
  const legacy: CampaignState = {
    ...withHeir(),
    dynasty: { ...withHeir().dynasty, spouseName: 'Livia Vex', spouseAgentId: null },
  };
  const res = takeUpWarProfession(legacy, 'gladiator', 'spouse');
  assert.equal(res.ok, false);
  assert.match(res.message, /no consort/i);
}],
  ['an enlisted heir deploys into 3D arena battles but not street brawls', () => {
  const enlisted = takeUpWarProfession(withHeir(), 'gladiator', 'heir', 'heir_war').state;
  const nation = enlisted.nations[0];

  const arena = createCombatEncounter(nation, 'gladiator_games', enlisted);
  const fighter = arena.units.find((u) => u.id === 'ally_heir_war');
  assert.ok(fighter, 'the enlisted daughter must deploy into the arena');
  assert.equal(fighter.faction, 'player');
  assert.equal(fighter.controller, 'npc');
  assert.equal(fighter.visualArchetype, 'heir');
  assert.ok(fighter.maxHp > 0 && fighter.attack > 0, 'she must fight with live roster stats');

  const siege = createCombatEncounter(nation, 'siege', enlisted);
  assert.ok(siege.units.some((u) => u.id === 'ally_heir_war'), 'contracts cover sieges too');

  const brawl = createCombatEncounter(nation, 'brawl', enlisted);
  assert.equal(
    brawl.units.some((u) => u.id === 'ally_heir_war'),
    false,
    'street brawls are not enlistment contracts'
  );

  // A graduated Mädchen carries her combat level into the deployed stats.
  const madchen: CampaignState = {
    ...enlisted,
    dynasty: {
      ...enlisted.dynasty,
      heirs: enlisted.dynasty.heirs.map((h) =>
        h.id === 'heir_war'
          ? { ...h, combatLevel: 3, madchen: { enrolled: true, trainingCycles: 4, graduated: true } }
          : h
      ),
    },
  };
  const arenaMadchen = createCombatEncounter(nation, 'gladiator_games', madchen);
  const madchenFighter = arenaMadchen.units.find((u) => u.id === 'ally_heir_war');
  assert.ok(
    (madchenFighter?.attack ?? 0) > (fighter.attack ?? 0),
    'a graduated Mädchen deploys with stronger stats'
  );

  // No double deployment when she is also the active battle ally.
  const doubled: CampaignState = {
    ...madchen,
    activeAllySupport: {
      id: 'heir_war',
      name: 'Aulus Vex',
      roleTag: 'Child',
      source: 'Child' as const,
      attack: 10,
      maxHp: 50,
    },
  };
  const arenaDoubled = createCombatEncounter(nation, 'gladiator_games', doubled);
  assert.equal(
    arenaDoubled.units.filter((u) => u.id === 'ally_heir_war').length,
    1,
    'the same fighter must not deploy twice'
  );
}],
];









test('warProfessionEngine.test.ts — 9 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'warProfessionEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
