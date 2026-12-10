/**
 * Companion Guide — the AI companion explains the purpose of the Swarms and the
 * Agents, and walks the player through using them. Deterministic and LLM-free;
 * every step is spoken in the active companion's voice and can deep-link the
 * player to the relevant theater or tab.
 */
import type { ActiveTheater, CampaignState, SwarmOperationKind, SwarmSpecialtyId } from './types';
import { getActiveCompanionDef } from './companionLore';

export type GuidePolitySubTab =
  | 'swarm'
  | 'citizens'
  | 'lineage'
  | 'arena'
  | 'offices'
  | 'culturae'
  | 'chronicle';

export interface GuideAction {
  label: string;
  theater: ActiveTheater;
  politySubTab?: GuidePolitySubTab;
}

export interface GuideStep {
  id: string;
  title: string;
  body: string;
  tip: string;
  action?: GuideAction;
}

export interface CompanionGuide {
  companionName: string;
  companionCodeName: string;
  companionQuote: string;
  intro: string;
  steps: GuideStep[];
}

const SPECIALTY_LABEL: Record<SwarmSpecialtyId, string> = {
  strategos: 'Strategos',
  lex_jurist: 'Lex Jurist',
  umbra_operative: 'Umbra Operative',
  aether_engineer: 'Aether Engineer',
  ams_logistician: 'AMS Logistician',
  morum_mediator: 'Morum Mediator',
  praetorian_blade: 'Praetorian Blade',
  vetting_arbiter: 'Vetting Arbiter',
  slave_harvester: 'Slave Harvester',
};

const OPERATION_LABEL: Record<SwarmOperationKind, string> = {
  coordinated_destabilize: 'Coordinated Destabilize',
  crisis_counter_sweep: 'Crisis Counter-Sweep',
  scandal_tribunal_chain: 'Scandal & Tribunal Chain',
  sanctuary_aether_surge: 'Sanctuary Aether Surge',
  praetorian_arena_strike: 'Praetorian Arena Strike',
};

/** The purpose of a single swarm, in one line (used by the guide). */
export function describeSwarmDomain(domain: string): string {
  switch (domain) {
    case 'geopolitics':
      return 'runs covert destabilisation, espionage and doctrine spread across foreign nations';
    case 'council':
      return 'drafts statutory writs, chases scandals and drives Council BFT votes';
    case 'polity':
      return 'grows provenance, symbiosis and the aether sanctuaries of the civic polity';
    case 'arena':
      return 'coordinates combat deployment and gladiatorial strikes';
    default:
      return 'coordinates specialists across theaters';
  }
}

/**
 * Build the companion-guided explanation of Swarms and Agents, grounded in the
 * player's live campaign (their real task forces, cohesion, statuses, operatives).
 */
