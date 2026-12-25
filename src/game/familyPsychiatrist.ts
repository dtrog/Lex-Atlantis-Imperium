/**
 * Wave 107 — The Family Psychiatrist (Medicus Familiae).
 *
 * The Domus had a psychiatrist's chair and no psychiatrist. This module adds
 * one household post: a paid family alienist the sovereign can engage at
 * quality 1–5 (the same stipend ladder as the Mädchen's keeper, charged every
 * cycle) and ask, once per patient per cycle, to intervene with
 *   - the consort  → grievance falls and her mood follows,
 *   - an offspring → psyche is restored and the child's affinity rises,
 *   - an enrolled Mädchen → bloodlust (and a little heat) is bled off.
 *
 * Every effect is pure and clamped; the stipend is charged at cycle settle by
 * `stepFamilyPsychiatrist`, which lets an unpaid post lapse.
 */
import type { CampaignState, DynastyHeir, FamilyPsychiatristState } from './types';
import { moodForGrievance } from './spouseDynamics';
import { heirMoodForAffinity } from './heirInteractions';

export const FAMILY_PSYCHIATRIST_MAX_QUALITY = 5;

/** DA/cycle stipend by quality (index 0 is unused). */
export const FAMILY_PSYCHIATRIST_COST_BY_QUALITY: readonly number[] = [0, 6, 14, 26, 40, 60];

/** What each quality tier of the post is called in the Domus. */
export const FAMILY_PSYCHIATRIST_TITLES: readonly string[] = [
  '',
  'a parish leech',
  'a house physician',
  'a licensed alienist',
  'a celebrated alienist',
  'the court alienist',
];

export interface FamilyPsychiatristResult {
  state: CampaignState;
  ok: boolean;
  message: string;
}

export interface FamilyPsychiatristTarget {
  targetId: string;
  name: string;
  kind: 'spouse' | 'offspring' | 'madchen';
  /** One-line description of what a session would do. */
  effect: string;
  available: boolean;
  reason?: string;
}

