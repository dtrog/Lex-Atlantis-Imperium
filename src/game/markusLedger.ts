/**
 * The Chancery's Due — Markus Vellus's judgement as a ledger.
 *
 * After the Shadow Chancellor takes the companion seat, his seat costs rent in
 * Denarii and suspicion, and every plan he grades moves the same meter. Two
 * thresholds collect: a levy at 60 and a purge at 100. The campaign never ends
 * here — the lock that keeps Markus in his seat is intentional
 * (redTeamOverhaul.test.ts pins it), so this module prices that seat instead of
 * unlocking it.
 *
 * The helper is pure and defensive: it runs at the tail of `advanceGlobalCycle`,
 * whose pipeline is a single composed expression, so a throw here would lose a
 * whole cycle.
 */
import type { ApprovalVerdict, CampaignState } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const finite = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/** Rent charged each cycle while Markus holds the seat. */
export const MARKUS_RENT_PER_CYCLE = 3;
/** Displeasure at or above this collects a levy. */
export const MARKUS_LEVY_THRESHOLD = 60;
/** Displeasure at or above this collects a purge. */
export const MARKUS_PURGE_THRESHOLD = 100;
export const MARKUS_LEVY_DINARII = 40;
export const MARKUS_LEVY_SUSPICION = 5;
/** After a levy the ledger is written down to this, not zero. */
export const MARKUS_LEVY_SETTLED = 40;
export const MARKUS_PURGE_SUSPICION = 10;
export const MARKUS_PURGE_DOMINANCE = 5;
/** After a purge the ledger is written down to this. */
export const MARKUS_PURGE_SETTLED = 60;

/** How a graded mission plan moves the ledger. */
export const MARKUS_APPROVAL_DELTA: Record<ApprovalVerdict, number> = {
  approve: -6,
  disapprove: 8,
  neutral: 2,
};

export function isMarkusInPower(campaign: CampaignState): boolean {
  return Boolean(campaign.markusAttention?.takenOver || campaign.markusTakeover);
}

export function markusApprovalDelta(verdict: ApprovalVerdict): number {
  return MARKUS_APPROVAL_DELTA[verdict] ?? MARKUS_APPROVAL_DELTA.neutral;
}

export type MarkusStandingTier = 'quiet' | 'noted' | 'due' | 'levying';

/**
 * Display-only bands for the UI. The exact displeasure number is never shown
 * (captain decision 9); these words let the player read the Chancery's mood
 * without exposing the meter. Mechanics remain the constants above. The top
 * band is `levying` because 60 is the levy threshold — a purge is a separate
 * fact, reported by `markusPurgeImminent` at 100.
 */
export function markusStandingTier(displeasure: unknown): MarkusStandingTier {
  const value = clamp(finite(displeasure, 0), 0, 100);
  if (value >= MARKUS_LEVY_THRESHOLD) return 'levying';
  if (value >= 40) return 'due';
  if (value >= 20) return 'noted';
  return 'quiet';
}

/**
 * True only when the clamped meter has reached the purge threshold (100) and
 * Markus actually holds the seat. Lets the UI say a purge is being prepared
 * without re-deriving the threshold or showing the raw number.
 */
export function markusPurgeImminent(campaign: CampaignState): boolean {
  if (!campaign || !isMarkusInPower(campaign)) return false;
  return clamp(finite(campaign.markusDispleasure, 0), 0, 100) >= MARKUS_PURGE_THRESHOLD;
}

/** A takeover is the precondition for every ledger effect; without it the meter is inert. */
export function stepMarkusLedger(campaign: CampaignState): CampaignState {
  if (!campaign || !isMarkusInPower(campaign) || campaign.endingReached) return campaign;

  const current = clamp(finite(campaign.markusDispleasure, 0), 0, 100);
  // Clamp BEFORE the thresholds: an out-of-range save must not skip a levy.
  const raised = clamp(current + MARKUS_RENT_PER_CYCLE, 0, 100);
  if (raised >= MARKUS_PURGE_THRESHOLD) return applyPurge({ ...campaign, markusDispleasure: raised });
  if (raised >= MARKUS_LEVY_THRESHOLD) return applyLevy({ ...campaign, markusDispleasure: raised });
  return { ...campaign, markusDispleasure: raised };
}

