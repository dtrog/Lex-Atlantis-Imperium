import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateCompanionGuidance,
  createCombatEncounter,
  executeAbility,
  executeEnemyTurn,
  executeMove,
  executeNpcAlliesTurn,
  triggerSwarmOverwatch,
} from './combatEngine';
import { createInitialCampaign } from './strategyEngine';
import {
  isValidCombatState,
  loadGameFromSlot,
  parseImportedSaveJson,
  saveGameToSlot,
  StorageLike,
} from './saveSystem';
import { resolveUnitVisualKind } from '../components/combat/UnitSprite';
import { CombatState } from './types';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

const defaultProfile = {
  name: 'Valerius Corvus',
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
};

test('createCombatEncounter and executeMove emit deterministic move visual events while keeping floatingEffects empty', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const nation = campaign.nations[0];
  const initial = createCombatEncounter(nation, 'siege', campaign);

  assert.equal(initial.lastActionSeq, 0);
  assert.deepEqual(initial.lastActionEvents, []);

  const moved = executeMove(initial, 'hero', 0, 1, campaign.profile.companionId);
  assert.equal(moved.lastActionSeq, 1);
  assert.deepEqual(moved.floatingEffects, []);
  assert.equal(moved.lastActionEvents?.length, 1);
  assert.deepEqual(moved.lastActionEvents?.[0], {
    id: 'ev_1_1_0_0_move_hero',
    seq: 1,
    stepIndex: 0,
    turn: 1,
    kind: 'move',
    unitId: 'hero',
    fromX: 0,
    fromY: 2,
    toX: 0,
    toY: 1,
  });
});

test('executeAbility emits attack, hit, combo, overload splash, heal, shield, and defeat events accurately', () => {
  const campaign = createInitialCampaign({ ...defaultProfile, roleId: 'tactician', companionId: 'justiciar' });
  const nation = campaign.nations[0];
  let state = createCombatEncounter(nation, 'assassination', campaign);

  // Move hero closer to Chief Regulator (5,2) and Compliance Enforcer (4,2)
  state = {
    ...state,
    units: state.units.map((u) => {
      if (u.id === 'hero') return { ...u, x: 2, y: 2, ap: 4, maxAp: 4 };
      if (u.id === 'enemy_enforcer') return { ...u, hp: 10, shield: 0 };
      return u;
    }),
  };

  // Siege Mortar (AoE pyro) hits enemy_enforcer (4,2) & enemy_regulator (5,2, primed 'charged' -> OVERLOAD!)
  const afterMortar = executeAbility(state, 'hero', 'promethium_salvo', 4, 2, campaign);
  const events = afterMortar.lastActionEvents ?? [];
  assert.equal(afterMortar.lastActionSeq, 1);
  assert.ok(events.some((e) => e.kind === 'attack' && e.unitId === 'hero' && e.isAoE === true));
  assert.ok(events.some((e) => e.kind === 'combo' && e.comboId === 'overload' && e.targetUnitId === 'enemy_regulator'));
  assert.ok(events.some((e) => e.kind === 'hit' && e.isSplash === true && e.unitId === 'enemy_enforcer' && e.defeated === true));
  assert.ok(events.some((e) => e.kind === 'defeat' && e.unitId === 'enemy_enforcer'));

  // Support ability on hero emits attack + heal + shield
  const injuredState: CombatState = {
    ...afterMortar,
    units: afterMortar.units.map((u) => (u.id === 'hero' ? { ...u, hp: 50 } : u)),
  };
  const afterWard = executeAbility(injuredState, 'companion', 'praetorian_ward', 2, 2, campaign);
  const wardEvents = afterWard.lastActionEvents ?? [];
  assert.equal(afterWard.lastActionSeq, 2);
  assert.ok(wardEvents.some((e) => e.kind === 'attack' && e.unitId === 'companion' && e.targetUnitId === 'hero'));
  assert.ok(wardEvents.some((e) => e.kind === 'heal' && e.unitId === 'hero' && e.healAmount === 14));
  assert.ok(wardEvents.some((e) => e.kind === 'shield' && e.unitId === 'hero' && e.shieldAmount === 18));

  // Superconduct stun + Lex Annihilation lifesteal/shield-shatter
  const comboTestState: CombatState = {
    ...afterWard,
    units: afterWard.units.map((u) => {
      if (u.id === 'companion') return { ...u, x: 3, y: 2, ap: 4, maxAp: 4, hp: 40 };
      if (u.id === 'enemy_regulator') return { ...u, hp: 90, shield: 15, prime: 'charged' };
      return u;
    }),
  };
  const afterCryo = executeAbility(comboTestState, 'companion', 'stasis_proof', 5, 2, campaign);
  assert.ok(afterCryo.lastActionEvents?.some((e) => e.kind === 'combo' && e.comboId === 'superconduct'));
  assert.ok(afterCryo.lastActionEvents?.some((e) => e.kind === 'hit' && e.stunApplied === true));

  const voidReadyState: CombatState = {
    ...afterCryo,
    units: afterCryo.units.map((u) =>
      u.id === 'enemy_regulator' ? { ...u, prime: 'oiled', shield: 20 } : u
    ),
  };
  const afterVoid = executeAbility(voidReadyState, 'companion', 'umbra_breach', 5, 2, campaign);
  const voidEvents = afterVoid.lastActionEvents ?? [];
  assert.ok(voidEvents.some((e) => e.kind === 'combo' && e.comboId === 'lex_annihilation'));
  assert.ok(voidEvents.some((e) => e.kind === 'hit' && e.shieldDamage === 20));
  assert.ok(voidEvents.some((e) => e.kind === 'heal' && e.unitId === 'companion' && (e.healAmount ?? 0) >= 8));
});

