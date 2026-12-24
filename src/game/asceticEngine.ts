/**
 * Wave 89 — W2-PK-01 · Ascetic Observances.
 *
 * The ascetic's loop: keep ONE observance per cycle at a visible cost, earn
 * Auctoritas (0–100), and let three consecutive cycles earn the Codex label
 * "Ascetic" and a one-time civic stipend. That turns the creation-screen
 * Ascetic Jurist card into a repeatable identity with a trade-off.
 *
 * Pure and deterministic: no React, no randomness, no LLM. Refusals return the
 * campaign reference untouched so callers can rely on a strict equality check.
 *
 * Wave 94 (W2-PK-91-01): the door opens at Domus (not only behind the Hegemon /
 * Chemist Vice tab), the free Vow of the Empty Cup no longer draws coin on its
 * own, and Auctoritas feeds the stipend: 25 + floor(Auctoritas / 5) DA, capped
 * at 50 DA, paid at every streak multiple of 3 (3, 6, 9 …). The stipend is only
 * paid when the 3-cycle chain holds at least one coin-costing vow.
 */

import type { CampaignState } from './types';
import { canAccessStageFeature } from './progressionGuide';

export interface AsceticObservance {
  id: string;
  label: string;
  dinariiCost: number;
  auctoritas: number;
  summary: string;
}

/** The three vows. Keep the ids stable: the Hub testids are derived from them. */
export const OBSERVANCES: readonly AsceticObservance[] = [
  {
    id: 'vow-of-alms',
    label: 'Vow of Alms',
    dinariiCost: 30,
    auctoritas: 8,
    summary: 'Open your own purse to the city’s poor: 30 DA for 8 Auctoritas.',
  },
  {
    id: 'vow-of-the-empty-cup',
    label: 'Vow of the Empty Cup',
    dinariiCost: 0,
    auctoritas: 5,
    summary: 'Take no dose this cycle: the cup stays empty for 5 Auctoritas.',
  },
  {
    id: 'vigil-of-the-cold-lamp',
    label: 'Vigil of the Cold Lamp',
    dinariiCost: 10,
    auctoritas: 3,
    summary: 'Keep a cold vigil without oil: 10 DA for 3 Auctoritas.',
  },
];

export const ASCETIC_TITLE = 'Ascetic';
export const ASCETIC_TITLE_STREAK = 3;
export const ASCETIC_AUCTORITAS_MAX = 100;
/** Base civic stipend paid every third cycle of a paid chain. */
export const ASCETIC_REWARD_DINARII = 25;
/** Hard cap on the Auctoritas-scaled stipend. */
export const ASCETIC_REWARD_DINARII_CAP = 50;
export const ASCETIC_REWARD_ETHICS = 2;
/** The stipend is paid on every streak multiple of this interval (3, 6, 9 …). */
export const ASCETIC_STIPEND_INTERVAL = 3;
/**
 * Named Auctoritas tier: at 40+ the sovereign holds the Benediction. The
 * stipend formula already reads Auctoritas at every tier; the tier names the
 * continuing state for the Hub/Codex.
 */
export const ASCETIC_BENEDICTION_AUCTORITAS = 40;
export const ASCETIC_BENEDICTION_LABEL = 'Benediction';
export const EMPTY_CUP_OBSERVANCE_ID = 'vow-of-the-empty-cup';

/**
 * W2-CHEM-EMPTY-CUP-98 — what an Empty Cup keep changed, carried on the vow
 * so a dose later in the same cycle can undo exactly the vow and nothing
 * else: the pre-vow streak/total/lastCycle and coin-vow carry, plus the
 * Auctoritas, denarii and ethics the keep itself actually moved (deltas, so
 * the dose's own ethics penalty and any unrelated spending survive the void).
 */
export interface EmptyCupKeep {
  cycle: number;
  streak: number;
  total: number;
  lastCycle: number;
  coinVows: number;
  auctoritasDelta: number;
  dinariiDelta: number;
  ethicalDelta: number;
}

export interface AsceticVowState {
  streak: number;
  total: number;
  lastCycle: number;
  /**
   * Coin-costing vows kept in the current 3-cycle chain (since the last reset
   * or stipend). Optional so pre-Wave-94 saves keep their exact shape; a
   * missing value reads as 0.
   */
  coinVows?: number;
  /**
   * Present only while this cycle's kept vow is the Empty Cup; cleared when
   * the vow is voided, replaced by the next vow, or the chain lapses.
   */
  emptyCupKeep?: EmptyCupKeep;
}

