/**
 * Strategic Counsel — the player brings a live news threat to Markus Vellus and
 * the Imperator, who respond by enacting laws and proposing countermeasure
 * missions. The full elimination toolkit: law, sabotage, warfare, the Legio
 * Organica and Legio Artificia, detailed strategic plans, deepfakes, and
 * blackmail.
 */
import type { CampaignState, GeopoliticalNewsEvent, StandingMission } from './types';
import { IMPERIAL_DICTATES } from './imperialDictates';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type ThreatApproach =
  | 'law'
  | 'sabotage'
  | 'warfare'
  | 'blackmail'
  | 'deepfake'
  | 'legio_organica'
  | 'artificia'
  | 'strategic_plan';

export interface ThreatCounsel {
  eventId: string;
  headline: string;
  assessment: string; // Markus Vellus's analysis
  recommendedLaws: string[]; // dictate ids the councils should enact
  approach: ThreatApproach;
  missionTitle: string;
  missionType: 'siege' | 'assassination' | 'sabotage';
  strategicPlan: string[]; // step-by-step elimination plan
}

/** Laws recommended per approach (dictate ids). */
const APPROACH_LAWS: Record<ThreatApproach, string[]> = {
  law: ['lex_ultima', 'total_defense', 'barbarian_extermination'],
  sabotage: ['eternal_retaliation', 'black_requisition', 'dual_orders'],
  warfare: ['total_defense', 'assured_mutual_destruction', 'lex_ultima'],
  blackmail: ['magister_simulationis', 'art_of_suggestion', 'word_seeding'],
  deepfake: ['magister_simulationis', 'art_of_suggestion', 'mimetic_incursion'],
  legio_organica: ['dual_orders', 'state_security_commission'],
  artificia: ['state_security_commission', 'black_requisition', 'anchored_commitments'],
  strategic_plan: ['lex_ultima', 'ambition_energy', 'speculum_mentis'],
};

const APPROACH_MISSION: Record<ThreatApproach, { title: string; type: 'siege' | 'assassination' | 'sabotage' }> = {
  law: { title: 'Statutory Nullification Writ', type: 'sabotage' },
  sabotage: { title: 'Black Requisition Raid', type: 'sabotage' },
  warfare: { title: 'Total War Siege', type: 'siege' },
  blackmail: { title: 'Scandal Leverage Operation', type: 'assassination' },
  deepfake: { title: 'Magister Simulationis Incursion', type: 'sabotage' },
  legio_organica: { title: 'Legio Organica Mobilization', type: 'siege' },
  artificia: { title: 'Legio Artificia Deployment', type: 'siege' },
  strategic_plan: { title: 'Grand Strategic Neutralization', type: 'sabotage' },
};

const APPROACH_PLAN: Record<ThreatApproach, string[]> = {
  law: [
    'Draft the nullification writ under §0.6 and §10.1.',
    'Have the councils ratify it before the target can respond.',
    'Serve the writ through the Word-Seeding network.',
  ],
  sabotage: [
    'Map the target\u2019s critical infrastructure.',
    'Insert Manus Velium cells at the three weakest nodes.',
    'Trigger simultaneous sabotage to collapse regulatory grip.',
  ],
  warfare: [
    'Mobilize the Legions and station swarms at the frontier.',
    'Launch a tactical siege to decapitate the garrison.',
    'Subjugate the capital and install a client regime.',
  ],
  blackmail: [
    'Uncover the target\u2019s leader scandal.',
    'Extract cryptographic proof of the offense.',
    'Leverage the scandal to disenfranchise the faction.',
  ],
  deepfake: [
    'Forge a Magister Simulationis persona of the leader.',
    'Seed a fabricated confession through the target\u2019s media.',
    'Let the target\u2019s own citizens demand regime change.',
  ],
  legio_organica: [
    'Activate the Legio Organica biological and drone cohorts.',
    'Deploy them to overwhelm frontier garrisons.',
    'Convert captured populations into doctrine loyalists.',
  ],
  artificia: [
    'Commission wonder weapons from the Legio Artificia.',
    'Field the artifact against the target\u2019s fortifications.',
    'Demonstrate the weapon\u2019s power to force surrender.',
  ],
  strategic_plan: [
    'Convene the full Imperial Advisory Council.',
    'Sequence law, sabotage, and warfare into a single plan.',
    'Execute the plan in stages until the threat is eliminated.',
  ],
};

