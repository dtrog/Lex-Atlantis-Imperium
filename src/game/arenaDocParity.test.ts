/**
 * Doc ↔ engine parity for docs/arena-breeding-gambling.md.
 *
 * The arena guide is an authoritative, in-game spec ("Docs are gameplay") and
 * it quotes exact engine numbers. These tests read the numbers straight out of
 * the markdown and check them against the live engines, so a rebalance that
 * forgets the doc (or a doc edit that invents a number) fails here instead of
 * shipping wrong rules to the Codex.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { normalizeArenaRecord } from './arenaCircuitEngine';
import { listRaceEntrants, placeRaceBet, resolveRace, startRace } from './raceEngine';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import { SPECTACLE_GRADES, gradeForSpectacle } from './spectacleGrade';
import type { CampaignState, CombatOutcome, SpectatorBout } from './types';

const PROFILE = {
  name: 'Valerius Corvus',
  gender: 'male' as const,
  roleId: 'arbitrator' as const,
  companionId: 'sentinel' as const,
  sigilId: 'aquila' as const,
  traitIds: ['silver_tongued' as const, 'ascetic_jurist' as const],
};

const DOC = readFileSync(join(process.cwd(), 'docs/arena-breeding-gambling.md'), 'utf8');

/** "`−16`" → -16, "`+2`" → 2, "—" → 0. */
function cellNumber(cell: string): number {
  const raw = cell.replace(/`/g, '').replace(/−/g, '-').trim();
  if (raw === '—' || raw === '') return 0;
  const n = Number(raw);
  assert.ok(Number.isFinite(n), `unparseable table cell "${cell}"`);
  return n;
}

/** Rows of the markdown table whose header line contains `headerText`. */
function tableRows(headerText: string): string[][] {
  const lines = DOC.split('\n');
  const start = lines.findIndex((l) => l.startsWith('|') && l.includes(headerText));
  assert.ok(start >= 0, `the arena doc has a table headed "${headerText}"`);
  const rows: string[][] = [];
  for (let i = start + 2; i < lines.length && lines[i].startsWith('|'); i += 1) {
    rows.push(lines[i].split('|').slice(1, -1).map((c) => c.trim()));
  }
  return rows;
}

/** A campaign with headroom on every meter so no clamp hides a delta. */
function midCampaign(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    dinarii: 1000,
    dominance: 50,
    ethicalScore: 0,
    alignment: { ...base.alignment, tyranny: 20, shadow: 20 },
  };
}

function cardOutcome(victory: boolean, bout: SpectatorBout | undefined, purse: number): CombatOutcome {
  return {
    victory,
    nationId: 'europa',
    missionType: 'gladiator_games',
    turnsTaken: 4,
    combosTriggered: 0,
    enemiesDefeated: victory ? 1 : 0,
    regulatorsAssassinated: 0,
    xpEarned: 0,
    dinariiEarned: victory ? purse : 0,
    lootDrop: null,
    materialsEarned: {},
    spectator: true,
    spectatorBout: bout,
  };
}

test('the Card Outcomes table matches the spectacle settlement in strategyEngine', () => {
  const base = midCampaign();
  const pet = base.pets.find((p) => p.id === base.activePetId && p.tamed);
  assert.ok(pet, 'fixture: the initial campaign has a tamed active beast');

  const PURSE = 100;
  const ridicule: SpectatorBout = {
    category: 'ludi_asyli',
    fighter: { kind: 'asylum', id: 'inmate_parity', name: 'Inmate Parity' },
  };
  const madchen: SpectatorBout = {
    category: 'unterkind_practice',
    fighter: { kind: 'madchen', id: 'heir_parity', name: 'Mädchen Parity', heirId: 'heir_parity' },
    victim: { kind: 'unterkind', id: 'unterkind_parity', name: 'Unterkind Parity' },
  };
  const ownBeast: SpectatorBout = {
    category: 'beast_venatio',
    fighter: { kind: 'beast', id: pet!.id, name: pet!.name },
  };

  const engineCases: Record<string, { victory: boolean; bout: SpectatorBout }> = {
    'Ridicule card — fighter dies': { victory: false, bout: ridicule },
    'Ridicule card — fighter survives': { victory: true, bout: ridicule },
    '*Ludi Unterkind* — your Mädchen kills': { victory: true, bout: madchen },
    '*Ludi Unterkind* — your Mädchen falls': { victory: false, bout: madchen },
    'Own fighter (beast, heir, spouse, slave) dies': { victory: false, bout: ownBeast },
    'Own fighter wins': { victory: true, bout: ownBeast },
  };

  const rows = tableRows('Card outcome');
  assert.deepEqual(
    rows.map((r) => r[0]).sort(),
    Object.keys(engineCases).sort(),
    'the table documents exactly the six engine outcomes'
  );

  for (const [label, purseCell, ...deltaCells] of rows) {
    const { victory, bout } = engineCases[label];
    const [dominance, ethical, tyranny, shadow] = deltaCells.map(cellNumber);
    const after = applyCombatOutcome(base, cardOutcome(victory, bout, PURSE));

    assert.equal(after.dominance - base.dominance, dominance, `${label}: Dominance`);
    assert.equal(after.ethicalScore - base.ethicalScore, ethical, `${label}: Ethical Score`);
    assert.equal(after.alignment.tyranny - base.alignment.tyranny, tyranny, `${label}: Tyranny`);
    assert.equal(after.alignment.shadow - base.alignment.shadow, shadow, `${label}: Shadow`);
    assert.equal(after.dinarii - base.dinarii, purseCell === 'paid' ? PURSE : 0, `${label}: purse`);

    // Prose claims attached to the table: cards add no gladiatorWins, a won card is one circuit win.
    assert.equal(after.gladiatorWins, base.gladiatorWins, `${label}: no gladiatorWins`);
    const circuitBefore = normalizeArenaRecord(base.arenaRecord).tournamentsWon;
    const circuitAfter = normalizeArenaRecord(after.arenaRecord).tournamentsWon;
    assert.equal(circuitAfter - circuitBefore, victory ? 1 : 0, `${label}: circuit win`);
  }
});

test('Spectator Sands victories pay +2 Dominance, +1 gladiatorWins and one circuit win, as documented', () => {
  assert.match(DOC, /`\+2` Dominance\*\*, \*\*`\+1` `gladiatorWins`\*\*, and one circuit win/);
  const base = midCampaign();
  // A retinue spectator engagement: spectator, but no single-fighter card.
  const after = applyCombatOutcome(base, cardOutcome(true, undefined, 100));
  assert.equal(after.dominance - base.dominance, 2);
  assert.equal(after.gladiatorWins, base.gladiatorWins + 1);
  assert.equal(
    normalizeArenaRecord(after.arenaRecord).tournamentsWon - normalizeArenaRecord(base.arenaRecord).tournamentsWon,
    1
  );
});

function raceCampaign(): { campaign: CampaignState; playerKey: string } {
  const campaign = { ...createInitialCampaign(PROFILE), dinarii: 10000 };
  const entrant = listRaceEntrants(campaign)[0];
  assert.ok(entrant, 'fixture: the initial household can field a racer');
  return { campaign, playerKey: entrant.key };
}

test('the §VII.2 entry fee and both stake clamps match raceEngine', () => {
  assert.match(DOC, /entry fee is \*\*`60 DA`\*\*/);
  assert.match(DOC, /opening wager clamps to \*\*`10–1000 DA`\*\*/);
  assert.match(DOC, /each mid-race bet clamps to \*\*`10–500 DA`\*\*/);

  const { campaign, playerKey } = raceCampaign();
  const high = startRace(campaign, playerKey, 99999);
  assert.equal(high.ok, true, high.message);
  assert.equal(high.race!.wager, 1000, 'the opening wager caps at 1000');
  assert.equal(high.state.dinarii, campaign.dinarii - 60 - 1000, 'fee and wager are paid up front');

  const low = startRace(campaign, playerKey, 1);
  assert.equal(low.race!.wager, 10, 'the opening wager floors at 10');

  const rival = high.race!.entrants.find((e) => e.key !== playerKey)!;
  const bigBet = placeRaceBet(high.state, rival.key, 99999, 'win');
  assert.equal(bigBet.ok, true, bigBet.message);
  assert.equal(bigBet.state.lastRace!.bets!.at(-1)!.amount, 500, 'a mid-race bet caps at 500');
  const smallBet = placeRaceBet(high.state, rival.key, 1, 'win');
  assert.equal(smallBet.state.lastRace!.bets!.at(-1)!.amount, 10, 'a mid-race bet floors at 10');
});

test('the §VII.2 purse base and prize formula match resolveRace', () => {
  assert.match(DOC, /purse base is \*\*`300 \+ 40 × prior races won`\*\*/);
  assert.match(
    DOC,
    /round\(\(purse \+ 250 \+ 2 × spectacle \+ 2 × wager\) × boredomPenalty × \(1 \+ streakBonus\)\)/
  );
  assert.match(DOC, /a loss pays only \*\*`min\(2 × spectacle, 59\)`\*\*/);

  const { campaign, playerKey } = raceCampaign();
  const started = startRace(campaign, playerKey, 200);
  assert.equal(started.race!.purse, 300, 'a first race carries the 300 DA purse base');

  const resolved = resolveRace(started.state);
  assert.equal(resolved.ok, true, resolved.message);
  const race = resolved.state.lastRace!;
  // A fresh race record has zero boredom and zero streak, so both modifiers are neutral.
  const playerWon = race.finish[0] === playerKey && race.entrants.find((e) => e.key === playerKey)?.alive !== false;
  const expected = playerWon
    ? Math.round(race.purse + 250 + Math.round(race.spectacle * 2) + race.wager * 2)
    : Math.min(Math.round(race.spectacle * 2), 59);
  assert.equal(race.prizePaid, expected, `prize for a ${playerWon ? 'win' : 'loss'} follows the documented formula`);
});

test('the §VII.2 Spectacle market settles at humiliation ≥ 40, as documented', () => {
  assert.match(DOC, /\| Spectacle \|[^\n]*\| the entrant ends the race with `humiliation ≥ 40` \|/);

  const { campaign, playerKey } = raceCampaign();
  let state = startRace(campaign, playerKey, 10).state;
  for (const entrant of state.lastRace!.entrants) {
    state = placeRaceBet(state, entrant.key, 10, 'spectacle').state;
  }
  const race = resolveRace(state).state.lastRace!;
  assert.ok((race.bets ?? []).length > 0, 'fixture: spectacle bets were placed');
  for (const bet of race.bets ?? []) {
    const target = race.entrants.find((e) => e.key === bet.entrantKey)!;
    assert.equal(bet.won, target.humiliation >= 40, `${bet.entrantKey}: spectacle bet settles on humiliation ≥ 40`);
  }
});

test('the documented Skill Point cadence matches the pre-win parity check', () => {
  assert.match(
    DOC,
    /Skill Point on every victory whose pre-win `gladiatorWins` counter is even/,
    'the arena guide must state the pre-win parity cadence, not "every even-numbered win"'
  );
  const engine = readFileSync(join(process.cwd(), 'src/game/strategyEngine.ts'), 'utf8');
  assert.match(engine, /campaign\.gladiatorWins % 2 === 0/, 'the engine awards on a pre-win even counter');
});

test('the Spectacle Grades table matches SPECTACLE_GRADES band for band (A-6)', () => {
  const rows = tableRows('Spectacle Grades');
  assert.equal(rows.length, SPECTACLE_GRADES.length, 'the guide documents every grade');

  for (let i = 0; i < rows.length; i += 1) {
    const [gradeCell, spectacleCell, multiplierCell, fameCell, fervorCell] = rows[i];
    const band = SPECTACLE_GRADES[i];
    assert.equal(
      gradeCell.replace(/[*`]/g, '').trim().toLowerCase(),
      band.id,
      `row ${i + 1} names ${band.id}`
    );
    const range = spectacleCell.replace(/`/g, '').trim();
    const [minRaw, maxRaw] = range.split(/[–—-]/);
    assert.equal(Number(minRaw), band.min, `${band.id}: documented floor`);
    assert.equal(Number(maxRaw), band.max, `${band.id}: documented ceiling`);
    assert.equal(Number(multiplierCell.replace(/[`×\s]/g, '')), band.purseMultiplier, `${band.id}: purse multiplier`);
    assert.equal(cellNumber(fameCell), band.fameDelta, `${band.id}: fame`);
    assert.equal(cellNumber(fervorCell), band.fervorDelta, `${band.id}: fervor`);
    assert.equal(gradeForSpectacle(band.min).grade, band.id, `${band.id}: engine agrees at the floor`);
    assert.equal(gradeForSpectacle(band.max).grade, band.id, `${band.id}: engine agrees at the ceiling`);
  }
});

