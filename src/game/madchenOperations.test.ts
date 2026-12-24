// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advanceGlobalCycle, createInitialCampaign } from './strategyEngine';
import { createCombatEncounter, spendArenaDestabilisation } from './combatEngine';
import { spectacleUnleashBeast, SPECTACLE_BEASTS } from './spectacleInterventions';
import { advanceArenaShow, startArenaShow } from './arenaShow';
import {
  MADCHEN_BLOODLUST_MAX,
  MADCHEN_HEAT_DECAY_PER_CYCLE,
  decayMadchenHeat,
  madchenBloodlust,
  madchenBloodlustTier,
  madchenHeat,
  madchenOperationDef,
  madchenOperationReadiness,
  performMadchenOperation,
  recordMadchenArenaVictory,
} from './madchenOperations';
import { computeNotorietyFromDeeds } from './deedsEngine';
import type { CampaignState, CombatState, DynastyHeir } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const],
};

const GIRL: DynastyHeir = {
  id: 'heir_blade',
  name: 'Sexta Vex',
  gender: 'female',
  stats: { might: 6, agility: 6, intellect: 5, charisma: 5, cunning: 4, resilience: 5 },
  generation: 2,
  bornCycle: 0,
  ageCycles: 4,
  parentSpouseName: 'Livia Vex',
  inheritedTraitIds: [],
  potentialStats: {},
  doctrineFocus: 'Martial',
  isDesignatedHeir: false,
  tutoringLevel: 0,
  affinity: 40,
  politicalStance: 'Civic Reform',
  autonomyMood: 'Harmonious',
  willingToJoinMission: true,
  psyche: 100,
  madchen: { enrolled: true, trainingCycles: 3, graduated: true },
};

function campaign(over: Partial<CampaignState> = {}): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 1000,
    dynasty: { ...base.dynasty, heirs: [{ ...GIRL }] },
    ...over,
  };
}

function blooded(state: CampaignState): CampaignState {
  const heir = state.dynasty.heirs[0];
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: [{ ...heir, madchen: { ...heir.madchen!, firstBloodCycle: state.cycle, bloodlust: 100, heat: 0, operations: [] } }],
    },
  };
}

function withBloodlust(state: CampaignState, bloodlust: number): CampaignState {
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((heir) =>
        heir.id === GIRL.id ? { ...heir, madchen: { ...heir.madchen!, bloodlust } } : heir
      ),
    },
  };
}

