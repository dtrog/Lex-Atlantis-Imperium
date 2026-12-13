/**
 * *Damnatio Memoriae* — striking a rival's name out of the public record.
 *
 * As Archivist, Custos Umbrae or Imperator the sovereign may pay 150 DA to
 * erase a rival faction leader's name from the Chronicle. Their public standing
 * and the Opposition it feeds fall at once, the entries that named them are
 * replaced by a lacuna, and no deed is recorded — the act is not public yet.
 * That is the temptation.
 *
 * The Witness Chain is the record the archive cannot erase: a `DamnatioRecord`
 * retains the name, the erased entry ids, the influence removed and the
 * deterministic cycle the lacuna surfaces. Four cycles later (unless State
 * Control ≥ 70 at the strike, which seals it) the chain speaks: the standing
 * returns, the `zersetzung` brand lands and the Chancery raises its suspicion.
 * The benefit is reversible; the sin is not.
 *
 * Pure and deterministic: no RNG, no clock, no crypto — `witnessHash` is a
 * deterministic digest string. Reuses `deedsEngine.recordDeed`; records no deed
 * at the strike.
 */
import type { CampaignState, DamnatioRecord, DoctrinalOfficeId, PolityChronicleEntry } from './types';
import { recordDeed } from './deedsEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Treat undefined/NaN/Infinity as a safe 0 so a corrupt save cannot poison the effect block. */
const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

export const DAMNATIO_COST_DA = 150;
export const DAMNATIO_INFLUENCE_DELTA = 25;
export const DAMNATIO_OPPOSITION_DELTA = 6;
export const DAMNATIO_ETHICAL = 8;
export const DAMNATIO_SHADOW = 3;
export const DAMNATIO_ETHICAL_DEBT = 1;
export const DAMNATIO_EXPOSURE_DELAY = 4;
export const DAMNATIO_STATE_CONTROL_SHIELD = 70;
export const DAMNATIO_EXPOSURE_SUSPICION = 12;
export const DAMNATIO_EXPOSURE_DOMINANCE = 4;
export const DAMNATIO_MAX_RECORDS = 12;
/** The three offices whose holder commands the archive. */
export const DAMNATIO_OFFICES: readonly DoctrinalOfficeId[] = ['archivist', 'custos_umbrae', 'imperator'];

/** The most chronicle entries one strike may erase. */
const DAMNATIO_MAX_ERASURES = 3;

export interface DamnatioStrikeView {
  record: DamnatioRecord;
  status: 'sealed' | 'shielded' | 'exposed';
  /** Cycles until the chain surfaces it; 0 when shielded or exposed. */
  cyclesRemaining: number;
}

interface DamnatioTargetView {
  factionId: string;
  factionName: string;
  leaderName: string;
  leaderTitle: string;
  influence: number;
  eligible: boolean;
  reasons: string[];
}

const ENDED = 'The reign is over; the archive has closed.';
const OFFICE = 'Only the Archivist, the Custos Umbrae or the Imperator may strike a name from the archive.';
const ONCE = 'The Chancery will not strike twice in one cycle.';
const NO_NAME = 'No such name stands in the record.';

/**
 * Preconditions, evaluated in the contract's order. Returns the first unmet
 * reason (the UI shows it as the disabled button's visible text).
 */
export function damnatioEligibility(
  campaign: CampaignState,
  factionId: string
): { eligible: boolean; reasons: string[] } {
  if (!campaign || campaign.endingReached) return { eligible: false, reasons: [ENDED] };
  if (!DAMNATIO_OFFICES.includes(campaign.currentOfficeId)) {
    return { eligible: false, reasons: [OFFICE] };
  }
  if ((campaign.damnatio ?? []).some((record) => num(record?.cycle) === num(campaign.cycle))) {
    return { eligible: false, reasons: [ONCE] };
  }
  const target = (campaign.rivalFactions ?? []).find((faction) => faction?.id === factionId);
  if (!target || target.disenfranchised || num(target.influence) <= 0) {
    return { eligible: false, reasons: [NO_NAME] };
  }
  if (num(campaign.dinarii) < DAMNATIO_COST_DA) {
    return {
      eligible: false,
      reasons: [`The archive demands ${DAMNATIO_COST_DA} DA; your purse holds ${num(campaign.dinarii)}.`],
    };
  }
  return { eligible: true, reasons: [] };
}

