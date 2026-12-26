/**
 * Wave 118 (seat-14, zersetzung-officer) — one Zersetzung resolver.
 *
 * Wave 117 finding Z3/Z5: the Junge's zersetzung was a flat −40 psyche for all
 * eleven techniques, counted nothing for the technique chosen, had no per-target
 * cycle cap and never spoke of humiliation, gang or belief erosion. The office
 * `applyZersetzung` (propagandaEngine.ts:396-577) reads ZERSETZUNG_TECHNIQUES and
 * zersetzungPsycheHit() — the Junge's hand did not.
 *
 * This module is the one table the Junge path reads: each of the eleven
 * techniques gets its own chance, psyche hit (the office's `zersetungPsycheHit`),
 * humiliation, influence, belief-erosion and city-belief move. It also adds what
 * the doctrine asks for and the flat −40 could not express:
 *
 *  - humiliation — read off the shared `zersetzungRecords` ledger (sum of each
 *    recorded technique's humiliation for the target, capped at 100). No new
 *    persisted field: the office's own records and the Junge's land in the same
 *    list (types.ts:146-155).
 *  - a per-target cycle cap (`ZERSETZUNG_TARGET_CYCLE_CAP` = 2 attempts on the
 *    same target in one cycle, across the whole school, counted from every
 *    heir's `jungen.operations` strike records).
 *  - the walking ghost: humiliation 100 and psyche 0 leaves the victim in the
 *    city, `disorder: 'Walking ghost'`, acting on nothing (`isWalkingGhost` is
 *    the reader consumers should call).
 *  - the gang: a brother already in `heir.jungen.gang` is called into the round
 *    for +2 turns and a +25% belief-erosion multiplier, and takes a share of
 *    the darkness reward — a quarter of what the strike itself awarded, read
 *    before the auto-rite's own rise (doctrine/atlantis-jungen.md:139-150).
 *    The share is rounded from the award actually given, with NO floor of 1:
 *    a striker already at 100 is awarded 0 darkness and the brother receives 0
 *    — no phantom darkness is minted (Wave 121 F4; 10 → 3, 5 → 1, 0 → 0).
 *  - belief: the target's psyche/influence move and the city's
 *    `propagandaBelief` moves per technique; the landed strike auto-seals the
 *    zersetzung rite with that round's `beliefErosion` (jungenEngine.ts:324-325).
 *
 * `resolveZersetzung` is a pure transition of CampaignState, seeded like
 * jungeStrike (hashUnit), and returns the state plus a typed outcome. Wave 120
 * — it gates rank itself (isGraduatedJunge, next to the enrolment guard), so
 * a direct call from a probe cannot land on an enrolled non-graduate.
 */

import type {
  AsylumInmate,
  AutonomousAgent,
  CampaignState,
  DynastyHeir,
  JungenOperationRecord,
  PropagandaBelief,
  ZersetzungRecord,
} from './types';
import {
  ZERSETZUNG_TARGET_CYCLE_CAP,
  ZERSETZUNG_LOG_LIMIT,
  ZERSETZUNG_TECHNIQUES,
  addPropagandaBelief,
  psycheDisorder,
  zersetzungPsycheHit,
} from './propagandaEngine';
import { addJungenDarkness, heirJungenDarkness, isGraduatedJunge, performJungenRite } from './jungenEngine';
import { heirJungenHeat } from './jungenMissionBoard';
import { recordDeed } from './deedsEngine';
import { consumeSentient } from './beastLabEngine';
import { recordRemains } from './undertakerEngine';
import { hashUnit } from './madchenKeeper';
import { consortTarget, moodForGrievance } from './spouseDynamics';

/**
 * How many Zersetzung attempts the whole school may spend on one target per
 * cycle. Wave 149 — the constant now lives in propagandaEngine so the office
 * path shares it; re-exported here for the school's callers and tests.
 */