test('executeEnemyTurn emits ordered stepIndex beats including stun_recover, move, attack, hit, and defeat', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const nation = campaign.nations[0];
  let state = createCombatEncounter(nation, 'assassination', campaign);

  // Set sniper stunned, enforcer moving, and hero low HP so enemy attack defeats hero
  state = {
    ...state,
    units: state.units.map((u) => {
      if (u.id === 'enemy_sniper') return { ...u, stunned: true };
      if (u.id === 'hero') return { ...u, hp: 5, shield: 0 };
      if (u.id === 'companion') return { ...u, hp: 0 };
      return u;
    }),
  };

  const afterEnemy = executeEnemyTurn(state, campaign.profile.companionId);
  const events = afterEnemy.lastActionEvents ?? [];
  assert.equal(afterEnemy.lastActionSeq, 1);
  assert.equal(afterEnemy.phase, 'defeat');

  // Verify stepIndex ordering across enemies
  const steps = Array.from(new Set(events.map((e) => e.stepIndex)));
  assert.deepEqual(steps, [0, 1, 2]);
  assert.ok(events.some((e) => e.kind === 'move' && e.unitId === 'enemy_regulator' && e.stepIndex === 0));
  assert.ok(events.some((e) => e.kind === 'attack' && e.unitId === 'enemy_regulator' && e.stepIndex === 0));
  assert.ok(events.some((e) => e.kind === 'hit' && e.unitId === 'hero' && e.defeated === true));
  assert.ok(events.some((e) => e.kind === 'defeat' && e.unitId === 'hero'));
  assert.ok(events.some((e) => e.kind === 'stun_recover' && e.unitId === 'enemy_sniper' && e.stepIndex === 2));
});

