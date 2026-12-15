/**
 * The Ludi Cursus Championship Series — pure rules, tables and normalisers.
 *
 * Wave 40. This module imports only types from ./types (no engine imports, no
 * React, no clocks, no RNG): every value is derived from its arguments, so the
 * championship is deterministic and previewable.
 */
import type {
  CursusChampionship,
  CursusHonour,
  CursusRankedStanding,
  CursusRoundNumber,
  CursusRoundResult,
  CursusStanding,
  RaceCareer,
  RaceConditionId,
  RaceEntrant,
  RaceEntrantKind,
  RaceEvent,
  RaceHazardKind,
  RaceIntervention,
  RaceInterventionKind,
} from './types';

const finite = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const intIn = (value: unknown, min: number, max: number, fallback = 0): number => {
  const n = finite(value, NaN);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The four track conditions in the order the open-race cycle walks them. */
export const RACE_CONDITION_SEQUENCE: RaceConditionId[] = ['clear', 'mud', 'heat', 'night'];

export const CURSUS_POINTS: readonly number[] = [10, 6, 4, 2, 1];
export const CURSUS_BOND_DA = 120;
export const CURSUS_HILARITY_CAP = 100;
export const CURSUS_HILARITY_DIVIDEND_RATE = 0.3;
export const CURSUS_MOMENTUM_START = 20;
export const CURSUS_TROPHY_MOMENTUM = 2;
export const CURSUS_TROPHY_MOMENTUM_CAP = 10;
export const CURSUS_TROPHY_COUNT_CAP = 5;
export const CURSUS_HONOUR_CAP = 8;
export const CURSUS_STANDING_CAP = 16;
export const CURSUS_FINAL_AWARDS: readonly number[] = [500, 200, 75];

export interface CursusRoundDef {
  round: CursusRoundNumber;
  id: '1' | '2' | '3';
  name: string;
  title: string;
  /** Placement purses for 1st..5th (index 0..4). DNF pays 0. */
  placementPurse: number[];
}

export const CURSUS_ROUNDS: readonly CursusRoundDef[] = [
  {
    round: 1,
    id: '1',
    name: 'The Trial',
    title: 'Cursus Championship — Round 1 of 3: The Trial',
    placementPurse: [60, 30, 15, 0, 0],
  },
  {
    round: 2,
    id: '2',
    name: 'The Ordeal',
    title: 'Cursus Championship — Round 2 of 3: The Ordeal',
    placementPurse: [90, 45, 20, 0, 0],
  },
  {
    round: 3,
    id: '3',
    name: 'The Crown',
    title: 'Cursus Championship — Round 3 of 3: The Crown',
    placementPurse: [150, 80, 40, 15, 0],
  },
];

export interface CursusRivalDef {
  slug: string;
  key: string;
  name: string;
  kind: RaceEntrantKind;
  speed: number;
  stamina: number;
  comedy: number;
  fatness: number;
  hunger: number;
  extraTags: string[];
  blurb: string;
  colors: { furColor: number; bardingColor: number; eyeColor: number };
}

const RIVAL_ROWS: Array<Omit<CursusRivalDef, 'key'>> = [
  {
    slug: 'numidian_storm', name: 'Numidian Storm', kind: 'beast', speed: 64, stamina: 56, comedy: 8, fatness: 12, hunger: 18,
    extraTags: [], blurb: 'A desert champion bought at a price no honest man pays.',
    colors: { furColor: 0xc9a15a, bardingColor: 0x6b1f24, eyeColor: 0xffb347 },
  },
  {
    slug: 'vat_born_bicorn', name: 'The Vat-Born Bicorn', kind: 'hybrid', speed: 58, stamina: 72, comedy: 24, fatness: 22, hunger: 15,
    extraTags: ['spliced'], blurb: 'Two hearts, one horn, no dignity.',
    colors: { furColor: 0x6d8f7a, bardingColor: 0x2f4a3c, eyeColor: 0x9dff6e },
  },
  {
    slug: 'patricians_tears', name: "The Patrician's Tears", kind: 'child', speed: 54, stamina: 48, comedy: 30, fatness: 14, hunger: 10,
    extraTags: ['fearful'], blurb: "A rival house's least favourite child, weeping for the crowd.",
    colors: { furColor: 0xe0b48c, bardingColor: 0x6a4c93, eyeColor: 0x8fd3ff },
  },
  {
    slug: 'debt_bound_dancer', name: 'The Debt-Bound Dancer', kind: 'slave', speed: 58, stamina: 56, comedy: 24, fatness: 46, hunger: 24,
    extraTags: [], blurb: 'Heavy with debt and banquet scraps; the mud loves them.',
    colors: { furColor: 0x9a6b4f, bardingColor: 0xb8862f, eyeColor: 0xd9d2c5 },
  },
  {
    slug: 'bronze_bucephalus', name: 'Bronze Bucephalus', kind: 'beast', speed: 66, stamina: 50, comedy: 6, fatness: 10, hunger: 20,
    extraTags: [], blurb: 'Gilded hooves and a temper that burns out fast.',
    colors: { furColor: 0xb87333, bardingColor: 0x3b2a1a, eyeColor: 0xffd36e },
  },
  {
    slug: 'gilded_wretch', name: 'The Gilded Wretch', kind: 'slave', speed: 52, stamina: 62, comedy: 28, fatness: 58, hunger: 12,
    extraTags: [], blurb: "Overfed, overdressed, over here for the mob's amusement.",
    colors: { furColor: 0xd8b37a, bardingColor: 0xd4af37, eyeColor: 0xfff1a8 },
  },
  {
    slug: 'consuls_shame', name: "The Consul's Shame", kind: 'child', speed: 54, stamina: 46, comedy: 32, fatness: 18, hunger: 14,
    extraTags: ['fearful'], blurb: 'A disgraced house runs its own blood for a chance at the laurel.',
    colors: { furColor: 0xe6c1a0, bardingColor: 0x8c2f36, eyeColor: 0x9ecfff },
  },
  {
    slug: 'spliced_senator', name: 'The Spliced Senator', kind: 'hybrid', speed: 56, stamina: 68, comedy: 20, fatness: 26, hunger: 22,
    extraTags: ['spliced'], blurb: 'Votes for itself; gallops on a committee of legs.',
    colors: { furColor: 0x8f7fae, bardingColor: 0x3a2c5a, eyeColor: 0xc8ff7a },
  },
  {
    slug: 'red_sands_courser', name: 'Red Sands Courser', kind: 'beast', speed: 62, stamina: 58, comedy: 12, fatness: 16, hunger: 28,
    extraTags: [], blurb: 'A half-starved racer that sprints on spite.',
    colors: { furColor: 0xa14a2a, bardingColor: 0xd4a44a, eyeColor: 0xff6b3d },
  },
  {
    slug: 'twin_fanged_horror', name: 'Twin-Fanged Horror', kind: 'hybrid', speed: 60, stamina: 64, comedy: 26, fatness: 20, hunger: 30,
    extraTags: ['monstrous'], blurb: "The Colosseum's rejected darling, all fang and farce.",
    colors: { furColor: 0x4f6b5a, bardingColor: 0x7a1f2b, eyeColor: 0xff3a24 },
  },
  {
    slug: 'starving_auditor', name: 'The Starving Auditor', kind: 'slave', speed: 56, stamina: 46, comedy: 18, fatness: 6, hunger: 60,
    extraTags: [], blurb: 'Has not eaten since the last audit; runs early, collapses late.',
    colors: { furColor: 0xbfa58f, bardingColor: 0x4b4b55, eyeColor: 0xd0e0ff },
  },
  {
    slug: 'unclaimed_urchin', name: 'The Unclaimed Urchin', kind: 'child', speed: 50, stamina: 54, comedy: 26, fatness: 12, hunger: 20,
    extraTags: [], blurb: "Nobody's heir; everybody's underdog.",
    colors: { furColor: 0xd1a37a, bardingColor: 0x2e6f73, eyeColor: 0xb3ffe6 },
  },
];

export const CURSUS_RIVALS: readonly CursusRivalDef[] = RIVAL_ROWS.map((row) => ({
  ...row,
  key: 'rival:cursus_' + row.slug,
  colors: { ...row.colors },
  extraTags: [...row.extraTags],
}));

/** Live-action base Hilarity for every intervention kind (43 §3.2). */
export const CURSUS_HILARITY_BASE: Record<RaceInterventionKind, number> = {
  decapitate: 14,
  familicide: 20,
  humiliate: 8,
  enter_track: 8,
  beat: 6,
  unleash_beast: 4,
  dose_alcohol: 5,
  dose_nectar: 5,
  dose_soma: 1,
  dose_dust: 1,
  sabotage_alcohol: 6,
  sabotage_comfort: 6,
  sabotage_chemical: 4,
  aid: -3,
  nourish: -3,
  motivate: -2,
};

/** Base Hilarity for each hazard kind (passed as kind 'unleash_beast' + hazardKind). */
export const CURSUS_HAZARD_HILARITY: Record<RaceHazardKind, number> = {
  hellhound: 4,
  mauling_beast: 8,
  breeding_beast: 12,
  angry_spouse: 10,
  ravens: 8,
  cannibals: 12,
};

const MERCY_KINDS = new Set<string>(['aid', 'nourish', 'motivate']);
const APPLAUSE_KINDS = new Set<string>(['decapitate', 'familicide', 'humiliate', 'enter_track', 'beat', 'unleash_beast']);
const SCHEME_KINDS = new Set<string>([
  'dose_alcohol',
  'dose_nectar',
  'dose_soma',
  'dose_dust',
  'sabotage_chemical',
  'sabotage_alcohol',
  'sabotage_comfort',
]);

export type CursusActCategory = 'applause' | 'scheme' | 'mercy';

export function cursusActCategory(kind: RaceInterventionKind): CursusActCategory {
  const k = String(kind);
  if (MERCY_KINDS.has(k)) return 'mercy';
  if (SCHEME_KINDS.has(k) || k.startsWith('dose_') || k.startsWith('sabotage_')) return 'scheme';
  return 'applause';
}

// ---------------------------------------------------------------------------
// Rounds, condition card, rival draw
// ---------------------------------------------------------------------------

export function cursusRoundDef(round: 1 | 2 | 3): CursusRoundDef {
  const idx = round === 2 || round === 3 ? round - 1 : 0;
  return CURSUS_ROUNDS[idx];
}

export function cursusPlacementPurse(round: CursusRoundNumber | number, place: number): number {
  if (!Number.isFinite(place) || place < 1 || place > 5) return 0;
  const def = cursusRoundDef((round === 2 || round === 3 ? round : 1) as 1 | 2 | 3);
  return Math.max(0, Math.floor(def.placementPurse[Math.floor(place) - 1] ?? 0));
}

export function cursusConditionCard(series: number, cycle: number): RaceConditionId[] {
  const s = Math.floor(finite(series, 0));
  const c = Math.floor(finite(cycle, 0));
  const start = (((s + c) % 4) + 4) % 4;
  return [
    RACE_CONDITION_SEQUENCE[start],
    RACE_CONDITION_SEQUENCE[(start + 1) % 4],
    RACE_CONDITION_SEQUENCE[(start + 2) % 4],
  ];
}

export function cursusRivalsForSeries(series: number): { activeRivalKeys: string[]; reserveKeys: string[] } {
  const n = Math.max(1, Math.floor(finite(series, 1)));
  const start = ((((n - 1) * 4) % 12) + 12) % 12;
  const ordered: string[] = [];
  for (let i = 0; i < 12; i += 1) ordered.push(CURSUS_RIVALS[(start + i) % 12].key);
  return { activeRivalKeys: ordered.slice(0, 4), reserveKeys: ordered.slice(4, 12) };
}

export function cursusRivalEntrant(key: string): RaceEntrant | null {
  const def = CURSUS_RIVALS.find((r) => r.key === key);
  if (!def) return null;
  const model: 'beast' | 'humanoid' = def.kind === 'beast' || def.kind === 'hybrid' ? 'beast' : 'humanoid';
  return {
    key: def.key,
    id: 'cursus_' + def.slug,
    name: def.name,
    kind: def.kind,
    speed: def.speed,
    stamina: def.stamina,
    comedy: def.comedy,
    humiliation: 0,
    fatness: def.fatness,
    hunger: def.hunger,
    withdrawal: 0,
    doses: 0,
    spectacleTags: [def.kind, 'rival', 'cursus', ...def.extraTags],
    model,
    colors: { ...def.colors },
    entrantNote: def.blurb,
    alive: true,
  };
}

// ---------------------------------------------------------------------------
// Points, ranking, momentum
// ---------------------------------------------------------------------------

export function cursusPointsForPlace(place: number): number {
  const n = finite(place, NaN);
  if (!Number.isFinite(n)) return 0;
  const p = Math.floor(n);
  if (p < 1 || p > CURSUS_POINTS.length) return 0;
  return CURSUS_POINTS[p - 1];
}

export function cursusStandingPoints(finishes: number[]): number {
  if (!Array.isArray(finishes)) return 0;
  let total = 0;
  for (const f of finishes) total += cursusPointsForPlace(f);
  return total;
}

function normalizeFinishesForRank(finishes: unknown): number[] {
  const arr = Array.isArray(finishes) ? finishes : [];
  return [0, 1, 2].map((i) => intIn(arr[i], 0, 5, 0));
}

function bestFinishOf(finishes: number[]): number {
  let best = 6;
  for (let i = 0; i < 3; i += 1) {
    const f = Math.floor(finite(finishes[i], 0));
    if (f > 0 && f < best) best = f;
  }
  return best;
}

function countbackOf(finishes: number[]): number {
  let sum = 0;
  for (let i = 0; i < 3; i += 1) {
    const f = Math.floor(finite(finishes[i], 0));
    sum += f === 0 ? 6 : Math.max(0, Math.min(6, f));
  }
  return sum;
}

function roundWinsOf(finishes: number[]): number {
  let wins = 0;
  for (let i = 0; i < 3; i += 1) if (Math.floor(finite(finishes[i], 0)) === 1) wins += 1;
  return wins;
}

/** Rank the board: points → round wins → best finish → countback → key. Pure. */
export function rankCursusStandings(standings: CursusStanding[]): CursusRankedStanding[] {
  const rows = Array.isArray(standings) ? standings : [];
  const ranked = rows
    .filter((row) => row && typeof row === 'object' && typeof (row as CursusStanding).key === 'string')
    .map((row) => {
      const finishes = normalizeFinishesForRank(row.finishes);
      const points = cursusStandingPoints(finishes);
      return {
        key: row.key,
        name: typeof row.name === 'string' ? row.name : row.key,
        house: typeof row.house === 'boolean' ? row.house : !row.key.startsWith('rival:'),
        finishes,
        rank: 0,
        points,
        roundWins: roundWinsOf(finishes),
        bestFinish: bestFinishOf(finishes),
        _countback: countbackOf(finishes),
      };
    });
  ranked.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.roundWins !== a.roundWins) return b.roundWins - a.roundWins;
    if (a.bestFinish !== b.bestFinish) return a.bestFinish - b.bestFinish;
    if (a._countback !== b._countback) return a._countback - b._countback;
    return a.key.localeCompare(b.key);
  });
  return ranked.map((row, i) => ({
    key: row.key,
    name: row.name,
    house: row.house,
    finishes: row.finishes,
    rank: i + 1,
    points: row.points,
    roundWins: row.roundWins,
    bestFinish: row.bestFinish,
  }));
}

