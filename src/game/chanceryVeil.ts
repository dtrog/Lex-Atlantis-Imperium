/**
 * Nomen Indictum — "The Unwritten Name" (§2.10 · §5.3).
 *
 * The Shadow Councillor's most deniable instrument. On the day a Mädchen draws
 * her first blood, Markus Vellus offers to leave her name out of the record:
 * the crowd still chants, no deed is entered and no herald names her — for
 * 50 DA and a small stain on the shadow ledger. While the veil holds, her cell
 * works at +5 points of success chance and at half the heat.
 *
 * But the Witness Chain remembers what the Chronicle forgets. Four cycles
 * later (unless State Control ≥ 70 at the seal, in which case it never speaks)
 * the lacuna surfaces: a public `zersetzung` deed naming her, a Chronicle
 * entry, +12 suspicion, −4 dominance, +8 displeasure and +10 heat on her.
 *
 * Pure and deterministic: no RNG, no clock, no crypto. The seal is recorded on
 * `campaign.chanceryVeils`; the ongoing blood-rite rules
 * (`madchenOperations` / `recordMadchenArenaVictory`) are never touched.
 */
import type { CampaignState, ChanceryVeilRecord, DynastyHeir, PolityChronicleEntry } from './types';
import { recordDeed } from './deedsEngine';
import { isMarkusInPower } from './markusLedger';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Treat undefined/NaN/Infinity as a safe 0 so a corrupt save cannot poison the effect block. */
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export const CHANCERY_VEIL_COST_DA = 50;
export const CHANCERY_VEIL_DELAY = 4;
export const CHANCERY_VEIL_STATE_CONTROL_SHIELD = 70;
export const CHANCERY_VEIL_SHADOW_GAIN = 3;
export const CHANCERY_VEIL_ETHICAL_COST = 2;
export const CHANCERY_VEIL_DISAPPROVAL_RELIEF = 6;
export const CHANCERY_VEIL_CHANCE_BONUS = 0.05;
export const CHANCERY_VEIL_HEAT_FACTOR = 0.5;
export const CHANCERY_VEIL_EXPOSURE_SUSPICION = 12;
export const CHANCERY_VEIL_EXPOSURE_DOMINANCE = 4;
export const CHANCERY_VEIL_EXPOSURE_DISPLEASURE = 8;
export const CHANCERY_VEIL_EXPOSURE_HEAT = 10;
export const CHANCERY_VEIL_MAX_RECORDS = 12;

const ENDED = 'The reign is over; the Chancery has closed its books.';
const NO_SEAT = 'Only the Shadow Councillor\'s seal can leave a name unwritten.';
const NO_GIRL = 'No such Mädchen stands in the ledger.';
const NOT_GRADUATED = 'She must be an enrolled Mädchen · Elite before the Chancery will treat with her.';
const NOT_THIS_CYCLE = 'Her first blood is not of this cycle; the Chancery veils a name only on the day it is written.';
const ALREADY = 'The Chancery has already ruled on her name.';
const REQUIRES_DA = 'Requires 50 DA';

/** The deterministic witness seal of one veiled name — no crypto, no clock. */
export function chanceryVeilWitnessHash(cycle: number, heirId: string): string {
  return `veil:${Math.max(0, Math.floor(num(cycle)))}:${heirId}`;
}

/** Every veil record on the campaign, newest first; corrupt values read as []. */
export function chanceryVeilRecords(campaign: CampaignState): ChanceryVeilRecord[] {
  return Array.isArray(campaign?.chanceryVeils) ? campaign.chanceryVeils : [];
}

/** The record already written for a girl, if the Chancery has ruled on her. */
export function chanceryVeilRecordFor(
  campaign: CampaignState,
  heirId: string
): ChanceryVeilRecord | undefined {
  return chanceryVeilRecords(campaign).find((record) => record && record.heirId === heirId);
}

/**
 * True while a sealed veil still binds: not declined, not exposed, and either
 * shielded under total control (never surfaces) or due on a later cycle.
 */
export function chanceryVeilIsPending(record: ChanceryVeilRecord | undefined, cycle: number): boolean {
  if (!record || record.declined || record.exposed) return false;
  if (record.shielded) return true;
  return num(record.exposesOnCycle) > num(cycle);
}

/** True when the girl's name is currently unwritten and the veil still holds. */
export function chanceryVeilPendingFor(campaign: CampaignState, heirId: string): boolean {
  return chanceryVeilIsPending(chanceryVeilRecordFor(campaign, heirId), campaign?.cycle ?? 0);
}

/** +0.05 success chance on a Mädchen operation while her veil holds; 0 otherwise. */
export function chanceryVeilChanceBonus(campaign: CampaignState, heirId: string): number {
  return chanceryVeilPendingFor(campaign, heirId) ? CHANCERY_VEIL_CHANCE_BONUS : 0;
}

