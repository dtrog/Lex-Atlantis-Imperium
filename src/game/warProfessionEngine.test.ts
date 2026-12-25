// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import { createCombatEncounter } from './combatEngine';
import {
  GLADIATOR_PAY,
  MADCHEN_CONTRACT_BONUS_DA,
  MADCHEN_CONTRACT_GLORY_BONUS,
  MADCHEN_LEGEND_RANKS,
  MADCHEN_LEGEND_REQUEST_ANYTHING_TIER,
  madchenLegendHeatDecay,
  madchenLegendHeatDecayResistance,
  madchenLegendPayMultiplier,
  madchenLegendProgress,
  madchenLegendRank,
  madchenLegendTier,
  madchenLegendUnlocksRequestAnything,
  normalizeMadchenLegend,
  stepWarProfessions,
  takeUpWarProfession,
  warProfessionals,
} from './warProfessionEngine';
import type { CampaignState, CombatOutcome, DynastyHeir, MadchenOperationRecord } from './types';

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

/** A graduated Mädchen heir with her war contract already enlisted. */
const campaignWithMadchen = (
  madchen: Partial<NonNullable<DynastyHeir['madchen']>> = {},
): CampaignState => {
  const enlisted = takeUpWarProfession(withHeir(), 'gladiator', 'heir', 'heir_war').state;
  return {
    ...enlisted,
    dynasty: {
      ...enlisted.dynasty,
      heirs: enlisted.dynasty.heirs.map((h) =>
        h.id === 'heir_war'
          ? { ...h, madchen: { enrolled: true, trainingCycles: 4, graduated: true, ...madchen } }
          : h
      ),
    },
  };
};

/** A synthetic covert-operation ledger of `count` records. */
const opLog = (
  count: number,
  kind: MadchenOperationRecord['kind'] = 'sabotage',
  success = true,
): MadchenOperationRecord[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `op_${kind}_${success ? 'ok' : 'fail'}_${i}`,
    kind,
    targetId: 'n_target',
    targetName: 'Target',
    cycle: i + 1,
    success,
  }));

/** A victorious gladiator contract outcome. */
const contractOutcome = (victory = true): CombatOutcome => ({
  victory,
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
});

