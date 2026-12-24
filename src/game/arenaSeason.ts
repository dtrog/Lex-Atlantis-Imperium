/**
 * Ludus Magni — the Patron Season (Wave 6).
 *
 * The season engine is the clock and ledger around the arena: it proclaims a
 * season at `magistrate`, steps the programme once per global cycle (lapsing
 * patron cards, running rival showcases, posting new cards), turns the best two
 * laurel-holders into a Grand Munus finale, and pays the finale once through
 * the living-world resolver. Every function is pure, deterministic and total on
 * partial/legacy state.
 */
import type {
  ArenaOpponent,
  ArenaPatronRequest,
  ArenaPatronRequestStatus,
  ArenaRivalStyleId,
  ArenaSeasonCard,
  ArenaSeasonFinale,
  ArenaSeasonHonour,
  ArenaSeasonPhase,
  ArenaSeasonRecap,
  ArenaSeasonResult,
  ArenaSeasonState,
  ArenaStipulationId,
  CampaignState,
  CombatOutcome,
  RivalChampion,
  SpectacleGradeId,
  SpectacleVerdict,
  WorldEffectDelta,
} from './types';
import { deriveProgressionStage } from './progressionGuide';
import {
  applyWorldEffects,
  DEFAULT_LIVING_WORLD_DEPS,
  hashString32,
  WORLD_PLAYER_ACTOR_ID,
} from './livingWorld/model';
import { seedNationRelations } from './livingWorld/nationAgency';
import { seedCharacterBonds } from './livingWorld/characterAgency';
import {
  buildRivalRoster,
  opponentFromRival,
  simulateRivalShowcase,
} from './arenaRivals';
import {
  evaluatePatronRequest,
  generatePatronRequests,
  lapsePatronRequestEffect,
  patronRequestEffect,
} from './arenaPatronage';
import { arenaStipulationStipend } from './arenaStipulations';

export const ARENA_SEASON_PROGRAMME_CYCLES = 3;
export const ARENA_SEASON_RIVAL_COUNT = 4;
export const ARENA_SEASON_CHAMPION_PURSE = 150;
export const ARENA_SEASON_RUNNER_UP_PURSE = 60;
export const ARENA_SEASON_CHAMPION_FERVOR = 10;
export const ARENA_SEASON_RUNNER_UP_FERVOR = 2;
export const ARENA_SEASON_FORFEIT_FERVOR = -5;
export const ARENA_SEASON_HONOUR_CAP = 6;

const RIVAL_CAP = ARENA_SEASON_RIVAL_COUNT;
const RIVAL_TITLE_CAP = 8;
const REQUEST_LEDGER_CAP = 8;
const ACTIVE_REQUEST_CAP = 4;

const PLAYER_STANDING_ID = 'player';
const PLAYER_STANDING_NAME = 'You';
const FREE_SANDS = 'The Free Sands';

const STYLE_IDS: readonly ArenaRivalStyleId[] = [
  'murmillo',
  'retiarius',
  'praetorian',
  'barbarian_warlord',
];
const STYLE_SET: ReadonlySet<string> = new Set(STYLE_IDS);

const STIPULATION_IDS: readonly ArenaStipulationId[] = [
  'burning_sand',
  'beast_gate',
  'no_quarter',
];
const STIPULATION_SET: ReadonlySet<string> = new Set(STIPULATION_IDS);

const PHASES: readonly ArenaSeasonPhase[] = ['programme', 'finale', 'closed'];
const PHASE_SET: ReadonlySet<string> = new Set(PHASES);

const PATRON_KINDS = ['agent', 'nation'] as const;
const PATRON_KIND_SET: ReadonlySet<string> = new Set(PATRON_KINDS);
const PATRON_CONDITIONS = ['victory', 'spectacle', 'crowd_demand', 'verdict'] as const;
const PATRON_CONDITION_SET: ReadonlySet<string> = new Set(PATRON_CONDITIONS);
/** W2-MACH-97-01 — the thumbs a `verdict` condition can demand. */
const PATRON_VERDICT_CHOICES: readonly SpectacleVerdict[] = ['spare', 'slay', 'humiliate'];
const PATRON_VERDICT_SET: ReadonlySet<string> = new Set(PATRON_VERDICT_CHOICES);
const PATRON_STATUSES = ['open', 'staged', 'met', 'failed', 'lapsed'] as const;
const PATRON_STATUS_SET: ReadonlySet<string> = new Set(PATRON_STATUSES);

const GRADE_IDS: readonly SpectacleGradeId[] = [
  'damnatio',
  'mediocre',
  'good',
  'magnificent',
  'legendary',
];
const GRADE_SET: ReadonlySet<string> = new Set(GRADE_IDS);

const SEASON_FIELDS: readonly string[] = [
  'version',
  'seasonIndex',
  'phase',
  'startCycle',
  'lastStepCycle',
  'laurels',
  'playerSeasonWins',
  'rivals',
  'patronRequests',
  'finale',
  'lastResult',
  'lastSeason',
  'honours',
];

// ---------------------------------------------------------------------------
// Small total helpers
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function nonNegativeInt(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.trunc(value)));
}

function positiveInt(value: unknown, fallback = 1): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.max(1, Math.trunc(value)));
}

function clampedInt(value: unknown, lo: number, hi: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(hi, Math.max(lo, Math.trunc(value)));
}

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function nullableId(value: unknown): string | null {
  const id = cleanText(value);
  return id.length > 0 ? id : null;
}

function scope(campaign: CampaignState): number {
  return nonNegativeInt(campaign?.cycle, 0);
}

function atMagistrate(campaign: CampaignState): boolean {
  if (!isRecord(campaign)) return false;
  try {
    const stage = deriveProgressionStage(campaign);
    return stage === 'magistrate' || stage === 'domus' || stage === 'hegemon';
  } catch {
    return false;
  }
}

function stipulationOr(value: unknown): ArenaStipulationId | null {
  return typeof value === 'string' && STIPULATION_SET.has(value)
    ? (value as ArenaStipulationId)
    : null;
}

function styleOr(value: unknown): ArenaRivalStyleId | null {
  return typeof value === 'string' && STYLE_SET.has(value) ? (value as ArenaRivalStyleId) : null;
}

function conditionOr(value: unknown): ArenaPatronRequest['condition'] | null {
  return typeof value === 'string' && PATRON_CONDITION_SET.has(value)
    ? (value as ArenaPatronRequest['condition'])
    : null;
}

function requiredVerdictOr(value: unknown): SpectacleVerdict | null {
  return typeof value === 'string' && PATRON_VERDICT_SET.has(value)
    ? (value as SpectacleVerdict)
    : null;
}

function statusOr(value: unknown): ArenaPatronRequestStatus | null {
  return typeof value === 'string' && PATRON_STATUS_SET.has(value)
    ? (value as ArenaPatronRequestStatus)
    : null;
}