/** Every rival leader the archive could strike, with its eligibility. */
export function damnatioTargets(campaign: CampaignState): DamnatioTargetView[] {
  if (!campaign) return [];
  const factions = Array.isArray(campaign.rivalFactions) ? campaign.rivalFactions : [];
  return factions
    .filter((faction) => faction && typeof faction.id === 'string')
    .map((faction) => {
      const eligibility = damnatioEligibility(campaign, faction.id);
      return {
        factionId: faction.id,
        factionName: faction.name,
        leaderName: faction.leaderName,
        leaderTitle: faction.leaderTitle,
        influence: clamp(num(faction.influence), 0, 100),
        eligible: eligibility.eligible,
        reasons: eligibility.reasons,
      };
    });
}

/** True when a chronicle entry names the target — full name, or its last token when ≥ 4 chars. */
function entryNamesTarget(entry: PolityChronicleEntry, targetName: string): boolean {
  if (!entry) return false;
  const full = (targetName ?? '').trim();
  const lastToken = full.split(/\s+/).filter(Boolean).pop() ?? '';
  const texts = [
    Array.isArray(entry.speakers) ? entry.speakers.join(' ') : '',
    entry.headline ?? '',
    entry.body ?? '',
  ];
  return texts.some(
    (text) =>
      (full.length > 0 && text.includes(full)) ||
      (lastToken.length >= 4 && text.includes(lastToken))
  );
}

/** Deterministic witness seal: no crypto, no clock. */
function witnessHashFor(cycle: number, factionId: string, erasedEntryIds: string[]): string {
  return `witness:${Math.max(0, Math.floor(num(cycle)))}:${factionId}:${erasedEntryIds.join(',')}`;
}

/**
 * Strike a name. Costs 150 DA (a transfer to the fiscus, not a sink), removes
 * up to three chronicle entries that named the target, prepends the lacuna and
 * writes the Witness Chain record. No deed is recorded here.
 */