function clampInt(n: number, lo: number, hi: number): number {
  const v = typeof n === 'number' && Number.isFinite(n) ? Math.round(n) : lo;
  return Math.max(lo, Math.min(hi, v));
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/**
 * Tolerate legacy / corrupt saves: a missing post comes back as the empty
 * state (`hired: false, quality: 0`). The save gate requires every campaign
 * field to be defined after normalization, so this never returns undefined.
 */
export function normalizeFamilyPsychiatrist(value: unknown): FamilyPsychiatristState {
  const empty: FamilyPsychiatristState = { hired: false, quality: 0, cycles: 0, treated: [] };
  if (!value || typeof value !== 'object') return empty;
  const raw = value as { hired?: unknown; quality?: unknown; cycles?: unknown; treated?: unknown };
  const quality = clampInt(finiteOr(raw.quality, 0), 0, FAMILY_PSYCHIATRIST_MAX_QUALITY);
  const cycles = Math.max(0, Math.floor(finiteOr(raw.cycles, 0)));
  const treated = Array.isArray(raw.treated)
    ? raw.treated
        .filter(
          (entry): entry is { cycle: number; targetId: string } =>
            Boolean(entry) &&
            typeof entry === 'object' &&
            typeof (entry as { cycle?: unknown }).cycle === 'number' &&
            typeof (entry as { targetId?: unknown }).targetId === 'string'
        )
        .map((entry) => ({ cycle: Math.max(0, Math.floor(entry.cycle)), targetId: entry.targetId }))
    : [];
  return { hired: raw.hired === true && quality > 0, quality, cycles, treated };
}

export function familyPsychiatristFee(quality: number): number {
  return FAMILY_PSYCHIATRIST_COST_BY_QUALITY[clampInt(quality, 0, FAMILY_PSYCHIATRIST_MAX_QUALITY)] ?? 0;
}

function treatedThisCycle(campaign: CampaignState, targetId: string): boolean {
  return (campaign.familyPsychiatrist?.treated ?? []).some(
    (entry) => entry.cycle === campaign.cycle && entry.targetId === targetId
  );
}

function recordTreatment(campaign: CampaignState, targetId: string): FamilyPsychiatristState {
  const state = campaign.familyPsychiatrist as FamilyPsychiatristState;
  const kept = (state.treated ?? []).filter((entry) => entry.cycle === campaign.cycle);
  return { ...state, treated: [...kept, { cycle: campaign.cycle, targetId }] };
}

/* -------------------------------------------------------------------------- */
/* Engagement                                                                  */
/* -------------------------------------------------------------------------- */

/** Engage a family psychiatrist of this quality; the first cycle's stipend is paid up front. */
export function hireFamilyPsychiatrist(campaign: CampaignState, quality: number): FamilyPsychiatristResult {
  if (campaign.familyPsychiatrist?.hired) {
    return { state: campaign, ok: false, message: 'A family psychiatrist already attends the house.' };
  }
  if (!Number.isFinite(quality) || quality < 1 || quality > FAMILY_PSYCHIATRIST_MAX_QUALITY) {
    return { state: campaign, ok: false, message: 'Choose a psychiatrist from quality 1 to 5.' };
  }
  const q = Math.round(quality);
  const fee = familyPsychiatristFee(q);
  const purse = finiteOr(campaign.dinarii, 0);
  if (purse < fee) {
    return {
      state: campaign,
      ok: false,
      message: `The family psychiatrist's first stipend is ${fee} DA; the purse holds ${purse} DA.`,
    };
  }
  return {
    state: {
      ...campaign,
      dinarii: purse - fee,
      familyPsychiatrist: { hired: true, quality: q, cycles: 0, treated: [] },
    },
    ok: true,
    message: `Engaged ${FAMILY_PSYCHIATRIST_TITLES[q]} as family psychiatrist — quality ${q}/5 at ${fee} DA a cycle.`,
  };
}

export function dismissFamilyPsychiatrist(campaign: CampaignState): FamilyPsychiatristResult {
  if (!campaign.familyPsychiatrist?.hired) {
    return { state: campaign, ok: false, message: 'No family psychiatrist is engaged.' };
  }
  return {
    state: { ...campaign, familyPsychiatrist: null },
    ok: true,
    message: 'The family psychiatrist is dismissed from the Domus.',
  };
}

/* -------------------------------------------------------------------------- */
/* Patients and sessions                                                       */
/* -------------------------------------------------------------------------- */

function spouseEffect(q: number): number {
  return 4 + 4 * q;
}
function heirPsycheEffect(q: number): number {
  return 4 + 4 * q;
}
function madchenBloodEffect(q: number): number {
  return 4 + 3 * q;
}

/** Everything the Domus panel needs to offer a session, before anything is spent. */
export function familyPsychiatristTargets(campaign: CampaignState): FamilyPsychiatristTarget[] {
  const state = campaign.familyPsychiatrist;
  const hired = Boolean(state?.hired);
  const q = hired ? clampInt(state?.quality ?? 0, 1, FAMILY_PSYCHIATRIST_MAX_QUALITY) : 1;
  const targets: FamilyPsychiatristTarget[] = [];

  const spouse = campaign.spouseState;
  if (spouse && !spouse.runaway) {
    const before = Math.max(0, finiteOr(spouse.grievance, 0));
    const after = Math.max(0, before - spouseEffect(q));
    targets.push({
      targetId: 'spouse',
      name: campaign.dynasty.spouseName || 'The Consort',
      kind: 'spouse',
      effect: `Grievance ${before} → ${after}${after !== before ? ` · ${moodForGrievance(after)}` : ''}`,
      available: hired && !treatedThisCycle(campaign, 'spouse'),
      reason: !hired
        ? 'Engage a family psychiatrist first.'
        : treatedThisCycle(campaign, 'spouse')
          ? 'Already seen this cycle.'
          : before === 0
            ? 'Nothing left to soothe.'
            : undefined,
    });
  }

  for (const heir of campaign.dynasty.heirs) {
    if (heir.madchen?.enrolled) {
      const before = Math.max(0, finiteOr(heir.madchen.bloodlust, 0));
      const after = Math.max(0, before - madchenBloodEffect(q));
      const beforeHeat = Math.max(0, finiteOr(heir.madchen.heat, 0));
      const afterHeat = Math.max(0, beforeHeat - q);
      targets.push({
        targetId: heir.id,
        name: heir.name,
        kind: 'madchen',
        effect: `Bloodlust ${before} → ${after} · Heat ${beforeHeat} → ${afterHeat}`,
        available: hired && !treatedThisCycle(campaign, heir.id),
        reason: !hired
          ? 'Engage a family psychiatrist first.'
          : treatedThisCycle(campaign, heir.id)
            ? 'Already seen this cycle.'
            : undefined,
      });
      continue;
    }
    const before = Math.max(0, finiteOr(heir.psyche, 100));
    const after = Math.min(100, before + heirPsycheEffect(q));
    const affinity = Math.max(-100, Math.min(100, finiteOr(heir.affinity, 0)));
    const afterAffinity = Math.min(100, affinity + q);
    targets.push({
      targetId: heir.id,
      name: heir.name,
      kind: 'offspring',
      effect: `Psyche ${before} → ${after} · Affinity ${affinity} → ${afterAffinity}`,
      available: hired && !treatedThisCycle(campaign, heir.id),
      reason: !hired
        ? 'Engage a family psychiatrist first.'
        : treatedThisCycle(campaign, heir.id)
          ? 'Already seen this cycle.'
          : undefined,
    });
  }

  return targets;
}

/** A single requested session. One per patient per cycle; the stipend is the fee. */
export function requestFamilyIntervention(
  campaign: CampaignState,
  targetId: string
): FamilyPsychiatristResult {
  const state = campaign.familyPsychiatrist;
  if (!state?.hired) {
    return { state: campaign, ok: false, message: 'Engage a family psychiatrist first.' };
  }
  const q = clampInt(state.quality, 1, FAMILY_PSYCHIATRIST_MAX_QUALITY);
  if (treatedThisCycle(campaign, targetId)) {
    return { state: campaign, ok: false, message: 'That patient has already been seen this cycle.' };
  }

  if (targetId === 'spouse') {
    const spouse = campaign.spouseState;
    if (!spouse || spouse.runaway) {
      return { state: campaign, ok: false, message: 'There is no consort in the house to sit with.' };
    }
    const before = Math.max(0, finiteOr(spouse.grievance, 0));
    const after = Math.max(0, before - spouseEffect(q));
    const next: CampaignState = {
      ...campaign,
      spouseState: { ...spouse, grievance: after, mood: moodForGrievance(after) },
      familyPsychiatrist: recordTreatment(campaign, targetId),
    };
    return {
      state: next,
      ok: true,
      message: `The family psychiatrist sits with ${campaign.dynasty.spouseName || 'the consort'}: grievance ${before} → ${after}.`,
    };
  }

  const heir = campaign.dynasty.heirs.find((h) => h.id === targetId);
  if (!heir) {
    return { state: campaign, ok: false, message: 'No such patient in the Domus.' };
  }

  if (heir.madchen?.enrolled) {
    const before = Math.max(0, finiteOr(heir.madchen.bloodlust, 0));
    const after = Math.max(0, before - madchenBloodEffect(q));
    const beforeHeat = Math.max(0, finiteOr(heir.madchen.heat, 0));
    const afterHeat = Math.max(0, beforeHeat - q);
    const next: CampaignState = {
      ...campaign,
      dynasty: {
        ...campaign.dynasty,
        heirs: campaign.dynasty.heirs.map((h) =>
          h.id === heir.id
            ? {
                ...h,
                madchen: { ...h.madchen!, bloodlust: after, heat: afterHeat },
              }
            : h
        ),
      },
      familyPsychiatrist: recordTreatment(campaign, targetId),
    };
    return {
      state: next,
      ok: true,
      message: `The family psychiatrist draws ${heir.name} back from the edge: bloodlust ${before} → ${after}, heat ${beforeHeat} → ${afterHeat}.`,
    };
  }

  const before = Math.max(0, finiteOr(heir.psyche, 100));
  const after = Math.min(100, before + heirPsycheEffect(q));
  const affinity = Math.max(-100, Math.min(100, finiteOr(heir.affinity, 0)));
  const afterAffinity = Math.min(100, affinity + q);
  const next: CampaignState = {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) =>
        h.id === heir.id
          ? {
              ...h,
              psyche: after,
              affinity: afterAffinity,
              autonomyMood: heirMoodForAffinity(afterAffinity),
            }
          : h
      ),
    },
    familyPsychiatrist: recordTreatment(campaign, targetId),
  };
  return {
    state: next,
    ok: true,
    message: `The family psychiatrist sits with ${heir.name}: psyche ${before} → ${after}, affinity ${affinity} → ${afterAffinity}.`,
  };
}

/* -------------------------------------------------------------------------- */
/* Cycle settle                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Charge the family psychiatrist's stipend once per cycle. A purse that cannot
 * cover it lets the post lapse (the psychiatrist leaves) rather than go into debt.
 */
export function stepFamilyPsychiatrist(campaign: CampaignState): CampaignState {
  const state = campaign.familyPsychiatrist;
  if (!state?.hired) return campaign;
  const fee = familyPsychiatristFee(state.quality);
  if (fee <= 0) return campaign;
  if (finiteOr(campaign.dinarii, 0) < fee) {
    return {
      ...campaign,
      familyPsychiatrist: { ...state, hired: false },
      markusBriefing: [
        campaign.markusBriefing,
        `The family psychiatrist's stipend of ${fee} DA went unpaid; the post is vacant.`,
      ]
        .filter(Boolean)
        .join(' '),
    };
  }
  return {
    ...campaign,
    dinarii: campaign.dinarii - fee,
    familyPsychiatrist: { ...state, cycles: state.cycles + 1, treated: [] },
  };
}