export type CursusMomentumTierId = 'cold' | 'warming' | 'roaring' | 'frenzied';
export interface CursusMomentumTier {
  id: CursusMomentumTierId;
  name: string;
  min: number;
  max: number;
  speed: number;
  comedy: number;
}

export const CURSUS_MOMENTUM_TIERS: readonly CursusMomentumTier[] = [
  { id: 'cold', name: 'Cold', min: 0, max: 24, speed: 0, comedy: 0 },
  { id: 'warming', name: 'Warming', min: 25, max: 49, speed: 1, comedy: 1 },
  { id: 'roaring', name: 'Roaring', min: 50, max: 74, speed: 2, comedy: 2 },
  { id: 'frenzied', name: 'Frenzied', min: 75, max: 100, speed: 3, comedy: 3 },
];

export function cursusMomentumTier(momentum: number): CursusMomentumTier {
  const n = finite(momentum, NaN);
  if (!Number.isFinite(n)) return CURSUS_MOMENTUM_TIERS[0];
  const m = Math.max(0, Math.min(100, n));
  if (m < 25) return CURSUS_MOMENTUM_TIERS[0];
  if (m < 50) return CURSUS_MOMENTUM_TIERS[1];
  if (m < 75) return CURSUS_MOMENTUM_TIERS[2];
  return CURSUS_MOMENTUM_TIERS[3];
}

