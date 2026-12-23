import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createInitialCampaign } from './strategyEngine';
import { createCombatEncounter } from './combatEngine';
import { spectacleUnleashBeast, SPECTACLE_BEASTS } from './spectacleInterventions';
import { advanceArenaShow, startArenaShow } from './arenaShow';
import {
  MADCHEN_BLOODLUST_MAX,
  madchenBloodlust,
  madchenBloodlustTier,
  madchenOperationReadiness,
  performMadchenOperation,
  recordMadchenArenaVictory,
} from './madchenOperations';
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

test('a Mädchen victory draws first blood once at +22, later wins at +8, and stays bounded', () => {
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
});

test('the quiet ladder requires graduation, first blood, a prior sabotage and a prior bombing', () => {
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
});

test('sabotage, bombing and assassination chain with real consequences and spend bloodlust', () => {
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
});

test('a failed operation burns the coin and raises heat without moving the city', () => {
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
});

test('humiliation destabilisation weakens all fighters in the next amphitheatre bout only', () => {
  const base = campaign();
  const nation = base.nations[0];
  const plain = createCombatEncounter(nation, 'gladiator_games', base, { spectator: true });
  const shockedCampaign: CampaignState = { ...base, arenaDestabilisation: { cycle: base.cycle, attack: 2, armor: 1, source: 'humiliation' } };
  const shocked = createCombatEncounter(nation, 'gladiator_games', shockedCampaign, { spectator: true });
  const plainUnit = plain.units.find((u) => u.faction === 'player')!;
  const shockedUnit = shocked.units.find((u) => u.id === plainUnit.id)!;
  assert.ok(plainUnit && shockedUnit, 'both encounters field the same player unit');
  assert.equal(shockedUnit.attack, Math.max(1, plainUnit.attack - 2));
  assert.equal(shockedUnit.armor, Math.max(0, plainUnit.armor - 1));
  assert.ok(shocked.logs.some((l) => l.id === 'log_humiliation_shock'));
  const stale = createCombatEncounter(nation, 'gladiator_games', { ...shockedCampaign, arenaDestabilisation: { ...shockedCampaign.arenaDestabilisation!, cycle: base.cycle - 3 } }, { spectator: true });
  assert.equal(stale.units.find((u) => u.id === plainUnit.id)!.attack, plainUnit.attack, 'the laughter fades after the next bout');
  assert.equal(stale.logs.some((l) => l.id === 'log_humiliation_shock'), false);
});

test('the revived beast roster includes the cave bear and the pack hyena', () => {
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
});

test('a child in the Child\'s Trial is seized by battle-fury: +5 attack, −1 armour and a show log', () => {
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
});

test('first blood is a full 15-second show for every Mädchen, not a 7.8s execution', () => {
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
});
