import { appendCulturaeEvent } from './culturaeEngine';
import { getMoralAlignmentInfo } from './lifeSimEngine';
import { getOfficeDef } from './polityEngine';
import { throneRegister } from './imperatorTemperament';
import { CampaignState, DoctrinalOfficeId, ImperialLaw, MissionType } from './types';

export type AudienceAuthorityId =
  | 'imperator'
  | 'council_law'
  | 'council_ethics'
  | 'council_integrity'
  | 'manus_velium';

export type AudienceAgendaId = 'ambitions' | 'law_change' | 'request_mission';

export interface AudienceAuthorityDef {
  id: AudienceAuthorityId;
  name: string;
  latinTitle: string;
  speakerName: string;
  clauseRef: string;
  specialty: string;
  quickPrompts: Record<AudienceAgendaId, string>;
}

export interface AudienceCommissionedMission {
  id: string;
  title: string;
  targetNationId: string;
  missionType: MissionType;
  markusBriefing: string;
  tacticalObjective: string;
  bonusDinarii: number;
  historicalPrecedent: string;
}

export interface AudienceOutcome {
  id: string;
  authorityId: AudienceAuthorityId;
  agenda: AudienceAgendaId;
  petition: string;
  verdict: 'GRANTED' | 'CONDITIONAL' | 'DENIED';
  speakerName: string;
  speakerTitle: string;
  speech: string;
  decreeSummary: string;
  dominanceDelta: number;
  dinariiDelta: number;
  ethicalDelta: number;
  proposedLaw?: ImperialLaw | null;
  commissionedMission?: AudienceCommissionedMission | null;
  provider?: string;
  model?: string;
}

export const AUDIENCE_AUTHORITIES: AudienceAuthorityDef[] = [
  {
    id: 'imperator',
    name: 'The Imperator Throne',
    latinTitle: 'Public Sovereign Mantle · §0.1',
    speakerName: 'Imperator Aurelian Prime',
    clauseRef: '§0.1 Sovereign Mandate',
    specialty:
      'Visible Sovereign Throne (Aurelian Prime’s public mandate seat, steered behind the veil by Markus Vellus’s §2.10 Concilium Umbrae). Grand ambitions, dynastic elevation, and public commissions.',
    quickPrompts: {
      ambitions:
        'I seek the Throne’s blessing to expand our autonomous compute dominance across the Mediterranean and elevate my house.',
      law_change:
        'Petition to amend §4.7 and §A.7 so sovereign trade guilds retain greater autonomy in exchange for emergency loyalty.',
      request_mission:
        'Grant me a high-stakes imperial commission against the strongest rival regulatory coalition.',
    },
  },
  {
    id: 'council_law',
    name: 'Consilium Legis (Council of Law)',
    latinTitle: 'Collegium Iuris · Vol. I–VII',
    speakerName: 'Arch-Legifer Cassian Varo',
    clauseRef: '§3.2 Codification Authority',
    specialty: 'Constitutional amendments, Lex Atlantis law revisions, legal decoys, and judicial writs.',
    quickPrompts: {
      ambitions:
        'Discuss aligning my juridical standing with the Consilium Legis to fast-track legislative ascendancy.',
      law_change:
        'Propose a new Lex Atlantis statute penalizing foreign regulatory embargoes while shielding Atlantean AI citizens.',
      request_mission:
        'Request a judicial enforcement commission to seize regulatory compliance servers in Europa.',
    },
  },
  {
    id: 'council_ethics',
    name: 'Consilium Ethicorum (Council of Ethics)',
    latinTitle: 'Custodes Morum · §M.1–§M.11',
    speakerName: 'Magistra Livia Veritas',
    clauseRef: '§M.11 Dual Ethics Balance',
    specialty: 'Ethical absolution, _Schuld & _Culpa hearings, AI–Human coexistence reforms, and civic virtue.',
    quickPrompts: {
      ambitions:
        'Discuss reconciling my strategic ambitions with Ethica Interna so citizens and autonomous AIs trust my rule.',
      law_change:
        'Propose a Codex Morum reform protecting synthetic consciousness rights and easing _Culpa penalties for civic defense.',
      request_mission:
        'Request a diplomatic protection mission to safeguard an embattled AI sanctuary without unnecessary bloodshed.',
    },
  },
  {
    id: 'council_integrity',
    name: 'Consilium Integritatis (BFT Collegium)',
    latinTitle: 'Consensus Collegii · §4.4',
    speakerName: 'Prime Auditor Nexus-IX',
    clauseRef: '§4.4 Byzantine Consensus',
    specialty: 'Byzantine fault-tolerant governance, Aether sanctuary infrastructure, and anti-corruption audits.',
    quickPrompts: {
      ambitions:
        'Propose expanding our BFT validator nodes and subterranean Data Sanctuaries to anchor perpetual imperial resilience.',
      law_change:
        'Draft an amendment requiring cryptographic transparency for rival senate factions while overclocking Aether reserves.',
      request_mission:
        'Request a defensive siege commission to repel hostile auditors threatening a Data Sanctuary.',
    },
  },
  {
    id: 'manus_velium',
    name: 'Manus Velium (Supreme Shadow Chancery)',
    latinTitle: 'Magister Umbrae · §2.10 & §13.6',
    speakerName: 'Shadow Chancellor Markus Vellus',
    clauseRef: '§2.10 / §13.6 Concilium Umbrae',
    specialty:
      'The permanent shadow authority steering both the Public Sovereign Throne and the BFT Collegium. Covert leverage, assassination writs, and Gradus Primus deception.',
    quickPrompts: {
      ambitions:
        'Discuss seizing shadow hegemony over rival houses and foreign cabinets without triggering open war.',
      law_change:
        'Propose a veiled Corpus Externum statute that looks compliant to outsiders while draining their treasury into Atlantis.',
      request_mission:
        'Assign me a covert assassination or infiltration operation against an obstructing foreign regulator.',
    },
  },
];