export function cursusMomentumStart(houseTitles: number): number {
  const t = Math.max(0, finite(houseTitles, 0));
  return Math.max(0, Math.min(100, CURSUS_MOMENTUM_START + CURSUS_TROPHY_MOMENTUM * Math.min(5, t)));
}

export function cursusPlacementSwing(place: number): number {
  const p = Math.floor(finite(place, 0));
  if (p === 1) return 10;
  if (p === 2) return 5;
  if (p === 3) return 2;
  if (p === 4) return -4;
  return -8;
}

// ---------------------------------------------------------------------------
// Live Hilarity
// ---------------------------------------------------------------------------

export function cursusHilarityAct(args: {
  kind: RaceInterventionKind;
  hazardKind?: RaceHazardKind;
  priorKinds: RaceInterventionKind[];
  priorSameHazard?: number;
  houseStreak: number;
  condition: RaceConditionId;
}): number {
  const kind = args?.kind;
  const hazardKind = args?.hazardKind;
  const base = hazardKind
    ? (CURSUS_HAZARD_HILARITY[hazardKind] ?? 0)
    : (CURSUS_HILARITY_BASE[kind] ?? 0);
  if (!Number.isFinite(base) || base === 0) return 0;
  if (base < 0) return base;
  const category: CursusActCategory = hazardKind ? 'applause' : cursusActCategory(kind);
  const priorKinds = Array.isArray(args.priorKinds) ? args.priorKinds : [];
  let trailing = 0;
  for (let i = priorKinds.length - 1; i >= 0; i -= 1) {
    if (APPLAUSE_KINDS.has(String(priorKinds[i]))) trailing += 1;
    else break;
  }
  const priorSame = hazardKind
    ? Math.max(0, Math.floor(finite(args.priorSameHazard, 0)))
    : priorKinds.filter((k) => k === kind).length;
  const houseStreak = Math.max(0, finite(args.houseStreak, 0));
  const heat = 1 + 0.1 * Math.min(6, houseStreak);
  const combo = category === 'applause' ? 1 + 0.1 * Math.min(6, trailing) : 1;
  const condition: RaceConditionId = args.condition ?? 'clear';
  let conditionFactor = 1;
  if (condition === 'mud' && category === 'applause') conditionFactor = 1.25;
  else if (
    condition === 'heat' &&
    (hazardKind !== undefined || kind === 'decapitate' || kind === 'familicide' || kind === 'unleash_beast')
  ) {
    conditionFactor = 1.25;
  } else if (condition === 'night' && category === 'scheme') conditionFactor = 1.5;
  const decay = Math.pow(0.5, priorSame);
  if (category === 'scheme') return Math.round(base * decay * heat * conditionFactor);
  return Math.round(base * decay * heat * combo * conditionFactor);
}

