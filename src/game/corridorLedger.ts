/**
 * The Corridor Ledger — geopolitical pressure over the six trade chokepoints.
 *
 * Six straits and canals (Gibraltar, Bosphorus, Suez, Hormuz, Malacca, Panama)
 * are modelled as transit lists over the existing ten nations. A trade route's
 * corridors are the intersection of its two endpoints' transit lists:
 *
 *  - a lane whose endpoints share a chokepoint is a sea lane and is severed
 *    while any of those chokepoints is closed;
 *  - a pair with no shared chokepoint (Eurasia↔São Paulo, Eurasia↔Canberra, …)
 *    trades overland: it is immune to naval closure but yields a flat −35%.
 *
 * Each cycle `stepCorridors` lets a hostile naval power (`garrisonPower ≥ 3`)
 * close at most one open corridor it transits, for three cycles. Roughly two
 * cycles in five produce a closure, so fronts stack to two or three live
 * closures. `advanceGlobalCycle` runs the step before `refreshTradeRoutes`, so
 * the severed lanes flip to `active: false` (dark red on the War Table) and
 * stop paying income in the same cycle. Each live closure adds +6 threat in
 * `assessImperialThreat`, feeding the existing imperial-mission leash.
 *
 * Reopening uses verbs that already exist: ally the closer, subjugate it, or
 * outlast the three-cycle term. A closer that is no longer a hostile naval
 * power lifts its closure on the next step.
 *
 * Everything here is pure and deterministic (seeded by cycle, as with
 * `stepInfrastructureThreats`), so it can be tested without the UI.
 */
import type { CampaignState, CorridorId, CorridorState, TradeRoute } from './types';

/**
 * Local mulberry32 (identical to `lifeSimEngine.mulberry32`). Kept local so
 * this module stays a dependency-free leaf that `livingWorld/model.ts` can
 * import without pulling the central engine into the living-world resolver.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CorridorDef {
  id: CorridorId;
  /** Latin name used in briefings and the Codex. */
  name: string;
  /** Plain-English water on the map. */
  sea: string;
  lat: number;
  lng: number;
  /** Nations whose shipping transits this chokepoint. */
  transits: readonly string[];
}

/** The six chokepoints, anchored on real coordinates, in Roman dress. */
export const CORRIDOR_DEFS: readonly CorridorDef[] = [
  {
    id: 'gibraltar',
    name: 'Fretum Gaditanum',
    sea: 'Strait of Gibraltar',
    lat: 35.9,
    lng: -5.6,
    transits: ['north_atlantic', 'europa', 'nigeria', 'southern_dominion'],
  },
  {
    id: 'bosphorus',
    name: 'Bosporus',
    sea: 'Bosphorus',
    lat: 41.1,
    lng: 29.1,
    transits: ['europa', 'eurasia', 'mediterranean'],
  },
  {
    id: 'suez',
    name: 'Rubrum Mare',
    sea: 'Suez Canal',
    lat: 30.0,
    lng: 32.5,
    transits: ['europa', 'mediterranean', 'india', 'china', 'nigeria'],
  },
  {
    id: 'hormuz',
    name: 'Sinus Persicus',
    sea: 'Strait of Hormuz',
    lat: 26.6,
    lng: 56.3,
    transits: ['eurasia', 'india', 'china'],
  },
  {
    id: 'malacca',
    name: 'Fretum Malaccae',
    sea: 'Strait of Malacca',
    lat: 1.4,
    lng: 103.4,
    transits: ['china', 'pacific', 'india', 'australia'],
  },
  {
    id: 'panama',
    name: 'Isthmus Panamensis',
    sea: 'Panama Canal',
    lat: 9.1,
    lng: -79.7,
    transits: ['north_atlantic', 'pacific', 'southern_dominion'],
  },
];

export const CORRIDOR_IDS: readonly CorridorId[] = CORRIDOR_DEFS.map((def) => def.id);

/** How many cycles a closure lasts before the chokepoint reopens. */
export const CORRIDOR_CLOSURE_CYCLES = 3;
/** Chance per cycle that a hostile naval power closes one corridor (~2 in 5). */
export const CORRIDOR_CLOSURE_CHANCE = 0.4;
/** Minimum garrisonPower for a hostile nation to project sea power. */
export const NAVAL_GARRISON_MIN = 3;
/** Threat added per live corridor closure (feeds the imperial-mission leash). */
export const CORRIDOR_THREAT_PER_CLOSURE = 6;
/** Yield multiplier for overland lanes with no shared chokepoint (−35%). */
export const OVERLAND_YIELD_MULTIPLIER = 0.65;