export { ZERSETZUNG_TARGET_CYCLE_CAP };
/** Darkness booked by a landed Zersetzung (before the rite's own rise). */
export const ZERSETZUNG_DARKNESS_REWARD = 10;
/** Heat booked by a landed Zersetzung. */
export const ZERSETZUNG_HEAT = 8;
/** Heat booked by a slipped Zersetzung. */
export const ZERSETZUNG_FAIL_HEAT = 6;
/** The heat meter's ceiling (mirrors JUNGE_STRIKE_HEAT_MAX in jungeTargetOps.ts:45). */
export const ZERSETZUNG_HEAT_MAX = 100;
/** The consort grieves at a landed Zersetzung, as on the Wave 116 strike. */
export const ZERSETZUNG_SPOUSE_GRIEVANCE = 6;
/** Doctrine: the gang buys +2 conversation turns. */
export const ZERSETZUNG_GANG_TURNS = 2;
/** Doctrine: the gang's belief-erosion multiplier for that round (+25%). */
export const ZERSETZUNG_GANG_EROSION_MULTIPLIER = 1.25;
/** The gang brother called in takes a share of the darkness reward. */
export const ZERSETZUNG_GANG_DARKNESS_SHARE = 0.25;
/** Doctrine (atlantis-jungen.md:31): each darkness point above ten adds 3/1000 to belief-erosion. */
export const ZERSETZUNG_DARKNESS_BELIEF_STEP = 0.003;
/** Darkness at or below which the doctrine grants no belief-erosion bonus. */
export const ZERSETZUNG_DARKNESS_BELIEF_FLOOR = 10;
/** The humiliation gauge's ceiling (doctrine/atlantis-jungen.md:270-277). */
export const ZERSETZUNG_HUMILIATION_MAX = 100;
/** The disorder a broken, humiliated victim carries — a walking ghost. */
export const WALKING_GHOST_DISORDER = 'Walking ghost';
/** What a walking ghost is shown doing: nothing at all. */
export const WALKING_GHOST_ACTIVITY = 'A walking ghost — seen in the street, acting on nothing.';

export type ZersetzungTargetKind = 'citizen' | 'heir';

/** What one technique does to a target's mind and name. */
export interface ZersetzungRoundShape {
  /** Success probability the seeded unit roll is measured against. */
  chance: number;
  /** What a landed technique adds to the target's humiliation gauge. */
  humiliation: number;
  /** What a landed technique takes off the target's standing (loyalty / affinity). */
  influence: number;
  /** The belief erosion booked on the sealed zersetzung rite. */
  beliefErosion: number;
  /** The city-wide belief move booked on a landed technique. */
  belief: Partial<PropagandaBelief>;
}

/** The Wave 118 authoring: one row per technique, joined to the office's table. */
const ZERSETZUNG_ROUND_SHAPES: Readonly<Record<string, ZersetzungRoundShape>> = {
  character_assassination: { chance: 0.5, humiliation: 30, influence: 14, beliefErosion: 24, belief: { trust: -2, resentment: 2 } },
  social_isolation: { chance: 0.58, humiliation: 16, influence: 10, beliefErosion: 16, belief: { resentment: 1 } },
  rumor_seeding: { chance: 0.64, humiliation: 10, influence: 6, beliefErosion: 12, belief: { trust: -1, resentment: 2 } },
  relationship_sabotage: { chance: 0.56, humiliation: 24, influence: 12, beliefErosion: 20, belief: { trust: -1, resentment: 1 } },
  intimidation: { chance: 0.72, humiliation: 8, influence: 8, beliefErosion: 10, belief: { fear: 2 } },
  discrediting: { chance: 0.6, humiliation: 26, influence: 14, beliefErosion: 18, belief: { trust: -2 } },
  dead_bird: { chance: 0.68, humiliation: 20, influence: 4, beliefErosion: 14, belief: { fear: 2, resentment: 1 } },
  pebble_counters: { chance: 0.6, humiliation: 22, influence: 6, beliefErosion: 16, belief: { fear: 1, resentment: 1 } },
  time_is_a_circle: { chance: 0.52, humiliation: 28, influence: 12, beliefErosion: 24, belief: { fear: 1, resentment: 2 } },
  hiring_actors: { chance: 0.48, humiliation: 26, influence: 16, beliefErosion: 22, belief: { trust: -1, resentment: 2 } },
  simple_sabotage: { chance: 0.74, humiliation: 6, influence: 6, beliefErosion: 8, belief: { trust: -1 } },
};

export interface ZersetzungTechniqueEffect extends ZersetzungRoundShape {
  id: string;
  name: string;
  /** DA for the attempt — the office's ZERSETZUNG_TECHNIQUES cost. */
  cost: number;
  /** Psyche taken from the target — the office's zersetzungPsycheHit(). */
  psycheHit: number;
  description: string;
  sourceRef?: string;
}

function buildRoundTable(): Record<string, ZersetzungTechniqueEffect> {
  const table: Record<string, ZersetzungTechniqueEffect> = {};
  for (const def of ZERSETZUNG_TECHNIQUES) {
    const shape = ZERSETZUNG_ROUND_SHAPES[def.id];
    if (!shape) continue;
    table[def.id] = {
      ...shape,
      id: def.id,
      name: def.name,
      cost: def.costDinarii,
      psycheHit: zersetzungPsycheHit(def.id),
      description: def.description,
      ...(def.sourceRef ? { sourceRef: def.sourceRef } : {}),
    };
  }
  return table;
}