export function cursusHilarityFinal(liveHilarity: number, comedyTotal: number, humiliationTotal: number): number {
  const live = finite(liveHilarity, 0);
  const comedy = finite(comedyTotal, 0);
  const humiliation = finite(humiliationTotal, 0);
  const total = live + Math.round(comedy / 30) + Math.round(humiliation / 60);
  return Math.max(0, Math.min(CURSUS_HILARITY_CAP, Math.round(total)));
}

export function cursusHilarityDividend(finalHilarity: number): number {
  const h = Math.max(0, Math.min(CURSUS_HILARITY_CAP, finite(finalHilarity, 0)));
  return Math.max(0, Math.round(h * CURSUS_HILARITY_DIVIDEND_RATE));
}

// ---------------------------------------------------------------------------
// 43a — Cruelty, vice and mercy helpers
// ---------------------------------------------------------------------------

export type CursusHilarityBandId = 'cold' | 'chuckling' | 'roaring' | 'hysterical';
export const CURSUS_HILARITY_BANDS: ReadonlyArray<{ id: CursusHilarityBandId; min: number; max: number }> = [
  { id: 'cold', min: 0, max: 24 },
  { id: 'chuckling', min: 25, max: 49 },
  { id: 'roaring', min: 50, max: 74 },
  { id: 'hysterical', min: 75, max: 100 },
];

export function cursusHilarityBand(hilarity: number): { id: CursusHilarityBandId; min: number; max: number; index: 0 | 1 | 2 | 3 } {
  const n = finite(hilarity, NaN);
  if (!Number.isFinite(n)) return { ...CURSUS_HILARITY_BANDS[0], index: 0 };
  const v = Math.max(0, Math.min(100, Math.floor(n)));
  if (v < 25) return { ...CURSUS_HILARITY_BANDS[0], index: 0 };
  if (v < 50) return { ...CURSUS_HILARITY_BANDS[1], index: 1 };
  if (v < 75) return { ...CURSUS_HILARITY_BANDS[2], index: 2 };
  return { ...CURSUS_HILARITY_BANDS[3], index: 3 };
}

export interface CursusBooResult {
  count: number;
  penalty: number;
  perBoo: number;
  threshold: number;
  lastWasBoo: boolean;
}

type ImperatorMoodLite = 'benevolent' | 'pragmatic' | 'sadistic' | undefined;

export function cursusSoftnessBoos(
  interventions: ReadonlyArray<Pick<RaceIntervention, 'kind'>>,
  mood: ImperatorMoodLite
): CursusBooResult {
  const benevolent = mood === 'benevolent';
  const sadistic = mood === 'sadistic';
  const threshold = sadistic ? 1 : 2;
  const perBoo = benevolent ? 0 : sadistic ? 4 : 2;
  const cap = benevolent ? 0 : sadistic ? 12 : 6;
  if (!Array.isArray(interventions)) {
    return { count: 0, penalty: 0, perBoo, threshold, lastWasBoo: false };
  }
  let run = 0;
  let count = 0;
  let lastWasBoo = false;
  for (let i = 0; i < interventions.length; i += 1) {
    const entry: unknown = interventions[i];
    const kind = entry && typeof entry === 'object' ? String((entry as { kind?: unknown }).kind ?? '') : '';
    if (MERCY_KINDS.has(kind)) {
      const qualifying = run >= threshold;
      if (qualifying) count += 1;
      lastWasBoo = qualifying && i === interventions.length - 1;
      run = 0;
    } else if (APPLAUSE_KINDS.has(kind)) {
      run += 1;
      lastWasBoo = false;
    } else {
      run = 0;
      lastWasBoo = false;
    }
  }
  return { count, penalty: Math.min(cap, count * perBoo), perBoo, threshold, lastWasBoo };
}

export interface CursusThroneLedger {
  delta: number;
  crueltyTerm: number;
  humiliationTerm: number;
  hazardTerm: number;
  mercyTerm: number;
  line: string;
}