test('activateCompanionGuidance and triggerSwarmOverwatch emit deterministic JSON-serializable events', () => {
  const campaign = createInitialCampaign(defaultProfile);
  const swarmId = campaign.swarms?.[0]?.id;
  const nation = campaign.nations[0];
  const initial = createCombatEncounter(nation, 'siege', campaign, { swarmId });

  const buffed = activateCompanionGuidance(initial, campaign.profile.companionId);
  assert.equal(buffed.lastActionSeq, 1);
  assert.ok(buffed.lastActionEvents?.some((e) => e.kind === 'buff' && e.unitId === 'companion'));
  assert.ok(buffed.lastActionEvents?.some((e) => e.kind === 'expose'));

  const overwatched = triggerSwarmOverwatch(buffed, campaign);
  assert.equal(overwatched.lastActionSeq, 2);
  const owEvents = overwatched.lastActionEvents ?? [];
  assert.ok(owEvents.some((e) => e.kind === 'overwatch'));
  assert.ok(owEvents.some((e) => e.kind === 'expose'));
  assert.ok(owEvents.some((e) => e.kind === 'hit' && (e.damage ?? 0) > 0));
  assert.ok(owEvents.filter((e) => e.kind === 'shield').length >= 2);

  // Strict JSON round-trip & determinism check on lastActionEvents
  const jsonRoundTrip = JSON.parse(JSON.stringify(overwatched.lastActionEvents));
  assert.deepEqual(jsonRoundTrip, overwatched.lastActionEvents);

  const buffed2 = activateCompanionGuidance(initial, campaign.profile.companionId);
  const overwatched2 = triggerSwarmOverwatch(buffed2, campaign);
  assert.deepEqual(overwatched2.lastActionEvents, overwatched.lastActionEvents);
});

test('saveSystem accepts both new CombatState with visual events and legacy CombatState without them', () => {
  const storage = createMemoryStorage();
  const campaign = createInitialCampaign(defaultProfile);
  const nation = campaign.nations[0];
  let combat = createCombatEncounter(nation, 'gladiator_games', campaign);
  combat = executeMove(combat, 'hero', 0, 1, campaign.profile.companionId);

  assert.equal(isValidCombatState(combat), true);
  const saveRes = saveGameToSlot('slot_1', campaign, combat, 'combat', [], undefined, storage);
  assert.equal(saveRes.ok, true);

  const loaded = loadGameFromSlot('slot_1', storage);
  assert.ok(loaded?.combat);
  assert.equal(loaded?.combat?.lastActionSeq, 1);
  assert.deepEqual(loaded?.combat?.lastActionEvents, combat.lastActionEvents);

  // Strip optional animation metadata to simulate a legacy v2 save
  const legacyPayload = JSON.parse(JSON.stringify(loaded!));
  delete legacyPayload.combat.lastActionSeq;
  delete legacyPayload.combat.lastActionEvents;
  assert.equal(isValidCombatState(legacyPayload.combat), true);

  const imported = parseImportedSaveJson(JSON.stringify(legacyPayload));
  assert.equal(imported.ok, true);
  assert.equal(imported.payload?.combat?.lastActionSeq, undefined);
});

test('UnitSprite resolveUnitVisualKind distinguishes all player and enemy archetypes', () => {
  const campaign = createInitialCampaign(defaultProfile);
  campaign.activePetId = 'beast_gilded_falcon';
  const falcon = campaign.pets.find((p) => p.id === 'beast_gilded_falcon');
  if (falcon) falcon.tamed = true;
  campaign.activeAllySupport = {
    id: campaign.autonomousAgents[0].id,
    name: campaign.autonomousAgents[0].name,
    roleTag: 'Citizen Ally',
    source: 'Citizen',
    maxHp: 75,
    attack: 16,
  };

  const gladState = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    swarmId: campaign.swarms?.[0]?.id,
  });
  const assnState = createCombatEncounter(campaign.nations[0], 'assassination', campaign);
  const siegeState = createCombatEncounter(campaign.nations[0], 'siege', campaign);

  const kinds = new Set(
    [...gladState.units, ...assnState.units, ...siegeState.units].map((u) => resolveUnitVisualKind(u))
  );

  assert.ok(kinds.has('hero_arbitrator'));
  assert.ok(kinds.has('companion_sentinel'));
  assert.ok(kinds.has('beast_falcon'));
  assert.ok(kinds.has('ally_praetorian'));
  assert.ok(kinds.has('swarm_operative'));
  assert.ok(kinds.has('enemy_murmillo'));
  assert.ok(kinds.has('enemy_retiarius'));
  assert.ok(kinds.has('enemy_arena_lion'));
  assert.ok(kinds.has('enemy_regulator'));
  assert.ok(kinds.has('enemy_sniper'));
  assert.ok(kinds.has('enemy_enforcer'));
  assert.ok(kinds.has('enemy_turret'));
});