function kindOr(value: unknown): ArenaPatronRequest['patronKind'] | null {
  return typeof value === 'string' && PATRON_KIND_SET.has(value)
    ? (value as ArenaPatronRequest['patronKind'])
    : null;
}

// ---------------------------------------------------------------------------
// Normalization (§1.5) — total, never-throwing, never applying effects
// ---------------------------------------------------------------------------

function normalizeTitles(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const titles: string[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const title = entry.trim();
    if (!title || seen.has(title)) continue;
    seen.add(title);
    titles.push(title);
    if (titles.length >= RIVAL_TITLE_CAP) break;
  }
  return titles;
}

function normalizeRival(value: unknown): RivalChampion | null {
  if (!isRecord(value)) return null;
  const id = cleanText(value.id);
  if (!id) return null;
  const styleId = styleOr(value.styleId);
  if (!styleId) return null;
  const name = text(value.name, '').trim() || id;
  return {
    id,
    agentId: nullableId(value.agentId),
    name,
    epithet: text(value.epithet, ''),
    nationId: nullableId(value.nationId),
    nationName: text(value.nationName, '').trim() || FREE_SANDS,
    styleId,
    bouts: nonNegativeInt(value.bouts, 0),
    wins: nonNegativeInt(value.wins, 0),
    bestSpectacle: clampedInt(value.bestSpectacle, 0, 100, 0),
    titles: normalizeTitles(value.titles),
    seasonLaurels: nonNegativeInt(value.seasonLaurels, 0),
    seasonBouts: nonNegativeInt(value.seasonBouts, 0),
    seasonWins: nonNegativeInt(value.seasonWins, 0),
    showcaseCycle: nonNegativeInt(value.showcaseCycle, 0),
    lastShowcaseLine: text(value.lastShowcaseLine, ''),
  };
}

function normalizeRivals(value: unknown): RivalChampion[] {
  if (!Array.isArray(value)) return [];
  const rivals: RivalChampion[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    const rival = normalizeRival(entry);
    if (!rival || seen.has(rival.id)) continue;
    seen.add(rival.id);
    rivals.push(rival);
    if (rivals.length >= RIVAL_CAP) break;
  }
  return rivals;
}

function normalizeRequest(
  value: unknown,
  fallbackSeasonIndex: number
): ArenaPatronRequest | null {
  if (!isRecord(value)) return null;
  const id = cleanText(value.id);
  const patronId = cleanText(value.patronId);
  const rivalId = cleanText(value.rivalId);
  if (!id || !patronId || !rivalId) return null;
  const patronKind = kindOr(value.patronKind);
  const condition = conditionOr(value.condition);
  // W2-MACH-97-01: only a verdict row keeps a named thumb, and only when the
  // name is one of the three real thumbs. A bogus/missing name is dropped, so
  // the row survives the sanitizer but can never be met (evaluate fails closed).
  const requiredVerdict = condition === 'verdict' ? requiredVerdictOr(value.requiredVerdict) : null;
  const status = statusOr(value.status);
  const stipulationId = stipulationOr(value.stipulationId);
  if (!patronKind || !condition || !status || !stipulationId) return null;
  const rawCycle = value.cycle;
  const rawExpires = value.expiresCycle;
  const rawMin = value.minSpectacle;
  const rawPay = value.payDinarii;
  const rawFavor = value.favor;
  if (
    typeof rawCycle !== 'number' ||
    !Number.isFinite(rawCycle) ||
    typeof rawExpires !== 'number' ||
    !Number.isFinite(rawExpires) ||
    typeof rawMin !== 'number' ||
    !Number.isFinite(rawMin) ||
    typeof rawPay !== 'number' ||
    !Number.isFinite(rawPay) ||
    typeof rawFavor !== 'number' ||
    !Number.isFinite(rawFavor)
  ) {
    return null;
  }
  return {
    id,
    seasonIndex: positiveInt(value.seasonIndex, fallbackSeasonIndex),
    cycle: Math.max(0, Math.trunc(rawCycle)),
    expiresCycle: Math.max(0, Math.trunc(rawExpires)),
    patronKind,
    patronId,
    patronName: text(value.patronName, '') || patronId,
    patronLabel: text(value.patronLabel, ''),
    rivalId,
    stipulationId,
    condition,
    ...(requiredVerdict ? { requiredVerdict } : {}),
    minSpectacle: clampedInt(rawMin, 0, 100, 0),
    payDinarii: clampedInt(rawPay, 40, 90, 40),
    favor: clampedInt(rawFavor, 1, 10, 4),
    status,
    outcomeNote: text(value.outcomeNote, ''),
  };
}

/**
 * Enforce the ledger caps: at most four live (open/staged) cards, at most
 * eight cards in total (oldest resolved cards are shed first). Order preserved.
 */
function capRequestLedger(list: readonly ArenaPatronRequest[]): ArenaPatronRequest[] {
  let kept = list.slice();
  const liveIndexes = kept
    .map((request, index) => ({ request, index }))
    .filter(({ request }) => request.status === 'open' || request.status === 'staged')
    .map(({ index }) => index);
  if (liveIndexes.length > ACTIVE_REQUEST_CAP) {
    const drop = new Set(liveIndexes.slice(0, liveIndexes.length - ACTIVE_REQUEST_CAP));
    kept = kept.filter((_, index) => !drop.has(index));
  }
  if (kept.length > REQUEST_LEDGER_CAP) {
    const excess = kept.length - REQUEST_LEDGER_CAP;
    const drop = new Set<number>();
    for (let index = 0; index < kept.length && drop.size < excess; index += 1) {
      const status = kept[index]?.status;
      if (status !== 'open' && status !== 'staged') drop.add(index);
    }
    for (let index = 0; index < kept.length && drop.size < excess; index += 1) {
      drop.add(index);
    }
    kept = kept.filter((_, index) => !drop.has(index));
  }
  return kept;
}

function normalizeRequests(
  value: unknown,
  seasonIndex: number,
  rivalIds: ReadonlySet<string>
): ArenaPatronRequest[] {
  if (!Array.isArray(value)) return [];
  const requests: ArenaPatronRequest[] = [];
  const seen = new Set<string>();
  for (const entry of value) {
    const request = normalizeRequest(entry, seasonIndex);
    if (!request || seen.has(request.id)) continue;
    const live = request.status === 'open' || request.status === 'staged';
    if (live && !rivalIds.has(request.rivalId)) continue;
    seen.add(request.id);
    requests.push(request);
    if (requests.length >= REQUEST_LEDGER_CAP) break;
  }
  return capRequestLedger(requests);
}

function normalizeFinale(
  value: unknown,
  rivalIds: ReadonlySet<string>
): ArenaSeasonFinale | null {
  if (!isRecord(value)) return null;
  const rivalId = cleanText(value.rivalId);
  const stipulationId = stipulationOr(value.stipulationId);
  if (!rivalId || !stipulationId || !rivalIds.has(rivalId)) return null;
  return {
    rivalId,
    stipulationId,
    offeredCycle: nonNegativeInt(value.offeredCycle, 0),
    expiresCycle: nonNegativeInt(value.expiresCycle, 0),
  };
}