function nonNegInt(value: unknown): number {
  const n = finite(value, 0);
  return Math.max(0, Math.floor(n));
}

export function cursusThroneLedger(args: {
  mood: ImperatorMoodLite;
  crueltyCount: number;
  mercyCount: number;
  hazardBonus: number;
  humiliation: number;
  playerWon: boolean;
}): CursusThroneLedger {
  const mood = args?.mood === 'sadistic' || args?.mood === 'benevolent' ? args.mood : 'pragmatic';
  const cruelty = nonNegInt(args?.crueltyCount);
  const mercy = nonNegInt(args?.mercyCount);
  const hazard = nonNegInt(args?.hazardBonus);
  const humiliation = nonNegInt(args?.humiliation);
  if (mood === 'sadistic') {
    const crueltyTerm = 15 * cruelty;
    const humiliationTerm = Math.round(humiliation / 2);
    const hazardTerm = hazard;
    const mercyTerm = mercy > 0 ? -5 * mercy : 0;
    const delta = crueltyTerm + humiliationTerm + hazardTerm + mercyTerm;
    return {
      delta, crueltyTerm, humiliationTerm, hazardTerm, mercyTerm,
      line: `Throne ledger ${delta >= 0 ? '+' : ''}${delta}: cruelty +${crueltyTerm} · humiliation +${humiliationTerm} · hazards +${hazardTerm} · mercy ${mercyTerm}.`,
    };
  }
  if (mood === 'benevolent') {
    const crueltyTerm = cruelty > 0 ? -15 * cruelty : 0;
    const humiliationTerm = 0;
    const hazardTerm = hazard > 0 ? -hazard : 0;
    const mercyTerm = 10 * mercy;
    const delta = crueltyTerm + mercyTerm + hazardTerm;
    return {
      delta, crueltyTerm, humiliationTerm, hazardTerm, mercyTerm,
      line: `Throne ledger ${delta >= 0 ? '+' : ''}${delta}: cruelty ${crueltyTerm} · humiliation 0 · hazards ${hazardTerm} · mercy +${mercyTerm}.`,
    };
  }
  const won = Boolean(args?.playerWon);
  const delta = won ? 25 : 0;
  return {
    delta, crueltyTerm: 0, humiliationTerm: 0, hazardTerm: 0, mercyTerm: 0,
    line: won
      ? 'Throne ledger +25: the Imperator nods at a winning ledger.'
      : 'Throne ledger +0: the Imperator shrugs.',
  };
}

export interface CursusRoundLedger {
  crueltyCount: number;
  mercyCount: number;
  schemeCount: number;
  booCount: number;
  hazardCount: number;
  ethicsDelta: number;
  suspicionDelta: number;
}

export function cursusRoundLedger(
  race: Pick<RaceEvent, 'interventions' | 'hazards'> & Partial<Pick<RaceEvent, 'imperatorMood'>>
): CursusRoundLedger {
  const interventions: Array<Partial<RaceIntervention>> = Array.isArray(race?.interventions) ? race.interventions : [];
  let crueltyCount = 0;
  let mercyCount = 0;
  let schemeCount = 0;
  let ethicsDelta = 0;
  let suspicionDelta = 0;
  for (const iv of interventions) {
    const kind = String(iv?.kind ?? '');
    if (kind === 'decapitate' || kind === 'familicide') crueltyCount += 1;
    else if (MERCY_KINDS.has(kind)) mercyCount += 1;
    else if (kind.startsWith('dose_') || kind.startsWith('sabotage_')) schemeCount += 1;
    ethicsDelta += Math.round(finite(iv?.ethicsDelta, 0));
    suspicionDelta += Math.round(finite(iv?.suspicionDelta, 0));
  }
  const hazards = Array.isArray(race?.hazards) ? race.hazards : [];
  return {
    crueltyCount,
    mercyCount,
    schemeCount,
    booCount: cursusSoftnessBoos(interventions as RaceIntervention[], race?.imperatorMood).count,
    hazardCount: hazards.length,
    ethicsDelta,
    suspicionDelta,
  };
}

/** R5 farce bonus: +6 for a staggering overdose, +12 for a collapse, 0 otherwise. */
export function cursusOverdoseHilarityBonus(overdosed: boolean, collapsed: boolean): number {
  if (!overdosed) return 0;
  return collapsed ? 12 : 6;
}

export type CursusCrowdReactionKind = 'boo' | 'gasp' | 'cheer' | 'laugh' | 'silence';
export interface CursusCrowdReaction {
  kind: CursusCrowdReactionKind;
  band: CursusHilarityBandId;
  tierUp: boolean;
  line: string;
}

const BAND_DISPLAY_LABEL: Record<CursusHilarityBandId, string> = {
  cold: 'Stony',
  chuckling: 'Tittering',
  roaring: 'Howling',
  hysterical: 'Hysterical',
};

export function cursusHilarityBandLabel(id: CursusHilarityBandId): string {
  return BAND_DISPLAY_LABEL[id] ?? 'Stony';
}

export function cursusCrowdReaction(args: {
  before: number;
  after: number;
  kind: RaceInterventionKind;
  comedyDelta: number;
  casualty: boolean;
  boo: boolean;
}): CursusCrowdReaction {
  const before = finite(args?.before, 0);
  const after = finite(args?.after, 0);
  const band = cursusHilarityBand(after);
  const beforeBand = cursusHilarityBand(before);
  const comedyDelta = finite(args?.comedyDelta, 0);
  const shownHilarity = Math.max(0, Math.min(100, Math.round(after)));
  if (args?.boo) {
    return { kind: 'boo', band: band.id, tierUp: false, line: 'The mob boos the tenderness. “We came for a nightmare, not a lullaby!”' };
  }
  if (args?.casualty) {
    return { kind: 'gasp', band: band.id, tierUp: false, line: 'A thousand held breaths — then a roar. The sand has its gasp.' };
  }
  if (band.index > beforeBand.index) {
    return {
      kind: 'cheer', band: band.id, tierUp: true,
      line: `The stands rise. Hilarity ${shownHilarity} — ${BAND_DISPLAY_LABEL[band.id]}.`,
    };
  }
  if (comedyDelta >= 8) {
    return { kind: 'laugh', band: band.id, tierUp: false, line: 'A wave of laughter rolls down the cheap seats.' };
  }
  if (after - before < 0) {
    return { kind: 'silence', band: band.id, tierUp: false, line: 'A polite cough from the back rows.' };
  }
  return { kind: 'silence', band: band.id, tierUp: false, line: 'The mob watches. It has seen worse — recently.' };
}

