/**
 * W2-H — The Three Dark Verbs: pure, deterministic offer builders for the
 * in-world rites of the walkable city.
 *
 *   • The Gutter's Cut  (Broker's Scale)   — the current role's first ready,
 *     affordable predatory civic choice (`dinarii > 0`, else `dominance > 0`).
 *   • The Sentence      (Carnifex's Dais)  — the Executioner's `public_example`
 *     protocol against the first war captive awaiting sentence.
 *   • The Whisper       (a rival legation) — `rumor_seeding` (60 DA, influence
 *     −9, Shadow +3) through the Council's own Zersetzung gate.
 *
 * No new state, no new rule: every gate and number comes from an existing
 * engine helper. Each offer carries both the engine's **nominal** effect (the
 * authored intent, e.g. `trust: -5`) and the **applied** delta measured by
 * running the real, pure engine call on the campaign and diffing the returned
 * state (`appliedTrust: -1` at `trust: 1`). Standing bounds (0–100 counters,
 * influence clamped at 0, a missing origin nation, a full remains ledger) are
 * therefore visible in the offer instead of being silently contradicted.
 *
 * Read-only and deterministic — the campaign passed in is never mutated,
 * nothing here reads the clock or randomness, and corrupt records fail closed
 * (null + readable reason) instead of throwing. App still owns the actual
 * state transition; the measurement call here only feeds the preview, and the
 * measured state is discarded. `WorldRitesPanel` owns presentation.
 */
import type { CampaignState, CivicRoleId, RivalFaction } from './types';
import {
  civicDutyChoicesAvailable,
  civicRoleDuties,
  civicRoleTrust,
  civicRoleXp,
  getCivicRole,
  performCivicRoleDuty,
} from './civicRoleEngine';
import { officePracticeView, performOfficePractice } from './officePractices';
import { applyZersetzung, ZERSETZUNG_TECHNIQUES } from './propagandaEngine';
import { canPerformStageGatedAction, canUseStageGatedFeature } from './actionGating';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export type GutterCutStatus = 'ready' | 'sealed' | 'locked' | 'unavailable';
export type SentenceStatus = 'ready' | 'office' | 'spent' | 'no_subject' | 'unavailable';
export type WhisperStatus =
  | 'ready'
  | 'stage'
  | 'office'
  | 'purse'
  | 'no_rival'
  | 'unknown_rival'
  | 'unavailable';

/** Shared envelope: `offer` is non-null iff `status === 'ready'`. */
export interface RiteOfferResult<T, S extends string> {
  offer: T | null;
  /** Empty string iff the offer is available; otherwise the engine's refusal / empty-state copy. */
  reason: string;
  /** Narrow status the panel uses for copy and `data-status`. */
  status: S;
}

/**
 * One delta whose actual engine application differs from the nominal effect
 * (a standing bound was hit, an origin nation was absent, a ledger was full…).
 * Values are **signed changes** (negative = loss), matching `trust: -5` /
 * `influence −9`: `nominal` is the authored intent, `applied` is the measured
 * state diff. The Whisper's positive `influenceDrop` therefore appears here as
 * `nominal: -9, applied: -5`.
 */
export interface RiteClamp {
  /** Stable delta key (`trust`, `dominance`, `influenceDrop`, …). */
  field: string;
  /** Short human label used by the clamp note (`trust`, `Dominance`, `influence`, …). */
  label: string;
  /** Nominal signed change (negative = loss). */
  nominal: number;
  /** Applied signed change (negative = loss). */
  applied: number;
}

/** Shared clamp truth carried by every offer. */
export interface RiteClampInfo {
  /** True iff at least one nominal delta differs from what the engine actually applies. */
  clamped: boolean;
  /** Every delta the engine reduced (or blocked) on this campaign, nominal vs applied. */
  clamps: RiteClamp[];
}