/**
 * Heat gained from a Mädchen operation while her veil holds: half, rounded up
 * (ceil(4 × 0.5) = 2, ceil(14 × 0.5) = 7). Untouched when no veil binds her.
 */
export function chanceryVeilHeatDelta(campaign: CampaignState, heirId: string, baseDelta: number): number {
  const delta = num(baseDelta);
  if (!chanceryVeilPendingFor(campaign, heirId)) return baseDelta;
  return Math.ceil(delta * CHANCERY_VEIL_HEAT_FACTOR);
}

export interface ChanceryVeilEligibility {
  eligible: boolean;
  reasons: string[];
}

/**
 * Preconditions, evaluated in the contract's order. Returns the first unmet
 * reason (the UI shows it as the disabled button's visible text and title).
 */
export function chanceryVeilEligibility(campaign: CampaignState, heirId: string): ChanceryVeilEligibility {
  if (!campaign || campaign.endingReached) return { eligible: false, reasons: [ENDED] };
  if (!isMarkusInPower(campaign)) return { eligible: false, reasons: [NO_SEAT] };
  const heir = (campaign.dynasty?.heirs ?? []).find((h) => h?.id === heirId);
  if (!heir || !heir.madchen) return { eligible: false, reasons: [NO_GIRL] };
  if (!heir.madchen.enrolled || !heir.madchen.graduated) {
    return { eligible: false, reasons: [NOT_GRADUATED] };
  }
  if (num(heir.madchen.firstBloodCycle) !== num(campaign.cycle)) {
    return { eligible: false, reasons: [NOT_THIS_CYCLE] };
  }
  if (chanceryVeilRecordFor(campaign, heirId)) return { eligible: false, reasons: [ALREADY] };
  if (num(campaign.dinarii) < CHANCERY_VEIL_COST_DA) {
    return {
      eligible: false,
      reasons: [`${REQUIRES_DA} — the purse holds ${num(campaign.dinarii)}.`],
    };
  }
  return { eligible: true, reasons: [] };
}

export interface ChanceryVeilOffer {
  heirId: string;
  heirName: string;
  eligible: boolean;
  reasons: string[];
}

/**
 * The girls the Council card may offer the Unwritten Name to: enrolled
 * Mädchen · Elite whose first blood fell this cycle and on whose name the
 * Chancery has not yet ruled. Empty unless Markus holds the companion seat.
 */
export function chanceryVeilOffers(campaign: CampaignState): ChanceryVeilOffer[] {
  if (!campaign || campaign.endingReached || !isMarkusInPower(campaign)) return [];
  const heirs: DynastyHeir[] = Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [];
  return heirs
    .filter(
      (heir) =>
        heir &&
        heir.madchen?.enrolled &&
        heir.madchen?.graduated &&
        num(heir.madchen.firstBloodCycle) === num(campaign.cycle) &&
        !chanceryVeilRecordFor(campaign, heir.id)
    )
    .map((heir) => {
      const gate = chanceryVeilEligibility(campaign, heir.id);
      return { heirId: heir.id, heirName: heir.name, eligible: gate.eligible, reasons: gate.reasons };
    });
}

export interface ChanceryVeilResult {
  state: CampaignState;
  ok: boolean;
  message: string;
}

/**
 * Seal the Unwritten Name for one girl. Costs 50 DA from the purse, +3 shadow,
 * −2 ethical standing and −6 of Markus's displeasure. No deed is recorded and
 * no Chronicle entry names her; her blood-rite ledger (firstBloodCycle,
 * bloodlust, heat) is not touched.
 */