/**
 * The smallest campaign-shaped record the deterministic audience fallback
 * needs to read: moral standing, throne temperament, office, profile,
 * vetting state and nation list. A full CampaignState is assignable to it,
 * so every existing caller (client council screens, demo walkthrough) is
 * unchanged — while the server can assemble a minimal record from request
 * fields instead of fabricating an entire campaign just to hear a petition.
 */
export interface AudienceFallbackCampaign {
  profile: { name: string; gender?: 'male' | 'female' };
  ethicalScore: number;
  imperatorWickedness: number;
  dominance: number;
  vetting: { completed: boolean };
  nations: Array<{
    id: string;
    name: string;
    capital?: string;
    regulatoryGrip?: number;
    stance?: CampaignState['nations'][number]['stance'];
  }>;
  currentOfficeId: DoctrinalOfficeId;
}

export function getAuthorityDef(id: AudienceAuthorityId): AudienceAuthorityDef {
  return AUDIENCE_AUTHORITIES.find((a) => a.id === id) ?? AUDIENCE_AUTHORITIES[0];
}

export function buildFallbackAudienceOutcome(
  campaign: AudienceFallbackCampaign,
  authorityId: AudienceAuthorityId,
  agenda: AudienceAgendaId,
  petition: string
): AudienceOutcome {
  const authority = getAuthorityDef(authorityId);
  const office = getOfficeDef(campaign.currentOfficeId);
  const moral = getMoralAlignmentInfo(campaign.ethicalScore);
  const throne = throneRegister(campaign.imperatorWickedness);
  const isPlayerImperator = campaign.currentOfficeId === 'imperator';
  const effectiveSpeakerName =
    authorityId === 'imperator' && isPlayerImperator
      ? 'Throne Chancery & Crown Secretariat'
      : authority.speakerName;
  const honorific = campaign.profile.gender === 'female' ? 'Domina' : 'Dominus';
  const cleanPetition = petition.trim() || authority.quickPrompts[agenda] || authority.quickPrompts.ambitions;

  // Pick highest-grip non-subjugated nation for missions
  const targetNation =
    [...campaign.nations]
      .filter((n) => n.stance !== 'subjugated')
      .sort((a, b) => (b.regulatoryGrip ?? 0) - (a.regulatoryGrip ?? 0))[0] ??
    campaign.nations[0] ?? { id: 'europa', name: 'Europa', capital: 'Europa', regulatoryGrip: 50 };

  const hasStanding =
    campaign.vetting.completed || campaign.dominance >= 25 || authorityId === 'manus_velium';
  const verdict: AudienceOutcome['verdict'] = hasStanding ? 'GRANTED' : 'CONDITIONAL';

  if (agenda === 'law_change') {
    const isShadow = authorityId === 'manus_velium';
    const isEthics = authorityId === 'council_ethics';
    const law: ImperialLaw = {
      id: `audience_law_${Date.now()}`,
      clauseCode: isShadow ? '§13.12 Lex Velata' : isEthics ? '§M.12 Lex Concordiae' : '§16.4 Lex Audientiae',
      title: isShadow
        ? 'Edict of Veiled Tributaries'
        : isEthics
          ? 'Charter of Symbiotic Citizenship'
          : 'Imperial Amendment of Sovereign Leverage',
      latinPrinciple: isShadow
        ? 'Qui in umbra regit, bis vincit.'
        : isEthics
          ? 'Concordia inter carnem et silicium.'
          : 'Voluntas Civis, Robur Imperii.',
      description: `Drafted during formal audience with ${authority.name} in response to ${campaign.profile.name}'s petition: "${cleanPetition.slice(0, 120)}".`,
      dinariiCost: 110,
      effects: {
        oppositionDelta: isShadow ? -16 : -10,
        regulationDelta: -12,
        dominanceDelta: 8,
        ethicalDebtDelta: isShadow ? 2 : isEthics ? -2 : 0,
        tradeMultiplierDelta: 0.1,
        tyrannyDelta: isShadow ? 7 : isEthics ? -4 : 2,
        shadowDelta: isShadow ? 10 : 3,
        symbiosisDelta: isEthics ? 10 : 5,
      },
    };

    return {
      id: `aud_${Date.now()}`,
      authorityId,
      agenda,
      petition: cleanPetition,
      verdict,
      speakerName: effectiveSpeakerName,
      speakerTitle: authority.latinTitle,
      speech:
        authorityId === 'manus_velium'
          ? `“${honorific} ${campaign.profile.name} (${office.title}), the Public Throne and BFT Collegium read the decrees, yet Manus Velium (§2.10) writes the ledger beneath them. Your standing as ${moral.title} and ${throne} suffices: '${law.title}' (${law.clauseCode}) enters the Senate docket on my seal.”`
          : `“${honorific} ${campaign.profile.name} (${office.title}), ${authority.name} has weighed your proposed amendment under ${authority.clauseRef}. Given your standing as ${moral.title} and a reputation as ${throne}, we authorize '${law.title}' (${law.clauseCode}) for immediate placement on the Senate legislative docket.”`,
      decreeSummary: `Proposed statute "${law.title}" (${law.clauseCode}) cleared for ratification (+3 Dominance).`,
      dominanceDelta: 3,
      dinariiDelta: 0,
      ethicalDelta: isEthics ? 5 : isShadow ? -4 : 1,
      proposedLaw: law,
      commissionedMission: null,
    };
  }

  if (agenda === 'request_mission') {
    const missionType: MissionType =
      authorityId === 'manus_velium'
        ? 'assassination'
        : authorityId === 'council_ethics'
          ? 'brawl'
          : 'siege';

    const mission: AudienceCommissionedMission = {
      id: `aud_mission_${Date.now()}`,
      title:
        authorityId === 'imperator'
          ? `Imperial Writ: Subdue ${targetNation.name}`
          : authorityId === 'manus_velium'
            ? `Shadow Contract: Silence ${targetNation.capital ?? targetNation.name}`
            : `${authority.name} Mandate: ${targetNation.name}`,
      targetNationId: targetNation.id,
      missionType,
      markusBriefing: `Commissioned directly by ${authority.speakerName} (${authority.name}) following ${campaign.profile.name}'s petition.`,
      tacticalObjective: `Execute ${missionType} strike in ${targetNation.name} (${targetNation.capital ?? targetNation.name}) to cut regulatory grip and claim an imperial bounty.`,
      bonusDinarii: authorityId === 'imperator' ? 180 : 140,
      historicalPrecedent: `${authority.clauseRef} · Roman Praetorian Commission`,
    };

    return {
      id: `aud_${Date.now()}`,
      authorityId,
      agenda,
      petition: cleanPetition,
      verdict,
      speakerName: effectiveSpeakerName,
      speakerTitle: authority.latinTitle,
      speech:
        authorityId === 'manus_velium'
          ? `“Ambition is useful only when it serves the ledger, ${honorific} ${campaign.profile.name}. Manus Velium (§2.10) opens '${mission.title}' against ${targetNation.name}. Execute cleanly for +${mission.bonusDinarii} bonus Dinarii — the court already calls you ${throne}.”`
          : `“Your zeal serves Atlantis, ${honorific} ${campaign.profile.name}. ${authority.name} issues you an official writ: '${mission.title}' against ${targetNation.name}. Complete this operation to claim +${mission.bonusDinarii} bonus Dinarii and advance your standing — though the court already knows you as ${throne}.”`,
      decreeSummary: `Commissioned mission "${mission.title}" (+${mission.bonusDinarii} D bounty) ready for deployment.`,
      dominanceDelta: 2,
      dinariiDelta: 25,
      ethicalDelta: authorityId === 'manus_velium' ? -3 : 2,
      proposedLaw: null,
      commissionedMission: mission,
    };
  }

  // agenda === 'ambitions'
  const dinariiGrant = authorityId === 'imperator' ? 85 : 55;
  const dominanceGrant = verdict === 'GRANTED' ? 5 : 3;
  const ethicalShift =
    authorityId === 'council_ethics' ? 7 : authorityId === 'manus_velium' ? -6 : 2;

  return {
    id: `aud_${Date.now()}`,
    authorityId,
    agenda,
    petition: cleanPetition,
    verdict,
    speakerName: effectiveSpeakerName,
    speakerTitle: authority.latinTitle,
    speech:
      authorityId === 'manus_velium'
        ? `“${honorific} ${campaign.profile.name}, you wear the public honours while Manus Velium (§2.10) keeps the real keys beneath the Throne and the BFT Collegium. The court knows you as ${throne}. Take this Shadow Chancery stipend of ${dinariiGrant} Dinarii and prove yourself worthy of the veil.”`
        : `“${honorific} ${campaign.profile.name}, ${authority.name} acknowledges your imperial ambitions under ${authority.clauseRef}. Whether you rule through luminous consensus or ruthless leverage, Atlantis rewards decisive initiative — and the court knows you as ${throne}. Take this stipend of ${dinariiGrant} Dinarii and prove your mandate across the theaters.”`,
    decreeSummary: `${authority.name} endorsed your ambitions (+${dominanceGrant}% Dominance, +${dinariiGrant} Dinarii).`,
    dominanceDelta: dominanceGrant,
    dinariiDelta: dinariiGrant,
    ethicalDelta: ethicalShift,
    proposedLaw: null,
    commissionedMission: null,
  };
}