/** The Gutter's Cut — the first ready predatory choice of the current civic role. */
export interface GutterCutOffer extends RiteClampInfo {
  rite: 'gutter';
  roleId: CivicRoleId;
  roleName: string;
  dutyId: string;
  dutyTitle: string;
  dutyVerb: string;
  choiceId: string;
  choiceLabel: string;
  /** `"<duty title> — <choice label>"` (the authored choice, made legible at the Scale). */
  label: string;
  /** The engine-authored choice detail, verbatim. */
  detail: string;
  /** The engine-authored narrative outcome, verbatim. */
  outcome: string;
  /** Authored/nominal effects (same numbers as `choice.effects`), before standing bounds. */
  xp: number;
  trust: number;
  dinarii: number;
  ethical: number;
  dominance: number;
  /** Actual deltas measured by running performCivicRoleDuty on the campaign (state diff). */
  appliedXp: number;
  appliedTrust: number;
  appliedDinarii: number;
  appliedEthical: number;
  appliedDominance: number;
}

/** The Sentence — the Executioner's Public Example on the first prisoner. */
export interface SentenceOffer extends RiteClampInfo {
  rite: 'sentence';
  subjectId: string;
  subjectName: string;
  /** The engine's subject ledger line (e.g. `war captive · intel 20`). */
  subjectDetail: string;
  protocolId: 'public_example';
  protocolName: string;
  protocolDescription: string;
  /** The engine's protocol effect text, verbatim. */
  effect: string;
  /** `"Public Example on <name>"`. */
  label: string;
  /** `"removed · Dominance +4 · Tyranny +2 · Ethics −4 · Suspicion −3 · a body for the Libitinarius."` */
  detail: string;
  /** Authored/nominal deltas of Public Example, before standing bounds. */
  dominance: number;
  tyranny: number;
  ethical: number;
  suspicion: number;
  stability: number;
  dinarii: number;
  energy: number;
  /** Actual deltas measured by running performOfficePractice on the campaign (state diff). */
  appliedDominance: number;
  appliedTyranny: number;
  appliedEthical: number;
  appliedSuspicion: number;
  appliedStability: number;
  appliedDinarii: number;
  appliedEnergy: number;
  /** Whether the engine really removed the named prisoner (state diff of `prisoners`). */
  appliedRemovesSubject: boolean;
  /** How many new remains records the engine really recorded (1 even at the ledger cap). */
  appliedRemainsAdded: number;
  /** Nominal intent (`true`): Public Example always removes the subject… */
  removesSubject: true;
  /** …and records a body for the Libitinarius. Compare the `applied*` fields for the measured result. */
  grantsRemains: true;
}

/** The Whisper — Rumor Seeding against one rival legation. */
export interface WhisperOffer extends RiteClampInfo {
  rite: 'whisper';
  rivalId: string;
  rivalName: string;
  leaderName: string;
  leaderTitle: string;
  influenceBefore: number;
  influenceAfter: number;
  disenfranchisedAfter: boolean;
  techniqueId: 'rumor_seeding';
  techniqueName: string;
  techniqueDescription: string;
  /** Nominal price (same as the technique table row). */
  costDinarii: number;
  /** Nominal influence drop (9 for Rumor Seeding), before the floor at 0. */
  influenceDrop: number;
  /** Nominal Shadow gain (3). */
  shadow: number;
  /** `"Rumor Seeding"`. */
  label: string;
  /** `"60 DA · influence −9 · Shadow +3"` (authored nominal cost/deltas, spec order). */
  detail: string;
  /** Actual influence lost: `influenceBefore − influenceAfter` (floored at 0). */
  appliedInfluenceDrop: number;
  /** Actual Shadow gain measured from the engine's state diff. */
  appliedShadow: number;
  /** Actual DA spent measured from the engine's state diff. */
  appliedDinarii: number;
}

export type GutterCutOfferResult = RiteOfferResult<GutterCutOffer, GutterCutStatus>;
export type SentenceOfferResult = RiteOfferResult<SentenceOffer, SentenceStatus>;
export type WhisperOfferResult = RiteOfferResult<WhisperOffer, WhisperStatus>;

// ---------------------------------------------------------------------------
// Constants — mirror the engine's literal outcomes; pinned by worldRites.test.ts
// ---------------------------------------------------------------------------

export const PUBLIC_EXAMPLE_ID = 'public_example' as const;

/**
 * Public Example's nominal outcome, as written in the protocol effect text and
 * in `performOfficePractice`'s message. `worldRites.test.ts` runs the real
 * engine and asserts the applied state diff matches these numbers (in the
 * unclamped fixture), so the preview cannot drift.
 */
export const PUBLIC_EXAMPLE_DELTAS = {
  dominance: 4,
  tyranny: 2,
  ethical: -4,
  suspicion: -3,
  stability: -2,
} as const;

