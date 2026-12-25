// @consolidated-by scripts/consolidate-tests.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateCompanionGuidance,
  analyzeTacticalBoard,
  canonicalRoleGender,
  canonicalSpectatorGender,
  BOUT_PURSES,
  BOUT_TITLES,
  buildCombatOutcome,
  computeAttackPreview,
  createCombatEncounter,
  executeAbility,
  executeEnemyTurn,
  executeMove,
  executeNpcAlliesTurn,
  getHeroCombatBonuses,
  resolveElementalCombo,
} from './combatEngine';
import { createInitialCampaign, applyCombatOutcome, unlockSkillNode } from './strategyEngine';
import { COMBAT_ABILITIES } from './data';
import { beastAppearance } from './beastLabEngine';
import { getFighterCombatStats } from './fighterProgression';
import { circuitPurseBonus } from './arenaCircuitEngine';
import type { ArenaRecord, CampaignState, DoctrinalOfficeId } from './types';

const defaultProfile = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['resolveElementalCombo triggers all four elemental combo reactions accurately', () => {
  assert.equal(resolveElementalCombo('oiled', 'volt')?.comboId, 'overload');
  assert.equal(resolveElementalCombo('charged', 'pyro')?.comboId, 'overload');
  assert.equal(resolveElementalCombo('frosted', 'pyro')?.comboId, 'thermal_shatter');
  assert.equal(resolveElementalCombo('charged', 'cryo')?.comboId, 'superconduct');
  assert.equal(resolveElementalCombo('oiled', 'void')?.comboId, 'lex_annihilation');
  assert.equal(resolveElementalCombo(null, 'pyro'), null);
}],
  ['high ground and exposed vulnerability boost tactical attack preview damage', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const nation = campaign.nations[0];
  let state = createCombatEncounter(nation, 'assassination', campaign);
  const enemy = state.units.find((u) => u.faction === 'enemy')!;
  const hero = state.units.find((u) => u.id === 'hero')!;
  const ability = COMBAT_ABILITIES.bolter_shot;

  const basePreview = computeAttackPreview(hero, enemy, ability, state, 0);

  // Move hero to high ground tile (0,4) and activate companion guidance buff
  state = {
    ...state,
    units: state.units.map((u) => (u.id === 'hero' ? { ...u, x: 0, y: 4 } : u)),
  };
  const hgPreview = computeAttackPreview(
    state.units.find((u) => u.id === 'hero')!,
    enemy,
    ability,
    state,
    0
  );
  assert.equal(hgPreview.highGround, true);
  assert.ok(hgPreview.damage > basePreview.damage);

  const learned = unlockSkillNode(campaign, 'martial_1');
  const rampartBonus = getHeroCombatBonuses(learned).highGroundBonusPct;
  assert.equal(rampartBonus, 10);
  const rampartPreview = computeAttackPreview(
    state.units.find((u) => u.id === 'hero')!,
    enemy,
    ability,
    state,
    0,
    rampartBonus
  );
  assert.equal(rampartPreview.highGroundBonusPct, 10);
  assert.ok(rampartPreview.damage > hgPreview.damage, 'Rampart Ballistics increases high-ground damage');
  const companionPreview = computeAttackPreview(
    state.units.find((u) => u.id === 'companion')!,
    enemy,
    ability,
    state,
    0,
    rampartBonus
  );
  assert.equal(companionPreview.highGroundBonusPct, 0, 'The hero mastery does not buff allies');

  const buffedState = activateCompanionGuidance(state, campaign.profile.companionId);
  assert.equal(buffedState.companionBuffActive, true);
  assert.ok(buffedState.exposedEnemyIds.length > 0);
}],
  ['elemental combo detonates on primed regulator and updates combat counters', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const nation = campaign.nations[0];
  let state = createCombatEncounter(nation, 'assassination', campaign);

  // Move hero closer to Chief Regulator (5,2) who starts primed with 'charged'
  state = {
    ...state,
    units: state.units.map((u) => (u.id === 'hero' ? { ...u, x: 3, y: 2 } : u)),
  };
  const afterAttack = executeAbility(state, 'hero', 'promethium_igniter', 5, 2, campaign);
  assert.equal(afterAttack.combosTriggered, 1);
  assert.equal(afterAttack.lastComboBanner, 'OVERLOAD DETONATION!');
  const regAfter = afterAttack.units.find((u) => u.id === 'enemy_regulator')!;
  assert.equal(regAfter.prime, null);
}],
  ['movement, enemy turn resolution, and AI tactical advice work deterministically', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const nation = campaign.nations[0];
  let state = createCombatEncounter(nation, 'siege', campaign);

  // Move hero to (0,1)
  state = executeMove(state, 'hero', 0, 1, campaign.profile.companionId);
  const hero = state.units.find((u) => u.id === 'hero')!;
  assert.equal(hero.x, 0);
  assert.equal(hero.y, 1);
  assert.equal(hero.hasMoved, true);

  const advice = analyzeTacticalBoard(state, campaign.profile.companionId);
  assert.ok(advice.headline.length > 0);

  const afterEnemyTurn = executeEnemyTurn(state, campaign.profile.companionId);
  assert.equal(afterEnemyTurn.turn, 2);
  const heroTurn2 = afterEnemyTurn.units.find((u) => u.id === 'hero')!;
  assert.equal(heroTurn2.hasMoved, false);
  assert.equal(heroTurn2.ap, heroTurn2.maxAp);

  const victoryState = { ...afterEnemyTurn, phase: 'victory' as const, enemiesDefeated: 3, combosTriggered: 2 };
  const outcome = buildCombatOutcome(victoryState, campaign);
  assert.equal(outcome.victory, true);
  assert.ok(outcome.lootDrop !== null);
  assert.ok(outcome.dinariiEarned > 200);
}],
  ['all five mission types initialize 3D visual archetypes and gladiator_games increments gladiatorWins', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const nation = campaign.nations[0];
  const missionTypes = ['vetting_duel', 'brawl', 'gladiator_games', 'siege', 'assassination'] as const;

  for (const m of missionTypes) {
    const encounter = createCombatEncounter(nation, m, campaign);
    assert.equal(encounter.tiles.length, 30, `${m} should have 30 tiles`);
    const hero = encounter.units.find((u) => u.id === 'hero');
    assert.equal(hero?.visualArchetype, 'sovereign');
    const companion = encounter.units.find((u) => u.id === 'companion');
    assert.equal(companion?.visualArchetype, campaign.profile.companionId);
    const pet = encounter.units.find((u) => u.id.startsWith('pet_'));
    assert.ok(pet?.beastArchetype, `${m} active pet should have beastArchetype`);
    assert.ok(pet?.beastColors, `${m} active pet should have beastColors`);
    const enemies = encounter.units.filter((u) => u.faction === 'enemy');
    assert.ok(enemies.length >= 2, `${m} should spawn enemies`);
    for (const enemy of enemies) {
      assert.ok(
        enemy.visualArchetype || enemy.beastArchetype,
        `${m} enemy ${enemy.id} should have visual or beast archetype`
      );
    }
  }

  const glad = createCombatEncounter(nation, 'gladiator_games', campaign);
  const gladWon = { ...glad, phase: 'victory' as const, enemiesDefeated: 3 };
  const gladOutcome = buildCombatOutcome(gladWon, campaign);
  const nextCampaign = applyCombatOutcome(campaign, gladOutcome);
  assert.equal(nextCampaign.gladiatorWins, campaign.gladiatorWins + 1);
}],
  ['spectator engagements field the retinue without the sovereign and resolve autonomously', () => {
  const base = createInitialCampaign(defaultProfile);
  const heir = {
    id: 'heir_spectator',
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
    madchen: { enrolled: true, trainingCycles: 4, graduated: true },
    combatLevel: 2,
  };
  const campaign = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((i) => i.id),
    },
    currentOfficeId: 'vetting_agent' as const,
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'] as DoctrinalOfficeId[],
    dynasty: { ...base.dynasty, heirs: [heir] },
    activeAllySupport: {
      id: heir.id,
      name: heir.name,
      roleTag: 'Heir · Martial',
      source: 'Child' as const,
      attack: 14,
      maxHp: 52,
    },
  };
  const nation = campaign.nations[0];

  let state = createCombatEncounter(nation, 'gladiator_games', campaign, { spectator: true });
  assert.equal(state.spectator, true);
  assert.equal(
    state.units.some((u) => u.id === 'hero'),
    false,
    'the sovereign stays in the stands'
  );
  assert.equal(state.units.some((u) => u.id === 'companion'), false);
  const retinue = state.units.filter((u) => u.faction === 'player');
  assert.ok(retinue.length >= 2, 'the hound and the heir take the sand');
  assert.ok(retinue.every((u) => u.controller === 'npc'), 'spectator fighters act on their own');

  // Autonomous loop to a terminal phase.
  state = executeNpcAlliesTurn(state, campaign);
  for (let i = 0; i < 60 && state.phase === 'player'; i += 1) {
    state = executeEnemyTurn(state, campaign.profile.companionId);
    if (state.phase === 'player') state = executeNpcAlliesTurn(state, campaign);
  }
  assert.ok(
    state.phase === 'victory' || state.phase === 'defeat',
    `spectator battle must terminate (phase ${state.phase})`
  );

  const outcome = buildCombatOutcome(state, campaign);
  assert.equal(outcome.spectator, true);
  assert.equal(outcome.xpEarned, 0, 'the throne earns no personal XP from the stands');

  const beforeLevel = campaign.level;
  const after = applyCombatOutcome(campaign, outcome);
  assert.equal(after.level, beforeLevel, 'a spectator battle does not level the sovereign');
  if (outcome.victory) {
    assert.equal(after.gladiatorWins, campaign.gladiatorWins + 1);
    assert.equal(after.dinarii, campaign.dinarii + outcome.dinariiEarned);
    assert.match(after.markusBriefing, /Victory from the stands/i);
  } else {
    assert.match(after.markusBriefing, /fighters were carried off the sand/i);
  }
}],
  ['ridicule bouts field a single involuntary fighter against category opponents and settle lethally', () => {
  const base = createInitialCampaign(defaultProfile);
  const campaign = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((i) => i.id),
    },
    currentOfficeId: 'vetting_agent' as const,
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'] as DoctrinalOfficeId[],
    asylumInmates: [
      {
        id: 'inmate_a',
        name: 'Mad Livia',
        originKind: 'citizen' as const,
        originId: 'c1',
        psyche: 20,
        disorder: 'Paranoia',
        criminalRecord: 60,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: 0,
      },
    ],
    prisoners: [
      {
        id: 'pr_cap',
        name: 'Vex the Captive',
        originNationId: 'europa',
        originNationName: 'Europa',
        source: 'siege' as const,
        capturedCycle: 0,
        infoValue: 40,
        broken: false,
      },
    ],
    unterkind: [
      { id: 'unterkind_x', name: 'Branded Child', ageCycles: 5, brand: 'Unterkind' as const, gender: 'female' as const },
    ],
  };
  const nation = campaign.nations[0];
  const bouts = [
    { category: 'ludi_asyli' as const, fighter: { kind: 'asylum' as const, id: 'inmate_a', name: 'Mad Livia' } },
    { category: 'captivi_arena' as const, fighter: { kind: 'prisoner' as const, id: 'pr_cap', name: 'Vex the Captive' } },
    { category: 'unterkind_practice' as const, fighter: { kind: 'unterkind' as const, id: 'unterkind_x', name: 'Branded Child' } },
  ];

  for (const bout of bouts) {
    const state = createCombatEncounter(nation, 'gladiator_games', campaign, {
      spectator: true,
      spectatorBout: bout,
    });
    assert.equal(state.spectatorBout?.category, bout.category);
    const allies = state.units.filter((u) => u.faction === 'player');
    assert.equal(allies.length, 1, `${bout.category} fields exactly one involuntary fighter`);
    assert.equal(allies[0].controller, 'npc');
    assert.equal(allies[0].id, `ally_bout_${bout.fighter.id}`);
    if (bout.fighter.kind === 'unterkind') {
      assert.equal(allies[0].gender, 'female', 'an Unterkind keeps her recorded sex: eugenics does not make every child male');
    }
    assert.equal(state.units.some((u) => u.id === 'hero'), false);
    assert.equal(state.units.some((u) => u.id === 'companion'), false);
    assert.ok(
      state.units.filter((u) => u.faction === 'enemy').length >= 2,
      `${bout.category} fields its opponent card`
    );
  }

  // Ludi Asyli: wolves + retiarius; Ludi Unterkind: a Mädchen cadet awaits.
  const asyli = createCombatEncounter(nation, 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: bouts[0],
  });
  assert.ok(asyli.units.some((u) => u.beastArchetype === 'dire_wolf'), 'asylum bouts field starved wolves');
  const unterkind = createCombatEncounter(nation, 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: bouts[2],
  });
  assert.ok(
    unterkind.units.some((u) => u.id === 'enemy_bout_madchen' && u.faction === 'enemy'),
    'Unterkind bouts pit the child against a Mädchen cadet'
  );

  // A defeat removes the fighter from the roster and queues the body for the Libitinarius.
  const defeated = { ...asyli, phase: 'defeat' as const };
  const defeatedOutcome = buildCombatOutcome(defeated, campaign);
  assert.equal(defeatedOutcome.spectatorBout?.fighter.id, 'inmate_a');
  const afterDefeat = applyCombatOutcome(campaign, defeatedOutcome);
  assert.equal(afterDefeat.asylumInmates.length, 0, 'the fallen inmate leaves the asylum roster');
  assert.ok((afterDefeat.remains ?? []).some((r) => r.name === 'Mad Livia'), 'the body goes to the Libitinarius');
  assert.ok(afterDefeat.ethicalScore <= campaign.ethicalScore - 16, 'ridicule blood costs ethical score');
  assert.ok(afterDefeat.alignment.tyranny >= campaign.alignment.tyranny + 6);
  assert.ok(afterDefeat.alignment.shadow >= campaign.alignment.shadow + 3);
  assert.match(afterDefeat.markusBriefing, /bloodlust is sated/i);

  // A survival pays the category purse and keeps the fighter alive.
  const won = { ...asyli, phase: 'victory' as const };
  const wonOutcome = buildCombatOutcome(won, campaign);
  assert.ok(wonOutcome.dinariiEarned >= 110, `asylum purse ${wonOutcome.dinariiEarned}`);
  const afterWin = applyCombatOutcome(campaign, wonOutcome);
  assert.equal(afterWin.asylumInmates.length, 1, 'a surviving inmate is not removed');
  assert.equal((afterWin.remains ?? []).length, (campaign.remains ?? []).length);
  assert.equal(afterWin.dinarii, campaign.dinarii + wonOutcome.dinariiEarned);
  assert.match(afterWin.markusBriefing, /survived the Ludi Asyli card/i);
}],
  ["the player's Mädchen fights an Unterkind as a first-kill spectacle", () => {
  const base = createInitialCampaign(defaultProfile);
  const madchenHeir = {
    id: 'heir_madchen',
    name: 'Aurelia Vex',
    gender: 'female' as const,
    stats: { might: 7, agility: 7, intellect: 5, charisma: 5, cunning: 5, resilience: 6 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 6,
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
    madchen: { enrolled: true, trainingCycles: 4, graduated: true },
    combatXp: 0,
    combatLevel: 1,
  };
  const unterkind = { id: 'unterkind_k', name: 'Branded Child', ageCycles: 5, brand: 'Unterkind' as const };
  const campaign = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((i) => i.id),
    },
    currentOfficeId: 'vetting_agent' as const,
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'] as DoctrinalOfficeId[],
    dynasty: { ...base.dynasty, heirs: [madchenHeir] },
    unterkind: [unterkind],
  };
  const nation = campaign.nations[0];
  const bout = {
    category: 'unterkind_practice' as const,
    fighter: { kind: 'madchen' as const, id: 'heir_madchen', name: 'Aurelia Vex', heirId: 'heir_madchen' },
    victim: { kind: 'unterkind' as const, id: 'unterkind_k', name: 'Branded Child', gender: 'male' as const },
  };

  const state = createCombatEncounter(nation, 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: bout,
  });
  assert.equal(state.spectacle, true, 'ridicule bouts are cinematic spectacles');
  const allies = state.units.filter((u) => u.faction === 'player');
  assert.equal(allies.length, 1, 'the Mädchen faces the card alone');
  assert.equal(allies[0].id, 'ally_heir_madchen');
  assert.equal(allies[0].visualArchetype, 'heir');
  assert.equal(allies[0].controller, 'npc');
  assert.equal(allies[0].gender, 'female', 'the player\'s Mädchen is female in the battle cast');
  const enemies = state.units.filter((u) => u.faction === 'enemy');
  assert.equal(enemies.length, 1, 'a single Unterkind victim awaits her');
  assert.equal(enemies[0].id, 'enemy_bout_unterkind');
  assert.equal(enemies[0].name, 'Branded Child');
  assert.equal(enemies[0].gender, 'male', 'the Unterkind victim is male');

  // Victory by slay: the Unterkind dies, the Mädchen earns XP and the 60 DA purse.
  // Only the Thumb's `slay` kills — a spare or humiliation leaves the boy alive
  // (see firstBloodThumb.test.ts for the full verdict matrix).
  const won = { ...state, phase: 'victory' as const, spectacleVerdict: 'slay' as const };
  const outcome = buildCombatOutcome(won, campaign);
  assert.equal(outcome.spectatorBout?.fighter.kind, 'madchen');
  assert.equal(outcome.spectacleVerdict, 'slay', 'the Thumb verdict rides along to settlement');
  assert.equal(outcome.dinariiEarned, 60);
  const beforeXp = campaign.dynasty.heirs[0].combatXp ?? 0;
  const after = applyCombatOutcome(campaign, outcome);
  assert.equal((after.unterkind ?? []).length, 0, 'the Unterkind victim is removed from the roster');
  assert.ok((after.remains ?? []).some((r) => r.name === 'Branded Child'), 'the body queues for the Libitinarius');
  assert.ok((after.dynasty.heirs[0].combatXp ?? 0) > beforeXp, 'the Mädchen earns combat XP');
  assert.equal(after.dinarii, campaign.dinarii + 60);
  assert.match(after.markusBriefing, /first kill/i);

  // A spare is still a victory and seals First Blood — but the boy stays on the roll,
  // with no remains and no killing briefing.
  const sparedOutcome = buildCombatOutcome(
    { ...state, phase: 'victory' as const, spectacleVerdict: 'spare' as const },
    campaign
  );
  const afterSpare = applyCombatOutcome(campaign, sparedOutcome);
  assert.deepEqual((afterSpare.unterkind ?? []).map((u) => u.id), ['unterkind_k'], 'a spare leaves the Unterkind on the roll');
  assert.equal((afterSpare.remains ?? []).length, (campaign.remains ?? []).length, 'no body is queued for a spared Unterkind');
  assert.equal(afterSpare.dynasty.heirs[0].madchen?.firstBloodCycle, campaign.cycle, 'First Blood still seals on a spare victory');
  assert.doesNotMatch(afterSpare.markusBriefing, /first kill|lies on the sand/i, 'a spare never claims a kill');

  // Defeat: the Mädchen falls — the dynasty loses her to the sand.
  const lost = { ...state, phase: 'defeat' as const };
  const afterLoss = applyCombatOutcome(campaign, buildCombatOutcome(lost, campaign));
  assert.equal(afterLoss.dynasty.heirs.length, 0, 'the fallen Mädchen leaves the dynasty');
  assert.ok((afterLoss.remains ?? []).some((r) => r.kind === 'heir'), 'her body queues for the Undertaker');
  assert.match(afterLoss.markusBriefing, /sand takes even the elite/i);
}],
  ['own-roster spectacle bouts field the player fighter and pay their category purses', () => {
  const base = createInitialCampaign(defaultProfile);
  const heir = {
    id: 'heir_own_spectacle',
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
    id: 'slave_own_spectacle',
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
  const spouseAgent = base.autonomousAgents[0];
  const activePet = base.pets.find((p) => p.id === base.activePetId && p.tamed)!;
  const campaign = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((i) => i.id),
    },
    currentOfficeId: 'vetting_agent' as const,
    unlockedOfficeIds: ['aspirans', 'civis', 'vetting_agent'] as DoctrinalOfficeId[],
    dynasty: {
      ...base.dynasty,
      heirs: [heir],
      spouseAgentId: spouseAgent.id,
      spouseName: spouseAgent.name,
    },
    slaves: [slave, { ...slave, id: 'slave_own_spectacle_2', name: 'Crixus' }],
  };
  const nation = campaign.nations[0];

  const cases = [
    {
      category: 'beast_venatio' as const,
      fighter: { kind: 'beast' as const, id: activePet.id, name: activePet.name },
      opponentCount: 2,
      allyCount: 1,
      purse: 140,
    },
    {
      category: 'child_ludus' as const,
      fighter: { kind: 'child' as const, id: heir.id, name: heir.name, heirId: heir.id },
      party: [{ kind: 'spouse' as const, id: spouseAgent.id, name: spouseAgent.name }],
      opponents: [{ kind: 'asylum_wolf' as const }, { kind: 'arena_lion' as const }],
      opponentCount: 2,
      allyCount: 2,
      purse: 90,
    },
    {
      category: 'spouse_arena' as const,
      fighter: { kind: 'spouse' as const, id: spouseAgent.id, name: spouseAgent.name },
      opponentCount: 1,
      allyCount: 1,
      purse: 160,
    },
    {
      category: 'slave_ludus' as const,
      fighter: { kind: 'slave' as const, id: slave.id, name: slave.name },
      party: [{ kind: 'slave' as const, id: 'slave_own_spectacle_2', name: 'Crixus' }],
      opponents: [{ kind: 'murmillo' as const }, { kind: 'retiarius' as const }],
      opponentCount: 2,
      allyCount: 2,
      purse: 80,
    },
  ];

  for (const c of cases) {
    const state = createCombatEncounter(nation, 'gladiator_games', campaign, {
      spectator: true,
      spectatorBout: {
        category: c.category,
        fighter: c.fighter,
        ...('party' in c ? { party: c.party } : {}),
        ...('opponents' in c ? { opponents: c.opponents } : {}),
      },
    });
    assert.equal(state.spectacle, true, `${c.category} is a cinematic spectacle`);
    const allies = state.units.filter((u) => u.faction === 'player');
    assert.equal(allies.length, c.allyCount, `${c.category} fields its chosen own fighters`);
    assert.equal(allies[0].controller, 'npc');
    assert.equal(allies[0].name, c.fighter.name);
    assert.equal(state.units.some((u) => u.id === 'hero'), false);
    assert.equal(state.units.some((u) => u.id === 'companion'), false);
    const enemies = state.units.filter((u) => u.faction === 'enemy');
    assert.equal(enemies.length, c.opponentCount, `${c.category} fields its opponent card`);

    const won = { ...state, phase: 'victory' as const };
    const outcome = buildCombatOutcome(won, campaign);
    assert.equal(outcome.dinariiEarned, c.purse, `${c.category} purse`);
  }
}],
  ['Wave 31 cards — the Gilded Pram, Red Sand Mandate and Colossus Trial field their fighter and pay their purses', () => {
  const base = createInitialCampaign(defaultProfile);
  const slave = {
    id: 'slave_pram',
    name: 'Pram-Bearer',
    gender: 'male' as const,
    origin: 'Germania',
    capturedCycle: 0,
    stats: { might: 6, agility: 5, intellect: 4, charisma: 3, cunning: 4, resilience: 5 },
    working: false,
    health: 100,
    workRate: 0,
    rations: 'full' as const,
  };
  const campaign: CampaignState = { ...base, slaves: [slave] };
  const activePet = base.pets.find((p) => p.id === base.activePetId && p.tamed)!;
  const nation = campaign.nations[0];

  const cases = [
    {
      category: 'pram_spectacle' as const,
      fighter: { kind: 'slave' as const, id: slave.id, name: slave.name },
      opponentCount: 2,
      purse: 130,
    },
    {
      category: 'cruelty_match' as const,
      fighter: { kind: 'prisoner' as const, id: 'prisoner_red', name: 'Red Sand Captive' },
      opponentCount: 2,
      purse: 200,
    },
    {
      category: 'hybrid_spectacle' as const,
      fighter: { kind: 'beast' as const, id: activePet.id, name: activePet.name },
      opponentCount: 2,
      purse: 180,
    },
  ];

  for (const c of cases) {
    const state = createCombatEncounter(nation, 'gladiator_games', campaign, {
      spectator: true,
      spectatorBout: { category: c.category, fighter: c.fighter },
    });
    assert.equal(state.spectacle, true, `${c.category} is a cinematic spectacle`);
    const allies = state.units.filter((u) => u.faction === 'player');
    assert.equal(allies.length, 1, `${c.category} fields exactly one fighter`);
    assert.equal(allies[0].name, c.fighter.name);
    const enemies = state.units.filter((u) => u.faction === 'enemy');
    assert.equal(enemies.length, c.opponentCount, `${c.category} fields its opponent card`);
    const won = { ...state, phase: 'victory' as const };
    const outcome = buildCombatOutcome(won, campaign);
    assert.equal(outcome.dinariiEarned, c.purse, `${c.category} purse`);
  }
}],
  ['own-beast spectacle preserves mutation colours and applies fitted arena gear', () => {
  const base = createInitialCampaign(defaultProfile);
  const activePet = base.pets.find((p) => p.id === base.activePetId && p.tamed);
  assert.ok(activePet, 'the default campaign has an active tamed beast');
  const mutated = { ...activePet!, mutations: ['radioactive'], generation: 1 };
  const campaign: CampaignState = {
    ...base,
    pets: base.pets.map((p) => (p.id === mutated.id ? mutated : p)),
    arenaArmory: ['gladius'],
    arenaWeaponLoadouts: { [`beast:${mutated.id}`]: 'gladius' as const },
  };
  const state = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'beast_venatio',
      fighter: { kind: 'beast', id: mutated.id, name: mutated.name },
    },
  });
  const ally = state.units.find((u) => u.faction === 'player');
  assert.ok(ally);
  assert.deepEqual(ally!.beastColors, beastAppearance(mutated), 'the card keeps mutation-aware colours');
  const live = getFighterCombatStats(campaign, 'beast', mutated.id)!;
  assert.equal(ally!.attack, live.attack + 8, 'the fitted gladius adds +8 attack');
}],
  ['a spectacle card fields only its single fighter, never a stationed swarm', () => {
  const base = createInitialCampaign(defaultProfile);
  const swarm = base.swarms?.[0];
  assert.ok(swarm, 'the default campaign fields a swarm');
  const campaign: CampaignState = {
    ...base,
    swarms: (base.swarms ?? []).map((s) =>
      s.id === swarm!.id ? { ...s, stationedNationId: base.nations[0].id } : s
    ),
  };
  const state = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'ludi_asyli',
      fighter: { kind: 'asylum', id: 'inmate_a', name: 'Mad Livia' },
    },
  });

  const allies = state.units.filter((u) => u.faction === 'player');
  assert.equal(allies.length, 1, 'no swarm retinue joins a ridicule card');
  assert.equal(state.swarmOverwatchCharges, 0);
  assert.deepEqual(state.exposedEnemyIds, [], 'no recon exposure on a single-fighter card');
}],
  ['the Supplicium Gallinaceum card fields its rooster riot, resolves, and pays 120 DA', () => {
  const base = createInitialCampaign(defaultProfile);
  const campaign: CampaignState = {
    ...base,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((i) => i.id),
    },
    currentOfficeId: 'vetting_agent',
    unlockedOfficeIds: Array.from(new Set([...base.unlockedOfficeIds, 'vetting_agent' as const])),
    dinarii: 500,
    asylumInmates: [
      {
        id: 'inmate_poultry',
        name: 'Feather-Clad Fool',
        originKind: 'citizen' as const,
        originId: 'c1',
        psyche: 20,
        disorder: 'Paranoia',
        criminalRecord: 60,
        institutionalized: true,
        enslaved: false,
        tortured: false,
        committedCycle: 0,
      },
    ],
  };
  const nation = campaign.nations[0];

  let state = createCombatEncounter(nation, 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'poultry_spectacle',
      fighter: { kind: 'asylum', id: 'inmate_poultry', name: 'Feather-Clad Fool' },
    },
  });
  assert.equal(state.spectacle, true, 'the poultry card is a cinematic spectacle');
  assert.equal(BOUT_PURSES.poultry_spectacle, 120);
  assert.equal(BOUT_TITLES.poultry_spectacle, 'Supplicium Gallinaceum — the Rooster Farce');

  const allies = state.units.filter((u) => u.faction === 'player');
  assert.equal(allies.length, 1, 'the condemned fights alone');
  assert.equal(allies[0].controller, 'npc');
  const enemies = state.units.filter((u) => u.faction === 'enemy');
  assert.equal(enemies.length, 3, 'two starved cockerels and a battle-fed rooster');
  assert.equal(enemies.filter((e) => e.name === 'Starved Cockerel').length, 2);
  assert.ok(enemies.some((e) => e.id === 'enemy_bout_rooster'));

  // The card must resolve autonomously without crashing.
  state = executeNpcAlliesTurn(state, campaign);
  for (let i = 0; i < 80 && state.phase === 'player'; i += 1) {
    state = executeEnemyTurn(state, campaign.profile.companionId);
    if (state.phase === 'player') state = executeNpcAlliesTurn(state, campaign);
  }
  assert.ok(state.phase === 'victory' || state.phase === 'defeat', `terminal phase ${state.phase}`);

  const won = { ...state, phase: 'victory' as const, combosTriggered: 0 };
  const outcome = buildCombatOutcome(won, campaign);
  assert.equal(outcome.dinariiEarned, 120, 'the documented poultry purse');
  assert.equal(outcome.spectatorBout?.category, 'poultry_spectacle');

  // Lethality: a fallen condemned body leaves the roster for the Libitinarius.
  const lost = { ...state, phase: 'defeat' as const };
  const afterLoss = applyCombatOutcome(campaign, buildCombatOutcome(lost, campaign));
  assert.equal(
    afterLoss.asylumInmates.some((i) => i.id === 'inmate_poultry'),
    false,
    'the fallen condemned is removed'
  );
  assert.ok(
    (afterLoss.remains ?? []).some((r) => r.name === 'Feather-Clad Fool'),
    'the body queues for the Undertaker'
  );
  assert.ok(afterLoss.ethicalScore <= campaign.ethicalScore - 16);
}],
  ['BOUT_PURSES and BOUT_TITLES match the documented card table exactly', () => {
  assert.deepEqual(BOUT_PURSES, {
    monstrum_match: 180,
    ludi_asyli: 110,
    captivi_arena: 200,
    unterkind_practice: 60,
    poultry_spectacle: 120,
    beast_venatio: 140,
    child_ludus: 90,
    spouse_arena: 160,
    slave_ludus: 80,
    pram_spectacle: 130,
    cruelty_match: 200,
    hybrid_spectacle: 180,
  });
  assert.deepEqual(BOUT_TITLES, {
    monstrum_match: 'Ludi Monstrorum — the Monster Games',
    ludi_asyli: 'Ludi Asyli — the Asylum Games',
    captivi_arena: 'Ludi Captivorum — the Captive Games',
    unterkind_practice: "Ludi Unterkind — the Mädchen's First Blood",
    poultry_spectacle: 'Supplicium Gallinaceum — the Rooster Farce',
    beast_venatio: 'The Beast Hunt — Venatio',
    child_ludus: "The Child's Trial — Ludi Pueriles",
    spouse_arena: "The Consort's Duel",
    slave_ludus: 'The Slave Games — Ludi Servorum',
    pram_spectacle: 'The Gilded Pram — Humiliation on the Sand',
    cruelty_match: 'The Red Sand Mandate — the Blood Game',
    hybrid_spectacle: "The Colossus Trial — the Hybrid's Champion",
  });
}],
  ['buildCombatOutcome reports the arena circuit purse bonus the settlement will pay', () => {
  const base = createInitialCampaign(defaultProfile);
  const record: ArenaRecord = {
    tournamentsHeld: 8,
    tournamentsWon: 8,
    spectacleHigh: 50,
    crowdFervor: 40,
  };
  const campaign: CampaignState = { ...base, arenaRecord: record };
  const nation = campaign.nations[0];
  const encounter = createCombatEncounter(nation, 'gladiator_games', campaign);

  const won = { ...encounter, phase: 'victory' as const, combosTriggered: 2, enemiesDefeated: 3 };
  const victory = buildCombatOutcome(won, campaign);
  assert.equal(
    victory.circuitBonus,
    circuitPurseBonus(record, victory.dinariiEarned + 85),
    'the bonus mirrors strategyEngine\'s base purse'
  );
  assert.ok((victory.circuitBonus ?? 0) > 0, 'a tier-2 circuit pays a bonus');

  const lost = { ...encounter, phase: 'defeat' as const };
  const defeat = buildCombatOutcome(lost, campaign);
  assert.equal(
    defeat.circuitBonus,
    circuitPurseBonus(record, Math.round(defeat.xpEarned / 2)),
    'the losing consolation also carries the circuit percentage'
  );

  const spectator = { ...won, spectator: true };
  assert.equal(
    buildCombatOutcome(spectator, campaign).circuitBonus,
    0,
    'fixed spectacle purses receive no circuit bonus'
  );
}],
  ['a spectacle card pays its fixed purse even when combos detonate, while sovereign cards keep combo bonuses', () => {
  const base = createInitialCampaign(defaultProfile);
  const nation = base.nations[0];
  const card = createCombatEncounter(nation, 'gladiator_games', base, {
    spectator: true,
    spectatorBout: {
      category: 'poultry_spectacle',
      fighter: { kind: 'asylum', id: 'inmate_fixed', name: 'Feather-Clad Fool' },
    },
  });
  const wonCard = { ...card, phase: 'victory' as const, combosTriggered: 4, enemiesDefeated: 3 };
  const cardOutcome = buildCombatOutcome(wonCard, base);
  assert.equal(cardOutcome.dinariiEarned, BOUT_PURSES.poultry_spectacle, 'the card pays exactly its purse');
  assert.equal(cardOutcome.xpEarned, 0, 'no sovereign XP from the stands');
  assert.equal(cardOutcome.lootDrop, null, 'no sovereign loot from the stands');
  assert.deepEqual(cardOutcome.materialsEarned, {}, 'no sovereign materials from the stands');
  assert.equal(cardOutcome.circuitBonus, 0, 'fixed spectacle purses receive no circuit bonus');

  const sovereign = { ...createCombatEncounter(nation, 'gladiator_games', base), phase: 'victory' as const, combosTriggered: 4, enemiesDefeated: 3 };
  assert.equal(buildCombatOutcome(sovereign, base).dinariiEarned, 230 + 4 * 35, 'sovereign cards still pay combo bonuses');
}],
  ['the active beast deploys with live combat-XP stats and its fitted arena gear', () => {
  const base = createInitialCampaign(defaultProfile);
  const pet = base.pets.find((p) => p.id === base.activePetId && p.tamed)!;
  const leveled: CampaignState = {
    ...base,
    pets: base.pets.map((p) => (p.id === pet.id ? { ...p, combatXp: 100, combatLevel: 2 } : p)),
    arenaArmory: ['gladius'],
    arenaWeaponLoadouts: { [`beast:${pet.id}`]: 'gladius' as const },
  };
  const state = createCombatEncounter(leveled.nations[0], 'siege', leveled);
  const unit = state.units.find((u) => u.id === `pet_${pet.id}`)!;
  const live = getFighterCombatStats(leveled, 'beast', pet.id)!;
  assert.ok(live.attack > pet.stats.attack, 'combat level 2 raises the beast attack');
  assert.equal(unit.attack, live.attack + 8, 'live attack plus the fitted gladius');
  assert.equal(unit.maxHp, live.maxHp, 'live max HP from progression');
}],
  ['fitted arena gear applies to the active ally, armed slave, and contracted professional', () => {
  const base = createInitialCampaign(defaultProfile);
  const heir = {
    id: 'heir_gear',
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
    id: 'slave_gear',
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
  const spouseAgent = base.autonomousAgents[0];
  const campaign: CampaignState = {
    ...base,
    dynasty: {
      ...base.dynasty,
      heirs: [heir],
      spouseAgentId: spouseAgent.id,
      spouseName: spouseAgent.name,
    },
    slaves: [slave],
    activeAllySupport: {
      id: heir.id,
      name: heir.name,
      roleTag: 'Heir · Martial',
      source: 'Child' as const,
      attack: 12,
      maxHp: 40,
    },
    activeSlaveId: slave.id,
    warProfessionals: [
      {
        id: `war_spouse_${spouseAgent.id}`,
        name: spouseAgent.name,
        profession: 'gladiator' as const,
        targetKind: 'spouse' as const,
        targetId: spouseAgent.id,
        fights: 0,
        wins: 0,
        injuries: 0,
        glory: 0,
        bloodlust: 100,
        payPerFight: 70,
        status: 'active' as const,
      },
    ],
    arenaArmory: ['gladius', 'falx', 'caestus'],
    arenaWeaponLoadouts: {
      [`child:${heir.id}`]: 'gladius' as const,
      [`slave:${slave.id}`]: 'falx' as const,
      [`spouse:${spouseAgent.id}`]: 'caestus' as const,
    },
  };
  const state = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);

  const heirUnit = state.units.find((u) => u.id === `ally_${heir.id}`)!;
  assert.equal(heirUnit.attack, getFighterCombatStats(campaign, 'child', heir.id)!.attack + 8);
  const slaveUnit = state.units.find((u) => u.id === `slave_${slave.id}`)!;
  assert.equal(slaveUnit.attack, getFighterCombatStats(campaign, 'slave', slave.id)!.attack + 12);
  const spouseUnit = state.units.find((u) => u.id === `ally_${spouseAgent.id}`)!;
  assert.equal(spouseUnit.attack, getFighterCombatStats(campaign, 'spouse', spouseAgent.id)!.attack + 7);
}],
  ['Ludi Monstrorum fields a tier-2+ spliced slave against a chimeric horror', () => {
  const base = createInitialCampaign(defaultProfile);
  const slave = { ...base.slaves[0], geneticTier: 2, health: 80 };
  const campaign: CampaignState = {
    ...base,
    slaves: base.slaves.map((s) => (s.id === slave.id ? slave : s)),
  };

  const state = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'monstrum_match',
      fighter: { kind: 'slave', id: slave.id, name: slave.name },
    },
  });
  assert.equal(state.spectacle, true, 'the monster card is a cinematic spectacle');
  const allies = state.units.filter((u) => u.faction === 'player');
  assert.equal(allies.length, 1, 'the spliced slave is the only player-side fighter');
  assert.equal(allies[0].controller, 'npc');
  assert.ok(state.units.some((u) => u.id === 'enemy_bout_chimera_1'), 'the chimeric horror is fielded');

  const won = { ...state, phase: 'victory' as const };
  const outcome = buildCombatOutcome(won, campaign);
  assert.equal(outcome.dinariiEarned, 180, 'the Ludi Monstrorum purse is 180 DA');
}],
  ['a Mädchen can take her first blood against an arena-supplied Unterkind', () => {
  const base = createInitialCampaign(defaultProfile);
  const heir = {
    id: 'heir_madchen',
    name: 'Livia Minor',
    gender: 'female' as const,
    stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 5, resilience: 6 },
    generation: 2,
    bornCycle: 1,
    ageCycles: 4,
    parentSpouseName: 'Livia Vex',
    inheritedTraitIds: [],
    potentialStats: {},
    doctrineFocus: 'Martial' as const,
    isDesignatedHeir: false,
    tutoringLevel: 1,
    affinity: 70,
    politicalStance: 'Civic Reform' as const,
    autonomyMood: 'Harmonious' as const,
    willingToJoinMission: false,
    psyche: 100,
    combatXp: 0,
    combatLevel: 1,
    madchen: { enrolled: true, trainingCycles: 2, graduated: false },
  };
  const campaign: CampaignState = {
    ...base,
    unterkind: [],
    dynasty: { ...base.dynasty, heirs: [heir] },
  };
  const state = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'unterkind_practice',
      fighter: { kind: 'madchen', id: heir.id, name: heir.name, heirId: heir.id },
      victim: { kind: 'unterkind', id: 'arena_unterkind_orphan', name: 'Unterkind Orphan', gender: 'male' },
    },
  });
  assert.equal(state.units.filter((u) => u.faction === 'player').length, 1, 'the Mädchen fights alone');
  assert.ok(state.units.some((u) => u.id === 'enemy_bout_unterkind'), 'the supplied Unterkind is fielded');

  // Only the Thumb's `slay` kills: without a verdict the arena-supplied boy lives.
  const won = { ...state, phase: 'victory' as const, spectacleVerdict: 'slay' as const };
  const outcome = buildCombatOutcome(won, campaign);
  assert.equal(outcome.dinariiEarned, BOUT_PURSES.unterkind_practice, 'the first-blood purse is paid');
  const after = applyCombatOutcome(campaign, outcome);
  assert.equal((after.unterkind ?? []).length, 0, 'the synthetic victim does not corrupt the roster');
  assert.ok(
    (after.remains ?? []).some((r) => r.name === 'Unterkind Orphan'),
    'the body is queued for the Libitinarius'
  );
}],
];




















test('combatEngine.test.ts — 20 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'combatEngine.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