export function sealChanceryVeil(campaign: CampaignState, heirId: string): ChanceryVeilResult {
  const gate = chanceryVeilEligibility(campaign, heirId);
  if (!gate.eligible) {
    return { state: campaign, ok: false, message: gate.reasons[0] ?? NO_GIRL };
  }
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId) as DynastyHeir;
  const cycle = num(campaign.cycle);
  const firstBloodCycle = num(heir.madchen?.firstBloodCycle);
  const shielded = num(campaign.stateControl) >= CHANCERY_VEIL_STATE_CONTROL_SHIELD;
  const exposesOnCycle = shielded ? 0 : cycle + CHANCERY_VEIL_DELAY;
  const record: ChanceryVeilRecord = {
    id: `veil_${cycle}_${heirId}`,
    cycle,
    heirId,
    heirName: heir.name,
    firstBloodCycle,
    witnessHash: chanceryVeilWitnessHash(cycle, heirId),
    exposesOnCycle,
    shielded,
    exposed: false,
  };
  const alignment =
    campaign.alignment ?? { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 0 };
  const message = shielded
    ? `The name of ${heir.name} is left unwritten (${CHANCERY_VEIL_COST_DA} DA). ` +
      'Under State Control the lacuna is sealed: the Witness Chain will never speak it.'
    : `The name of ${heir.name} is left unwritten (${CHANCERY_VEIL_COST_DA} DA). No deed is entered, no herald names her. ` +
      `The Witness Chain will surface the veil in cycle ${exposesOnCycle}.`;
  const state: CampaignState = {
    ...campaign,
    dinarii: num(campaign.dinarii) - CHANCERY_VEIL_COST_DA,
    ethicalScore: clamp(num(campaign.ethicalScore) - CHANCERY_VEIL_ETHICAL_COST, -100, 100),
    alignment: {
      ...alignment,
      shadow: clamp(num(alignment.shadow) + CHANCERY_VEIL_SHADOW_GAIN, 0, 100),
    },
    markusDispleasure: clamp(
      num(campaign.markusDispleasure) - CHANCERY_VEIL_DISAPPROVAL_RELIEF,
      0,
      100
    ),
    chanceryVeils: [record, ...chanceryVeilRecords(campaign)].slice(0, CHANCERY_VEIL_MAX_RECORDS),
    markusBriefing:
      `Nomen Indictum: the first blood of ${heir.name} is left out of the public record ` +
      `(${CHANCERY_VEIL_COST_DA} DA). ` +
      (shielded
        ? 'Under State Control the lacuna is sealed; the chain is silent.'
        : `The Witness Chain will surface the veil in cycle ${exposesOnCycle}.`),
  };
  return { state, ok: true, message };
}

/**
 * Refuse the offer for one girl. Nothing is spent and no deed is written; the
 * refusal itself is remembered on the record (declined: true) so the card does
 * not re-open for the same first blood.
 */
export function declineChanceryVeil(campaign: CampaignState, heirId: string): ChanceryVeilResult {
  const gate = chanceryVeilEligibility(campaign, heirId).eligible
    ? { eligible: true, reasons: [] }
    : chanceryVeilOfferable(campaign, heirId);
  if (!gate.eligible) {
    return { state: campaign, ok: false, message: gate.reasons[0] ?? NO_GIRL };
  }
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId) as DynastyHeir;
  const cycle = num(campaign.cycle);
  const record: ChanceryVeilRecord = {
    id: `veil_${cycle}_${heirId}`,
    cycle,
    heirId,
    heirName: heir.name,
    firstBloodCycle: num(heir.madchen?.firstBloodCycle),
    witnessHash: '',
    exposesOnCycle: 0,
    shielded: false,
    exposed: false,
    declined: true,
  };
  const message = `Her name stands written. ${heir.name} keeps her first blood before the crowd; nothing is spent.`;
  const state: CampaignState = {
    ...campaign,
    chanceryVeils: [record, ...chanceryVeilRecords(campaign)].slice(0, CHANCERY_VEIL_MAX_RECORDS),
    markusBriefing: `The Unwritten Name is declined for ${heir.name}; her first blood stands in the record.`,
  };
  return { state, ok: true, message };
}

/**
 * Whether the card may still ask about this girl: enrolled Elite, first blood
 * this cycle, no record yet — ignoring the 50 DA purse gate (declining is free
 * even when the purse is empty).
 */
function chanceryVeilOfferable(campaign: CampaignState, heirId: string): ChanceryVeilEligibility {
  if (!campaign || campaign.endingReached) return { eligible: false, reasons: [ENDED] };
  if (!isMarkusInPower(campaign)) return { eligible: false, reasons: [NO_SEAT] };
  const heir = (campaign.dynasty?.heirs ?? []).find((h) => h?.id === heirId);
  if (!heir || !heir.madchen) return { eligible: false, reasons: [NO_GIRL] };
  if (!heir.madchen.enrolled || !heir.madchen.graduated) {
    return { eligible: false, reasons: [NOT_GRADUATED] };
  }
  if (num(heir.madchen.firstBloodCycle) !== num(campaign.cycle)) {
    return { eligible: false, reasons: [NOT_THIS_CYCLE] };
  }
  if (chanceryVeilRecordFor(campaign, heirId)) return { eligible: false, reasons: [ALREADY] };
  return { eligible: true, reasons: [] };
}