export function applyDamnatio(
  campaign: CampaignState,
  factionId: string
): { state: CampaignState; ok: boolean; message: string } {
  const eligibility = damnatioEligibility(campaign, factionId);
  if (!eligibility.eligible) {
    return { state: campaign, ok: false, message: eligibility.reasons[0] ?? NO_NAME };
  }
  const factions = Array.isArray(campaign.rivalFactions) ? campaign.rivalFactions : [];
  const target = factions.find((faction) => faction?.id === factionId);
  if (!target) return { state: campaign, ok: false, message: NO_NAME };

  const cycle = num(campaign.cycle);
  const chronicle = Array.isArray(campaign.polityChronicle) ? campaign.polityChronicle : [];
  const erasedEntryIds: string[] = [];
  const survivors: PolityChronicleEntry[] = [];
  for (const entry of chronicle) {
    if (erasedEntryIds.length < DAMNATIO_MAX_ERASURES && entryNamesTarget(entry, target.leaderName)) {
      erasedEntryIds.push(entry.id);
    } else {
      survivors.push(entry);
    }
  }

  const previousInfluence = clamp(num(target.influence), 0, 100);
  const struckInfluence = clamp(previousInfluence - DAMNATIO_INFLUENCE_DELTA, 0, 100);
  const influenceDelta = previousInfluence - struckInfluence;
  const shielded = num(campaign.stateControl) >= DAMNATIO_STATE_CONTROL_SHIELD;
  const exposesOnCycle = shielded ? 0 : cycle + DAMNATIO_EXPOSURE_DELAY;
  const erasureOrder = [...erasedEntryIds];
  const witnessHash = witnessHashFor(cycle, factionId, erasureOrder);

  const record: DamnatioRecord = {
    id: `damnatio_${cycle}_${factionId}`,
    targetFactionId: factionId,
    targetName: target.leaderName,
    targetTitle: target.leaderTitle,
    cycle,
    witnessHash,
    influenceDelta,
    exposesOnCycle,
    exposed: false,
    erasedEntryIds,
  };

  const lacuna: PolityChronicleEntry = {
    id: `chron_damnatio_${cycle}_${factionId}`,
    cycle,
    tick: num(campaign.polityTick) + 1,
    speakers: ['Markus Vellus'],
    kind: 'civic_life',
    headline: 'Damnatio Memoriae: a name struck from the record',
    body:
      `By order of the archive, a name has been struck from the public record and its acts are annulled. ` +
      `${erasedEntryIds.length} entr${erasedEntryIds.length === 1 ? 'y' : 'ies'} naming the condemned ` +
      `were replaced by a lacuna. The Witness Chain keeps what the Chronicle forgets (§5.3 · §14.2).`,
    clauseRef: '§5.3 · §14.2',
  };

  const alignment =
    campaign.alignment ?? { tyranny: 0, shadow: 0, symbiosis: 0, ethicalDebt: 0 };
  const message = shielded
    ? `The name of ${target.leaderName} is struck from the record (${DAMNATIO_COST_DA} DA). ` +
      'The lacuna is sealed; under total control the chain will not speak.'
    : `The name of ${target.leaderName} is struck from the record (${DAMNATIO_COST_DA} DA). ` +
      `The Witness Chain will surface the lacuna in cycle ${exposesOnCycle} unless the state holds it silent.`;

  const state: CampaignState = {
    ...campaign,
    dinarii: num(campaign.dinarii) - DAMNATIO_COST_DA,
    imperialTreasury: clamp(num(campaign.imperialTreasury) + DAMNATIO_COST_DA, 0, 1_000_000),
    ethicalScore: clamp(num(campaign.ethicalScore) - DAMNATIO_ETHICAL, -100, 100),
    alignment: {
      ...alignment,
      shadow: clamp(num(alignment.shadow) + DAMNATIO_SHADOW, 0, 100),
      ethicalDebt: clamp(num(alignment.ethicalDebt) + DAMNATIO_ETHICAL_DEBT, 0, 30),
    },
    rivalFactions: factions.map((faction) =>
      faction.id === factionId ? { ...faction, influence: struckInfluence } : faction
    ),
    oppositionPower: clamp(num(campaign.oppositionPower) - DAMNATIO_OPPOSITION_DELTA, 0, 100),
    damnatio: [record, ...(campaign.damnatio ?? [])].slice(0, DAMNATIO_MAX_RECORDS),
    polityChronicle: [lacuna, ...survivors].slice(0, 24),
    markusBriefing:
      `A name is struck from the archive: ${target.leaderName} (${DAMNATIO_COST_DA} DA). ` +
      (shielded
        ? 'The lacuna is sealed; the chain is silent under total control.'
        : `The Witness Chain will surface it in cycle ${exposesOnCycle}.`),
  };
  return { state, ok: true, message };
}

