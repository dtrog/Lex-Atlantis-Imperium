// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ARENA_RIVAL_BOONS,
  ARENA_RIVAL_BOON_ZERO,
  ARENA_RIVAL_TITLES,
  ARENA_RIVAL_TITLE_IDS,
  arenaRivalBoard,
  arenaRivalBoonForName,
  arenaRivalFor,
  arenaRivalKeyForName,
  arenaRivalTitleForName,
  arenaRivalTitlesFor,
  getArenaRivalBoon,
  getArenaRivalTitle,
  normalizeArenaRivals,
  recordArenaRivals,
} from './arenaFoes';
import { createInitialCampaign, applyCombatOutcome } from './strategyEngine';
import { createCombatEncounter, buildCombatOutcome } from './combatEngine';
import { startArenaShow } from './arenaShow';
import type { ArenaRivalRecord, CampaignState } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const MURMILLO = 'Murmillo Arena Champion';
const MURMILLO_KEY = 'foe:murmillo-arena-champion';
const LION = 'Caspian Arena Lion';
const LION_KEY = 'foe:caspian-arena-lion';
const RETIARIUS = 'Retiarius Trident-Master';

function baseCampaign(cycle = 5): CampaignState {
  return { ...createInitialCampaign(PROFILE), cycle };
}

function rival(partial: Partial<ArenaRivalRecord> = {}): ArenaRivalRecord {
  return {
    foeKey: MURMILLO_KEY,
    name: MURMILLO,
    bouts: 0,
    wins: 0,
    losses: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastBoutCycle: 5,
    ...partial,
  };
}

function withRival(entry: ArenaRivalRecord, cycle = 5): CampaignState {
  return { ...baseCampaign(cycle), arenaRivals: { [entry.foeKey]: entry } };
}