/**
 * The one technique table: all eleven ZERSETZUNG_TECHNIQUES rows, each with the
 * office's cost and psyche hit plus the Wave 118 chance / humiliation /
 * influence / belief-erosion / city-belief moves.
 */
export const ZERSETZUNG_ROUND_TABLE: Readonly<Record<string, ZersetzungTechniqueEffect>> = buildRoundTable();

/** The same table in the office's printed order, for a UI or a caller loop. */
export const ZERSETZUNG_ROUND_TECHNIQUES: readonly ZersetzungTechniqueEffect[] = ZERSETZUNG_TECHNIQUES.map(
  (def) => ZERSETZUNG_ROUND_TABLE[def.id],
).filter((row): row is ZersetzungTechniqueEffect => Boolean(row));

function clampInt(value: number, min: number, max: number): number {
  const n = Number.isFinite(value) ? Math.round(value) : min;
  return Math.max(min, Math.min(max, n));
}

function finiteCycle(cycle: unknown): number {
  const n = typeof cycle === 'number' && Number.isFinite(cycle) ? Math.floor(cycle) : 0;
  return Math.max(0, n);
}

/**
 * Wave 128 — the darkness scale on a Junge's belief-erosion, read straight from
 * the doctrine: `1 + max(0, darkness − 10) × 0.003` (atlantis-jungen.md:31).
 * Darkness 10 or lower is exactly 1 (no bonus, no penalty); the cap of 100
 * gives 1.27. Non-finite or out-of-range darkness is clamped without throwing.
 */
export function jungenBeliefErosionScale(darkness: number): number {
  const d = typeof darkness === 'number' && Number.isFinite(darkness) ? Math.max(0, Math.min(100, darkness)) : 0;
  return 1 + Math.max(0, d - ZERSETZUNG_DARKNESS_BELIEF_FLOOR) * ZERSETZUNG_DARKNESS_BELIEF_STEP;
}

/**
 * Wave 128 — the city-belief move a technique makes at the Junge's darkness.
 * Each axis keeps its sign and its scaled magnitude is rounded UP to the next
 * whole point (a fractional point of belief is still a point of belief); at
 * scale 1 (darkness ≤ 10) the result is exactly the authored `effect.belief`.
 * Axes the technique does not touch stay absent.
 */
export function scaleJungenBeliefMove(
  belief: Partial<PropagandaBelief> | null | undefined,
  scale: number,
): Partial<PropagandaBelief> {
  const s = typeof scale === 'number' && Number.isFinite(scale) && scale > 1 ? scale : 1;
  const out: Partial<PropagandaBelief> = {};
  for (const axis of ['trust', 'fear', 'resentment'] as const) {
    const value = belief?.[axis];
    if (typeof value !== 'number' || !Number.isFinite(value) || value === 0) continue;
    out[axis] = Math.sign(value) * Math.max(1, Math.ceil(Math.abs(value) * s - 1e-9));
  }
  return out;
}

/**
 * Wave 128 — the receipt sentence for a landed Zersetzung's belief move: the
 * delta each city axis actually took and the erosion booked on the rite.
 * Same shape as `domesticPropagandaSummary` ('belief: trust -2, resentment +2').
 */
export function zersetzungBeliefNote(
  before: PropagandaBelief | null | undefined,
  after: PropagandaBelief | null | undefined,
  beliefErosion: number,
): string {
  const b = before ?? { trust: 0, fear: 0, resentment: 0 };
  const a = after ?? { trust: 0, fear: 0, resentment: 0 };
  const moved = (['trust', 'fear', 'resentment'] as const)
    .map((axis) => {
      const delta = (Number.isFinite(a[axis]) ? a[axis] : 0) - (Number.isFinite(b[axis]) ? b[axis] : 0);
      return delta === 0 ? null : `${axis} ${delta > 0 ? '+' : '-'}${Math.abs(delta)}`;
    })
    .filter((part): part is string => Boolean(part));
  return `belief: ${moved.length > 0 ? moved.join(', ') : 'unchanged'}; erosion ${Math.max(0, Math.round(beliefErosion))}`;
}

function psycheOf(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? clampInt(value, 0, 100) : 100;
}

function updateHeir(
  campaign: CampaignState,
  heirId: string,
  fn: (heir: DynastyHeir) => DynastyHeir,
): CampaignState {
  const heirs = Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [];
  let touched = false;
  const next = heirs.map((h) => {
    if (h.id !== heirId) return h;
    touched = true;
    return fn(h);
  });
  if (!touched) return campaign;
  return { ...campaign, dynasty: { ...campaign.dynasty, heirs: next } };
}

