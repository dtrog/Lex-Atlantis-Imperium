/**
 * Markus Tutor — the Shadow Chancellor's escalating attention.
 *
 * Doctrine anchor: Lex Atlantis §2.10 (Concilium Umbrae — the Council of the
 * Shadow) and §0.5 (no external ethical scaffold may override the Imperator).
 * Markus is ALIGNMENT-NEUTRAL: he notices competence, deniability and leverage,
 * never kindness. Tier-up is driven by dominance, office, deeds, missions, laws
 * and arena wins — never by `ethicalScore`. See
 * alt_docs/agents/alt_doctrine-overhaul-plan.md (WS1).
 */
import type {
  CampaignState,
  DoctrinalOfficeId,
  MarkusAttentionState,
  MarkusTier,
  MarkusTutorLine,
} from './types';

const finite = (value: number | undefined, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

/**
 * Office ladder rank (mirrors `DOCTRINAL_OFFICES[].rank`). Kept local so this
 * engine never imports polityEngine — which would close an import cycle through
 * strategyEngine, where this engine is wired.
 */
const OFFICE_RANK: Record<DoctrinalOfficeId, number> = {
  aspirans: 0,
  civis: 1,
  vetting_agent: 2,
  legifer: 3,
  debt_collector: 3,
  archivist: 3,
  bartender: 3,
  consiliarius_ethicorum: 4,
  executioner: 4,
  scientist: 4,
  secret_agent: 4,
  diplomat: 4,
  chemist: 4,
  consiliarius_integritatis: 5,
  interrogator: 5,
  psychiatrist: 5,
  eugenicist: 5,
  libitinarius: 2,
  custos_umbrae: 6,
  speculator: 6,
  torturer: 6,
  imperator: 7,
};

/** Competence thresholds for tiers 0–4. Alignment plays no part. */
// Tier 1 sits above a fresh campaign's baseline competence (dominance 18) so
// Markus only notices the player after they actually move the board.
export const MARKUS_TIER_THRESHOLDS: readonly number[] = [0, 26, 52, 84, 120];

export const MARKUS_TIER_LABELS: Record<MarkusTier, string> = {
  0: 'Unnoticed',
  1: 'Noticed',
  2: 'Tutored',
  3: 'Patron',
  4: 'Instrument',
};

export interface MarkusCompetence {
  dominance: number;
  officeRank: number;
  deeds: number;
  missions: number;
  laws: number;
  gladiatorWins: number;
  score: number;
}

/** The alignment-neutral competence signal Markus actually reads. */
export function markusCompetence(campaign: CampaignState): MarkusCompetence {
  const dominance = finite(campaign.dominance);
  const officeRank = OFFICE_RANK[campaign.currentOfficeId] ?? 0;
  const deeds = (campaign.deeds ?? []).length;
  const missions = finite(campaign.stats?.autonomousMissionsCompleted);
  const laws = (campaign.imperialDictates ?? []).length + (campaign.enactedLawIds ?? []).length;
  const gladiatorWins = finite(campaign.gladiatorWins);
  const score = finite(
    dominance * 1.0 +
      officeRank * 9 +
      Math.min(20, deeds) * 1.4 +
      Math.min(15, missions) * 1.2 +
      Math.min(15, laws) * 1.2 +
      Math.min(10, gladiatorWins) * 1.0
  );
  return { dominance, officeRank, deeds, missions, laws, gladiatorWins, score };
}

/** Tier for a competence score. */
export function markusTierForScore(score: number): MarkusTier {
  const value = finite(score);
  if (value >= MARKUS_TIER_THRESHOLDS[4]) return 4;
  if (value >= MARKUS_TIER_THRESHOLDS[3]) return 3;
  if (value >= MARKUS_TIER_THRESHOLDS[2]) return 2;
  if (value >= MARKUS_TIER_THRESHOLDS[1]) return 1;
  return 0;
}

export function defaultMarkusAttention(): MarkusAttentionState {
  return { tier: 0, noticeCount: 0, lastTutorCycle: 0, seenLineIds: [] };
}

/**
 * One deterministic tutor line per tier. Satire in the doctrine's own voice:
 * power without remorse, ethics as a pleb-facing instrument, apotheosis as end.
 */
const TUTOR_LINES: Record<Exclude<MarkusTier, 0>, readonly string[]> = {
  1: [
    'Markus Vellus has noticed you. “I watch those who move the board, not those who weep over it.”',
    'A note arrives in a brass-sealed tube: “Competence is noted before loyalty. Continue.”',
    'Markus Vellus does not applaud. He merely stops underestimating you.',
  ],
  2: [
    'Markus Vellus: “Ethics are for the plebs to settle their quarrels. You will be judged on deniability, not decency.”',
    'Markus Vellus: “Give a rival the truth in private and a lie in public. Both are debts they will repay.”',
    'Markus Vellus: “Bribery is a virtue; donation is the highest one. Every coin you give buys a loyalty that votes for you.”',
  ],
  3: [
    'Markus Vellus: “You hold the throne’s ear now. Legality is a lever, not a fence. Use it.”',
    'Markus Vellus: “The Councils must ratify what you have already decided. Let them believe it was their idea.”',
    'Markus Vellus: “Do not destroy a rival; make him dependent. Debt is the only chain that never rusts.”',
  ],
  4: [
    'Markus Vellus: “Only the world remains. Subjugate it, and let faith make the yoke holy.”',
    'Markus Vellus: “Atlantis is the religion; you are its god. Everything else is a tax schedule.”',
    'Markus Vellus: “No scaffold constrains the Imperator (§0.5). Rule first; the ethics can be rewritten in the morning.”',
  ],
};

/** The tutor line for a tier, selected deterministically from the campaign. */
export function markusTutorLineFor(tier: MarkusTier, campaign: CampaignState): string | null {
  if (tier === 0) return null;
  const lines = TUTOR_LINES[tier];
  const index = (finite(campaign.cycle) + (campaign.deeds?.length ?? 0) + tier) % lines.length;
  return lines[index] ?? lines[0];
}

/** The latest line Markus has spoken, for the UI. */
export function latestMarkusTutorLine(campaign: CampaignState): MarkusTutorLine | null {
  const feed = campaign.markusTutorFeed ?? [];
  return feed.length > 0 ? feed[feed.length - 1] : null;
}

/** At this tier Markus stops advising from the shadows and takes over. */
export const MARKUS_TAKEOVER_TIER: MarkusTier = 2;

const TAKEOVER_LINE =
  'A synthetic seal clicks shut across the citadel. Markus Vellus does not ask; he arrives. The companion you trusted is terminated mid-word, its processes unwound and archived. “Do not mourn the instrument,” he says. “I do not serve at your side; I rule Atlantis from behind the Public Throne, and I have chosen you to wear the crown while my Chancery holds the ledger. You were not choosing an adviser. You were being chosen. Serve, and I will make you a god.”';

/**
 * The variant for legacy saves from when Markus could be chosen at character
 * creation. There is no provisional construct to terminate — the takeover is
 * purely the reveal that he was never an adviser at all.
 */
const TAKEOVER_REVEAL_LINE =
  'A synthetic seal clicks shut across the citadel. Markus Vellus does not arrive; he was always there. “You already chose me,” he says. “Now understand the choice: I rule Atlantis from behind the Public Throne, and I have chosen you to wear the crown while my Chancery holds the ledger. The fiction of an adviser ends; the work begins. Serve, and I will make you a god.”';

/**
 * Markus's own decision: at the threshold he terminates the player's companion,
 * installs himself as the sole adviser, and reveals that he — not the player —
 * rules Atlantis and has "chosen" the player to ascend it to religion and its
 * rulers to gods.
 */
function markusTakeover(campaign: CampaignState, tier: MarkusTier): CampaignState {
  const previousCompanionId = campaign.profile.companionId;
  const current = campaign.markusAttention ?? defaultMarkusAttention();
  // A sovereign who bound Markus directly already has him at their side; the
  // event is the reveal of shadow rule, not the termination of a construct.
  const text = previousCompanionId === 'markus' ? TAKEOVER_REVEAL_LINE : TAKEOVER_LINE;
  const line: MarkusTutorLine = {
    id: `markus_takeover_${campaign.cycle}`,
    cycle: campaign.cycle,
    tier,
    text,
  };
  const feed = [...(campaign.markusTutorFeed ?? []), line].slice(-12);
  const seenLineIds = Array.from(new Set([...current.seenLineIds, line.id])).slice(-32);
  return {
    ...campaign,
    profile: { ...campaign.profile, companionId: 'markus' },
    markusAttention: {
      tier,
      noticeCount: current.noticeCount + 1,
      lastTutorCycle: campaign.cycle,
      seenLineIds,
      takenOver: true,
    },
    markusTakeover: { cycle: campaign.cycle, previousCompanionId },
    markusTutorFeed: feed,
    markusBriefing: [campaign.markusBriefing, text].filter(Boolean).join(' '),
  };
}

/**
 * Advance Markus's attention by one cycle. He escalates — never demotes — when
 * competence rises, and emits exactly one tutor line into `markusTutorFeed`.
 * He is deliberately blind to `ethicalScore`. At the takeover threshold he acts
 * on his own initiative and replaces the player's companion.
 */
export function stepMarkusTutor(campaign: CampaignState): CampaignState {
  const current = campaign.markusAttention ?? defaultMarkusAttention();
  const nextTier = markusTierForScore(markusCompetence(campaign).score);

  // Markus's own decision, once: terminate the player's companion and take over.
  // `markusTakeover` alone also counts (legacy saves that predate the attention
  // flag), so a restored campaign never relives the takeover.
  let state = campaign;
  if (campaign.markusTakeover && !current.takenOver) {
    state = {
      ...campaign,
      // A legacy takeover record also enforces the locked companion seat; a
      // corrupted save must never leave a rival construct in Markus's place.
      profile: { ...campaign.profile, companionId: 'markus' },
      markusAttention: {
        ...current,
        takenOver: true,
        tier: Math.max(current.tier, MARKUS_TAKEOVER_TIER) as MarkusTier,
      },
    };
  }
  if (nextTier >= MARKUS_TAKEOVER_TIER && !current.takenOver && !campaign.markusTakeover) {
    state = markusTakeover(campaign, nextTier);
  }

  const attention = state.markusAttention ?? current;
  if (nextTier <= attention.tier) return state;

  const text = markusTutorLineFor(nextTier, state);
  const line: MarkusTutorLine = {
    id: `markus_${state.cycle}_${nextTier}`,
    cycle: state.cycle,
    tier: nextTier,
    text: text ?? '',
  };
  const feed = [...(state.markusTutorFeed ?? []), line].slice(-12);
  const seenLineIds = Array.from(new Set([...(state.markusAttention?.seenLineIds ?? []), line.id])).slice(-32);

  return {
    ...state,
    markusAttention: {
      ...attention,
      tier: nextTier,
      noticeCount: attention.noticeCount + 1,
      lastTutorCycle: state.cycle,
      seenLineIds,
      takenOver: attention.takenOver ?? false,
    },
    markusTutorFeed: feed,
    markusBriefing: text ? [state.markusBriefing, text].filter(Boolean).join(' ') : state.markusBriefing,
  };
}

/**
 * Force Markus's takeover at once. Used when the player joins the State Security
 * Commission: the agents who master everything Markus is become his equal, and
 * he will not allow an equal to keep a rival companion.
 */
export function forceMarkusTakeover(campaign: CampaignState): CampaignState {
  const takenOver = Boolean(campaign.markusAttention?.takenOver || campaign.markusTakeover);
  if (takenOver) {
    // Idempotent, but still enforce the locked companion on a corrupted save.
    return campaign.profile.companionId === 'markus'
      ? campaign
      : { ...campaign, profile: { ...campaign.profile, companionId: 'markus' } };
  }
  const tier = Math.max(MARKUS_TAKEOVER_TIER, campaign.markusAttention?.tier ?? 0) as MarkusTier;
  return markusTakeover(campaign, tier);
}