function normalizeRecap(value: unknown): ArenaSeasonRecap | null {
  if (!isRecord(value)) return null;
  const recap: ArenaSeasonRecap = {
    cycle: nonNegativeInt(value.cycle, 0),
    title: text(value.title, ''),
    detail: text(value.detail, ''),
    laurelsDelta: Number.isFinite(value.laurelsDelta)
      ? Math.trunc(value.laurelsDelta as number)
      : 0,
  };
  if (typeof value.victory === 'boolean') recap.victory = value.victory;
  return recap;
}

function normalizeSeasonResult(value: unknown): ArenaSeasonResult | null {
  if (!isRecord(value)) return null;
  return {
    seasonIndex: positiveInt(value.seasonIndex, 1),
    cycle: nonNegativeInt(value.cycle, 0),
    champion: value.champion === true,
    runnerUp: value.runnerUp === true,
    forfeited: value.forfeited === true,
    qualified: value.qualified === true,
    laurels: nonNegativeInt(value.laurels, 0),
    opponentName: text(value.opponentName, ''),
    purse: nonNegativeInt(value.purse, 0),
    note: text(value.note, ''),
  };
}

function normalizeHonours(value: unknown): ArenaSeasonHonour[] {
  if (!Array.isArray(value)) return [];
  const honours: ArenaSeasonHonour[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    if (
      typeof entry.seasonIndex !== 'number' ||
      !Number.isFinite(entry.seasonIndex) ||
      typeof entry.cycle !== 'number' ||
      !Number.isFinite(entry.cycle) ||
      typeof entry.title !== 'string' ||
      entry.title.trim().length === 0 ||
      typeof entry.champion !== 'boolean'
    ) {
      continue;
    }
    honours.push({
      seasonIndex: positiveInt(entry.seasonIndex, 1),
      title: entry.title,
      cycle: nonNegativeInt(entry.cycle, 0),
      champion: entry.champion,
    });
    if (honours.length >= ARENA_SEASON_HONOUR_CAP) break;
  }
  return honours;
}

/**
 * Repair any persisted/partial season state. Non-objects (and objects with none
 * of the season fields) read as `undefined`; unknown extra fields are stripped;
 * the result is idempotent and never throws or applies effects.
 */