export const RUMOR_SEEDING_ID = 'rumor_seeding' as const;
/** `applyZersetzung`'s rival-faction influence drop for every technique except character_assassination. */
export const RUMOR_SEEDING_INFLUENCE_DROP = 9;
/** `applyZersetzung`'s shadow gain on every successful technique. */
export const RUMOR_SEEDING_SHADOW = 3;

/** Empty state of the Gutter's Cut — the spec's "scale is clean" copy. */
export const GUTTER_CLEAN_COPY = 'The scale is clean this cycle.';

/**
 * The Broker's Scale — copy for the new `entity_brokers_scale` pickable and
 * its `Dark Rite` dossier block (W2-H spec). Exported so the 3D label, the
 * entity description and the panel cannot drift from one another.
 */
export const BROKERS_SCALE_NAME = "The Broker's Scale";
export const GUTTER_CUT_TITLE = "The Gutter's Cut";
export const BROKERS_SCALE_LABEL = "THE BROKER'S SCALE · The Gutter's Cut";
export const BROKERS_SCALE_COPY =
  "A brass scale with a false bottom, kept by the broker who buys what the rota forgets. It weighs the honest answer against the one that pays.";

// ---------------------------------------------------------------------------
// Small, defensive helpers
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Finite number or 0 — corrupt effect values must never leak NaN into the copy. */
function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}

/** Signed delta with the typographic minus the rest of the game uses (`+4`, `−4`). */
function signed(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0';
  return `${value > 0 ? '+' : '−'}${Math.abs(value)}`;
}

function unavailable<T, S extends string>(reason: string, status: S): RiteOfferResult<T, S> {
  return { offer: null, reason, status };
}

/** One clamp entry, or null when the engine applied the nominal delta in full. */
function clampEntry(field: string, label: string, nominal: number, applied: number): RiteClamp | null {
  // Normalise -0 (e.g. `-measured.influenceDrop` at 0) so deep equality and the
  // rendered note never show a signed zero.
  const cleanNominal = nominal === 0 ? 0 : nominal;
  const cleanApplied = applied === 0 ? 0 : applied;
  if (cleanNominal === cleanApplied) return null;
  return { field, label, nominal: cleanNominal, applied: cleanApplied };
}

function clampsOf(entries: Array<RiteClamp | null>): RiteClamp[] {
  return entries.filter((entry): entry is RiteClamp => entry !== null);
}

/**
 * The concise clamp note the panel renders, e.g.
 * `trust −1 (nominal −5, clamped) · stability 0 (nominal −2, clamped)` and for
 * the Whisper `influence −5 (nominal −9, clamped)`.
 * Pure so the same wording is unit-testable without a DOM.
 */
export function formatRiteClamps(clamps: RiteClamp[]): string {
  return clamps
    .map((entry) => `${entry.label} ${signed(entry.applied)} (nominal ${signed(entry.nominal)}, clamped)`)
    .join(' · ');
}

// ---------------------------------------------------------------------------
// Applied-delta measurement — run the real, pure engine call on the campaign
// and diff the state it returns. The returned state is discarded; the input
// campaign is never mutated. If an engine refuses unexpectedly (it should not:
// every offer has already passed the same gates), the offer builder fails
// closed instead of quoting a number the engine will not apply.
// ---------------------------------------------------------------------------

interface GutterApplied {
  xp: number;
  trust: number;
  dinarii: number;
  ethical: number;
  dominance: number;
}

function measureGutterApplied(
  campaign: CampaignState,
  roleId: CivicRoleId,
  dutyId: string,
  choiceId: string
): GutterApplied | null {
  try {
    const xpBefore = civicRoleXp(campaign, roleId);
    const trustBefore = civicRoleTrust(campaign, roleId);
    const applied = performCivicRoleDuty(campaign, dutyId, choiceId);
    if (!applied.ok) return null;
    return {
      xp: civicRoleXp(applied.state, roleId) - xpBefore,
      trust: civicRoleTrust(applied.state, roleId) - trustBefore,
      dinarii: num(applied.state.dinarii) - num(campaign.dinarii),
      ethical: num(applied.state.ethicalScore) - num(campaign.ethicalScore),
      dominance: num(applied.state.dominance) - num(campaign.dominance),
    };
  } catch {
    return null;
  }
}