function applyLevy(campaign: CampaignState): CampaignState {
  return {
    ...campaign,
    markusDispleasure: MARKUS_LEVY_SETTLED,
    dinarii: Math.max(0, finite(campaign.dinarii, 0) - MARKUS_LEVY_DINARII),
    imperialSuspicion: clamp(
      finite(campaign.imperialSuspicion, 0) + MARKUS_LEVY_SUSPICION,
      0,
      100
    ),
    markusBriefing:
      `The Chancery’s Due is collected: ${MARKUS_LEVY_DINARII} DA and a raised eye. ` +
      '“You mistook the veil for permission.”',
  };
}

function applyPurge(campaign: CampaignState): CampaignState {
  const agents = Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [];
  // Lowest loyalty is taken; ties break by id so the same agent dies on replay.
  let victim: (typeof agents)[number] | null = null;
  for (const agent of agents) {
    if (!agent || typeof agent.id !== 'string') continue;
    if (victim === null) {
      victim = agent;
      continue;
    }
    const loyalty = finite(agent.loyalty, 50);
    const worstLoyalty = finite(victim.loyalty, 50);
    if (loyalty < worstLoyalty) victim = agent;
    else if (loyalty === worstLoyalty && agent.id.localeCompare(victim.id) < 0) victim = agent;
  }
  const remaining = victim === null ? agents : agents.filter((agent) => agent.id !== victim!.id);
  const victimName = victim?.name ?? 'a nameless clerk';
  const result: CampaignState = {
    ...campaign,
    markusDispleasure: MARKUS_PURGE_SETTLED,
    autonomousAgents: remaining,
    imperialSuspicion: clamp(
      finite(campaign.imperialSuspicion, 0) + MARKUS_PURGE_SUSPICION,
      0,
      100
    ),
    dominance: clamp(finite(campaign.dominance, 0) - MARKUS_PURGE_DOMINANCE, 0, 100),
    markusBriefing:
      `Markus Vellus closes an account: ${victimName} is removed from your household and the ledger. ` +
      `−${MARKUS_PURGE_DOMINANCE} Dominance. The court is watching.`,
  };
  return victim === null ? result : detachPurgedAgent(result, victim.id, victimName);
}

/**
 * A purged agent must not survive in a roster, a vote, a courtship or the
 * marriage bed as a dangling id. Mirrors the cleanup the other sentient-removal
 * paths perform (beastLabEngine.consumeSentient, Damnatio ad Bestias).
 */
function detachPurgedAgent(
  campaign: CampaignState,
  victimId: string,
  victimName: string
): CampaignState {
  const isSpouse = campaign.dynasty?.spouseAgentId === victimId;
  const argumentStale =
    isSpouse &&
    campaign.dynasty?.activeArgument?.speakerRelation === 'Spouse' &&
    campaign.dynasty?.activeArgument?.speakerName === victimName;
  return {
    ...campaign,
    swarms: (campaign.swarms ?? []).map((swarm) => ({
      ...swarm,
      leadAgentId: swarm.leadAgentId === victimId ? '' : swarm.leadAgentId,
      memberAgentIds: swarm.memberAgentIds.filter((id) => id !== victimId),
    })),
    courtship: campaign.courtship?.agentId === victimId ? undefined : campaign.courtship,
    accusations: (campaign.accusations ?? []).filter(
      (accusation) =>
        !(
          accusation.targetId === victimId &&
          accusation.targetKind === 'agent' &&
          (accusation.status === 'pending' || accusation.status === 'appealed')
        )
    ),
    activeAllySupport: campaign.activeAllySupport?.id === victimId ? null : campaign.activeAllySupport,
    ...(isSpouse
      ? {
          spouseState: null,
          dynasty: {
            ...campaign.dynasty,
            spouseAgentId: null,
            spouseName: null,
            marriedCycle: null,
            activeArgument: argumentStale ? null : campaign.dynasty.activeArgument,
          },
        }
      : {}),
  };
}