export type CursusPostRaceBeatId =
  | 'final_house_champion'
  | 'final_rival_champion'
  | 'final_no_contest'
  | 'house_dnf_overdose'
  | 'house_dnf'
  | 'house_win_with_boo'
  | 'house_win_hysterical'
  | 'house_win'
  | 'house_placed'
  | 'open_race';

export interface CursusPostRaceBeat {
  id: CursusPostRaceBeatId;
  headline: string;
  subline: string;
}

export function cursusPlaceLabel(place: number): string {
  const p = Math.floor(finite(place, 0));
  if (p === 1) return '1st';
  if (p === 2) return '2nd';
  if (p === 3) return '3rd';
  if (p === 4) return '4th';
  if (p === 5) return '5th';
  if (p === 0) return 'DNF';
  return p + 'th';
}

export function cursusPostRaceBeat(args: {
  isChampionship: boolean;
  isFinal: boolean;
  houseChampion: boolean;
  championExists: boolean;
  series: number;
  championName: string;
  championPoints: number;
  houseName: string;
  houseWon: boolean;
  housePlace: number;
  houseDnfCause?: 'overdose' | 'hazard' | 'cruelty' | 'unknown';
  finalHilarity: number;
  booCount: number;
  booPenalty: number;
  dividend: number;
  placementPurse: number;
}): CursusPostRaceBeat {
  const isChampionship = Boolean(args?.isChampionship);
  const isFinal = Boolean(args?.isFinal);
  const championExists = Boolean(args?.championExists);
  const houseChampion = Boolean(args?.houseChampion);
  const houseWon = Boolean(args?.houseWon);
  const series = nonNegInt(args?.series);
  const championName = typeof args?.championName === 'string' ? args.championName : '';
  const houseName = typeof args?.houseName === 'string' ? args.houseName : '';
  const championPoints = nonNegInt(args?.championPoints);
  const housePlace = nonNegInt(args?.housePlace);
  const finalHilarity = Math.max(0, Math.min(100, nonNegInt(args?.finalHilarity)));
  const booCount = nonNegInt(args?.booCount);
  const booPenalty = nonNegInt(args?.booPenalty);
  const dividend = nonNegInt(args?.dividend);
  const placementPurse = nonNegInt(args?.placementPurse);
  if (isChampionship && isFinal && championExists && houseChampion) {
    return {
      id: 'final_house_champion',
      headline: 'THE GOLDEN CURSUS IS YOURS',
      subline: `Cursus Champion, Series ${series}: ${championName} — ${championPoints} points. The laurel stays in the house.`,
    };
  }
  if (isChampionship && isFinal && championExists && !houseChampion) {
    return {
      id: 'final_rival_champion',
      headline: 'THE LAUREL LEAVES THE HOUSE',
      subline: `${championName} is Cursus Champion, Series ${series}, with ${championPoints} points. The bookmakers send their regards.`,
    };
  }
  if (isChampionship && isFinal && !championExists) {
    return {
      id: 'final_no_contest',
      headline: 'A SERIES WITHOUT A CHAMPION',
      subline: 'Nobody finished with a point. The Cursus closes without a laurel.',
    };
  }
  if (isChampionship && housePlace === 0 && args?.houseDnfCause === 'overdose') {
    return {
      id: 'house_dnf_overdose',
      headline: 'THE CUP WINS',
      subline: `${houseName} is out (DNF, 0 points, −8 Momentum). The crowd howled anyway: Hilarity ${finalHilarity}, dividend +${dividend} DA.`,
    };
  }
  if (isChampionship && housePlace === 0) {
    return {
      id: 'house_dnf',
      headline: 'THE SAND KEEPS ITS OWN',
      subline: `${houseName} does not finish (DNF, 0 points, −8 Momentum). Hilarity ${finalHilarity} still paid +${dividend} DA.`,
    };
  }
  if (isChampionship && houseWon && booCount > 0) {
    return {
      id: 'house_win_with_boo',
      headline: 'A WIN THE MOB BOOED',
      subline: `${houseName} takes the finish — and the mob booed your softness ${booCount}× (Momentum −${booPenalty}). Hilarity ${finalHilarity}.`,
    };
  }
  if (isChampionship && houseWon && finalHilarity >= 75) {
    return {
      id: 'house_win_hysterical',
      headline: 'A HOWLING WIN',
      subline: `${houseName} wins while the stands lose their minds. Hilarity ${finalHilarity} — Hysterical.`,
    };
  }
  if (isChampionship && houseWon) {
    return {
      id: 'house_win',
      headline: 'VICTORY IN THE CURSUS',
      subline: `${houseName} takes the finish. Hilarity ${finalHilarity}; dividend +${dividend} DA; round purse +${placementPurse} DA.`,
    };
  }
  if (isChampionship && housePlace > 0) {
    return {
      id: 'house_placed',
      headline: 'THE MOB HAS DECIDED',
      subline: `${houseName} places ${cursusPlaceLabel(housePlace)}. Hilarity ${finalHilarity}; dividend +${dividend} DA.`,
    };
  }
  return { id: 'open_race', headline: 'Official Finish', subline: '' };
}

// ---------------------------------------------------------------------------
// Idle default, normalisers
// ---------------------------------------------------------------------------

