// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Wave 42 — The Champions' True Names.
 *
 * Pins the Rivals' Dossier integrity fixes from the Wave 41 refresh audit:
 * - M1: display aliases resolve to one canonical champion key and name.
 * - M2: stock beasts, fowl, captives and cadets never enter the dossier; the
 *       settled outcome reports only champions (stock, alias or branded).
 * - M3: both the record path and the save normalizer keep the 64 strongest
 *       rivals (wins → bouts → best streak → last bout → insertion order).
 * - M4: duplicate namesakes on one card are order-independent: any survivor
 *       means the rival survived.
 * - Alias-merge math in the normalizer and legacy key-only records.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARENA_NON_CHAMPION_NAMES,
  ARENA_RIVAL_CHAMPIONS,
  ARENA_RIVAL_LIMIT,
  arenaRivalBoard,
  arenaRivalCanonicalName,
  arenaRivalKeyForName,
  isArenaRivalChampionName,
  isArenaRivalChampionUnit,
  normalizeArenaRivals,
  recordArenaRivals,
} from './arenaFoes';
import { buildCombatOutcome, createCombatEncounter } from './combatEngine';
import { brandChallengerChampion } from './championCourt';
import { brandGladiatorRival, buildRivalRoster } from './arenaRivals';
import { createInitialCampaign } from './strategyEngine';
import type {
  ArenaRivalRecord,
  CampaignState,
  CombatOutcome,
  CombatState,
  SpectatorBout,
} from './types';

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
const RETIARIUS = 'Retiarius Trident-Master';
const RETIARIUS_KEY = 'foe:retiarius-trident-master';
const LION = 'Caspian Arena Lion';
const LION_KEY = 'foe:caspian-arena-lion';

function baseCampaign(cycle = 5): CampaignState {
  return { ...createInitialCampaign(PROFILE), cycle };
}

function makeRecord(
  foeKey: string,
  name: string,
  partial: Partial<ArenaRivalRecord> = {}
): ArenaRivalRecord {
  const bouts = partial.bouts ?? 0;
  const wins = partial.wins ?? 0;
  return {
    foeKey,
    name,
    bouts,
    wins,
    losses: partial.losses ?? bouts - wins,
    currentStreak: partial.currentStreak ?? 0,
    bestStreak: partial.bestStreak ?? wins,
    lastBoutCycle: partial.lastBoutCycle ?? 1,
  };
}

function outcomeOf(
  victory: boolean,
  arenaFoes: Array<{ fighterKey?: string; unitId?: string; name: string; survived: boolean }>
): CombatOutcome {
  return {
    victory,
    arenaFoes: arenaFoes.map((foe, index) => ({
      fighterKey: foe.fighterKey ?? arenaRivalKeyForName(foe.name),
      unitId: foe.unitId ?? `enemy_${index}`,
      name: foe.name,
      survived: foe.survived,
    })),
  } as unknown as CombatOutcome;
}

function spectatorCard(
  category: SpectatorBout['category'],
  kind: SpectatorBout['fighter']['kind']
): SpectatorBout {
  return { category, fighter: { kind, id: `probe_${category}`, name: `Probe ${category}` } };
}

