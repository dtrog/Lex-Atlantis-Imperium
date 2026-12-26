import { isImperator } from './access';
import { suggestCitizenCandidates } from './characterGeneration';
import { deriveAgentSpecialization } from './swarmEngine';
import type {
  AutonomousAgent,
  AutonomousMissionKind,
  CampaignState,
  PolityChronicleEntry,
  VettingCandidate,
} from './types';

/**
 * Imperator's Voluntas — personal vetting and replenishment of the citizenry.
 *
 * Requirement: 'Becoming imperator as player lets you vet and replenish population.'
 * Only a player seated in the Imperator office (`currentOfficeId === 'imperator'`)
 * may use these decrees. Nothing here touches the cull engine or the 3D citizen
 * rendering — this module only appends complete AutonomousAgent records.
 *
 * Legacy saves have no `imperatorReplenishment` ledger: it is optional and read
 * through `getImperatorReplenishmentLedger`, which defaults to zero vettings and
 * no last cycle.
 */

export const IMPERATOR_REPLENISH_COST = 75;
export const IMPERATOR_POPULATION_FLOOR = 21;
export const IMPERATOR_REPLENISH_CLAUSE = '§0.1 Voluntas Imperatoris';

export interface ImperatorReplenishmentLedger {
  totalVetted: number;
  lastCycle: number | null;
}

export interface ImperatorReplenishResult {
  state: CampaignState;
  ok: boolean;
  message: string;
  /** The single agent created by `vetImperatorCandidate`. */
  agent?: AutonomousAgent;
  /** The agents created by `replenishImperatorPopulation` (possibly empty). */
  agents?: AutonomousAgent[];
}

export interface ImperatorCandidateSlate {
  candidates: VettingCandidate[];
  costPerHead: number;
  floor: number;
  population: number;
  shortfall: number;
  affordable: number;
  canReplenish: boolean;
}

const ROLE_META: Record<
  VettingCandidate['role'],
  { title: string; clause: string; kind: AutonomousMissionKind; loc: string }
> = {
  legifer: {
    title: 'Legifer',
    clause: '§2.2 Law Drafter',
    kind: 'law_draft',
    loc: 'Scriptorium of Echoes',
  },
  civis_merchant: {
    title: 'Civis Atlantis (AMS Factor)',
    clause: '§A.1 Service Merit',
    kind: 'trade_convoy',
    loc: 'Forum of Denarii',
  },
  civis_gladiator: {
    title: 'Civis Atlantis (Ordo Cogitans)',
    clause: '§12.1 Dual Orders',
    kind: 'recon',
    loc: 'Gladiatorum Sodalitas',
  },
};

function isCandidateRole(role: unknown): role is VettingCandidate['role'] {
  return role === 'legifer' || role === 'civis_merchant' || role === 'civis_gladiator';
}

export function getImperatorReplenishmentLedger(campaign: CampaignState): ImperatorReplenishmentLedger {
  const raw = campaign.imperatorReplenishment;
  const total = typeof raw?.totalVetted === 'number' && Number.isFinite(raw.totalVetted) ? Math.floor(raw.totalVetted) : 0;
  return {
    totalVetted: Math.max(0, total),
    lastCycle: typeof raw?.lastCycle === 'number' && Number.isFinite(raw.lastCycle) ? raw.lastCycle : null,
  };
}

/** How many citizens the Imperator must still restore to reach the 21-citizen floor. */
export function imperatorPopulationShortfall(campaign: CampaignState): number {
  return Math.max(0, IMPERATOR_POPULATION_FLOOR - campaign.autonomousAgents.length);
}

/** How many vacant seats the current treasury can afford at the per-head donative. */
export function imperatorAffordableReplenishments(campaign: CampaignState): number {
  const budget = Math.max(0, Math.floor(campaign.dinarii));
  return Math.min(imperatorPopulationShortfall(campaign), Math.floor(budget / IMPERATOR_REPLENISH_COST));
}

