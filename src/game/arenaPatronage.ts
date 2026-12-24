/**
 * Ludus Magni patronage (Wave 6 §1.3) — the named citizens and thrones who pay
 * for a card, the condition attached to that pay, and the favor it moves.
 *
 * Every draw is a hash of the season, cycle, patron kind and the patron/rival
 * ids: no clock, no `Math.random`. Generation is pure and total on partial
 * campaign state; the season engine owns when requests are posted, staged,
 * settled and lapsed.
 */
import { hashString32, WORLD_PLAYER_ACTOR_ID } from './livingWorld/model';
import { ARENA_STIPULATIONS, arenaStipulationById } from './arenaStipulations';
import type {
  ArenaPatronCondition,
  ArenaPatronKind,
  ArenaPatronRequest,
  ArenaStipulationId,
  CampaignState,
  CombatOutcome,
  RivalChampion,
  SpectacleVerdict,
  WorldEffectDelta,
} from './types';

export const PATRON_REQUEST_LIMIT = 4;
export const PATRON_SUCCESS_FAVOR = 4;
export const PATRON_FAILURE_FAVOR = 2;
/**
 * W2-MACH-97-01 — a named patron's thumb is personal. Refusing a `verdict`
 * condition (another thumb, or no thumb at all) costs this much favor instead
 * of the ordinary `PATRON_FAILURE_FAVOR`; the other conditions stay at −2.
 */
export const PATRON_DEFIANCE_FAVOR = 4;
export const PATRON_PAY_RANGE = { min: 40, max: 90 } as const;

const CONDITIONS: readonly ArenaPatronCondition[] = ['victory', 'spectacle', 'crowd_demand'];
/** The fourth, rarer condition: the patron names the thumb they want. */
const VERDICT_CONDITION: ArenaPatronCondition = 'verdict';
/** One card in four names a thumb; the other three keep their historical seed draw. */
const VERDICT_CONDITION_RATE = 4;
const PATRON_VERDICT_CHOICES: readonly SpectacleVerdict[] = ['slay', 'humiliate', 'spare'];
const SPECTACLE_THRESHOLDS = [60, 65, 70] as const;

const finite = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const intOr = (value: unknown, fallback = 0): number =>
  Number.isFinite(value) ? Math.trunc(value as number) : fallback;

const mod = (value: number, length: number): number =>
  length <= 0 ? 0 : ((value % length) + length) % length;

interface PatronCandidate {
  kind: ArenaPatronKind;
  id: string;
  name: string;
  label: string;
}