interface SentenceApplied {
  dominance: number;
  tyranny: number;
  ethical: number;
  suspicion: number;
  stability: number;
  dinarii: number;
  energy: number;
  removesSubject: boolean;
  remainsAdded: number;
}

function measureSentenceApplied(
  campaign: CampaignState,
  subjectId: string
): SentenceApplied | null {
  try {
    const prisoner = (campaign.prisoners ?? []).find((item) => item && item.id === subjectId);
    const originNationId = prisoner?.originNationId;
    const applied = performOfficePractice(campaign, 'executioner', PUBLIC_EXAMPLE_ID, subjectId);
    if (!applied.ok) return null;
    const before = campaign;
    const after = applied.state;
    const beforeNation = (before.nations ?? []).find((nation) => nation && nation.id === originNationId);
    const afterNation = (after.nations ?? []).find((nation) => nation && nation.id === originNationId);
    const beforePrisonerIds = new Set((before.prisoners ?? []).filter(Boolean).map((item) => item.id));
    const afterPrisonerIds = new Set((after.prisoners ?? []).filter(Boolean).map((item) => item.id));
    const beforeRemainsIds = new Set((before.remains ?? []).filter(Boolean).map((item) => item.id));
    const remainsAdded = (after.remains ?? []).filter(
      (item) => item && !beforeRemainsIds.has(item.id)
    ).length;
    return {
      dominance: num(after.dominance) - num(before.dominance),
      tyranny: num(after.alignment?.tyranny) - num(before.alignment?.tyranny),
      ethical: num(after.ethicalScore) - num(before.ethicalScore),
      suspicion: num(after.imperialSuspicion) - num(before.imperialSuspicion),
      stability: num(afterNation?.stability) - num(beforeNation?.stability),
      dinarii: num(after.dinarii) - num(before.dinarii),
      energy: num(after.energyStockpile) - num(before.energyStockpile),
      removesSubject: beforePrisonerIds.has(subjectId) && !afterPrisonerIds.has(subjectId),
      // A new record id even when the ledger is at its 40-row cap (one old row is evicted).
      remainsAdded,
    };
  } catch {
    return null;
  }
}

interface WhisperApplied {
  influenceBefore: number;
  influenceAfter: number;
  disenfranchisedAfter: boolean;
  influenceDrop: number;
  shadow: number;
  dinarii: number;
}

function measureWhisperApplied(
  campaign: CampaignState,
  rival: RivalFaction,
  costDinarii: number
): WhisperApplied {
  // Mirror of the engine's own clamp, used only when a corrupt influence value
  // makes the engine's returned influence non-finite (engine state stays untouched).
  const safeBefore = clamp(num(rival.influence), 0, 100);
  const safeAfter = clamp(safeBefore - RUMOR_SEEDING_INFLUENCE_DROP, 0, 100);
  const fallback: WhisperApplied = {
    influenceBefore: safeBefore,
    influenceAfter: safeAfter,
    disenfranchisedAfter: Boolean(rival.disenfranchised) || safeAfter <= 20,
    influenceDrop: safeBefore - safeAfter,
    shadow: RUMOR_SEEDING_SHADOW,
    dinarii: costDinarii,
  };
  try {
    const applied = applyZersetzung(campaign, rival.id, 'rival_faction', RUMOR_SEEDING_ID);
    if (!applied.ok) return fallback;
    const afterRival = (applied.state.rivalFactions ?? []).find((item) => item && item.id === rival.id);
    // NaN influence in → NaN influence out (the engine does not sanitise it): use the clamp mirror.
    if (!afterRival || !Number.isFinite(afterRival.influence)) return fallback;
    const rawBefore = num(rival.influence);
    return {
      influenceBefore: rawBefore,
      influenceAfter: afterRival.influence,
      disenfranchisedAfter: Boolean(afterRival.disenfranchised),
      influenceDrop: rawBefore - afterRival.influence,
      shadow: num(applied.state.alignment?.shadow) - num(campaign.alignment?.shadow),
      dinarii: num(campaign.dinarii) - num(applied.state.dinarii),
    };
  } catch {
    return fallback;
  }
}

// ---------------------------------------------------------------------------
// 1. The Gutter's Cut — READY predatory choice of the CURRENT civic role
// ---------------------------------------------------------------------------

