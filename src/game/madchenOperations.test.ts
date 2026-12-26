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
  MADCHEN_OPERATIONS,
  decayMadchenHeat,
  madchenBloodlust,
  madchenBloodlustTier,
  madchenHeat,
  madchenOperationDef,
  madchenFamilicideReadiness,
  madchenOperationReadiness,
  performMadchenFamilicide,
  performMadchenOperation,
  recordMadchenArenaVictory,
} from './madchenOperations';
import type { MadchenOperationKind } from './madchenOperations';
import { madchenNotoriety } from './madchenHell';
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

/* Wave 103 (Lane C, E3) — family-execution fixtures: a Berserk Mädchen, a
   hidden bastard of the adultery roll, a legitimate designated heir, and the
   consort on the dynasty (spouseAgentId + spouseName). */
const BASTARD: DynastyHeir = {
  ...GIRL,
  id: 'heir_bastard_3_1',
  name: 'Bastard of Livia',
  isBastard: true,
  isDesignatedHeir: false,
  madchen: { enrolled: false, trainingCycles: 0, graduated: false },
};

const LEGIT: DynastyHeir = {
  ...GIRL,
  id: 'heir_legit_1',
  name: 'Primus Vex',
  gender: 'male',
  isBastard: false,
  isDesignatedHeir: true,
  madchen: { enrolled: false, trainingCycles: 0, graduated: false },
};

function familySeed(over: Partial<NonNullable<DynastyHeir['madchen']>> = {}): CampaignState {
  const base = campaign();
  const girl: DynastyHeir = {
    ...GIRL,
    madchen: {
      enrolled: true,
      trainingCycles: 3,
      graduated: true,
      firstBloodCycle: 1,
      bloodlust: 95,
      heat: 0,
      notoriety: 0,
      operations: [],
      ...over,
    },
  };
  return {
    ...base,
    dinarii: 1000,
    ethicalScore: 0,
    imperialSuspicion: 20,
    dynasty: {
      ...base.dynasty,
      spouseName: 'Livia Vex',
      spouseAgentId: 'agent_livia',
      fear: 0,
      heirs: [girl, { ...BASTARD }, { ...LEGIT }],
    },
  };
}

