/**
 * The living world's persisted model: one container (`LivingWorldState`) on
 * `CampaignState`, its pair keys, its selectors, its save normalizer and — the
 * load-bearing piece — the single resolver that applies every consequence.
 *
 * This module is deliberately free of central-engine imports: it reads and
 * repairs data, exposes pure selectors, and applies a declarative
 * `WorldEffectDelta` with clamps. The feature engines (nation and character
 * agency, the cycle step) sit on top of this file and never write campaign
 * state themselves; they only describe effects.
 *
 * Two invariants live here (spec §3.2, §3.5):
 * 1. `applyWorldEffects` is the only writer of `dinarii`, `dominance`,
 *    `nations[].stability`, the relation/bond ledgers, agent morale and
 *    `arenaRecord.crowdFervor`.
 * 2. A repair is not a replay: normalization never applies a stored effect.
 */
import {
  WORLD_PLAYER_ACTOR_ID,
  type AllianceOfferPayload,
  type ArenaCategory,
  type ArenaRecord,
  type AutonomousAgent,
  type BorderRaidPayload,
  type CampaignState,
  type CharacterBond,
  type EnvoyLetterPayload,
  type LivingWorldState,
  type NpcScandalPayload,
  type NationRelation,
  type NationStance,
  type ProgressionStage,
  type StandingMission,
  type WorldCommand,
  type WorldDispatch,
  type WorldDispatchBase,
  type WorldDispatchKind,
  type WorldDispatchSource,
  type WorldDispatchStatus,
  type WorldDispatchResult,
  type WorldEffectDelta,
  type WorldParticipant,
  type WorldResponse,
} from '../types';
import { challengeStakeEffect } from '../championCourt';
import { isRouteClosedByCorridor } from '../corridorLedger';

/** The player's actor id — the throne answers as `imperium`, never a nation id. */
export { WORLD_PLAYER_ACTOR_ID };

/**
 * Hard caps; a save must never grow without bound (spec §3.4, §4.7).
 * Exported so the guide, the inbox and the tests quote the engine's numbers
 * rather than their own copies.
 */
export const WORLD_LIMITS = {
  /** Unanswered dispatches before the planners go quiet. */
  maxPending: 3,
  /** Live (`pending` + `accepted`) dispatches kept at once. */
  maxActive: 8,
  /** Consequence records kept, newest first. */
  maxHistory: 20,
  maxRelations: 64,
  maxBonds: 32,
  /** A dispatch always lapses two cycles after it appears. */
  ttlCycles: 2,
  /** Plural effect groups written by one response (see `WorldExtraEffects`). */
  maxEffectGroup: 4,
} as const;

const MAX_ACTIVE_DISPATCHES = WORLD_LIMITS.maxActive;
const MAX_HISTORY = WORLD_LIMITS.maxHistory;
const MAX_RELATIONS = WORLD_LIMITS.maxRelations;
const MAX_BONDS = WORLD_LIMITS.maxBonds;
/** A dispatch always offers a real choice. */
const MIN_RESPONSES = 2;
const MAX_RESPONSES = 4;
/** Defensive caps for nested arrays the schema leaves open-ended. */
const MAX_PARTICIPANTS = 8;
const MAX_COMMANDS = 8;
const MAX_LINKED_ROUTES = 12;

/** Effect deltas are stored, not applied; clamp them to a sane magnitude. */
const MAX_STAT_DELTA = 100;
const MAX_MONEY_DELTA = 1_000_000;
const MAX_AMOUNT_DINARII = 100_000;
const MAX_STRONGHOLD_CYCLES = 1000;

type RawRecord = Record<string, unknown>;

const DISPATCH_SOURCES: ReadonlySet<string> = new Set<WorldDispatchSource>(['nation', 'character']);
const DISPATCH_STATUSES: ReadonlySet<string> = new Set<WorldDispatchStatus>([
  'pending',
  'accepted',
  'resolved',
  'lapsed',
]);
const DISPATCH_KINDS: ReadonlySet<string> = new Set<WorldDispatchKind>([
  'tribute_demand',
  'border_raid',
  'inter_nation_war',
  'npc_petition',
  'npc_rivalry',
  'arena_challenge',
  'alliance_offer',
  'npc_scandal',
  'envoy_letter',
]);
const ENVOY_LETTER_TONES: ReadonlySet<string> = new Set([
  'triumph',
  'win',
  'dull_win',
  'brave_loss',
  'disgrace',
]);
const NATION_STANCES: ReadonlySet<string> = new Set<NationStance>([
  'hostile',
  'neutral',
  'allied',
  'subjugated',
]);
const PARTICIPANT_KINDS: ReadonlySet<string> = new Set(['nation', 'agent']);
const PARTICIPANT_ROLES: ReadonlySet<string> = new Set(['actor', 'target', 'third_party']);
const PETITION_KINDS: ReadonlySet<string> = new Set(['stipend', 'patronage', 'mercy', 'denounce']);
const RIVALRY_ASKS: ReadonlySet<string> = new Set(['demote', 'expose', 'sabotage_mission']);
const CHALLENGE_TARGETS: ReadonlySet<string> = new Set(['player', 'heir', 'spouse']);
const CHALLENGE_STAKES: ReadonlySet<string> = new Set(['crowd_favour', 'purse', 'honour']);
const ALLIANCE_TERMS: ReadonlySet<string> = new Set(['pact', 'trade', 'tribute']);
/** Runtime mirror of the `ArenaCategory` union (types.ts has no runtime list). */
const ARENA_CATEGORIES: ReadonlySet<string> = new Set<ArenaCategory>([
  'beast_venatio',
  'hybrid_spectacle',
  'child_ludus',
  'spouse_arena',
  'slave_ludus',
  'monstrum_match',
  'pram_spectacle',
  'poultry_spectacle',
  'ludi_asyli',
  'captivi_arena',
  'unterkind_practice',
  'cruelty_match',
]);

// ---------------------------------------------------------------------------
// Scalar coercion (total: every helper returns a value for any input)
// ---------------------------------------------------------------------------

function isRawRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function truncOr(value: unknown, fallback: number): number {
  return isFiniteNumber(value) ? Math.trunc(value) : fallback;
}

/** A non-negative integer (`cycle`-like counters). */
function countOr(value: unknown, fallback = 0): number {
  return Math.max(0, truncOr(value, fallback));
}

/** A 1-based cycle: never zero, because cycle 0 does not exist. */
function cycleOr(value: unknown, fallback: number): number {
  return Math.max(1, truncOr(value, fallback));
}

function uint32Or(value: unknown, fallback = 0): number {
  return isFiniteNumber(value) ? Math.trunc(value) >>> 0 : fallback;
}