export function normalizeArenaSeason(value: unknown): ArenaSeasonState | undefined {
  try {
    if (!isRecord(value)) return undefined;
    if (!SEASON_FIELDS.some((key) => key in value)) return undefined;
    // A season without a real season number is not a season: the object is
    // corrupt/partial and reads as absent. Everything else is repaired.
    const rawSeasonIndex = value.seasonIndex;
    if (
      typeof rawSeasonIndex !== 'number' ||
      !Number.isFinite(rawSeasonIndex) ||
      rawSeasonIndex < 1
    ) {
      return undefined;
    }
    const seasonIndex = positiveInt(value.seasonIndex, 1);
    const rivals = normalizeRivals(value.rivals);
    const rivalIds = new Set(rivals.map((rival) => rival.id));
    const phase =
      typeof value.phase === 'string' && PHASE_SET.has(value.phase)
        ? (value.phase as ArenaSeasonPhase)
        : 'programme';
    return {
      version: 1,
      seasonIndex,
      phase,
      startCycle: nonNegativeInt(value.startCycle, 0),
      lastStepCycle: nonNegativeInt(value.lastStepCycle, 0),
      laurels: nonNegativeInt(value.laurels, 0),
      playerSeasonWins: nonNegativeInt(value.playerSeasonWins, 0),
      rivals,
      patronRequests: normalizeRequests(value.patronRequests, seasonIndex, rivalIds),
      finale: normalizeFinale(value.finale, rivalIds),
      lastResult: normalizeRecap(value.lastResult),
      lastSeason: normalizeSeasonResult(value.lastSeason),
      honours: normalizeHonours(value.honours),
    };
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

interface StandingRow {
  id: string;
  name: string;
  laurels: number;
  wins: number;
  isPlayer: boolean;
  order: number;
}

function rankedRows(state: ArenaSeasonState): StandingRow[] {
  const rows: StandingRow[] = [
    {
      id: PLAYER_STANDING_ID,
      name: PLAYER_STANDING_NAME,
      laurels: state.laurels,
      wins: state.playerSeasonWins,
      isPlayer: true,
      order: -1,
    },
    ...state.rivals.map((rival, index) => ({
      id: rival.id,
      name: rival.name,
      laurels: rival.seasonLaurels,
      wins: rival.seasonWins,
      isPlayer: false,
      order: index,
    })),
  ];
  rows.sort((a, b) => {
    if (b.laurels !== a.laurels) return b.laurels - a.laurels;
    if (b.wins !== a.wins) return b.wins - a.wins;
    // The sovereign wins every tie against a rival.
    if (a.isPlayer !== b.isPlayer) return a.isPlayer ? -1 : 1;
    return a.order - b.order;
  });
  return rows;
}

/** The season table: laurels, wins, sovereign-before-rival and roster order. */
export function arenaSeasonStandings(state: ArenaSeasonState): Array<{
  rank: number;
  id: string;
  name: string;
  laurels: number;
  wins: number;
  isPlayer: boolean;
}> {
  const safe = normalizeArenaSeason(state);
  if (!safe) return [];
  return rankedRows(safe).map((row, index) => ({
    rank: index + 1,
    id: row.id,
    name: row.name,
    laurels: row.laurels,
    wins: row.wins,
    isPlayer: row.isPlayer,
  }));
}

/** The rival awaiting the sovereign in the offered Grand Munus, if any. */
export function arenaSeasonFinaleRival(campaign: CampaignState): RivalChampion | null {
  if (!isRecord(campaign)) return null;
  const state = normalizeArenaSeason(campaign.arenaSeason);
  if (!state || state.phase !== 'finale' || !state.finale) return null;
  return state.rivals.find((rival) => rival.id === state.finale?.rivalId) ?? null;
}

/** The single next thing the board should offer the sovereign. */
export interface ArenaSeasonNextAction {
  kind: 'open' | 'stage_patron' | 'enter_finale' | 'wait' | 'closed';
  label: string;
  detail: string;
  requestId?: string;
}

export function arenaSeasonNextAction(campaign: CampaignState): ArenaSeasonNextAction {
  const state = normalizeArenaSeason(campaign?.arenaSeason);
  if (!state) {
    return {
      kind: 'open',
      label: 'Proclaim the Ludus Magni',
      detail: 'Four named rivals, patron cards and one crown await a magistrate.',
    };
  }
  const cycle = scope(campaign);
  if (state.phase === 'programme') {
    const rivalIds = new Set(state.rivals.map((rival) => rival.id));
    const openRequest = state.patronRequests.find(
      (request) =>
        request.status === 'open' &&
        cycle <= request.expiresCycle &&
        rivalIds.has(request.rivalId)
    );
    if (openRequest) {
      return {
        kind: 'stage_patron',
        label: `Stage ${openRequest.patronName}'s card`,
        detail: `${openRequest.payDinarii} DA and ${openRequest.favor} favor ride on this card, which expires this cycle.`,
        requestId: openRequest.id,
      };
    }
    const staged = state.patronRequests.find((request) => request.status === 'staged');
    if (staged) {
      return {
        kind: 'wait',
        label: 'A patron card is on the sand',
        detail: 'Finish the staged card before the cycle turns, or it will be marked failed.',
      };
    }
    return {
      kind: 'wait',
      label: 'The programme is under way',
      detail:
        'Advance the global cycle for a fresh showcase and new patron cards. After round 3 the top two laurel-holders enter the Grand Munus.',
    };
  }
  if (state.phase === 'finale') {
    const rival = state.finale
      ? state.rivals.find((entry) => entry.id === state.finale?.rivalId) ?? null
      : null;
    if (state.finale && rival && cycle <= state.finale.expiresCycle) {
      return {
        kind: 'enter_finale',
        label: `Enter the Grand Munus against ${rival.name}`,
        detail: `${ARENA_SEASON_CHAMPION_PURSE} DA and the season crown await the victor; defeat still pays ${ARENA_SEASON_RUNNER_UP_PURSE} DA.`,
      };
    }
    return {
      kind: 'wait',
      label: 'The Grand Munus has lapsed',
      detail: `Advance the cycle and the offered card is forfeited (arena fervor ${ARENA_SEASON_FORFEIT_FERVOR}).`,
    };
  }
  return {
    kind: 'closed',
    label: 'The season is closed',
    detail: 'Advance the global cycle to open the next season.',
  };
}

// ---------------------------------------------------------------------------
// Lifecycle: open, step, stage
// ---------------------------------------------------------------------------

interface OpenResult {
  ok: boolean;
  campaign: CampaignState;
  message: string;
}

function titleForSeason(seasonIndex: number): string {
  return `Ludus Magnus, Season ${seasonIndex}`;
}

function addRivalTitle(rivals: RivalChampion[], rivalId: string | null, title: string): RivalChampion[] {
  if (!rivalId) return rivals;
  return rivals.map((rival) => {
    if (rival.id !== rivalId) return rival;
    if (rival.titles.includes(title)) return rival;
    const titles = [...rival.titles, title];
    return {
      ...rival,
      titles: titles.length > RIVAL_TITLE_CAP ? titles.slice(titles.length - RIVAL_TITLE_CAP) : titles,
    };
  });
}

/**
 * Proclaim a fresh season at the current cycle. Allowed at magistrate+ when
 * there is no live season (missing or closed state). Rivals keep their career
 * totals and titles; season counters reset and one showcase round is run.
 */
export function openArenaSeason(campaign: CampaignState): OpenResult {
  if (!isRecord(campaign)) {
    return { ok: false, campaign, message: 'No campaign to open a Ludus Magni season on.' };
  }
  if (!atMagistrate(campaign)) {
    return {
      ok: false,
      campaign,
      message: 'The Ludus Magni opens only once you hold the rank of magistrate.',
    };
  }
  const previous = normalizeArenaSeason(campaign.arenaSeason);
  if (previous && previous.phase !== 'closed') {
    return {
      ok: false,
      campaign,
      message: `Ludus Magni Season ${previous.seasonIndex} is still under way.`,
    };
  }
  const cycle = scope(campaign);
  const seasonIndex = (previous?.seasonIndex ?? 0) + 1;
  const baseRoster =
    previous && previous.rivals.length > 0 ? previous.rivals : buildRivalRoster(campaign);
  const resetRivals = baseRoster.slice(0, RIVAL_CAP).map((rival) => ({
    ...rival,
    titles: rival.titles.slice(0, RIVAL_TITLE_CAP),
    seasonBouts: 0,
    seasonWins: 0,
    seasonLaurels: 0,
    showcaseCycle: 0,
    lastShowcaseLine: '',
  }));
  const rivals = resetRivals.map((rival) => simulateRivalShowcase(rival, campaign, cycle));
  const honours = (previous?.honours ?? []).slice(0, ARENA_SEASON_HONOUR_CAP);
  const baseState: ArenaSeasonState = {
    version: 1,
    seasonIndex,
    phase: 'programme',
    startCycle: cycle,
    lastStepCycle: cycle,
    laurels: 0,
    playerSeasonWins: 0,
    rivals,
    patronRequests: [],
    finale: null,
    lastResult: null,
    lastSeason: previous?.lastSeason ?? null,
    honours,
  };
  // Generate against a campaign that already knows the fresh season, so the
  // rotation is anchored at the new startCycle and old cards do not leak in.
  const generated = generatePatronRequests(
    { ...campaign, arenaSeason: baseState },
    seasonIndex,
    cycle,
    rivals
  );
  const requests = capRequestLedger(
    generated.filter(
      (request, index, list) =>
        Boolean(request) && list.findIndex((entry) => entry.id === request.id) === index
    )
  );
  const next: CampaignState = {
    ...campaign,
    arenaSeason: { ...baseState, patronRequests: requests },
  };
  return {
    ok: true,
    campaign: next,
    message: `Ludus Magni Season ${seasonIndex} opens: four rival champions take the sand and the patron houses post their cards.`,
  };
}

/**
 * Seed the living-world pair ledgers before the season's first write, exactly
 * as stepLivingWorld would on first sight. Without this, the first arena
 * relation would create an empty container and suppress normal seeding.
 */
function withSeededWorld(campaign: CampaignState): CampaignState {
  let next = campaign;
  const relations = Array.isArray(next?.livingWorld?.relations)
    ? next.livingWorld.relations
    : [];
  if (relations.length === 0) next = seedNationRelations(next);
  const bonds = Array.isArray(next?.livingWorld?.bonds) ? next.livingWorld.bonds : [];
  if (bonds.length === 0) next = seedCharacterBonds(next);
  return next;
}

function hasEffect(delta: WorldEffectDelta | null | undefined): boolean {
  return Boolean(delta) && Object.keys(delta as object).length > 0;
}

/** Apply one declarative effect bag through the resolver, seeding ledgers first. */
function applySeasonEffects(
  campaign: CampaignState,
  delta: WorldEffectDelta | null | undefined,
  note: string
): CampaignState {
  if (!hasEffect(delta)) return campaign;
  return applyWorldEffects(withSeededWorld(campaign), delta as WorldEffectDelta, DEFAULT_LIVING_WORLD_DEPS, note);
}

/** Lapse live requests whose card has expired (or every live card when `all`). */
function lapseLiveRequests(
  campaign: CampaignState,
  state: ArenaSeasonState,
  cycle: number,
  all: boolean
): { campaign: CampaignState; state: ArenaSeasonState } {
  let next = campaign;
  let changed = false;
  const requests = state.patronRequests.map((request) => {
    const live = request.status === 'open' || request.status === 'staged';
    if (!live || (!all && !(request.expiresCycle < cycle))) return request;
    changed = true;
    next = applySeasonEffects(
      next,
      lapsePatronRequestEffect(request),
      `Ludus Magni patron card lapsed: ${request.patronName}`
    );
    return {
      ...request,
      status: 'lapsed' as const,
      outcomeNote: 'The cycle turned before the card was answered; the patron withdrew unpaid.',
    };
  });
  return {
    campaign: next,
    state: changed ? { ...state, patronRequests: requests } : state,
  };
}

function nonNegativeFinite(value: unknown): number {
  return nonNegativeInt(value, 0);
}

/** Deterministic finale vow from the season, cycle and headliner. */
function finaleStipulation(
  seasonIndex: number,
  cycle: number,
  rivalId: string
): ArenaStipulationId {
  const seed = hashString32(`arena_finale_stip|${seasonIndex}|${cycle}|${rivalId}`);
  return STIPULATION_IDS[seed % STIPULATION_IDS.length] ?? STIPULATION_IDS[0];
}

function closeWithoutFinale(
  campaign: CampaignState,
  state: ArenaSeasonState,
  cycle: number,
  rank: number
): CampaignState {
  const rows = rankedRows(state);
  const topRivalRow = rows.find((row) => !row.isPlayer) ?? null;
  const topRival = topRivalRow ? state.rivals.find((rival) => rival.id === topRivalRow.id) ?? null : null;
  const title = titleForSeason(state.seasonIndex);
  const rivals = addRivalTitle(state.rivals, topRival?.id ?? null, title);
  const lastSeason: ArenaSeasonResult = {
    seasonIndex: state.seasonIndex,
    cycle,
    champion: false,
    runnerUp: false,
    forfeited: false,
    qualified: false,
    laurels: state.laurels,
    opponentName: topRival?.name ?? '',
    purse: 0,
    note:
      topRival != null
        ? `You finished #${rank} with ${state.laurels} laurels and did not qualify for the Grand Munus; ${topRival.name} takes the season title.`
        : 'No rivals answered the Ludus Magni; the Grand Munus could not be drawn.',
  };
  const lastResult: ArenaSeasonRecap = {
    cycle,
    title: 'The Ludus Magni closes without you',
    detail: lastSeason.note,
    laurelsDelta: 0,
  };
  return {
    ...campaign,
    arenaSeason: {
      ...state,
      rivals,
      phase: 'closed',
      finale: null,
      lastSeason,
      lastResult,
      lastStepCycle: cycle,
    },
  };
}

interface ForfeitResult {
  campaign: CampaignState;
  state: ArenaSeasonState;
}

function forfeitFinale(
  campaign: CampaignState,
  state: ArenaSeasonState,
  cycle: number
): ForfeitResult {
  let next = campaign;
  const lapsed = lapseLiveRequests(next, state, cycle, true);
  next = lapsed.campaign;
  const working = lapsed.state;
  const finale = working.finale;
  const rows = rankedRows(working);
  const finaleRival = finale
    ? working.rivals.find((rival) => rival.id === finale.rivalId) ?? null
    : null;
  const topRow = rows.find((row) => !row.isPlayer) ?? null;
  const topRival =
    finaleRival ?? (topRow ? working.rivals.find((rival) => rival.id === topRow.id) ?? null : null);
  next = applySeasonEffects(
    next,
    { arena: { crowdFervor: ARENA_SEASON_FORFEIT_FERVOR } },
    'Ludus Magni Grand Munus forfeited'
  );
  const rivals = addRivalTitle(
    working.rivals,
    topRival?.id ?? null,
    titleForSeason(working.seasonIndex)
  );
  const lastSeason: ArenaSeasonResult = {
    seasonIndex: working.seasonIndex,
    cycle,
    champion: false,
    runnerUp: false,
    forfeited: true,
    qualified: true,
    laurels: working.laurels,
    opponentName: topRival?.name ?? '',
    purse: 0,
    note:
      'The Grand Munus card expired unanswered. No purse, no crown; the sand remembers the slight.',
  };
  const lastResult: ArenaSeasonRecap = {
    cycle,
    title: 'The Grand Munus is forfeited',
    detail: `You let the card expire. Arena fervor ${ARENA_SEASON_FORFEIT_FERVOR}.${
      topRival ? ` ${topRival.name} takes the season title.` : ''
    }`,
    laurelsDelta: 0,
    victory: false,
  };
  return {
    campaign: next,
    state: {
      ...working,
      rivals,
      phase: 'closed',
      finale: null,
      lastSeason,
      lastResult,
      lastStepCycle: cycle,
    },
  };
}

/**
 * Advance the season clock by one global cycle. Wildly idempotent: a repeat
 * call for the same cycle returns the campaign unchanged. Below magistrate it
 * is inert; a magistrate with no season opens Season 1.
 */
export function stepArenaSeason(campaign: CampaignState): CampaignState {
  if (!isRecord(campaign)) return campaign;
  if (!atMagistrate(campaign)) return campaign;
  const cycle = scope(campaign);
  const state = normalizeArenaSeason(campaign.arenaSeason);
  if (!state) {
    const opened = openArenaSeason(campaign);
    return opened.ok ? opened.campaign : campaign;
  }
  // Walkover guard: every state transition for a cycle is stamped with it.
  if (state.lastStepCycle >= cycle) return campaign;

  if (state.phase === 'programme') {
    const finaleCycle = state.startCycle + ARENA_SEASON_PROGRAMME_CYCLES;
    if (cycle >= finaleCycle) {
      // The programme is over: lapse what remains and rank the field.
      const lapsed = lapseLiveRequests(campaign, state, cycle, true);
      let next = lapsed.campaign;
      const working = lapsed.state;
      const rows = rankedRows(working);
      const playerRow = rows.find((row) => row.isPlayer);
      const playerRank = playerRow ? rows.indexOf(playerRow) + 1 : rows.length;
      const topRivalRow = rows.find((row) => !row.isPlayer) ?? null;
      const topRival = topRivalRow
        ? working.rivals.find((rival) => rival.id === topRivalRow.id) ?? null
        : null;
      // A full roster is required for a Grand Munus; with no rival there is
      // nobody to headline the card, so the season closes as a non-qualifier.
      const qualified = playerRank <= 2 && topRival != null;
      if (qualified && topRival) {
        const stipulationId = finaleStipulation(
          working.seasonIndex,
          cycle,
          topRival.id
        );
        const finale: ArenaSeasonFinale = {
          rivalId: topRival.id,
          stipulationId,
          offeredCycle: cycle,
          expiresCycle: cycle,
        };
        const lastResult: ArenaSeasonRecap = {
          cycle,
          title: 'The Grand Munus is set',
          detail: `You enter the Grand Munus as #${playerRank} with ${working.laurels} laurels. ${topRival.name} stands between you and the crown; the offered card expires this cycle.`,
          laurelsDelta: 0,
        };
        return {
          ...next,
          arenaSeason: {
            ...working,
            phase: 'finale',
            finale,
            lastResult,
            lastStepCycle: cycle,
          },
        };
      }
      return closeWithoutFinale(next, working, cycle, playerRank);
    }
    if (cycle > state.startCycle) {
      // Rounds 2 and 3 (C+1, C+2): lapse the old cards, showcase the rivals,
      // post fresh patron cards.
      const lapsed = lapseLiveRequests(campaign, state, cycle, false);
      let next = lapsed.campaign;
      const working = lapsed.state;
      const rivals = working.rivals.map((rival) =>
        simulateRivalShowcase(rival, next, cycle)
      );
      const stagedState: ArenaSeasonState = {
        ...working,
        rivals,
        lastStepCycle: cycle,
      };
      const generated = generatePatronRequests(
        { ...next, arenaSeason: stagedState },
        stagedState.seasonIndex,
        cycle,
        rivals
      );
      const known = new Set(stagedState.patronRequests.map((request) => request.id));
      const fresh: ArenaPatronRequest[] = [];
      for (const request of generated) {
        if (!request || known.has(request.id)) continue;
        known.add(request.id);
        fresh.push(request);
      }
      const patronRequests = capRequestLedger([...stagedState.patronRequests, ...fresh]);
      return {
        ...next,
        arenaSeason: { ...stagedState, patronRequests },
      };
    }
    // The opening cycle has already produced its showcase and cards.
    return campaign;
  }

  if (state.phase === 'finale') {
    const finale = state.finale;
    if (finale && cycle <= finale.expiresCycle) {
      // Still inside the offered card's cycle: nothing but the step stamp.
      return {
        ...campaign,
        arenaSeason: { ...state, lastStepCycle: cycle },
      };
    }
    // The offered card expired: forfeit, close, and open the next season in
    // the same step (its showcase/round-1 cards use this cycle).
    const forfeited = forfeitFinale(campaign, state, cycle);
    const closedCampaign: CampaignState = {
      ...forfeited.campaign,
      arenaSeason: forfeited.state,
    };
    const opened = openArenaSeason(closedCampaign);
    if (!opened.ok) return closedCampaign;
    return {
      ...opened.campaign,
      arenaSeason: { ...opened.campaign.arenaSeason!, lastStepCycle: cycle },
    };
  }

  // Closed: the step recycles the season.
  const opened = openArenaSeason(campaign);
  return opened.ok ? opened.campaign : campaign;
}

export interface ArenaSeasonLaunch {
  seasonIndex: number;
  kind: 'patron' | 'finale';
  requestId?: string;
  rivalId: string;
  stipulationId: ArenaStipulationId;
  opponent: ArenaOpponent;
  card: ArenaSeasonCard;
}

interface StageResult {
  ok: boolean;
  campaign: CampaignState;
  launch?: ArenaSeasonLaunch;
  message: string;
}

/**
 * Pull the trigger on one offered card: flip a patron request to `staged` and
 * describe the combat (stipulation, rival banner, card metadata) to launch.
 * Finale cards are not marked in state; the closed phase after settlement is
 * the once-only guard.
 */
export function stageArenaSeasonCard(
  campaign: CampaignState,
  target: { kind: 'patron'; requestId: string } | { kind: 'finale' }
): StageResult {
  const fail = (message: string): StageResult => ({ ok: false, campaign, message });
  if (!isRecord(campaign)) return fail('No campaign to stage a Ludus Magni card from.');
  if (!atMagistrate(campaign)) {
    return fail('The Ludus Magni is open only to a magistrate.');
  }
  const state = normalizeArenaSeason(campaign.arenaSeason);
  if (!state || state.phase === 'closed') {
    return fail('No Ludus Magni season is open.');
  }
  const cycle = scope(campaign);
  if (!isRecord(target)) return fail('No card was named.');

  if (target.kind === 'patron') {
    if (state.phase !== 'programme') {
      return fail('The programme is over; no new patron card can be staged.');
    }
    const requestId = text(target.requestId, '');
    const index = state.patronRequests.findIndex((request) => request.id === requestId);
    const request = index >= 0 ? state.patronRequests[index] : undefined;
    if (!request || request.seasonIndex !== state.seasonIndex) {
      return fail('That patron card is not part of this season.');
    }
    if (request.status !== 'open') {
      return fail(
        request.status === 'staged'
          ? 'That patron card is already on the sand.'
          : `That patron card is ${request.status} and can no longer be staged.`
      );
    }
    if (cycle > request.expiresCycle) {
      return fail('That patron card has lapsed with the cycle.');
    }
    const rival = state.rivals.find((entry) => entry.id === request.rivalId);
    if (!rival) return fail('The patron card names a rival who is no longer on the roster.');

    const patronRequests = state.patronRequests.map((entry, entryIndex) =>
      entryIndex === index ? { ...entry, status: 'staged' as const } : entry
    );
    const nextCampaign: CampaignState = {
      ...campaign,
      arenaSeason: { ...state, patronRequests },
    };
    return {
      ok: true,
      campaign: nextCampaign,
      message: `${request.patronName}'s card is on the sand: ${rival.name} headlines under the vow.`,
      launch: {
        seasonIndex: state.seasonIndex,
        kind: 'patron',
        requestId: request.id,
        rivalId: rival.id,
        stipulationId: request.stipulationId,
        opponent: opponentFromRival(rival, false),
        card: {
          seasonIndex: state.seasonIndex,
          kind: 'patron',
          patronRequestId: request.id,
          rivalId: rival.id,
        },
      },
    };
  }

  if (target.kind === 'finale') {
    if (state.phase !== 'finale') return fail('The Grand Munus has not been offered.');
    if (!state.finale) return fail('The Grand Munus card has not been drawn.');
    if (cycle > state.finale.expiresCycle) {
      return fail('The offered Grand Munus card has lapsed with the cycle.');
    }
    const rival = state.rivals.find((entry) => entry.id === state.finale?.rivalId);
    if (!rival) return fail('The Grand Munus names a rival who is no longer on the roster.');
    return {
      ok: true,
      campaign,
      message: `The Grand Munus is joined: ${rival.name} awaits under the stipulated sand.`,
      launch: {
        seasonIndex: state.seasonIndex,
        kind: 'finale',
        rivalId: rival.id,
        stipulationId: state.finale.stipulationId,
        opponent: opponentFromRival(rival, true),
        card: {
          seasonIndex: state.seasonIndex,
          kind: 'finale',
          rivalId: rival.id,
        },
      },
    };
  }

  return fail('That is not a Ludus Magni card.');
}

// ---------------------------------------------------------------------------
// Bout settlement
// ---------------------------------------------------------------------------

function normalizeCard(value: unknown): ArenaSeasonCard | null {
  if (!isRecord(value)) return null;
  const kind = value.kind;
  if (kind !== 'patron' && kind !== 'finale') return null;
  const seasonIndex = positiveInt(value.seasonIndex, 1);
  const card: ArenaSeasonCard = { seasonIndex, kind };
  if (kind === 'patron') {
    const requestId = cleanText(value.patronRequestId);
    if (requestId) card.patronRequestId = requestId;
  }
  const rivalId = cleanText(value.rivalId);
  if (rivalId) card.rivalId = rivalId;
  return card;
}

function gradeOf(outcome: CombatOutcome): SpectacleGradeId | null {
  const grade = outcome?.spectacleGrade?.grade;
  return typeof grade === 'string' && GRADE_SET.has(grade) ? (grade as SpectacleGradeId) : null;
}

function spectacleOf(outcome: CombatOutcome): number {
  const combos = finiteNumber(outcome?.combosTriggered, 0);
  const legacy = Math.max(0, Math.min(100, 30 + combos * 8));
  const raw = outcome?.spectacle;
  const spectacle =
    typeof raw === 'number' && Number.isFinite(raw) ? raw : legacy;
  return Math.max(0, Math.min(100, spectacle));
}

function signed(num: number): string {
  return num > 0 ? `+${num}` : `${num}`;
}

/**
 * Settle one arena bout into the season. Runs after the base/circuit/demand
 * settlement, sees the campaign those steps produced, and is once-only:
 * resolved patron cards and settled finale cards are ignored on re-entry.
 */
export function recordArenaSeasonBout(
  campaign: CampaignState,
  outcome: CombatOutcome
): CampaignState {
  if (!isRecord(campaign) || !isRecord(outcome)) return campaign;
  if (outcome.missionType !== 'gladiator_games') return campaign;
  const maybeCinematic = outcome as CombatOutcome & { cinematic?: unknown };
  if (outcome.spectator === true || outcome.spectatorBout || maybeCinematic.cinematic === true) {
    return campaign;
  }
  if (!atMagistrate(campaign)) return campaign;
  const normalized = normalizeArenaSeason(campaign.arenaSeason);
  if (!normalized) return campaign;

  const card = normalizeCard(outcome.arenaSeasonCard);
  // A desynced mid-bout old season card must never settle a request or finale
  // belonging to a later season that happens to share its rival/patron id.
  if (card && card.seasonIndex !== normalized.seasonIndex) return campaign;
  let requestIndex = -1;
  if (card?.kind === 'patron') {
    const requests = normalized.patronRequests;
    requestIndex = card.patronRequestId
      ? requests.findIndex((request) => request.id === card.patronRequestId)
      : -1;
    if (requestIndex < 0 && card.rivalId) {
      requestIndex = requests.findIndex(
        (request) =>
          request.rivalId === card.rivalId &&
          (request.status === 'staged' || request.status === 'open')
      );
    }
    if (requestIndex < 0) return campaign;
    const request = requests[requestIndex];
    // Resolved/lapsed cards never pay, update or add a laurel again.
    if (request.status === 'met' || request.status === 'failed' || request.status === 'lapsed') {
      return campaign;
    }
  }
  if (card?.kind === 'finale') {
    // A finale card settles the season once; after close (or before the
    // finale is offered) it is inert, so a repeat call cannot pay again.
    if (normalized.phase !== 'finale' || !normalized.finale) return campaign;
  }

  const cycle = scope(campaign);
  const victory = outcome.victory === true;
  const spectacle = spectacleOf(outcome);
  const gradeId = gradeOf(outcome);
  const crowdDemandMet = outcome.crowdDemandMet === true;
  // W2-MACH-97-01 — the settled thumb, when the bout recorded one. Read with
  // the same closed set the sanitizer uses so a corrupt string cannot match.
  const verdictChoice: SpectacleVerdict | undefined =
    outcome.spectacleVerdict === 'spare' ||
    outcome.spectacleVerdict === 'slay' ||
    outcome.spectacleVerdict === 'humiliate'
      ? outcome.spectacleVerdict
      : undefined;
  const goodOrBetter =
    gradeId != null
      ? gradeId === 'good' || gradeId === 'magnificent' || gradeId === 'legendary'
      : spectacle >= 60;
  const magnificentOrBetter =
    gradeId === 'magnificent' || gradeId === 'legendary' || spectacle >= 80;
  const stipulation = stipulationOr(outcome.arenaStipulation);
  let state: ArenaSeasonState = normalized;
  let next: CampaignState = campaign;
  const isProgramme = state.phase === 'programme';

  // (1) The rival's career/season ledger. Player-card appearances never pay
  //     rivals laurels; only the W-L and best-show lines move.
  const rivalId =
    typeof outcome.arenaOpponent?.rivalId === 'string' ? outcome.arenaOpponent.rivalId : '';
  if (rivalId) {
    const rivalWon = !victory;
    state = {
      ...state,
      rivals: state.rivals.map((rival) =>
        rival.id === rivalId
          ? {
              ...rival,
              bouts: rival.bouts + 1,
              wins: rival.wins + (rivalWon ? 1 : 0),
              seasonBouts: rival.seasonBouts + 1,
              seasonWins: rival.seasonWins + (rivalWon ? 1 : 0),
              bestSpectacle: Math.max(rival.bestSpectacle, spectacle),
            }
          : rival
      ),
    };
  }

  // (2) A victory under a vow pays the catalog stipend exactly once. Patron
  //     and finale cards are guarded by the early-return checks above.
  let stipend = 0;
  if (victory && stipulation) {
    stipend = arenaStipulationStipend(stipulation, true);
    if (stipend > 0) {
      next = applySeasonEffects(
        next,
        { player: { dinarii: stipend } },
        `Ludus Magni stipend — ${stipulation}`
      );
    }
  }

  // (3) Patron card settlement: met pays and raises favor, failed/unmet pays
  //     no coin and costs two favor — four when a named thumb was refused
  //     (W2-MACH-97-01). Both write a note and resolve the status.
  let patronMet = false;
  let patronSettled = false;
  if (card?.kind === 'patron' && requestIndex >= 0) {
    const request = state.patronRequests[requestIndex];
    patronMet = evaluatePatronRequest(request, {
      victory,
      spectacle,
      crowdDemandMet,
      spectacleVerdict: verdictChoice,
    });
    patronSettled = true;
    next = applySeasonEffects(
      next,
      patronRequestEffect(request, patronMet),
      `Ludus Magni patron card ${patronMet ? 'met' : 'failed'}: ${request.patronName}`
    );
    const refusedThumb =
      request.condition === 'verdict' &&
      (request.requiredVerdict === 'slay' ||
        request.requiredVerdict === 'humiliate' ||
        request.requiredVerdict === 'spare')
        ? request.requiredVerdict
        : null;
    const note = patronMet
      ? `${request.patronName} is well pleased: the card was answered and ${request.payDinarii} DA is paid.`
      : refusedThumb
        ? `${request.patronName} asked for the ${refusedThumb} thumb and it was refused; no coin is paid and favor falls.`
        : `${request.patronName}'s condition went unmet; no coin is paid and favor falls.`;
    state = {
      ...state,
      patronRequests: state.patronRequests.map((entry, index) =>
        index === requestIndex
          ? { ...entry, status: patronMet ? ('met' as const) : ('failed' as const), outcomeNote: note }
          : entry
      ),
    };
  }

  // (4) Programme laurels (the literal table): win 3, good grade +1, crowd
  //     demand met +1, Magnificent-or-better defeat +1, patron met +1.
  let laurelsDelta = 0;
  if (isProgramme) {
    if (victory) laurelsDelta += 3;
    if (goodOrBetter) laurelsDelta += 1;
    if (crowdDemandMet) laurelsDelta += 1;
    if (!victory && magnificentOrBetter) laurelsDelta += 1;
    if (patronSettled && patronMet) laurelsDelta += 1;
  }
  if (isProgramme && (laurelsDelta !== 0 || victory)) {
    state = {
      ...state,
      laurels: state.laurels + laurelsDelta,
      playerSeasonWins: state.playerSeasonWins + (victory ? 1 : 0),
    };
  }

  // (5) Short recap for a programme card. A finale settlement below replaces
  //     this with its own season-closing recap.
  if (isProgramme) {
    const parts: string[] = [];
    parts.push(victory ? 'Victory on the sand.' : 'Defeat on the sand.');
    parts.push(`Spectacle ${spectacle}.`);
    if (rivalId) {
      const rivalName =
        typeof outcome.arenaOpponent?.name === 'string' && outcome.arenaOpponent.name
          ? outcome.arenaOpponent.name
          : state.rivals.find((rival) => rival.id === rivalId)?.name ?? 'The rival';
      parts.push(`${rivalName} ${victory ? 'was bested' : 'took the win'}.`);
    }
    if (stipend > 0) parts.push(`Stipend ${signed(stipend)} DA.`);
    if (patronSettled) {
      const request = state.patronRequests[requestIndex];
      parts.push(
        patronMet
          ? `${request?.patronName ?? 'The patron'} paid ${request?.payDinarii ?? 0} DA.`
          : `${request?.patronName ?? 'The patron'} went unpaid.`
      );
    }
    if (laurelsDelta > 0) parts.push(`${signed(laurelsDelta)} laurels.`);
    state = {
      ...state,
      lastResult: {
        cycle,
        title: patronSettled
          ? patronMet
            ? "Patron's card answered"
            : "Patron's card failed"
          : victory
            ? 'Victory on the sand'
            : 'Defeat on the sand',
        detail: parts.join(' '),
        laurelsDelta,
        victory,
      },
    };
  }

  // (6) The Grand Munus: champion/runner-up rewards, titles, honours and the
  //     season-closing recap. Every campaign change goes through the resolver.
  if (card?.kind === 'finale' && state.phase === 'finale' && state.finale) {
    const finale = state.finale;
    const rival = state.rivals.find((entry) => entry.id === finale.rivalId) ?? null;
    const champion = victory;
    const purse = champion ? ARENA_SEASON_CHAMPION_PURSE : ARENA_SEASON_RUNNER_UP_PURSE;
    const fervor = champion ? ARENA_SEASON_CHAMPION_FERVOR : ARENA_SEASON_RUNNER_UP_FERVOR;
    const relationDelta = champion ? 3 : -3;
    const loyaltyDelta = champion ? -2 : 2;
    const delta: WorldEffectDelta = {
      player: { dinarii: purse },
      arena: { crowdFervor: fervor },
    };
    if (rival?.nationId) {
      delta.relation = {
        aId: WORLD_PLAYER_ACTOR_ID,
        bId: rival.nationId,
        delta: relationDelta,
      };
    }
    if (rival?.agentId) {
      delta.agent = { agentId: rival.agentId, loyalty: loyaltyDelta };
    }
    next = applySeasonEffects(
      next,
      delta,
      `Ludus Magni Grand Munus — ${champion ? 'champion' : 'runner-up'}`
    );
    const seasonTitle = titleForSeason(state.seasonIndex);
    const honourTitle = champion
      ? seasonTitle
      : `Runner-up, Ludus Magnus Season ${state.seasonIndex}`;
    const honour: ArenaSeasonHonour = {
      seasonIndex: state.seasonIndex,
      title: honourTitle,
      cycle,
      champion,
    };
    const honours = [honour, ...state.honours].slice(0, ARENA_SEASON_HONOUR_CAP);
    const rivals = champion
      ? state.rivals
      : addRivalTitle(state.rivals, rival?.id ?? finale.rivalId, seasonTitle);
    const opponentName =
      rival?.name ??
      (typeof outcome.arenaOpponent?.name === 'string' ? outcome.arenaOpponent.name : '');
    const note = champion
      ? `Champion of the Ludus Magni, Season ${state.seasonIndex}: ${purse} DA, arena fervor ${signed(fervor)}${rival?.nationId ? `, ${rival.nationName} standing ${signed(relationDelta)}` : ''}${rival?.agentId ? `, ${opponentName}'s patron loyalty ${signed(loyaltyDelta)}` : ''}.`
      : `Runner-up, Ludus Magnus Season ${state.seasonIndex}: ${purse} DA, arena fervor ${signed(fervor)}${rival?.nationId ? `, ${rival.nationName} standing ${signed(relationDelta)}` : ''}${rival?.agentId ? `, ${opponentName}'s patron loyalty ${signed(loyaltyDelta)}` : ''}; ${opponentName || 'the rival'} takes the crown.`;
    const lastSeason: ArenaSeasonResult = {
      seasonIndex: state.seasonIndex,
      cycle,
      champion,
      runnerUp: !champion,
      forfeited: false,
      qualified: true,
      laurels: state.laurels,
      opponentName,
      purse,
      note,
    };
    const detailParts = [note];
    if (stipend > 0) detailParts.push(`Stipend ${signed(stipend)} DA.`);
    const lastResult: ArenaSeasonRecap = {
      cycle,
      title: champion
        ? `Champion of the Ludus Magni, Season ${state.seasonIndex}`
        : `Runner-up of the Ludus Magni, Season ${state.seasonIndex}`,
      detail: detailParts.join(' '),
      laurelsDelta: 0,
      victory: champion,
    };
    return {
      ...next,
      arenaSeason: {
        ...state,
        rivals,
        honours,
        finale: null,
        phase: 'closed',
        lastSeason,
        lastResult,
        // Let the very next step (even later in this same cycle) recycle the
        // closed season into the next one; a second call then sees the new
        // season stamped with the cycle and is inert.
        lastStepCycle: Math.min(state.lastStepCycle, nonNegativeFinite(cycle - 1)),
      },
    };
  }

  return { ...next, arenaSeason: state };
}