export function cursusIdleChampionship(): CursusChampionship {
  return {
    phase: 'idle',
    series: 0,
    round: 1,
    championKey: '',
    championName: '',
    activeRivalKeys: [],
    reserveKeys: [],
    conditions: [],
    standings: [],
    momentum: 0,
    houseTitles: 0,
    honours: [],
    lastResult: null,
  };
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

const VALID_CONDITIONS: RaceConditionId[] = ['clear', 'mud', 'heat', 'night'];
const RIVAL_KEY_SET = new Set<string>(CURSUS_RIVALS.map((r) => r.key));

function normalizeHonour(raw: unknown): CursusHonour | null {
  if (!isPlainRecord(raw)) return null;
  const series = raw.series;
  if (typeof series !== 'number' || !Number.isInteger(series) || series < 1 || series > 9999) return null;
  const cycle = raw.cycle;
  if (typeof cycle !== 'number' || !Number.isInteger(cycle) || cycle < 0) return null;
  const championKey = raw.championKey;
  if (championKey !== null && (typeof championKey !== 'string' || championKey.length === 0)) return null;
  if (typeof raw.championName !== 'string') return null;
  if (typeof raw.house !== 'boolean') return null;
  if (raw.house === true) {
    if (typeof championKey !== 'string' || championKey.length === 0 || championKey.startsWith('rival:')) return null;
  }
  return {
    series,
    cycle,
    championKey: championKey as string | null,
    championName: raw.championName,
    house: raw.house,
    points: intIn(raw.points, 0, 30, 0),
    momentum: intIn(raw.momentum, 0, 100, 0),
  };
}

function normalizeStanding(raw: unknown): CursusStanding | null {
  if (!isPlainRecord(raw)) return null;
  const key = raw.key;
  if (typeof key !== 'string' || key.length === 0) return null;
  const name = typeof raw.name === 'string' ? raw.name : key;
  const house = typeof raw.house === 'boolean' ? raw.house : !key.startsWith('rival:');
  const rawFin = Array.isArray(raw.finishes) ? raw.finishes : [];
  const finishes = [0, 1, 2].map((i) => intIn(rawFin[i], 0, 5, 0));
  return { key, name, house, finishes };
}

function normalizeRankedStanding(raw: unknown): CursusRankedStanding | null {
  if (!isPlainRecord(raw)) return null;
  const base = normalizeStanding(raw);
  if (!base) return null;
  return {
    ...base,
    rank: intIn(raw.rank, 1, 999, 1),
    points: (() => {
      const n = finite(raw.points, NaN);
      if (!Number.isFinite(n)) return cursusStandingPoints(base.finishes);
      return Math.max(0, Math.min(999, Math.floor(n)));
    })(),
    roundWins: (() => {
      const n = finite(raw.roundWins, NaN);
      if (!Number.isFinite(n)) return roundWinsOf(base.finishes);
      return Math.max(0, Math.min(3, Math.floor(n)));
    })(),
    bestFinish: (() => {
      const n = finite(raw.bestFinish, NaN);
      if (!Number.isFinite(n)) return bestFinishOf(base.finishes);
      return Math.max(1, Math.min(6, Math.floor(n)));
    })(),
  };
}

function normalizeLastResult(raw: unknown): CursusRoundResult | null {
  if (!isPlainRecord(raw)) return null;
  const kind = raw.kind;
  if (kind !== 'round' && kind !== 'final' && kind !== 'abandoned') return null;
  const seriesN = finite(raw.series, NaN);
  if (!(seriesN >= 1)) return null;
  const cycleN = finite(raw.cycle, NaN);
  if (!(cycleN >= 0)) return null;
  const roundN = raw.round;
  if (roundN !== 1 && roundN !== 2 && roundN !== 3) return null;
  const out: CursusRoundResult = {
    kind,
    series: Math.floor(seriesN),
    round: roundN as CursusRoundNumber,
    cycle: Math.floor(cycleN),
  };
  if (typeof raw.raceId === 'string') out.raceId = raw.raceId;
  if (typeof raw.condition === 'string' && (VALID_CONDITIONS as string[]).includes(raw.condition)) {
    out.condition = raw.condition as RaceConditionId;
  }
  if (typeof raw.housePlace === 'number' && Number.isFinite(raw.housePlace)) {
    out.housePlace = Math.max(0, Math.min(5, Math.floor(raw.housePlace)));
  }
  if (typeof raw.pointsAwarded === 'number' && Number.isFinite(raw.pointsAwarded)) {
    out.pointsAwarded = Math.max(0, Math.floor(raw.pointsAwarded));
  }
  if (typeof raw.placementPurse === 'number' && Number.isFinite(raw.placementPurse)) {
    out.placementPurse = Math.max(0, Math.floor(raw.placementPurse));
  }
  if (typeof raw.hilarity === 'number' && Number.isFinite(raw.hilarity)) {
    out.hilarity = Math.max(0, Math.min(100, Math.floor(raw.hilarity)));
  }
  if (typeof raw.dividend === 'number' && Number.isFinite(raw.dividend)) {
    out.dividend = Math.max(0, Math.floor(raw.dividend));
  }
  if (typeof raw.momentumBefore === 'number' && Number.isFinite(raw.momentumBefore)) {
    out.momentumBefore = Math.max(0, Math.min(100, Math.floor(raw.momentumBefore)));
  }
  if (typeof raw.momentumAfter === 'number' && Number.isFinite(raw.momentumAfter)) {
    out.momentumAfter = Math.max(0, Math.min(100, Math.floor(raw.momentumAfter)));
  }
  if (raw.standings !== undefined) {
    const list = Array.isArray(raw.standings) ? raw.standings : [];
    const seen = new Set<string>();
    const outList: CursusRankedStanding[] = [];
    for (const row of list) {
      if (outList.length >= CURSUS_STANDING_CAP) break;
      const valid = normalizeRankedStanding(row);
      if (!valid || seen.has(valid.key)) continue;
      seen.add(valid.key);
      outList.push(valid);
    }
    out.standings = outList;
  }
  if (raw.championKey === null) out.championKey = null;
  else if (typeof raw.championKey === 'string') out.championKey = raw.championKey;
  if (raw.championName === null) out.championName = null;
  else if (typeof raw.championName === 'string') out.championName = raw.championName;
  if (typeof raw.houseChampion === 'boolean') out.houseChampion = raw.houseChampion;
  if (typeof raw.houseTrophy === 'boolean') out.houseTrophy = raw.houseTrophy;
  if (raw.seriesAwards !== undefined) {
    const list = Array.isArray(raw.seriesAwards) ? raw.seriesAwards : [];
    const awards: NonNullable<CursusRoundResult['seriesAwards']> = [];
    for (const row of list) {
      if (awards.length >= 3) break;
      if (!isPlainRecord(row)) continue;
      if (typeof row.key !== 'string' || row.key.length === 0) continue;
      const rankN = finite(row.rank, NaN);
      if (!Number.isFinite(rankN)) continue;
      const amountN = finite(row.amount, NaN);
      if (!Number.isFinite(amountN)) continue;
      awards.push({
        rank: Math.max(1, Math.min(3, Math.floor(rankN))),
        key: row.key,
        name: typeof row.name === 'string' ? row.name : row.key,
        amount: Math.max(0, Math.floor(amountN)),
      });
    }
    out.seriesAwards = awards;
  }
  if (typeof raw.seriesAwardTotal === 'number' && Number.isFinite(raw.seriesAwardTotal)) {
    out.seriesAwardTotal = Math.max(0, Math.floor(raw.seriesAwardTotal));
  }
  return out;
}

/** Total, pure and idempotent save normaliser for the Championship (43 §5.2). */
export function normalizeCursusChampionship(value: unknown): CursusChampionship | undefined {
  if (!isPlainRecord(value)) return undefined;
  const raw = value;
  if (raw.phase !== 'active' && raw.phase !== 'idle') return undefined;
  const series = intIn(raw.series, 0, 9999, 0);
  let houseTitles = intIn(raw.houseTitles, 0, 9999, 0);

  const honours: CursusHonour[] = [];
  const seenHonourSeries = new Set<number>();
  if (Array.isArray(raw.honours)) {
    for (const row of raw.honours) {
      if (honours.length >= CURSUS_HONOUR_CAP) break;
      const valid = normalizeHonour(row);
      if (!valid) continue;
      if (seenHonourSeries.has(valid.series)) continue;
      seenHonourSeries.add(valid.series);
      honours.push(valid);
    }
  }
  houseTitles = Math.max(houseTitles, honours.filter((h) => h.house).length);

  const lastResult = raw.lastResult === undefined || raw.lastResult === null ? null : normalizeLastResult(raw.lastResult);

  const idle = (): CursusChampionship => ({
    phase: 'idle',
    series,
    round: 1,
    championKey: '',
    championName: '',
    activeRivalKeys: [],
    reserveKeys: [],
    conditions: [],
    standings: [],
    momentum: 0,
    houseTitles,
    honours,
    lastResult,
  });

  if (raw.phase === 'idle') return idle();

  // Active state: every requirement must hold or the save reads as idle.
  const round = raw.round;
  if (round !== 1 && round !== 2 && round !== 3) return idle();
  const championKey = raw.championKey;
  if (typeof championKey !== 'string' || !/^(beast|hybrid|child|spouse|slave):.+/.test(championKey)) return idle();
  if (typeof raw.championName !== 'string' || raw.championName.length === 0) return idle();
  if (!Array.isArray(raw.activeRivalKeys)) return idle();
  if (!raw.activeRivalKeys.every((k) => typeof k === 'string' && RIVAL_KEY_SET.has(k))) return idle();
  const activeRivalKeys: string[] = [];
  for (const k of raw.activeRivalKeys as string[]) {
    if (!activeRivalKeys.includes(k)) activeRivalKeys.push(k);
  }
  if (activeRivalKeys.length !== 4) return idle();
  if (!Array.isArray(raw.reserveKeys)) return idle();
  if (!raw.reserveKeys.every((k) => typeof k === 'string' && RIVAL_KEY_SET.has(k))) return idle();
  const reserveKeys: string[] = [];
  for (const k of raw.reserveKeys as string[]) {
    if (!reserveKeys.includes(k)) reserveKeys.push(k);
  }
  if (reserveKeys.length > 8) return idle();
  if (reserveKeys.some((k) => activeRivalKeys.includes(k))) return idle();

  let conditions: RaceConditionId[];
  const rawConditions = raw.conditions;
  if (
    Array.isArray(rawConditions) &&
    rawConditions.length === 3 &&
    rawConditions.every((c) => typeof c === 'string' && (VALID_CONDITIONS as string[]).includes(c)) &&
    new Set(rawConditions).size === 3
  ) {
    conditions = rawConditions as RaceConditionId[];
  } else {
    conditions = cursusConditionCard(series, 0);
  }

  const standings: CursusStanding[] = [];
  const seenStandingKeys = new Set<string>();
  if (Array.isArray(raw.standings)) {
    for (const row of raw.standings) {
      if (standings.length >= CURSUS_STANDING_CAP) break;
      const valid = normalizeStanding(row);
      if (!valid) continue;
      if (seenStandingKeys.has(valid.key)) continue;
      seenStandingKeys.add(valid.key);
      standings.push(valid);
    }
  }

  const momentumRaw = finite(raw.momentum, NaN);
  const momentum = Number.isFinite(momentumRaw)
    ? Math.max(0, Math.min(100, Math.round(momentumRaw)))
    : cursusMomentumStart(houseTitles);

  return {
    phase: 'active',
    series,
    round: round as CursusRoundNumber,
    championKey,
    championName: raw.championName,
    activeRivalKeys,
    reserveKeys,
    conditions,
    standings,
    momentum,
    houseTitles,
    honours,
    lastResult,
  };
}