/** One exposure: the name returns, the brand lands, the Chancery collects. */
function exposeVeil(campaign: CampaignState, record: ChanceryVeilRecord): CampaignState {
  const cycle = num(campaign.cycle);
  // The veil lifts on the girl's heat ledger too (bounded at 100).
  const heirs = Array.isArray(campaign.dynasty?.heirs) ? campaign.dynasty.heirs : [];
  const dynasty = {
    ...campaign.dynasty,
    heirs: heirs.map((heir) =>
      heir.id === record.heirId && heir.madchen
        ? {
            ...heir,
            madchen: {
              ...heir.madchen,
              heat: clamp(num(heir.madchen.heat) + CHANCERY_VEIL_EXPOSURE_HEAT, 0, 100),
            },
          }
        : heir
    ),
  };

  // The brand: a public `zersetzung` deed that names her before the crowd.
  const withDeed = recordDeed(
    { ...campaign, dynasty },
    'zersetzung',
    `The Witness Chain surfaced the Nomen Indictum: the first blood of ${record.heirName} was struck from the public record, and now the veil is lifted.`
  );

  const entry: PolityChronicleEntry = {
    id: `chron_witness_${cycle}_${record.id}`,
    cycle,
    tick: num(campaign.polityTick) + 1,
    speakers: ['Markus Vellus'],
    kind: 'civic_life',
    headline: 'The Witness Chain Surfaces a Lacuna (§5.3)',
    body:
      `The name left unwritten in cycle ${num(record.cycle)} returns to the record: ${record.heirName}. ` +
      `Her first blood is remembered after all. The Chancery is displeased (${CHANCERY_VEIL_EXPOSURE_DISPLEASURE}), ` +
      `her heat rises by ${CHANCERY_VEIL_EXPOSURE_HEAT}, and ${CHANCERY_VEIL_EXPOSURE_SUSPICION} points of suspicion are added to your file.`,
    clauseRef: '§5.3 · §2.10',
  };

  return {
    ...withDeed,
    imperialSuspicion: clamp(num(withDeed.imperialSuspicion) + CHANCERY_VEIL_EXPOSURE_SUSPICION, 0, 100),
    dominance: clamp(num(withDeed.dominance) - CHANCERY_VEIL_EXPOSURE_DOMINANCE, 0, 100),
    markusDispleasure: clamp(num(withDeed.markusDispleasure) + CHANCERY_VEIL_EXPOSURE_DISPLEASURE, 0, 100),
    polityChronicle: [
      entry,
      ...(Array.isArray(withDeed.polityChronicle) ? withDeed.polityChronicle : []),
    ].slice(0, 24),
    markusBriefing:
      `The Witness Chain surfaces the Nomen Indictum: ${record.heirName}, whose first blood was left unwritten in ` +
      `cycle ${num(record.cycle)} by your seal, is named again. +${CHANCERY_VEIL_EXPOSURE_SUSPICION} suspicion, ` +
      `−${CHANCERY_VEIL_EXPOSURE_DOMINANCE} dominance, +${CHANCERY_VEIL_EXPOSURE_DISPLEASURE} displeasure, ` +
      `+${CHANCERY_VEIL_EXPOSURE_HEAT} heat. (${record.witnessHash})`,
  };
}

/**
 * The cycle helper: surfaces every sealed veil whose reckoning cycle has
 * arrived. Deterministic (the cycle is fixed at the seal), idempotent (an
 * `exposed` record is never processed twice), declined records and shielded
 * seals (`exposesOnCycle: 0`) never surface, and it is inert after the ending.
 */
export function stepChanceryVeils(campaign: CampaignState): CampaignState {
  if (!campaign || campaign.endingReached) return campaign;
  const records = chanceryVeilRecords(campaign);
  if (records.length === 0) return campaign;

  let state = campaign;
  let changed = false;
  const nextRecords: ChanceryVeilRecord[] = [];
  for (const record of records) {
    const due =
      record &&
      !record.exposed &&
      !record.declined &&
      num(record.exposesOnCycle) > 0 &&
      num(state.cycle) >= num(record.exposesOnCycle);
    if (!due) {
      nextRecords.push(record);
      continue;
    }
    changed = true;
    state = exposeVeil(state, record);
    nextRecords.push({ ...record, exposed: true });
  }
  if (!changed) return campaign;
  return { ...state, chanceryVeils: nextRecords };
}

export interface ChanceryVeilView {
  record: ChanceryVeilRecord;
  status: 'sealed' | 'shielded' | 'exposed' | 'declined';
  cyclesRemaining: number;
}

/** The ledger of veils, as the Council card reads it. */
export function chanceryVeilViews(campaign: CampaignState): ChanceryVeilView[] {
  if (!campaign) return [];
  return chanceryVeilRecords(campaign).map((record) => {
    const exposed = Boolean(record.exposed);
    const declined = Boolean(record.declined);
    const shielded = !exposed && !declined && (Boolean(record.shielded) || num(record.exposesOnCycle) === 0);
    const status: ChanceryVeilView['status'] = declined
      ? 'declined'
      : exposed
        ? 'exposed'
        : shielded
          ? 'shielded'
          : 'sealed';
    const cyclesRemaining =
      status === 'sealed' ? Math.max(0, num(record.exposesOnCycle) - num(campaign.cycle)) : 0;
    return { record, status, cyclesRemaining };
  });
}