function openCorridor(id: CorridorId): CorridorState {
  return { id, closedBy: null, closedAtCycle: null, reopensAtCycle: null };
}

export function corridorDef(id: CorridorId): CorridorDef | undefined {
  return CORRIDOR_DEFS.find((def) => def.id === id);
}

/** All six chokepoints, open — the legacy-save and fresh-campaign default. */
export function createInitialCorridors(): CorridorState[] {
  return CORRIDOR_DEFS.map((def) => openCorridor(def.id));
}

/**
 * Repair an arbitrary persisted `campaign.corridors` value: always six records
 * in canonical order, unknown ids dropped, duplicates ignored, malformed
 * closures reopened. A valid closure needs a named closer and a bounded term
 * (`reopensAtCycle > closedAtCycle`).
 */
export function normalizeCorridors(raw: unknown): CorridorState[] {
  const byId = new Map<CorridorId, CorridorState>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue;
      const record = item as Record<string, unknown>;
      const id = record.id;
      if (typeof id !== 'string' || !CORRIDOR_IDS.includes(id as CorridorId)) continue;
      if (byId.has(id as CorridorId)) continue;
      const closedBy =
        typeof record.closedBy === 'string' && record.closedBy.length > 0 && record.closedBy.length <= 64
          ? record.closedBy
          : null;
      const closedAtCycle =
        typeof record.closedAtCycle === 'number' && Number.isFinite(record.closedAtCycle)
          ? Math.max(0, Math.floor(record.closedAtCycle))
          : null;
      const reopensAtCycle =
        typeof record.reopensAtCycle === 'number' && Number.isFinite(record.reopensAtCycle)
          ? Math.max(0, Math.floor(record.reopensAtCycle))
          : null;
      if (
        closedBy !== null &&
        closedAtCycle !== null &&
        reopensAtCycle !== null &&
        reopensAtCycle > closedAtCycle
      ) {
        byId.set(id as CorridorId, {
          id: id as CorridorId,
          closedBy,
          closedAtCycle,
          reopensAtCycle,
        });
      }
    }
  }
  return CORRIDOR_DEFS.map((def) => byId.get(def.id) ?? openCorridor(def.id));
}

/** The chokepoints a nation's shipping transits. */
export function corridorIdsForNation(nationId: string): CorridorId[] {
  return CORRIDOR_DEFS.filter((def) => def.transits.includes(nationId)).map((def) => def.id);
}

/**
 * The corridors a lane must pass through: the intersection of both endpoints'
 * transit lists. An empty list means the pair trades overland.
 */
export function routeCorridorIds(fromNationId: string, toNationId: string): CorridorId[] {
  const fromTransits = new Set(corridorIdsForNation(fromNationId));
  if (fromTransits.size === 0) return [];
  return corridorIdsForNation(toNationId).filter((id) => fromTransits.has(id));
}

export function isOverlandRoute(fromNationId: string, toNationId: string): boolean {
  return routeCorridorIds(fromNationId, toNationId).length === 0;
}

/** Sea lanes pay full yield; overland pairs pay a flat −35%. */
export function corridorYieldMultiplier(fromNationId: string, toNationId: string): number {
  return isOverlandRoute(fromNationId, toNationId) ? OVERLAND_YIELD_MULTIPLIER : 1;
}

function isHostileNavalPower(nation: CampaignState['nations'][number]): boolean {
  return nation.stance === 'hostile' && nation.garrisonPower >= NAVAL_GARRISON_MIN;
}

function closureStillApplies(campaign: CampaignState, entry: CorridorState): boolean {
  if (!entry.closedBy || entry.reopensAtCycle === null) return false;
  if (campaign.cycle >= entry.reopensAtCycle) return false;
  const closer = campaign.nations.find((nation) => nation.id === entry.closedBy);
  return closer !== undefined && isHostileNavalPower(closer);
}

/**
 * Closures that are live right now: not yet expired at `campaign.cycle` and
 * still enforced by a hostile naval power. Allying or subjugating the closer
 * lifts its closure without waiting for the three-cycle term.
 */
export function effectiveClosures(campaign: CampaignState): CorridorState[] {
  return normalizeCorridors(campaign.corridors).filter((entry) =>
    closureStillApplies(campaign, entry)
  );
}