// ── M1 — alias table, canonical key and canonical name ─────────────────────

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['alias table: every canonical champion and display alias resolves to one key and name', () => {
  assert.deepEqual(
    ARENA_RIVAL_CHAMPIONS.map((champion) => champion.key),
    [
      MURMILLO_KEY,
      RETIARIUS_KEY,
      LION_KEY,
      'foe:the-executor',
      'foe:barbarian-champion',
    ]
  );
  for (const champion of ARENA_RIVAL_CHAMPIONS) {
    for (const name of [champion.name, ...champion.aliases]) {
      assert.equal(arenaRivalKeyForName(name), champion.key, `${name} shares ${champion.key}`);
      assert.equal(
        arenaRivalKeyForName(`  ${name.toUpperCase()}  `),
        champion.key,
        `${name} is case/space stable`
      );
      assert.equal(arenaRivalCanonicalName(name), champion.name, `${name} canonicalizes`);
      assert.equal(arenaRivalCanonicalName(`  ${name}  `), champion.name);
      assert.equal(isArenaRivalChampionName(name), true, `${name} is a champion name`);
      assert.equal(isArenaRivalChampionUnit({ name }), true, `${name} is a champion unit`);
    }
  }
  // The three audited splits.
  assert.equal(arenaRivalKeyForName('Murmillo Champion'), MURMILLO_KEY);
  assert.equal(arenaRivalCanonicalName('Murmillo Champion'), MURMILLO);
  assert.equal(arenaRivalKeyForName('The Retiarius'), RETIARIUS_KEY);
  assert.equal(arenaRivalCanonicalName('The Retiarius'), RETIARIUS);
  assert.equal(arenaRivalKeyForName('Wild Caspian Lion'), LION_KEY);
  assert.equal(arenaRivalCanonicalName('Wild Caspian Lion'), LION);

  // Unknown names stay themselves (no alias, no canonical minting).
  assert.equal(arenaRivalKeyForName('Elite Guard'), 'foe:elite-guard');
  assert.equal(arenaRivalCanonicalName('  Elite Guard  '), 'Elite Guard');
  assert.equal(isArenaRivalChampionName('Elite Guard'), false);
  assert.equal(arenaRivalKeyForName(''), 'foe:unknown');
  assert.equal(arenaRivalCanonicalName(''), 'Unknown Champion');
}],
  ['champion policy: a branded roleTag counts; stock non-champions never do', () => {
  assert.equal(isArenaRivalChampionUnit({ name: 'Lucius the Challenger', roleTag: 'champion' }), true);
  assert.equal(isArenaRivalChampionUnit({ name: 'Drusa Vell', roleTag: 'Rival Champion' }), true);
  assert.equal(isArenaRivalChampionUnit({ name: 'Drusa Vell', roleTag: 'Gladiator Rival Champion' }), true);
  assert.equal(
    isArenaRivalChampionUnit({ name: 'The Retiarius', roleTag: 'Net & Trident Gladiator' }),
    true,
    'an alias name counts even without champion in the roleTag'
  );
  assert.equal(isArenaRivalChampionUnit({ name: 'Elite Guard', roleTag: 'Roman Heavy Gladiator' }), false);
  assert.equal(isArenaRivalChampionUnit(null), false);
  assert.equal(isArenaRivalChampionUnit(undefined), false);
  assert.equal(isArenaRivalChampionUnit({}), false);
  for (const name of ARENA_NON_CHAMPION_NAMES) {
    assert.equal(isArenaRivalChampionName(name), false, `${name} is not a champion name`);
    assert.equal(
      isArenaRivalChampionUnit({ name, roleTag: 'Spectacle Performer' }),
      false,
      `${name} is never a stock rival`
    );
  }
}],
  ['recordArenaRivals: alias reports credit one canonical rival with its canonical name', () => {
  const base = baseCampaign(5);
  const won = recordArenaRivals(
    base,
    outcomeOf(true, [
      { fighterKey: 'foe:murmillo-champion', unitId: 'u1', name: 'Murmillo Champion', survived: false },
      { fighterKey: MURMILLO_KEY, unitId: 'u2', name: MURMILLO, survived: false },
      { fighterKey: 'foe:the-retiarius', unitId: 'u3', name: 'The Retiarius', survived: false },
      { fighterKey: 'foe:wild-caspian-lion', unitId: 'u4', name: 'Wild Caspian Lion', survived: false },
    ])
  );
  assert.deepEqual(Object.keys(won.arenaRivals ?? {}).sort(), [
    LION_KEY,
    MURMILLO_KEY,
    RETIARIUS_KEY,
  ]);
  for (const [key, name] of [
    [MURMILLO_KEY, MURMILLO],
    [RETIARIUS_KEY, RETIARIUS],
    [LION_KEY, LION],
  ] as const) {
    const record = won.arenaRivals?.[key];
    assert.ok(record, `${key} recorded`);
    assert.equal(record.foeKey, key);
    assert.equal(record.name, name, 'the stored name is the canonical champion name');
    assert.equal(record.bouts, 1, 'aliases and the canonical name on one card are one bout');
    assert.equal(record.wins, 0);
    assert.equal(record.losses, 1);
    assert.equal(record.lastBoutCycle, 5);
  }
  for (const aliasKey of [
    'foe:murmillo-champion',
    'foe:the-retiarius',
    'foe:wild-caspian-lion',
  ]) {
    assert.equal(won.arenaRivals?.[aliasKey], undefined, `${aliasKey} is never minted`);
  }

  // A rival win reported through an alias lands on the canonical record.
  const lost = recordArenaRivals(
    base,
    outcomeOf(false, [{ name: 'The Retiarius', survived: true }])
  );
  assert.deepEqual(Object.keys(lost.arenaRivals ?? {}), [RETIARIUS_KEY]);
  const retiarius = lost.arenaRivals?.[RETIARIUS_KEY];
  assert.equal(retiarius?.name, RETIARIUS);
  assert.equal(retiarius?.bouts, 1);
  assert.equal(retiarius?.wins, 1);
  assert.equal(retiarius?.losses, 0);
  assert.equal(retiarius?.currentStreak, 1);
  assert.equal(retiarius?.bestStreak, 1);
}],
  ['recordArenaRivals folds a legacy alias-keyed record into the canonical rival', () => {
  const legacy: CampaignState = {
    ...baseCampaign(9),
    arenaRivals: {
      'foe:the-retiarius': makeRecord('foe:the-retiarius', 'The Retiarius', {
        bouts: 3,
        wins: 2,
        losses: 1,
        currentStreak: 0,
        bestStreak: 2,
        lastBoutCycle: 4,
      }),
    },
  };
  const settled = recordArenaRivals(
    legacy,
    outcomeOf(true, [{ name: 'The Retiarius', survived: false }])
  );
  assert.deepEqual(Object.keys(settled.arenaRivals ?? {}), [RETIARIUS_KEY]);
  const record = settled.arenaRivals?.[RETIARIUS_KEY];
  assert.equal(record?.foeKey, RETIARIUS_KEY);
  assert.equal(record?.name, RETIARIUS);
  assert.equal(record?.bouts, 4, 'the legacy alias record and the new bout are one career');
  assert.equal(record?.wins, 2);
  assert.equal(record?.losses, 2);
  assert.equal(record?.currentStreak, 0);
  assert.equal(record?.bestStreak, 2);
  assert.equal(record?.lastBoutCycle, 9);
}],
  ['recordArenaRivals ignores stock non-champions even from a legacy outcome', () => {
  const base = baseCampaign(5);
  const legacyOutcome = outcomeOf(
    true,
    ARENA_NON_CHAMPION_NAMES.map((name, index) => ({
      fighterKey: `foe:legacy-${index}`,
      name,
      survived: false,
    }))
  );
  assert.equal(
    recordArenaRivals(base, legacyOutcome),
    base,
    'an all-non-champion outcome returns the campaign untouched'
  );

  const mixed = recordArenaRivals(
    base,
    outcomeOf(true, [
      { name: 'Starved Arena Wolf', survived: true },
      { name: 'Starved Cockerel', survived: true },
      { name: RETIARIUS, survived: false },
    ])
  );
  assert.deepEqual(Object.keys(mixed.arenaRivals ?? {}), [RETIARIUS_KEY]);
  assert.equal(
    arenaRivalBoard(mixed).some((entry) =>
      (ARENA_NON_CHAMPION_NAMES as readonly string[]).includes(entry.record.name)
    ),
    false,
    'no non-champion reaches the Rivals board'
  );
}],
  ['buildCombatOutcome reports stock champions and excludes beasts, fowl, captives and cadets', () => {
  const campaign = baseCampaign(3);
  const plain = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const plainOutcome = buildCombatOutcome(plain, campaign);
  assert.deepEqual(
    (plainOutcome.arenaFoes ?? []).map((foe) => [foe.name, foe.fighterKey]),
    [
      [MURMILLO, MURMILLO_KEY],
      [RETIARIUS, RETIARIUS_KEY],
      [LION, LION_KEY],
    ]
  );
  const recordedPlain = recordArenaRivals(campaign, plainOutcome);
  assert.deepEqual(Object.keys(recordedPlain.arenaRivals ?? {}).sort(), [
    LION_KEY,
    MURMILLO_KEY,
    RETIARIUS_KEY,
  ]);

  const cases: Array<{
    category: SpectatorBout['category'];
    kind: SpectatorBout['fighter']['kind'];
    expected: string[];
    excluded: string[];
  }> = [
    {
      category: 'monstrum_match',
      kind: 'beast',
      expected: [],
      excluded: ['Chimeric Arena Horror'],
    },
    {
      category: 'ludi_asyli',
      kind: 'asylum',
      expected: ['The Retiarius'],
      excluded: ['Starved Arena Wolf', 'Ravenous Dire Wolf'],
    },
    {
      category: 'captivi_arena',
      kind: 'asylum',
      expected: ['Barbarian Champion', 'The Executor'],
      excluded: ['Rival Captive'],
    },
    {
      category: 'unterkind_practice',
      kind: 'asylum',
      expected: ['Retiarius Trident-Master'],
      excluded: ['Mädchen Cadet'],
    },
    {
      category: 'poultry_spectacle',
      kind: 'asylum',
      expected: [],
      excluded: ['Starved Cockerel', 'Battle-Fed Rooster'],
    },
    {
      category: 'beast_venatio',
      kind: 'beast',
      expected: ['Wild Caspian Lion'],
      excluded: ['Starved Arena Wolf'],
    },
  ];
  for (const scenario of cases) {
    const card = spectatorCard(scenario.category, scenario.kind);
    const combat = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
      spectator: true,
      spectatorBout: card,
    });
    const outcome = buildCombatOutcome(combat, campaign);
    const names = (outcome.arenaFoes ?? []).map((foe) => foe.name);
    assert.deepEqual(
      [...names].sort(),
      [...scenario.expected].sort(),
      `${scenario.category}: only champions are reported`
    );
    for (const excluded of scenario.excluded) {
      assert.equal(names.includes(excluded), false, `${scenario.category}: ${excluded} is excluded`);
    }
    for (const foe of outcome.arenaFoes ?? []) {
      assert.equal(
        isArenaRivalChampionUnit({ name: foe.name }),
        true,
        `${scenario.category}: reported foe ${foe.name} is a champion`
      );
      assert.equal(foe.fighterKey, arenaRivalKeyForName(foe.name), 'reported keys are canonical');
    }
    const settled = recordArenaRivals(campaign, outcome);
    if (scenario.expected.length === 0) {
      assert.equal(settled, campaign, `${scenario.category}: a championless card records nothing`);
    } else {
      assert.deepEqual(
        Object.keys(settled.arenaRivals ?? {}).sort(),
        [...new Set(scenario.expected.map((name) => arenaRivalKeyForName(name)))].sort(),
        `${scenario.category}: only canonical champion keys are recorded`
      );
    }
  }
}],
  ['buildCombatOutcome keeps branded rivals (Champion’s Court and Ludus Magni) under their final names', () => {
  const campaign = baseCampaign(4);
  const finalName = 'Lucius the Challenger';
  const court = brandChallengerChampion(
    createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign),
    finalName
  );
  const courtChampion = court.units.find((unit) => unit.name === finalName);
  assert.ok(courtChampion, 'the challenger is renamed');
  assert.equal(isArenaRivalChampionUnit(courtChampion), true, 'roleTag champion keeps it a rival');
  assert.equal(isArenaRivalChampionName(finalName), false, 'a stranger is not a stock champion by name');
  const courtOutcome = buildCombatOutcome(court, campaign);
  assert.deepEqual(
    (courtOutcome.arenaFoes ?? []).map((foe) => foe.name).sort(),
    [finalName, 'Caspian Arena Lion', RETIARIUS].sort()
  );
  const courtFoes = courtOutcome.arenaFoes ?? [];
  assert.ok(
    courtFoes.some(
      (foe) => foe.name === finalName && foe.fighterKey === 'foe:lucius-the-challenger'
    ),
    'the branded rival is reported by its final name'
  );
  assert.equal(
    courtFoes.some((foe) => foe.fighterKey === MURMILLO_KEY),
    false,
    'the branded-over stock Murmillo identity is not reported'
  );
  const courtRecorded = recordArenaRivals(campaign, courtOutcome);
  assert.ok(courtRecorded.arenaRivals?.['foe:lucius-the-challenger'], 'the branded rival is credited');
  assert.equal(courtRecorded.arenaRivals?.[MURMILLO_KEY], undefined);

  // Ludus Magni: brandGladiatorRival renames the strongest enemy and tags it Rival Champion.
  const magniCampaign = baseCampaign(7);
  const magniName = 'Drusa Vell';
  const rival = { ...buildRivalRoster(magniCampaign)[0], name: magniName };
  const magni = brandGladiatorRival(
    createCombatEncounter(magniCampaign.nations[0], 'gladiator_games', magniCampaign),
    rival,
    false
  );
  const magniChampion = magni.units.find((unit) => unit.name === magniName);
  assert.ok(magniChampion, 'the Ludus Magni rival is renamed');
  assert.equal(isArenaRivalChampionUnit(magniChampion), true);
  const magniOutcome = buildCombatOutcome(magni, magniCampaign);
  const magniFoes = magniOutcome.arenaFoes ?? [];
  const magniKey = arenaRivalKeyForName(magniName);
  assert.ok(
    magniFoes.some((foe) => foe.name === magniName && foe.fighterKey === magniKey),
    'the Ludus Magni rival is reported under its final name'
  );
  assert.equal(
    magniFoes.some((foe) => foe.fighterKey === MURMILLO_KEY),
    false,
    'the branded-over stock champion is replaced, not double-counted'
  );
  const magniRecorded = recordArenaRivals(magniCampaign, magniOutcome);
  assert.equal(magniRecorded.arenaRivals?.[magniKey]?.bouts, 1);
  assert.equal(magniRecorded.arenaRivals?.[MURMILLO_KEY], undefined);
}],
  ['normalizeArenaRivals merges aliases: sums counters, max best streak, newer-cycle streak, canonical identity', () => {
  const older = makeRecord('foe:the-retiarius', 'The Retiarius', {
    bouts: 4,
    wins: 2,
    losses: 2,
    currentStreak: 0,
    bestStreak: 2,
    lastBoutCycle: 3,
  });
  const newer = makeRecord(RETIARIUS_KEY, RETIARIUS, {
    bouts: 3,
    wins: 3,
    losses: 0,
    currentStreak: 3,
    bestStreak: 3,
    lastBoutCycle: 7,
  });
  for (const entries of [
    [older, newer],
    [newer, older],
  ]) {
    const raw: Record<string, unknown> = {};
    for (const entry of entries) raw[entry.foeKey] = entry;
    const normalized = normalizeArenaRivals(raw);
    assert.deepEqual(Object.keys(normalized), [RETIARIUS_KEY], 'one canonical key survives');
    const merged = normalized[RETIARIUS_KEY];
    assert.equal(merged.foeKey, RETIARIUS_KEY);
    assert.equal(merged.name, RETIARIUS);
    assert.equal(merged.bouts, 7, 'bouts sum');
    assert.equal(merged.wins, 5, 'wins sum');
    assert.equal(merged.losses, 2, 'losses sum');
    assert.equal(merged.bestStreak, 3, 'best streak is the max');
    assert.equal(merged.currentStreak, 3, 'current streak comes from the newer bout cycle');
    assert.equal(merged.lastBoutCycle, 7, 'last bout cycle is the newest');
  }

  // A newer loss resets the current streak; an older hot streak must not resurrect it.
  const hotOlder = makeRecord('foe:the-retiarius', 'The Retiarius', {
    bouts: 5,
    wins: 3,
    losses: 2,
    currentStreak: 2,
    bestStreak: 2,
    lastBoutCycle: 2,
  });
  const coldNewer = makeRecord(RETIARIUS_KEY, RETIARIUS, {
    bouts: 1,
    wins: 0,
    losses: 1,
    currentStreak: 0,
    bestStreak: 0,
    lastBoutCycle: 9,
  });
  for (const entries of [
    [hotOlder, coldNewer],
    [coldNewer, hotOlder],
  ]) {
    const raw: Record<string, unknown> = {};
    for (const entry of entries) raw[entry.foeKey] = entry;
    const merged = normalizeArenaRivals(raw)[RETIARIUS_KEY];
    assert.equal(merged.bouts, 6);
    assert.equal(merged.wins, 3);
    assert.equal(merged.losses, 3);
    assert.equal(merged.bestStreak, 2);
    assert.equal(merged.currentStreak, 0, 'the newer bout’s reset wins');
    assert.equal(merged.lastBoutCycle, 9);
  }

  // A legacy key-only record (no display name) still resolves through its key slug.
  const keyOnly = normalizeArenaRivals({
    'foe:the-retiarius': { bouts: 2, wins: 1, losses: 1, bestStreak: 1, lastBoutCycle: 4 },
  });
  assert.deepEqual(Object.keys(keyOnly), [RETIARIUS_KEY]);
  assert.equal(keyOnly[RETIARIUS_KEY].foeKey, RETIARIUS_KEY);
  assert.equal(keyOnly[RETIARIUS_KEY].name, RETIARIUS);
  assert.equal(keyOnly[RETIARIUS_KEY].wins, 1);
  assert.equal(keyOnly[RETIARIUS_KEY].losses, 1);
}],
  ['normalizeArenaRivals drops stock non-champions by display name or legacy key', () => {
  const raw: Record<string, unknown> = {};
  for (const name of ARENA_NON_CHAMPION_NAMES) {
    const key = `foe:${name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')}`;
    raw[key] = {
      foeKey: key,
      name,
      bouts: 9,
      wins: 9,
      losses: 0,
      currentStreak: 9,
      bestStreak: 9,
      lastBoutCycle: 9,
    };
  }
  // Non-champion name under an unrelated key, and canonical alias under a legacy alias key.
  raw['legacy:wolf'] = makeRecord('legacy:wolf', 'Starved Arena Wolf', { bouts: 4, wins: 4 });
  raw['foe:wild-caspian-lion'] = makeRecord('foe:wild-caspian-lion', 'Wild Caspian Lion', {
    bouts: 2,
    wins: 1,
    losses: 1,
    bestStreak: 1,
    lastBoutCycle: 5,
  });
  raw[MURMILLO_KEY] = makeRecord(MURMILLO_KEY, MURMILLO, {
    bouts: 3,
    wins: 2,
    losses: 1,
    bestStreak: 2,
    lastBoutCycle: 6,
  });
  const normalized = normalizeArenaRivals(raw);
  assert.deepEqual(Object.keys(normalized).sort(), [LION_KEY, MURMILLO_KEY].sort());
  assert.equal(normalized[LION_KEY].name, LION, 'the alias record merged into the canonical lion');
  assert.equal(normalized[LION_KEY].bouts, 2);
  assert.equal(normalized[LION_KEY].wins, 1);

  // A name-less legacy non-champion key is dropped too.
  assert.deepEqual(normalizeArenaRivals({ 'foe:starved-cockerel': { bouts: 3, wins: 3 } }), {});
  assert.deepEqual(normalizeArenaRivals({ 'foe:rival-captive': { bouts: 3, wins: 3 } }), {});
}],
  ['normalizeArenaRivals keeps the 64 strongest, not the oldest', () => {
  const raw: Record<string, unknown> = {};
  for (let i = 0; i < 70; i += 1) {
    raw[`foe:rival-${i}`] = makeRecord(`foe:rival-${i}`, `Rival ${i}`, {
      bouts: i,
      wins: i,
      losses: 0,
      currentStreak: 0,
      bestStreak: i,
      lastBoutCycle: 1,
    });
  }
  const normalized = normalizeArenaRivals(raw);
  assert.equal(Object.keys(normalized).length, ARENA_RIVAL_LIMIT);
  for (let i = 0; i < 6; i += 1) {
    assert.equal(normalized[`foe:rival-${i}`], undefined, `weak oldest rival-${i} is evicted`);
  }
  assert.ok(normalized['foe:rival-6'], 'the 64th strongest (rival-6) stays');
  assert.ok(normalized['foe:rival-69'], 'the newest strongest rival stays');
  for (let i = 6; i < 70; i += 1) assert.ok(normalized[`foe:rival-${i}`], `rival-${i} kept`);
}],
  ['normalizeArenaRivals ranks by wins → bouts → best streak → last bout → insertion order', () => {
  const candidates: ArenaRivalRecord[] = [
    makeRecord('foe:cand-x', 'Candidate X', { bouts: 5, wins: 5, losses: 0, bestStreak: 5, lastBoutCycle: 1 }),
    makeRecord('foe:cand-w', 'Candidate W', { bouts: 8, wins: 4, losses: 4, bestStreak: 4, lastBoutCycle: 3 }),
    makeRecord('foe:cand-y', 'Candidate Y', { bouts: 8, wins: 4, losses: 4, bestStreak: 4, lastBoutCycle: 1 }),
    makeRecord('foe:cand-u', 'Candidate U', { bouts: 8, wins: 4, losses: 4, bestStreak: 4, lastBoutCycle: 3 }),
    makeRecord('foe:cand-v', 'Candidate V', { bouts: 8, wins: 4, losses: 4, bestStreak: 3, lastBoutCycle: 9 }),
    makeRecord('foe:cand-z', 'Candidate Z', { bouts: 6, wins: 4, losses: 2, bestStreak: 4, lastBoutCycle: 5 }),
  ];
  const raw: Record<string, unknown> = {};
  for (const entry of candidates) raw[entry.foeKey] = entry;
  // Under the cap the normalized insertion order is the full ranking order:
  // X on wins; W ahead of U on insertion order; W/U ahead of Y on newer last bout;
  // Y ahead of V on best streak (despite V's newer last bout); Z last on bouts.
  assert.deepEqual(Object.keys(normalizeArenaRivals(raw)), [
    'foe:cand-x',
    'foe:cand-w',
    'foe:cand-u',
    'foe:cand-y',
    'foe:cand-v',
    'foe:cand-z',
  ]);

  // At the 64 boundary only the top two candidates join the 62 locked rivals.
  const capped: Record<string, unknown> = {};
  for (let i = 0; i < 62; i += 1) {
    capped[`foe:lock-${i}`] = makeRecord(`foe:lock-${i}`, `Locked Rival ${i}`, {
      bouts: 10,
      wins: 9,
      losses: 1,
      bestStreak: 9,
      lastBoutCycle: 1,
    });
  }
  for (const entry of candidates) capped[entry.foeKey] = entry;
  const normalized = normalizeArenaRivals(capped);
  assert.equal(Object.keys(normalized).length, ARENA_RIVAL_LIMIT);
  for (let i = 0; i < 62; i += 1) assert.ok(normalized[`foe:lock-${i}`], `locked rival ${i} kept`);
  assert.deepEqual(Object.keys(normalized).slice(62), ['foe:cand-x', 'foe:cand-w']);
  for (const dropped of ['foe:cand-u', 'foe:cand-y', 'foe:cand-v', 'foe:cand-z']) {
    assert.equal(normalized[dropped], undefined, `${dropped} falls outside the 64 strongest`);
  }
}],
  ['recordArenaRivals caps at 64 and evicts the weakest rival, not the newest', () => {
  const rivals: Record<string, ArenaRivalRecord> = {};
  for (let i = 0; i < 62; i += 1) {
    rivals[`foe:strong-${i}`] = makeRecord(`foe:strong-${i}`, `Strong Rival ${i}`, {
      bouts: 10,
      wins: 9,
      losses: 1,
      bestStreak: 9,
      lastBoutCycle: 1,
    });
  }
  rivals['foe:mid'] = makeRecord('foe:mid', 'Mid Rival', {
    bouts: 2,
    wins: 1,
    losses: 1,
    bestStreak: 1,
    lastBoutCycle: 1,
  });
  rivals['foe:weak'] = makeRecord('foe:weak', 'Weak Rival', {
    bouts: 1,
    wins: 0,
    losses: 1,
    bestStreak: 0,
    lastBoutCycle: 1,
  });
  assert.equal(Object.keys(rivals).length, 64);
  const campaign: CampaignState = { ...baseCampaign(10), arenaRivals: rivals };
  const settled = recordArenaRivals(
    campaign,
    outcomeOf(false, [{ fighterKey: 'foe:newcomer', name: 'Newcomer', survived: true }])
  );
  const out = settled.arenaRivals ?? {};
  assert.equal(Object.keys(out).length, ARENA_RIVAL_LIMIT);
  assert.equal(out['foe:newcomer']?.bouts, 1);
  assert.equal(out['foe:newcomer']?.wins, 1);
  assert.equal(out['foe:newcomer']?.currentStreak, 1);
  assert.ok(out['foe:mid'], 'the stronger one-win rival survives the tie on bouts');
  assert.equal(out['foe:weak'], undefined, 'the weakest rival is evicted');
  for (let i = 0; i < 62; i += 1) assert.ok(out[`foe:strong-${i}`], `strong rival ${i} kept`);
}],
  ['recordArenaRivals breaks a full 64-way tie by insertion order', () => {
  const rivals: Record<string, ArenaRivalRecord> = {};
  for (let i = 0; i < 64; i += 1) {
    rivals[`foe:tie-${i}`] = makeRecord(`foe:tie-${i}`, `Tied Rival ${i}`, {
      bouts: 1,
      wins: 1,
      losses: 0,
      currentStreak: 1,
      bestStreak: 1,
      lastBoutCycle: 10,
    });
  }
  const campaign: CampaignState = { ...baseCampaign(10), arenaRivals: rivals };
  const settled = recordArenaRivals(
    campaign,
    outcomeOf(false, [{ fighterKey: 'foe:latecomer', name: 'Latecomer', survived: true }])
  );
  const out = settled.arenaRivals ?? {};
  assert.equal(Object.keys(out).length, 64);
  assert.equal(
    out['foe:latecomer'],
    undefined,
    'a newcomer tied with all 64 incumbents is the one evicted'
  );
  for (let i = 0; i < 64; i += 1) {
    assert.ok(out[`foe:tie-${i}`], `incumbent ${i} keeps its insertion-order seat`);
  }
}],
  ['recordArenaRivals treats duplicate namesakes as one rival: any survivor means survived', () => {
  const base = baseCampaign(5);
  const recordFor = (
    victory: boolean,
    reports: Array<{ name: string; survived: boolean; unitId?: string }>
  ) => {
    const settled = recordArenaRivals(base, outcomeOf(victory, reports));
    assert.deepEqual(
      Object.keys(settled.arenaRivals ?? {}),
      [LION_KEY],
      'aliases and duplicate names collapse to one canonical record'
    );
    return settled.arenaRivals![LION_KEY];
  };

  // House loss: dead-then-alive, alive-then-dead, alias/canonical mixes — all a rival win.
  const aliveFirst = recordFor(false, [
    { unitId: 'lion_a', name: 'Caspian Arena Lion', survived: true },
    { unitId: 'lion_b', name: 'Caspian Arena Lion', survived: false },
  ]);
  const deadFirst = recordFor(false, [
    { unitId: 'lion_b', name: 'Caspian Arena Lion', survived: false },
    { unitId: 'lion_a', name: 'Caspian Arena Lion', survived: true },
  ]);
  const aliasFirst = recordFor(false, [
    { unitId: 'lion_a', name: 'Wild Caspian Lion', survived: true },
    { unitId: 'lion_b', name: 'Caspian Arena Lion', survived: false },
  ]);
  const aliasDeadFirst = recordFor(false, [
    { unitId: 'lion_b', name: 'Caspian Arena Lion', survived: false },
    { unitId: 'lion_a', name: 'Wild Caspian Lion', survived: true },
  ]);
  for (const record of [aliveFirst, deadFirst, aliasFirst, aliasDeadFirst]) {
    assert.deepEqual(record, {
      foeKey: LION_KEY,
      name: LION,
      bouts: 1,
      wins: 1,
      losses: 0,
      currentStreak: 1,
      bestStreak: 1,
      lastBoutCycle: 5,
    });
  }
  const aliveTwice = recordFor(false, [
    { unitId: 'lion_a', name: 'Wild Caspian Lion', survived: true },
    { unitId: 'lion_b', name: 'Caspian Arena Lion', survived: true },
  ]);
  assert.equal(aliveTwice.wins, 1, 'two surviving namesakes still count one rival win');
  assert.equal(aliveTwice.bouts, 1);

  // House win with any survivor: no decision, streak kept, both orders identical.
  const wonWithSurvivorA = recordFor(true, [
    { unitId: 'lion_a', name: 'Caspian Arena Lion', survived: false },
    { unitId: 'lion_b', name: 'Caspian Arena Lion', survived: true },
  ]);
  const wonWithSurvivorB = recordFor(true, [
    { unitId: 'lion_b', name: 'Caspian Arena Lion', survived: true },
    { unitId: 'lion_a', name: 'Caspian Arena Lion', survived: false },
  ]);
  for (const record of [wonWithSurvivorA, wonWithSurvivorB]) {
    assert.equal(record.bouts, 1);
    assert.equal(record.wins, 0, 'a house win is never a rival win');
    assert.equal(record.losses, 0, 'a surviving namesake saves the rival from a loss');
    assert.equal(record.currentStreak, 0);
    assert.equal(record.bestStreak, 0);
  }

  // House win with every namesake dead: one rival loss, both orders identical.
  const deadA = recordFor(true, [
    { unitId: 'lion_a', name: 'Caspian Arena Lion', survived: false },
    { unitId: 'lion_b', name: 'Wild Caspian Lion', survived: false },
  ]);
  const deadB = recordFor(true, [
    { unitId: 'lion_b', name: 'Wild Caspian Lion', survived: false },
    { unitId: 'lion_a', name: 'Caspian Arena Lion', survived: false },
  ]);
  for (const record of [deadA, deadB]) {
    assert.equal(record.bouts, 1);
    assert.equal(record.wins, 0);
    assert.equal(record.losses, 1);
    assert.equal(record.currentStreak, 0);
  }
}],
  ['duplicate lion units on a real card settle identically regardless of unit order', () => {
  const campaign = baseCampaign(6);
  const plain = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const lion = plain.units.find((unit) => unit.faction === 'enemy' && unit.name === LION)!;
  const deadLion = { ...lion, id: 'enemy_arena_lion_dead', hp: 0 };
  const liveLion = { ...lion, id: 'enemy_arena_lion_live', hp: lion.maxHp };
  const withoutOriginal = plain.units.filter((unit) => unit.id !== lion.id);
  const settle = (first: typeof deadLion, second: typeof deadLion) => {
    const state: CombatState = {
      ...plain,
      phase: 'defeat',
      units: [...withoutOriginal, first, second],
    };
    const outcome = buildCombatOutcome(state, campaign);
    const lionFoes = (outcome.arenaFoes ?? []).filter((foe) => foe.fighterKey === LION_KEY);
    assert.equal(lionFoes.length, 2, 'both namesakes are reported');
    assert.deepEqual(lionFoes.map((foe) => foe.survived).sort(), [false, true]);
    return recordArenaRivals(campaign, outcome).arenaRivals?.[LION_KEY];
  };
  const liveFirst = settle(liveLion, deadLion);
  const deadFirst = settle(deadLion, liveLion);
  assert.deepEqual(liveFirst, deadFirst, 'report order never flips the win/loss');
  assert.deepEqual(liveFirst, {
    foeKey: LION_KEY,
    name: LION,
    bouts: 1,
    wins: 1,
    losses: 0,
    currentStreak: 1,
    bestStreak: 1,
    lastBoutCycle: 6,
  });
}],
];


// ── M1 / M2 — record path credits canonical champion identity only ─────────




// ── M2 — settled outcomes report only champions ─────────────────────────────



// ── M3 — alias merge in the normalizer ─────────────────────────────────────



// ── M3 — 64 cap: strongest kept, insertion order breaks a full tie ──────────





// ── M4 — duplicate namesakes are order-independent ─────────────────────────



test('arenaRivalsTrueNames.test.ts — 15 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaRivalsTrueNames.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
