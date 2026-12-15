/**
 * The Libitinarius's life — the toll of the trade.
 *
 * Being the Undertaker pays well, but it stains the holder, burdens the
 * household with extra work, and darkens the heirs, who may need the
 * psychiatrist. Doctrine §0.10 (the Codex Morum is quarantined) keeps the plebs'
 * judgment reputational, never legal — but the plebs still judge the
 * corpse-handler, and a marriage must be of the hardened kind to bear it.
 */
import type { CampaignState } from './types';
import { moodForGrievance } from './spouseDynamics';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The Undertaker is paid far better than an honest office — the stain is the fee. */
export const UNDERTAKER_WAGE = 120;
export const UNDERTAKER_STIGMA_GAIN = 5;
export const UNDERTAKER_STIGMA_DECAY = 3;
export const HEIR_PSYCHE_DECAY = 5;
export const HEIR_DISORDER_THRESHOLD = 35;
export const HEIR_DISORDER = 'Corpse dread';

/**
 * "A special kind of spouse" — one hardened enough to bear a corpse-handler's
 * marriage. Measured by combined resilience and cunning; the tender-hearted
 * break under the work.
 */
export function spouseToleratesUndertaking(campaign: CampaignState): boolean {
  const spouse = campaign.autonomousAgents.find((a) => a.id === (campaign.dynasty.spouseAgentId ?? ''));
  if (!spouse?.stats) return false;
  return spouse.stats.resilience + spouse.stats.cunning >= 12;
}

/** Advance the Undertaker's trade one cycle: wage, stigma, household and heirs. */
export function stepUndertakerLife(campaign: CampaignState): CampaignState {
  const stigmaBefore = campaign.undertakerStigma ?? 0;
  const isUndertaker = campaign.currentOfficeId === 'libitinarius';

  // The stain fades slowly once the office is relinquished.
  if (!isUndertaker) {
    if (stigmaBefore <= 0) return campaign;
    return { ...campaign, undertakerStigma: Math.max(0, stigmaBefore - UNDERTAKER_STIGMA_DECAY) };
  }

  const stigma = Math.min(100, stigmaBefore + UNDERTAKER_STIGMA_GAIN);
  const tolerates = spouseToleratesUndertaking(campaign);

  // The household bears the extra work — far worse without a hardened consort.
  const s = campaign.spouseState;
  const spouseState =
    s && !s.committedToAsylum && !s.runaway
      ? (() => {
          const grievance = clamp(s.grievance + (tolerates ? 2 : 12), 0, 100);
          return { ...s, grievance, mood: moodForGrievance(grievance) };
        })()
      : s;

  // The heirs see too much. Some break, and must see the psychiatrist.
  const heirs = campaign.dynasty.heirs.map((h) => {
    const psyche = clamp((h.psyche ?? 100) - HEIR_PSYCHE_DECAY, 0, 100);
    const disorder = h.disorder ?? (psyche < HEIR_DISORDER_THRESHOLD ? HEIR_DISORDER : null);
    return { ...h, psyche, disorder };
  });

  return {
    ...campaign,
    undertakerStigma: stigma,
    dinarii: campaign.dinarii + UNDERTAKER_WAGE,
    spouseState: spouseState ?? s,
    dynasty: { ...campaign.dynasty, heirs },
    // Wave 19 — the trade still stains, but the bleeding is capped at −2 so a
    // veteran Undertaker’s honest rites are not wiped out by tenure alone.
    ethicalScore: clamp(campaign.ethicalScore - Math.min(2, Math.round(stigma / 40)), -100, 100),
    markusBriefing: `The Libitinarius's trade pays ${UNDERTAKER_WAGE} DA, but the stain deepens (${stigma}/100). ${tolerates ? 'Your consort bears the work without flinching.' : 'Your household buckles under the work.'}`,
  };
}