export interface AsceticCheck {
  ok: boolean;
  message: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Safe read of the optional save field: missing / corrupt values read as "no vow yet". */
export function asceticVowOf(campaign: CampaignState): AsceticVowState {
  return normalizeAsceticVow(campaign.asceticVow);
}

/** Normalizer for the optional `asceticVow` save field (also used by saveSystem). */
export function normalizeAsceticVow(value: unknown): AsceticVowState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { streak: 0, total: 0, lastCycle: -1 };
  }
  const raw = value as Record<string, unknown>;
  const finite = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  const total = Math.max(0, Math.floor(finite(raw.total, 0)));
  const streak = Math.min(total, Math.max(0, Math.floor(finite(raw.streak, 0))));
  const lastCycle = Math.max(-1, Math.floor(finite(raw.lastCycle, -1)));
  const normalized: AsceticVowState = { streak, total, lastCycle };
  if (typeof raw.coinVows === 'number') {
    normalized.coinVows = Math.max(0, Math.floor(finite(raw.coinVows, 0)));
  }
  const keep = raw.emptyCupKeep;
  if (typeof keep === 'object' && keep !== null && !Array.isArray(keep)) {
    const k = keep as Record<string, unknown>;
    const keys = ['cycle', 'streak', 'total', 'lastCycle', 'coinVows', 'auctoritasDelta', 'dinariiDelta', 'ethicalDelta'];
    if (keys.every((key) => typeof k[key] === 'number' && Number.isFinite(k[key] as number))) {
      normalized.emptyCupKeep = {
        cycle: Math.max(-1, Math.floor(k.cycle as number)),
        streak: Math.max(0, Math.floor(k.streak as number)),
        total: Math.max(0, Math.floor(k.total as number)),
        lastCycle: Math.max(-1, Math.floor(k.lastCycle as number)),
        coinVows: Math.max(0, Math.floor(k.coinVows as number)),
        auctoritasDelta: clamp(Math.round(k.auctoritasDelta as number), 0, ASCETIC_AUCTORITAS_MAX),
        dinariiDelta: k.dinariiDelta as number,
        ethicalDelta: k.ethicalDelta as number,
      };
    }
  }
  return normalized;
}

/** Normalizer for the optional `auctoritas` save field, clamped to 0–100. */
export function normalizeAsceticAuctoritas(value: unknown): number {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return clamp(Math.round(n), 0, ASCETIC_AUCTORITAS_MAX);
}

/** Auctoritas as read anywhere: missing/garbage → 0, clamped to 0–100. */
export function asceticAuctoritas(campaign: CampaignState): number {
  return normalizeAsceticAuctoritas(campaign.auctoritas);
}

/** True once Auctoritas reaches the named Benediction tier (40+). */
export function asceticBenediction(campaign: CampaignState): boolean {
  return asceticAuctoritas(campaign) >= ASCETIC_BENEDICTION_AUCTORITAS;
}

/**
 * The civic stipend in denarii for a given Auctoritas: 25 + floor(Auctoritas/5),
 * capped at 50 DA. Missing / garbage values read as no Auctoritas (25 DA).
 */
export function asceticStipend(auctoritas: number): number {
  const value = typeof auctoritas === 'number' && Number.isFinite(auctoritas) ? Math.max(0, auctoritas) : 0;
  return Math.min(ASCETIC_REWARD_DINARII_CAP, ASCETIC_REWARD_DINARII + Math.floor(value / 5));
}

/**
 * The ascetic's door: keeping an observance needs the Domus stage (or later),
 * never the Chemist office or the Hegemon-gated Vice & Labs tab.
 */
export function canKeepAsceticObservance(campaign: CampaignState): boolean {
  return canAccessStageFeature(campaign, 'domus_household');
}

/**
 * The live streak. A chain only survives while the last kept observance is in
 * this cycle or the cycle before it; a skipped cycle drops it to 0 without
 * touching the lifetime `total`.
 */
export function asceticStreak(campaign: CampaignState): number {
  const vow = asceticVowOf(campaign);
  if (vow.streak <= 0) return 0;
  return vow.lastCycle >= campaign.cycle - 1 ? vow.streak : 0;
}

/** The Codex label: "Ascetic" once the live streak has reached three cycles. */
export function asceticTitle(campaign: CampaignState): string {
  return asceticStreak(campaign) >= ASCETIC_TITLE_STREAK ? ASCETIC_TITLE : '';
}

/** True when the sovereign has already taken a dose during the current cycle. */
export function tookDoseThisCycle(campaign: CampaignState): boolean {
  const last = campaign.viceState?.lastPlayerDoseCycle;
  return typeof last === 'number' && Number.isFinite(last) && last === campaign.cycle;
}

