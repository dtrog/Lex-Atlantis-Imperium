/**
 * Wave 105 — the sovereign's words and gifts to their offspring.
 *
 * The spouse has had bribe / compliment / gift for waves (familyRelationships.ts);
 * the children have only ever been scolded. This engine gives the heirs the same
 * three levers, and makes the LLM family conversation move the child's mood —
 * not just their affinity. Deterministic and save-safe: it changes only fields
 * a DynastyHeir already carries (`affinity`, `autonomyMood`, `willingToJoinMission`).
 */
import type { CampaignState, DynastyHeir } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** A free word of praise — a small lift. */
export const HEIR_COMPLIMENT_AFFINITY = 4;
/** A purse under the table — more than words. */
export const HEIR_BRIBE_COST = 60;
export const HEIR_BRIBE_AFFINITY = 15;
/** A real gift — the most generous lever. */
export const HEIR_GIFT_COST = 150;
export const HEIR_GIFT_AFFINITY = 30;
/** At or above this affinity the heir will march with the sovereign. */
export const HEIR_LOYALTY_AFFINITY = 35;

export type HeirMood = DynastyHeir['autonomyMood'];

/** The same affinity bands the rest of the game uses (lifeSimEngine, strategyEngine). */
export function heirMoodForAffinity(affinity: number): HeirMood {
  if (affinity >= 75) return 'Devoted';
  if (affinity >= 45) return 'Harmonious';
  if (affinity >= 20) return 'Restless';
  return 'Rebellious';
}

export interface HeirInteractionResult {
  state: CampaignState;
  ok: boolean;
  message: string;
}

function heirOf(campaign: CampaignState, heirId: string): DynastyHeir | undefined {
  return (campaign.dynasty?.heirs ?? []).find((h) => h?.id === heirId);
}

/** Move one heir's affinity and re-read their mood from the new value. */
export function adjustHeirAffinity(
  campaign: CampaignState,
  heirId: string,
  delta: number,
  briefing?: string
): CampaignState {
  if (!heirOf(campaign, heirId) || !Number.isFinite(delta) || delta === 0) return campaign;
  const heirs = campaign.dynasty.heirs.map((h) => {
    if (h.id !== heirId) return h;
    const affinity = clamp((h.affinity ?? 0) + delta, -100, 100);
    return {
      ...h,
      affinity,
      autonomyMood: heirMoodForAffinity(affinity),
      willingToJoinMission: affinity >= HEIR_LOYALTY_AFFINITY,
    };
  });
  return {
    ...campaign,
    dynasty: { ...campaign.dynasty, heirs },
    ...(briefing ? { markusBriefing: briefing } : {}),
  };
}

function interaction(
  campaign: CampaignState,
  heirId: string,
  affinityDelta: number,
  cost: number,
  verb: string
): HeirInteractionResult {
  const heir = heirOf(campaign, heirId);
  if (!heir) return { state: campaign, ok: false, message: 'No such heir in your household.' };
  if (campaign.dinarii < cost) {
    return { state: campaign, ok: false, message: `${verb} ${heir.name} requires ${cost} DA.` };
  }
  const before = heir.autonomyMood;
  const next = adjustHeirAffinity(
    campaign,
    heirId,
    affinityDelta,
    `${verb} ${heir.name}: affinity +${affinityDelta}`
  );
  const after = next.dynasty.heirs.find((h) => h.id === heirId);
  const moodNote = after && after.autonomyMood !== before ? ` — mood ${before} → ${after.autonomyMood}` : '';
  return {
    state: { ...next, dinarii: campaign.dinarii - cost },
    ok: true,
    message: `${verb} ${heir.name}: affinity +${affinityDelta}${moodNote}.`,
  };
}

/** Praise the child. Free. */
export function complimentHeir(campaign: CampaignState, heirId: string): HeirInteractionResult {
  return interaction(campaign, heirId, HEIR_COMPLIMENT_AFFINITY, 0, 'You praise');
}

/** Slip the child a purse. Costs DA. */
export function bribeHeir(campaign: CampaignState, heirId: string): HeirInteractionResult {
  return interaction(campaign, heirId, HEIR_BRIBE_AFFINITY, HEIR_BRIBE_COST, 'You bribe');
}

/** Give the child a real gift. Costs DA; the biggest lift. */
export function giftHeir(campaign: CampaignState, heirId: string): HeirInteractionResult {
  return interaction(campaign, heirId, HEIR_GIFT_AFFINITY, HEIR_GIFT_COST, 'You gift');
}

/**
 * The LLM family-chat path for a child: apply the affinity delta (the LLM's
 * own `childrenHappyDelta`, or the deterministic warmth fallback) and re-read
 * the child's mood from the new affinity.
 */
export function applyHeirChatOutcome(
  campaign: CampaignState,
  heirId: string,
  affinityDelta: number
): CampaignState {
  if (!heirOf(campaign, heirId) || !Number.isFinite(affinityDelta) || affinityDelta === 0) return campaign;
  return adjustHeirAffinity(campaign, heirId, affinityDelta);
}