/** One exposure: restore the standing, brand the sovereign, raise the suspicion. */
function exposeRecord(campaign: CampaignState, record: DamnatioRecord): CampaignState {
  const factions = Array.isArray(campaign.rivalFactions) ? campaign.rivalFactions : [];
  const restoredInfluence = Math.max(0, num(record.influenceDelta));
  const rivalFactions = factions.map((faction) =>
    faction.id === record.targetFactionId
      ? { ...faction, influence: clamp(num(faction.influence) + restoredInfluence, 0, 100) }
      : faction
  );

  // The brand: `zersetzung` already means "undermined a person" — no new deed kind.
  const withDeed = recordDeed(
    {
      ...campaign,
      rivalFactions,
      oppositionPower: clamp(num(campaign.oppositionPower) + DAMNATIO_OPPOSITION_DELTA, 0, 100),
    },
    'zersetzung',
    'Struck a name from the archive; the Witness Chain surfaced the lacuna.'
  );

  const entry: PolityChronicleEntry = {
    id: `chron_witness_${num(campaign.cycle)}_${record.id}`,
    cycle: num(campaign.cycle),
    tick: num(campaign.polityTick) + 1,
    speakers: ['Markus Vellus'],
    kind: 'civic_life',
    headline: 'The Witness Chain Surfaces a Lacuna (§5.3)',
    body:
      `The name struck in cycle ${num(record.cycle)} returns to the record: ${record.targetName}. ` +
      `The erasure is itself remembered — ${restoredInfluence} influence restored to the rival, ` +
      `the Opposition it feeds restored, and ${DAMNATIO_EXPOSURE_SUSPICION} points of suspicion added to your file.`,
    clauseRef: '§5.3 Witness Chain · §14.2 Exemplum Infamiae',
  };

  return {
    ...withDeed,
    imperialSuspicion: clamp(num(withDeed.imperialSuspicion) + DAMNATIO_EXPOSURE_SUSPICION, 0, 100),
    dominance: clamp(num(withDeed.dominance) - DAMNATIO_EXPOSURE_DOMINANCE, 0, 100),
    polityChronicle: [entry, ...(Array.isArray(withDeed.polityChronicle) ? withDeed.polityChronicle : [])].slice(0, 24),
    markusBriefing:
      `The Witness Chain surfaces a lacuna: ${record.targetName}, struck in cycle ${num(record.cycle)} ` +
      `by your order. The name returns, the Opposition returns, and the Chancery has noted the seal ` +
      `(${record.witnessHash}). +${DAMNATIO_EXPOSURE_SUSPICION} suspicion.`,
  };
}

/**
 * The cycle helper: surfaces every sealed strike whose reckoning cycle has
 * arrived. Deterministic (the cycle is fixed at the strike), idempotent (an
 * `exposed` record is never processed twice) and inert after the ending.
 */
export function stepDamnatio(campaign: CampaignState): CampaignState {
  if (!campaign || campaign.endingReached) return campaign;
  const records = Array.isArray(campaign.damnatio) ? campaign.damnatio : [];
  if (records.length === 0) return campaign;

  let state = campaign;
  let changed = false;
  const nextRecords: DamnatioRecord[] = [];
  for (const record of records) {
    const due =
      record &&
      !record.exposed &&
      num(record.exposesOnCycle) > 0 &&
      num(state.cycle) >= num(record.exposesOnCycle);
    if (!due) {
      nextRecords.push(record);
      continue;
    }
    changed = true;
    state = exposeRecord(state, record);
    nextRecords.push({ ...record, exposed: true });
  }
  if (!changed) return campaign;
  return { ...state, damnatio: nextRecords };
}

/** The ledger of strikes, as the Chronicle section renders it. */
export function damnatioStrikes(campaign: CampaignState): DamnatioStrikeView[] {
  if (!campaign) return [];
  const records = Array.isArray(campaign.damnatio) ? campaign.damnatio : [];
  return records.map((record) => {
    const exposed = Boolean(record.exposed);
    const shielded = !exposed && num(record.exposesOnCycle) === 0;
    const status: DamnatioStrikeView['status'] = exposed ? 'exposed' : shielded ? 'shielded' : 'sealed';
    const cyclesRemaining =
      status === 'sealed' ? Math.max(0, num(record.exposesOnCycle) - num(campaign.cycle)) : 0;
    return { record, status, cyclesRemaining };
  });
}