/**
 * Single source of truth for W2-CHEM-EMPTY-CUP-98: the Empty Cup was kept in
 * this cycle and a dose has been taken since. Both orders read this — the
 * dose call sites materialise the void with `voidEmptyCupOnDose`, and
 * `keepObservance` settles any broken Empty Cup before it stamps a new vow.
 */
export function emptyCupBrokenThisCycle(campaign: CampaignState): boolean {
  const keep = asceticVowOf(campaign).emptyCupKeep;
  return Boolean(keep && keep.cycle === campaign.cycle && tookDoseThisCycle(campaign));
}

/**
 * W2-CHEM-EMPTY-CUP-98 — a dose taken after the Empty Cup voids that cycle's
 * vow: the keep's own deltas are subtracted and the streak metadata is
 * restored, so the +5 Auctoritas, the streak step and any stipend the vow
 * drew (or set up — the coin-vow carry comes back) are undone while the
 * dose's ethics penalty and unrelated purse changes survive. No-op unless
 * the Empty Cup is kept this cycle and a dose has been taken since.
 */
export function voidEmptyCupOnDose(campaign: CampaignState): {
  state: CampaignState;
  voided: boolean;
  message: string;
} {
  if (!emptyCupBrokenThisCycle(campaign)) return { state: campaign, voided: false, message: '' };
  const keep = asceticVowOf(campaign).emptyCupKeep!;
  const restored: AsceticVowState = {
    streak: keep.streak,
    total: keep.total,
    lastCycle: keep.lastCycle,
    ...(keep.coinVows > 0 ? { coinVows: keep.coinVows } : {}),
  };
  const dinariiNow = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  const ethicsNow = Number.isFinite(campaign.ethicalScore) ? campaign.ethicalScore : 0;
  const state: CampaignState = {
    ...campaign,
    auctoritas: clamp(asceticAuctoritas(campaign) - keep.auctoritasDelta, 0, ASCETIC_AUCTORITAS_MAX),
    dinarii: Math.max(0, dinariiNow - keep.dinariiDelta),
    ethicalScore: clamp(ethicsNow - keep.ethicalDelta, -100, 100),
    asceticVow: restored,
  };
  return {
    state,
    voided: true,
    message:
      'The Vow of the Empty Cup is broken: this cycle’s vow is void — its Auctoritas, its streak step and any stipend it drew are undone.',
  };
}

function observanceById(id: string): AsceticObservance | undefined {
  return OBSERVANCES.find((observance) => observance.id === id);
}

/**
 * Can this observance be kept right now? One per cycle; the Empty Cup requires
 * that no dose has been taken this cycle; the purse must cover the vow.
 */
export function canKeepObservance(campaign: CampaignState, id: string): AsceticCheck {
  const observance = observanceById(id);
  if (!observance) {
    return { ok: false, message: 'No such observance is written in the ascetic’s ledger.' };
  }
  const vow = asceticVowOf(campaign);
  if (vow.lastCycle === campaign.cycle) {
    return { ok: false, message: 'You have already kept an observance this cycle. One vow per cycle.' };
  }
  if (observance.id === EMPTY_CUP_OBSERVANCE_ID && tookDoseThisCycle(campaign)) {
    return {
      ok: false,
      message: 'The Empty Cup asks you to forgo a dose this cycle — you have already taken one.',
    };
  }
  const dinarii = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  if (dinarii < observance.dinariiCost) {
    return {
      ok: false,
      message: `${observance.label} costs ${observance.dinariiCost} DA; you hold ${dinarii} DA.`,
    };
  }
  return {
    ok: true,
    message: `${observance.label}: pay ${observance.dinariiCost} DA for +${observance.auctoritas} Auctoritas.`,
  };
}

/**
 * Keep one observance. Refusals return `{ state: campaign, ok: false }` with
 * the same reference (deep-equal). A kept vow:
 *  - deducts the vow's DA cost,
 *  - adds its Auctoritas, clamped 0–100,
 *  - grows the streak only when the previous vow was kept last cycle,
 *  - on every streak multiple of 3 (3, 6, 9 …) awards the civic stipend
 *    `25 + floor(Auctoritas / 5)` DA (capped at 50) and +2 ethics — but only
 *    when the 3-cycle chain includes at least one coin-costing vow. A chain of
 *    free Empty Cups earns the "Ascetic" label and no denarii.
 */