const withContractWins = (state: CampaignState, wins: number): CampaignState => ({
  ...state,
  warProfessionals: warProfessionals(state).map((p) => ({ ...p, wins })),
});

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
  ['the legend ladder derives its rank from successful operations and exact thresholds', () => {
  const fresh = campaignWithMadchen();
  assert.equal(madchenLegendRank(fresh, 'heir_war').id, 'knife');
  assert.equal(madchenLegendTier(fresh, 'heir_war'), 0);
  assert.equal(madchenLegendPayMultiplier(fresh, 'heir_war'), 1);
  assert.deepEqual(madchenLegendProgress(fresh, 'heir_war'), { operations: 0, contractWins: 0, assassinations: 0 });
  assert.deepEqual([...MADCHEN_LEGEND_RANKS].map((r) => [r.id, r.tier, r.payMultiplier]), [
    ['knife', 0, 1],
    ['silent_knife', 1, 1.1],
    ['night_regulator', 2, 1.25],
    ['legend', 3, 1.5],
  ]);

  // Operations path: 5 / 15 / 30 successful ops, exact boundaries.
  const opsRank = (n: number) => madchenLegendRank(campaignWithMadchen({ operations: opLog(n) }), 'heir_war');
  assert.equal(opsRank(4).id, 'knife', '4 successful ops is still a Knife');
  assert.equal(opsRank(5).id, 'silent_knife');
  assert.equal(opsRank(14).id, 'silent_knife');
  assert.equal(opsRank(15).id, 'night_regulator');
  assert.equal(opsRank(29).id, 'night_regulator');
  assert.equal(opsRank(30).id, 'legend');
  assert.equal(opsRank(60).id, 'legend', 'the ladder has a ceiling');

  // Failed operations never count toward any rung.
  const failed = campaignWithMadchen({ operations: [...opLog(10, 'assassination', false), ...opLog(4, 'sabotage', true)] });
  assert.deepEqual(madchenLegendProgress(failed, 'heir_war'), { operations: 4, contractWins: 0, assassinations: 0 });
  assert.equal(madchenLegendRank(failed, 'heir_war').id, 'knife');
  assert.equal(madchenLegendRank(campaignWithMadchen({ operations: opLog(5, 'assassination', false) }), 'heir_war').id, 'knife', 'failed assassinations do not count');

  // Assassination path: 3 → Night Regulator, 8 → Legend, without needing the ops thresholds.
  const killRank = (n: number) => madchenLegendRank(campaignWithMadchen({ operations: opLog(n, 'assassination') }), 'heir_war');
  assert.equal(killRank(2).id, 'knife', '2 assassinations is still a Knife');
  assert.equal(killRank(3).id, 'night_regulator');
  assert.equal(killRank(7).id, 'night_regulator');
  assert.equal(killRank(8).id, 'legend');
  assert.deepEqual(madchenLegendProgress(campaignWithMadchen({ operations: opLog(6, 'assassination') }), 'heir_war'), { operations: 6, contractWins: 0, assassinations: 6 });

  // Contract-win path: 5 wins → Silent Knife; wins alone never open a higher rung.
  const winRank = (wins: number) => madchenLegendRank(withContractWins(campaignWithMadchen(), wins), 'heir_war');
  assert.equal(winRank(0).id, 'knife');
  assert.equal(winRank(4).id, 'knife');
  assert.equal(winRank(5).id, 'silent_knife');
  assert.equal(winRank(29).id, 'silent_knife', '29 contract wins does not reach Night Regulator');
  assert.equal(madchenLegendProgress(withContractWins(campaignWithMadchen(), 7), 'heir_war').contractWins, 7);
  // Wins banked for someone else's contract do not count for her.
  const otherWins: CampaignState = {
    ...campaignWithMadchen(),
    warProfessionals: warProfessionals(campaignWithMadchen()).map((p) => ({ ...p, targetKind: 'player' as const, targetId: 'player', wins: 40 })),
  };
  assert.equal(madchenLegendRank(otherWins, 'heir_war').id, 'knife', 'the wins path reads her own heir contract only');
  assert.equal(madchenLegendProgress(otherWins, 'heir_war').contractWins, 0);
}],
  ['only a graduated Mädchen climbs the legend ladder', () => {
  const candidate: CampaignState = {
    ...withHeir(),
    dynasty: { ...withHeir().dynasty, heirs: withHeir().dynasty.heirs.map((h) => ({ ...h, madchen: { enrolled: true, trainingCycles: 4, graduated: false, operations: opLog(30) } })) },
  };
  assert.equal(madchenLegendRank(candidate, 'heir_war').id, 'knife', '30 ops as a candidate still read Knife');
  assert.equal(madchenLegendPayMultiplier(candidate, 'heir_war'), 1);
  assert.equal(madchenLegendUnlocksRequestAnything(candidate, 'heir_war'), false);
  const unenrolled: CampaignState = {
    ...withContractWins(withHeir(), 30),
    dynasty: { ...withHeir().dynasty, heirs: withHeir().dynasty.heirs.map((h) => ({ ...h, madchen: { enrolled: false, trainingCycles: 0, graduated: false, operations: opLog(30, 'assassination') } })) },
  };
  assert.equal(madchenLegendRank(unenrolled, 'heir_war').id, 'knife', 'no enrolment, no legend');
  assert.equal(madchenLegendRank(withContractWins(campaignWithMadchen(), 30), 'heir_war').id, 'silent_knife', 'contract wins beyond 5 never open a higher rung');
  assert.equal(madchenLegendRank(campaignWithMadchen({ operations: opLog(30, 'assassination') }), 'heir_war').id, 'legend', 'a graduated Mädchen with 30 successful assassinations is a Legend');
  assert.equal(madchenLegendRank(campaignWithMadchen(), 'no_such_heir').id, 'knife', 'unknown heirs read the base rung');
}],
  ['legend rank multiplies her contract pay on settlement and refreshes the snapshot', () => {
  const outcome = contractOutcome(true);
  const expectations: Array<[number, number, string]> = [
    [0, 100, 'knife'],
    [5, 110, 'silent_knife'],
    [15, 125, 'night_regulator'],
    [30, 150, 'legend'],
  ];
  for (const [ops, pay, id] of expectations) {
    const state = campaignWithMadchen({ operations: opLog(ops) });
    const before = state.dinarii;
    const settled = applyCombatOutcome(state, outcome);
    const control = applyCombatOutcome({ ...state, warProfessionals: [] }, outcome);
    assert.equal(settled.dinarii - control.dinarii, pay, `${id}: expected ${pay} DA total contract pay on settlement`);
    assert.ok(settled.dinarii > before, 'the mission reward is still paid on top of the contract purse');
    assert.equal(warProfessionals(settled)[0].glory, 3 + MADCHEN_CONTRACT_GLORY_BONUS, 'the legend multiplier never touches glory');
    const h = settled.dynasty.heirs.find((x) => x.id === 'heir_war')!;
    assert.deepEqual(h.madchen?.legend, { rank: id, tier: MADCHEN_LEGEND_RANKS.find((r) => r.id === id)!.tier, updatedCycle: state.cycle });
  }

  // A non-graduated Mädchen with 30 ops is paid base Elite rates only, never a legend rate.
  const notYet: CampaignState = {
    ...campaignWithMadchen({ operations: opLog(30) }),
    dynasty: { ...campaignWithMadchen().dynasty, heirs: campaignWithMadchen().dynasty.heirs.map((h) => ({ ...h, madchen: { enrolled: true, trainingCycles: 4, graduated: false, operations: opLog(30) } })) },
  };
  const notYetSettled = applyCombatOutcome(notYet, outcome);
  const notYetControl = applyCombatOutcome({ ...notYet, warProfessionals: [] }, outcome);
  assert.equal(notYetSettled.dinarii - notYetControl.dinarii, GLADIATOR_PAY, 'a candidate is paid plain contract rates: no Elite bonus, no legend multiplier before graduation');

  // The multiplier is the rank she held on entering the bout: the 5th win is
  // paid at Knife rates, and only the next settlement pays Silent Knife rates.
  const fourWins = withContractWins(campaignWithMadchen(), 4);
  const fifth = applyCombatOutcome(fourWins, outcome);
  assert.equal(warProfessionals(fifth)[0].wins, 5);
  const fifthControl = applyCombatOutcome({ ...fourWins, warProfessionals: [] }, outcome);
  assert.equal(fifth.dinarii - fifthControl.dinarii, 100, 'the win that crosses the threshold is paid at the rank held on entry');
  assert.equal(fifth.dynasty.heirs.find((x) => x.id === 'heir_war')!.madchen?.legend?.rank, 'silent_knife', 'the snapshot reflects the newly banked win');
  const sixth = applyCombatOutcome(fifth, outcome);
  const sixthControl = applyCombatOutcome({ ...fifth, warProfessionals: [] }, outcome);
  assert.equal(sixth.dinarii - sixthControl.dinarii, 110, 'the next contract pays the Silent Knife multiplier');
}],
  ['the legend grants heat-decay resistance and unlocks request-anything from tier two', () => {
  assert.equal(MADCHEN_LEGEND_REQUEST_ANYTHING_TIER, 2);
  assert.deepEqual([...MADCHEN_LEGEND_RANKS].map((r) => r.heatDecayResistance), [0, 0.1, 0.25, 0.4]);
  const byOps = (ops: number) => campaignWithMadchen({ operations: opLog(ops) });
  assert.equal(madchenLegendHeatDecayResistance(byOps(0), 'heir_war'), 0);
  assert.equal(madchenLegendHeatDecayResistance(byOps(5), 'heir_war'), 0.1);
  assert.equal(madchenLegendHeatDecayResistance(byOps(15), 'heir_war'), 0.25);
  assert.equal(madchenLegendHeatDecayResistance(byOps(30), 'heir_war'), 0.4);
  // 8 heat/cycle base decay resisted at 0 / 10 / 25 / 40 percent.
  assert.deepEqual([0, 5, 15, 30].map((n) => madchenLegendHeatDecay(byOps(n), 'heir_war', 8)), [8, 7, 6, 5]);
  assert.equal(madchenLegendHeatDecay(byOps(30), 'heir_war', 0), 0);
  assert.equal(madchenLegendHeatDecay(byOps(30), 'heir_war', Number.NaN), 0, 'garbage base decay is treated as zero');
  // Request-anything is a tier 2+ (Night Regulator and Legend) privilege.
  assert.equal(madchenLegendUnlocksRequestAnything(byOps(0), 'heir_war'), false);
  assert.equal(madchenLegendUnlocksRequestAnything(byOps(5), 'heir_war'), false);
  assert.equal(madchenLegendUnlocksRequestAnything(byOps(15), 'heir_war'), true);
  assert.equal(madchenLegendUnlocksRequestAnything(byOps(30), 'heir_war'), true);
  assert.equal(madchenLegendUnlocksRequestAnything(withContractWins(campaignWithMadchen(), 29), 'heir_war'), false, 'contract wins alone never unlock request-anything');
  assert.equal(madchenLegendUnlocksRequestAnything(campaignWithMadchen({ operations: opLog(2, 'assassination') }), 'heir_war'), false);
  assert.equal(madchenLegendUnlocksRequestAnything(campaignWithMadchen({ operations: opLog(3, 'assassination') }), 'heir_war'), true);
}],
  ['the legend snapshot normalizes garbage and supports old saves', () => {
  assert.deepEqual(normalizeMadchenLegend(undefined), { rank: 'knife', tier: 0 });
  assert.deepEqual(normalizeMadchenLegend(null), { rank: 'knife', tier: 0 });
  assert.deepEqual(normalizeMadchenLegend('legend'), { rank: 'knife', tier: 0 });
  assert.deepEqual(normalizeMadchenLegend({ rank: 'bogus', tier: 99 }), { rank: 'knife', tier: 0 });
  assert.deepEqual(normalizeMadchenLegend({ rank: 'silent_knife' }), { rank: 'silent_knife', tier: 1 });
  assert.deepEqual(normalizeMadchenLegend({ rank: 'legend', tier: 0, updatedCycle: 12 }), { rank: 'legend', tier: 3, updatedCycle: 12 });
  assert.deepEqual(normalizeMadchenLegend({ rank: 'night_regulator', tier: 2, updatedCycle: Number.NaN }), { rank: 'night_regulator', tier: 2 });
  // A legacy graduate with no `legend` key still reads the base rung via the derived rank.
  const legacy = campaignWithMadchen();
  assert.equal(legacy.dynasty.heirs[0].madchen?.legend, undefined);
  assert.deepEqual(madchenLegendRank(legacy, 'heir_war').id, 'knife');
  assert.equal(madchenLegendPayMultiplier(legacy, 'heir_war'), 1);
}],
];

test('warProfessionEngine.test.ts — 14 cases', async () => {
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