test('Overload AoE splash KO does not double-count enemiesDefeated or emit duplicate defeat events', () => {
  const campaign = createInitialCampaign({ ...defaultProfile, roleId: 'tactician', companionId: 'justiciar' });
  const nation = campaign.nations[0];
  let state = createCombatEncounter(nation, 'assassination', campaign);

  // enemy_regulator appears before enemy_enforcer in assassination units; promethium_salvo at (5,2) hits both
  state = {
    ...state,
    units: state.units.map((u) => {
      if (u.id === 'hero') return { ...u, x: 2, y: 2, ap: 4, maxAp: 4 };
      if (u.id === 'enemy_regulator') return { ...u, x: 5, y: 2, hp: 90, shield: 0, prime: 'charged' };
      if (u.id === 'enemy_enforcer') return { ...u, x: 4, y: 2, hp: 10, shield: 0, prime: null };
      return u;
    }),
  };

  const after = executeAbility(state, 'hero', 'promethium_salvo', 5, 2, campaign);
  const events = after.lastActionEvents ?? [];
  const defeatEvents = events.filter((e) => e.kind === 'defeat');
  const enforcerDefeats = defeatEvents.filter((e) => e.unitId === 'enemy_enforcer');

  assert.equal(after.enemiesDefeated, 1);
  assert.equal(defeatEvents.length, 1);
  assert.equal(enforcerDefeats.length, 1);
  assert.equal(after.units.find((u) => u.id === 'enemy_enforcer')?.hp, 0);
  assert.ok((after.units.find((u) => u.id === 'enemy_regulator')?.hp ?? 0) > 0);
});

test('Overload AoE splash damage is preserved on surviving adjacent target in hitTargets', () => {
  const campaign = createInitialCampaign({ ...defaultProfile, roleId: 'tactician', companionId: 'justiciar' });
  const nation = campaign.nations[0];
  const base = createCombatEncounter(nation, 'assassination', campaign);

  const buildSetup = (regulatorPrime: 'charged' | null): CombatState => ({
    ...base,
    units: base.units.map((u) => {
      if (u.id === 'hero') return { ...u, x: 2, y: 2, ap: 4, maxAp: 4 };
      if (u.id === 'enemy_regulator') return { ...u, x: 5, y: 2, hp: 90, shield: 0, prime: regulatorPrime };
      if (u.id === 'enemy_enforcer') return { ...u, x: 4, y: 2, hp: 80, shield: 0, prime: null };
      return u;
    }),
  });

  const withoutOverload = executeAbility(buildSetup(null), 'hero', 'promethium_salvo', 5, 2, campaign);
  const withOverload = executeAbility(buildSetup('charged'), 'hero', 'promethium_salvo', 5, 2, campaign);

  const enforcerWithout = withoutOverload.units.find((u) => u.id === 'enemy_enforcer')!;
  const enforcerWith = withOverload.units.find((u) => u.id === 'enemy_enforcer')!;

  assert.equal(enforcerWithout.hp - enforcerWith.hp, 14);
  assert.equal(withOverload.enemiesDefeated, 0);
});