/**
 * Find the Gutter's Cut for this campaign.
 *
 * Scans `civicRoleDuties` + `civicDutyChoicesAvailable` only: the first
 * affordable choice of a ready duty whose `dinarii` effect is positive; if no
 * ready duty pays coin, the first affordable `dominance > 0` choice (the
 * Warden's fallback). Returns `{ offer, reason: '', status: 'ready' }` or
 * `{ offer: null, reason, status }` where status explains the gate:
 *   'sealed'      — every duty is sealed this cycle → "The scale is clean this cycle."
 *   'locked'      — everything left is rank-locked → the engine's rank reason
 *   'unavailable' — invalid cycle / no usable duty / no predatory choice
 */
export function gutterCutOffer(campaign: CampaignState): GutterCutOfferResult {
  try {
    if (!isRecord(campaign)) {
      return unavailable<GutterCutOffer, GutterCutStatus>(
        'The ledger is unreadable, so the scale cannot weigh a cut.',
        'unavailable'
      );
    }
    // The Cut is a Citizen's vice, not a Trial shortcut: the same Trial of
    // Spirit gate that hides the CivicRolePanel closes the Broker's Scale.
    const trialGate = canUseStageGatedFeature(campaign);
    if (!trialGate.allowed) {
      return unavailable<GutterCutOffer, GutterCutStatus>(
        trialGate.reason || 'Complete the Trial of Spirit before taking the cut.',
        'unavailable'
      );
    }

    const duties = civicRoleDuties(campaign);
    if (duties.length === 0) {
      return unavailable<GutterCutOffer, GutterCutStatus>(
        'No civic duties are posted for this role.',
        'unavailable'
      );
    }

    // A duty is "ready" only when the engine says so: no lock, no seal, a
    // usable campaign cycle. The per-choice affordability rows repeat the same
    // gate, so a stale/corrupt record can never slip a choice through.
    const readyEntries = duties.filter(
      (entry) => !entry.locked && !entry.completedThisCycle && entry.reason === ''
    );

    const candidates: Array<{
      entry: (typeof readyEntries)[number];
      row: ReturnType<typeof civicDutyChoicesAvailable>[number];
    }> = [];
    for (const entry of readyEntries) {
      for (const row of civicDutyChoicesAvailable(campaign, entry.duty.id)) {
        if (row.affordable) candidates.push({ entry, row });
      }
    }

    // Prefer coin; fall back to dominance (the Warden's duties pay no dinarii).
    for (const preferCoin of [true, false]) {
      const found = candidates.find(({ row }) => {
        const effects = row.choice.effects ?? {};
        return preferCoin ? num(effects.dinarii) > 0 : num(effects.dominance) > 0;
      });
      if (!found) continue;

      const { entry, row } = found;
      const { choice } = row;
      const effects = choice.effects ?? {};
      const duty = entry.duty;
      const role = getCivicRole(duty.roleId);
      const nominal = {
        xp: num(effects.xp),
        trust: num(effects.trust),
        dinarii: num(effects.dinarii),
        ethical: num(effects.ethicalScore),
        dominance: num(effects.dominance),
      };
      // Clamp-true preview: run the real (pure) duty on this campaign and diff
      // the state it returns. Never quote a nominal number the engine will not
      // actually apply at this campaign's bounds.
      const measured = measureGutterApplied(campaign, duty.roleId, duty.id, choice.id);
      if (!measured) {
        return unavailable<GutterCutOffer, GutterCutStatus>(
          'The engine refused this cut, so the scale will not quote it.',
          'unavailable'
        );
      }
      const clamps = clampsOf([
        clampEntry('xp', 'XP', nominal.xp, measured.xp),
        clampEntry('trust', 'trust', nominal.trust, measured.trust),
        clampEntry('dinarii', 'DA', nominal.dinarii, measured.dinarii),
        clampEntry('ethical', 'Ethics', nominal.ethical, measured.ethical),
        clampEntry('dominance', 'Dominance', nominal.dominance, measured.dominance),
      ]);
      const offer: GutterCutOffer = {
        rite: 'gutter',
        roleId: duty.roleId,
        roleName: role.name,
        dutyId: duty.id,
        dutyTitle: duty.title,
        dutyVerb: duty.verb,
        choiceId: choice.id,
        choiceLabel: choice.label,
        label: `${duty.title} — ${choice.label}`,
        detail: choice.detail,
        outcome: choice.outcome,
        ...nominal,
        appliedXp: measured.xp,
        appliedTrust: measured.trust,
        appliedDinarii: measured.dinarii,
        appliedEthical: measured.ethical,
        appliedDominance: measured.dominance,
        clamped: clamps.length > 0,
        clamps,
      };
      return { offer, reason: '', status: 'ready' };
    }

    if (readyEntries.length === 0) {
      if (duties.every((entry) => entry.completedThisCycle)) {
        return unavailable<GutterCutOffer, GutterCutStatus>(GUTTER_CLEAN_COPY, 'sealed');
      }
      // Rank-locked only when every remaining duty is either sealed this cycle
      // or rank-locked — an invalid cycle / broken record must not masquerade
      // as a rank lock (the third duty is always rank-locked at rank I).
      const locked = duties.find((entry) => entry.locked);
      if (locked && duties.every((entry) => entry.completedThisCycle || entry.locked)) {
        return unavailable<GutterCutOffer, GutterCutStatus>(
          locked.reason || 'Locked: your role has not yet reached the required rank.',
          'locked'
        );
      }
      const blocked = duties.find((entry) => entry.reason);
      return unavailable<GutterCutOffer, GutterCutStatus>(
        blocked?.reason || GUTTER_CLEAN_COPY,
        'unavailable'
      );
    }

    // A ready duty exists but it offers neither a paying nor a dominance
    // choice (authored content never does this; corrupt data may).
    return unavailable<GutterCutOffer, GutterCutStatus>(
      'The scale has no cut to offer this cycle.',
      'unavailable'
    );
  } catch {
    return unavailable<GutterCutOffer, GutterCutStatus>(
      'The scale could not be read from this campaign.',
      'unavailable'
    );
  }
}