function withHeat(state: CampaignState, heat: number): CampaignState {
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((heir) =>
        heir.id === GIRL.id ? { ...heir, madchen: { ...heir.madchen!, heat } } : heir
      ),
    },
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a Mädchen victory draws first blood once at +22, later wins at +8, and stays bounded', () => {
  const start = campaign();
  const first = recordMadchenArenaVictory(start, GIRL.id);
  assert.equal(madchenBloodlust(first.dynasty.heirs[0]), 22);
  assert.equal(first.dynasty.heirs[0].madchen?.firstBloodCycle, start.cycle);
  const again = recordMadchenArenaVictory(first, GIRL.id);
  assert.equal(madchenBloodlust(again.dynasty.heirs[0]), 30, 'subsequent wins feed the meter more slowly');
  assert.equal(again.dynasty.heirs[0].madchen?.firstBloodCycle, start.cycle, 'first blood is never overwritten');
  assert.equal(madchenBloodlustTier(0).id, 'cold');
  assert.equal(madchenBloodlustTier(50).id, 'thirsting');
  assert.equal(madchenBloodlustTier(95).id, 'berserk');
  const maxed = recordMadchenArenaVictory(
    { ...first, dynasty: { ...first.dynasty, heirs: [{ ...first.dynasty.heirs[0], madchen: { ...first.dynasty.heirs[0].madchen!, bloodlust: 99 } }] } },
    GIRL.id
  );
  assert.equal(madchenBloodlust(maxed.dynasty.heirs[0]), MADCHEN_BLOODLUST_MAX);
}],
  ['the quiet ladder requires graduation, first blood, a prior sabotage and a prior bombing', () => {
  const cold = campaign();
  const target = cold.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
  assert.ok(target, 'fixture needs a living foreign regulator');
  assert.match(madchenOperationReadiness(cold, GIRL.id, 'sabotage', target.id).reason, /First she must bleed/i);
  const ready = blooded(cold);
  assert.equal(madchenOperationReadiness(ready, GIRL.id, 'sabotage', target.id).ok, true);
  const noBomb = madchenOperationReadiness(ready, GIRL.id, 'bombing', target.id);
  assert.equal(noBomb.ok, false);
  assert.match(noBomb.reason, /Sabotage this city first/i);
  const noKnife = madchenOperationReadiness(ready, GIRL.id, 'assassination', target.id);
  assert.equal(noKnife.ok, false);
  assert.match(noKnife.reason, /Bomb this city first/i);
  const noCoin = blooded(campaign({ dinarii: 0 }));
  assert.equal(madchenOperationReadiness(noCoin, GIRL.id, 'sabotage', target.id).ok, false);
}],
  ['every rung is priced in bloodlust: 15 sabotage, 25 bombing, 40 assassination', () => {
  const base = blooded(campaign());
  const target = base.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;

  const at10 = madchenOperationReadiness(withBloodlust(base, 10), GIRL.id, 'sabotage', target.id);
  assert.equal(at10.ok, false);
  assert.match(at10.reason, /bloodlust/i);
  assert.match(at10.reason, /15/);
  assert.match(at10.reason, /10/);
  assert.equal(at10.chance, 0, 'a refused rung quotes no odds');
  assert.equal(madchenOperationReadiness(withBloodlust(base, 15), GIRL.id, 'sabotage', target.id).ok, true, '15 exactly buys sabotage');

  const at22 = withBloodlust(base, 22);
  assert.equal(madchenOperationReadiness(at22, GIRL.id, 'sabotage', target.id).ok, true, 'first blood (22) buys sabotage');
  const bombingAt22 = madchenOperationReadiness(at22, GIRL.id, 'bombing', target.id);
  assert.equal(bombingAt22.ok, false, 'first blood does not buy bombing');
  assert.match(bombingAt22.reason, /bloodlust/i);
  assert.match(bombingAt22.reason, /25/);
  assert.match(bombingAt22.reason, /22/, 'the refusal names what she has');

  const afterSabotage = performMadchenOperation(at22, GIRL.id, 'sabotage', target.id, { roll: 0 }).state;
  assert.equal(madchenBloodlust(afterSabotage.dynasty.heirs[0]), 7, '22 − 15 = 7');
  assert.equal(madchenOperationReadiness(afterSabotage, GIRL.id, 'bombing', target.id).ok, false, '7 bloodlust cannot buy the 25 bombing');

  const at25 = withBloodlust(afterSabotage, 25);
  assert.equal(madchenOperationReadiness(at25, GIRL.id, 'bombing', target.id).ok, true, '25 buys bombing once sabotage succeeded');

  const afterBombing = performMadchenOperation(at25, GIRL.id, 'bombing', target.id, { roll: 0 }).state;
  assert.equal(madchenBloodlust(afterBombing.dynasty.heirs[0]), 0, '25 − 25 = 0');
  const knifeAt39 = madchenOperationReadiness(withBloodlust(afterBombing, 39), GIRL.id, 'assassination', target.id);
  assert.equal(knifeAt39.ok, false, '39 cannot buy the knife');
  assert.match(knifeAt39.reason, /bloodlust/i);
  assert.match(knifeAt39.reason, /40/);
  assert.match(knifeAt39.reason, /39/);
  assert.equal(
    madchenOperationReadiness(withBloodlust(afterBombing, 40), GIRL.id, 'assassination', target.id).ok,
    true,
    '40 buys the knife once bombing and sabotage succeeded'
  );

  const cold = withBloodlust(base, 0);
  const refused = performMadchenOperation(cold, GIRL.id, 'sabotage', target.id, { roll: 1 });
  assert.equal(refused.ok, false, 'a cold ledger cannot attempt, so no failure refund is minted');
  assert.equal(refused.state, cold, 'a refused attempt leaves the campaign untouched');
  assert.equal(madchenBloodlust(refused.state.dynasty.heirs[0]), 0);
  assert.equal(madchenOperationReadiness(refused.state, GIRL.id, 'sabotage', target.id).ok, false);
}],
  ['heat cools 8 per cycle: the 80 lock is a rest beat, not a sentence', () => {
  const base = blooded(campaign());
  const target = base.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;

  const at67 = withHeat(base, 67);
  const failed = performMadchenOperation(at67, GIRL.id, 'sabotage', target.id, { roll: 1 });
  assert.equal(failed.success, false);
  assert.equal(madchenHeat(failed.state.dynasty.heirs[0]), 81, 'a failed operation at 67 adds 14 heat');
  const locked = madchenOperationReadiness(failed.state, GIRL.id, 'sabotage', target.id);
  assert.equal(locked.ok, false, 'heat 81 locks the cell');
  assert.match(locked.reason, /heat/i);

  const after = advanceGlobalCycle(failed.state);
  assert.equal(madchenHeat(after.dynasty.heirs[0]), 81 - MADCHEN_HEAT_DECAY_PER_CYCLE);
  assert.equal(madchenHeat(after.dynasty.heirs[0]), 73);
  assert.equal(madchenOperationReadiness(after, GIRL.id, 'sabotage', target.id).ok, true, 'one rest cycle reopens the rung');

  assert.equal(madchenHeat(advanceGlobalCycle(withHeat(base, 4)).dynasty.heirs[0]), 0, 'heat never goes below zero');
  assert.equal(madchenHeat(advanceGlobalCycle(withHeat(base, 0)).dynasty.heirs[0]), 0, 'zero stays zero');
  assert.equal(madchenHeat(advanceGlobalCycle(withHeat(base, 100)).dynasty.heirs[0]), 92, 'the cap cools, never exceeds 100');
  assert.equal(madchenHeat(advanceGlobalCycle(withHeat(base, 130)).dynasty.heirs[0]), 92, 'over-cap input is clamped before the cool');

  const cold = withHeat(base, 0);
  assert.equal(decayMadchenHeat(cold), cold, 'no heat means the same campaign reference');
  const noHeirs: CampaignState = { ...base, dynasty: { ...base.dynasty, heirs: [] } };
  assert.equal(decayMadchenHeat(noHeirs), noHeirs, 'an heir-less campaign is unchanged');
  assert.deepEqual(decayMadchenHeat(noHeirs), noHeirs);
  assert.equal(madchenHeat(withHeat(base, 81).dynasty.heirs[0]), 81, 'the input is not mutated');
}],
  ['sabotage, bombing and assassination chain with real consequences and spend bloodlust', () => {
  const seed = blooded(campaign());
  const target = seed.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
  const region = seed.nations.find((n) => n.id === target.id)!;
  const sabotaged = performMadchenOperation(seed, GIRL.id, 'sabotage', target.id, { roll: 0 });
  assert.equal(sabotaged.ok && sabotaged.success, true);
  let s = sabotaged.state;
  const afterSabotage = s.nations.find((n) => n.id === target.id)!;
  assert.equal(afterSabotage.stability, Math.max(0, region.stability - 10));
  assert.equal(afterSabotage.infiltration, Math.min(100, (region.infiltration ?? 0) + 5));
  assert.equal(s.dinarii, seed.dinarii - 45);
  assert.equal(madchenBloodlust(s.dynasty.heirs[0]), 85);
  assert.equal(s.dynasty.heirs[0].madchen?.operations?.at(-1)?.kind, 'sabotage');
  assert.equal(madchenOperationReadiness(s, GIRL.id, 'bombing', target.id).ok, true);
  const bombed = performMadchenOperation(s, GIRL.id, 'bombing', target.id, { roll: 0 });
  assert.equal(bombed.success, true);
  s = bombed.state;
  const afterBomb = s.nations.find((n) => n.id === target.id)!;
  assert.equal(afterBomb.stability, Math.max(0, afterSabotage.stability - 20));
  assert.equal(afterBomb.garrisonPower, Math.max(0, region.garrisonPower - 8));
  assert.equal(madchenBloodlust(s.dynasty.heirs[0]), 60);
  assert.equal(madchenOperationReadiness(s, GIRL.id, 'assassination', target.id).ok, true);
  const killed = performMadchenOperation(s, GIRL.id, 'assassination', target.id, { roll: 0 });
  assert.equal(killed.success, true);
  s = killed.state;
  assert.equal(s.nations.find((n) => n.id === target.id)!.regulatorAlive, false);
  assert.equal(s.dynasty.heirs[0].madchen?.operations?.length, 3);
  assert.equal(s.dynasty.heirs[0].madchen?.heat, 39);
  assert.equal(madchenBloodlust(s.dynasty.heirs[0]), 20);
  assert.equal(madchenOperationReadiness(s, GIRL.id, 'sabotage', target.id).ok, false, 'the dead ruler ends the cell\'s target');
}],
  ['a failed operation burns the coin and raises heat without moving the city', () => {
  const seed = blooded(campaign());
  const target = seed.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
  const failed = performMadchenOperation(seed, GIRL.id, 'sabotage', target.id, { roll: 1 });
  assert.equal(failed.ok, true);
  assert.equal(failed.success, false);
  assert.equal(failed.state.dinarii, seed.dinarii - 45);
  assert.equal(failed.state.nations.find((n) => n.id === target.id)!.stability, target.stability);
  assert.equal(failed.state.dynasty.heirs[0].madchen?.heat, 14);
  assert.equal(madchenBloodlust(failed.state.dynasty.heirs[0]), 90, 'failure refunds a sliver of bloodlust but costs heat');
  assert.equal(failed.state.dynasty.heirs[0].madchen?.operations?.[0].success, false);
}],
  ['humiliation shock shakes only the rivals and is spent by the one arena card that felt it', () => {
  const signatures = (units: CombatState['units']) =>
    units.map((u) => ({ id: u.id, faction: u.faction, attack: u.attack, armor: u.armor }));
  const base = campaign();
  const nation = base.nations[0];
  const plain = createCombatEncounter(nation, 'gladiator_games', base, { spectator: true });
  const shock = { cycle: base.cycle, attack: 2, armor: 1, source: 'humiliation' };
  const shockedCampaign: CampaignState = { ...base, arenaDestabilisation: shock };
  const shocked = createCombatEncounter(nation, 'gladiator_games', shockedCampaign, { spectator: true });

  const plainPlayers = signatures(plain.units.filter((u) => u.faction === 'player'));
  const shockedPlayers = signatures(shocked.units.filter((u) => u.faction === 'player'));
  assert.deepEqual(shockedPlayers, plainPlayers, 'the player roster stands unshaken: the mockery costs rivals only');
  const plainEnemies = plain.units.filter((u) => u.faction === 'enemy');
  const shockedEnemies = shocked.units.filter((u) => u.faction === 'enemy');
  assert.equal(shockedEnemies.length, plainEnemies.length);
  for (const enemy of plainEnemies) {
    const shaken = shockedEnemies.find((u) => u.id === enemy.id)!;
    assert.ok(shaken, 'both encounters field the same rival unit');
    assert.equal(shaken.attack, Math.max(1, enemy.attack - 2), 'rival attack −2, floored at 1');
    assert.equal(shaken.armor, Math.max(0, enemy.armor - 1), 'rival armour −1, floored at 0');
  }
  const shockLog = shocked.logs.find((l) => l.id === 'log_humiliation_shock');
  assert.ok(shockLog, 'the crowd tells the player exactly what changed');
  assert.match(shockLog.text, /rivals' side/);
  assert.equal(/every fighter/i.test(shockLog.text), false, 'the copy no longer blames the player own fighters');

  const stale = createCombatEncounter(nation, 'gladiator_games', { ...shockedCampaign, arenaDestabilisation: { ...shock, cycle: base.cycle - 3 } }, { spectator: true });
  assert.deepEqual(signatures(stale.units), signatures(plain.units), 'laughter older than the verdict cycle no longer lands');
  assert.equal(stale.logs.some((l) => l.id === 'log_humiliation_shock'), false);

  const brawl = createCombatEncounter(nation, 'brawl', shockedCampaign);
  const brawlPlain = createCombatEncounter(nation, 'brawl', base);
  assert.deepEqual(signatures(brawl.units), signatures(brawlPlain.units), 'a non-arena mission ignores the waiting shock');
  assert.equal(brawl.logs.some((l) => l.id === 'log_humiliation_shock'), false);
  assert.equal(shockedCampaign.arenaDestabilisation?.attack, 2, 'reading the shock never consumes it');

  const crushing: CampaignState = { ...base, arenaDestabilisation: { ...shock, attack: 99, armor: 99 } };
  const crushed = createCombatEncounter(nation, 'gladiator_games', crushing, { spectator: true });
  for (const enemy of crushed.units.filter((u) => u.faction === 'enemy')) {
    assert.equal(enemy.attack, 1, 'shock never drops a rival below 1 attack');
    assert.equal(enemy.armor, 0, 'shock never drops a rival below 0 armour');
  }
  assert.equal(crushed.logs.some((l) => l.id === 'log_humiliation_shock'), true);
}],
  ['one arena card spends the humiliation shock: the following card starts clean', () => {
  const signatures = (units: CombatState['units']) =>
    units.map((u) => ({ id: u.id, faction: u.faction, attack: u.attack, armor: u.armor }));
  const base = campaign();
  const nation = base.nations[0];
  const shocked: CampaignState = { ...base, arenaDestabilisation: { cycle: base.cycle, attack: 2, armor: 1, source: 'humiliation' } };

  assert.equal(spendArenaDestabilisation(shocked, 'brawl'), shocked, 'a non-arena mission leaves the shock waiting');
  assert.equal(spendArenaDestabilisation(shocked, 'assassination'), shocked);
  const spent = spendArenaDestabilisation(shocked, 'gladiator_games');
  assert.equal(spent.arenaDestabilisation, null, 'the arena card consumes the shock');
  assert.equal(shocked.arenaDestabilisation?.attack, 2, 'the input campaign is not mutated');

  const first = createCombatEncounter(nation, 'gladiator_games', shocked, { spectator: true });
  assert.equal(first.logs.some((l) => l.id === 'log_humiliation_shock'), true, 'the card right after the verdict feels it');
  const nextCampaign = spendArenaDestabilisation({ ...shocked, cycle: shocked.cycle + 1 }, 'gladiator_games');
  const second = createCombatEncounter(nation, 'gladiator_games', nextCampaign, { spectator: true });
  const plainSecond = createCombatEncounter(nation, 'gladiator_games', { ...base, cycle: base.cycle + 1 }, { spectator: true });
  assert.equal(second.logs.some((l) => l.id === 'log_humiliation_shock'), false, 'the laughter is spent once');
  assert.deepEqual(signatures(second.units), signatures(plainSecond.units), 'the second card is a clean fight');
}],
  ['the revived beast roster includes the cave bear and the pack hyena', () => {
  assert.deepEqual([...SPECTACLE_BEASTS], ['wolf', 'lion', 'chimera', 'bear', 'hyena']);
  for (const kind of ['bear', 'hyena'] as const) {
    const state = campaign({ dinarii: 5000 });
    const combat = startArenaShow(
      createCombatEncounter(state.nations[0], 'gladiator_games', state, { spectator: true }),
      state
    );
    const before = combat.units.length;
    const out = spectacleUnleashBeast(state, combat, kind);
    assert.equal(out.ok, true, `${kind} can be released`);
    assert.equal(out.combat.units.length, before + 1);
    assert.ok(out.combat.units.some((u) => u.beastArchetype === (kind === 'bear' ? 'arena_lion' : 'dire_wolf')));
    assert.ok(out.campaign.dinarii < state.dinarii);
  }
}],
  ['a child in the Child\'s Trial is seized by battle-fury: +5 attack, −1 armour and a show log', () => {
  const seed = campaign();
  const heir = seed.dynasty.heirs[0];
  const bout = createCombatEncounter(seed.nations[0], 'gladiator_games', seed, {
    spectator: true,
    spectatorBout: { category: 'child_ludus', fighter: { kind: 'child', id: heir.id, name: heir.name, heirId: heir.id } },
  });
  const pre = bout.units.find((u) => u.faction === 'player' && u.roleTag === 'Atlantis Heir');
  assert.ok(pre, 'the Child Trial fields the heir');
  assert.equal(pre.berserk, undefined, 'the fury is an arena-show state, not a tactical buff');
  const started = startArenaShow(bout, seed);
  const furious = started.units.find((u) => u.id === pre.id)!;
  assert.equal(furious.berserk, true);
  assert.equal(furious.attack, pre.attack + 5);
  assert.equal(furious.armor, Math.max(0, pre.armor - 1));
  assert.ok(started.logs.some((l) => l.id === 'log_heir_berserk' && l.text.includes(heir.name)));
  assert.equal(started.units.some((u) => u.faction === 'enemy' && u.berserk), false);
}],
  ['first blood is a full 15-second show for every Mädchen, not a 7.8s execution', () => {
  function finishShow(seed: CampaignState, start: CombatState): CombatState {
    let state = seed;
    let combat = start;
    for (let step = 0; step < 600 && !combat.arenaShow?.finished; step += 1) {
      const next = advanceArenaShow(state, combat, 50);
      state = next.campaign;
      combat = next.combat;
    }
    assert.equal(combat.arenaShow?.finished, true, 'the real-time show should reach a verdict within 30s');
    return combat;
  }
  function firstBlood(extra: Partial<DynastyHeir> = {}) {
    const seed = campaign();
    const heir = { ...GIRL, ...extra };
    seed.dynasty.heirs = [heir];
    const start = startArenaShow(
      createCombatEncounter(seed.nations[0], 'gladiator_games', seed, {
        spectator: true,
        spectatorBout: {
          category: 'unterkind_practice',
          fighter: { kind: 'madchen', id: heir.id, name: heir.name, heirId: heir.id },
          victim: { kind: 'unterkind', id: 'arena_unterkind_orphan', name: 'Unterkind Orphan' },
        },
      }),
      seed
    );
    const ally = start.units.find((u) => u.roleTag === 'Atlantis Mädchen')!;
    const enemy = start.units.find((u) => u.id === 'enemy_bout_unterkind')!;
    return { start, ally, enemy, end: finishShow(seed, start) };
  }

  const fresh = firstBlood();
  assert.equal(fresh.enemy.hp, 52, 'a freshly graduated 22-attack Mädchen faces a 52-hp opponent');
  assert.equal(fresh.enemy.maxHp, 52);
  assert.equal(fresh.enemy.attack, 10, 'the branded child is still dangerous');
  assert.equal(fresh.enemy.roleTag, 'Unterkind Branded Child', 'the opponent identity and model choice do not change');
  assert.equal(fresh.end.phase, 'victory', 'the Mädchen still takes her first blood');
  assert.equal(fresh.end.arenaShow?.elapsedMs, 15_500, '15.5s, matching the 15.6s ordinary house card');
  assert.equal(fresh.end.units.find((u) => u.id === fresh.ally.id)?.hp, 32, 'she earns the win and loses some health');

  const houseSeed = createInitialCampaign(PROFILE);
  const house = finishShow(houseSeed, startArenaShow(createCombatEncounter(houseSeed.nations[0], 'gladiator_games', houseSeed), houseSeed));
  assert.ok(Math.abs((fresh.end.arenaShow?.elapsedMs ?? 0) - (house.arenaShow?.elapsedMs ?? 0)) <= 1_000, 'first blood sits in the same show-length band as the house card');

  // Tutoring and combat levels raise her attack. The Unterkind must scale with
  // that live attack, or a prepared player gets an even shorter first blood.
  for (const extra of [
    { tutoringLevel: 1 },
    { tutoringLevel: 2 },
    { tutoringLevel: 3 },
    { combatLevel: 2, combatXp: 100 },
    { combatLevel: 3, combatXp: 200 },
  ] as Partial<DynastyHeir>[]) {
    const trained = firstBlood(extra);
    assert.equal(trained.end.phase, 'victory', JSON.stringify(extra));
    assert.ok(trained.enemy.hp >= 59, 'the opponent scales up from the 52-hp baseline');
    assert.ok((trained.end.arenaShow?.elapsedMs ?? 0) >= 14_000, 'trained Mädchen get a full-length show: ' + JSON.stringify(extra) + ' / ' + trained.end.arenaShow?.elapsedMs);
    assert.ok((trained.end.arenaShow?.elapsedMs ?? 0) <= 16_000, 'the show never drags: ' + JSON.stringify(extra));
  }
}],
  ['DARK-87-02: the assassination copy and the ledger agree on +10 notoriety, never +25', () => {
  const seed = blooded(campaign());
  const target = seed.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
  const sabotage = performMadchenOperation(seed, GIRL.id, 'sabotage', target.id, { roll: 0 });
  const bomb = performMadchenOperation(sabotage.state, GIRL.id, 'bombing', target.id, { roll: 0 });
  assert.equal(bomb.success, true, 'the bombing lands so the knife is unlocked');
  const before = bomb.state.notoriety;
  const killed = performMadchenOperation(bomb.state, GIRL.id, 'assassination', target.id, { roll: 0 });
  assert.equal(killed.ok, true);
  assert.equal(killed.success, true, 'the assassination lands');

  // The real delta: the assassination deed weighs 20 ethics → 10 notoriety.
  assert.equal(killed.state.notoriety - before, 10, 'an assassination adds exactly +10 notoriety, not +25');
  assert.equal(
    killed.state.notoriety,
    computeNotorietyFromDeeds(killed.state.deeds, killed.state.clearedDeedIds),
    'the displayed meter and the deed ledger agree'
  );

  // The player-facing definition must quote the honest figure.
  const copy = madchenOperationDef('assassination').description;
  assert.match(copy, /\+10 notoriety/, 'the copy names the real +10 notoriety');
  assert.doesNotMatch(copy, /25\s*notoriety|notoriety\s*\+?\s*25/i, 'the stale +25 notoriety is gone');
  assert.match(copy, /\+25 heat/, 'the +25 belongs to heat, not notoriety');
}],
];













test('madchenOperations.test.ts — 12 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'madchenOperations.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