test('3-adjacent charged-enemy Overload AoE emits strictly unique floatingEffects and log IDs while resolving splash damage/KO', () => {
  const campaign = createInitialCampaign({ ...defaultProfile, roleId: 'tactician', companionId: 'justiciar' });
  const nation = campaign.nations[0];
  const base = createCombatEncounter(nation, 'assassination', campaign);

  // Exact Challenger scenario: 3 adjacent charged enemies at (4,2), (5,2), (4,1); hero casts promethium_salvo at (4,2)
  const survivingState: CombatState = {
    ...base,
    units: base.units.map((u) => {
      if (u.id === 'hero') return { ...u, x: 2, y: 2, ap: 4, maxAp: 4 };
      if (u.id === 'enemy_regulator') return { ...u, x: 4, y: 2, hp: 100, shield: 0, prime: 'charged' };
      if (u.id === 'enemy_enforcer') return { ...u, x: 5, y: 2, hp: 100, shield: 0, prime: 'charged' };
      if (u.id === 'enemy_sniper') return { ...u, x: 4, y: 1, hp: 100, shield: 0, prime: 'charged' };
      return u;
    }),
  };

  const afterSurviving = executeAbility(survivingState, 'hero', 'promethium_salvo', 4, 2, campaign);
  const fxIds = afterSurviving.floatingEffects.map((f) => f.id);
  const logIds = afterSurviving.logs.map((l) => l.id);

  assert.ok(fxIds.length >= 5, 'expected combo + multiple overload splash floatingEffects');
  assert.equal(new Set(fxIds).size, fxIds.length, `duplicate floatingEffect IDs: ${fxIds.join(', ')}`);
  assert.equal(new Set(logIds).size, logIds.length, `duplicate log IDs: ${logIds.join(', ')}`);

  // Verify Overload splash damage accumulated across mutual neighbors without double-KO
  const reg = afterSurviving.units.find((u) => u.id === 'enemy_regulator')!;
  const enf = afterSurviving.units.find((u) => u.id === 'enemy_enforcer')!;
  const snp = afterSurviving.units.find((u) => u.id === 'enemy_sniper')!;
  assert.ok(reg.hp < 100 && enf.hp < 100 && snp.hp < 100);
  assert.equal(afterSurviving.enemiesDefeated, 0);

  // Also verify KO resolution when one shared neighbor has low HP
  const koState: CombatState = {
    ...base,
    units: base.units.map((u) => {
      if (u.id === 'hero') return { ...u, x: 2, y: 2, ap: 4, maxAp: 4 };
      if (u.id === 'enemy_regulator') return { ...u, x: 4, y: 2, hp: 10, shield: 0, prime: 'charged' };
      if (u.id === 'enemy_enforcer') return { ...u, x: 5, y: 2, hp: 100, shield: 0, prime: 'charged' };
      if (u.id === 'enemy_sniper') return { ...u, x: 4, y: 1, hp: 100, shield: 0, prime: 'charged' };
      return u;
    }),
  };
  const afterKo = executeAbility(koState, 'hero', 'promethium_salvo', 4, 2, campaign);
  const koFxIds = afterKo.floatingEffects.map((f) => f.id);
  const koLogIds = afterKo.logs.map((l) => l.id);
  assert.equal(new Set(koFxIds).size, koFxIds.length);
  assert.equal(new Set(koLogIds).size, koLogIds.length);
  assert.equal(afterKo.enemiesDefeated, 1);
  assert.equal(afterKo.units.find((u) => u.id === 'enemy_regulator')?.hp, 0);
});

test('sub-millisecond consecutive move, ability, guidance, overwatch, and enemy turn calls yield strictly unique log and floatingEffect IDs', () => {
  const campaign = createInitialCampaign({ ...defaultProfile, roleId: 'tactician', companionId: 'justiciar' });
  const nation = campaign.nations[0];
  let state = createCombatEncounter(nation, 'siege', campaign, {
    swarmId: campaign.swarms?.[0]?.id,
  });

  const allFloatingIds: string[] = [];

  // Rapid sub-ms sequence across all engine mutators (each step verified to mutate via lastActionSeq)
  state = activateCompanionGuidance(state, campaign.profile.companionId);
  assert.equal(state.lastActionSeq, 1);
  allFloatingIds.push(...state.floatingEffects.map((f) => f.id));

  state = triggerSwarmOverwatch(state, campaign);
  assert.equal(state.lastActionSeq, 2);
  allFloatingIds.push(...state.floatingEffects.map((f) => f.id));

  state = executeMove(state, 'hero', 0, 1, campaign.profile.companionId);
  assert.equal(state.lastActionSeq, 3);
  allFloatingIds.push(...state.floatingEffects.map((f) => f.id));

  state = executeMove(state, 'companion', 1, 2, campaign.profile.companionId);
  assert.equal(state.lastActionSeq, 4);
  allFloatingIds.push(...state.floatingEffects.map((f) => f.id));

  state = executeAbility(state, 'hero', 'bolter_shot', 3, 1, campaign);
  assert.equal(state.lastActionSeq, 5);
  allFloatingIds.push(...state.floatingEffects.map((f) => f.id));

  state = executeAbility(state, 'companion', 'praetorian_ward', 0, 1, campaign);
  assert.equal(state.lastActionSeq, 6);
  allFloatingIds.push(...state.floatingEffects.map((f) => f.id));

  state = executeEnemyTurn(state, campaign.profile.companionId);
  assert.equal(state.lastActionSeq, 7);
  allFloatingIds.push(...state.floatingEffects.map((f) => f.id));

  state = executeMove(state, 'hero', 0, 2, campaign.profile.companionId);
  assert.equal(state.lastActionSeq, 8);
  allFloatingIds.push(...state.floatingEffects.map((f) => f.id));

  state = executeEnemyTurn(state, campaign.profile.companionId);
  assert.equal(state.lastActionSeq, 9);
  allFloatingIds.push(...state.floatingEffects.map((f) => f.id));

  // Also test legacy-stripped continuation (lastActionSeq reset to undefined)
  const legacyContinued: CombatState = {
    ...state,
    lastActionSeq: undefined,
    lastActionEvents: undefined,
  };
  const afterLegacyMove = executeMove(legacyContinued, 'hero', 0, 1, campaign.profile.companionId);
  assert.equal(afterLegacyMove.lastActionSeq, 1);

  const logIds = afterLegacyMove.logs.map((l) => l.id);
  assert.ok(allFloatingIds.length >= 6);
  assert.equal(new Set(logIds).size, logIds.length, `duplicate log IDs: ${logIds.join(', ')}`);
  assert.equal(
    new Set(allFloatingIds).size,
    allFloatingIds.length,
    `duplicate floatingEffect IDs: ${allFloatingIds.join(', ')}`
  );
});