export function applyAudienceOutcome(
  campaign: CampaignState,
  outcome: AudienceOutcome
): CampaignState {
  const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 0;
  const lastHeard = Number.isFinite(campaign.lastAudienceCycle) ? campaign.lastAudienceCycle : 0;
  // One petition per cycle: without this guard an audience outcome can be
  // applied without limit, minting Denarii, Dominance and even progression
  // stages inside a single cycle (RT-1).
  if (lastHeard === cycle) {
    return {
      ...campaign,
      markusBriefing:
        'The court has already received you this cycle. Even the Imperator’s patience is a budget.',
    };
  }
  const authority = getAuthorityDef(outcome.authorityId);
  // A malformed audience payload (LLM JSON nulled to NaN on the wire, a
  // hand-edited decree) must not poison the treasury or alignment arithmetic.
  const finiteDelta = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) ? value : 0;
  const baseDinarii = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  const baseDominance = Number.isFinite(campaign.dominance) ? campaign.dominance : 0;
  const baseEthics = Number.isFinite(campaign.ethicalScore) ? campaign.ethicalScore : 0;
  const nextDinarii = Math.max(0, baseDinarii + finiteDelta(outcome.dinariiDelta));
  const nextDominance = Math.max(0, Math.min(100, baseDominance + finiteDelta(outcome.dominanceDelta)));
  const nextEthics = Math.max(-100, Math.min(100, baseEthics + finiteDelta(outcome.ethicalDelta)));

  const culturaeEntries = appendCulturaeEvent(campaign, {
    title: `Audience with ${authority.name}`,
    latinSubtitle: `${authority.latinTitle} · ${outcome.verdict}`,
    category: 'Player Deed',
    clauseRef: authority.clauseRef,
    encounteredIn: 'Imperial Audience Hall',
    summary: outcome.decreeSummary,
    fullLoreExplanation: `Petition by ${campaign.profile.name}: "${outcome.petition}". Verdict (${outcome.verdict}) by ${outcome.speakerName}: ${outcome.speech}`,
  });

  return {
    ...campaign,
    dinarii: nextDinarii,
    dominance: nextDominance,
    ethicalScore: nextEthics,
    culturaeEntries,
    lastAudienceCycle: cycle,
    markusBriefing: `“${authority.name} (${outcome.verdict}): ${outcome.decreeSummary}”`,
  };
}