function withKeeper(state: CampaignState, keeper: NonNullable<NonNullable<DynastyHeir['madchen']>['keeper']>): CampaignState {
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((h) =>
        h.id === GIRL.id ? { ...h, madchen: { ...h.madchen!, keeper } } : h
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

function withNotoriety(state: CampaignState, notoriety: number): CampaignState {
  return {
    ...state,
    dynasty: {
      ...state.dynasty,
      heirs: state.dynasty.heirs.map((heir) =>
        heir.id === GIRL.id ? { ...heir, madchen: { ...heir.madchen!, notoriety } } : heir
      ),
    },
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['a Mädchen victory draws first blood once at +22, later wins feed it by +8, and bloodlust caps at 100', () => {
  const start = campaign();
  const first = recordMadchenArenaVictory(start, GIRL.id);
  assert.equal(madchenBloodlust(first.dynasty.heirs[0]), 22);
  assert.equal(first.dynasty.heirs[0].madchen?.firstBloodCycle, start.cycle);
  const again = recordMadchenArenaVictory(first, GIRL.id);
  assert.equal(madchenBloodlust(again.dynasty.heirs[0]), 30, 'subsequent wins feed the hunger (+8)');
  assert.equal(again.dynasty.heirs[0].madchen?.firstBloodCycle, start.cycle, 'first blood is never overwritten');
  assert.equal(madchenBloodlustTier(0).id, 'cold');
  assert.equal(madchenBloodlustTier(50).id, 'thirsting');
  assert.equal(madchenBloodlustTier(95).id, 'berserk');
  const low = recordMadchenArenaVictory(
    { ...first, dynasty: { ...first.dynasty, heirs: [{ ...first.dynasty.heirs[0], madchen: { ...first.dynasty.heirs[0].madchen!, bloodlust: 3 } }] } },
    GIRL.id
  );
  assert.equal(madchenBloodlust(low.dynasty.heirs[0]), 11, 'a later win adds +8 from any level, never subtracts');
  const capped = recordMadchenArenaVictory(
    { ...first, dynasty: { ...first.dynasty, heirs: [{ ...first.dynasty.heirs[0], madchen: { ...first.dynasty.heirs[0].madchen!, bloodlust: 96 } }] } },
    GIRL.id
  );
  assert.equal(madchenBloodlust(capped.dynasty.heirs[0]), 100, 'bloodlust caps at 100');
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
  // Wave 103 (E6): the keeper's Berserk outburst can add heat inside advanceGlobalCycle,
  // so the pure decay assertions below rest on a sub-Berserk girl (bloodlust 0).
  const resting = withBloodlust(base, 0);
  const target = base.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;

  const at67 = withHeat(withBloodlust(base, 40), 67);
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

  assert.equal(madchenHeat(advanceGlobalCycle(withHeat(resting, 4)).dynasty.heirs[0]), 0, 'heat never goes below zero');
  assert.equal(madchenHeat(advanceGlobalCycle(withHeat(resting, 0)).dynasty.heirs[0]), 0, 'zero stays zero');
  assert.equal(madchenHeat(advanceGlobalCycle(withHeat(resting, 100)).dynasty.heirs[0]), 92, 'the cap cools, never exceeds 100');
  assert.equal(madchenHeat(advanceGlobalCycle(withHeat(resting, 130)).dynasty.heirs[0]), 92, 'over-cap input is clamped before the cool');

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
  assert.equal(s.dinarii, seed.dinarii - 45 + madchenOperationDef('sabotage').purse, 'the sealed deed is paid by the fence');
  assert.equal(madchenOperationDef('sabotage').purse, 55);
  assert.match(sabotaged.message, /fence pays \+55 DA/);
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
  assert.equal(fresh.enemy.attack, 46, 'twice her 22 attack plus two: the branded child is genuinely dangerous');
  assert.equal(fresh.enemy.roleTag, 'Unterkind Branded Child', 'the opponent identity and model choice do not change');
  assert.equal(fresh.end.phase, 'victory', 'the Mädchen still takes her first blood');
  assert.equal(fresh.end.arenaShow?.elapsedMs, 15_500, '15.5s, matching the 15.6s ordinary house card');
  assert.equal(fresh.ally.maxHp, 121, 'the first-blood fever carries her: ceil(22 attack × 5.5) hp');
  assert.equal(fresh.end.units.find((u) => u.id === fresh.ally.id)?.hp, 13, 'she wins with 13 hp left — a blood-costing first kill');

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
  ['E2: the four hell ops append after assassination at frozen prices and need no ladder', () => {
  assert.deepEqual(
    MADCHEN_OPERATIONS.map((o) => o.kind),
    ['sabotage', 'bombing', 'assassination', 'kidnapping', 'arson', 'garrison_turn', 'spectacle_execution'],
    'the legacy ladder stays first and the hell ops append after it'
  );
  const expected: Array<{ kind: MadchenOperationKind; cost: number; baseChance: number; bloodCost: number }> = [
    { kind: 'kidnapping', cost: 70, baseChance: 0.58, bloodCost: 20 },
    { kind: 'arson', cost: 80, baseChance: 0.55, bloodCost: 22 },
    { kind: 'garrison_turn', cost: 120, baseChance: 0.48, bloodCost: 30 },
    { kind: 'spectacle_execution', cost: 140, baseChance: 0.45, bloodCost: 45 },
  ];
  const base = blooded(campaign());
  const target = base.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
  for (const { kind, cost, baseChance, bloodCost } of expected) {
    const def = madchenOperationDef(kind);
    assert.equal(def.cost, cost, `${kind} costs ${cost} DA`);
    assert.equal(def.baseChance, baseChance, `${kind} base chance is ${baseChance}`);
    assert.equal(def.bloodCost, bloodCost, `${kind} is priced at ${bloodCost} bloodlust`);
    assert.ok(def.label.length > 0 && def.description.length > 0, `${kind} has player-facing copy`);
    const ready = madchenOperationReadiness(withBloodlust(base, bloodCost), GIRL.id, kind, target.id);
    assert.equal(ready.ok, true, `${kind} needs no sabotage/bombing ladder`);
    assert.equal(ready.cost, cost);
    const short = madchenOperationReadiness(withBloodlust(base, bloodCost - 1), GIRL.id, kind, target.id);
    assert.equal(short.ok, false, `${kind} is gated at ${bloodCost} bloodlust`);
    assert.match(short.reason, new RegExp(String(bloodCost)));
    assert.equal(short.chance, 0, 'a refused rung quotes no odds');
  }
}],
  ['W2: the odds climb above the rung price with bloodlust, cool with heat, and the fence purse is printed per rung', () => {
    const purses: Array<[MadchenOperationKind, number]> = [
      ['sabotage', 55], ['bombing', 130], ['assassination', 270], ['kidnapping', 90],
      ['arson', 110], ['garrison_turn', 190], ['spectacle_execution', 235],
    ];
    for (const [kind, purse] of purses) assert.equal(madchenOperationDef(kind).purse, purse, `${kind} pays ${purse} DA on a sealed deed`);
    const base = blooded(campaign());
    const target = base.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
    const atPrice = madchenOperationReadiness(withBloodlust(base, 15), GIRL.id, 'sabotage', target.id);
    assert.equal(atPrice.ok, true);
    assert.equal(atPrice.chance, 0.62, 'at exactly the 15 bloodlust price, the odds are the printed base chance');
    const above = madchenOperationReadiness(withBloodlust(base, 40), GIRL.id, 'sabotage', target.id);
    assert.ok(Math.abs(above.chance - (0.62 + 25 * 0.004)) < 1e-9, 'each bloodlust point above the price adds 0.004 chance');
    assert.ok(above.chance > atPrice.chance, 'a blood-drunk Mädchen has better odds, not worse');
    const cooled = madchenOperationReadiness(withHeat(withBloodlust(base, 40), 40), GIRL.id, 'sabotage', target.id).chance;
    assert.ok(Math.abs(cooled - (above.chance - 40 * 0.002)) < 1e-9, 'each heat point removes 0.002 chance');
    assert.equal(madchenOperationReadiness(withBloodlust(base, 100), GIRL.id, 'sabotage', target.id).chance, 0.95, 'chance caps at 95');
    assert.ok(Math.abs(madchenOperationReadiness(withBloodlust(base, 100), GIRL.id, 'kidnapping', target.id).chance - 0.9) < 1e-9, 'kidnapping: 0.58 + 80 points × 0.004 = 0.90');
  }],
  ['E2: the shared heat lock 80 gates every hell op', () => {
  const base = blooded(campaign());
  const target = base.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
  for (const kind of ['kidnapping', 'arson', 'garrison_turn', 'spectacle_execution'] as const) {
    const ready = withHeat(withBloodlust(base, 100), 79);
    assert.equal(madchenOperationReadiness(ready, GIRL.id, kind, target.id).ok, true, `${kind} works at heat 79`);
    const locked = madchenOperationReadiness(withHeat(ready, 80), GIRL.id, kind, target.id);
    assert.equal(locked.ok, false, `${kind} locks at heat 80`);
    assert.match(locked.reason, /Heat is too high/);
  }
}],
  ['E2: the new ops land their frozen nation deltas, coin, heat and hell notoriety on success', () => {
  const rows: Array<{
    kind: MadchenOperationKind;
    cost: number;
    bloodCost: number;
    stability: number;
    infiltration: number;
    garrisonPower: number;
    heat: number;
    notoriety: number;
    deed: 'zersetzung' | 'execution';
  }> = [
    { kind: 'kidnapping', cost: 70, bloodCost: 20, stability: 72, infiltration: 16, garrisonPower: 50, heat: 8, notoriety: 8, deed: 'zersetzung' },
    { kind: 'arson', cost: 80, bloodCost: 22, stability: 68, infiltration: 10, garrisonPower: 44, heat: 12, notoriety: 10, deed: 'zersetzung' },
    { kind: 'garrison_turn', cost: 120, bloodCost: 30, stability: 80, infiltration: 20, garrisonPower: 35, heat: 14, notoriety: 12, deed: 'zersetzung' },
    { kind: 'spectacle_execution', cost: 140, bloodCost: 45, stability: 60, infiltration: 10, garrisonPower: 50, heat: 25, notoriety: 18, deed: 'execution' },
  ];
  for (const row of rows) {
    const seed = withBloodlust(blooded(campaign()), 100);
    const target = seed.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
    const seeded: CampaignState = {
      ...seed,
      nations: seed.nations.map((n) =>
        n.id === target.id ? { ...n, stability: 80, infiltration: 10, garrisonPower: 50, regulatorAlive: true } : n
      ),
    };
    const result = performMadchenOperation(seeded, GIRL.id, row.kind, target.id, { roll: 0 });
    assert.equal(result.ok, true, `${row.kind} is attemptable`);
    assert.equal(result.success, true, `${row.kind} succeeds at roll 0`);
    const s = result.state;
    const nation = s.nations.find((n) => n.id === target.id)!;
    assert.equal(nation.stability, row.stability, `${row.kind} stability`);
    assert.equal(nation.infiltration, row.infiltration, `${row.kind} infiltration`);
    assert.equal(nation.garrisonPower, row.garrisonPower, `${row.kind} garrison`);
    assert.equal(nation.regulatorAlive, true, `${row.kind} does not kill the Regulator`);
    assert.equal(
      s.dinarii,
      1000 - row.cost + madchenOperationDef(row.kind).purse,
      `${row.kind} coin: outlay minus the fence's purse on a sealed deed`
    );
    assert.ok(madchenOperationDef(row.kind).purse > 0, `${row.kind} has a purse`);
    assert.equal(madchenBloodlust(s.dynasty.heirs[0]), 100 - row.bloodCost, `${row.kind} bloodlust`);
    assert.equal(s.dynasty.heirs[0].madchen?.heat, row.heat, `${row.kind} heat`);
    assert.equal(madchenNotoriety(s.dynasty.heirs[0]), row.notoriety, `${row.kind} hell notoriety`);
    const record = s.dynasty.heirs[0].madchen?.operations?.at(-1);
    assert.equal(record?.kind, row.kind);
    assert.equal(record?.success, true);
    assert.equal(s.deeds.at(-1)?.kind, row.deed, `${row.kind} books a ${row.deed} deed`);
    assert.match(result.message, /Heat \d+/);
  }
}],
  ['E2: a failed hell op burns its coin and adds 14 heat, but leaves hell notoriety and the city untouched', () => {
  const rows: Array<[MadchenOperationKind, number, number]> = [
    ['kidnapping', 70, 20],
    ['arson', 80, 22],
    ['garrison_turn', 120, 30],
    ['spectacle_execution', 140, 45],
  ];
  for (const [kind, cost, bloodCost] of rows) {
    const seed0 = withBloodlust(blooded(campaign()), 100);
    const target = seed0.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
    const seeded: CampaignState = {
      ...seed0,
      nations: seed0.nations.map((n) =>
        n.id === target.id ? { ...n, stability: 80, infiltration: 10, garrisonPower: 50, regulatorAlive: true } : n
      ),
      dynasty: {
        ...seed0.dynasty,
        heirs: seed0.dynasty.heirs.map((h) =>
          h.id === GIRL.id ? { ...h, madchen: { ...h.madchen!, notoriety: 7 } } : h
        ),
      },
    };
    const result = performMadchenOperation(seeded, GIRL.id, kind, target.id, { roll: 1 });
    assert.equal(result.ok, true, `${kind} is attemptable`);
    assert.equal(result.success, false, `${kind} fails at roll 1`);
    const nation = result.state.nations.find((n) => n.id === target.id)!;
    assert.equal(nation.stability, 80, `${kind} failure leaves stability`);
    assert.equal(nation.infiltration, 10);
    assert.equal(nation.garrisonPower, 50);
    assert.equal(nation.regulatorAlive, true);
    assert.equal(result.state.dinarii, 1000 - cost, `${kind} coin is spent on the attempt`);
    assert.equal(madchenBloodlust(result.state.dynasty.heirs[0]), 100 - bloodCost + 5, `${kind} failure refunds 5 bloodlust`);
    assert.equal(result.state.dynasty.heirs[0].madchen?.heat, 14, `${kind} failure is a flat +14 heat`);
    assert.equal(madchenNotoriety(result.state.dynasty.heirs[0]), 7, `${kind} failure adds no hell notoriety`);
    assert.equal(result.state.dynasty.heirs[0].madchen?.operations?.at(-1)?.success, false);
    assert.equal(result.state.deeds.length, seeded.deeds.length, `${kind} failure records no deed`);
    assert.match(result.message, /fails/i);
  }
}],
  ['E2: hell notoriety is bounded at 100 and only a success moves it', () => {
  const seed = withNotoriety(withBloodlust(blooded(campaign()), 100), 97);
  const target = seed.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
  const arson = performMadchenOperation(seed, GIRL.id, 'arson', target.id, { roll: 0 });
  assert.equal(arson.success, true);
  assert.equal(madchenNotoriety(arson.state.dynasty.heirs[0]), 100, '97 + 10 is clamped at 100');
  const failed = performMadchenOperation(seed, GIRL.id, 'spectacle_execution', target.id, { roll: 1 });
  assert.equal(failed.success, false);
  assert.equal(madchenNotoriety(failed.state.dynasty.heirs[0]), 97, 'failure leaves notoriety untouched');
  const legacy = blooded(campaign());
  assert.equal(legacy.dynasty.heirs[0].madchen?.notoriety, undefined, 'legacy save has no notoriety field');
  assert.equal(madchenNotoriety(legacy.dynasty.heirs[0]), 0, 'legacy saves read as zero');
}],
  ['E2: the legacy ladder feeds hell notoriety 4 / 8 / 18, and the new ops inherit the standing refusal gates', () => {
  const seed = blooded(campaign());
  const target = seed.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
  const s1 = performMadchenOperation(seed, GIRL.id, 'sabotage', target.id, { roll: 0 }).state;
  assert.equal(madchenNotoriety(s1.dynasty.heirs[0]), 4);
  const s2 = performMadchenOperation(s1, GIRL.id, 'bombing', target.id, { roll: 0 }).state;
  assert.equal(madchenNotoriety(s2.dynasty.heirs[0]), 12);
  const s3 = performMadchenOperation(s2, GIRL.id, 'assassination', target.id, { roll: 0 }).state;
  assert.equal(madchenNotoriety(s3.dynasty.heirs[0]), 30, 'sabotage 4 + bombing 8 + assassination 18');

  const fresh = blooded(campaign());
  const t = fresh.nations.find((n) => n.id !== 'imperium' && n.regulatorAlive)!;
  const noBlood = madchenOperationReadiness(campaign(), GIRL.id, 'kidnapping', t.id);
  assert.equal(noBlood.ok, false, 'first blood still gates the hell ops');
  assert.match(noBlood.reason, /First she must bleed/);
  const notElite = madchenOperationReadiness(
    {
      ...fresh,
      dynasty: {
        ...fresh.dynasty,
        heirs: [{ ...fresh.dynasty.heirs[0], madchen: { enrolled: true, trainingCycles: 1, graduated: false } }],
      },
    },
    GIRL.id,
    'spectacle_execution',
    t.id
  );
  assert.equal(notElite.ok, false, 'graduation to Mädchen · Elite still gates the hell ops');
  assert.match(notElite.reason, /Elite/);
  const poor = madchenOperationReadiness(withBloodlust({ ...fresh, dinarii: 69 }, 100), GIRL.id, 'kidnapping', t.id);
  assert.equal(poor.ok, false);
  assert.match(poor.reason, /70 DA/);
  const dead = madchenOperationReadiness(
    withBloodlust(
      { ...fresh, nations: fresh.nations.map((n) => (n.id === t.id ? { ...n, regulatorAlive: false } : n)) },
      100
    ),
    GIRL.id,
    'garrison_turn',
    t.id
  );
  assert.equal(dead.ok, false);
  assert.match(dead.reason, /already dead/);
  const missing = madchenOperationReadiness(withBloodlust(fresh, 100), GIRL.id, 'arson', 'no_such_nation');
  assert.equal(missing.ok, false);
  assert.match(missing.reason, /No such target/);
}],
  ['E3: the familicide gate needs Berserk (≥95) + a failing keeper, and refuses the Imperator, legitimate heirs and herself', () => {
  const seed = familySeed();
  // (a) bloodlust 94 is not Berserk yet.
  const notBerserk = madchenFamilicideReadiness(familySeed({ bloodlust: 94 }), GIRL.id, BASTARD.id);
  assert.equal(notBerserk.ok, false);
  assert.match(notBerserk.reason, /Berserk/);
  assert.match(notBerserk.reason, /94\/100/);
  // (a) a holding keeper (staffed quality 3 = full-time, never failing) closes the gate.
  const held = withKeeper(familySeed(), { staffed: true, quality: 3, cycles: 1 });
  const keeperOk = madchenFamilicideReadiness(held, GIRL.id, BASTARD.id);
  assert.equal(keeperOk.ok, false);
  assert.match(keeperOk.reason, /keeper/i);
  const blocked = performMadchenFamilicide(held, GIRL.id, BASTARD.id, { roll: 0 });
  assert.equal(blocked.ok, false, 'the blocked op refuses');
  assert.equal(blocked.state, held, 'a blocked op changes nothing');
  // (a) absent keeper = failing + Berserk = gate open, cost 200, chance 0.40, blood 50.
  const open = madchenFamilicideReadiness(seed, GIRL.id, BASTARD.id);
  assert.equal(open.ok, true);
  assert.equal(open.cost, 200);
  assert.equal(open.chance, 0.4);
  assert.equal(open.bloodCost, 50);
  assert.equal(open.target?.kind, 'bastard');
  assert.equal(open.target?.name, BASTARD.name);
  // a staffed but under-tier keeper (quality 0 < her Berserk tier) also counts as failing.
  const weakKeeper = withKeeper(familySeed(), { staffed: true, quality: 0, cycles: 1 });
  assert.equal(madchenFamilicideReadiness(weakKeeper, GIRL.id, 'spouse').ok, true);
  // the consort resolves by name, agent id, or the `spouse` handle.
  const byName = madchenFamilicideReadiness(seed, GIRL.id, 'Livia Vex');
  const byAgent = madchenFamilicideReadiness(seed, GIRL.id, 'agent_livia');
  const byHandle = madchenFamilicideReadiness(seed, GIRL.id, 'spouse');
  assert.equal(byName.target?.kind, 'spouse');
  assert.equal(byAgent.target?.kind, 'spouse');
  assert.equal(byHandle.target?.kind, 'spouse');
  assert.equal(byHandle.target?.id, 'agent_livia');
  // (b) the Imperator, a legitimate (non-bastard) heir, and the blade herself are refused.
  const imperator = madchenFamilicideReadiness(seed, GIRL.id, 'imperium');
  assert.equal(imperator.ok, false);
  assert.match(imperator.reason, /Imperator/);
  const sovereignName = madchenFamilicideReadiness(seed, GIRL.id, PROFILE.name);
  assert.equal(sovereignName.ok, false, 'the sovereign own name is refused too');
  const legit = madchenFamilicideReadiness(seed, GIRL.id, LEGIT.id);
  assert.equal(legit.ok, false);
  assert.match(legit.reason, /bastard child or the spouse/i);
  const self = madchenFamilicideReadiness(seed, GIRL.id, GIRL.id);
  assert.equal(self.ok, false);
  assert.match(self.reason, /herself/i);
  const missing = madchenFamilicideReadiness(seed, GIRL.id, 'no_such_target');
  assert.equal(missing.ok, false);
  assert.match(missing.reason, /No such family target/);
  // cost: 50 DA is not enough for a 200 DA family execution.
  const broke = madchenFamilicideReadiness({ ...seed, dinarii: 50 }, GIRL.id, BASTARD.id);
  assert.equal(broke.ok, false);
  assert.match(broke.reason, /200 DA/);
}],
  ['E3: covert familicide removes a bastard or the consort — +25 notoriety, +20 heat, −20 ethics, −10 standing, +10 fear, deed + Acta', () => {
  const seed = familySeed();
  // (c) a bastard is removed on success.
  const result = performMadchenFamilicide(seed, GIRL.id, BASTARD.id, { roll: 0 });
  assert.equal(result.ok, true);
  assert.equal(result.success, true);
  const s = result.state;
  assert.equal(s.dinarii, 800, '200 DA is spent');
  assert.equal(s.dynasty.heirs.some((h) => h.id === BASTARD.id), false, 'the bastard is removed from the house');
  assert.equal(s.dynasty.heirs.length, 2);
  const girl = s.dynasty.heirs.find((h) => h.id === GIRL.id)!;
  assert.equal(madchenBloodlust(girl), 45, '95 − 50 blood');
  assert.equal(madchenHeat(girl), 20);
  assert.equal(madchenNotoriety(girl), 25);
  assert.equal(s.ethicalScore, -20);
  assert.equal(s.imperialSuspicion, 30, '20 + 10: −10 dynasty standing rides imperialSuspicion');
  assert.equal(s.dynasty.fear, 10);
  assert.equal(s.deeds.at(-1)?.kind, 'familicide');
  assert.match(s.deeds.at(-1)?.note ?? '', /killed in the dark/);
  assert.match(s.polityChronicle[0].headline, /quiet death/i);
  assert.ok(s.polityChronicle[0].headline.includes(BASTARD.name), 'the Acta names the dead');
  assert.equal(s.polityChronicle[0].kind, 'civic_life');
  assert.equal(s.polityChronicle[0].speakers[0], 'Acta Diurna');
  assert.equal(girl.madchen?.familicides?.length, 1);
  assert.equal(girl.madchen?.familicides?.[0].mode, 'covert');
  assert.equal(girl.madchen?.familicides?.[0].targetKind, 'bastard');
  assert.equal(girl.madchen?.familicides?.[0].success, true);
  assert.match(result.message, /quiet knife/i);
  // failure: the coin is spent, no body, +14 heat, no notoriety, no deed.
  const failed = performMadchenFamilicide(seed, GIRL.id, BASTARD.id, { roll: 1 });
  assert.equal(failed.ok, true);
  assert.equal(failed.success, false);
  assert.equal(failed.state.dinarii, 800);
  assert.equal(failed.state.dynasty.heirs.some((h) => h.id === BASTARD.id), true, 'failure leaves the bastard alive');
  const girlF = failed.state.dynasty.heirs.find((h) => h.id === GIRL.id)!;
  assert.equal(madchenBloodlust(girlF), 50, '95 − 50 + 5');
  assert.equal(madchenHeat(girlF), 14);
  assert.equal(madchenNotoriety(girlF), 0);
  assert.equal(failed.state.deeds.length, seed.deeds.length);
  assert.equal(failed.state.ethicalScore, 0);
  assert.equal(failed.state.imperialSuspicion, 20);
  assert.equal(girlF.madchen?.familicides?.[0].success, false);
  // the consort: removed by handle, the dynasty keeps its standing hit.
  const spoused = performMadchenFamilicide(seed, GIRL.id, 'spouse', { roll: 0 });
  assert.equal(spoused.success, true);
  assert.equal(spoused.state.dynasty.spouseName, null);
  assert.equal(spoused.state.dynasty.spouseAgentId, null);
  assert.equal(spoused.state.dynasty.heirs.length, 3, 'the heirs are untouched by the consort killing');
  const girlS = spoused.state.dynasty.heirs.find((h) => h.id === GIRL.id)!;
  assert.equal(madchenNotoriety(girlS), 25);
  assert.equal(girlS.madchen?.familicides?.[0].targetKind, 'spouse');
  assert.match(spoused.state.polityChronicle[0].headline, /quiet death/i);
  // the blood is spent: a second covert killing is refused until she is Berserk again.
  const again = performMadchenFamilicide(spoused.state, GIRL.id, LEGIT.id, { roll: 0 });
  assert.equal(again.ok, false, 'after the killing her bloodlust (45) is below Berserk — no second knife');
  assert.match(again.message, /Berserk/);
}],
];













test('madchenOperations.test.ts — 21 cases', async () => {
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