function stringOr(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

/** A required identifier: non-empty, else caller drops the record. */
function idOr(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function nullableCycle(value: unknown): number | null {
  return isFiniteNumber(value) && value > 0 ? Math.trunc(value) : null;
}

/** A stored numeric delta, integer-clamped; `undefined` means "no change". */
function deltaOr(value: unknown, min: number, max: number): number | undefined {
  return isFiniteNumber(value) ? clamp(Math.trunc(value), min, max) : undefined;
}

function stringList(value: unknown, cap: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const list: string[] = [];
  for (const entry of value) {
    const id = idOr(entry);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    list.push(id);
    if (list.length >= cap) break;
  }
  return list;
}

// ---------------------------------------------------------------------------
// Pairs and the empty container
// ---------------------------------------------------------------------------

/**
 * The canonical unordered pair key: ids sorted by code unit and joined by `|`.
 * `'imperium'` is a legal member on either side.
 */
export function worldPairKey(aId: string, bId: string): string {
  return aId <= bId ? `${aId}|${bId}` : `${bId}|${aId}`;
}

/**
 * Repair a persisted pair key: `a|b` with exactly two distinct ids in sorted
 * order. An unsorted key is re-canonicalized; a malformed key is dropped.
 */
function pairKeyOr(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const parts = value.split('|');
  if (parts.length !== 2) return null;
  const [aId, bId] = parts;
  if (!aId || !bId || aId === bId) return null;
  return worldPairKey(aId, bId);
}

/** A pristine container: `version: 1`, `seq: 0`, empty arrays, never stepped. */
export function createEmptyLivingWorld(): LivingWorldState {
  return {
    version: 1,
    seq: 0,
    dispatches: [],
    history: [],
    relations: [],
    bonds: [],
    lastStepCycle: 0,
  };
}

/**
 * The reader every engine uses. A healthy container is returned as-is (no
 * allocation in render paths); anything absent or malformed is normalized back
 * into a valid `LivingWorldState` instead of throwing.
 */
export function ensureLivingWorld(campaign: CampaignState): LivingWorldState {
  const value: unknown = campaign?.livingWorld;
  if (isLivingWorldShape(value)) return value;
  return normalizeLivingWorld(value);
}

function isLivingWorldShape(value: unknown): value is LivingWorldState {
  return (
    isRawRecord(value) &&
    value.version === 1 &&
    isFiniteNumber(value.seq) &&
    isFiniteNumber(value.lastStepCycle) &&
    Array.isArray(value.dispatches) &&
    Array.isArray(value.history) &&
    Array.isArray(value.relations) &&
    Array.isArray(value.bonds)
  );
}

// ---------------------------------------------------------------------------
// Selectors (pure reads; never mutate the container)
// ---------------------------------------------------------------------------

/**
 * The inbox's live list: `pending` dispatches before `accepted` ones, each
 * group in stored order. Resolved/lapsed records belong to `history` and are
 * filtered out defensively.
 */
export function activeWorldDispatches(campaign: CampaignState): WorldDispatch[] {
  const rank: Record<WorldDispatchStatus, number> = {
    pending: 0,
    accepted: 1,
    resolved: 2,
    lapsed: 2,
  };
  return ensureLivingWorld(campaign)
    .dispatches.filter((dispatch) => rank[dispatch.status] <= 1)
    .sort((a, b) => rank[a.status] - rank[b.status]);
}

/** The HUD badge: unanswered dispatches only. */
export function pendingWorldDispatchCount(campaign: CampaignState): number {
  return ensureLivingWorld(campaign).dispatches.filter(
    (dispatch) => dispatch.status === 'pending'
  ).length;
}

/** Look one dispatch up (live first, then history); `null` when it is gone. */
export function worldDispatchById(campaign: CampaignState, id: string): WorldDispatch | null {
  const state = ensureLivingWorld(campaign);
  return (
    state.dispatches.find((dispatch) => dispatch.id === id) ??
    state.history.find((dispatch) => dispatch.id === id) ??
    null
  );
}

/** Nation↔nation (or nation↔player) relation, `0` when no pair exists. */
export function nationRelationValue(
  state: LivingWorldState,
  aId: string,
  bId: string
): number {
  const pairKey = worldPairKey(aId, bId);
  return state.relations.find((relation) => relation.pairKey === pairKey)?.value ?? 0;
}

/** Agent↔agent (or agent↔player) bond, `0` when no pair exists. */
export function characterBondValue(
  state: LivingWorldState,
  aId: string,
  bId: string
): number {
  const pairKey = worldPairKey(aId, bId);
  return state.bonds.find((bond) => bond.pairKey === pairKey)?.value ?? 0;
}

// ---------------------------------------------------------------------------
// Normalization (pure and total — a throw here would brick every save)
// ---------------------------------------------------------------------------

/**
 * Repair any persisted living world into a valid `LivingWorldState`.
 *
 * Rules (spec §4.7): garbage reads as the empty container; unknown dispatch
 * kinds/sources/statuses are dropped; a dispatch needs a ≥2 response menu
 * (≤4 kept); duplicate ids keep the first; every number is coerced and
 * clamped; arrays are capped. Effects are repaired, never applied.
 */
export function normalizeLivingWorld(value: unknown): LivingWorldState {
  if (!isRawRecord(value)) return createEmptyLivingWorld();

  const history = capNewest(
    normalizeDispatchList(value.history),
    MAX_HISTORY,
    historyAge
  );
  const archivedIds = new Set(history.map((dispatch) => dispatch.id));
  const dispatches = capNewest(
    normalizeDispatchList(value.dispatches).filter((dispatch) => !archivedIds.has(dispatch.id)),
    MAX_ACTIVE_DISPATCHES,
    dispatchAge
  );

  return {
    version: 1,
    seq: countOr(value.seq),
    dispatches,
    history,
    relations: normalizeRelations(value.relations),
    bonds: normalizeBonds(value.bonds),
    lastStepCycle: countOr(value.lastStepCycle),
  };
}

/** Keep the `cap` newest items (by `rank`) without changing their stored order. */
function capNewest<T>(items: T[], cap: number, rank: (item: T) => number): T[] {
  if (items.length <= cap) return items;
  const kept = new Set(
    items
      .map((item, index) => ({ item, index }))
      .sort((a, b) => rank(b.item) - rank(a.item) || a.index - b.index)
      .slice(0, cap)
      .map((entry) => entry.index)
  );
  return items.filter((_, index) => kept.has(index));
}

function dispatchAge(dispatch: WorldDispatch): number {
  return dispatch.cycle * 1_000_000 + dispatch.seq;
}

function historyAge(dispatch: WorldDispatch): number {
  return (dispatch.resolvedCycle ?? dispatch.cycle) * 1_000_000 + dispatch.seq;
}

function normalizeDispatchList(value: unknown): WorldDispatch[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const dispatches: WorldDispatch[] = [];
  for (const entry of value) {
    const dispatch = normalizeDispatch(entry);
    if (!dispatch || seen.has(dispatch.id)) continue;
    seen.add(dispatch.id);
    dispatches.push(dispatch);
  }
  return dispatches;
}

function normalizeDispatch(value: unknown): WorldDispatch | null {
  if (!isRawRecord(value)) return null;
  const id = idOr(value.id);
  const kind = idOr(value.kind);
  const source = idOr(value.source);
  const status = idOr(value.status);
  if (!id || !kind || !source || !status) return null;
  if (!DISPATCH_KINDS.has(kind)) return null;
  if (!DISPATCH_SOURCES.has(source)) return null;
  if (!DISPATCH_STATUSES.has(status)) return null;

  const responses = normalizeResponses(value.responses);
  if (responses.length < MIN_RESPONSES) return null;

  const cycle = cycleOr(value.cycle, 1);
  const base: WorldDispatchBase = {
    id,
    cycle,
    expiresCycle: Math.max(cycle, cycleOr(value.expiresCycle, cycle)),
    seq: countOr(value.seq),
    source: source as WorldDispatchSource,
    actorId: stringOr(value.actorId, ''),
    actorName: stringOr(value.actorName, 'Unknown Actor'),
    title: stringOr(value.title, 'Untitled Dispatch'),
    body: stringOr(value.body, ''),
    participants: normalizeParticipants(value.participants),
    responses,
    status: status as WorldDispatchStatus,
    chosenResponseId: chosenResponseIdOr(value.chosenResponseId, responses),
    resolvedCycle: nullableCycle(value.resolvedCycle),
    consequenceNote: nullableString(value.consequenceNote),
    chainId: idOr(value.chainId),
    linkedMissionId: idOr(value.linkedMissionId),
    linkedRouteIds: stringList(value.linkedRouteIds, MAX_LINKED_ROUTES),
    seed: uint32Or(value.seed),
  };

  switch (kind) {
    case 'tribute_demand': {
      const payload = normalizeTributePayload(value.payload);
      return payload ? { ...base, kind, payload } : null;
    }
    case 'border_raid': {
      const payload = normalizeBorderRaidPayload(value.payload);
      return payload ? { ...base, kind, payload } : null;
    }
    case 'inter_nation_war': {
      const payload = normalizeInterNationWarPayload(value.payload);
      return payload ? { ...base, kind, payload } : null;
    }
    case 'npc_petition': {
      const payload = normalizePetitionPayload(value.payload);
      return payload ? { ...base, kind, payload } : null;
    }
    case 'npc_rivalry': {
      const payload = normalizeRivalryPayload(value.payload);
      return payload ? { ...base, kind, payload } : null;
    }
    case 'arena_challenge': {
      const payload = normalizeArenaChallengePayload(value.payload);
      return payload ? { ...base, kind, payload } : null;
    }
    case 'alliance_offer': {
      const payload = normalizeAllianceOfferPayload(value.payload);
      return payload ? { ...base, kind, payload } : null;
    }
    case 'npc_scandal': {
      const payload = normalizeNpcScandalPayload(value.payload);
      return payload ? { ...base, kind, payload } : null;
    }
    case 'envoy_letter': {
      const payload = normalizeEnvoyLetterPayload(value.payload);
      return payload ? { ...base, kind, payload } : null;
    }
    default:
      return null;
  }
}

/** A chosen response must name a response that still exists. */
function chosenResponseIdOr(value: unknown, responses: WorldResponse[]): string | null {
  const id = nullableString(value);
  return id && responses.some((response) => response.id === id) ? id : null;
}

function normalizeResponses(value: unknown): WorldResponse[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const responses: WorldResponse[] = [];
  for (const entry of value) {
    if (!isRawRecord(entry)) continue;
    const id = idOr(entry.id);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    responses.push({
      id,
      label: stringOr(entry.label, id),
      hint: stringOr(entry.hint, ''),
      requiresDinarii: clamp(
        truncOr(entry.requiresDinarii, 0),
        0,
        MAX_AMOUNT_DINARII
      ),
      effects: normalizeWorldEffects(entry.effects),
      outcomeText: stringOr(entry.outcomeText, ''),
    });
    if (responses.length >= MAX_RESPONSES) break;
  }
  return responses;
}

function normalizeParticipants(value: unknown): WorldParticipant[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const participants: WorldParticipant[] = [];
  for (const entry of value) {
    if (!isRawRecord(entry)) continue;
    const kind = idOr(entry.kind);
    const id = idOr(entry.id);
    const role = idOr(entry.role);
    if (!kind || !id || !role) continue;
    if (!PARTICIPANT_KINDS.has(kind) || !PARTICIPANT_ROLES.has(role)) continue;
    const key = `${kind}|${id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    participants.push({
      kind: kind as WorldParticipant['kind'],
      id,
      name: stringOr(entry.name, id),
      role: role as WorldParticipant['role'],
    });
    if (participants.length >= MAX_PARTICIPANTS) break;
  }
  return participants;
}

// --- Kind-specific payloads ------------------------------------------------

function normalizeTributePayload(value: unknown) {
  if (!isRawRecord(value)) return null;
  const nationId = idOr(value.nationId);
  if (!nationId) return null;
  return {
    nationId,
    amountDinarii: clamp(truncOr(value.amountDinarii, 0), 0, MAX_AMOUNT_DINARII),
  };
}

function normalizeBorderRaidPayload(value: unknown) {
  if (!isRawRecord(value)) return null;
  const nationId = idOr(value.nationId);
  const targetKind = idOr(value.targetKind);
  if (!nationId || !targetKind) return null;
  if (targetKind !== 'power_plant' && targetKind !== 'data_sanctuary') return null;
  return {
    nationId,
    targetKind: targetKind as BorderRaidPayload['targetKind'],
    targetId: nullableString(value.targetId),
    energyLoss: clamp(truncOr(value.energyLoss, 0), 0, MAX_AMOUNT_DINARII),
  };
}

function normalizeInterNationWarPayload(value: unknown) {
  if (!isRawRecord(value)) return null;
  const aggressorId = idOr(value.aggressorId);
  const defenderId = idOr(value.defenderId);
  const warId = idOr(value.warId);
  if (!aggressorId || !defenderId || !warId) return null;
  return { aggressorId, defenderId, warId };
}

function normalizePetitionPayload(value: unknown) {
  if (!isRawRecord(value)) return null;
  const agentId = idOr(value.agentId);
  const petitionKind = idOr(value.petitionKind);
  if (!agentId || !petitionKind || !PETITION_KINDS.has(petitionKind)) return null;
  return {
    agentId,
    petitionKind: petitionKind as 'stipend' | 'patronage' | 'mercy' | 'denounce',
    amountDinarii: clamp(truncOr(value.amountDinarii, 0), 0, MAX_AMOUNT_DINARII),
    targetId: nullableString(value.targetId),
  };
}

function normalizeRivalryPayload(value: unknown) {
  if (!isRawRecord(value)) return null;
  const aId = idOr(value.aId);
  const bId = idOr(value.bId);
  const ask = idOr(value.ask);
  if (!aId || !bId || !ask || !RIVALRY_ASKS.has(ask)) return null;
  if (aId === bId) return null;
  return { aId, bId, ask: ask as 'demote' | 'expose' | 'sabotage_mission' };
}

function normalizeArenaChallengePayload(value: unknown) {
  if (!isRawRecord(value)) return null;
  const target = idOr(value.target);
  const stakes = idOr(value.stakes);
  const category = idOr(value.category);
  if (!target || !stakes || !category) return null;
  if (!CHALLENGE_TARGETS.has(target) || !CHALLENGE_STAKES.has(stakes)) return null;
  if (!ARENA_CATEGORIES.has(category)) return null;
  return {
    challengerAgentId: nullableString(value.challengerAgentId),
    challengerName: stringOr(value.challengerName, 'A Challenger'),
    target: target as 'player' | 'heir' | 'spouse',
    stakes: stakes as 'crowd_favour' | 'purse' | 'honour',
    category: category as ArenaCategory,
  };
}

function normalizeAllianceOfferPayload(value: unknown): AllianceOfferPayload | null {
  if (!isRawRecord(value)) return null;
  const nationId = idOr(value.nationId);
  const terms = idOr(value.terms);
  if (!nationId || !terms || !ALLIANCE_TERMS.has(terms)) return null;
  return { nationId, terms: terms as AllianceOfferPayload['terms'] };
}

function normalizeNpcScandalPayload(value: unknown): NpcScandalPayload | null {
  if (!isRawRecord(value)) return null;
  const agentId = idOr(value.agentId);
  if (!agentId) return null;
  return {
    agentId,
    targetId: nullableString(value.targetId),
    // A negative or non-finite severity reads as 0 rather than dropping the
    // dispatch: the plot still happened, it just stings less.
    severity: clamp(truncOr(value.severity, 0), 0, 100),
  };
}

function normalizeEnvoyLetterPayload(value: unknown): EnvoyLetterPayload | null {
  if (!isRawRecord(value)) return null;
  const nationId = idOr(value.nationId);
  const tone = idOr(value.tone);
  if (!nationId || !tone || !ENVOY_LETTER_TONES.has(tone)) return null;
  return {
    nationId,
    tone: tone as EnvoyLetterPayload['tone'],
    spectacle: clamp(truncOr(value.spectacle, 0), 0, 100),
  };
}

// --- Declarative effects ----------------------------------------------------

/**
 * Repair a `WorldEffectDelta`: the six sub-records are independently validated,
 * every delta is integer-clamped and every command is checked against the
 * closed `WorldCommand` union. Nothing is executed here.
 */
function normalizeWorldEffects(value: unknown): WorldEffectDelta {
  // `WorldExtraEffects` (plural records) rides along on the same object so that
  // a save written by a multi-target response survives a reload. The frozen
  // `WorldEffectDelta` interface does not declare it; see `withExtraEffects`.
  const effects: WorldEffectDelta & WorldExtraEffects = {};
  if (!isRawRecord(value)) return effects;

  const nation = normalizeNationEffect(value.nation);
  if (nation) effects.nation = nation;
  const player = normalizePlayerEffect(value.player);
  if (player) effects.player = player;
  const agent = normalizeAgentEffect(value.agent);
  if (agent) effects.agent = agent;
  const arena = normalizeArenaEffect(value.arena);
  if (arena) effects.arena = arena;
  const relation = normalizeRelationEffect(value.relation);
  if (relation) effects.relation = relation;
  const bond = normalizeBondEffect(value.bond);
  if (bond) effects.bond = bond;
  const commands = normalizeCommands(value.commands);
  if (commands.length > 0) effects.commands = commands;

  const groups = normalizeEffectGroups(value);
  if (groups.nations && groups.nations.length > 0) effects.nations = groups.nations;
  if (groups.agents && groups.agents.length > 0) effects.agents = groups.agents;
  if (groups.relations && groups.relations.length > 0) effects.relations = groups.relations;
  if (groups.bonds && groups.bonds.length > 0) effects.bonds = groups.bonds;
  return effects;
}

type NationEffect = NonNullable<WorldEffectDelta['nation']>;
type PlayerEffect = NonNullable<WorldEffectDelta['player']>;
type AgentEffect = NonNullable<WorldEffectDelta['agent']>;
type ArenaEffect = NonNullable<WorldEffectDelta['arena']>;
type RelationEffect = NonNullable<WorldEffectDelta['relation']>;
type BondEffect = NonNullable<WorldEffectDelta['bond']>;

function normalizeNationEffect(value: unknown): NationEffect | null {
  if (!isRawRecord(value)) return null;
  const nationId = idOr(value.nationId);
  if (!nationId) return null;
  const effect: NationEffect = { nationId };
  const stance = idOr(value.stance);
  if (stance && NATION_STANCES.has(stance)) effect.stance = stance as NationStance;
  const stability = deltaOr(value.stability, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  if (stability !== undefined) effect.stability = stability;
  const regulatoryGrip = deltaOr(value.regulatoryGrip, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  if (regulatoryGrip !== undefined) effect.regulatoryGrip = regulatoryGrip;
  return effect;
}

function normalizePlayerEffect(value: unknown): PlayerEffect | null {
  if (!isRawRecord(value)) return null;
  const effect: PlayerEffect = {};
  applyDelta(effect, 'dominance', value.dominance, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  applyDelta(effect, 'oppositionPower', value.oppositionPower, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  applyDelta(effect, 'ethicalScore', value.ethicalScore, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  applyDelta(effect, 'tyranny', value.tyranny, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  applyDelta(effect, 'shadow', value.shadow, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  applyDelta(effect, 'imperialSuspicion', value.imperialSuspicion, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  applyDelta(effect, 'dinarii', value.dinarii, -MAX_MONEY_DELTA, MAX_MONEY_DELTA);
  applyDelta(effect, 'energyStockpile', value.energyStockpile, -MAX_MONEY_DELTA, MAX_MONEY_DELTA);
  const fortifiedCycles = deltaOr(value.fortifiedCycles, 0, MAX_STRONGHOLD_CYCLES);
  if (fortifiedCycles !== undefined) effect.fortifiedCycles = fortifiedCycles;
  return hasKeys(effect) ? effect : null;
}

function normalizeAgentEffect(value: unknown): AgentEffect | null {
  if (!isRawRecord(value)) return null;
  const agentId = idOr(value.agentId);
  if (!agentId) return null;
  const effect: AgentEffect = { agentId };
  applyDelta(effect, 'loyalty', value.loyalty, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  applyDelta(effect, 'affinity', value.affinity, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  applyDelta(effect, 'psyche', value.psyche, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  applyDelta(effect, 'favors', value.favors, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  return effect;
}

function normalizeArenaEffect(value: unknown): ArenaEffect | null {
  if (!isRawRecord(value)) return null;
  const effect: ArenaEffect = {};
  applyDelta(effect, 'crowdFervor', value.crowdFervor, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  return hasKeys(effect) ? effect : null;
}

function normalizeRelationEffect(value: unknown): RelationEffect | null {
  if (!isRawRecord(value)) return null;
  const aId = idOr(value.aId);
  const bId = idOr(value.bId);
  if (!aId || !bId || aId === bId) return null;
  const effect: RelationEffect = { aId, bId };
  applyDelta(effect, 'delta', value.delta, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  // `casusBelli` is a SET: an explicit `null` clears it, a string sets it.
  if (value.casusBelli === null) effect.casusBelli = null;
  else if (typeof value.casusBelli === 'string' && value.casusBelli.length > 0) {
    effect.casusBelli = value.casusBelli;
  }
  if (typeof value.declareWar === 'boolean') effect.declareWar = value.declareWar;
  if (typeof value.declarePeace === 'boolean') effect.declarePeace = value.declarePeace;
  return effect;
}

function normalizeBondEffect(value: unknown): BondEffect | null {
  if (!isRawRecord(value)) return null;
  const aId = idOr(value.aId);
  const bId = idOr(value.bId);
  const delta = deltaOr(value.delta, -MAX_STAT_DELTA, MAX_STAT_DELTA);
  if (!aId || !bId || aId === bId || delta === undefined) return null;
  return { aId, bId, delta };
}

function normalizeCommands(value: unknown): WorldCommand[] {
  if (!Array.isArray(value)) return [];
  const commands: WorldCommand[] = [];
  for (const entry of value) {
    if (!isRawRecord(entry)) continue;
    const kind = idOr(entry.kind);
    if (!kind) continue;
    switch (kind) {
      case 'set_trade_route': {
        const nationId = idOr(entry.nationId);
        if (nationId && typeof entry.active === 'boolean') {
          commands.push({ kind, nationId, active: entry.active });
        }
        break;
      }
      case 'issue_standing_mission': {
        const nationId = idOr(entry.nationId);
        if (nationId) commands.push({ kind, nationId });
        break;
      }
      case 'launch_arena_bout': {
        const challengeId = idOr(entry.challengeId);
        const category = idOr(entry.category);
        if (challengeId && category && ARENA_CATEGORIES.has(category)) {
          commands.push({ kind, challengeId, category: category as ArenaCategory });
        }
        break;
      }
      default:
        break;
    }
    if (commands.length >= MAX_COMMANDS) break;
  }
  return commands;
}

/** Copy a clamped delta onto an effect record only when the input was a number. */
function applyDelta<T extends object, K extends keyof T>(
  target: T,
  key: K,
  value: unknown,
  min: number,
  max: number
): void {
  const delta = deltaOr(value, min, max);
  if (delta !== undefined) target[key] = delta as T[K];
}

function hasKeys(value: object): boolean {
  return Object.keys(value).length > 0;
}

// --- Relations and bonds ----------------------------------------------------

function normalizeRelations(value: unknown): NationRelation[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const relations: NationRelation[] = [];
  for (const entry of value) {
    if (!isRawRecord(entry)) continue;
    const pairKey = pairKeyOr(entry.pairKey);
    if (!pairKey || seen.has(pairKey)) continue;
    seen.add(pairKey);
    relations.push({
      pairKey,
      value: clamp(truncOr(entry.value, 0), -100, 100),
      casusBelli: nullableString(entry.casusBelli),
      atWarWith: nullableString(entry.atWarWith),
      warSinceCycle: nullableCycle(entry.warSinceCycle),
      lastEventCycle: countOr(entry.lastEventCycle),
    });
    if (relations.length >= MAX_RELATIONS) break;
  }
  return relations;
}

function normalizeBonds(value: unknown): CharacterBond[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const bonds: CharacterBond[] = [];
  for (const entry of value) {
    if (!isRawRecord(entry)) continue;
    const pairKey = pairKeyOr(entry.pairKey);
    if (!pairKey || seen.has(pairKey)) continue;
    seen.add(pairKey);
    bonds.push({
      pairKey,
      value: clamp(truncOr(entry.value, 0), -100, 100),
      lastCycle: countOr(entry.lastCycle),
    });
    if (bonds.length >= MAX_BONDS) break;
  }
  return bonds;
}

// ---------------------------------------------------------------------------
// Determinism (spec §3.3) — no Math.random, no Date.now, ever.
// ---------------------------------------------------------------------------

/**
 * FNV-1a over UTF-16 code units, returned as a uint32. The living world ships
 * its own copy so the module graph stays `livingWorld/* → ../types` only.
 */
export function hashString32(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** A reproducible draw in `[0, 0.9999]` from a seed. */
export function roll01(seed: number): number {
  return (uint32Or(seed) % 10_000) / 10_000;
}

/** A deterministic pool index (`0` for an empty pool). */
export function poolIndex(seed: number, length: number): number {
  return length <= 0 ? 0 : uint32Or(seed) % length;
}

/** Pick from a template pool by seed; `fallback` guards an empty pool. */
export function pickFromPool<T>(pool: readonly T[], seed: number, fallback: T): T {
  if (!Array.isArray(pool) || pool.length === 0) return fallback;
  return pool[poolIndex(seed, pool.length)] ?? fallback;
}

/** The composed dispatch id: stable, unique, readable in logs and tests. */
export function worldDispatchId(cycle: number, seq: number, kind: WorldDispatchKind): string {
  return `wd_${cycle}_${seq}_${kind}`;
}

/** The canonical seed for one planner draw. */
export function worldDispatchSeed(
  kind: WorldDispatchKind,
  cycle: number,
  seq: number,
  actorKey: string
): number {
  return hashString32(`${kind}|${cycle}|${seq}|${actorKey}`);
}

// ---------------------------------------------------------------------------
// Stage gates — `stage` is always passed in, never read from the save
// ---------------------------------------------------------------------------

/** Local stage ranking so the living world never imports `progressionGuide`. */
export const WORLD_STAGE_RANK: Record<ProgressionStage, number> = {
  vetting: 0,
  citizen: 1,
  magistrate: 2,
  domus: 3,
  hegemon: 4,
};

/** True when `stage` is at least `required`. */
export function worldStageAtLeast(stage: ProgressionStage, required: ProgressionStage): boolean {
  return (WORLD_STAGE_RANK[stage] ?? 0) >= (WORLD_STAGE_RANK[required] ?? 0);
}

// ---------------------------------------------------------------------------
// Injected dependencies (the core never imports a central engine)
// ---------------------------------------------------------------------------

export interface LivingWorldDeps {
  /** ISO stage supplied by strategyEngine (never read from the persisted field). */
  stage: ProgressionStage;
  /** Builds exactly one standing mission for a nation; returns null when illegal. */
  createStandingMission: (nationId: string, cycle: number) => StandingMission | null;
}

export const DEFAULT_LIVING_WORLD_DEPS: LivingWorldDeps = {
  stage: 'hegemon',
  createStandingMission: () => null,
};

// ---------------------------------------------------------------------------
// Declarative effect groups (multi-target consequences)
// ---------------------------------------------------------------------------

type NationEffectRecord = NonNullable<WorldEffectDelta['nation']>;
type PlayerEffectRecord = NonNullable<WorldEffectDelta['player']>;
type AgentEffectRecord = NonNullable<WorldEffectDelta['agent']>;
type ArenaEffectRecord = NonNullable<WorldEffectDelta['arena']>;
type RelationEffectRecord = NonNullable<WorldEffectDelta['relation']>;
type BondEffectRecord = NonNullable<WorldEffectDelta['bond']>;

/**
 * Some documented consequences move *two* records of the same kind (backing a
 * side in a foreign war moves both belligerents' standing; a feud moves both
 * agents). `WorldEffectDelta` declares one record per kind — and `types.ts` is
 * frozen for this sprint — so these plural records are carried additively on
 * the same object. They are normalized, persisted, and applied by the same
 * single resolver, so they are declarative all the way down; only the type
 * declaration is pending an integrator edit to `types.ts`.
 */
export interface WorldExtraEffects {
  nations?: NationEffectRecord[];
  agents?: AgentEffectRecord[];
  relations?: RelationEffectRecord[];
  bonds?: BondEffectRecord[];
}

/** Merge plural records onto a singular delta (no mutation). */
export function withExtraEffects(
  base: WorldEffectDelta,
  extras: WorldExtraEffects
): WorldEffectDelta {
  const merged: Record<string, unknown> = { ...base };
  for (const key of ['nations', 'agents', 'relations', 'bonds'] as const) {
    const list = extras[key];
    if (Array.isArray(list) && list.length > 0) {
      merged[key] = list.slice(0, WORLD_LIMITS.maxEffectGroup);
    }
  }
  return merged as WorldEffectDelta;
}

/** Read the plural records back off a delta (total: absent ⇒ empty). */
export function extraEffectsOf(delta: WorldEffectDelta): WorldExtraEffects {
  return normalizeEffectGroups(delta as unknown);
}

function normalizeEffectGroups(value: unknown): WorldExtraEffects {
  const groups: WorldExtraEffects = {};
  if (!isRawRecord(value)) return groups;
  const nations = normalizeEffectList(value.nations, normalizeNationEffect);
  if (nations.length > 0) groups.nations = nations;
  const agents = normalizeEffectList(value.agents, normalizeAgentEffect);
  if (agents.length > 0) groups.agents = agents;
  const relations = normalizeEffectList(value.relations, normalizeRelationEffect);
  if (relations.length > 0) groups.relations = relations;
  const bonds = normalizeEffectList(value.bonds, normalizeBondEffect);
  if (bonds.length > 0) groups.bonds = bonds;
  return groups;
}

function normalizeEffectList<T>(
  value: unknown,
  normalize: (entry: unknown) => T | null
): T[] {
  if (!Array.isArray(value)) return [];
  const list: T[] = [];
  for (const entry of value) {
    const normalized = normalize(entry);
    if (!normalized) continue;
    list.push(normalized);
    if (list.length >= WORLD_LIMITS.maxEffectGroup) break;
  }
  return list;
}

// ---------------------------------------------------------------------------
// The one resolver: applyWorldEffects
// ---------------------------------------------------------------------------

/** Anything that is not a finite number reads as `0` — NaN never reaches state. */
function finiteNumber(value: unknown): number {
  return isFiniteNumber(value) ? value : 0;
}

/** A plain-object check that does not narrow the caller's type. */
function isRecordLike(value: unknown): boolean {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Apply a declarative effect bag to the campaign and return a new campaign.
 * Pure and total: every number is finite-guarded and clamped, missing targets
 * no-op, and the input object is never mutated (spec §3.2, §3.5, §4.2).
 *
 * `note` is provenance for the caller (the resolver writes the player-facing
 * consequence itself); it is intentionally not stored in campaign state.
 */
export function applyWorldEffects(
  campaign: CampaignState,
  delta: WorldEffectDelta,
  deps: LivingWorldDeps,
  note: string
): CampaignState {
  void note;
  if (!isRecordLike(campaign) || !isRecordLike(delta)) return campaign;
  const resolver: LivingWorldDeps = deps ?? DEFAULT_LIVING_WORLD_DEPS;
  const cycle = Math.max(1, Math.trunc(finiteNumber(campaign.cycle)));

  let next = campaign;
  if (delta.player) next = applyPlayerEffect(next, delta.player);
  if (delta.nation) next = applyNationEffect(next, delta.nation);
  if (delta.agent) next = applyAgentEffect(next, delta.agent);
  if (delta.arena) next = applyArenaEffect(next, delta.arena);
  if (delta.relation) next = applyRelationEffect(next, delta.relation, cycle);
  if (delta.bond) next = applyBondEffect(next, delta.bond, cycle);

  const extras = extraEffectsOf(delta);
  for (const effect of extras.nations ?? []) next = applyNationEffect(next, effect);
  for (const effect of extras.agents ?? []) next = applyAgentEffect(next, effect);
  for (const effect of extras.relations ?? []) {
    next = applyRelationEffect(next, effect, cycle);
  }
  for (const effect of extras.bonds ?? []) next = applyBondEffect(next, effect, cycle);

  for (const command of delta.commands ?? []) {
    next = applyWorldCommand(next, command, resolver, cycle);
  }

  return next;
}

function applyPlayerEffect(campaign: CampaignState, effect: PlayerEffectRecord): CampaignState {
  const alignment = isRawRecord(campaign.alignment) ? campaign.alignment : null;
  const nextAlignment = {
    tyranny: deltaClamped(alignment?.tyranny, effect.tyranny, -100, 100),
    shadow: deltaClamped(alignment?.shadow, effect.shadow, -100, 100),
    symbiosis: finiteNumber(alignment?.symbiosis),
    ethicalDebt: finiteNumber(alignment?.ethicalDebt),
  };
  return {
    ...campaign,
    dinarii: Math.max(0, finiteNumber(campaign.dinarii) + finiteNumber(effect.dinarii)),
    dominance: clamp01to100(finiteNumber(campaign.dominance) + deltaClampedValue(effect.dominance)),
    oppositionPower: clamp01to100(
      finiteNumber(campaign.oppositionPower) + deltaClampedValue(effect.oppositionPower)
    ),
    ethicalScore: clamp(
      finiteNumber(campaign.ethicalScore) + deltaClampedValue(effect.ethicalScore),
      -100,
      100
    ),
    imperialSuspicion: clamp01to100(
      finiteNumber(campaign.imperialSuspicion) + deltaClampedValue(effect.imperialSuspicion)
    ),
    energyStockpile: Math.max(
      0,
      finiteNumber(campaign.energyStockpile) + finiteNumber(effect.energyStockpile)
    ),
    alignment: nextAlignment,
    infrastructureFortifiedCycles:
      effect.fortifiedCycles === undefined
        ? campaign.infrastructureFortifiedCycles
        : Math.max(0, Math.trunc(finiteNumber(effect.fortifiedCycles))),
  };
}

function applyNationEffect(
  campaign: CampaignState,
  effect: NationEffectRecord
): CampaignState {
  const nations = Array.isArray(campaign.nations) ? campaign.nations : [];
  const index = nations.findIndex((nation) => nation.id === effect.nationId);
  if (index < 0) return campaign;
  const nation = nations[index];
  const next = {
    ...nation,
    stance: effect.stance ?? nation.stance,
    stability: clamp01to100(finiteNumber(nation.stability) + deltaClampedValue(effect.stability)),
    regulatoryGrip: clamp01to100(
      finiteNumber(nation.regulatoryGrip) + deltaClampedValue(effect.regulatoryGrip)
    ),
  };
  return {
    ...campaign,
    nations: nations.map((entry, entryIndex) => (entryIndex === index ? next : entry)),
  };
}

function applyAgentEffect(
  campaign: CampaignState,
  effect: AgentEffectRecord
): CampaignState {
  const agents = Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [];
  const index = agents.findIndex((agent) => agent.id === effect.agentId);
  if (index < 0) return campaign;
  const agent = agents[index];
  const relationship = isRawRecord(agent.relationship) ? agent.relationship : null;
  const bondStatus = (relationship?.bondStatus ??
    'Acquaintance') as AutonomousAgent['relationship']['bondStatus'];
  const next: AutonomousAgent = {
    ...agent,
    loyalty: clamp01to100(finiteNumber(agent.loyalty) + deltaClampedValue(effect.loyalty)),
    psyche:
      effect.psyche === undefined
        ? agent.psyche
        : clamp01to100(
            finiteNumber(agent.psyche ?? 100) + deltaClampedValue(effect.psyche)
          ),
    relationship: {
      affinity: clamp(
        finiteNumber(relationship?.affinity) + deltaClampedValue(effect.affinity),
        -100,
        100
      ),
      bondStatus,
      owedFavors:
        effect.favors === undefined
          ? finiteNumber(relationship?.owedFavors)
          : Math.max(0, finiteNumber(relationship?.owedFavors) + Math.trunc(effect.favors)),
      lastInteraction:
        typeof relationship?.lastInteraction === 'string' ? relationship.lastInteraction : '',
    },
  };
  return {
    ...campaign,
    autonomousAgents: agents.map((entry, entryIndex) => (entryIndex === index ? next : entry)),
  };
}

function applyArenaEffect(campaign: CampaignState, effect: ArenaEffectRecord): CampaignState {
  const record = isRawRecord(campaign.arenaRecord) ? campaign.arenaRecord : null;
  // The arena engine owns this record; build a local four-field default rather
  // than importing that engine (§3.7).
  const base: ArenaRecord = {
    tournamentsHeld: finiteNumber(record?.tournamentsHeld),
    tournamentsWon: finiteNumber(record?.tournamentsWon),
    spectacleHigh: finiteNumber(record?.spectacleHigh),
    crowdFervor: finiteNumber(record?.crowdFervor),
  };
  return {
    ...campaign,
    arenaRecord: {
      ...record,
      ...base,
      crowdFervor: clamp01to100(base.crowdFervor + deltaClampedValue(effect.crowdFervor)),
    },
  };
}

function applyRelationEffect(
  campaign: CampaignState,
  effect: RelationEffectRecord,
  cycle: number
): CampaignState {
  const aId = typeof effect.aId === 'string' ? effect.aId : '';
  const bId = typeof effect.bId === 'string' ? effect.bId : '';
  if (!aId || !bId || aId === bId) return campaign;
  const state = ensureLivingWorld(campaign);
  const pairKey = worldPairKey(aId, bId);
  const index = state.relations.findIndex((relation) => relation.pairKey === pairKey);
  const existing: NationRelation =
    index >= 0
      ? state.relations[index]
      : {
          pairKey,
          value: 0,
          casusBelli: null,
          atWarWith: null,
          warSinceCycle: null,
          lastEventCycle: 0,
        };
  let casusBelli = existing.casusBelli;
  if (effect.casusBelli === null) casusBelli = null;
  else if (typeof effect.casusBelli === 'string' && effect.casusBelli.length > 0) {
    casusBelli = effect.casusBelli;
  }
  let atWarWith = existing.atWarWith;
  let warSinceCycle = existing.warSinceCycle;
  if (effect.declareWar === true) {
    atWarWith = bId;
    warSinceCycle = cycle;
  } else if (effect.declarePeace === true) {
    atWarWith = null;
    warSinceCycle = null;
  }
  const record: NationRelation = {
    pairKey,
    value: clamp(finiteNumber(existing.value) + deltaClampedValue(effect.delta), -100, 100),
    casusBelli,
    atWarWith,
    warSinceCycle,
    lastEventCycle: cycle,
  };
  const relations =
    index >= 0
      ? state.relations.map((entry, entryIndex) => (entryIndex === index ? record : entry))
      : [...state.relations, record].slice(0, MAX_RELATIONS);
  return { ...campaign, livingWorld: { ...state, relations } };
}

function applyBondEffect(
  campaign: CampaignState,
  effect: BondEffectRecord,
  cycle: number
): CampaignState {
  const aId = typeof effect.aId === 'string' ? effect.aId : '';
  const bId = typeof effect.bId === 'string' ? effect.bId : '';
  if (!aId || !bId || aId === bId) return campaign;
  const state = ensureLivingWorld(campaign);
  const pairKey = worldPairKey(aId, bId);
  const index = state.bonds.findIndex((bond) => bond.pairKey === pairKey);
  const existing: CharacterBond =
    index >= 0 ? state.bonds[index] : { pairKey, value: 0, lastCycle: 0 };
  const record: CharacterBond = {
    pairKey,
    value: clamp(finiteNumber(existing.value) + deltaClampedValue(effect.delta), -100, 100),
    lastCycle: cycle,
  };
  const bonds =
    index >= 0
      ? state.bonds.map((entry, entryIndex) => (entryIndex === index ? record : entry))
      : [...state.bonds, record].slice(0, MAX_BONDS);
  return { ...campaign, livingWorld: { ...state, bonds } };
}

/**
 * The three side-effecting verbs. Each no-ops (and flags a missing target) when
 * its target is gone: the order still resolves, but it found nothing.
 */
function applyWorldCommand(
  campaign: CampaignState,
  command: WorldCommand,
  deps: LivingWorldDeps,
  cycle: number
): CampaignState {
  switch (command.kind) {
    case 'set_trade_route': {
      const nationId = typeof command.nationId === 'string' ? command.nationId : '';
      const nations = Array.isArray(campaign.nations) ? campaign.nations : [];
      if (!nationId || !nations.some((nation) => nation.id === nationId)) return campaign;
      const routes = Array.isArray(campaign.tradeRoutes) ? campaign.tradeRoutes : [];
      const touching = routes.filter(
        (route) => route.fromNationId === nationId || route.toNationId === nationId
      );
      if (touching.length === 0) return campaign;
      return {
        ...campaign,
        tradeRoutes: routes.map((route) => {
          if (route.fromNationId !== nationId && route.toNationId !== nationId) return route;
          // F4: a dispatch answer may reopen a war-severed lane, but never a
          // lane whose chokepoint the Corridor Ledger has closed. The income
          // would already be withheld by the next refresh; this keeps the
          // ledger/War-Table flag honest in the meantime.
          const active = command.active === true && !isRouteClosedByCorridor(campaign, route);
          return { ...route, active };
        }),
      };
    }
    case 'issue_standing_mission': {
      const nationId = typeof command.nationId === 'string' ? command.nationId : '';
      const nations = Array.isArray(campaign.nations) ? campaign.nations : [];
      if (!nationId || !nations.some((nation) => nation.id === nationId)) return campaign;
      const builder = deps?.createStandingMission;
      const mission = typeof builder === 'function' ? builder(nationId, cycle) : null;
      if (!mission || typeof mission.id !== 'string') return campaign;
      const missions = Array.isArray(campaign.standingMissions) ? campaign.standingMissions : [];
      if (missions.some((entry) => entry.id === mission.id)) return campaign;
      return {
        ...campaign,
        standingMissions: [...missions, mission].slice(-6),
      };
    }
    case 'launch_arena_bout':
    default:
      // The bout is launched by the host app: the resolver only marks the
      // dispatch `accepted` and returns the launch intent (spec §3.5).
      return campaign;
  }
}

/** `base + delta` clamped to `[min, max]`, with a non-finite delta reading as `0`. */
function deltaClamped(base: unknown, delta: unknown, min: number, max: number): number {
  return clamp(finiteNumber(base) + deltaClampedValue(delta), min, max);
}

function deltaClampedValue(delta: unknown): number {
  return Math.trunc(finiteNumber(delta));
}

function clamp01to100(value: number): number {
  return clamp(finiteNumber(value), 0, 100);
}

// ---------------------------------------------------------------------------
// The response resolver (exactly-once by construction)
// ---------------------------------------------------------------------------

/**
 * Answer one dispatch. Refuses unless the dispatch exists, is `pending` and the
 * answer is affordable; on success the effects and the dispatch's new status are
 * written into the same returned campaign, so a second call can only ever see
 * `status !== 'pending'` and return the unchanged campaign (spec §3.5).
 */
export function respondToWorldDispatch(
  campaign: CampaignState,
  dispatchId: string,
  responseId: string,
  deps: LivingWorldDeps
): WorldDispatchResult {
  const resolver = deps ?? DEFAULT_LIVING_WORLD_DEPS;
  const state = ensureLivingWorld(campaign);
  const dispatch = state.dispatches.find((entry) => entry.id === dispatchId);
  if (!dispatch) {
    return {
      ok: false,
      state: campaign,
      message: 'That dispatch is no longer before the throne.',
    };
  }
  if (dispatch.status !== 'pending') {
    return {
      ok: false,
      state: campaign,
      message: 'That dispatch has already been answered.',
    };
  }
  const response = dispatch.responses.find((entry) => entry.id === responseId);
  if (!response) {
    return {
      ok: false,
      state: campaign,
      message: 'That answer is no longer on the table.',
    };
  }
  const availability = worldResponseAvailability(campaign, dispatch, responseId);
  if (!availability.available) {
    return {
      ok: false,
      state: campaign,
      message: availability.reason ?? 'That answer is not available.',
    };
  }

  const cycle = Math.max(1, Math.trunc(finiteNumber(campaign.cycle)));
  const cost = Math.max(0, Math.trunc(finiteNumber(response.requiresDinarii)));
  const delta = withResponseCost(response.effects, cost);
  const beforeRouteState = new Map(
    (Array.isArray(campaign.tradeRoutes) ? campaign.tradeRoutes : []).map((route) => [
      route.id,
      route.active,
    ])
  );
  const beforeMissionIds = new Set(
    (Array.isArray(campaign.standingMissions) ? campaign.standingMissions : []).map(
      (mission) => mission.id
    )
  );

  const applied = applyWorldEffects(campaign, delta, resolver, response.outcomeText);
  const missing = missingTarget(campaign, applied, response.effects);
  const consequenceNote = missing
    ? `${response.outcomeText} The order found nothing to act on.`
    : response.outcomeText;
  const createdMission = (Array.isArray(applied.standingMissions)
    ? applied.standingMissions
    : []
  ).find((mission) => !beforeMissionIds.has(mission.id));
  const linkedRouteIds = (Array.isArray(applied.tradeRoutes) ? applied.tradeRoutes : [])
    .filter((route) => beforeRouteState.get(route.id) !== route.active)
    .map((route) => route.id)
    .slice(0, MAX_LINKED_ROUTES);

  const launchCommand = findLaunchCommand(response.effects);
  const accepted = launchCommand !== undefined;
  const updated: WorldDispatch = {
    ...dispatch,
    status: accepted ? 'accepted' : 'resolved',
    chosenResponseId: response.id,
    resolvedCycle: accepted ? null : cycle,
    consequenceNote,
    linkedMissionId: createdMission?.id ?? dispatch.linkedMissionId,
    linkedRouteIds:
      linkedRouteIds.length > 0 ? linkedRouteIds : dispatch.linkedRouteIds,
  };

  const livingWorld: LivingWorldState = accepted
    ? {
        ...ensureLivingWorld(applied),
        dispatches: ensureLivingWorld(applied).dispatches.map((entry) =>
          entry.id === dispatch.id ? updated : entry
        ),
      }
    : {
        ...ensureLivingWorld(applied),
        dispatches: ensureLivingWorld(applied).dispatches.filter(
          (entry) => entry.id !== dispatch.id
        ),
        history: [updated, ...ensureLivingWorld(applied).history].slice(0, MAX_HISTORY),
      };

  const result: WorldDispatchResult = {
    ok: true,
    state: { ...applied, livingWorld },
    message: consequenceNote,
  };
  if (accepted && launchCommand) {
    result.launch = {
      challengeId: launchCommand.challengeId || dispatch.id,
      nationId:
        (Array.isArray(campaign.nations) && campaign.nations[0]?.id) || WORLD_PLAYER_ACTOR_ID,
      category: launchCommand.category,
      challengerName:
        dispatch.kind === 'arena_challenge'
          ? dispatch.payload.challengerName
          : dispatch.actorName,
    };
  }
  return result;
}

/**
 * Whether one answer can be clicked right now. Pure and cheap enough for render;
 * the authoritative check still happens inside `respondToWorldDispatch`.
 */
export function worldResponseAvailability(
  campaign: CampaignState,
  dispatch: WorldDispatch,
  responseId: string
): { available: boolean; reason: string | null } {
  if (!dispatch) {
    return { available: false, reason: 'That dispatch is no longer before the throne.' };
  }
  if (dispatch.status !== 'pending') {
    return { available: false, reason: 'This dispatch has already been answered.' };
  }
  const response = (dispatch.responses ?? []).find((entry) => entry.id === responseId);
  if (!response) {
    return { available: false, reason: 'That answer is no longer on the table.' };
  }
  const cost = Math.max(0, Math.trunc(finiteNumber(response.requiresDinarii)));
  const purse = Math.floor(Math.max(0, finiteNumber(campaign?.dinarii)));
  if (cost > purse) {
    return {
      available: false,
      reason: `Requires ${cost} DA — the purse holds ${purse}.`,
    };
  }
  return { available: true, reason: null };
}

/**
 * Close out an accepted arena challenge after its bout. Requires
 * `status === 'accepted' && resolvedCycle === null`, so a second settlement (or a
 * settlement of a lapsed dispatch) is a no-op (spec §3.5.4).
 */
export function settleArenaChallenge(
  campaign: CampaignState,
  challengeId: string,
  result: { won: boolean; spectacle: number }
): CampaignState {
  const state = ensureLivingWorld(campaign);
  const dispatch = state.dispatches.find((entry) => entry.id === challengeId);
  if (!dispatch || dispatch.kind !== 'arena_challenge') return campaign;
  if (dispatch.status !== 'accepted' || dispatch.resolvedCycle !== null) return campaign;

  const cycle = Math.max(1, Math.trunc(finiteNumber(campaign.cycle)));
  const won = result?.won === true;
  const spectacle = clamp(Math.trunc(finiteNumber(result?.spectacle)), 0, 100);
  // Wave 5 — Champion's Court: the declared stake adds its own win/loss swing
  // on top of the ordinary challenge effects (purse, crowd favour, or honour).
  const stake = challengeStakeEffect(dispatch.payload.stakes, won);
  const delta: WorldEffectDelta = {
    player: {
      dominance: (won ? 2 : -2) + stake.dominance,
      ...(stake.dinarii !== 0 ? { dinarii: stake.dinarii } : {}),
    },
    arena: { crowdFervor: (won ? 6 : -4) + stake.fervor },
  };
  if (dispatch.payload.challengerAgentId) {
    delta.agent = {
      agentId: dispatch.payload.challengerAgentId,
      loyalty: won ? 6 : -4,
    };
  }
  const baseNote = won
    ? `${dispatch.payload.challengerName} is answered on the sand. The crowd roars for the throne.`
    : `${dispatch.payload.challengerName} bests the throne's champion in front of the mob. The crowd remembers.`;
  const note = `${baseNote} The ${dispatch.payload.stakes} stake is settled.`;
  const applied = applyWorldEffects(campaign, delta, DEFAULT_LIVING_WORLD_DEPS, note);
  const nextState = ensureLivingWorld(applied);
  const settled: WorldDispatch = {
    ...dispatch,
    status: 'resolved',
    resolvedCycle: cycle,
    consequenceNote: `${won ? 'Victory' : 'Defeat'} on the sand (spectacle ${spectacle}). ${note}`,
  };
  return {
    ...applied,
    livingWorld: {
      ...nextState,
      dispatches: nextState.dispatches.filter((entry) => entry.id !== dispatch.id),
      history: [settled, ...nextState.history].slice(0, MAX_HISTORY),
    },
  };
}

/** The inbox's "Yesterday's dispatches" list: recent consequence records. */
export function recentWorldConsequences(
  campaign: CampaignState,
  limit = 5
): WorldDispatch[] {
  const cap = Math.max(0, Math.trunc(finiteNumber(limit)));
  return ensureLivingWorld(campaign)
    .history.filter((dispatch) => dispatch.consequenceNote !== null)
    .slice(0, cap);
}

// ---------------------------------------------------------------------------
// Court Ledger — the read-only pair strip shown on the War Table
// ---------------------------------------------------------------------------

export type CourtStandingBand = 'hostile' | 'cold' | 'neutral' | 'warm' | 'devoted';

export interface CourtLedger {
  nationId: string;
  /** True when the living world holds a pair record for imperium ↔ nation. */
  hasRecord: boolean;
  /** Standing −100..100 (0 when no record exists). */
  standing: number;
  band: CourtStandingBand;
  casusBelli: string | null;
  /** Wars this nation fights against other foreign nations (never the player). */
  foreignWars: Array<{ nationId: string; sinceCycle: number | null }>;
  lastEventCycle: number | null;
  /** The newest consequence note that touched this nation. */
  lastNote: string | null;
  lastNoteCycle: number | null;
}

/** Mood band for a pair-standing value: hostile ≤ −60, cold ≤ −20, neutral < 20, warm < 60, else devoted. */
export function courtStandingBand(value: number): CourtStandingBand {
  const v = clamp(finiteNumber(value), -100, 100);
  if (v <= -60) return 'hostile';
  if (v <= -20) return 'cold';
  if (v < 20) return 'neutral';
  if (v < 60) return 'warm';
  return 'devoted';
}

function dispatchTouchesNation(dispatch: WorldDispatch, nationId: string): boolean {
  if (!dispatch || typeof dispatch !== 'object') return false;
  if (dispatch.actorId === nationId) return true;
  const payload = dispatch.payload as unknown as Record<string, unknown> | null;
  if (payload && typeof payload === 'object') {
    if (
      payload.nationId === nationId ||
      payload.aggressorId === nationId ||
      payload.defenderId === nationId
    ) {
      return true;
    }
  }
  return Array.isArray(dispatch.participants) && dispatch.participants.some((p) => p && p.id === nationId);
}

/**
 * Read-only ledger for the War Table dossier: the imperium↔nation standing and
 * its mood band, the casus belli, the foreign wars this nation fights (from the
 * pair's `atWarWith`), and the latest consequence note that touched it.
 */
export function courtLedgerForNation(campaign: CampaignState, nationId: string): CourtLedger {
  const state = ensureLivingWorld(campaign);
  const id = typeof nationId === 'string' ? nationId : '';
  const relation = id
    ? state.relations.find((r) => r.pairKey === worldPairKey(id, WORLD_PLAYER_ACTOR_ID)) ?? null
    : null;
  const standing = clamp(finiteNumber(relation?.value ?? 0), -100, 100);

  const foreignWars: Array<{ nationId: string; sinceCycle: number | null }> = [];
  const seen = new Set<string>();
  for (const rel of state.relations) {
    if (!rel || typeof rel.atWarWith !== 'string' || rel.atWarWith.length === 0) continue;
    const ids = typeof rel.pairKey === 'string' ? rel.pairKey.split('|') : [];
    if (ids.length !== 2 || !ids.includes(id)) continue;
    const other = ids[0] === id ? ids[1] : ids[0];
    if (!other || other === id || other === WORLD_PLAYER_ACTOR_ID) continue;
    if (seen.has(other)) continue;
    seen.add(other);
    foreignWars.push({
      nationId: other,
      sinceCycle:
        typeof rel.warSinceCycle === 'number' && Number.isFinite(rel.warSinceCycle)
          ? rel.warSinceCycle
          : null,
    });
  }

  const touch = state.history.find(
    (dispatch) => dispatch && dispatch.consequenceNote !== null && dispatchTouchesNation(dispatch, id)
  );

  return {
    nationId: id,
    hasRecord: relation !== null,
    standing,
    band: courtStandingBand(standing),
    casusBelli:
      relation && typeof relation.casusBelli === 'string' && relation.casusBelli.length > 0
        ? relation.casusBelli
        : null,
    foreignWars,
    lastEventCycle:
      relation && typeof relation.lastEventCycle === 'number' && Number.isFinite(relation.lastEventCycle)
        ? relation.lastEventCycle
        : null,
    lastNote: touch?.consequenceNote ?? null,
    lastNoteCycle: touch ? touch.resolvedCycle ?? touch.cycle ?? null : null,
  };
}

// --- Resolver internals -----------------------------------------------------

/** Fold the response's cost into its declared delta (cost is deducted once). */
function withResponseCost(delta: WorldEffectDelta, cost: number): WorldEffectDelta {
  if (cost <= 0) return delta;
  const player = {
    ...(delta?.player ?? {}),
    dinarii: finiteNumber(delta?.player?.dinarii) - cost,
  };
  return { ...delta, player } as WorldEffectDelta;
}

function findLaunchCommand(
  delta: WorldEffectDelta
): Extract<WorldCommand, { kind: 'launch_arena_bout' }> | undefined {
  return (delta?.commands ?? []).find(
    (command): command is Extract<WorldCommand, { kind: 'launch_arena_bout' }> =>
      command.kind === 'launch_arena_bout'
  );
}

/**
 * Did an order name something that vanished between dispatch and answer? The
 * state is then unchanged *for that order* and the consequence says so.
 */
function missingTarget(
  before: CampaignState,
  after: CampaignState,
  delta: WorldEffectDelta
): boolean {
  const agents = Array.isArray(before.autonomousAgents) ? before.autonomousAgents : [];
  const nations = Array.isArray(before.nations) ? before.nations : [];
  const groups = extraEffectsOf(delta);
  for (const effect of [delta.agent, ...(groups.agents ?? [])]) {
    if (effect && !agents.some((agent) => agent.id === effect.agentId)) return true;
  }
  for (const effect of [delta.nation, ...(groups.nations ?? [])]) {
    if (effect && !nations.some((nation) => nation.id === effect.nationId)) return true;
  }

  for (const command of delta?.commands ?? []) {
    if (command.kind === 'set_trade_route') {
      const nationId = command.nationId;
      const beforeRoutes = (Array.isArray(before.tradeRoutes) ? before.tradeRoutes : []).filter(
        (route) => route.fromNationId === nationId || route.toNationId === nationId
      );
      const afterRoutes = (Array.isArray(after.tradeRoutes) ? after.tradeRoutes : []).filter(
        (route) => route.fromNationId === nationId || route.toNationId === nationId
      );
      if (beforeRoutes.length === 0 || afterRoutes.length === 0) return true;
    }
    if (command.kind === 'issue_standing_mission') {
      const nationId = command.nationId;
      const nations = Array.isArray(before.nations) ? before.nations : [];
      if (!nations.some((nation) => nation.id === nationId)) return true;
      const missions = Array.isArray(after.standingMissions) ? after.standingMissions : [];
      const previousIds = new Set(
        (Array.isArray(before.standingMissions) ? before.standingMissions : []).map(
          (mission) => mission.id
        )
      );
      if (!missions.some((mission) => !previousIds.has(mission.id))) return true;
    }
  }
  return false;
}