test('executeNpcAlliesTurn preserves enemy-turn lastActionEvents and floatingEffects with monotonic stepIndex', () => {
  const campaign = createInitialCampaign(defaultProfile);
  campaign.activePetId = 'beast_gilded_falcon';
  const falcon = campaign.pets.find((p) => p.id === 'beast_gilded_falcon');
  if (falcon) falcon.tamed = true;

  const nation = campaign.nations[0];
  let state = createCombatEncounter(nation, 'assassination', campaign);
  // Ensure at least one allied unit is NPC-controlled so executeNpcAlliesTurn acts after executeEnemyTurn
  state = {
    ...state,
    units: state.units.map((u) =>
      u.faction === 'player' && u.id !== 'hero' ? { ...u, controller: 'npc' as const } : u
    ),
  };

  const afterEnemy = executeEnemyTurn(state, campaign.profile.companionId);
  const enemyEvents = afterEnemy.lastActionEvents ?? [];
  const enemyFloatingCount = afterEnemy.floatingEffects.length;
  assert.ok(enemyEvents.length > 0, 'Enemy turn should produce visual events');
  assert.ok(
    enemyEvents.some((e) => e.unitId.startsWith('enemy_')),
    'Enemy turn events should include enemy unit IDs'
  );

  const afterNpc = executeNpcAlliesTurn(afterEnemy, campaign);
  const combined = afterNpc.lastActionEvents ?? [];
  assert.ok(
    combined.length > enemyEvents.length,
    `Expected combined events (${combined.length}) > enemy events (${enemyEvents.length})`
  );
  assert.ok(
    combined.some((e) => e.unitId.startsWith('enemy_')),
    'Enemy events must be preserved after executeNpcAlliesTurn'
  );
  assert.ok(
    combined.some((e) => !e.unitId.startsWith('enemy_') && e.unitId !== 'hero' && (e.kind === 'move' || e.kind === 'attack')),
    'NPC ally move/attack event must be appended'
  );
  // Verify unified seq, unique event IDs, and non-decreasing stepIndex
  const seqSet = new Set(combined.map((e) => e.seq));
  assert.equal(seqSet.size, 1);
  assert.equal(afterNpc.lastActionSeq, combined[0].seq);
  assert.equal(new Set(combined.map((e) => e.id)).size, combined.length);
  for (let i = 1; i < combined.length; i++) {
    assert.ok(
      combined[i].stepIndex >= combined[i - 1].stepIndex,
      `stepIndex must be monotonic (${combined[i - 1].stepIndex} -> ${combined[i].stepIndex})`
    );
  }
  assert.ok(
    afterNpc.floatingEffects.length >= enemyFloatingCount,
    'Enemy floating damage numbers must be preserved after NPC ally turn'
  );
});