export function keepObservance(
  campaign: CampaignState,
  id: string
): { state: CampaignState; ok: boolean; message: string } {
  // A broken Empty Cup is settled before anything is stamped (same rule the
  // dose call sites materialise). Refusals still return the caller's reference.
  const base = emptyCupBrokenThisCycle(campaign) ? voidEmptyCupOnDose(campaign).state : campaign;
  const check = canKeepObservance(base, id);
  if (!check.ok) return { state: campaign, ok: false, message: check.message };
  const observance = observanceById(id)!;
  const vow = asceticVowOf(base);
  const liveStreak = asceticStreak(base);
  const streak = liveStreak + 1;
  const total = vow.total + 1;
  const dinariiBefore = Number.isFinite(base.dinarii) ? base.dinarii : 0;
  const auctoritasBefore = asceticAuctoritas(base);
  const ethicalBefore = Number.isFinite(base.ethicalScore) ? base.ethicalScore : 0;
  const auctoritas = clamp(
    auctoritasBefore + observance.auctoritas,
    0,
    ASCETIC_AUCTORITAS_MAX
  );
  let dinarii = Math.max(0, dinariiBefore - observance.dinariiCost);
  let message = `You keep the ${observance.label}. +${observance.auctoritas} Auctoritas.`;

  // A lapsed chain starts a fresh ledger; a live chain carries its coin count.
  const coinVowsInChain =
    (liveStreak > 0 ? vow.coinVows ?? 0 : 0) + (observance.dinariiCost > 0 ? 1 : 0);
  let coinVows = coinVowsInChain;
  const stipendCycle = streak % ASCETIC_STIPEND_INTERVAL === 0;
  const coinVowRequired = stipendCycle && coinVowsInChain <= 0;
  let ethicalScore = base.ethicalScore;
  if (stipendCycle && !coinVowRequired) {
    const stipend = asceticStipend(auctoritas);
    dinarii += stipend;
    ethicalScore = clamp((Number.isFinite(ethicalScore) ? ethicalScore : 0) + ASCETIC_REWARD_ETHICS, -100, 100);
    coinVows = 0;
    message += ` ${streak} cycles kept: the city names you ${ASCETIC_TITLE}. The civic chest pays ${stipend} DA and your name gains +${ASCETIC_REWARD_ETHICS} ethics.`;
    if (auctoritas >= ASCETIC_BENEDICTION_AUCTORITAS) {
      message += ` Auctoritas ${auctoritas}: the ${ASCETIC_BENEDICTION_LABEL} tier names your abstinence.`;
    }
  } else if (coinVowRequired) {
    message += ` ${streak} cycles kept: the city names you ${ASCETIC_TITLE}, but no denarii are paid — this chain kept only free vows. Keep a coin-costing vow (Vow of Alms or Vigil of the Cold Lamp) in the 3-cycle chain to draw the stipend.`;
  }

  // The Empty Cup carries what its own keep changed so a later same-cycle
  // dose can be reversed exactly (W2-CHEM-EMPTY-CUP-98).
  const emptyCupKeep: EmptyCupKeep | undefined =
    observance.id === EMPTY_CUP_OBSERVANCE_ID
      ? {
          cycle: base.cycle,
          streak: vow.streak,
          total: vow.total,
          lastCycle: vow.lastCycle,
          coinVows: vow.coinVows ?? 0,
          auctoritasDelta: auctoritas - auctoritasBefore,
          dinariiDelta: dinarii - dinariiBefore,
          ethicalDelta:
            (Number.isFinite(ethicalScore) ? ethicalScore : 0) - ethicalBefore,
        }
      : undefined;
  const nextVow: AsceticVowState = {
    streak,
    total,
    lastCycle: base.cycle,
    ...(coinVows > 0 ? { coinVows } : {}),
    ...(emptyCupKeep ? { emptyCupKeep } : {}),
  };
  const next: CampaignState = {
    ...base,
    dinarii,
    auctoritas,
    asceticVow: nextVow,
    ...(ethicalScore !== base.ethicalScore ? { ethicalScore } : {}),
  };
  return { state: next, ok: true, message };
}

/**
 * Cycle-advance reconciliation: when a whole cycle has passed without a kept
 * vow, the stored streak drops to 0 (the lifetime `total` stays). Called from
 * `advanceGlobalCycle`; `asceticStreak` already reads a stale chain as 0, so
 * this only keeps the stored field honest.
 */
export function reconcileAsceticVow(campaign: CampaignState): CampaignState {
  const vow = asceticVowOf(campaign);
  if (vow.streak <= 0) return campaign;
  if (vow.lastCycle >= campaign.cycle - 1) return campaign;
  const stripped: AsceticVowState = { ...vow };
  delete stripped.emptyCupKeep;
  return {
    ...campaign,
    asceticVow: {
      ...stripped,
      streak: 0,
      ...(vow.coinVows !== undefined ? { coinVows: 0 } : {}),
    },
  };
}