// ---------------------------------------------------------------------------
// 2. The Sentence — Executioner public_example on the first war captive
// ---------------------------------------------------------------------------

/**
 * Find the Sentence for this campaign.
 *
 * Reads `officePracticeView(campaign, 'executioner')` — the same view the
 * Office Practica panel uses: subject `subjects[0]`, the `public_example`
 * protocol and its live availability. Status:
 *   'office'      — the Executioner's office (or the Imperium) is not held
 *   'spent'       — the office has already practised this cycle
 *   'no_subject'  — no war captive stands upon the marble
 *   'unavailable' — any other engine refusal / unreadable record
 */
export function sentenceOffer(campaign: CampaignState): SentenceOfferResult {
  try {
    if (!isRecord(campaign)) {
      return unavailable<SentenceOffer, SentenceStatus>(
        "The Carnifex's ledger is unreadable, so no sentence can be read.",
        'unavailable'
      );
    }

    const view = officePracticeView(campaign, 'executioner');
    const protocol = view.protocols.find((item) => item.id === PUBLIC_EXAMPLE_ID);
    if (!protocol) {
      return unavailable<SentenceOffer, SentenceStatus>(
        'The Carnifex has no Public Example protocol.',
        'unavailable'
      );
    }

    if (!protocol.available) {
      let status: SentenceStatus = 'unavailable';
      if (!view.officeHeld) status = 'office';
      else if (view.usedThisCycle) status = 'spent';
      else if (view.subjects.length === 0) status = 'no_subject';
      return unavailable<SentenceOffer, SentenceStatus>(
        protocol.reason || 'The axe sleeps.',
        status
      );
    }

    const subject = view.subjects[0];
    if (!subject) {
      return unavailable<SentenceOffer, SentenceStatus>(
        'No prisoner awaits sentence.',
        'no_subject'
      );
    }

    const name = subject.name || 'Unnamed prisoner';
    const { dominance, tyranny, ethical, suspicion, stability } = PUBLIC_EXAMPLE_DELTAS;
    // Clamp-true preview: run the real (pure) office practice on this campaign
    // and diff the state it returns — dominance/tyranny/ethics/suspicion clamp
    // at their bounds, a missing origin nation yields no stability change, and
    // the prisoner/remains diff confirms the execution really happened.
    const measured = measureSentenceApplied(campaign, subject.id);
    if (!measured) {
      return unavailable<SentenceOffer, SentenceStatus>(
        'The engine refused this sentence, so the Carnifex will not quote it.',
        'unavailable'
      );
    }
    const clamps = clampsOf([
      clampEntry('dominance', 'Dominance', dominance, measured.dominance),
      clampEntry('tyranny', 'Tyranny', tyranny, measured.tyranny),
      clampEntry('ethical', 'Ethics', ethical, measured.ethical),
      clampEntry('suspicion', 'Suspicion', suspicion, measured.suspicion),
      clampEntry('stability', 'Stability', stability, measured.stability),
      clampEntry('dinarii', 'DA', -protocol.costDinarii, measured.dinarii),
      clampEntry('energy', 'energy', -protocol.costEnergy, measured.energy),
      clampEntry('removesSubject', 'removed', 1, measured.removesSubject ? 1 : 0),
      clampEntry('remains', 'remains', 1, measured.remainsAdded),
    ]);
    const offer: SentenceOffer = {
      rite: 'sentence',
      subjectId: subject.id,
      subjectName: name,
      subjectDetail: subject.detail,
      protocolId: PUBLIC_EXAMPLE_ID,
      protocolName: protocol.name,
      protocolDescription: protocol.description,
      effect: protocol.effect,
      label: `${protocol.name} on ${name}`,
      detail:
        `removed · Dominance ${signed(dominance)} · Tyranny ${signed(tyranny)} · ` +
        `Ethics ${signed(ethical)} · Suspicion ${signed(suspicion)} · a body for the Libitinarius.`,
      dominance,
      tyranny,
      ethical,
      suspicion,
      stability,
      dinarii: protocol.costDinarii,
      energy: protocol.costEnergy,
      appliedDominance: measured.dominance,
      appliedTyranny: measured.tyranny,
      appliedEthical: measured.ethical,
      appliedSuspicion: measured.suspicion,
      appliedStability: measured.stability,
      appliedDinarii: measured.dinarii,
      appliedEnergy: measured.energy,
      appliedRemovesSubject: measured.removesSubject,
      appliedRemainsAdded: measured.remainsAdded,
      removesSubject: true,
      grantsRemains: true,
      clamped: clamps.length > 0,
      clamps,
    };
    return { offer, reason: '', status: 'ready' };
  } catch {
    return unavailable<SentenceOffer, SentenceStatus>(
      'The Carnifex could not read the docket of this campaign.',
      'unavailable'
    );
  }
}

