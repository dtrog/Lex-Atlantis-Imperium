// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyArenaRivalBoons,
  buildCombatOutcome,
  createCombatEncounter,
} from './combatEngine';
import { startArenaShow } from './arenaShow';
import { isLudusFighterKey } from './arenaGear';
import { arenaFallenFervor } from './arenaFallen';
import { arenaRivalKeyForName, recordArenaRivals } from './arenaFoes';
import { brandChallengerChampion } from './championCourt';
import { brandGladiatorRival, buildRivalRoster } from './arenaRivals';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import type { ArenaRivalRecord, CampaignState, CombatState } from './types';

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
const PET = 'beast_molossian_hound';
const PET_KEY = `beast:${PET}`;

function baseCampaign(cycle = 5): CampaignState {
  return { ...createInitialCampaign(PROFILE), cycle };
}

function rivalRecord(name: string, wins: number, losses: number): ArenaRivalRecord {
  return {
    foeKey: arenaRivalKeyForName(name),
    name,
    bouts: wins + losses,
    wins,
    losses,
    currentStreak: wins,
    bestStreak: wins,
    lastBoutCycle: 1,
  };
}

function enemyByName(combat: CombatState, name: string) {
  return combat.units.find((unit) => unit.faction === 'enemy' && unit.name === name);
}