function withSpouseGrievance(state: CampaignState, delta: number): CampaignState {
  const sp = state.spouseState;
  if (!sp) return state;
  const base = typeof sp.grievance === 'number' && Number.isFinite(sp.grievance) ? sp.grievance : 0;
  const grievance = clampInt(base + delta, 0, 100);
  return { ...state, spouseState: { ...sp, grievance, mood: moodForGrievance(grievance) } };
}

/** A person the shadow broke is committed to the Insane Asylum (one record per origin). */
function asylumInmateFor(
  name: string,
  originKind: AsylumInmate['originKind'],
  originId: string,
  cycle: number,
  disorder: string,
  heirSnapshot?: AsylumInmate['heirSnapshot'],
): AsylumInmate {
  return {
    id: 'inmate_' + cycle + '_' + originId,
    name,
    originKind,
    originId,
    psyche: 0,
    disorder,
    criminalRecord: 20,
    institutionalized: true,
    enslaved: false,
    tortured: false,
    committedCycle: cycle,
    ...(heirSnapshot ? { heirSnapshot } : {}),
  };
}

function withAsylumInmate(state: CampaignState, record: AsylumInmate): CampaignState {
  const list = Array.isArray(state.asylumInmates) ? state.asylumInmates : [];
  if (list.some((i) => i.originKind === record.originKind && i.originId === record.originId)) return state;
  return { ...state, asylumInmates: [record, ...list] };
}

interface ZersetzungTargetView {
  id: string;
  name: string;
  kind: ZersetzungTargetKind;
  psyche: number;
  /** loyalty for a citizen, affinity for an heir. */
  influence: number;
}

/** Any mind in the campaign (agent or heir) — no fairness filter. Used by isWalkingGhost. */
function readMind(campaign: CampaignState, targetId: string): ZersetzungTargetView | null {
  const agent = (Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : []).find(
    (a) => a && a.id === targetId,
  );
  if (agent) {
    return {
      id: agent.id,
      name: agent.name,
      kind: 'citizen',
      psyche: psycheOf(agent.psyche),
      influence: clampInt(agent.loyalty, 0, 100),
    };
  }
  const heir = (Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : []).find(
    (h) => h && h.id === targetId,
  );
  if (heir) {
    return {
      id: heir.id,
      name: heir.name,
      kind: 'heir',
      psyche: psycheOf(heir.psyche),
      influence: clampInt(heir.affinity, -100, 100),
    };
  }
  return null;
}

/** A fair-game Zersetzung target: a citizen (never the consort's agent) or another heir. */
function findZersetzungTarget(
  campaign: CampaignState,
  heirId: string,
  targetId: string,
): ZersetzungTargetView | null {
  if (!targetId || targetId === heirId) return null;
  const mind = readMind(campaign, targetId);
  if (!mind) return null;
  if (mind.kind === 'citizen') {
    const consort = consortTarget(campaign);
    if (consort?.agentId === mind.id) return null;
  }
  return mind;
}

/**
 * The target's humiliation gauge (0-100): the sum of the humiliation each
 * recorded Zersetzung against them carried, read straight off the shared
 * `zersetzungRecords` ledger (office and Junge land in the same list). A
 * technique missing from the table contributes nothing.
 */
export function zersetzungHumiliationOf(campaign: CampaignState, targetId: string): number {
  const records = Array.isArray(campaign.zersetzungRecords) ? campaign.zersetzungRecords : [];
  let total = 0;
  for (const r of records) {
    if (!r || r.targetId !== targetId) continue;
    const shape = ZERSETZUNG_ROUND_SHAPES[r.techniqueId];
    if (shape) total += shape.humiliation;
  }
  return Math.min(ZERSETZUNG_HUMILIATION_MAX, Math.max(0, total));
}

/**
 * How many Zersetzung attempts the whole school has already spent on this target
 * in the given cycle. The office and the Junge share one twice-a-cycle cap, so
 * this reads the shared zersetzungRecords ledger (every landed strike, office or
 * Junge) plus the school's slipped attempts, which never land and so exist only
 * on the operation log.
 */
