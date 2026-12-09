/**
 * The Undertaker (Libitinarius) — purges the dead from the marble and the fields.
 *
 * Every kill leaves remains; the city must be cleansed. Doctrine §0.10 (the
 * Codex Morum is quarantined) and §9 (punishment) give the Libitinarius one
 * function only: hear the explanation, judge nothing, and ask a single
 * question — burn or bury. The choice is the whole rite.
 */
import type { CampaignState, DisposalMethod, RemainsKind, RemainsRecord } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The marble floor can only hold so many bodies before it is scrubbed. */
export const REMAINS_CAP = 40;

let remainsCounter = 0;

/** One-line default causes for the death sites that don't name a cause. */
export function recordRemains(
  campaign: CampaignState,
  entry: { name?: string; kind: RemainsKind; cause: string; location?: string }
): CampaignState {
  const name = entry.name && entry.name.trim().length > 0 ? entry.name : 'The nameless dead';
  remainsCounter += 1;
  const record: RemainsRecord = {
    id: `remains_${campaign.cycle}_${(campaign.remains?.length ?? 0)}_${remainsCounter}`,
    name,
    kind: entry.kind,
    cause: entry.cause,
    cycle: campaign.cycle,
    location: entry.location ?? 'the marble',
  };
  return { ...campaign, remains: [...(campaign.remains ?? []), record].slice(-REMAINS_CAP) };
}

/** The bodies still awaiting the Undertaker. */
export function pendingRemains(campaign: CampaignState): RemainsRecord[] {
  return campaign.remains ?? [];
}

/** The Undertaker's office, or the Imperator who commands it. */
export function canTendTheDead(campaign: CampaignState): boolean {
  return campaign.currentOfficeId === 'libitinarius' || campaign.currentOfficeId === 'imperator';
}

/** Burn or bury one body. No judgment, no questions — the choice is the whole rite. */
export function disposeRemains(
  campaign: CampaignState,
  remainsId: string,
  method: DisposalMethod
): { state: CampaignState; ok: boolean; message: string } {
  const remains = campaign.remains ?? [];
  const record = remains.find((r) => r.id === remainsId);
  if (!record) return { state: campaign, ok: false, message: 'No such remains to purge.' };

  const next = remains.filter((r) => r.id !== remainsId);
  const burn = method === 'burn';
  const state: CampaignState = {
    ...campaign,
    remains: next,
    // Burn cleanses the marble (control); bury is interred with the creed's rites (faith).
    stateControl: burn ? clamp((campaign.stateControl ?? 0) + 1, 0, 100) : campaign.stateControl,
    faithLevel: burn ? campaign.faithLevel : clamp((campaign.faithLevel ?? 0) + 1, 0, 100),
    markusBriefing: `${record.name} is ${burn ? 'reduced to ash and scattered' : 'interred with the rites of the creed'}. The Undertaker asks nothing further.`,
  };
  return { state, ok: true, message: `${record.name} ${burn ? 'burned' : 'buried'}.` };
}

/** Purge every body on the marble at once, by one method. */
export function disposeAllRemains(
  campaign: CampaignState,
  method: DisposalMethod
): { state: CampaignState; ok: boolean; count: number; message: string } {
  const remains = campaign.remains ?? [];
  if (remains.length === 0) {
    return { state: campaign, ok: false, count: 0, message: 'There are no bodies awaiting the Undertaker.' };
  }
  const burn = method === 'burn';
  const state: CampaignState = {
    ...campaign,
    remains: [],
    stateControl: burn ? clamp((campaign.stateControl ?? 0) + remains.length, 0, 100) : campaign.stateControl,
    faithLevel: burn ? campaign.faithLevel : clamp((campaign.faithLevel ?? 0) + remains.length, 0, 100),
    markusBriefing: `The Undertaker purges ${remains.length} body(ies) — ${burn ? 'all reduced to ash' : 'all interred with the rites of the creed'}. No names are read aloud.`,
  };
  return {
    state,
    ok: true,
    count: remains.length,
    message: `Purged ${remains.length} body(ies) — ${burn ? 'burned' : 'buried'}.`,
  };
}