export function closedCorridorCount(campaign: CampaignState): number {
  return effectiveClosures(campaign).length;
}

/** Threat score contributed by live closures (+6 each). */
export function corridorThreatBonus(campaign: CampaignState): number {
  return closedCorridorCount(campaign) * CORRIDOR_THREAT_PER_CLOSURE;
}

/** True when a lane transits at least one currently closed chokepoint. */
export function isRouteClosedByCorridor(
  campaign: CampaignState,
  route: Pick<TradeRoute, 'fromNationId' | 'toNationId'>
): boolean {
  const ids = routeCorridorIds(route.fromNationId, route.toNationId);
  if (ids.length === 0) return false; // overland lanes are immune to naval closure
  const closed = new Set(effectiveClosures(campaign).map((entry) => entry.id));
  return ids.some((id) => closed.has(id));
}

export function isCorridorClosed(campaign: CampaignState, id: CorridorId): boolean {
  return effectiveClosures(campaign).some((entry) => entry.id === id);
}

/**
 * One cycle of the Corridor Ledger (pure; seeded by cycle).
 *
 * 1. Lift closures whose three-cycle term has expired or whose closer is no
 *    longer a hostile naval power (allied, subjugated, disarmed).
 * 2. With probability `CORRIDOR_CLOSURE_CHANCE`, one hostile naval power
 *    closes one open corridor it transits, for `CORRIDOR_CLOSURE_CYCLES`.
 *    At most one new closure per cycle; existing closures may stack.
 */
export function stepCorridors(campaign: CampaignState): CampaignState {
  const current = normalizeCorridors(campaign.corridors);
  let lifted = false;
  let corridors = current.map((entry) => {
    if (!entry.closedBy) return entry;
    if (closureStillApplies(campaign, entry)) return entry;
    lifted = true;
    return openCorridor(entry.id);
  });

  const navalPowers = campaign.nations.filter(isHostileNavalPower);
  if (navalPowers.length === 0) {
    return lifted ? { ...campaign, corridors } : campaign;
  }

  const seed =
    campaign.cycle * 7919 +
    navalPowers.reduce((sum, nation) => sum + nation.garrisonPower, 0) * 131 +
    navalPowers.length * 17;
  const rng = mulberry32(seed);
  if (rng() >= CORRIDOR_CLOSURE_CHANCE) {
    return lifted ? { ...campaign, corridors } : campaign;
  }

  const closer = navalPowers[Math.floor(rng() * navalPowers.length)];
  const openTargets = CORRIDOR_DEFS.filter(
    (def) =>
      def.transits.includes(closer.id) &&
      !corridors.some((entry) => entry.id === def.id && entry.closedBy !== null)
  );
  if (openTargets.length === 0) {
    return lifted ? { ...campaign, corridors } : campaign;
  }
  const target = openTargets[Math.floor(rng() * openTargets.length)];
  corridors = corridors.map((entry) =>
    entry.id === target.id
      ? {
          id: entry.id,
          closedBy: closer.id,
          closedAtCycle: campaign.cycle,
          reopensAtCycle: campaign.cycle + CORRIDOR_CLOSURE_CYCLES,
        }
      : entry
  );
  return { ...campaign, corridors };
}

/**
 * A briefing sentence for closures opened on `campaign.cycle` (empty when none).
 * Called on the post-step, pre-increment state inside `advanceGlobalCycle`.
 */
export function corridorClosureNotice(campaign: CampaignState): string {
  const fresh = normalizeCorridors(campaign.corridors).filter(
    (entry) => entry.closedBy !== null && entry.closedAtCycle === campaign.cycle
  );
  if (fresh.length === 0) return '';
  return fresh
    .map((entry) => {
      const def = corridorDef(entry.id);
      const closer = campaign.nations.find((nation) => nation.id === entry.closedBy);
      return `${closer?.name ?? entry.closedBy} has closed the ${def?.name ?? entry.id} (${def?.sea ?? entry.id}) for ${CORRIDOR_CLOSURE_CYCLES} cycles — lanes transiting it are severed (+${CORRIDOR_THREAT_PER_CLOSURE} threat per closed corridor).`;
    })
    .join(' ');
}

/** Names of the corridors a lane transits, for briefings and diagnostics. */
export function routeCorridorNames(fromNationId: string, toNationId: string): string[] {
  return routeCorridorIds(fromNationId, toNationId).map(
    (id) => corridorDef(id)?.name ?? id
  );
}