// ── H1 — only roster-backed house fighters are Ludus fighters ──────────────

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['isLudusFighterKey accepts only owned pets, the consort, heirs and slaves', () => {
  const base = baseCampaign();
  const petId = base.pets![0].id;
  const campaign = {
    ...base,
    dynasty: {
      ...(base.dynasty ?? {}),
      spouseAgentId: 'spouse_1',
      heirs: [{ id: 'heir_1' }, null as unknown as { id: string }],
    },
    slaves: [
      { id: 'slave_living', health: 40 } as unknown as NonNullable<CampaignState['slaves']>[number],
      { id: 'slave_fallen', health: 0 } as unknown as NonNullable<CampaignState['slaves']>[number],
    ],
  } as unknown as CampaignState;

  assert.equal(isLudusFighterKey(campaign, `beast:${petId}`), true, 'an owned pet is a Ludus beast');
  assert.equal(isLudusFighterKey(campaign, 'beast:beast_caspian_panther'), true, 'any owned pet, not only the active one');
  assert.equal(isLudusFighterKey(campaign, 'spouse:spouse_1'), true, 'the current consort');
  assert.equal(isLudusFighterKey(campaign, 'child:heir_1'), true, 'an heir');
  assert.equal(isLudusFighterKey(campaign, 'slave:slave_living'), true, 'a living slave');
  assert.equal(isLudusFighterKey(campaign, 'slave:slave_fallen'), true, 'a slave who just fell is still in the roster');

  assert.equal(isLudusFighterKey(campaign, 'ally:bout_w29'), false, 'ridicule victims are not Ludus fighters');
  assert.equal(isLudusFighterKey(campaign, 'ally:some_battle_ally'), false, 'other battle allies are not Ludus fighters');
  assert.equal(isLudusFighterKey(campaign, `foe:${MURMILLO_KEY.slice(4)}`), false, 'enemies are never house fighters');
  assert.equal(isLudusFighterKey(campaign, 'beast:nope'), false, 'unknown pet');
  assert.equal(isLudusFighterKey(campaign, 'slave:nope'), false, 'unknown slave');
  assert.equal(isLudusFighterKey(campaign, 'spouse:other'), false, 'a former or unrelated consort');
  assert.equal(isLudusFighterKey(campaign, 'child:other'), false, 'an unrelated child');
  assert.equal(isLudusFighterKey(campaign, ''), false, 'empty key');
  assert.equal(isLudusFighterKey(campaign, 'beast'), false, 'missing id separator');
  assert.equal(isLudusFighterKey(campaign, 'beast:'), false, 'empty id');
  assert.equal(isLudusFighterKey(campaign, ':x'), false, 'empty kind');

  const bare = { ...base, pets: undefined, dynasty: undefined, slaves: undefined } as unknown as CampaignState;
  assert.equal(isLudusFighterKey(bare, `beast:${petId}`), false, 'no pet roster');
  assert.equal(isLudusFighterKey(bare, 'spouse:spouse_1'), false, 'no dynasty');
  assert.equal(isLudusFighterKey(bare, 'slave:slave_living'), false, 'no slave roster');
}],
  ['H1 — a fallen ridicule victim writes no career, wound or Wall name and adds no fervor', () => {
  const campaign = baseCampaign();
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'ludi_asyli',
      fighter: { kind: 'asylum', id: 'w29', name: 'Mad Livia' },
    },
  });
  const victim = encounter.units.find((unit) => unit.id === 'ally_bout_w29');
  assert.ok(victim, 'the asylum inmate is fielded as ally_bout_<id>');
  const fallenState: CombatState = {
    ...encounter,
    phase: 'victory',
    units: encounter.units.map((unit) =>
      unit.id === 'ally_bout_w29' ? { ...unit, hp: 0 } : { ...unit, hp: unit.maxHp }
    ),
  };
  const outcome = { ...buildCombatOutcome(fallenState, campaign), spectacle: 80 };
  const reported = (outcome.arenaFighters ?? []).map((report) => report.fighterKey);
  assert.equal(reported.some((key) => key.startsWith('ally:')), false, 'no ally:* key is reported');
  assert.equal(reported.includes('ally:bout_w29'), false);
  assert.equal(
    reported.filter((key) => isLudusFighterKey(campaign, key)).length,
    reported.length,
    'every reported house fighter is roster-backed'
  );

  const settled = applyCombatOutcome(campaign, outcome);
  assert.equal(
    Object.keys(settled.arenaCareers ?? {}).some((key) => key.startsWith('ally:')),
    false,
    'no victim career'
  );
  assert.equal(
    (settled.arenaWounds ?? []).some((wound) => wound.fighterKey.startsWith('ally:')),
    false,
    'no victim wound'
  );
  assert.equal(
    (settled.arenaFallen ?? []).some((entry) => entry.fighterKey.startsWith('ally:')),
    false,
    'the Wall does not carve a victim'
  );
  assert.equal(arenaFallenFervor(settled), 0, 'no opening fervor from a ridicule death');
}],
  ['H1 control — a fallen house beast is still reported, scarred, carved and credited', () => {
  const campaign = baseCampaign(3);
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  assert.ok(encounter.units.some((unit) => unit.id === `pet_${PET}`), 'the active beast is fielded');
  const fallenState: CombatState = {
    ...encounter,
    phase: 'victory',
    units: encounter.units.map((unit) => {
      if (unit.faction === 'enemy') return { ...unit, hp: 0 };
      if (unit.id === `pet_${PET}`) return { ...unit, hp: 0 };
      return unit;
    }),
  };
  const outcome = { ...buildCombatOutcome(fallenState, campaign), spectacle: 80 };
  const report = (outcome.arenaFighters ?? []).find((entry) => entry.fighterKey === PET_KEY);
  assert.ok(report, 'the fallen beast is reported as a house fighter');
  assert.equal(report!.survived, false, 'its fall is reported before the roster removes it');

  const settled = applyCombatOutcome(campaign, outcome);
  assert.equal(settled.arenaCareers?.[PET_KEY]?.bouts, 1, 'the career advances');
  assert.ok(
    (settled.arenaFallen ?? []).some((entry) => entry.fighterKey === PET_KEY),
    'its name is carved on the Wall'
  );
  assert.equal(arenaFallenFervor(settled), 1, 'the Wall lends +1 opening fervor');
}],
  ['H2 plain card — the encounter catalog is unboosted; startArenaShow adds the stock boon once', () => {
  const plain = baseCampaign();
  const plainMurmillo = enemyByName(
    createCombatEncounter(plain.nations[0], 'gladiator_games', plain),
    MURMILLO
  )!;
  const campaign: CampaignState = {
    ...plain,
    arenaRivals: { [MURMILLO_KEY]: rivalRecord(MURMILLO, 5, 0) },
  };
  const raw = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  assert.equal(enemyByName(raw, MURMILLO)!.attack, plainMurmillo.attack, 'no boon in createCombatEncounter');
  assert.equal(applyArenaRivalBoons(raw, plain), raw, 'no dossier boon returns the same reference');

  const started = startArenaShow(raw, campaign);
  const murmillo = enemyByName(started, MURMILLO)!;
  assert.equal(murmillo.attack, plainMurmillo.attack + 3, 'the Scourge: +3 attack');
  assert.equal(murmillo.maxHp, plainMurmillo.maxHp, 'the Scourge adds no HP');
  assert.equal(enemyByName(started, 'Caspian Arena Lion')!.attack, 18, 'unrelated rivals stay untouched');
  assert.equal(startArenaShow(started, campaign), started, 'a started show is returned untouched — no double boon');
  assert.equal(enemyByName(started, MURMILLO)!.attack, plainMurmillo.attack + 3);

  // The catalog stays fresh: a new encounter on the same campaign is unboosted again.
  const fresh = createCombatEncounter(campaign.nations[0], 'gladiator_games', plain);
  assert.equal(enemyByName(fresh, MURMILLO)!.attack, plainMurmillo.attack);
}],
  ['H2 applyArenaRivalBoons boosts only enemy units, copies on change and clamps at 1', () => {
  const campaign: CampaignState = {
    ...baseCampaign(),
    arenaRivals: {
      [MURMILLO_KEY]: rivalRecord(MURMILLO, 5, 0),
      [arenaRivalKeyForName('The Unfallen Brute')]: rivalRecord('The Unfallen Brute', 0, 0),
    },
  };
  const raw = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const boosted = applyArenaRivalBoons(raw, campaign);
  assert.notEqual(boosted, raw, 'a changed card returns a copy');
  assert.equal(enemyByName(raw, MURMILLO)!.attack, 16, 'the input combat is not mutated');
  assert.equal(enemyByName(boosted, MURMILLO)!.attack, 19);
  const playerUnit = raw.units.find((unit) => unit.id === 'hero')!;
  assert.equal(boosted.units.find((unit) => unit.id === 'hero'), playerUnit, 'house units are untouched');

  // A boost never drives a stat below 1.
  const frail: CombatState = {
    ...raw,
    units: raw.units.map((unit) =>
      unit.id === 'enemy_murmillo' ? { ...unit, name: MURMILLO, attack: -5, maxHp: 2, hp: 2 } : unit
    ),
  };
  const clamped = enemyByName(applyArenaRivalBoons(frail, campaign), MURMILLO)!;
  assert.equal(clamped.attack, 1, 'attack clamps at 1');
}],
  ['H2 branded challenger — gets no stock Murmillo boon; only its final name is looked up', () => {
  const plain = baseCampaign();
  const plainEncounter = createCombatEncounter(plain.nations[0], 'gladiator_games', plain);
  const plainMurmillo = enemyByName(plainEncounter, MURMILLO)!;
  const campaign: CampaignState = {
    ...plain,
    arenaRivals: { [MURMILLO_KEY]: rivalRecord(MURMILLO, 5, 0) },
  };
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const branded = brandChallengerChampion(encounter, 'Lucius the Challenger');
  const preShow = enemyByName(branded, 'Lucius the Challenger')!;
  assert.equal(preShow.attack, plainMurmillo.attack + 2, 'Champion’s Court adds its +2 attack');
  assert.equal(enemyByName(branded, MURMILLO), undefined, 'the stock champion name is gone');

  const shown = startArenaShow(branded, campaign);
  const lucius = enemyByName(shown, 'Lucius the Challenger')!;
  assert.equal(lucius.attack, preShow.attack, 'a stranger with no dossier earns no boon');
  assert.equal(lucius.attack, plainMurmillo.attack + 2);
  assert.equal(lucius.maxHp, preShow.maxHp);
  assert.equal(lucius.hp, preShow.hp);
  assert.equal(startArenaShow(shown, campaign), shown, 'a started branded show is idempotent');
}],
  ['H2 branded rival — gets exactly the final name’s boon on top of the branding boost, once', () => {
  const plain = baseCampaign();
  const plainEncounter = createCombatEncounter(plain.nations[0], 'gladiator_games', plain);
  const plainMurmillo = enemyByName(plainEncounter, MURMILLO)!;
  const finalName = 'Drusa Vell';
  const campaign: CampaignState = {
    ...plain,
    arenaRivals: {
      [MURMILLO_KEY]: rivalRecord(MURMILLO, 5, 0),
      [arenaRivalKeyForName(finalName)]: rivalRecord(finalName, 3, 1),
    },
  };
  const rival = { ...buildRivalRoster(plain)[0], name: finalName };
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const branded = brandGladiatorRival(encounter, rival, false);
  const shown = startArenaShow(branded, campaign);
  const unit = enemyByName(shown, finalName)!;
  assert.equal(
    unit.attack,
    plainMurmillo.attack + 2 + 2,
    'Ludus Magni +2 attack branding + the House-Breaker +2 attack, not the stock Murmillo’s +3'
  );
  assert.equal(unit.maxHp, 82, 'no HP boon from the stock champion');
  assert.equal(startArenaShow(shown, campaign), shown, 'second start is a no-op');
  assert.equal(enemyByName(shown, finalName)!.attack, plainMurmillo.attack + 4);
}],
  ['H2 settling consistency — a branded card credits the final rival, never the stock champion', () => {
  const plain = baseCampaign(4);
  const campaign: CampaignState = {
    ...plain,
    arenaRivals: { [MURMILLO_KEY]: rivalRecord(MURMILLO, 5, 0) },
  };
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign);
  const finalName = 'Lucius the Challenger';
  const started = startArenaShow(brandChallengerChampion(encounter, finalName), campaign);
  const settledState: CombatState = {
    ...started,
    phase: 'victory',
    units: started.units.map((unit) => ({ ...unit, hp: unit.faction === 'enemy' ? 0 : unit.hp })),
  };
  const outcome = { ...buildCombatOutcome(settledState, campaign), spectacle: 80 };
  const finalKey = arenaRivalKeyForName(finalName);
  assert.ok(
    (outcome.arenaFoes ?? []).some((foe) => foe.fighterKey === finalKey),
    'the outcome reports the final named rival'
  );
  assert.equal(
    (outcome.arenaFoes ?? []).some((foe) => foe.fighterKey === MURMILLO_KEY),
    false,
    'the stock champion key is not on the card'
  );

  const credited = recordArenaRivals(campaign, outcome);
  assert.equal(credited.arenaRivals?.[finalKey]?.bouts, 1, 'the final rival accrues the bout');
  assert.equal(credited.arenaRivals?.[finalKey]?.losses, 1, 'the fallen final rival is recorded');
  assert.equal(
    credited.arenaRivals?.[MURMILLO_KEY]?.bouts,
    5,
    'the stock champion’s dossier is untouched'
  );
}],
];



// ── H2 — rival boons apply once, at show start, to the final named unit ─────






test('arenaCleanSand.test.ts — 8 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaCleanSand.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