function foe(partial: Partial<{ fighterKey: string; unitId: string; name: string; survived: boolean }> = {}) {
  return {
    fighterKey: MURMILLO_KEY,
    unitId: 'enemy_murmillo',
    name: MURMILLO,
    survived: true,
    ...partial,
  };
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['rival keys are stable slugs and the title catalog is unique and ordered', () => {
  assert.equal(arenaRivalKeyForName(MURMILLO), MURMILLO_KEY);
  assert.equal(arenaRivalKeyForName(RETIARIUS), 'foe:retiarius-trident-master');
  assert.equal(arenaRivalKeyForName(LION), LION_KEY);
  assert.equal(arenaRivalKeyForName('  Elite  Guard!! '), 'foe:elite-guard');
  assert.equal(arenaRivalKeyForName(''), 'foe:unknown');
  assert.equal(ARENA_RIVAL_TITLES.length, 5);
  assert.deepEqual(ARENA_RIVAL_TITLE_IDS, ['scourge', 'house_breaker', 'unfallen', 'blooded', 'fallen']);
  const priorities = ARENA_RIVAL_TITLES.map((t) => t.priority);
  assert.deepEqual(priorities, [...priorities].sort((a, b) => a - b));
  for (const def of ARENA_RIVAL_TITLES) {
    assert.equal(getArenaRivalTitle(def.id), def);
    assert.ok(def.label.length > 0 && def.description.length > 0);
  }
  assert.equal(getArenaRivalTitle('nope'), undefined);
  assert.deepEqual(getArenaRivalBoon('nope'), ARENA_RIVAL_BOON_ZERO);
  assert.deepEqual(ARENA_RIVAL_BOONS.scourge, { attack: 3, maxHp: 0 });
  assert.deepEqual(ARENA_RIVAL_BOONS.house_breaker, { attack: 2, maxHp: 0 });
  assert.deepEqual(ARENA_RIVAL_BOONS.unfallen, { attack: 0, maxHp: 4 });
  assert.deepEqual(ARENA_RIVAL_BOONS.blooded, { attack: 1, maxHp: 0 });
  assert.deepEqual(ARENA_RIVAL_BOONS.fallen, { attack: 0, maxHp: 0 });
}],
  ['normalizeArenaRivals drops corrupt entries and repairs counter math', () => {
  const normalized = normalizeArenaRivals({
    [MURMILLO_KEY]: {
      foeKey: MURMILLO_KEY,
      name: MURMILLO,
      bouts: 4,
      wins: 9,
      losses: 9,
      currentStreak: 8,
      bestStreak: 9,
      lastBoutCycle: 3,
    },
    bad: null,
    nope: 7,
    'other:key': { name: '  Someone  ', bouts: -2, wins: 3, losses: 4 },
  });
  assert.equal(normalized[MURMILLO_KEY].wins, 4, 'wins clamp to bouts');
  assert.equal(normalized[MURMILLO_KEY].losses, 0, 'wins + losses cannot exceed bouts');
  assert.equal(normalized[MURMILLO_KEY].currentStreak, 4);
  assert.equal(normalized[MURMILLO_KEY].bestStreak, 4);
  assert.equal(normalized[MURMILLO_KEY].lastBoutCycle, 3);
  assert.equal(normalized['other:key'].bouts, 0);
  assert.equal(normalized['other:key'].name, 'Someone');
  assert.equal(Object.keys(normalized).length, 2);
  assert.deepEqual(normalizeArenaRivals(null), {});
  assert.deepEqual(normalizeArenaRivals([]), {});
  assert.deepEqual(normalizeArenaRivals('nope'), {});
}],
  ['recordArenaRivals counts bouts, wins, losses and streaks per named champion', () => {
  const base = baseCampaign(5);
  assert.equal(recordArenaRivals(base, { victory: true } as never), base, 'no foes, no change');

  // House victory: foes that fell take a loss.
  const won = recordArenaRivals(base, {
    victory: true,
    arenaFoes: [foe({ survived: false }), foe({ unitId: 'enemy_arena_lion', name: LION, fighterKey: LION_KEY, survived: false })],
  } as never);
  assert.equal(won.arenaRivals?.[MURMILLO_KEY].bouts, 1);
  assert.equal(won.arenaRivals?.[MURMILLO_KEY].wins, 0);
  assert.equal(won.arenaRivals?.[MURMILLO_KEY].losses, 1);
  assert.equal(won.arenaRivals?.[LION_KEY].losses, 1);
  assert.equal(arenaRivalFor(won, MURMILLO_KEY)?.name, MURMILLO);

  // House defeat with surviving foes: the rival wins and starts a streak.
  let defeated = base;
  for (let cycle = 6; cycle <= 10; cycle += 1) {
    defeated = recordArenaRivals({ ...defeated, cycle }, {
      victory: false,
      arenaFoes: [foe({ survived: true })],
    } as never);
  }
  const streakFive = defeated.arenaRivals?.[MURMILLO_KEY]!;
  assert.equal(streakFive.bouts, 5);
  assert.equal(streakFive.wins, 5);
  assert.equal(streakFive.losses, 0);
  assert.equal(streakFive.currentStreak, 5);
  assert.equal(streakFive.bestStreak, 5);
  assert.equal(streakFive.lastBoutCycle, 10);
  assert.equal(arenaRivalTitleForName(defeated, MURMILLO)?.id, 'scourge');

  // A fall resets the current streak and keeps the best, and the rival still keeps
  // its higher-priority Scourge byname from the five wins.
  const felled = recordArenaRivals({ ...defeated, cycle: 11 }, {
    victory: true,
    arenaFoes: [foe({ survived: false })],
  } as never);
  const afterFall = felled.arenaRivals?.[MURMILLO_KEY]!;
  assert.equal(afterFall.bouts, 6);
  assert.equal(afterFall.wins, 5);
  assert.equal(afterFall.losses, 1);
  assert.equal(afterFall.currentStreak, 0);
  assert.equal(afterFall.bestStreak, 5);
  assert.equal(arenaRivalTitleForName(felled, MURMILLO)?.id, 'scourge');

  // A rival that survived a house victory: bout only, no decision, streak kept.
  const beforeNoDecision = recordArenaRivals(base, {
    victory: false,
    arenaFoes: [foe()],
  } as never);
  const noDecision = recordArenaRivals({ ...beforeNoDecision, cycle: 7 }, {
    victory: true,
    arenaFoes: [foe({ survived: true })],
  } as never);
  const record = noDecision.arenaRivals?.[MURMILLO_KEY]!;
  assert.equal(record.bouts, 2);
  assert.equal(record.wins, 1);
  assert.equal(record.losses, 0);
  assert.equal(record.currentStreak, 1, 'no-decision keeps the current streak');
  assert.equal(record.bestStreak, 1);

  // A champion reported twice in one outcome is counted once.
  const deduped = recordArenaRivals(base, {
    victory: true,
    arenaFoes: [foe({ survived: false }), foe({ survived: false, unitId: 'enemy_murmillo_2' })],
  } as never);
  assert.equal(deduped.arenaRivals?.[MURMILLO_KEY].bouts, 1);
  assert.equal(deduped.arenaRivals?.[MURMILLO_KEY].losses, 1);
}],
  ['rival bynames follow their thresholds and priority, with matching boons', () => {
  const t = (partial: Partial<ArenaRivalRecord>) => arenaRivalTitleForName(withRival(rival(partial)), MURMILLO);

  assert.equal(t({ bouts: 5, wins: 5, bestStreak: 5 })?.id, 'scourge');
  assert.equal(t({ bouts: 3, wins: 3, bestStreak: 3 })?.id, 'house_breaker');
  assert.equal(t({ bouts: 2, wins: 1, bestStreak: 1 })?.id, 'unfallen');
  assert.equal(t({ bouts: 1, wins: 1, bestStreak: 1 })?.id, 'unfallen');
  assert.equal(t({ bouts: 1, wins: 0, losses: 1 })?.id, 'fallen');
  assert.equal(t({ bouts: 4, wins: 2, losses: 2, bestStreak: 2 })?.id, 'blooded');
  assert.equal(t({ bouts: 0 }), null);

  const breaker = withRival(rival({ bouts: 5, wins: 3, losses: 2, bestStreak: 3 }));
  assert.deepEqual(
    arenaRivalTitlesFor(breaker, MURMILLO_KEY).map((d) => d.id),
    ['house_breaker', 'blooded', 'fallen']
  );
  assert.deepEqual(arenaRivalBoonForName(breaker, MURMILLO), { attack: 2, maxHp: 0 });

  const scourge = withRival(rival({ bouts: 5, wins: 5, bestStreak: 5 }));
  assert.deepEqual(
    arenaRivalTitlesFor(scourge, MURMILLO_KEY).map((d) => d.id),
    ['scourge', 'house_breaker', 'unfallen', 'blooded']
  );
  assert.deepEqual(arenaRivalBoonForName(scourge, MURMILLO), { attack: 3, maxHp: 0 });

  const unfallen = withRival(rival({ bouts: 2, wins: 1, bestStreak: 1 }));
  assert.deepEqual(arenaRivalBoonForName(unfallen, MURMILLO), { attack: 0, maxHp: 4 });

  const fallen = withRival(rival({ bouts: 1, losses: 1 }));
  assert.equal(arenaRivalTitleForName(fallen, MURMILLO)?.id, 'fallen');
  assert.deepEqual(arenaRivalBoonForName(fallen, MURMILLO), ARENA_RIVAL_BOON_ZERO);
  assert.deepEqual(arenaRivalBoonForName(baseCampaign(), 'Unknown Foe'), ARENA_RIVAL_BOON_ZERO);
  assert.equal(arenaRivalTitleForName(fallen, 'Unknown Foe'), null);
}],
  ['arenaRivalBoard ranks recorded rivals by wins, best streak, bouts and key', () => {
  const campaign: CampaignState = {
    ...baseCampaign(),
    arenaRivals: {
      [MURMILLO_KEY]: rival({ bouts: 5, wins: 3, losses: 2, bestStreak: 3 }),
      [LION_KEY]: rival({ foeKey: LION_KEY, name: LION, bouts: 2, wins: 2, losses: 0, bestStreak: 2 }),
      'foe:retiarius-trident-master': rival({
        foeKey: 'foe:retiarius-trident-master',
        name: RETIARIUS,
        bouts: 1,
        wins: 0,
        losses: 1,
      }),
      'foe:ghost': rival({ foeKey: 'foe:ghost', name: 'Ghost', bouts: 0 }),
    },
  };
  const board = arenaRivalBoard(campaign);
  assert.deepEqual(
    board.map((entry) => entry.record.foeKey),
    [MURMILLO_KEY, LION_KEY, 'foe:retiarius-trident-master'],
    'zero-bout rivals never appear; wins break the tie first'
  );
  assert.equal(board[0].title?.id, 'house_breaker');
  assert.equal(board[1].title?.id, 'unfallen');
  assert.equal(board[2].title?.id, 'fallen');
  assert.equal(arenaRivalBoard(campaign, 2).length, 2);
  assert.deepEqual(arenaRivalBoard(baseCampaign()), []);
}],
  ['rival bynames apply their boon to the enemy units of the next arena encounter', () => {
  const plain = baseCampaign();
  const plainCombat = createCombatEncounter(plain.nations[0], 'gladiator_games', plain);
  const plainEnemies = new Map(
    plainCombat.units.filter((u) => u.faction === 'enemy').map((u) => [u.name, u] as const)
  );
  const plainMurmillo = plainEnemies.get(MURMILLO)!;
  const plainLion = plainEnemies.get(LION)!;
  const plainRetiarius = plainEnemies.get(RETIARIUS)!;

  const campaign: CampaignState = {
    ...plain,
    arenaRivals: {
      [MURMILLO_KEY]: rival({ bouts: 5, wins: 5, bestStreak: 5 }),
      [LION_KEY]: rival({ foeKey: LION_KEY, name: LION, bouts: 2, wins: 1, bestStreak: 1 }),
      'foe:retiarius-trident-master': rival({
        foeKey: 'foe:retiarius-trident-master',
        name: RETIARIUS,
        bouts: 1,
        losses: 1,
      }),
    },
  };
  // Wave 39 — rival boons are applied once at startArenaShow, after branding.
  const rawCombat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  assert.equal(
    rawCombat.units.find((u) => u.name === MURMILLO)!.attack,
    plainMurmillo.attack,
    'the encounter catalog carries no boon before the show starts'
  );
  const combat = startArenaShow(rawCombat, campaign);
  const enemies = new Map(
    combat.units.filter((u) => u.faction === 'enemy').map((u) => [u.name, u] as const)
  );
  assert.equal(enemies.get(MURMILLO)!.attack, plainMurmillo.attack + 3, 'the Scourge: +3 attack');
  assert.equal(enemies.get(MURMILLO)!.maxHp, plainMurmillo.maxHp);
  assert.equal(enemies.get(LION)!.maxHp, plainLion.maxHp + 4, 'the Unfallen: +4 max HP');
  assert.equal(enemies.get(LION)!.hp, plainLion.hp + 4);
  assert.equal(enemies.get(RETIARIUS)!.attack, plainRetiarius.attack, 'the Fallen: no boon');
  const second = createCombatEncounter(plain.nations[0], 'gladiator_games', plain);
  assert.equal(
    second.units.find((u) => u.name === MURMILLO)?.attack,
    plainMurmillo.attack,
    'the catalog is rebuilt fresh each encounter — boons never leak'
  );
}],
  ['the settled arena outcome reports its foes and records a beaten rival', () => {
  const campaign = baseCampaign(3);
  const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const living = buildCombatOutcome({ ...combat, phase: 'victory' as const }, campaign);
  const names = (living.arenaFoes ?? []).map((f) => f.name);
  assert.ok(names.includes(MURMILLO), 'the Murmillo is reported');
  assert.ok(names.includes(LION), 'the lion is reported');
  assert.ok(names.includes(RETIARIUS), 'the Retiarius is reported');
  const murmillo = living.arenaFoes!.find((f) => f.name === MURMILLO)!;
  assert.equal(murmillo.fighterKey, MURMILLO_KEY);
  assert.equal(murmillo.survived, true, 'a synthetic untouched enemy is still standing');

  // A real victory kills the enemy units (hp 0): each becomes a loss for the rival.
  const wonCombat = {
    ...combat,
    phase: 'victory' as const,
    units: combat.units.map((u) => (u.faction === 'enemy' ? { ...u, hp: 0 } : u)),
  };
  const outcome = { ...buildCombatOutcome(wonCombat, campaign), spectacle: 80 };
  assert.ok(outcome.arenaFoes?.every((f) => f.survived === false));
  const settled = applyCombatOutcome(campaign, outcome);
  const record = settled.arenaRivals?.[MURMILLO_KEY];
  assert.ok(record, 'the rival is recorded');
  assert.equal(record?.bouts, 1);
  assert.equal(record?.losses, 1);
  assert.equal(record?.wins, 0);
  assert.equal(record?.lastBoutCycle, 3);
  assert.equal(arenaRivalTitleForName(settled, MURMILLO)?.id, 'fallen');

  // Legacy outcomes with no arenaFoes leave the rivals untouched.
  const legacy = { ...outcome } as Record<string, unknown>;
  delete legacy.arenaFoes;
  const legacySettled = applyCombatOutcome(baseCampaign(3), legacy as never);
  assert.equal(legacySettled.arenaRivals, undefined);
}],
  ['normalizeArenaRivals validates before capping: corrupt leading rows never evict valid rivals', () => {
  const raw: Record<string, unknown> = {};
  for (let i = 0; i < 100; i += 1) raw[`bad${i}`] = i % 2 === 0 ? null : 42;
  // Array-valued rows are corrupt records too and must not consume a cap slot.
  raw['badArray'] = [];
  raw['badArrayWithFoeKey'] = Object.assign([], { foeKey: 'foe:fake' });
  for (let i = 0; i < 70; i += 1) {
    raw[`foe:valid-${i}`] = {
      foeKey: `foe:valid-${i}`,
      name: `Rival ${i}`,
      bouts: 2,
      wins: 1,
      losses: 1,
      currentStreak: 0,
      bestStreak: 1,
      lastBoutCycle: 1,
    };
  }
  const normalized = normalizeArenaRivals(raw);
  assert.equal(Object.keys(normalized).length, 64);
  assert.equal(normalized['foe:valid-0']?.name, 'Rival 0', 'the first valid rival survives corrupt leading rows');
  assert.equal(normalized['foe:valid-64'], undefined, 'valid entries still cap at 64');
}],
];








test('arenaFoes.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaFoes.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