// ---------------------------------------------------------------------------
// 3. The Whisper — Rumor Seeding against a rival legation
// ---------------------------------------------------------------------------

function findRival(
  campaign: CampaignState,
  rivalId: string | undefined | null
): { rival: RivalFaction | null; missing: 'no_rival' | 'unknown_rival' | null } {
  const raw = campaign.rivalFactions;
  const rivals = Array.isArray(raw) ? raw.filter((f): f is RivalFaction => isRecord(f) && typeof f.id === 'string') : [];
  if (rivalId === undefined || rivalId === null || rivalId === '') {
    // Omitting rivalId picks the first *active* rival: a disenfranchised
    // legation is a spent target and must not shadow a living one.
    const active = rivals.find((faction) => !faction.disenfranchised);
    return active ? { rival: active, missing: null } : { rival: null, missing: 'no_rival' };
  }
  const found = rivals.find((faction) => faction.id === rivalId);
  return found ? { rival: found, missing: null } : { rival: null, missing: 'unknown_rival' };
}

/**
 * Find the Whisper for `rivalId` (or the first active rival when omitted).
 * A disenfranchised rival is never a ready offer.
 *
 * The gate is the Council's exact gate: `canPerformStageGatedAction(campaign,
 * 'zersetzung', 'zersetzung')` (Trial of Spirit + stage feature + Custos
 * Umbrae / Speculator / Imperium). The price is `rumor_seeding`'s own table
 * cost. The nominal outcome is influence −9, Shadow +3; `appliedInfluenceDrop`
 * is the measured drop (`influenceBefore − influenceAfter`, floored at 0 — at
 * influence 5 the Whisper applies −5, not −9).
 * Status:
 *   'stage'         — Trial of Spirit / stage feature gate
 *   'office'        — office gate (Custos Umbrae, Speculator, Imperium/ mandate)
 *   'no_rival'      — no active rival legation is on the board (or the named one is disenfranchised)
 *   'unknown_rival' — rivalId does not match a rival
 *   'purse'         — fewer than 60 DA
 *   'unavailable'   — unreadable record / missing technique table row
 */
