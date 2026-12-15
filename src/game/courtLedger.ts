/**
 * The Court Ledger (Wave 42) — a pure, read-only snapshot of one foreign
 * court's standing with the Imperium, drawn from the living-world ledger.
 *
 * The arena's envoy moods and the War Table dossier read the same pair
 * record and the same mood thresholds; no new save field, state or planner.
 */
import type { CampaignState, LivingWorldState, NationRelation, WorldDispatch } from './types';
import {
  WORLD_PLAYER_ACTOR_ID,
  ensureLivingWorld,
  worldPairKey,
} from './livingWorld/model';

export type CourtLedgerMood = 'admiring' | 'warm' | 'neutral' | 'wary' | 'scornful';

export interface CourtLedgerConsequence {
  id: string;
  title: string;
  note: string;
  cycle: number;
  actorName: string;
}

export interface CourtLedger {
  nationId: string;
  nationName: string;
  hasPair: boolean;
  /** Pair standing with the Imperium, finite and clamped to -100..100. */
  standing: number;
  mood: CourtLedgerMood;
  moodLabel: string;
  casusBelli: string | null;
  atWarWith: string | null;
  atWarWithName: string | null;
  warSinceCycle: number | null;
  lastEventCycle: number;
  lastConsequence: CourtLedgerConsequence | null;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}

function cleanString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** Mirrors envoyMood in arenaDiplomacy.ts exactly. */
function moodFor(standing: number): { mood: CourtLedgerMood; moodLabel: string } {
  if (standing >= 35) return { mood: 'admiring', moodLabel: 'Admiring' };
  if (standing >= 10) return { mood: 'warm', moodLabel: 'Warm' };
  if (standing >= -10) return { mood: 'neutral', moodLabel: 'Neutral' };
  if (standing >= -35) return { mood: 'wary', moodLabel: 'Wary' };
  return { mood: 'scornful', moodLabel: 'Scornful' };
}

function nationList(campaign: CampaignState): Array<Record<string, unknown>> {
  const nations = (campaign as { nations?: unknown } | null | undefined)?.nations;
  if (!Array.isArray(nations)) return [];
  return nations.filter(
    (nation): nation is Record<string, unknown> => !!nation && typeof nation === 'object'
  );
}

function pairRecord(state: LivingWorldState, nationId: string): NationRelation | null {
  if (!nationId) return null;
  const pairKey = worldPairKey(nationId, WORLD_PLAYER_ACTOR_ID);
  const relations = Array.isArray(state?.relations) ? state.relations : [];
  for (const relation of relations) {
    if (!relation || typeof relation !== 'object') continue;
    if (relation.pairKey === pairKey) return relation;
  }
  return null;
}

/** Does this dispatch touch the nation through a nation participant? */
function participantTouches(dispatch: WorldDispatch, nationId: string): boolean {
  const participants = (dispatch as { participants?: unknown }).participants;
  if (!Array.isArray(participants)) return false;
  return participants.some(
    (participant) =>
      !!participant &&
      typeof participant === 'object' &&
      (participant as { kind?: unknown }).kind === 'nation' &&
      (participant as { id?: unknown }).id === nationId
  );
}

/** Does this dispatch touch the nation through its kind-specific payload? */
function payloadTouches(dispatch: WorldDispatch, nationId: string): boolean {
  const payload = (dispatch as { payload?: unknown }).payload;
  if (!payload || typeof payload !== 'object') return false;
  const record = payload as Record<string, unknown>;
  for (const key of ['nationId', 'aggressorId', 'defenderId', 'targetNationId']) {
    if (record[key] === nationId) return true;
  }
  const nationIds = record.nationIds;
  if (nationIds === nationId) return true;
  return Array.isArray(nationIds) && nationIds.some((id) => id === nationId);
}

function dispatchTouches(dispatch: WorldDispatch, nationId: string): boolean {
  return participantTouches(dispatch, nationId) || payloadTouches(dispatch, nationId);
}

/** Newest history entry with a non-null consequence note touching the nation. */
function lastConsequenceFor(
  state: LivingWorldState,
  nationId: string
): CourtLedgerConsequence | null {
  const history = Array.isArray(state?.history) ? state.history : [];
  let best: { dispatch: WorldDispatch; cycle: number } | null = null;
  for (const dispatch of history) {
    if (!dispatch || typeof dispatch !== 'object') continue;
    const note = cleanString((dispatch as { consequenceNote?: unknown }).consequenceNote);
    if (!note) continue;
    if (!dispatchTouches(dispatch, nationId)) continue;
    const cycle = finiteNumber((dispatch as { cycle?: unknown }).cycle, 0);
    // History is stored newest-first; using cycle as the primary key also
    // handles a hand-built oldest-first history without mutating anything.
    if (!best || cycle > best.cycle) best = { dispatch, cycle };
  }
  if (!best) return null;
  const entry = best.dispatch as {
    id?: unknown;
    title?: unknown;
    actorName?: unknown;
  };
  return {
    id: cleanString(entry.id) ?? '',
    title: cleanString(entry.title) ?? '',
    note: cleanString((best.dispatch as { consequenceNote?: unknown }).consequenceNote) ?? '',
    cycle: best.cycle,
    actorName: cleanString(entry.actorName) ?? '',
  };
}

/**
 * Read the Court Ledger for one nation. Total over legacy/partial saves and
 * corrupt ledger rows: never throws, never mutates, absent data reads empty.
 */
export function courtLedgerFor(campaign: CampaignState, nationId: string): CourtLedger {
  const id = typeof nationId === 'string' ? nationId : '';
  const nations = nationList(campaign);
  const nation = nations.find((entry) => entry.id === id);
  const nationName = cleanString(nation?.name) ?? id;
  const state = ensureLivingWorld(campaign);
  const record = pairRecord(state, id);

  const rawStanding = record
    ? finiteNumber((record as { value?: unknown }).value, 0)
    : 0;
  const standing = clamp(rawStanding, -100, 100);
  const { mood, moodLabel } = moodFor(standing);

  const casusBelli = record
    ? cleanString((record as { casusBelli?: unknown }).casusBelli)
    : null;
  const atWarWith = record
    ? cleanString((record as { atWarWith?: unknown }).atWarWith)
    : null;
  const warNation = atWarWith
    ? nations.find((entry) => entry.id === atWarWith)
    : undefined;
  const atWarWithName = warNation ? cleanString(warNation.name) : null;

  const warSinceRaw = record ? (record as { warSinceCycle?: unknown }).warSinceCycle : null;
  const warSinceCycle =
    typeof warSinceRaw === 'number' && Number.isFinite(warSinceRaw) ? warSinceRaw : null;
  const lastEventCycle = record
    ? finiteNumber((record as { lastEventCycle?: unknown }).lastEventCycle, 0)
    : 0;

  return {
    nationId: id,
    nationName,
    hasPair: record !== null,
    standing,
    mood,
    moodLabel,
    casusBelli,
    atWarWith,
    atWarWithName,
    warSinceCycle,
    lastEventCycle,
    lastConsequence: lastConsequenceFor(state, id),
  };
}