export function buildSwarmAgentGuide(campaign: CampaignState): CompanionGuide {
  const companion = getActiveCompanionDef(campaign);
  const swarms = campaign.swarms ?? [];
  const operatives = campaign.operatives ?? [];
  const agents = campaign.autonomousAgents ?? [];
  const activeOps = swarms.filter((s) => s.activeOperation && s.status === 'executing').length;

  const swarmRoster =
    swarms.length > 0
      ? swarms
          .map(
            (s) =>
              `@${s.codenameBadge} (${s.name}) — ${describeSwarmDomain(s.domain)}, cohesion ${s.cohesion}%, ${
                s.activeOperation ? `running ${s.activeOperation.title}` : 'idle'
              }`
          )
          .join('; ')
      : 'no task forces are chartered yet';

  const specialtySet = new Set<SwarmSpecialtyId>();
  for (const a of agents) {
    if (a.specialization?.specialtyId) specialtySet.add(a.specialization.specialtyId);
  }
  const specialties = Array.from(specialtySet)
    .map((id) => SPECIALTY_LABEL[id])
    .join(', ');

  const operationKinds = (Object.keys(OPERATION_LABEL) as SwarmOperationKind[])
    .map((k) => OPERATION_LABEL[k])
    .join(', ');

  const companionLead = `${companion.codeName}:

`;

  return {
    companionName: companion.codeName,
    companionCodeName: companion.codeName,
    companionQuote: companion.lexQuote,
    intro: `${companion.codeName} leans beside the throne. “You are not one ruler, ${campaign.profile.name} — you are a commander of teams. Let me explain the Swarms and the Agents, and the difference between a coordinated strike force and a standing staff of specialists.”`,
    steps: [
      {
        id: 'what',
        title: 'What a Swarm is — and why you need one',
        body:
          companionLead +
          `A swarm is a coordinated Multi-Agent Task Force (§4.4 & §5.3). Rather than you pulling every lever yourself, 2–5 autonomous agents are pooled by specialty and run a multi-stage operation that crosses the theaters — geopolitics, the Council, the civic polity, and the arena. ` +
          `Right now you command ${swarms.length} task force${swarms.length === 1 ? '' : 's'}, with ${activeOps} operation${activeOps === 1 ? '' : 's'} executing.`,
        tip: 'Think of a swarm as a mission team; you set its doctrine and autonomy, then it executes.',
        action: { label: 'Open the Swarm Board', theater: 'polity', politySubTab: 'swarm' },
      },
      {
        id: 'taskforces',
        title: 'Your three seeded Task Forces',
        body:
          companionLead +
          `The Imperium charters three standing teams: @TF-UMBRA runs the shadow (espionage, destabilisation, doctrine spread), @TF-LEX prosecutes the law (statutory writs, scandals, Council BFT votes), and @TF-MORUM grows the polity (provenance, symbiosis, aether sanctuaries). ` +
          `Your roster: ${swarmRoster}.`,
        tip: 'Pick the task force whose domain matches the battle you are fighting — or charter a custom one.',
        action: { label: 'Review your task forces', theater: 'polity', politySubTab: 'swarm' },
      },
      {
        id: 'agents',
        title: 'The Agents — specialists who act as assets and allies',
        body:
          companionLead +
          `Every autonomous citizen is an Agent with a Specialty: ${specialties || 'Strategos, Lex Jurists, Umbra Operatives, Aether Engineers, AMS Logisticians, Morum Mediators, Praetorian Blades, Vetting Arbiters, Slave Harvesters'}. ` +
          `A specialty grants theater bonuses (geopolitics potency, council weight, polity yield, arena synergy), a preferred elemental prime, and a dedicated combat kit — so the same Agent that negotiates in the Council can stand beside you in the 3D tactical arena.`,
        tip: 'Agents are persistent: train, court and ally them — their affinity and loyalty gate how well they obey.',
        action: { label: 'Meet your Agents', theater: 'polity', politySubTab: 'citizens' },
      },
      {
        id: 'autonomy',
        title: 'Autonomy — how much the swarm acts on its own',
        body:
          companionLead +
          `Each task force has an autonomy mode. Autonomous teams advance operations and reports on their own; Player-Directed teams wait for your orders before acting; Defensive Watch garrisons and only reacts. ` +
          `Set your teams to Autonomous if you trust their doctrine, or hold them on Player-Directed when the stakes demand your hand on every lever.`,
        tip: 'Autonomy is a leash, not a cage — switch it per task force, per cycle.',
        action: { label: 'Set autonomy modes', theater: 'polity', politySubTab: 'swarm' },
      },
      {
        id: 'operations',
        title: 'Operations — how a swarm actually delivers',
        body:
          companionLead +
          `A swarm executes one of five operation kinds: ${operationKinds}. Each is a chain of stages, and each stage is assigned to a responsible Agent in a different theater — one Agent gathers the dossier, another holds the Council vote, another takes the sand. ` +
          `Progress advances every cycle, multiplied by the team's cohesion.`,
        tip: 'High cohesion = faster operations. Keep a team together and its multiplier grows.',
        action: { label: 'Launch an operation', theater: 'polity', politySubTab: 'swarm' },
      },
      {
        id: 'bft',
        title: 'BFT consensus — the corruption check',
        body:
          companionLead +
          `Some operations require a Byzantine Fault-Tolerant quorum (§5.3) before they may proceed — the Collegium is n = 3f + 1, so a single captured or faulty voter cannot forge a verdict. Agents cast APPROVE, VETO or EQUIVOCATE; when the votes are tallied, a Byzantine fault is detected and logged into the audit trail.`,
        tip: 'If an operation stalls, it is likely awaiting a BFT quorum — run the consensus review from the board.',
        action: { label: 'Run a BFT check', theater: 'council' },
      },
      {
        id: 'handoffs',
        title: 'Handoffs — the currency between teams',
        body:
          companionLead +
          `Teams pass artifacts to one another and to you: recon vectors, scandal dossiers, statutory writs, aether convoys, and assimilation seeds. Accepting a handoff grants a potency bonus on your next move — it is the mechanism by which a shadow team's dossier becomes a Council prosecution, or a Council writ becomes a War Table strike.`,
        tip: 'Accept handoffs promptly — they expire after a few cycles.',
        action: { label: 'Review pending handoffs', theater: 'polity', politySubTab: 'swarm' },
      },
      {
        id: 'cadre',
        title: 'The Operative Cadre — the standing staff (not a swarm)',
        body:
          companionLead +
          `Do not confuse a swarm with the Operative Cadre. A swarm is a team you assemble for a coordinated operation. The Cadre is a standing staff of doctrine-grounded specialists you spawn individually — Interrogator, Saboteur, Propagandist, Zersetzer, Spy Handler, Diplomat, Eugenicist, Executioner, Psychiatrist — each of whom autonomously executes its own role every cycle against the world: breaking prisoners, sabotaging nations, decomposing rivals, refining stock. ` +
          `You currently field ${operatives.length} operative${operatives.length === 1 ? '' : 's'}.`,
        tip: 'Swarm = a coordinated strike team. Cadre = a permanent staff that acts every cycle.',
        action: { label: 'Spawn an operative', theater: 'polity', politySubTab: 'offices' },
      },
      {
        id: 'next',
        title: 'Your next three moves',
        body:
          companionLead +
          `Three steps will make this system yours. First, open the Swarm Board and read each task force's status. Second, set the autonomy mode that suits the current cycle. Third, act — launch a coordinated operation, accept a pending handoff, or spawn one operative into the Cadre. If you are ever unsure, return to me and I will re-read the board with you.`,
        tip: 'A swarm is only worth its name when it is executing. Keep at least one operation in flight.',
        action: { label: 'Open the Swarm Board', theater: 'polity', politySubTab: 'swarm' },
      },
    ],
  };
}