test('the guide states the graded purse, its cap, the max() floor and the new meters', () => {
  assert.match(DOC, /\*\*multiplied by its spectacle grade\*\*/, 'the Card Outcomes prose names the graded purse');
  assert.match(DOC, /×1\.00–×1\.35/, 'the multiplier range is documented');
  assert.match(DOC, /a legacy outcome without one pays exactly the fixed purse/, 'legacy outcomes keep the fixed purse');
  assert.match(DOC, /`max\(30 \+ 8 × combos, graded spectacle\)`/, 'the demand ceiling uses max(legacy, graded)');
  assert.match(DOC, /`arenaFame`/, 'arenaFame is documented');
  assert.match(DOC, /`arenaRecord\.crowdBoredom`/, 'crowdBoredom is documented');
});

test('a legacy outcome without a spectacleGrade pays the fixed purse and the legacy fervor (A-9)', () => {
  const base = midCampaign();
  const bout: SpectatorBout = {
    category: 'ludi_asyli',
    fighter: { kind: 'asylum', id: 'inmate_legacy', name: 'Inmate Legacy' },
  };
  const PURSE = 110;
  const after = applyCombatOutcome(base, cardOutcome(true, bout, PURSE));
  assert.equal(after.dinarii - base.dinarii, PURSE, 'no grade ⇒ exactly the fixed purse, no bonus');
  assert.equal(
    normalizeArenaRecord(after.arenaRecord).crowdFervor - normalizeArenaRecord(base.arenaRecord).crowdFervor,
    4,
    'the legacy fervor credit (2 × 0 combos + 4) is unchanged'
  );
  assert.equal(
    normalizeArenaRecord(after.arenaRecord).arenaFame - normalizeArenaRecord(base.arenaRecord).arenaFame,
    0,
    'no grade ⇒ no fame delta'
  );
  assert.equal(
    normalizeArenaRecord(after.arenaRecord).crowdBoredom - normalizeArenaRecord(base.arenaRecord).crowdBoredom,
    0,
    'no grade ⇒ no boredom delta'
  );
});
