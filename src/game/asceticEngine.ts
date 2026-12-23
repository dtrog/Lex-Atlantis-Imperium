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
 * Auctoritas is read by the Codex label and the one-time reward only — it is
 * deliberately not fed into any other economy.
 */

import type { CampaignState } from './types';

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
/** The civic reward paid the cycle the streak reaches three (and only then). */
export const ASCETIC_REWARD_DINARII = 25;
export const ASCETIC_REWARD_ETHICS = 2;
export const EMPTY_CUP_OBSERVANCE_ID = 'vow-of-the-empty-cup';

export interface AsceticVowState {
  streak: number;
  total: number;
  lastCycle: number;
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
  return { streak, total, lastCycle };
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
 *  - on the third consecutive cycle awards the "Ascetic" title's one-time
 *    civic stipend (and never again on cycle four+).
 */
export function keepObservance(
  campaign: CampaignState,
  id: string
): { state: CampaignState; ok: boolean; message: string } {
  const check = canKeepObservance(campaign, id);
  if (!check.ok) return { state: campaign, ok: false, message: check.message };
  const observance = observanceById(id)!;
  const vow = asceticVowOf(campaign);
  const streak = asceticStreak(campaign) + 1;
  const total = vow.total + 1;
  const dinariiBefore = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  const auctoritas = clamp(
    asceticAuctoritas(campaign) + observance.auctoritas,
    0,
    ASCETIC_AUCTORITAS_MAX
  );
  let dinarii = Math.max(0, dinariiBefore - observance.dinariiCost);
  let message = `You keep the ${observance.label}. +${observance.auctoritas} Auctoritas.`;

  const earnsTitle = streak === ASCETIC_TITLE_STREAK;
  let ethicalScore = campaign.ethicalScore;
  if (earnsTitle) {
    dinarii += ASCETIC_REWARD_DINARII;
    ethicalScore = clamp((Number.isFinite(ethicalScore) ? ethicalScore : 0) + ASCETIC_REWARD_ETHICS, -100, 100);
    message += ` Three cycles kept: the city names you ${ASCETIC_TITLE}. The civic chest pays ${ASCETIC_REWARD_DINARII} DA and your name gains +${ASCETIC_REWARD_ETHICS} ethics.`;
  }

  const next: CampaignState = {
    ...campaign,
    dinarii,
    auctoritas,
    asceticVow: { streak, total, lastCycle: campaign.cycle },
    ...(earnsTitle ? { ethicalScore } : {}),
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
  return { ...campaign, asceticVow: { ...vow, streak: 0 } };
}
