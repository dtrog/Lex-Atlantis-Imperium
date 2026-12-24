// @consolidated-by scripts/consolidate-tests.mjs
/**
 * Doc ↔ engine parity for docs/arena-breeding-gambling.md.
 *
 * The arena guide is an authoritative, in-game spec ("Docs are gameplay") and
 * it quotes exact engine numbers. These tests read the numbers straight out of
 * the markdown and check them against the live engines, so a rebalance that
 * forgets the doc (or a doc edit that invents a number) fails here instead of
 * shipping wrong rules to the Codex.
 *
 * Wave 93 (W2-PRUNE-93-01): the six duplicated wave-paragraph tests for Waves
 * 10, 11, 12, 18, 19 and 26 were retired here after a 115/115 assertion map.
 * Their coverage lives in docParityArena.test.ts ENGINE_CHECKS (arena-mob-momentum,
 * arena-focus-mode, arena-callings-standing-and-ranks, arena-season-full-width,
 * arena-quick-nav, race-favor-wave26), with the 15 unmatched assertions carried
 * there first — see docs/gamedev-team/wave-93/05-prune-arena-parity.md.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { normalizeArenaRecord } from './arenaCircuitEngine';
import {
  arenaFavorPrizeMultiplier,
  listRaceEntrants,
  placeRaceBet,
  resolveRace,
  startRace,
} from './raceEngine';
import { openArenaSeason, recordArenaSeasonBout, stageArenaSeasonCard } from './arenaSeason';
import { rivalShowcaseLaurels } from './arenaRivals';
import { ARENA_CALLINGS } from './arenaCallings';
import { ARENA_STIPULATIONS, applyArenaStipulation, arenaStipulationStipend } from './arenaStipulations';
import { applyCombatOutcome, createInitialCampaign } from './strategyEngine';
import { SPECTACLE_GRADES, gradeForSpectacle } from './spectacleGrade';
import {
  ARENA_SHOW_LIVE_BET_OPEN_CAP,
  ARENA_SHOW_LIVE_BET_STAKES,
  ARENA_SHOW_STEP_MS,
  ARENA_SHOW_TEAM_BUFF_MS,
  advanceArenaShow,
  liveBookOdds,
  placeArenaShowLiveBet,
  refundArenaShowBets,
  startArenaShow,
} from './arenaShow';
import { LUDI_ASYLI_FIGHTER_BASE, createCombatEncounter } from './combatEngine';
import {
  applySubjectPsychologyToEncounter,
  previewChemistOutcome,
  previewEugenicistOutcome,
  previewPsychArenaStats,
} from './officePractices';
import { spectacleBuyMob } from './spectacleInterventions';
import { WAGER_LIMITS } from './arenaWager';
import type { CampaignState, CombatOutcome, CombatState, SpectatorBout } from './types';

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

/** "**`25 DA`**" -> 25. */
function laurelCell(cell: string): number {
  return cell
    .replace(/[`*]/g, '')
    .replace(/[^0-9.+]/g, '')
    .split('+')
    .map((part) => Number(part.trim()))
    .reduce((sum, value) => sum + value, 0);
}

/** A vetted sovereign at cycle 3, already at the magistrate stage. */
function magistrateCampaign(): CampaignState {
  const base = createInitialCampaign(PROFILE);
  return {
    ...base,
    cycle: 3,
    vetting: {
      ...base.vetting,
      completed: true,
      duelWon: true,
      passedInquiryIds: (base.vetting.inquiries ?? []).map((inquiry) => inquiry.id),
    },
  };
}

/** A programme gladiator outcome with an optional graded spectacle object. */
function seasonOutcome(
  grade: 'mediocre' | 'good' | 'magnificent' | 'legendary',
  overrides: Partial<CombatOutcome>
): CombatOutcome {
  return {
    victory: true,
    nationId: 'europa',
    missionType: 'gladiator_games',
    turnsTaken: 4,
    combosTriggered: 0,
    enemiesDefeated: 1,
    regulatorsAssassinated: 0,
    xpEarned: 0,
    dinariiEarned: 0,
    lootDrop: null,
    materialsEarned: {},
    spectacle: 50,
    crowdDemandMet: false,
    spectacleGrade: { grade },
    ...overrides,
  } as unknown as CombatOutcome;
}

/** Laurels a settled programme card adds to the opened season. */
function programmeLaurels(
  base: CampaignState,
  grade: 'mediocre' | 'good' | 'magnificent' | 'legendary',
  overrides: Partial<CombatOutcome>
): number {
  const before = base.arenaSeason!.laurels;
  const after = recordArenaSeasonBout(base, seasonOutcome(grade, overrides));
  return after.arenaSeason!.laurels - before;
}

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['the Card Outcomes table matches the spectacle settlement in strategyEngine', () => {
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
}],
  ['Spectator Sands victories pay +2 Dominance, +1 gladiatorWins and one circuit win, as documented', () => {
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
}],
  ['the §VII.2 entry fee and both stake clamps match raceEngine', () => {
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
}],
  ['the §VII.2 purse base and prize formula match resolveRace', () => {
  assert.match(DOC, /purse base is \*\*`300 \+ 40 × prior races won`\*\*/);
  assert.match(
    DOC,
    /round\(\(purse \+ 250 \+ 2 × spectacle \+ 2 × wager\) × boredomPenalty × \(1 \+ streakBonus\) × arenaFavorPrizeMultiplier\(imperatorArenaFavor\)\)/
  );
  assert.match(DOC, /a loss pays only \*\*`min\(2 × spectacle, 59\)`\*\*/);
  assert.match(
    DOC,
    /\*\*The Imperator's favour on the \*Ludi Cursus\* purse \(Wave 26\)\.\*\*/
  );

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
}],
  ['the §VII.2 Spectacle market settles at humiliation ≥ 40, as documented', () => {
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
}],
  ['the documented Skill Point cadence matches the pre-win parity check', () => {
  assert.match(
    DOC,
    /Skill Point on every victory whose pre-win `gladiatorWins` counter is even/,
    'the arena guide must state the pre-win parity cadence, not "every even-numbered win"'
  );
  const engine = readFileSync(join(process.cwd(), 'src/game/strategyEngine.ts'), 'utf8');
  assert.match(engine, /campaign\.gladiatorWins % 2 === 0/, 'the engine awards on a pre-win even counter');
}],
  ['the Spectacle Grades table matches SPECTACLE_GRADES band for band (A-6)', () => {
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
}],
  ['the guide states the graded purse, its cap, the max() floor and the new meters', () => {
  assert.match(DOC, /\*\*multiplied by its spectacle grade\*\*/, 'the Card Outcomes prose names the graded purse');
  assert.match(DOC, /×1\.00–×1\.35/, 'the multiplier range is documented');
  assert.match(DOC, /a legacy outcome without one pays exactly the fixed purse/, 'legacy outcomes keep the fixed purse');
  assert.match(DOC, /`max\(30 \+ 8 × combos, graded spectacle\)`/, 'the demand ceiling uses max(legacy, graded)');
  assert.match(DOC, /`arenaFame`/, 'arenaFame is documented');
  assert.match(DOC, /`arenaRecord\.crowdBoredom`/, 'crowdBoredom is documented');
}],
  ['a legacy outcome without a spectacleGrade pays the fixed purse and the legacy fervor (A-9)', () => {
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
}],
  ['the Ludus Magni stipulations table matches ARENA_STIPULATIONS', () => {
  const rows = tableRows('Stipend (victory only)');
  assert.equal(rows.length, ARENA_STIPULATIONS.length, 'the guide lists every stipulation');
  for (let i = 0; i < rows.length; i += 1) {
    const [labelCell, effectCell, stipendCell] = rows[i];
    const entry = ARENA_STIPULATIONS[i];
    assert.ok(labelCell.includes(`\`${entry.id}\``), `row ${i + 1} names the ${entry.id} id`);
    const label = labelCell.replace(/\*\*/g, '').replace(/\([^)]*\)/, '').trim();
    assert.equal(label, entry.label, `${entry.id}: label`);
    assert.equal(effectCell, entry.effectLine, `${entry.id}: effect line`);
    assert.equal(laurelCell(stipendCell), entry.stipendDinarii, `${entry.id}: stipend`);
    assert.equal(
      arenaStipulationStipend(entry.id, true),
      entry.stipendDinarii,
      `${entry.id}: a win pays the stipend`
    );
    assert.equal(arenaStipulationStipend(entry.id, false), 0, `${entry.id}: a loss pays nothing`);
  }
}],
  ['the Ludus Magni rival showcase table matches rivalShowcaseLaurels', () => {
  const scenarios: Record<string, { win: boolean; spectacle: number }> = {
    Win: { win: true, spectacle: 0 },
    'Win with spectacle `80+`': { win: true, spectacle: 80 },
    'Loss with spectacle `60+`': { win: false, spectacle: 60 },
    'Loss below `60`': { win: false, spectacle: 59 },
  };
  const rows = tableRows('Showcase result');
  assert.equal(rows.length, Object.keys(scenarios).length, 'the guide lists every showcase row');
  for (const [label, cell] of rows) {
    const scenario = scenarios[label];
    assert.ok(scenario, `the showcase row "${label}" has an engine scenario`);
    assert.equal(
      laurelCell(cell),
      rivalShowcaseLaurels(scenario!.win, scenario!.spectacle),
      `showcase row "${label}"`
    );
  }
}],
  ['the Ludus Magni player laurel table matches recordArenaSeasonBout', () => {
  const opened = openArenaSeason(magistrateCampaign());
  assert.equal(opened.ok, true, opened.message);
  const base = opened.campaign;
  assert.equal(base.arenaSeason?.phase, 'programme', 'fixture: the season opens in its programme');

  const rows = tableRows('Player laurel');
  const labelFor = (prefix: string): string => {
    const row = rows.find(([label]) => label.startsWith(prefix));
    assert.ok(row, `the guide has a "${prefix}" laurel row`);
    return row![0];
  };
  const cellFor = (prefix: string): number => laurelCell(rows.find(([label]) => label.startsWith(prefix))![1]);

  assert.equal(programmeLaurels(base, 'mediocre', { victory: true }), cellFor('Win'), 'win');
  assert.equal(
    programmeLaurels(base, 'good', { victory: false, spectacle: 65 }),
    cellFor('Good-or-better grade'),
    'a good grade pays on a loss too'
  );
  assert.equal(
    programmeLaurels(base, 'mediocre', {
      victory: false,
      spectacle: 45,
      crowdDemandMet: true,
    }),
    cellFor('Crowd demand met'),
    'a met demand pays on a loss too'
  );
  assert.equal(
    programmeLaurels(base, 'magnificent', { victory: false, spectacle: 85 }),
    cellFor('Good-or-better grade') + cellFor('Magnificent-or-better defeat'),
    'a Magnificent loss earns the grade point and the defeat point'
  );
  assert.equal(
    programmeLaurels(base, 'good', {
      victory: true,
      spectacle: 65,
      crowdDemandMet: true,
    }),
    cellFor('Win') + cellFor('Good-or-better grade') + cellFor('Crowd demand met'),
    'win, grade and demand laurels stack'
  );
  assert.equal(
    programmeLaurels(base, 'mediocre', { victory: true, spectacle: 50, crowdDemandMet: false }),
    cellFor('Win'),
    'a plain win pays only the win row'
  );
  assert.ok(labelFor('Patron request met').includes('requires the win'));
}],
  ['a staged patron card pays its +1 laurel only when met, and every condition needs a win', () => {
  const opened = openArenaSeason(magistrateCampaign());
  assert.equal(opened.ok, true, opened.message);
  const base = opened.campaign;
  const request = base.arenaSeason!.patronRequests[0];
  assert.ok(request, 'fixture: the opened season posts a patron request');
  const withCondition = (
    condition: 'victory' | 'spectacle',
    minSpectacle: number
  ): CampaignState => ({
    ...base,
    arenaSeason: {
      ...base.arenaSeason!,
      patronRequests: base.arenaSeason!.patronRequests.map((entry, index) =>
        index === 0 ? { ...entry, condition, minSpectacle } : entry
      ),
    },
  });
  const stage = (campaign: CampaignState) => {
    const result = stageArenaSeasonCard(campaign, { kind: 'patron', requestId: request.id });
    assert.equal(result.ok, true, result.message);
    return { campaign: result.campaign, launch: result.launch!, card: result.launch!.card };
  };

  // Win under a 'victory' condition: win 3 + met patron 1 = 4.
  const met = stage(withCondition('victory', 0));
  const metOutcome = seasonOutcome('mediocre', {
    victory: true,
    spectacle: 50,
    crowdDemandMet: false,
    arenaSeasonCard: met.card,
    arenaOpponent: met.launch.opponent,
    arenaStipulation: met.launch.stipulationId,
  });
  const metAfter = recordArenaSeasonBout(met.campaign, metOutcome);
  assert.equal(
    metAfter.arenaSeason!.laurels - met.campaign.arenaSeason!.laurels,
    4,
    'the met patron adds its +1 on top of the win'
  );
  assert.equal(metAfter.arenaSeason!.patronRequests[0].status, 'met');

  // Lose under the same 'victory' condition: no win, no patron laurel, request failed.
  const lost = stage(withCondition('victory', 0));
  const lostAfter = recordArenaSeasonBout(
    lost.campaign,
    seasonOutcome('mediocre', {
      victory: false,
      spectacle: 50,
      crowdDemandMet: false,
      arenaSeasonCard: lost.card,
      arenaOpponent: lost.launch.opponent,
      arenaStipulation: lost.launch.stipulationId,
    })
  );
  assert.equal(lostAfter.arenaSeason!.laurels - lost.campaign.arenaSeason!.laurels, 0);
  assert.equal(lostAfter.arenaSeason!.patronRequests[0].status, 'failed');

  // Win but miss a spectacle floor: the win pays 3, the unmet patron adds nothing.
  const missed = stage(withCondition('spectacle', 90));
  const missedAfter = recordArenaSeasonBout(
    missed.campaign,
    seasonOutcome('mediocre', {
      victory: true,
      spectacle: 50,
      crowdDemandMet: false,
      arenaSeasonCard: missed.card,
      arenaOpponent: missed.launch.opponent,
      arenaStipulation: missed.launch.stipulationId,
    })
  );
  assert.equal(
    missedAfter.arenaSeason!.laurels - missed.campaign.arenaSeason!.laurels,
    3,
    'an unmet patron condition does not add the patron laurel'
  );
  assert.equal(missedAfter.arenaSeason!.patronRequests[0].status, 'failed');
}],
  ['the real-time show rules table matches arenaShow and the 900 ms / 5 damage hazard', () => {
  const rows = tableRows('Real-time rule');
  const row = (prefix: string): string => {
    const hit = rows.find(([rule]) => rule.startsWith(prefix));
    assert.ok(hit, `the arena guide has a real-time rule row starting "${prefix}"`);
    return hit![1];
  };

  assert.deepEqual(numberTokens(row('Simulation step')), [ARENA_SHOW_STEP_MS], '50 ms step');
  assert.deepEqual(numberTokens(row('One `advanceArenaShow` call')), [2000], '2000 ms advance cap');
  assert.deepEqual(
    numberTokens(row('Render cadence')),
    [1, 2, 2000, 50],
    'one batched per-frame call at 1x/2x, capped at 2000 ms, engine substeps 50 ms'
  );
  assert.ok(row('Show turn').includes('8 s') && row('Show turn').includes('8000'), '8 s show turn');
  assert.deepEqual(numberTokens(row('Burning-oil tick')), [900, 5], '900 ms tick for 5 damage');
  assert.deepEqual(numberTokens(row('Burning-oil disc')), [0.72, 900, 137], 'radius and phase');
  assert.deepEqual(numberTokens(row('Team buff')), [ARENA_SHOW_TEAM_BUFF_MS / 1000], '12 s buff');
  assert.deepEqual(
    numberTokens(row('Attack contact key')),
    [260, 249.6, 286, 322.4, 270.4, 260],
    'contact keys read from the authored attack clips (slash, thrust, cleave, slam/cast/bolt, beast claw, beast bite)'
  );
  assert.deepEqual(numberTokens(row('Power strike')), [4, 3, 1.5, 1.35], 'power-strike cadence');
  assert.deepEqual(numberTokens(row('Elemental follow-through')), [1200, 8, 0.9], 'stun and splash');

  const ui = readFileSync(join(process.cwd(), 'src/components/CombatArena3D.tsx'), 'utf8');
  assert.match(ui, /if \(acc < ARENA_SHOW_STEP_MS\) return;/, 'the cadence waits for one 50 ms step');
  assert.match(ui, /const dtMs = Math\.min\(2000, acc\);/, 'the per-frame batch is capped at 2000 ms');
  assert.match(
    ui,
    /onArenaShowTickRef\.current\?\.\(dtMs\);/,
    'one tick call per frame carries the whole accumulated batch'
  );
  assert.equal(
    (ui.match(/onArenaShowTickRef\.current\?\.\(/g) ?? []).length,
    1,
    'the rAF loop never dispatches one call per 50 ms step'
  );
  const engine = readFileSync(join(process.cwd(), 'src/game/arenaShow.ts'), 'utf8');
  assert.match(engine, /const ARENA_SHOW_MAX_ADVANCE_MS = 2000/, 'the engine caps one advance at 2 s');
  assert.match(engine, /1 \+ Math\.floor\([^\n]*\/ 8000\)/, 'the show clock stamps 8-second turns');

  const campaign = midCampaign();
  const shaped = applyArenaStipulation(
    createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign),
    'burning_sand'
  );
  const combat = startArenaShow(shaped, campaign);
  const hazards = combat.arenaShow!.hazards;
  assert.ok(hazards.length > 0, 'Burning Sand adds burning_oil hazards for its oil_trench tiles');
  hazards.forEach((hazard, index) => {
    assert.equal(hazard.kind, 'burning_oil');
    assert.equal(hazard.radius, 0.72);
    assert.equal(hazard.damage, 5);
    assert.equal(hazard.expiresAtMs, 0, 'the oil lasts until the show ends');
    assert.equal(hazard.nextTickAtMs, 900 + index * 137);
  });
  assert.ok(
    advanceArenaShow(campaign, combat, 9999).combat.arenaShow!.elapsedMs <= 2000,
    'a single advance call caps at 2000 ms'
  );
  assert.equal(
    advanceArenaShow(campaign, combat, 75).combat.arenaShow!.elapsedMs,
    75,
    'a final partial 50 ms step is allowed'
  );

  // Freeze every fighter so the first burning-oil tick is the only damage source.
  const frozen = Object.fromEntries(
    Object.entries(combat.arenaShow!.fighters).map(([id, fighter]) => [
      id,
      { ...fighter, stunnedMs: 999999, cooldownMs: 999999, attackIntervalMs: 999999 },
    ])
  );
  const firstHazard = hazards[0];
  const victim = combat.units.find((unit) => unit.faction === 'player' && unit.hp > 0)!;
  const primed: CombatState = {
    ...combat,
    arenaShow: { ...combat.arenaShow!, fighters: frozen },
    units: combat.units.map((unit) =>
      unit.id === victim.id
        ? { ...unit, x: firstHazard.x, y: firstHazard.y, hp: 50, shield: 0 }
        : unit
    ),
  };
  const ticked = advanceArenaShow(campaign, primed, 900).combat;
  assert.equal(
    ticked.units.find((unit) => unit.id === victim.id)!.hp,
    45,
    'the first 900 ms burning-oil tick deals 5 damage'
  );
}],
  ['the mob team buff lasts 12 s and is set by spectacleBuyMob', () => {
  const campaign = midCampaign();
  const show = startArenaShow(
    createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign),
    campaign
  );
  const bought = spectacleBuyMob(campaign, show, 'laurels');
  assert.equal(bought.ok, true, bought.message);
  assert.deepEqual(bought.combat.arenaShow!.teamBuff, {
    kind: 'laurels',
    expiresAtMs: (show.arenaShow?.elapsedMs ?? 0) + ARENA_SHOW_TEAM_BUFF_MS,
  });
  assert.equal(ARENA_SHOW_TEAM_BUFF_MS, 12000);
}],
  ['the Live Book rules table matches arenaShow and placeArenaShowLiveBet gates', () => {
  const rows = tableRows('Live-book rule');
  const row = (prefix: string): string => {
    const hit = rows.find(([rule]) => rule.startsWith(prefix));
    assert.ok(hit, `the arena guide has a live-book rule row starting "${prefix}"`);
    return hit![1];
  };

  assert.deepEqual(numberTokens(row('Ticket buttons')), [...ARENA_SHOW_LIVE_BET_STAKES], 'ticket chips');
  const stake = numberTokens(row('Accepted stake'));
  assert.equal(stake[0], WAGER_LIMITS.min, 'live-book floor 25 DA');
  assert.equal(stake[1], WAGER_LIMITS.max, 'live-book ceiling 500 DA');
  assert.equal(stake[3], WAGER_LIMITS.maxShare, '25% treasury cap');
  assert.deepEqual(numberTokens(row('Open tickets')), [ARENA_SHOW_LIVE_BET_OPEN_CAP], 'four open tickets');
  assert.deepEqual(numberTokens(row('Ticket history kept')), [24], 'newest 24 settled tickets kept');
  assert.ok(row('Payout').includes('`round(amount × locked odds)`'), 'payout rounding');
  assert.ok(row('Refund').includes('refunded once'), 'unsettled tickets are refunded once');

  const campaign = midCampaign();
  const show = startArenaShow(
    createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign),
    campaign
  );
  const odds = liveBookOdds(show);
  const living = show.units.filter((unit) => unit.hp > 0);
  const power = (faction: 'player' | 'enemy'): number =>
    living
      .filter((unit) => unit.faction === faction)
      .reduce((sum, unit) => sum + unit.hp + 3 * unit.attack + 2 * unit.armor, 0);
  const round2 = (value: number): number => Math.round(value * 100) / 100;
  const clamp = (value: number, lo: number, hi: number): number =>
    Math.max(lo, Math.min(hi, value));
  assert.equal(odds.housePower, power('player'), 'house power is hp + 3*attack + 2*armour');
  assert.equal(odds.enemyPower, power('enemy'), 'enemy power is hp + 3*attack + 2*armour');
  assert.equal(
    odds.house,
    round2(clamp(0.75 + odds.enemyPower / Math.max(1, odds.housePower), 1.15, 4.5)),
    'house price formula'
  );
  assert.equal(
    odds.enemy,
    round2(clamp(0.75 + odds.housePower / Math.max(1, odds.enemyPower), 1.15, 4.5)),
    'enemy price formula'
  );
  for (const price of [odds.house, odds.enemy]) {
    assert.ok(price >= 1.15 && price <= 4.5, 'live-book odds clamp 1.15-4.50');
  }

  let cam = { ...campaign, dinarii: 10000 };
  let live = show;
  for (const amount of ARENA_SHOW_LIVE_BET_STAKES) {
    const placed = placeArenaShowLiveBet(cam, live, 'house', amount);
    assert.equal(placed.ok, true, placed.message);
    assert.equal(placed.odds, liveBookOdds(live).house, 'odds lock at placement');
    assert.equal(placed.payout, Math.round(amount * placed.odds), 'quote = round(amount × odds)');
    assert.equal(placed.campaign.dinarii, cam.dinarii - amount, 'stake leaves the treasury once');
    cam = placed.campaign;
    live = placed.combat;
  }
  assert.equal(live.arenaShow!.liveBets.length, 4, 'four open tickets');
  const fifth = placeArenaShowLiveBet(cam, live, 'house', 25);
  assert.equal(fifth.ok, false, 'a fifth open ticket is refused');
  assert.equal(fifth.campaign, cam);
  assert.equal(fifth.combat, live);
  assert.equal(placeArenaShowLiveBet(cam, live, 'house', 24).ok, false, 'below 25 DA is refused');
  assert.equal(placeArenaShowLiveBet(cam, live, 'house', 501).ok, false, 'above 500 DA is refused');
  assert.equal(placeArenaShowLiveBet(cam, live, 'house', 25.5).ok, false, 'whole DA only');
  const poor = { ...campaign, dinarii: 99 };
  assert.equal(
    placeArenaShowLiveBet(poor, show, 'house', 25).ok,
    false,
    '25 DA exceeds 25% of a 99 DA purse'
  );
  assert.equal(
    placeArenaShowLiveBet({ ...campaign, dinarii: 100 }, show, 'house', 25).ok,
    true,
    '25 DA is exactly 25% of a 100 DA purse'
  );

  const first = placeArenaShowLiveBet(campaign, show, 'house', 25);
  assert.equal(first.ok, true, first.message);
  let settled = first.combat;
  let settledCam = first.campaign;
  let guard = 0;
  while (settled.arenaShow && settled.arenaShow.liveBets[0] && !settled.arenaShow.liveBets[0].settled && guard < 200) {
    const step = advanceArenaShow(settledCam, settled, 50);
    settledCam = step.campaign;
    settled = step.combat;
    guard += 1;
  }
  const ticket = settled.arenaShow!.liveBets[0];
  assert.equal(ticket.settled, true, 'a fall settles the ticket');
  assert.equal(
    ticket.payout,
    ticket.won ? Math.round(ticket.amount * ticket.odds) : 0,
    'the winning ticket pays round(amount × locked odds)'
  );
  assert.equal(
    settledCam.dinarii,
    first.campaign.dinarii + (ticket.won ? ticket.payout! : 0),
    'payout is credited once'
  );
  assert.ok(settled.arenaShow!.liveMarket.round >= 1, 'the fall opens the next round');

  const refundable = placeArenaShowLiveBet(campaign, show, 'enemy', 50);
  const refund = refundArenaShowBets(refundable.campaign, refundable.combat);
  assert.equal(refund.refunded, 50, 'an unsettled ticket is refunded once');
  assert.equal(refund.campaign.dinarii, campaign.dinarii, 'the stake comes back to the treasury');
  assert.equal(refund.combat.arenaShow!.liveBets[0].settled, true);
  assert.equal(refund.combat.arenaShow!.liveBets[0].payout, 50);
  assert.equal(refundArenaShowBets(refund.campaign, refund.combat).refunded, 0, 'refund is once-only');
}],
  ['the Wave 14 trade-subject paragraph in the arena guide points at the owner guide', () => {
  const start = DOC.indexOf('**Trade subjects (Wave 14).**');
  assert.ok(start >= 0, 'the Wave 14 trade-subject paragraph exists in the arena guide');
  const lineEnd = DOC.indexOf('\n', start);
  const section = DOC.slice(start, lineEnd < 0 ? undefined : lineEnd);
  for (const calling of ARENA_CALLINGS) {
    assert.ok(section.includes(calling.name), `the paragraph names ${calling.name}`);
  }
  for (const token of [
    'arenaCallingTradeSubjects(campaign, id)',
    'preferredTradeAssetId',
    'arenaCallingOffer(campaign, id, preferredTradeAssetId?)',
    'performArenaCallingTrade(campaign, id, preferredTradeAssetId?)',
    'falls back to the first/default option',
    'arena-calling-trade-subject-<id>',
    'onTradeArenaCalling(offer.id, selectedSubjectId)',
    'no save change',
    'the Wave 15 spectacle selector below completes the pair',
    'docs/arena-callings.md',
    '§II.1',
  ]) {
    assert.ok(section.includes(token), `the Wave 14 paragraph includes ${JSON.stringify(token)}`);
  }
  assert.ok(section.includes('Chemist has no subject'), 'the paragraph records the Chemist exception');
}],
  ['the Wave 15 spectacle-subject paragraph in the arena guide points at the owner guide', () => {
  const start = DOC.indexOf('**Spectacle subjects (Wave 15).**');
  assert.ok(start >= 0, 'the Wave 15 spectacle-subject paragraph exists in the arena guide');
  const lineEnd = DOC.indexOf('\n', start);
  const section = DOC.slice(start, lineEnd < 0 ? undefined : lineEnd);
  for (const calling of ARENA_CALLINGS) {
    assert.ok(section.includes(calling.name), `the paragraph names ${calling.name}`);
  }
  for (const token of [
    'arenaCallingSpectacleSubjects(campaign, id)',
    'preferredSpectacleAssetId',
    'arenaCallingOffer(campaign, id, preferredTradeAssetId?, preferredSpectacleAssetId?)',
    'preview only',
    'trade and spectacle preferences are independent',
    '`genetic tier N · health H`',
    '`combat level N · health H`',
    '`psyche P`',
    '`asylum inmate`',
    '`war captive`',
    '`Unterkind`',
    '`active beast`',
    'launchSpectatorBout(category, calling?, subjectId?)',
    "launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId)",
    "launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId)",
    "launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId)",
    "launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId)",
    "launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id)",
    'never substituting another fighter',
    'stageArenaCalling(id, preferredSpectacleAssetId?)',
    'arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId)',
    'arena-calling-spectacle-subject-<id>',
    'Choose spectacle subject',
    'spectacleChoices',
    'onStageArenaCalling(offer.id, selectedSpectacleId)',
    'no new save field',
    'docs/arena-callings.md',
    '§II.2',
  ]) {
    assert.ok(section.includes(token), `the Wave 15 paragraph includes ${JSON.stringify(token)}`);
  }
}],
  ['the Wave 16-22 office-practica paragraph in the arena guide points at the owner guide', () => {
  const start = DOC.indexOf('**Office practica and the psychology of the sand (Wave 16; rebalanced Waves 18 & 22).**');
  assert.ok(start >= 0, 'the Wave 16-22 office-practica paragraph exists in the arena guide');
  const lineEnd = DOC.indexOf('\n', start);
  const section = DOC.slice(start, lineEnd < 0 ? undefined : lineEnd);
  for (const token of [
    'office-practices',
    'The Offices at Work',
    'Doctrinal Office Practica',
    '`60 DA` + `15 energy`',
    '`geneticTier + 1`, cap `3`',
    '`experimentalStrain`',
    'tier-2+',
    '`20 energy`',
    '`feral`/`serene`/`lucid`',
    '`15 DA`/`5 DA`/`10 DA`',
    '`lastDraught`',
    '`chemistDoses`',
    '`Prisoner.psychState`',
    '`50 + round(intel × 1.1)`',
    'default `20 → 72`, `100 → 160`',
    'no stat bump or health delta is applied',
    'sanitized through `safeStats`',
    'valid in-range stats stay put',
    '`+4` shield',
    '`min(20, max(0, aetherCapacity(campaign) − max(0, finite(energyStockpile))))`',
    '`headroom <= 0`',
    '`The aether grid has no room for another charge.`',
    '`faith +2`',
    '**The Chancery Audit (Wave 18):**',
    '`applySubjectPsychologyToEncounter`',
    '`serene` `+8` shield',
    '`steady` none',
    '`launchSpectatorBout`',
    '`launchOwnFighterBout`',
    '`createCombatEncounter`',
    '**before** `applyArenaCallingBoon`',
    '`ally_bout_<id>`',
    '`slave_<id>`',
    '`ally_<id>`',
    '`pet_<id>`',
    '`rehabilitateInmate`',
    '**The Chancery\'s Purse (Wave 22):**',
    '`CHANCERY_PURSE_DA = 10`',
    '`chanceryChoiceProtocolId(officeId, cycle)`',
    '`PROTOCOLS[office][cycle % 3].id`',
    "unknown office `''`",
    'The Chancery’s Purse: ${protocol.name} was marked on this cycle’s docket. His clerk counts out 10 DA.',
    '`+10 dinarii`',
    '**Legacy gene-vat (Wave 22):**',
    '`Splice Tier 3 is complete — the Office Practica has no further strain to give.`',
    '`Already practised this cycle.`',
    '`{ autonomous: true }`',
    '`No living slave below Splice Tier 3 to refine.`',
    '`office-crest-<id>`',
    '`office-chancery-crest`',
    '`world3d-office-dossier-crest`',
    '`OFFICE_CRESTS` / `OFFICE_CHANCERY_CREST`',
    '97-plate gallery stays 97',
    '`officeAnimations`',
    '`holoRate`',
    '`reducedMotion` at 20% amplitude',
    'optional `officePractices` save field',
    'docs/office-practica.md',
  ]) {
    assert.ok(section.includes(token), `the Wave 16-18 paragraph includes ${JSON.stringify(token)}`);
  }
}],
  ['the Wave 26 fine-print paragraph in the arena guide matches the office and calling changes', () => {
  const start = DOC.indexOf('**Wave 26 — Fine Print & Favour on the sand.**');
  assert.ok(start >= 0, 'the Wave 26 fine-print paragraph exists in the arena guide');
  const lineEnd = DOC.indexOf('\n', start);
  const section = DOC.slice(start, lineEnd < 0 ? undefined : lineEnd);
  for (const token of [
    '`arenaFavorPrizeMultiplier`',
    '25-point tiers',
    '`0–24`',
    '`25` → `+5%`',
    '`200` → `+40%`',
    '`−100` → `−20%`',
    '`NaN` → `×1`',
    '**only to the winning purse, before `Math.round`**',
    '`The Imperator’s favour lifts the purse by ${|tier| × 5}%.`',
    '`The Imperator’s favour dims the purse by ${|tier| × 5}%.`',
    '`message` and `markusBriefing`',
    '`Race won.`',
    '`imperatorArenaFavor +2`',
    '`office-executioner-preview`',
    '`Sentence preview · Rooster Farce on {name}: +{roosterFarcePurse(intel)} DA (intel {intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics`',
    '`roosterFarcePurse(intel)`',
    '`50 + Math.round(clamp(round(finite(intel, 20)), 0, 100) * 1.1)`',
    '`intel?: number`',
    '`Health H · <psych label> · Dose N/2`',
    '`War captive · <psych label>`',
    '`psyche P · <psych-state label>`',
    '`psychStateLabel(stateOf(campaign, p.id))`',
    '`slave_asylum_<id>`',
    'effective state',
    '`psyche 70 · Steady — no arena effect`',
    '**Libitinarius** keeps bare `psyche P`',
    'docs/office-practica.md',
    '§XIV',
    'docs/arena-callings.md',
    '§II.2',
  ]) {
    assert.ok(section.includes(token), `the Wave 26 fine-print paragraph includes ${JSON.stringify(token)}`);
  }
  const panel = readFileSync(join(process.cwd(), 'src/components/OfficePracticesPanel.tsx'), 'utf8');
  assert.ok(panel.includes('data-testid="office-executioner-preview"'));
  assert.ok(panel.includes('roosterFarcePurse(selectedSubject.intel)'));
  assert.ok(panel.includes('(intel {selectedSubject.intel}) · Public Example +4 dominance · Quiet Mercy +4 ethics'));
  const engine = readFileSync(join(process.cwd(), 'src/game/officePractices.ts'), 'utf8');
  assert.ok(engine.includes('export function roosterFarcePurse(intel: number): number {'));
  const callings = readFileSync(join(process.cwd(), 'src/game/arenaCallings.ts'), 'utf8');
  assert.ok(callings.includes("import { psychStateLabel, stateOf } from './officePractices';"));
  assert.ok(
    callings.includes(
      'detail: `psyche ${finiteNonNegative(p.psyche)} · ${psychStateLabel(stateOf(campaign, p.id))}`,'
    )
  );
  assert.equal(callings.includes('psychStateLabel(p.psychState)'), false, 'the selector reads the effective state');
  assert.ok(
    engine.includes('export function stateOf(campaign: CampaignState, id: string): PsychState {'),
    'officePractices exports stateOf for the selector'
  );
  assert.ok(callings.includes('detail: `psyche ${finiteNonNegative(p.psyche)}`,'));
}],
  ['the Wave 29 Asylum on the Sand paragraph in the arena guide matches the Ludi Asyli preview', () => {
  const start = DOC.indexOf('**Wave 29 — Asylum on the Sand.**');
  assert.ok(start >= 0, 'the Wave 29 Asylum on the Sand paragraph exists in the arena guide');
  const lineEnd = DOC.indexOf('\n', start);
  const section = DOC.slice(start, lineEnd < 0 ? undefined : lineEnd);
  for (const token of [
    '`data-testid="office-psych-arena-preview"`',
    '`previewPsychArenaStats(state, base)`',
    '`LUDI_ASYLI_FIGHTER_BASE = { hp: 34, attack: 9, shield: 0 }`',
    '`Steady 34 HP · 9 ATK · 0 SHD`',
    '`Serene 34 HP · 9 ATK · 8 SHD`',
    '`Devout 39 HP · 8 ATK · 4 SHD`',
    '`Feral 31 HP · 11 ATK · 0 SHD`',
    '`Lucid 34 HP · 10 ATK · 4 SHD`',
    '`applySubjectPsychologyToEncounter`',
    '`ally_bout_<id>`',
    '`stateOf(campaign, selectedSubject.id)`',
    '`data-testid="inmate-psych-state-<id>"`',
    '`data-psych-state={psychState}`',
    '`slave_asylum_<id>`',
    '`docs/office-practica.md`',
    '§XV',
    'docs/family-relationships.md',
    '§VIII',
  ]) {
    assert.ok(section.includes(token), `the Wave 29 arena paragraph includes ${JSON.stringify(token)}`);
  }
  // The base the guide quotes is the one the generated ludi_asyli bout fields.
  assert.deepEqual(LUDI_ASYLI_FIGHTER_BASE, { hp: 34, attack: 9, shield: 0 });
  const campaign = createInitialCampaign(PROFILE);
  const encounter = createCombatEncounter(campaign.nations[0], 'gladiator_games', campaign, {
    spectator: true,
    spectatorBout: {
      category: 'ludi_asyli',
      fighter: { kind: 'asylum', id: 'w29', name: 'Mad Livia' },
    },
  });
  const fielded = encounter.units.find((unit) => unit.id === 'ally_bout_w29');
  assert.ok(fielded, 'the asylum inmate is fielded as ally_bout_<id>');
  assert.equal(fielded!.hp, LUDI_ASYLI_FIGHTER_BASE.hp);
  assert.equal(fielded!.maxHp, LUDI_ASYLI_FIGHTER_BASE.hp);
  assert.equal(fielded!.attack, LUDI_ASYLI_FIGHTER_BASE.attack);
  assert.equal(fielded!.shield, 0);
  // The preview and the live helper agree for every state, on the quoted base.
  const expected: Record<string, { maxHp: number; hp: number; attack: number; shield: number }> = {
    steady: { maxHp: 34, hp: 34, attack: 9, shield: 0 },
    serene: { maxHp: 34, hp: 34, attack: 9, shield: 8 },
    devout: { maxHp: 39, hp: 39, attack: 8, shield: 4 },
    feral: { maxHp: 31, hp: 31, attack: 11, shield: 0 },
    lucid: { maxHp: 34, hp: 34, attack: 10, shield: 4 },
  };
  for (const state of ['steady', 'serene', 'devout', 'feral', 'lucid'] as const) {
    assert.deepEqual(
      previewPsychArenaStats(state, LUDI_ASYLI_FIGHTER_BASE),
      expected[state],
      `${state}: preview statline`
    );
    const input = {
      units: [{ id: 'ally_bout_w29', faction: 'player', hp: 34, maxHp: 34, attack: 9, shield: 0 }],
    } as unknown as CombatState;
    const withState = {
      ...campaign,
      asylumInmates: [{ id: 'w29', psychState: state }],
    } as unknown as CampaignState;
    const unit = applySubjectPsychologyToEncounter(input, withState, 'w29').units[0];
    assert.deepEqual(
      { maxHp: unit.maxHp, hp: unit.hp, attack: unit.attack, shield: unit.shield },
      expected[state],
      `${state}: live application equals the preview`
    );
  }
}],
  ['the Wave 38 Before the Dose paragraph in the arena guide matches the Chemist/Eugenicist previews', () => {
  const start = DOC.indexOf('**Before the Dose — Chemist & Eugenicist outcome previews (Wave 38).**');
  assert.ok(start >= 0, 'the Wave 38 Before the Dose paragraph exists in the arena guide');
  const lineEnd = DOC.indexOf('\n', start);
  const section = DOC.slice(start, lineEnd < 0 ? undefined : lineEnd);
  for (const token of [
    '`previewChemistOutcome(subject, protocolId)`',
    '`previewEugenicistOutcome(subject, protocolId)`',
    '`CHEMIST_EFFECTS`',
    '`EUGENICIST_EFFECTS`',
    '`office-chemist-outcome-preview`',
    '`Chemist outcome preview · Dose N/2`',
    '`office-eugenicist-outcome-preview`',
    '`Eugenicist outcome preview`',
    '`stats fixed · only the condition shifts`',
    '`tierBefore`',
    '`tierAfter`',
    '`office-subject-ledger-<office>`',
    '`hidden={!open}`',
    '`docs/office-practica.md`',
    '§XVII',
  ]) {
    assert.ok(section.includes(token), `the Wave 38 arena paragraph includes ${JSON.stringify(token)}`);
  }
  // The paragraph's caps and baseline numbers come from the live helpers.
  const baseline = { might: 5, agility: 5, intellect: 5, charisma: 5, cunning: 5, resilience: 5 };
  const fury = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 0 }, 'fury');
  assert.ok(fury);
  assert.equal(fury.nextState, 'feral');
  assert.equal(fury.healthAfter, 74);
  const capped = previewChemistOutcome({ stats: baseline, health: 80, chemistDoses: 2 }, 'fury');
  assert.ok(capped);
  assert.equal(capped.capped, true);
  assert.deepEqual(capped.statChanges, []);
  const legion = previewEugenicistOutcome({ stats: baseline, health: 80, geneticTier: 0 }, 'legion');
  assert.ok(legion);
  assert.equal(legion.nextState, 'steady');
  assert.equal(legion.healthAfter, 70);
  assert.equal(legion.tierAfter, 1);
}],
];


function raceCampaign(): { campaign: CampaignState; playerKey: string } {
  const campaign = { ...createInitialCampaign(PROFILE), dinarii: 10000 };
  const entrant = listRaceEntrants(campaign)[0];
  assert.ok(entrant, 'fixture: the initial household can field a racer');
  return { campaign, playerKey: entrant.key };
}












/** Numbers appearing in a markdown table cell, in order (`0.72`, `900`, `137`). */
function numberTokens(cell: string): number[] {
  return (cell.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}










test('arenaDocParity.test.ts — 22 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'arenaDocParity.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