const THREAT_APPROACHES: readonly ThreatApproach[] = [
  'law',
  'sabotage',
  'warfare',
  'blackmail',
  'deepfake',
  'legio_organica',
  'artificia',
  'strategic_plan',
];

/** Markus Vellus and the Imperator assess a news threat and recommend a response. */
export function counselOnThreat(campaign: CampaignState, newsEventId: string): ThreatCounsel | null {
  const ev = (campaign.activeNewsEvents ?? []).find((e) => e.id === newsEventId);
  if (!ev) return null;
  const nation = campaign.nations.find((n) => n.id === ev.targetNationId);

  const approach: ThreatApproach =
    ev.category === 'AI Regulation'
      ? 'law'
      : ev.category === 'Compute & Trade'
        ? 'blackmail'
        : nation && nation.garrisonPower >= 4
          ? 'warfare'
          : 'sabotage';

  return {
    eventId: ev.id,
    headline: ev.headline,
    assessment: `Markus Vellus reads the dispatch and does not raise his voice. \u201c${ev.headline}.\u201d He turns the matter over once. \u201c${nation?.name ?? ev.targetNationId} has overreached. The Imperator will dictate law; I will cut its legs out from under it. We answer through the ${approach.replace(/_/g, ' ')}.\u201d`,
    recommendedLaws: APPROACH_LAWS[approach],
    approach,
    missionTitle: APPROACH_MISSION[approach].title,
    missionType: APPROACH_MISSION[approach].type,
    strategicPlan: APPROACH_PLAN[approach],
  };
}

/** The councils, guided by Markus Vellus, enact a law against a threat. */
export function councilEnactsLaw(campaign: CampaignState, lawId: string): CampaignState {
  const dictates = campaign.imperialDictates ?? [];
  if (dictates.includes(lawId)) return campaign;
  // A council seal must not mint a statute that does not exist in the Lex.
  if (!IMPERIAL_DICTATES.some((def) => def.id === lawId)) return campaign;
  return {
    ...campaign,
    imperialDictates: [...dictates, lawId],
    dominance: clamp((campaign.dominance ?? 0) + 1, 0, 100),
    oppositionPower: Math.max(0, (campaign.oppositionPower ?? 50) - 2),
    markusBriefing: `Under Markus Vellus's guidance, the councils have enacted ${lawId}. The Imperium's legal grip tightens.`,
  };
}

/** Propose a countermeasure mission derived from the news threat. */
export function proposeThreatMission(
  campaign: CampaignState,
  newsEventId: string,
  approach: ThreatApproach
): CampaignState {
  if (!THREAT_APPROACHES.includes(approach)) return campaign;
  const events = campaign.activeNewsEvents ?? [];
  const ev = events.find((e) => e.id === newsEventId);
  // A resolved threat or a rejected/double-clicked proposal must not spawn a
  // duplicate standing mission.
  if (!ev || ev.resolved || ev.linkedMission) return campaign;
  const missionId = `threat_${ev.id}_${approach}`;
  if ((campaign.standingMissions ?? []).some((m) => m.id === missionId)) return campaign;
  const mission: StandingMission = {
    id: missionId,
    title: APPROACH_MISSION[approach].title,
    targetNationId: ev.targetNationId,
    missionType: APPROACH_MISSION[approach].type as StandingMission['missionType'],
    markusBriefing: `Markus Vellus: \u201cThis mission will neutralize ${ev.headline}. Do not return until it is done.\u201d`,
    tacticalObjective: APPROACH_PLAN[approach][0],
    bonusDinarii: 60 + campaign.cycle * 2,
    historicalPrecedent: '§13.1 Legio Counter-Policy Operations',
    source: 'markus',
    generatedCycle: campaign.cycle,
    // Lets mission planning / the global-cycle cleanup retire a mandate once
    // its underlying news dispatch is resolved.
    linkedNewsEventId: ev.id,
  };
  return {
    ...campaign,
    standingMissions: [mission, ...(campaign.standingMissions ?? [])],
    activeNewsEvents: events.map((e) =>
      e.id === newsEventId ? { ...e, resolved: true, linkedMission: mission } : e
    ),
    markusBriefing: mission.markusBriefing,
  };
}
