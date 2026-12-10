import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateCompanionGuidance,
  analyzeTacticalBoard,
  buildCombatOutcome,
  computeAttackPreview,
  createCombatEncounter,
  executeAbility,
  executeEnemyTurn,
  executeMove,
  resolveElementalCombo,
} from './combatEngine';
import { createInitialCampaign, applyCombatOutcome } from './strategyEngine';
import { COMBAT_ABILITIES } from './data';

const defaultProfile = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

test('resolveElementalCombo triggers all four elemental combo reactions accurately', () => {
  assert.equal(resolveElementalCombo('oiled', 'volt')?.comboId, 'overload');
  assert.equal(resolveElementalCombo('charged', 'pyro')?.comboId, 'overload');
  assert.equal(resolveElementalCombo('frosted', 'pyro')?.comboId, 'thermal_shatter');
  assert.equal(resolveElementalCombo('charged', 'cryo')?.comboId, 'superconduct');
  assert.equal(resolveElementalCombo('oiled', 'void')?.comboId, 'lex_annihilation');
  assert.equal(resolveElementalCombo(null, 'pyro'), null);
});

test('high ground and exposed vulnerability boost tactical attack preview damage', () => {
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

  const buffedState = activateCompanionGuidance(state, campaign.profile.companionId);
  assert.equal(buffedState.companionBuffActive, true);
  assert.ok(buffedState.exposedEnemyIds.length > 0);
});

test('elemental combo detonates on primed regulator and updates combat counters', () => {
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
});

test('movement, enemy turn resolution, and AI tactical advice work deterministically', () => {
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
});

test('all five mission types initialize 3D visual archetypes and gladiator_games increments gladiatorWins', () => {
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
});