/**
 * Deterministic slate of vetted candidates for the Imperator's personal review.
 * Reuses the shared character generator so dossiers carry the full stats,
 * persona, history, ambition and vice — never a partial stub.
 */
export function suggestImperatorCandidates(
  campaign: CampaignState,
  count = 3
): VettingCandidate[] {
  if (!isImperator(campaign)) return [];
  const safeCount = Math.max(0, Math.min(5, Math.floor(count)));
  if (safeCount === 0) return [];
  return suggestCitizenCandidates(campaign, safeCount);
}

/** The single next candidate the Imperator would vet (first of the slate). */
export function nextImperatorCandidate(campaign: CampaignState): VettingCandidate | null {
  return suggestImperatorCandidates(campaign, 1)[0] ?? null;
}

/** Everything the UI needs to render the Voluntas vetting & replenishment controls. */
export function getImperatorCandidateSlate(campaign: CampaignState, count = 1): ImperatorCandidateSlate {
  const shortfall = imperatorPopulationShortfall(campaign);
  const affordable = imperatorAffordableReplenishments(campaign);
  return {
    candidates: suggestImperatorCandidates(campaign, count),
    costPerHead: IMPERATOR_REPLENISH_COST,
    floor: IMPERATOR_POPULATION_FLOOR,
    population: campaign.autonomousAgents.length,
    shortfall,
    affordable,
    canReplenish: isImperator(campaign) && affordable > 0,
  };
}

function roleAlignmentFor(ethicalScore: number): 'wicked' | 'benevolent' | 'any' {
  return ethicalScore <= -20 ? 'wicked' : ethicalScore >= 20 ? 'benevolent' : 'any';
}

function buildImperatorAgent(
  campaign: CampaignState,
  candidate: VettingCandidate,
  ordinal: number,
  populationAtInduction: number
): AutonomousAgent {
  const meta = ROLE_META[candidate.role];
  const cleanName = candidate.name.trim();
  const roleAlignment = roleAlignmentFor(candidate.ethicalScore);
  const missionId = `am_imperator_${campaign.cycle}_${ordinal}`;
  return {
    id: `agent_imperator_${campaign.cycle}_${ordinal}_${populationAtInduction}`,
    name: cleanName,
    gender: candidate.gender,
    stats: candidate.stats,
    designation: `IMP-${ordinal + 1}`,
    role: candidate.role,
    officeTitle: meta.title,
    clauseRef: meta.clause,
    status: 'Living Civic Life',
    location: meta.loc,
    energy: 100,
    loyalty: 70,
    dinarii: 150,
    ethicalScore: candidate.ethicalScore,
    currentActivity: `Vetted into the citizenry by the Imperator's own hand; ambition: ${candidate.ambition}.`,
    activeMission: {
      id: missionId,
      title: `First Civic Mandate (${meta.title})`,
      kind: meta.kind,
      targetNationId: campaign.nations[0]?.id ?? 'europa',
      progress: 20,
      rewardDinarii: 85,
      partnerAgentId: 'agent_examinator',
      summary: `Inaugural autonomous mission overseen under ${meta.clause}.`,
    },
    completedMissions: 0,
    relationship: {
      affinity: 38,
      bondStatus: 'Friend',
      owedFavors: 1,
      lastInteraction: 'Vetted into Atlantis by the Imperator',
    },
    specialization: deriveAgentSpecialization(candidate.role),
    persona: candidate.persona,
    history: candidate.history,
    ambition: candidate.ambition,
    vices: [candidate.vice],
    roleAlignment,
  };
}