function text(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

/** Distinct agent candidates, sorted by id so input order cannot change a draw. */
function agentCandidates(campaign: CampaignState): PatronCandidate[] {
  const agents = Array.isArray(campaign?.autonomousAgents) ? campaign.autonomousAgents : [];
  const seen = new Set<string>();
  const out: PatronCandidate[] = [];
  for (const agent of agents) {
    if (!agent || typeof agent.id !== 'string' || agent.id.length === 0) continue;
    if (seen.has(agent.id)) continue;
    seen.add(agent.id);
    const name = text(agent.name, text(agent.designation, 'A Citizen of Atlantis'));
    const label = text(agent.officeTitle, text(agent.designation, 'Arena Patron'));
    out.push({ kind: 'agent', id: agent.id, name, label });
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Distinct nation candidates, sorted by id. */
function nationCandidates(campaign: CampaignState): PatronCandidate[] {
  const nations = Array.isArray(campaign?.nations) ? campaign.nations : [];
  const seen = new Set<string>();
  const out: PatronCandidate[] = [];
  for (const nation of nations) {
    if (!nation || typeof nation.id !== 'string' || nation.id.length === 0) continue;
    if (seen.has(nation.id)) continue;
    seen.add(nation.id);
    const name = text(nation.name, nation.id);
    out.push({ kind: 'nation', id: nation.id, name, label: name });
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** Existing season requests, guarded and filtered to a usable array. */
function priorRequests(campaign: CampaignState): ArenaPatronRequest[] {
  const list = campaign?.arenaSeason?.patronRequests;
  return Array.isArray(list)
    ? list.filter((request): request is ArenaPatronRequest => Boolean(request))
    : [];
}

/**
 * The patron of the most recent earlier request of this kind. When the
 * request list has no earlier cycle for this kind, nothing is avoided.
 */
function previousPatronId(
  requests: readonly ArenaPatronRequest[],
  kind: ArenaPatronKind,
  cycle: number
): string | null {
  let bestCycle = -Infinity;
  let bestId: string | null = null;
  for (const request of requests) {
    if (!request || request.patronKind !== kind) continue;
    if (typeof request.patronId !== 'string' || request.patronId.length === 0) continue;
    const requestCycle = finite(request.cycle, NaN);
    if (!Number.isFinite(requestCycle) || requestCycle >= cycle) continue;
    if (requestCycle > bestCycle) {
      bestCycle = requestCycle;
      bestId = request.patronId;
    }
  }
  return bestId;
}

function choosePatron(
  candidates: readonly PatronCandidate[],
  seed: string,
  avoidIds: readonly (string | null)[]
): PatronCandidate | null {
  if (candidates.length === 0) return null;
  let index = hashString32(seed) % candidates.length;
  const avoided = new Set(avoidIds.filter((id): id is string => typeof id === 'string'));
  if (avoided.size > 0) {
    for (let step = 0; step < candidates.length; step += 1) {
      const candidate = candidates[(index + step) % candidates.length];
      if (!avoided.has(candidate.id)) {
        index = (index + step) % candidates.length;
        break;
      }
    }
  }
  return candidates[index] ?? null;
}

/** Distinct, valid rivals in caller (roster) order. */
function usableRivals(rivals: readonly RivalChampion[]): RivalChampion[] {
  if (!Array.isArray(rivals)) return [];
  const seen = new Set<string>();
  const out: RivalChampion[] = [];
  for (const rival of rivals) {
    if (!rival || typeof rival.id !== 'string' || rival.id.length === 0) continue;
    if (seen.has(rival.id)) continue;
    seen.add(rival.id);
    out.push(rival);
  }
  return out;
}

/** Rivals headlining the most recent earlier cycle, so the next card avoids them. */
function previousCycleRivalIds(
  requests: readonly ArenaPatronRequest[],
  cycle: number
): Set<string> {
  let bestCycle = -Infinity;
  const atBest: string[] = [];
  for (const request of requests) {
    if (!request || typeof request.rivalId !== 'string' || request.rivalId.length === 0) continue;
    const requestCycle = finite(request.cycle, NaN);
    if (!Number.isFinite(requestCycle) || requestCycle >= cycle) continue;
    if (requestCycle > bestCycle) {
      bestCycle = requestCycle;
      atBest.length = 0;
      atBest.push(request.rivalId);
    } else if (requestCycle === bestCycle) {
      atBest.push(request.rivalId);
    }
  }
  return new Set(atBest);
}

/**
 * Post up to two patron requests for one programme cycle: one named citizen
 * (agent) and one named nation, headlined by distinct rivals. An empty rival
 * roster yields no requests. The same campaign state always yields the same
 * requests.
 */
export function generatePatronRequests(
  campaign: CampaignState,
  seasonIndex: number,
  cycle: number,
  rivals: readonly RivalChampion[]
): ArenaPatronRequest[] {
  const season = intOr(seasonIndex, 0);
  const atCycle = intOr(cycle, 0);
  const roster = usableRivals(rivals);
  if (roster.length === 0) return [];

  const prior = priorRequests(campaign);
  const agentPool = agentCandidates(campaign);
  const nationPool = nationCandidates(campaign);

  // Rotation anchored to the season start when the season state knows it, so
  // two requests per cycle cover all four rivals across a three-cycle season.
  const state = campaign?.arenaSeason;
  const sameSeason = Boolean(state) && finite(state?.seasonIndex, -1) === season;
  const startCycle = sameSeason ? intOr(state?.startCycle, atCycle) : atCycle;
  const offset = Math.max(0, atCycle - startCycle);
  const rotation = mod((season - 1) + offset * 2, roster.length);
  const rotated = roster.map((_, index) => roster[(rotation + index) % roster.length]);
  const previousRivals = previousCycleRivalIds(prior, atCycle);
  const pickedRivals: RivalChampion[] = [];

  const pickRival = (): RivalChampion | null => {
    const fresh = rotated.find(
      (rival) => !pickedRivals.includes(rival) && !previousRivals.has(rival.id)
    );
    if (fresh) return fresh;
    return rotated.find((rival) => !pickedRivals.includes(rival)) ?? null;
  };

  const existingIds = new Set<string>();
  for (const request of prior) {
    if (request && typeof request.id === 'string') existingIds.add(request.id);
  }

  const makeRequest = (
    candidate: PatronCandidate,
    rival: RivalChampion
  ): ArenaPatronRequest => {
    const baseId = `arena_patron_s${season}_c${atCycle}_${candidate.kind}`;
    let id = baseId;
    let suffix = 2;
    while (existingIds.has(id)) {
      id = `${baseId}_${suffix}`;
      suffix += 1;
    }
    existingIds.add(id);

    const patronSeed = `${season}|${atCycle}|${candidate.kind}|${candidate.id}|${rival.id}`;
    const seed = (label: string): number => hashString32(`arena_patron:${patronSeed}:${label}`);

    const stipulationId =
      ARENA_STIPULATIONS[seed('stipulation') % ARENA_STIPULATIONS.length]
        .id as ArenaStipulationId;
    const baseCondition = CONDITIONS[seed('condition') % CONDITIONS.length];
    // W2-MACH-97-01: a second hash of the same seed decides whether this card
    // asks for a named thumb instead. The draw is seed-only (no clock, no RNG)
    // and the three ordinary conditions keep the condition they always drew.
    const namesThumb = seed('verdict') % VERDICT_CONDITION_RATE === 0;
    const condition: ArenaPatronCondition = namesThumb ? VERDICT_CONDITION : baseCondition;
    const requiredVerdict: SpectacleVerdict | null = namesThumb
      ? PATRON_VERDICT_CHOICES[seed('requiredVerdict') % PATRON_VERDICT_CHOICES.length]
      : null;
    const minSpectacle =
      condition === 'spectacle'
        ? SPECTACLE_THRESHOLDS[seed('minSpectacle') % SPECTACLE_THRESHOLDS.length]
        : 0;
    const paySpan = PATRON_PAY_RANGE.max - PATRON_PAY_RANGE.min + 1;
    const payDinarii = PATRON_PAY_RANGE.min + (seed('pay') % paySpan);

    return {
      id,
      seasonIndex: season,
      cycle: atCycle,
      expiresCycle: atCycle,
      patronKind: candidate.kind,
      patronId: candidate.id,
      patronName: candidate.name,
      patronLabel: candidate.label,
      rivalId: rival.id,
      stipulationId,
      condition,
      ...(requiredVerdict ? { requiredVerdict } : {}),
      minSpectacle,
      payDinarii,
      favor: PATRON_SUCCESS_FAVOR,
      status: 'open',
      outcomeNote: '',
    };
  };

  const requests: ArenaPatronRequest[] = [];
  const pickSeed = (kind: ArenaPatronKind, pool: readonly PatronCandidate[]): string =>
    `arena_patron_pick:${season}|${atCycle}|${kind}|${pool.map((c) => c.id).join('|')}`;

  const agentRival = pickRival();
  const agent = choosePatron(agentPool, pickSeed('agent', agentPool), [
    previousPatronId(prior, 'agent', atCycle),
  ]);
  if (agent && agentRival) {
    pickedRivals.push(agentRival);
    requests.push(makeRequest(agent, agentRival));
  }

  const nationRival = pickRival();
  const nation = choosePatron(nationPool, pickSeed('nation', nationPool), [
    previousPatronId(prior, 'nation', atCycle),
    agent?.id ?? null,
  ]);
  if (nation && nationRival) {
    pickedRivals.push(nationRival);
    requests.push(makeRequest(nation, nationRival));
  }

  return requests.slice(0, PATRON_REQUEST_LIMIT);
}

/**
 * Evaluate a posted condition against a settled arena outcome. Every condition
 * requires a victory; `spectacle` reads the graded 0–100 score,
 * `crowd_demand` requires the live demand to have been met, and `verdict`
 * requires the thumb the patron named (a missing or bogus named thumb never
 * pays — fail closed).
 */
export function evaluatePatronRequest(
  request: ArenaPatronRequest,
  outcome: Pick<CombatOutcome, 'victory' | 'spectacle' | 'crowdDemandMet'> & {
    spectacleVerdict?: SpectacleVerdict;
  }
): boolean {
  if (!request || !outcome || outcome.victory !== true) return false;
  if (request.condition === 'victory') return true;
  if (request.condition === 'spectacle') {
    const min = Math.max(0, finite(request.minSpectacle, 0));
    return finite(outcome.spectacle, 0) >= min;
  }
  if (request.condition === 'crowd_demand') return outcome.crowdDemandMet === true;
  if (request.condition === 'verdict') {
    const named = request.requiredVerdict;
    return (
      (named === 'slay' || named === 'humiliate' || named === 'spare') &&
      outcome.spectacleVerdict === named
    );
  }
  return false;
}

/** The favor target of a patron request: agent loyalty or a throne relation. */
function favorEffect(request: ArenaPatronRequest, delta: number): WorldEffectDelta {
  if (!request || typeof request.patronId !== 'string' || request.patronId.length === 0) {
    return {};
  }
  const amount = intOr(delta, 0);
  if (amount === 0) return {};
  if (request.patronKind === 'agent') {
    return { agent: { agentId: request.patronId, loyalty: amount } };
  }
  if (request.patronKind === 'nation') {
    return {
      relation: {
        aId: WORLD_PLAYER_ACTOR_ID,
        bId: request.patronId,
        delta: amount,
      },
    };
  }
  return {};
}

/**
 * The consequence of a settled patron request. On success the patron pays
 * `payDinarii` into the player's purse and gains `favor` with its target; on
 * failure nobody pays and the same target loses `PATRON_FAILURE_FAVOR` — or
 * `PATRON_DEFIANCE_FAVOR` when the refused condition was a named thumb.
 */
export function patronRequestEffect(
  request: ArenaPatronRequest,
  met: boolean
): WorldEffectDelta {
  if (!request) return {};
  const effect: WorldEffectDelta = {};
  if (met === true) {
    const pay = finite(request.payDinarii, 0);
    if (pay !== 0) effect.player = { dinarii: Math.trunc(pay) };
  }
  const failureFavor =
    request.condition === 'verdict' ? PATRON_DEFIANCE_FAVOR : PATRON_FAILURE_FAVOR;
  const favor = favorEffect(request, met === true ? request.favor : -failureFavor);
  if (favor.agent) effect.agent = favor.agent;
  if (favor.relation) effect.relation = favor.relation;
  return effect;
}

/** An expired request lapses unpaid and the patron's favor drops by 2. */
export function lapsePatronRequestEffect(request: ArenaPatronRequest): WorldEffectDelta {
  if (!request) return {};
  return favorEffect(request, -PATRON_FAILURE_FAVOR);
}

/** Readable one-line condition for the board and the bout HUD. */
export function patronRequestConditionLine(request: ArenaPatronRequest): string {
  if (!request) return '';
  const label = arenaStipulationById(request.stipulationId)?.label ?? 'the stipulated sand';
  if (request.condition === 'spectacle') {
    const min = Math.max(0, Math.trunc(finite(request.minSpectacle, 0)));
    return `Win under ${label} with spectacle ${min}+`;
  }
  if (request.condition === 'crowd_demand') {
    return `Win under ${label} and satisfy the mob's demand`;
  }
  if (request.condition === 'verdict') {
    const named = request.requiredVerdict;
    if (named === 'slay' || named === 'humiliate' || named === 'spare') {
      return `Win under ${label} and give the thumb they ask: ${named}`;
    }
    return `Win under ${label} and give the thumb they ask`;
  }
  return `Win under ${label}`;
}

/**
 * W2-PSY-98A — the patron request that is on the sand right now, shaped for
 * the bout HUD (the card bill and the victory sheet). Read-only: it reads the
 * one `staged` request from `arenaSeason.patronRequests` and hands back its
 * `requestId` — the same key `combat.arenaSeasonCard.patronRequestId` carries —
 * so the arena can show the ask only when the staged card is the one being
 * fought. `requiredVerdict` is the named thumb of a `verdict` condition (or
 * null for every other condition and for legacy nameless rows).
 */
export interface StagedPatronAsk {
  requestId: string;
  patronName: string;
  conditionLine: string;
  requiredVerdict: SpectacleVerdict | null;
}

export function stagedPatronAsk(campaign: CampaignState): StagedPatronAsk | null {
  const requests = campaign?.arenaSeason?.patronRequests;
  if (!Array.isArray(requests)) return null;
  const request = requests.find((entry) => entry && entry.status === 'staged');
  if (!request) return null;
  const named = request.requiredVerdict;
  const requiredVerdict =
    request.condition === 'verdict' && (named === 'slay' || named === 'humiliate' || named === 'spare')
      ? named
      : null;
  return {
    requestId: request.id,
    patronName: request.patronName,
    conditionLine: patronRequestConditionLine(request),
    requiredVerdict,
  };
}
