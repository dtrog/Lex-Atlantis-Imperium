// @consolidated-by scripts/consolidate-tests.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CURSUS_BOND_DA,
  CURSUS_FINAL_AWARDS,
  CURSUS_HILARITY_BANDS,
  CURSUS_HILARITY_BASE,
  CURSUS_HAZARD_HILARITY,
  CURSUS_MOMENTUM_TIERS,
  CURSUS_POINTS,
  CURSUS_RIVALS,
  CURSUS_ROUNDS,
  RACE_CONDITION_SEQUENCE,
  cursusActCategory,
  cursusConditionCard,
  cursusCrowdReaction,
  cursusHilarityAct,
  cursusHilarityBand,
  cursusHilarityDividend,
  cursusHilarityFinal,
  cursusIdleChampionship,
  cursusMomentumStart,
  cursusMomentumTier,
  cursusOverdoseHilarityBonus,
  cursusPlacementSwing,
  cursusPointsForPlace,
  cursusPostRaceBeat,
  cursusRivalEntrant,
  cursusRivalsForSeries,
  cursusRoundDef,
  cursusSoftnessBoos,
  cursusStandingPoints,
  cursusThroneLedger,
  cursusRoundLedger,
  normalizeCursusChampionship,
  rankCursusStandings,
} from './cursusChampionship';
import type { CursusChampionship, CursusStanding, RaceHazardKind, RaceInterventionKind } from './types';

const act = (kind: RaceInterventionKind, opts: { prior?: RaceInterventionKind[]; hazardKind?: RaceHazardKind; priorSameHazard?: number; streak?: number; condition?: 'clear' | 'mud' | 'heat' | 'night' } = {}) =>
  cursusHilarityAct({
    kind,
    hazardKind: opts.hazardKind,
    priorKinds: opts.prior ?? [],
    priorSameHazard: opts.priorSameHazard ?? 0,
    houseStreak: opts.streak ?? 0,
    condition: opts.condition ?? 'clear',
  });