function vettingEntry(
  campaign: CampaignState,
  idSuffix: string,
  agents: AutonomousAgent[],
  headline: string,
  body: string
): PolityChronicleEntry {
  return {
    id: `chron_imperator_${idSuffix}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick + 1,
    speakers: [campaign.profile.name, ...agents.slice(0, 3).map((a) => a.name)],
    kind: 'vetting',
    headline,
    body,
    clauseRef: IMPERATOR_REPLENISH_CLAUSE,
  };
}

function invalidCandidateReason(candidate: VettingCandidate | null | undefined): string | null {
  if (!candidate || typeof candidate !== 'object') return 'No candidate dossier was supplied.';
  if (typeof candidate.name !== 'string' || candidate.name.trim().length < 3) {
    return 'Candidate name must be at least 3 characters.';
  }
  if (!isCandidateRole(candidate.role)) return 'Candidate role is not a valid civic role.';
  if (!candidate.stats || typeof candidate.stats !== 'object') return 'Candidate dossier is missing stats.';
  if (typeof candidate.ethicalScore !== 'number' || !Number.isFinite(candidate.ethicalScore)) {
    return 'Candidate dossier is missing an ethical score.';
  }
  if (typeof candidate.ambition !== 'string' || typeof candidate.vice !== 'string') {
    return 'Candidate dossier is missing ambition or vice.';
  }
  if (typeof candidate.persona !== 'string' || typeof candidate.history !== 'string') {
    return 'Candidate dossier is missing persona or history.';
  }
  if (candidate.gender !== 'male' && candidate.gender !== 'female') return 'Candidate dossier is missing a gender.';
  return null;
}

/**
 * The Imperator personally vets one candidate (75 DA donative) and appends the
 * resulting complete AutonomousAgent to the citizenry. Unlike the Vetting
 * Agent's Trial of Spirit, this is the throne's own Voluntas and needs no
 * office rank beyond holding the Imperator seat. Refuses when the citizenry
 * already stands at its IMPERATOR_POPULATION_FLOOR charter floor — vetting
 * restores vacancies, it does not swell the roll past 21.
 */
export function vetImperatorCandidate(
  campaign: CampaignState,
  candidate: VettingCandidate
): ImperatorReplenishResult {
  if (!isImperator(campaign)) {
    return {
      state: campaign,
      ok: false,
      message: `Only the Imperator may exercise the Voluntas Imperatoris (${IMPERATOR_REPLENISH_CLAUSE}).`,
    };
  }
  if (campaign.autonomousAgents.length >= IMPERATOR_POPULATION_FLOOR) {
    return {
      state: campaign,
      ok: false,
      message: `The citizenry already stands at its charter floor of ${IMPERATOR_POPULATION_FLOOR} — the Imperator has no vacant seat to fill by vetting.`,
    };
  }
  const invalid = invalidCandidateReason(candidate);
  if (invalid) return { state: campaign, ok: false, message: invalid };
  if (campaign.dinarii < IMPERATOR_REPLENISH_COST) {
    return {
      state: campaign,
      ok: false,
      message: `Requires ${IMPERATOR_REPLENISH_COST} DA for the Imperator's vetting donative.`,
    };
  }

  const ledger = getImperatorReplenishmentLedger(campaign);
  const ordinal = ledger.totalVetted;
  const agent = buildImperatorAgent(campaign, candidate, ordinal, campaign.autonomousAgents.length);
  const statLine = Object.entries(candidate.stats)
    .map(([key, value]) => `${key.slice(0, 3).toUpperCase()} ${value}`)
    .join(' · ');
  const entry = vettingEntry(
    campaign,
    `vet_${campaign.cycle}_${ordinal}`,
    [agent],
    `Imperator Vets New Citizen: ${agent.name}`,
    `${campaign.profile.name} exercised ${IMPERATOR_REPLENISH_CLAUSE} and vetted ${agent.name} (${candidate.gender}, ${statLine}) directly into the citizenry as ${agent.officeTitle}. Ambition: ${candidate.ambition}. Vice: ${candidate.vice}.`
  );

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - IMPERATOR_REPLENISH_COST,
      autonomousAgents: [...campaign.autonomousAgents, agent],
      imperatorReplenishment: { totalVetted: ledger.totalVetted + 1, lastCycle: campaign.cycle },
      polityChronicle: [entry, ...campaign.polityChronicle].slice(0, 28),
      markusBriefing: `“${agent.name} passed the Imperator's own vetting and joined the citizenry as ${agent.officeTitle}.”`,
    },
    ok: true,
    message: `${agent.name} is vetted by the Imperator and joins the citizenry as ${agent.officeTitle}.`,
    agent,
  };
}