export function zersetzungAttemptsThisCycle(
  campaign: CampaignState,
  targetId: string,
  cycle: number = campaign.cycle,
): number {
  const round = finiteCycle(cycle);
  // Every landed strike — office and Junge alike — writes a ZersetzungRecord to
  // the shared ledger. Count those first.
  let count = (campaign.zersetzungRecords ?? []).filter(
    (r) => finiteCycle(r.cycle) === round && r.targetId === targetId,
  ).length;
  // A slipped attempt costs its price and books fail heat but never lands, so it
  // never reaches the ledger; it still spends one of the school's two attempts.
  const heirs = Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [];
  for (const h of heirs) {
    const ops = Array.isArray(h?.jungen?.operations) ? h.jungen.operations : [];
    for (const op of ops) {
      if (!op) continue;
      if (
        op.kind === 'strike' &&
        op.method === 'zersetzung' &&
        op.targetId === targetId &&
        finiteCycle(op.cycle) === round &&
        op.success === false
      ) {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * Doctrine's walking ghost: humiliation 100 and psyche 0. The victim remains in
 * the city but acts on nothing — consumers should let `isWalkingGhost` skip
 * them in ticks and missions.
 */
export function isWalkingGhost(campaign: CampaignState, targetId: string): boolean {
  const mind = readMind(campaign, targetId);
  if (!mind) return false;
  return mind.psyche <= 0 && zersetzungHumiliationOf(campaign, targetId) >= ZERSETZUNG_HUMILIATION_MAX;
}

export interface ZersetzungRoundOptions {
  /** A brother already in `heir.jungen.gang`: +2 turns and +25% belief erosion this round. */
  gangBrotherId?: string | null;
  /** Optional forced unit roll in [0, 1) — tests only; defaults to the seeded hashUnit roll. */
  unit?: number;
}

export interface ZersetzungRoundOutcome {
  techniqueId: string;
  techniqueName: string;
  targetId: string;
  targetName: string;
  targetKind: ZersetzungTargetKind;
  cost: number;
  roll: number;
  chance: number;
  success: boolean;
  psycheBefore: number;
  psycheAfter: number;
  humiliationBefore: number;
  humiliationAfter: number;
  influenceBefore: number;
  influenceAfter: number;
  beliefErosion: number;
  /** Wave 128 — the darkness scale applied to beliefErosion and the city-belief move (1 at darkness ≤ 10). */
  beliefScale: number;
  /** Wave 128 — the receipt sentence for the belief move; present only on a landed round. */
  beliefNote?: string;
  cityBeliefBefore: PropagandaBelief;
  cityBeliefAfter: PropagandaBelief;
  /** humiliation 100 and psyche 0: left in the city, acting on nothing. */
  ghost: boolean;
  /** taken out of the living register (Asylum or, for an heir, consumed). */
  removed: boolean;
  /** committed to the Insane Asylum this round. */
  committed: boolean;
  darknessDelta: number;
  heatDelta: number;
  gangBrotherId: string | null;
  /** conversation turns the gang bought (2 when a brother was called in). */
  gangTurns: number;
  /** darkness the called-in brother took from the reward. */
  gangDarkness: number;
  /** true when this landed strike auto-sealed the zersetzung rite. */
  riteSealed: boolean;
  /** attempts already spent on this target this cycle before this one. */
  attemptsBefore: number;
}

export interface ZersetzungRoundResult {
  state: CampaignState;
  ok: boolean;
  message: string;
  outcome?: ZersetzungRoundOutcome;
}

function refuse(campaign: CampaignState, message: string): ZersetzungRoundResult {
  return { state: campaign, ok: false, message };
}

/**
 * Resolve one Zersetzung attempt by a Junge against a citizen or another heir.
 *
 * Refuses (state untouched) on: unknown heir, an heir not of the Atlantis
 * Jungen, an enrolled heir who has not yet earned the Junge · Elite rank,
 * unknown technique, a target without a mind (pets, beasts, the
 * consort, the psychiatrist), a walking ghost, a target already worked
 * ZERSETZUNG_TARGET_CYCLE_CAP times this cycle, a gang brother not in the
 * gang, or a purse short of the technique's cost. The cost is spent on the
 * attempt whether it lands or slips.
 *
 * A landed technique: adds darkness (then auto-seals the zersetzung rite with
 * this round's beliefErosion), takes the technique's psyche hit, adds its
 * humiliation, takes its influence (loyalty / affinity), moves the city's
 * propagandaBelief, grips the consort, writes a ZersetzungRecord, a strike
 * operation record, a deed, and — at psyche 0 — either leaves a walking ghost
 * (humiliation 100) or commits the broken mind to the Asylum (humiliation < 100).
 */
export function resolveZersetzung(
  campaign: CampaignState,
  heirId: string,
  targetId: string,
  techniqueId: string,
  opts: ZersetzungRoundOptions = {},
): ZersetzungRoundResult {
  const heir = campaign.dynasty?.heirs?.find((h) => h.id === heirId);
  if (!heir) return refuse(campaign, 'No such heir.');
  if (!heir.jungen?.enrolled) {
    return refuse(campaign, `${heir.name} is not of the Atlantis Jungen.`);
  }
  // Wave 120 — F9: rank is enforced here too, so a direct resolver call from a
  // probe cannot land on an enrolled non-graduate (jungeStrike already gates).
  if (!isGraduatedJunge(heir)) {
    return refuse(
      campaign,
      `${heir.name} has not yet earned the Junge · Elite rank — the direct strike is a graduate's work.`,
    );
  }
  const effect = ZERSETZUNG_ROUND_TABLE[techniqueId];
  if (!effect) return refuse(campaign, 'Unknown Zersetzung technique.');
  const target = findZersetzungTarget(campaign, heirId, targetId);
  if (!target) {
    return refuse(
      campaign,
      'Zersetzung works on the mind of a citizen or a member of the family — not on this target.',
    );
  }
  const cycle = finiteCycle(campaign.cycle);
  const humiliationBefore = zersetzungHumiliationOf(campaign, targetId);
  if (target.psyche <= 0 && humiliationBefore >= ZERSETZUNG_HUMILIATION_MAX) {
    return refuse(
      campaign,
      `${target.name} is already a walking ghost — a broken mind with nothing left to break.`,
    );
  }
  const attemptsBefore = zersetzungAttemptsThisCycle(campaign, targetId, cycle);
  if (attemptsBefore >= ZERSETZUNG_TARGET_CYCLE_CAP) {
    return refuse(
      campaign,
      `${target.name} has already been worked ${attemptsBefore} times this cycle — the school leaves a target in peace until the next cycle.`,
    );
  }
  let gangBrotherId: string | null = null;
  let gangBrotherName = '';
  if (opts.gangBrotherId) {
    const gid = opts.gangBrotherId;
    const brother = campaign.dynasty?.heirs?.find((h) => h.id === gid);
    const inGang = Array.isArray(heir.jungen.gang) && heir.jungen.gang.includes(gid);
    if (gid === heirId || !brother || !inGang || !brother.jungen?.enrolled) {
      return refuse(
        campaign,
        'That brother cannot be called into the Zersetzung — only another enrolled Junge already in the gang may stand with him.',
      );
    }
    gangBrotherId = gid;
    gangBrotherName = brother.name;
  }
  const purse =
    typeof campaign.dinarii === 'number' && Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  if (purse < effect.cost) {
    return refuse(campaign, `The ${effect.name.toLowerCase()} needs ${effect.cost} DA; you have ${purse}.`);
  }

  const seed = `${cycle}|${heirId}|${targetId}|zersetzung|${techniqueId}|${attemptsBefore}`;
  const forced = opts.unit;
  const raw = typeof forced === 'number' && Number.isFinite(forced) ? forced : hashUnit(seed);
  const roll = Math.max(0, Math.min(0.999999, raw));
  const success = roll < effect.chance;

  const beforeHeat = heirJungenHeat(heir);
  const beforeDark = heirJungenDarkness(heir);
  const beforeBelief: PropagandaBelief = campaign.propagandaBelief ?? { trust: 0, fear: 0, resentment: 0 };
  const cityBeliefBefore: PropagandaBelief = { ...beforeBelief };
  let next: CampaignState = { ...campaign, dinarii: purse - effect.cost };
  let darknessDelta = 0;
  let psycheAfter = target.psyche;
  let humiliationAfter = humiliationBefore;
  let influenceAfter = target.influence;
  let beliefErosion = 0;
  let beliefScale = 1;
  let beliefNote: string | undefined;
  let ghost = false;
  let removed = false;
  let committed = false;
  let gangDarkness = 0;
  let gangShare = 0;
  let riteSealed = false;

  if (success) {
    next = addJungenDarkness(next, heirId, ZERSETZUNG_DARKNESS_REWARD);
    // Wave 120 — F8: a gang brother's share is a quarter of the darkness THE
    // STRIKE awarded (clamped by the 100 cap), read BEFORE the auto-rite adds
    // its own rise. A sealed Elite still gives 10 -> 3; a legacy graduate's
    // unsealed rite (28 total) must not inflate the gang's cut to 7.
    // Wave 121 — F4: the share is rounded from the award actually given and
    // has NO floor of 1. A striker already at 100 is awarded 0, so the called
    // brother receives 0 — no phantom darkness is minted. At 95 the award is
    // 5 and the brother takes round(5 × 0.25) = 1.
    const afterStrikeDark = heirJungenDarkness(next.dynasty.heirs.find((h) => h.id === heirId));
    gangShare = Math.round((afterStrikeDark - beforeDark) * ZERSETZUNG_GANG_DARKNESS_SHARE);
    // Wave 128 — the doctrine's darkness scale (3/1000 per point above 10) lands
    // on the belief erosion and on the city-belief move; the gang's +25% is
    // multiplied on top of it. Darkness 10 or lower is exactly the authored row.
    beliefScale = jungenBeliefErosionScale(beforeDark);
    beliefErosion = Math.round(
      effect.beliefErosion * beliefScale * (gangBrotherId ? ZERSETZUNG_GANG_EROSION_MULTIPLIER : 1),
    );
    // Seal the rite BEFORE the target is committed/removed, so the proof names a
    // target that is still on the books.
    const sealed = performJungenRite(next, heirId, 'zersetzung', {
      targetId: target.id,
      targetName: target.name,
      techniqueId: effect.id,
      beliefErosion,
    });
    if (sealed.ok) {
      next = sealed.state;
      riteSealed = true;
    }

    psycheAfter = Math.max(0, target.psyche - effect.psycheHit);
    humiliationAfter = Math.min(ZERSETZUNG_HUMILIATION_MAX, humiliationBefore + effect.humiliation);
    ghost = humiliationAfter >= ZERSETZUNG_HUMILIATION_MAX && psycheAfter <= 0;
    const cause = `Zersetzung (${effect.name}) by ${heir.name} of the Atlantis Jungen`;

    if (target.kind === 'citizen') {
      const agents = Array.isArray(next.autonomousAgents) ? next.autonomousAgents : [];
      const agent = agents.find((a) => a.id === target.id);
      if (agent) {
        influenceAfter = clampInt((Number.isFinite(agent.loyalty) ? agent.loyalty : 0) - effect.influence, 0, 100);
        if (ghost) {
          next = {
            ...next,
            autonomousAgents: agents.map((a) =>
              a.id === target.id
                ? {
                    ...a,
                    psyche: 0,
                    disorder: WALKING_GHOST_DISORDER,
                    currentActivity: WALKING_GHOST_ACTIVITY,
                    loyalty: influenceAfter,
                  }
                : a,
            ),
          };
        } else if (psycheAfter <= 0) {
          next = recordRemains(next, { name: agent.name, kind: 'citizen', cause });
          next = { ...next, autonomousAgents: agents.filter((a) => a.id !== target.id) };
          next = withAsylumInmate(next, asylumInmateFor(agent.name, 'citizen', agent.id, cycle, 'Zersetzung trauma'));
          removed = true;
          committed = true;
        } else {
          next = {
            ...next,
            autonomousAgents: agents.map((a) =>
              a.id === target.id
                ? { ...a, psyche: psycheAfter, disorder: psycheDisorder(psycheAfter), loyalty: influenceAfter }
                : a,
            ),
          };
        }
      }
    } else {
      const victim = (next.dynasty?.heirs ?? []).find((h) => h.id === target.id);
      if (victim) {
        const aff = typeof victim.affinity === 'number' && Number.isFinite(victim.affinity) ? victim.affinity : 0;
        influenceAfter = clampInt(aff - effect.influence, -100, 100);
        if (ghost) {
          next = updateHeir(next, victim.id, (h) => ({
            ...h,
            psyche: 0,
            disorder: WALKING_GHOST_DISORDER,
            affinity: influenceAfter,
          }));
        } else if (psycheAfter <= 0) {
          next = recordRemains(next, { name: victim.name, kind: 'heir', cause });
          next = consumeSentient(next, victim.id, 'heir');
          next = withAsylumInmate(
            next,
            asylumInmateFor(victim.name, 'heir', victim.id, cycle, 'Zersetzung trauma', victim),
          );
          removed = true;
          committed = true;
        } else {
          next = updateHeir(next, victim.id, (h) => ({
            ...h,
            psyche: psycheAfter,
            disorder: psycheDisorder(psycheAfter),
            affinity: influenceAfter,
          }));
        }
      }
    }

    next = {
      ...next,
      propagandaBelief: addPropagandaBelief(next.propagandaBelief, scaleJungenBeliefMove(effect.belief, beliefScale)),
    };
    beliefNote = zersetzungBeliefNote(cityBeliefBefore, next.propagandaBelief, beliefErosion);
    if (next.spouseState) next = withSpouseGrievance(next, ZERSETZUNG_SPOUSE_GRIEVANCE);

    const record: ZersetzungRecord = {
      id: `zers_junge_${cycle}_${heirId}_${targetId}_${(next.zersetzungRecords ?? []).length}`,
      techniqueId: effect.id,
      techniqueName: effect.name,
      targetId: target.id,
      targetKind: target.kind === 'heir' ? 'heir' : 'agent',
      targetName: target.name,
      cycle,
      summary: ghost
        ? `${effect.name} broke ${target.name} into a walking ghost.`
        : removed
          ? `${effect.name} broke ${target.name}; the Asylum received the husk.`
          : `${effect.name} landed on ${target.name}: psyche ${psycheAfter}/100, humiliation ${humiliationAfter}/100.`,
    };
    const log = Array.isArray(next.zersetzungRecords) ? next.zersetzungRecords : [];
    next = { ...next, zersetzungRecords: [record, ...log].slice(0, ZERSETZUNG_LOG_LIMIT) };

    darknessDelta = heirJungenDarkness(next.dynasty.heirs.find((h) => h.id === heirId)) - beforeDark;
  }

  const heatTarget = clampInt(beforeHeat + (success ? ZERSETZUNG_HEAT : ZERSETZUNG_FAIL_HEAT), 0, ZERSETZUNG_HEAT_MAX);
  const heatDelta = heatTarget - beforeHeat;

  next = updateHeir(next, heirId, (h) => {
    const prev = Array.isArray(h.jungen?.operations) ? h.jungen.operations : [];
    const record: JungenOperationRecord = {
      id: `jungen_strike_${cycle}_${heirId}_${targetId}_zersetzung_${prev.length}`,
      kind: 'strike',
      targetId: target.id,
      targetName: target.name,
      cycle,
      success,
      darknessDelta,
      heatDelta,
      method: 'zersetzung',
      detail: `${effect.name}: ${success ? 'landed' : 'slipped'} against ${target.name} (${target.kind}).`,
    };
    return {
      ...h,
      jungen: {
        ...(h.jungen ?? {}),
        enrolled: h.jungen?.enrolled ?? true,
        trainingCycles: h.jungen?.trainingCycles ?? 0,
        graduated: h.jungen?.graduated ?? false,
        heat: heatTarget,
        operations: [...prev, record],
        lastStrikeCycle: { ...(h.jungen?.lastStrikeCycle ?? {}), [target.id]: cycle },
        ...(success && h.jungen?.firstDemolitionCycle === undefined
          ? { firstDemolitionCycle: cycle }
          : {}),
      },
    };
  });

  if (success && gangBrotherId) {
    const beforeBrother = heirJungenDarkness(next.dynasty.heirs.find((h) => h.id === gangBrotherId));
    next = addJungenDarkness(next, gangBrotherId, gangShare);
    const afterBrother = heirJungenDarkness(next.dynasty.heirs.find((h) => h.id === gangBrotherId));
    gangDarkness = afterBrother - beforeBrother;
  }

  if (success) {
    next = recordDeed(next, 'zersetzung', `${heir.name} of the Atlantis Jungen (${effect.name}) struck ${target.name}.`);
  }

  const afterHeir = next.dynasty.heirs.find((h) => h.id === heirId);
  const afterHeat = heirJungenHeat(afterHeir);
  const afterDark = heirJungenDarkness(afterHeir);
  let message: string;
  if (success) {
    const bits = [
      `${heir.name} lands ${effect.name} upon ${target.name}: psyche ${psycheAfter}/100, humiliation ${humiliationAfter}/100`,
    ];
    if (ghost) bits.push('a walking ghost, left in the street');
    else if (removed) bits.push('committed to the Asylum');
    if (gangBrotherId) bits.push(`${gangBrotherName} stood with him (+${ZERSETZUNG_GANG_TURNS} turns, +25% erosion)`);
    message = `${bits.join('; ')}. Darkness ${afterDark}/100, heat ${afterHeat}/100. ${beliefNote}.`;
  } else {
    message = `${heir.name}'s ${effect.name} upon ${target.name} slips. The coin is spent; heat rises to ${afterHeat}/100.`;
  }
  next = { ...next, markusBriefing: message };

  const cityBeliefAfter: PropagandaBelief = next.propagandaBelief ?? beforeBelief;
  return {
    state: next,
    ok: true,
    message,
    outcome: {
      techniqueId: effect.id,
      techniqueName: effect.name,
      targetId: target.id,
      targetName: target.name,
      targetKind: target.kind,
      cost: effect.cost,
      roll,
      chance: effect.chance,
      success,
      psycheBefore: target.psyche,
      psycheAfter,
      humiliationBefore,
      humiliationAfter,
      influenceBefore: target.influence,
      influenceAfter,
      beliefErosion,
      beliefScale,
      ...(beliefNote ? { beliefNote } : {}),
      cityBeliefBefore,
      cityBeliefAfter: { ...cityBeliefAfter },
      ghost,
      removed,
      committed,
      darknessDelta,
      heatDelta,
      gangBrotherId,
      gangTurns: gangBrotherId ? ZERSETZUNG_GANG_TURNS : 0,
      gangDarkness,
      riteSealed,
      attemptsBefore,
    },
  };
}