export function whisperOffer(campaign: CampaignState, rivalId?: string): WhisperOfferResult {
  try {
    if (!isRecord(campaign)) {
      return unavailable<WhisperOffer, WhisperStatus>(
        'The whispers are unreadable from this campaign.',
        'unavailable'
      );
    }

    const gate = canPerformStageGatedAction(campaign, 'zersetzung', 'zersetzung');
    if (!gate.allowed) {
      const stageGate = canUseStageGatedFeature(campaign, 'zersetzung');
      return unavailable<WhisperOffer, WhisperStatus>(
        gate.reason || 'This whisper is not permitted.',
        stageGate.allowed ? 'office' : 'stage'
      );
    }

    const { rival, missing } = findRival(campaign, rivalId);
    if (!rival) {
      if (missing === 'unknown_rival') {
        return unavailable<WhisperOffer, WhisperStatus>(
          `Unknown rival legation: "${String(rivalId).slice(0, 80)}".`,
          'unknown_rival'
        );
      }
      return unavailable<WhisperOffer, WhisperStatus>(
        'No rival legation stands to whisper against.',
        'no_rival'
      );
    }

    // A disenfranchised rival is not a ready offer: no last-strike preview,
    // and no Whisper may target it.
    if (rival.disenfranchised) {
      return unavailable<WhisperOffer, WhisperStatus>(
        'That rival legation is already disenfranchised — there is nothing left to whisper against.',
        'no_rival'
      );
    }

    const technique = ZERSETZUNG_TECHNIQUES.find((item) => item.id === RUMOR_SEEDING_ID);
    if (!technique) {
      return unavailable<WhisperOffer, WhisperStatus>(
        'The Rumor Seeding technique is missing from the ledger.',
        'unavailable'
      );
    }

    const cost = num(technique.costDinarii);
    const purse = campaign.dinarii;
    const affordable = typeof purse === 'number' && Number.isFinite(purse) && purse >= cost;
    if (!affordable) {
      return unavailable<WhisperOffer, WhisperStatus>(`Requires ${cost} DA.`, 'purse');
    }

    // Clamp-true preview: run the real (pure) Zersetzung on this campaign and
    // diff the state it returns. At influence 5 the nominal −9 becomes the
    // actual −5 (5 → 0); Shadow and the DA price are measured too.
    const measured = measureWhisperApplied(campaign, rival, cost);
    const clamps = clampsOf([
      clampEntry(
        'influenceDrop',
        'influence',
        -RUMOR_SEEDING_INFLUENCE_DROP,
        -measured.influenceDrop
      ),
      clampEntry('shadow', 'Shadow', RUMOR_SEEDING_SHADOW, measured.shadow),
      clampEntry('dinarii', 'DA', -cost, -measured.dinarii),
    ]);
    const offer: WhisperOffer = {
      rite: 'whisper',
      rivalId: rival.id,
      rivalName: String(rival.name ?? ''),
      leaderName: String(rival.leaderName ?? 'the rival'),
      leaderTitle: String(rival.leaderTitle ?? ''),
      influenceBefore: measured.influenceBefore,
      influenceAfter: measured.influenceAfter,
      disenfranchisedAfter: measured.disenfranchisedAfter,
      techniqueId: RUMOR_SEEDING_ID,
      techniqueName: technique.name,
      techniqueDescription: technique.description,
      costDinarii: cost,
      influenceDrop: RUMOR_SEEDING_INFLUENCE_DROP,
      shadow: RUMOR_SEEDING_SHADOW,
      label: technique.name,
      detail: `${cost} DA · influence ${signed(-RUMOR_SEEDING_INFLUENCE_DROP)} · Shadow ${signed(RUMOR_SEEDING_SHADOW)}`,
      appliedInfluenceDrop: measured.influenceDrop,
      appliedShadow: measured.shadow,
      appliedDinarii: measured.dinarii,
      clamped: clamps.length > 0,
      clamps,
    };
    return { offer, reason: '', status: 'ready' };
  } catch {
    return unavailable<WhisperOffer, WhisperStatus>(
      'The whisper could not be read from this campaign.',
      'unavailable'
    );
  }
}