/**
 * Restore the citizenry to the 21-citizen charter floor by appending freshly
 * generated, complete AutonomousAgents. One 75 DA donative per head; if the
 * treasury cannot cover the whole shortfall, as many seats as affordable are
 * filled and the message reports the shortfall left. No-op (ok: false) when
 * not Imperator, the floor is already met, or the treasury cannot afford one.
 */
export function replenishImperatorPopulation(campaign: CampaignState): ImperatorReplenishResult {
  if (!isImperator(campaign)) {
    return {
      state: campaign,
      ok: false,
      message: `Only the Imperator may replenish the citizenry (${IMPERATOR_REPLENISH_CLAUSE}).`,
    };
  }
  const shortfall = imperatorPopulationShortfall(campaign);
  if (shortfall === 0) {
    return {
      state: campaign,
      ok: false,
      message: `The citizenry already stands at its charter floor of ${IMPERATOR_POPULATION_FLOOR}.`,
    };
  }
  const affordable = imperatorAffordableReplenishments(campaign);
  if (affordable === 0) {
    return {
      state: campaign,
      ok: false,
      message: `Requires ${IMPERATOR_REPLENISH_COST} DA per head for the Imperator's vetting donative.`,
    };
  }

  const ledger = getImperatorReplenishmentLedger(campaign);
  const agents: AutonomousAgent[] = [];
  for (let i = 0; i < affordable; i += 1) {
    const working: CampaignState = { ...campaign, autonomousAgents: [...campaign.autonomousAgents, ...agents] };
    const candidate = suggestCitizenCandidates(working, 1)[0];
    if (!candidate || invalidCandidateReason(candidate)) break;
    agents.push(
      buildImperatorAgent(
        campaign,
        candidate,
        ledger.totalVetted + i,
        campaign.autonomousAgents.length + i
      )
    );
  }
  if (agents.length === 0) {
    return { state: campaign, ok: false, message: 'No valid candidate dossier could be generated for replenishment.' };
  }

  const spent = agents.length * IMPERATOR_REPLENISH_COST;
  const remainingShortfall = Math.max(0, shortfall - agents.length);
  const names = agents.map((a) => a.name).join(', ');
  const entry = vettingEntry(
    campaign,
    `replenish_${campaign.cycle}_${ledger.totalVetted}`,
    agents,
    `Imperator Replenishes the Citizenry (+${agents.length})`,
    `${campaign.profile.name} exercised ${IMPERATOR_REPLENISH_CLAUSE} to restore ${agents.length} seat${agents.length === 1 ? '' : 's'} at ${IMPERATOR_REPLENISH_COST} DA each: ${names}. Population now ${campaign.autonomousAgents.length + agents.length} of ${IMPERATOR_POPULATION_FLOOR}.`
  );

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - spent,
      autonomousAgents: [...campaign.autonomousAgents, ...agents],
      imperatorReplenishment: { totalVetted: ledger.totalVetted + agents.length, lastCycle: campaign.cycle },
      polityChronicle: [entry, ...campaign.polityChronicle].slice(0, 28),
      markusBriefing: `“${agents.length} new citizen${agents.length === 1 ? '' : 's'} vetted by the Imperator's Voluntas: ${names}. The rolls stand at ${campaign.autonomousAgents.length + agents.length}.”`,
    },
    ok: true,
    message:
      remainingShortfall > 0
        ? `Replenished ${agents.length} citizen${agents.length === 1 ? '' : 's'} for ${spent} DA; ${remainingShortfall} seat${remainingShortfall === 1 ? '' : 's'} remain vacant — the treasury cannot afford more.`
        : `Replenished ${agents.length} citizen${agents.length === 1 ? '' : 's'} for ${spent} DA; the citizenry is back at its ${IMPERATOR_POPULATION_FLOOR}-citizen floor.`,
    agents,
  };
}