const CASES: Array<[caseName: string, run: () => void | Promise<void>]> = [
  ['cursus constants match the Championship tables', () => {
  assert.deepEqual([...CURSUS_POINTS], [10, 6, 4, 2, 1]);
  assert.equal(CURSUS_BOND_DA, 120);
  assert.deepEqual([...CURSUS_FINAL_AWARDS], [500, 200, 75]);
  assert.deepEqual(RACE_CONDITION_SEQUENCE, ['clear', 'mud', 'heat', 'night']);
  assert.deepEqual(CURSUS_ROUNDS.map((r) => r.name), ['The Trial', 'The Ordeal', 'The Crown']);
  assert.equal(CURSUS_ROUNDS[0].title, 'Cursus Championship — Round 1 of 3: The Trial');
  assert.deepEqual(CURSUS_ROUNDS[0].placementPurse, [60, 30, 15, 0, 0]);
  assert.deepEqual(CURSUS_ROUNDS[1].placementPurse, [90, 45, 20, 0, 0]);
  assert.deepEqual(CURSUS_ROUNDS[2].placementPurse, [150, 80, 40, 15, 0]);
  assert.equal(cursusRoundDef(2).name, 'The Ordeal');
  assert.equal(CURSUS_RIVALS.length, 12);
  assert.equal(new Set(CURSUS_RIVALS.map((r) => r.key)).size, 12);
  assert.equal(CURSUS_HILARITY_BASE.decapitate, 14);
  assert.equal(CURSUS_HILARITY_BASE.familicide, 20);
  assert.equal(CURSUS_HILARITY_BASE.humiliate, 8);
  assert.equal(CURSUS_HILARITY_BASE.aid, -3);
  assert.equal(CURSUS_HILARITY_BASE.motivate, -2);
  assert.equal(CURSUS_HAZARD_HILARITY.cannibals, 12);
  assert.equal(CURSUS_HAZARD_HILARITY.angry_spouse, 10);
}],
  ['points helpers handle places and out-of-range slots', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(cursusPointsForPlace), [10, 6, 4, 2, 1]);
  assert.equal(cursusPointsForPlace(0), 0);
  assert.equal(cursusPointsForPlace(6), 0);
  assert.equal(cursusPointsForPlace(-1), 0);
  assert.equal(cursusPointsForPlace(NaN), 0);
  assert.equal(cursusStandingPoints([1, 0, 3]), 14);
  assert.equal(cursusStandingPoints([10, 2, 2]), 12);
  assert.equal(cursusStandingPoints([0, 0, 0]), 0);
}],
  ['standings rank by points, round wins, best finish, countback and key', () => {
  const row = (key: string, finishes: number[], house = false): CursusStanding => ({ key, name: key.toUpperCase(), house, finishes });
  const rankedA = rankCursusStandings([row('b', [1, 5, 0]), row('a', [2, 2, 0])]);
  assert.deepEqual(rankedA.map((r) => r.key), ['a', 'b']);
  assert.equal(rankedA[0].points, 12);
  assert.equal(rankedA[0].rank, 1);
  assert.equal(rankedA[1].points, 11);

  const rankedC = rankCursusStandings([row('d', [2, 2, 0]), row('c', [1, 4, 0])]);
  assert.deepEqual(rankedC.map((r) => r.key), ['c', 'd']);
  assert.equal(rankedC[0].roundWins, 1);
  assert.equal(rankedC[1].roundWins, 0);

  const rankedE = rankCursusStandings([row('f', [2, 2, 0]), row('e', [2, 3, 4])]);
  assert.deepEqual(rankedE.map((r) => r.key), ['e', 'f']);
  assert.equal(rankedE[0].bestFinish, 2);
  assert.equal(rankedE[1].bestFinish, 2);

  const tie = rankCursusStandings([row('z', [3, 3, 0]), row('a', [3, 3, 0])]);
  assert.deepEqual(tie.map((r) => r.key), ['a', 'z']);
  assert.deepEqual(tie.map((r) => r.rank), [1, 2]);

  const input = [row('q', [1, 0, 0]), row('p', [1, 0, 1])];
  const snapshot = JSON.stringify(input);
  rankCursusStandings(input);
  assert.equal(JSON.stringify(input), snapshot, 'input is not mutated');
}],
  ['momentum start, tiers and placement swing', () => {
  assert.equal(cursusMomentumStart(0), 20);
  assert.equal(cursusMomentumStart(1), 22);
  assert.equal(cursusMomentumStart(5), 30);
  assert.equal(cursusMomentumStart(9), 30);
  assert.equal(cursusMomentumStart(NaN), 20);
  assert.equal(cursusMomentumTier(0).id, 'cold');
  assert.equal(cursusMomentumTier(24).id, 'cold');
  assert.deepEqual([cursusMomentumTier(0).speed, cursusMomentumTier(0).comedy], [0, 0]);
  assert.equal(cursusMomentumTier(25).id, 'warming');
  assert.equal(cursusMomentumTier(49).id, 'warming');
  assert.deepEqual([cursusMomentumTier(25).speed, cursusMomentumTier(25).comedy], [1, 1]);
  assert.equal(cursusMomentumTier(50).id, 'roaring');
  assert.equal(cursusMomentumTier(74).id, 'roaring');
  assert.deepEqual([cursusMomentumTier(74).speed, cursusMomentumTier(74).comedy], [2, 2]);
  assert.equal(cursusMomentumTier(75).id, 'frenzied');
  assert.equal(cursusMomentumTier(100).id, 'frenzied');
  assert.deepEqual([cursusMomentumTier(100).speed, cursusMomentumTier(100).comedy], [3, 3]);
  assert.equal(cursusMomentumTier(NaN).id, 'cold');
  assert.equal(CURSUS_MOMENTUM_TIERS.length, 4);
  assert.equal(cursusPlacementSwing(1), 10);
  assert.equal(cursusPlacementSwing(2), 5);
  assert.equal(cursusPlacementSwing(3), 2);
  assert.equal(cursusPlacementSwing(4), -4);
  assert.equal(cursusPlacementSwing(5), -8);
  assert.equal(cursusPlacementSwing(0), -8);
}],
  ['condition card and rival draw follow the series schedule', () => {
  assert.deepEqual(cursusConditionCard(1, 0), ['mud', 'heat', 'night']);
  assert.deepEqual(cursusConditionCard(1, 1), ['heat', 'night', 'clear']);
  assert.deepEqual(cursusConditionCard(2, 1), ['night', 'clear', 'mud']);
  for (let s = 0; s < 8; s += 1) {
    for (let c = 0; c < 4; c += 1) {
      const card = cursusConditionCard(s, c);
      assert.equal(card.length, 3);
      assert.equal(new Set(card).size, 3);
    }
  }
  const s1 = cursusRivalsForSeries(1);
  assert.deepEqual(
    s1.activeRivalKeys.map((k) => k.replace('rival:cursus_', '')),
    ['numidian_storm', 'vat_born_bicorn', 'patricians_tears', 'debt_bound_dancer']
  );
  assert.equal(s1.reserveKeys.length, 8);
  assert.equal(s1.reserveKeys[7], 'rival:cursus_unclaimed_urchin');
  const s2 = cursusRivalsForSeries(2);
  assert.ok(s2.activeRivalKeys[0].includes('bronze_bucephalus'));
  const all = [...s1.activeRivalKeys, ...s1.reserveKeys];
  assert.equal(new Set(all).size, 12);
  assert.equal(new Set([...s2.activeRivalKeys, ...s2.reserveKeys]).size, 12);
  assert.deepEqual(cursusRivalsForSeries(4).activeRivalKeys, s1.activeRivalKeys);
}],
  ['rival entrants have the profile stats, tags and colours', () => {
  const storm = cursusRivalEntrant('rival:cursus_numidian_storm');
  assert.ok(storm);
  assert.equal(storm!.name, 'Numidian Storm');
  assert.equal(storm!.kind, 'beast');
  assert.equal(storm!.model, 'beast');
  assert.equal(storm!.speed, 64);
  assert.equal(storm!.stamina, 56);
  assert.equal(storm!.comedy, 8);
  assert.equal(storm!.fatness, 12);
  assert.equal(storm!.hunger, 18);
  assert.equal(storm!.alive, true);
  assert.equal(storm!.humiliation, 0);
  assert.equal(storm!.doses, 0);
  assert.equal(storm!.withdrawal, 0);
  assert.deepEqual(storm!.spectacleTags.slice(0, 3), ['beast', 'rival', 'cursus']);
  assert.deepEqual(storm!.colors, { furColor: 0xc9a15a, bardingColor: 0x6b1f24, eyeColor: 0xffb347 });
  assert.equal(storm!.entrantNote, 'A desert champion bought at a price no honest man pays.');
  const tears = cursusRivalEntrant('rival:cursus_patricians_tears');
  assert.equal(tears!.model, 'humanoid');
  assert.ok(tears!.spectacleTags.includes('fearful'));
  const horror = cursusRivalEntrant('rival:cursus_twin_fanged_horror');
  assert.equal(horror!.model, 'beast');
  assert.ok(horror!.spectacleTags.includes('monstrous'));
  assert.equal(cursusRivalEntrant('rival:cursus_nobody'), null);
}],
  ['cursusHilarityAct reproduces every worked value', () => {
  assert.equal(act('humiliate'), 8);
  assert.equal(act('humiliate', { prior: ['humiliate'] }), 4);
  assert.equal(act('beat', { prior: ['humiliate'] }), 7);
  assert.equal(act('decapitate', { prior: ['humiliate', 'enter_track'] }), 17);
  assert.equal(act('decapitate', { streak: 3 }), 18);
  assert.equal(act('humiliate', { condition: 'mud' }), 10);
  assert.equal(act('decapitate', { condition: 'heat' }), 18);
  assert.equal(act('decapitate', { condition: 'night' }), 14);
  assert.equal(act('dose_alcohol', { condition: 'night' }), 8);
  assert.equal(act('sabotage_alcohol', { prior: ['humiliate', 'humiliate'], condition: 'night' }), 9);
  assert.equal(act('unleash_beast', { hazardKind: 'cannibals', condition: 'heat' }), 15);
  assert.equal(act('aid', { streak: 6, condition: 'night' }), -3);
  assert.equal(act('aid'), -3);
  assert.equal(act('dose_nectar', { condition: 'night' }), 8);
  assert.equal(act('dose_dust'), 1);
  assert.equal(act('unleash_beast', { hazardKind: 'ravens' }), 8);
  assert.equal(act('unleash_beast', { hazardKind: 'angry_spouse' }), 10);
  assert.equal(act('humiliate', { prior: ['humiliate', 'dose_alcohol'] }), 4);
  assert.equal(act('sabotage_comfort', { prior: ['humiliate', 'humiliate'], condition: 'night' }), 9);
  assert.equal(act('humiliate', { streak: 6 }), 13);
  assert.equal(act('humiliate', { streak: 7 }), 13);
  assert.equal(act('dose_alcohol', { condition: 'night', prior: ['dose_alcohol'] }), 4);
  assert.equal(act('sabotage_comfort', { condition: 'night', prior: ['sabotage_comfort'] }), 5);
  assert.equal(act('humiliate', { condition: 'heat' }), 8);
  assert.equal(cursusActCategory('aid'), 'mercy');
  assert.equal(cursusActCategory('dose_soma'), 'scheme');
  assert.equal(cursusActCategory('humiliate'), 'applause');
}],
  ['hilarity final and dividend helpers', () => {
  assert.equal(cursusHilarityFinal(90, 60, 60), 93);
  assert.equal(cursusHilarityFinal(100, 60, 60), 100);
  assert.equal(cursusHilarityFinal(0, 30, 60), 2);
  assert.equal(cursusHilarityFinal(NaN, NaN, NaN), 0);
  assert.equal(cursusHilarityDividend(100), 30);
  assert.equal(cursusHilarityDividend(5), 2);
  assert.equal(cursusHilarityDividend(0), 0);
  assert.equal(cursusHilarityDividend(NaN), 0);
}],
  ['normalizeCursusChampionship validates, clamps and is idempotent', () => {
  assert.equal(normalizeCursusChampionship('garbage'), undefined);
  assert.equal(normalizeCursusChampionship(42), undefined);
  assert.equal(normalizeCursusChampionship([]), undefined);
  assert.equal(normalizeCursusChampionship({ phase: 'nonsense' }), undefined);
  assert.deepEqual(normalizeCursusChampionship({ phase: 'idle' }), cursusIdleChampionship());
  assert.deepEqual(normalizeCursusChampionship(cursusIdleChampionship()), cursusIdleChampionship());

  const s1 = cursusRivalsForSeries(1);
  const valid: CursusChampionship = {
    phase: 'active',
    series: 2,
    round: 2,
    championKey: 'beast:beast_molossian_hound',
    championName: 'Brutus',
    activeRivalKeys: [...s1.activeRivalKeys],
    reserveKeys: [...s1.reserveKeys],
    conditions: ['clear', 'mud', 'night'],
    standings: [
      { key: 'beast:beast_molossian_hound', name: 'Brutus', house: true, finishes: [1, 0, 0] },
      { key: s1.activeRivalKeys[0], name: 'Numidian Storm', house: false, finishes: [2, 3, 0] },
    ],
    momentum: 55,
    houseTitles: 1,
    honours: [
      { series: 1, cycle: 2, championKey: 'beast:beast_molossian_hound', championName: 'Brutus', house: true, points: 30, momentum: 40 },
    ],
    lastResult: {
      kind: 'round',
      series: 2,
      round: 1,
      cycle: 3,
      raceId: 'race_3',
      condition: 'clear',
      housePlace: 1,
      pointsAwarded: 10,
      placementPurse: 60,
      hilarity: 42,
      dividend: 13,
      momentumBefore: 22,
      momentumAfter: 36,
    },
  };
  const once = normalizeCursusChampionship(valid);
  assert.deepEqual(once, valid);
  assert.deepEqual(normalizeCursusChampionship(once), once);

  const idleResult = normalizeCursusChampionship({ phase: 'idle', series: 5, round: 3, momentum: 80, activeRivalKeys: ['rival:cursus_numidian_storm'], conditions: ['mud'], standings: [{ key: 'x', finishes: [1, 1, 1] }] })!;
  assert.equal(idleResult.phase, 'idle');
  assert.equal(idleResult.series, 5);
  assert.equal(idleResult.round, 1);
  assert.equal(idleResult.momentum, 0);
  assert.deepEqual(idleResult.activeRivalKeys, []);
  assert.deepEqual(idleResult.conditions, []);
  assert.deepEqual(idleResult.standings, []);

  const keep = normalizeCursusChampionship({
    phase: 'active',
    series: 3,
    round: 1,
    championKey: 'not-a-racer',
    championName: 'X',
    activeRivalKeys: s1.activeRivalKeys.slice(0, 3),
    reserveKeys: [],
    houseTitles: 2,
    honours: valid.honours,
  })!;
  assert.equal(keep.phase, 'idle');
  assert.equal(keep.houseTitles, 2);
  assert.deepEqual(keep.honours, valid.honours);
  assert.equal(normalizeCursusChampionship({ ...valid, round: 4 })!.phase, 'idle');
  assert.equal(normalizeCursusChampionship({ ...valid, activeRivalKeys: [...s1.activeRivalKeys.slice(0, 3), 'rival:bogus'] })!.phase, 'idle');
  assert.equal(normalizeCursusChampionship({ ...valid, activeRivalKeys: [...s1.activeRivalKeys.slice(0, 3), s1.reserveKeys[0]] })!.phase === 'idle', true);
  // Dedupe of active keys: four distinct keys survive duplicates in the raw list.
  assert.equal(normalizeCursusChampionship({ ...valid, activeRivalKeys: [s1.activeRivalKeys[0], s1.activeRivalKeys[0], ...s1.activeRivalKeys.slice(1)] })!.phase, 'active');

  // Corrupt leading rows never evict valid rows; finishes repaired; >16 capped.
  const validRow = (i: number): CursusStanding => ({ key: 'rival:r' + i, name: 'R' + i, house: false, finishes: [1, 2, 3] });
  const rawStandings: unknown[] = [];
  for (let i = 0; i < 10; i += 1) rawStandings.push(i % 2 === 0 ? 'garbage' : { finishes: [1, 2, 3] });
  for (let i = 0; i < 20; i += 1) rawStandings.push(validRow(i));
  const repaired = normalizeCursusChampionship({ ...valid, standings: rawStandings })!;
  assert.equal(repaired.phase, 'active');
  assert.equal(repaired.standings.length, 16);
  assert.deepEqual(repaired.standings.slice(0, 5).map((s) => s.key), ['rival:r0', 'rival:r1', 'rival:r2', 'rival:r3', 'rival:r4']);
  const repairedRow = normalizeCursusChampionship({
    ...valid,
    standings: [
      { key: 'beast:b', name: 7, finishes: [9, -2, 'x'] },
      { key: '', finishes: [] },
      { key: 'rival:r', house: 'yes', finishes: [1] },
    ],
  })!;
  assert.equal(repairedRow.standings.length, 2);
  assert.equal(repairedRow.standings[0].name, 'beast:b');
  assert.deepEqual(repairedRow.standings[0].finishes, [5, 0, 0]);
  assert.equal(repairedRow.standings[0].house, true);
  assert.deepEqual(repairedRow.standings[1].finishes, [1, 0, 0]);
  assert.equal(repairedRow.standings[1].house, false);

  // Honours: dedupe by series, invalid rows don't consume slots, cap 8, houseTitles raised by house rows.
  const honourRows: unknown[] = [{ series: 'bad' }, { series: 1, cycle: 0, championKey: 'rival:cursus_numidian_storm', championName: 'Storm', house: true, points: 30, momentum: 40 }];
  for (let i = 1; i <= 12; i += 1) {
    honourRows.push({ series: i, cycle: i, championKey: 'beast:b' + i, championName: 'B' + i, house: i % 2 === 1, points: 30, momentum: 50 });
  }
  const withHonours = normalizeCursusChampionship({ ...valid, houseTitles: 0, honours: honourRows })!;
  assert.equal(withHonours.honours.length, 8);
  assert.deepEqual(withHonours.honours.map((h) => h.series), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(new Set(withHonours.honours.map((h) => h.series)).size, 8);
  assert.equal(withHonours.houseTitles, 4);
  const dupHonours = normalizeCursusChampionship({ ...valid, honours: [honourRows[2], honourRows[2], ...honourRows.slice(3, 9)] })!;
  assert.equal(dupHonours.honours.length, 7);
  assert.deepEqual(dupHonours.honours.map((h) => h.series), [1, 2, 3, 4, 5, 6, 7]);

  // Bad conditions fall back to the series card; momentum clamps / NaN fallback.
  const badConds = normalizeCursusChampionship({ ...valid, conditions: ['mud', 'mud', 'clear'] })!;
  assert.deepEqual(badConds.conditions, cursusConditionCard(2, 0));
  assert.equal(normalizeCursusChampionship({ ...valid, momentum: 999 })!.momentum, 100);
  assert.equal(normalizeCursusChampionship({ ...valid, momentum: -5 })!.momentum, 0);
  assert.equal(normalizeCursusChampionship({ ...valid, momentum: NaN, houseTitles: 2 })!.momentum, cursusMomentumStart(2));
  assert.equal(normalizeCursusChampionship({ ...valid, series: 'x', houseTitles: 'y' })!.series, 0);
  assert.equal(normalizeCursusChampionship({ ...valid, lastResult: 'garbage' })!.lastResult, null);
  assert.equal(normalizeCursusChampionship({ ...valid, lastResult: { kind: 'round', series: 0, round: 1, cycle: 0 } })!.lastResult, null);
  assert.equal(normalizeCursusChampionship({ ...valid, lastResult: { kind: 'nope', series: 1, round: 1, cycle: 0 } })!.lastResult, null);
  const finalResult = normalizeCursusChampionship({
    ...valid,
    lastResult: {
      kind: 'final',
      series: 2,
      round: 3,
      cycle: 5,
      hilarity: 150,
      momentumBefore: -3,
      momentumAfter: 400,
      championKey: null,
      championName: null,
      houseChampion: false,
      houseTrophy: false,
      standings: 'garbage',
      seriesAwards: 'garbage',
      seriesAwardTotal: -9,
      junk: 'never copied',
    },
  })!.lastResult!;
  assert.equal(finalResult.kind, 'final');
  assert.equal(finalResult.hilarity, 100);
  assert.equal(finalResult.momentumBefore, 0);
  assert.equal(finalResult.momentumAfter, 100);
  assert.deepEqual(finalResult.standings, []);
  assert.deepEqual(finalResult.seriesAwards, []);
  assert.equal(finalResult.seriesAwardTotal, 0);
  assert.equal((finalResult as unknown as Record<string, unknown>).junk, undefined);
}],
  ['cursusSoftnessBoos scans the boo ledger by mood', () => {
  assert.deepEqual(cursusSoftnessBoos([], 'pragmatic'), { count: 0, penalty: 0, perBoo: 2, threshold: 2, lastWasBoo: false });
  assert.deepEqual(cursusSoftnessBoos([], undefined), { count: 0, penalty: 0, perBoo: 2, threshold: 2, lastWasBoo: false });
  const iv = (kind: RaceInterventionKind) => ({ kind });
  const pragmatic = (kinds: RaceInterventionKind[]) => cursusSoftnessBoos(kinds.map(iv), 'pragmatic');
  assert.equal(pragmatic(['aid']).count, 0);
  assert.equal(pragmatic(['humiliate', 'aid']).count, 0);
  const one = pragmatic(['humiliate', 'humiliate', 'aid']);
  assert.equal(one.count, 1);
  assert.equal(one.penalty, 2);
  assert.equal(one.lastWasBoo, true);
  assert.equal(pragmatic(['humiliate', 'aid', 'aid']).count, 0);
  assert.equal(pragmatic(['humiliate', 'humiliate', 'aid', 'nourish', 'motivate']).count, 1);
  assert.equal(pragmatic(['humiliate', 'dose_soma', 'aid']).count, 0);
  assert.equal(pragmatic(['humiliate', 'humiliate', 'beat', 'aid']).count, 1);
  assert.equal(pragmatic(['humiliate', 'humiliate', 'aid', 'beat', 'aid']).count, 1);
  const five = pragmatic(['humiliate', 'humiliate', 'aid', 'beat', 'beat', 'aid', 'beat', 'beat', 'aid', 'beat', 'beat', 'aid', 'beat', 'beat', 'aid']);
  assert.equal(five.count, 5);
  assert.equal(five.penalty, 6);
  assert.equal(pragmatic(['humiliate', 'humiliate', 'dose_soma', 'aid']).count, 0);

  const sadistic = (kinds: RaceInterventionKind[]) => cursusSoftnessBoos(kinds.map(iv), 'sadistic');
  const s1 = sadistic(['humiliate', 'aid']);
  assert.equal(s1.count, 1);
  assert.equal(s1.penalty, 4);
  assert.equal(s1.threshold, 1);
  assert.equal(s1.perBoo, 4);
  const s2 = sadistic(['humiliate', 'humiliate', 'aid', 'beat', 'aid']);
  assert.equal(s2.count, 2);
  assert.equal(s2.penalty, 8);
  assert.equal(sadistic(['aid']).count, 0);
  assert.equal(sadistic(['humiliate', 'aid', 'beat', 'aid', 'beat', 'aid', 'beat', 'aid']).penalty, 12);

  const benevolent = (kinds: RaceInterventionKind[]) => cursusSoftnessBoos(kinds.map(iv), 'benevolent');
  const b1 = benevolent(['humiliate', 'humiliate', 'aid']);
  assert.equal(b1.count, 1);
  assert.equal(b1.penalty, 0);
  assert.equal(b1.perBoo, 0);

  assert.equal(cursusSoftnessBoos(undefined as unknown as Array<{ kind: RaceInterventionKind }>, 'sadistic').count, 0);
  assert.equal(cursusSoftnessBoos([{ kind: 'bogus' as RaceInterventionKind }, iv('aid'), iv('aid')], 'pragmatic').count, 0);
}],
  ['cursusThroneLedger matches every worked row', () => {
  const led = (mood: 'sadistic' | 'benevolent' | 'pragmatic' | undefined, c: number, m: number, hz: number, h: number, won: boolean) =>
    cursusThroneLedger({ mood, crueltyCount: c, mercyCount: m, hazardBonus: hz, humiliation: h, playerWon: won });
  assert.equal(led('sadistic', 3, 0, 0, 60, true).delta, 75);
  assert.equal(led('sadistic', 0, 2, 0, 40, false).delta, 10);
  assert.equal(led('benevolent', 0, 3, 0, 40, false).delta, 30);
  assert.equal(led('benevolent', 1, 2, 0, 40, true).delta, 5);
  assert.equal(led('benevolent', 2, 0, 20, 0, true).delta, -50);
  assert.equal(led('pragmatic', 4, 2, 10, 80, true).delta, 25);
  assert.equal(led('pragmatic', 4, 2, 10, 80, false).delta, 0);
  assert.equal(led(undefined, 4, 2, 10, 80, true).delta, 25);
  const sad = led('sadistic', 3, 0, 0, 60, true);
  assert.equal(sad.crueltyTerm, 45);
  assert.equal(sad.humiliationTerm, 30);
  assert.equal(sad.hazardTerm, 0);
  assert.equal(sad.mercyTerm, 0);
  assert.equal(led('sadistic', 0, 2, 0, 40, false).mercyTerm, -10);
  assert.equal(led('benevolent', 1, 2, 0, 40, true).crueltyTerm, -15);
  assert.equal(led('benevolent', 1, 2, 0, 40, true).mercyTerm, 20);
  const junk = led('sadistic', NaN, -3, Infinity, NaN, false);
  assert.equal(junk.delta, 0);
  assert.ok(!Number.isNaN(junk.delta));
  assert.ok(typeof led('sadistic', 1, 0, 0, 5, false).line === 'string');
}],
  ['cursusRoundLedger audits acts, hazards and deltas', () => {
  const race = {
    interventions: [
      { kind: 'aid' as RaceInterventionKind, ethicsDelta: 1, suspicionDelta: 0 },
      { kind: 'decapitate' as RaceInterventionKind, ethicsDelta: -15, suspicionDelta: 6 },
      { kind: 'humiliate' as RaceInterventionKind, ethicsDelta: -3, suspicionDelta: 0 },
      { kind: 'unleash_beast' as RaceInterventionKind, ethicsDelta: -8, suspicionDelta: 4 },
    ],
    hazards: [{ kind: 'cannibals' as RaceHazardKind }],
    imperatorMood: 'pragmatic' as const,
  };
  const ledger = cursusRoundLedger(race as never);
  assert.equal(ledger.crueltyCount, 1);
  assert.equal(ledger.mercyCount, 1);
  assert.equal(ledger.schemeCount, 0);
  assert.equal(ledger.booCount, 0);
  assert.equal(ledger.hazardCount, 1);
  assert.equal(ledger.ethicsDelta, -25);
  assert.equal(ledger.suspicionDelta, 10);
  const boo = cursusRoundLedger({
    interventions: [
      { kind: 'humiliate', ethicsDelta: -3, suspicionDelta: 0 },
      { kind: 'humiliate', ethicsDelta: -3, suspicionDelta: 0 },
      { kind: 'aid', ethicsDelta: 1, suspicionDelta: 0 },
    ],
    hazards: [],
    imperatorMood: 'pragmatic',
  } as never);
  assert.equal(boo.booCount, 1);
  const missingHazards = cursusRoundLedger({ interventions: [{ kind: 'dose_soma', ethicsDelta: NaN, suspicionDelta: -1 }] } as never);
  assert.equal(missingHazards.hazardCount, 0);
  assert.equal(missingHazards.schemeCount, 1);
  assert.equal(missingHazards.ethicsDelta, 0);
  assert.equal(missingHazards.suspicionDelta, -1);
}],
  ['cursusHilarityBand returns the four live bands', () => {
  assert.equal(cursusHilarityBand(0).id, 'cold');
  assert.equal(cursusHilarityBand(24).id, 'cold');
  assert.equal(cursusHilarityBand(25).id, 'chuckling');
  assert.equal(cursusHilarityBand(49).id, 'chuckling');
  assert.equal(cursusHilarityBand(50).id, 'roaring');
  assert.equal(cursusHilarityBand(74).id, 'roaring');
  assert.equal(cursusHilarityBand(75).id, 'hysterical');
  assert.equal(cursusHilarityBand(100).id, 'hysterical');
  assert.equal(cursusHilarityBand(-5).id, 'cold');
  assert.equal(cursusHilarityBand(999).id, 'hysterical');
  assert.equal(cursusHilarityBand(NaN).id, 'cold');
  assert.equal(cursusHilarityBand(undefined as unknown as number).id, 'cold');
  assert.deepEqual(cursusHilarityBand(25).index, 1);
  assert.deepEqual(cursusHilarityBand(50).index, 2);
  assert.deepEqual(cursusHilarityBand(75).index, 3);
  assert.equal(CURSUS_HILARITY_BANDS.length, 4);
  assert.deepEqual(CURSUS_HILARITY_BANDS[0], { id: 'cold', min: 0, max: 24 });
}],
  ['cursusCrowdReaction follows the worked six-act sequence and priority order', () => {
  const r = (before: number, after: number, kind: RaceInterventionKind, comedyDelta: number, casualty = false, boo = false) =>
    cursusCrowdReaction({ before, after, kind, comedyDelta, casualty, boo });
  assert.equal(r(0, 8, 'humiliate', 15).kind, 'laugh');
  assert.equal(r(8, 12, 'humiliate', 15).kind, 'laugh');
  assert.equal(r(12, 22, 'enter_track', 10).kind, 'laugh');
  const cheer = r(22, 30, 'beat', 8);
  assert.equal(cheer.kind, 'cheer');
  assert.equal(cheer.tierUp, true);
  assert.equal(cheer.band, 'chuckling');
  assert.ok(cheer.line.includes('Hilarity 30 — Tittering'));
  assert.equal(r(30, 50, 'decapitate', 25, true).kind, 'gasp');
  assert.equal(r(50, 47, 'aid', 0, false, true).kind, 'boo');
  assert.equal(r(0, 0, 'aid', 0, false, false).kind, 'silence');
  assert.equal(r(0, 1, 'dose_soma', 2).kind, 'silence');
  assert.equal(r(20, 25, 'dose_alcohol', 10).kind, 'cheer');
  assert.equal(r(0, 10, 'humiliate', 10, true, true).kind, 'boo');
  assert.equal(r(24, 26, 'beat', 15, true).kind, 'gasp');
  assert.equal(r(24, 26, 'beat', 15).kind, 'cheer');
  assert.equal(r(30, 25, 'aid', 0).kind, 'silence');
  assert.equal(r(0, 8, 'humiliate', NaN).kind, 'silence');
  for (const sample of [[0, 8], [22, 30], [30, 50], [50, 47]] as const) {
    assert.equal(r(sample[0], sample[1], 'humiliate', 5).band, cursusHilarityBand(sample[1]).id);
  }
}],
  ['cursusPostRaceBeat prioritises final, DNF, boo and win beats', () => {
  const base = {
    isChampionship: true,
    isFinal: false,
    houseChampion: false,
    championExists: false,
    series: 1,
    championName: 'Rival',
    championPoints: 24,
    houseName: 'Brutus',
    houseWon: false,
    housePlace: 2,
    finalHilarity: 58,
    booCount: 0,
    booPenalty: 0,
    dividend: 17,
    placementPurse: 30,
  };
  assert.equal(cursusPostRaceBeat({ ...base, isFinal: true, championExists: true, houseChampion: true, houseWon: true, championName: 'Brutus', championPoints: 30, housePlace: 1 }).id, 'final_house_champion');
  const rival = cursusPostRaceBeat({ ...base, isFinal: true, championExists: true, houseChampion: false, championPoints: 24 });
  assert.equal(rival.id, 'final_rival_champion');
  assert.ok(rival.subline.includes('Rival is Cursus Champion, Series 1, with 24 points'));
  assert.equal(cursusPostRaceBeat({ ...base, isFinal: true, championExists: false, housePlace: 0 }).id, 'final_no_contest');
  assert.equal(cursusPostRaceBeat({ ...base, housePlace: 0, houseDnfCause: 'overdose' }).id, 'house_dnf_overdose');
  assert.equal(cursusPostRaceBeat({ ...base, housePlace: 0 }).id, 'house_dnf');
  assert.equal(cursusPostRaceBeat({ ...base, houseWon: true, housePlace: 1, booCount: 1, booPenalty: 2, finalHilarity: 80 }).id, 'house_win_with_boo');
  assert.equal(cursusPostRaceBeat({ ...base, houseWon: true, housePlace: 1, finalHilarity: 80 }).id, 'house_win_hysterical');
  assert.equal(cursusPostRaceBeat({ ...base, houseWon: true, housePlace: 1, finalHilarity: 60 }).id, 'house_win');
  const placed = cursusPostRaceBeat(base);
  assert.equal(placed.id, 'house_placed');
  assert.ok(placed.subline.includes('Brutus places 2nd. Hilarity 58; dividend +17 DA.'));
  assert.equal(cursusPostRaceBeat({ ...base, isChampionship: false, houseWon: true, housePlace: 1 }).id, 'open_race');
  assert.equal(cursusPostRaceBeat({ ...base, isFinal: true, championExists: true, houseChampion: true }).id, 'final_house_champion');
  const junk = cursusPostRaceBeat({ ...base, series: NaN, championPoints: NaN, finalHilarity: NaN, booCount: NaN, booPenalty: NaN, dividend: NaN, placementPurse: NaN, housePlace: 2, championName: undefined as unknown as string, houseName: undefined as unknown as string });
  assert.ok(!junk.subline.includes('NaN'));
  assert.equal(cursusOverdoseHilarityBonus(false, false), 0);
  assert.equal(cursusOverdoseHilarityBonus(true, false), 6);
  assert.equal(cursusOverdoseHilarityBonus(true, true), 12);
  assert.equal(cursusOverdoseHilarityBonus(false, true), 0);
}],
];









// ---------------------------------------------------------------------------
// 43a — cruelty, vice and mercy pure helpers
// ---------------------------------------------------------------------------







test('cursusChampionship.test.ts — 15 cases', async () => {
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
    failures.length + " of " + CASES.length + " case(s) failed in " + 'cursusChampionship.test.ts' + ":\n" + lines.join("\n"),
    { cause: failures.map(({ error }) => error) },
  );
});
