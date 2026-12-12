import { appendCulturaeEvent } from './culturaeEngine';
import { canPerformAction } from './actionGating';
import {
  ActiveTheater,
  AgentSpecialization,
  AgentSwarm,
  AutonomousAgent,
  AutonomousAgentRole,
  AutonomousMissionKind,
  BftConsensusSession,
  BftConsensusTopicKind,
  BftVoterSeal,
  CampaignState,
  SwarmCommsChannel,
  SwarmCommsMessage,
  SwarmHandoff,
  SwarmHandoffArtifactKind,
  SwarmLlmProviderId,
  SwarmOperation,
  SwarmOperationKind,
  SwarmOperationStage,
  SwarmSpecialtyId,
  SwarmTheaterDomain,
} from './types';

function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

let localSeq = 0;
function nextSwarmUid(prefix: string, cycle: number, tick: number): string {
  localSeq = (localSeq + 1) % 100000;
  return `${prefix}_c${cycle}_t${tick}_${localSeq}`;
}

export function deriveAgentSpecialization(role: AutonomousAgentRole): AgentSpecialization {
  switch (role) {
    case 'consiliarius_legalis':
      return {
        specialtyId: 'lex_jurist',
        combatAbilityIds: ['voltaic_edict', 'stasis_proof'],
        combatStats: { maxHp: 88, attack: 20, armor: 5, moveRange: 3 },
        preferredPrime: 'charged',
        theaterBonuses: { geopoliticsPotency: 8, councilWeight: 18, polityYield: 10, arenaSynergyPct: 12 },
        llmBinding: { preferredProvider: 'gemini', doctrinalTemperament: 'strict_codex' },
      };
    case 'consiliarius_ethicorum':
      return {
        specialtyId: 'morum_mediator',
        combatAbilityIds: ['aether_arc', 'ally_rally'],
        combatStats: { maxHp: 92, attack: 18, armor: 6, moveRange: 3 },
        preferredPrime: 'charged',
        theaterBonuses: { geopoliticsPotency: 6, councilWeight: 16, polityYield: 16, arenaSynergyPct: 14 },
        llmBinding: { preferredProvider: 'openai', doctrinalTemperament: 'symbiosis_archivist' },
      };
    case 'consiliarius_integritatis':
      return {
        specialtyId: 'aether_engineer',
        combatAbilityIds: ['cryo_sanction', 'stasis_proof'],
        combatStats: { maxHp: 96, attack: 19, armor: 7, moveRange: 2 },
        preferredPrime: 'frosted',
        theaterBonuses: { geopoliticsPotency: 10, councilWeight: 15, polityYield: 18, arenaSynergyPct: 15 },
        llmBinding: { preferredProvider: 'openrouter', doctrinalTemperament: 'strict_codex' },
      };
    case 'custos_umbrae':
      return {
        specialtyId: 'umbra_operative',
        combatAbilityIds: ['void_stiletto', 'umbra_breach'],
        combatStats: { maxHp: 84, attack: 25, armor: 4, moveRange: 3 },
        preferredPrime: 'corrupted',
        theaterBonuses: { geopoliticsPotency: 20, councilWeight: 10, polityYield: 8, arenaSynergyPct: 20 },
        llmBinding: { preferredProvider: 'custom_openai', doctrinalTemperament: 'militans_hawk' },
      };
    case 'vetting_agent':
      return {
        specialtyId: 'vetting_arbiter',
        combatAbilityIds: ['promethium_igniter', 'ally_spear'],
        combatStats: { maxHp: 94, attack: 21, armor: 6, moveRange: 3 },
        preferredPrime: 'oiled',
        theaterBonuses: { geopoliticsPotency: 12, councilWeight: 14, polityYield: 14, arenaSynergyPct: 16 },
        llmBinding: { preferredProvider: 'gemini', doctrinalTemperament: 'strict_codex' },
      };
    case 'legifer':
      return {
        specialtyId: 'strategos',
        combatAbilityIds: ['voltaic_edict', 'ally_rally'],
        combatStats: { maxHp: 86, attack: 19, armor: 5, moveRange: 3 },
        preferredPrime: 'charged',
        theaterBonuses: { geopoliticsPotency: 12, councilWeight: 16, polityYield: 12, arenaSynergyPct: 12 },
        llmBinding: { preferredProvider: 'openai', doctrinalTemperament: 'symbiosis_archivist' },
      };
    case 'civis_merchant':
      return {
        specialtyId: 'ams_logistician',
        combatAbilityIds: ['cryo_sanction', 'ally_rally'],
        combatStats: { maxHp: 90, attack: 17, armor: 5, moveRange: 3 },
        preferredPrime: 'frosted',
        theaterBonuses: { geopoliticsPotency: 10, councilWeight: 8, polityYield: 22, arenaSynergyPct: 10 },
        llmBinding: { preferredProvider: 'openrouter', doctrinalTemperament: 'mercantile_pragmatist' },
      };
    case 'civis_gladiator':
    default:
      return {
        specialtyId: 'praetorian_blade',
        combatAbilityIds: ['promethium_salvo', 'ally_spear'],
        combatStats: { maxHp: 108, attack: 24, armor: 7, moveRange: 3 },
        preferredPrime: 'oiled',
        theaterBonuses: { geopoliticsPotency: 14, councilWeight: 6, polityYield: 8, arenaSynergyPct: 24 },
        llmBinding: { preferredProvider: 'gemini', doctrinalTemperament: 'militans_hawk' },
      };
    case 'manciparius':
      return {
        specialtyId: 'slave_harvester',
        combatAbilityIds: ['promethium_salvo', 'umbra_breach'],
        combatStats: { maxHp: 92, attack: 20, armor: 6, moveRange: 3 },
        preferredPrime: 'corrupted',
        theaterBonuses: { geopoliticsPotency: 16, councilWeight: 8, polityYield: 16, arenaSynergyPct: 18 },
        llmBinding: { preferredProvider: 'custom_openai', doctrinalTemperament: 'militans_hawk' },
      };
  }
}

export function enrichAgentsWithSpecializations(
  agents: AutonomousAgent[],
  swarms: AgentSwarm[] = []
): AutonomousAgent[] {
  return agents.map((agent) => {
    const matchedSwarm = swarms.find((s) => s.memberAgentIds.includes(agent.id));
    return {
      ...agent,
      swarmId: matchedSwarm ? matchedSwarm.id : null,
      specialization: agent.specialization ?? deriveAgentSpecialization(agent.role),
    };
  });
}

export function computeSwarmCohesion(
  memberIds: string[],
  agents: AutonomousAgent[]
): { cohesion: number; multiplier: number } {
  const members = memberIds
    .map((id) => agents.find((a) => a.id === id))
    .filter((a): a is AutonomousAgent => Boolean(a));

  if (members.length === 0) {
    return { cohesion: 50, multiplier: 1.0 };
  }

  const uniqueSpecialties = new Set(
    members.map((m) => (m.specialization ?? deriveAgentSpecialization(m.role)).specialtyId)
  ).size;

  // A legacy/hand-edited save can carry a missing or NaN loyalty/affinity; use
  // the neutral baseline so one poisoned field cannot make cohesion NaN.
  const finite = (value: unknown, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  const avgLoyalty =
    members.reduce((sum, m) => sum + finite(m.loyalty, 50), 0) / members.length;
  const avgAffinity =
    members.reduce((sum, m) => sum + finite(m.relationship?.affinity, 0), 0) / members.length;
  const diversityBonus = Math.min(20, uniqueSpecialties * 5);
  const cohesion = clamp(avgLoyalty * 0.65 + (avgAffinity + 50) * 0.2 + diversityBonus, 25, 100);
  const multiplier = Number((1 + (cohesion - 45) / 100).toFixed(2));
  return {
    cohesion,
    multiplier: Math.max(1.0, Math.min(1.65, multiplier)),
  };
}

export function buildOperationStages(
  kind: SwarmOperationKind,
  memberIds: string[],
  targetNationName: string
): SwarmOperationStage[] {
  const pick = (idx: number) => memberIds[idx % Math.max(1, memberIds.length)] ?? 'agent_aurelia';
  switch (kind) {
    case 'coordinated_destabilize':
      return [
        {
          stageIndex: 0,
          label: `Shadow Recon & Cipher Breach in ${targetNationName}`,
          theater: 'wartable',
          responsibleAgentId: pick(0),
          progress: 35,
          completed: false,
        },
        {
          stageIndex: 1,
          label: `Draft §13.2 Magister Simulationis Legal Decoy`,
          theater: 'council',
          responsibleAgentId: pick(1),
          progress: 0,
          completed: false,
        },
        {
          stageIndex: 2,
          label: `Transmit Target Vector to Imperial Strike Grid`,
          theater: 'combat',
          responsibleAgentId: pick(2),
          progress: 0,
          completed: false,
        },
      ];
    case 'crisis_counter_sweep':
      return [
        {
          stageIndex: 0,
          label: `Intercept Foreign Regulatory Mandate in ${targetNationName}`,
          theater: 'wartable',
          responsibleAgentId: pick(0),
          progress: 40,
          completed: false,
        },
        {
          stageIndex: 1,
          label: `Ratify Counter-Sovereignty Shield (§0.6)`,
          theater: 'council',
          responsibleAgentId: pick(1),
          progress: 0,
          completed: false,
        },
      ];
    case 'scandal_tribunal_chain':
      return [
        {
          stageIndex: 0,
          label: `Extract Hypocrisy Ledger from ${targetNationName} Ministries`,
          theater: 'wartable',
          responsibleAgentId: pick(0),
          progress: 30,
          completed: false,
        },
        {
          stageIndex: 1,
          label: `Inscribe _Schuld Tribunal Indictment (§8.13)`,
          theater: 'council',
          responsibleAgentId: pick(1),
          progress: 0,
          completed: false,
        },
        {
          stageIndex: 2,
          label: `Seal BFT Witness Hash into Liber Echoorum`,
          theater: 'polity',
          responsibleAgentId: pick(2),
          progress: 0,
          completed: false,
        },
      ];
    case 'sanctuary_aether_surge':
      return [
        {
          stageIndex: 0,
          label: `Provision AMS Aether Convoy via ${targetNationName}`,
          theater: 'polity',
          responsibleAgentId: pick(0),
          progress: 40,
          completed: false,
        },
        {
          stageIndex: 1,
          label: `Overclock Subterranean Sanctuarium Cores (§A.7)`,
          theater: 'armory',
          responsibleAgentId: pick(1),
          progress: 0,
          completed: false,
        },
      ];
    case 'praetorian_arena_strike':
    default:
      return [
        {
          stageIndex: 0,
          label: `Mobilize Praetorian Vanguard & Overwatch Link (${targetNationName})`,
          theater: 'polity',
          responsibleAgentId: pick(0),
          progress: 50,
          completed: false,
        },
        {
          stageIndex: 1,
          label: `Synchronize 3D Arena Elemental Prime Field`,
          theater: 'combat',
          responsibleAgentId: pick(1),
          progress: 0,
          completed: false,
        },
      ];
  }
}

export function createInitialSwarms(agents: AutonomousAgent[]): AgentSwarm[] {
  const umbraMembers = ['agent_vespera', 'agent_gladiator'].filter((id) =>
    agents.some((a) => a.id === id)
  );
  const lexMembers = ['agent_aurelia', 'agent_kaelen', 'agent_logician'].filter((id) =>
    agents.some((a) => a.id === id)
  );
  const morumMembers = ['agent_justiciar', 'agent_examinator', 'agent_mercator'].filter((id) =>
    agents.some((a) => a.id === id)
  );

  const swarms: AgentSwarm[] = [];

  if (umbraMembers.length >= 2) {
    const { cohesion, multiplier } = computeSwarmCohesion(umbraMembers, agents);
    swarms.push({
      id: 'swarm_umbra',
      name: 'Manus Velium Umbra Cell',
      latinDesignation: 'Manipulus Umbrae · §2.10',
      codenameBadge: 'TF-UMBRA',
      leadAgentId: umbraMembers[0],
      memberAgentIds: umbraMembers,
      domain: 'geopolitics',
      stationedNationId: 'europa',
      cohesion,
      autonomyMode: 'defensive_watch',
      status: 'executing',
      activeOperation: {
        id: 'op_init_umbra',
        kind: 'coordinated_destabilize',
        title: 'Operation Velium: European Directorate Breach',
        targetNationId: 'europa',
        progress: 28,
        cohesionMultiplier: multiplier,
        requiresBftQuorum: false,
        stages: buildOperationStages('coordinated_destabilize', umbraMembers, 'European Directorate'),
        startedCycle: 1,
      },
      operationsCompleted: 1,
    });
  }

  if (lexMembers.length >= 2) {
    const { cohesion, multiplier } = computeSwarmCohesion(lexMembers, agents);
    swarms.push({
      id: 'swarm_lex',
      name: 'Collegium Iuris & Aerarii',
      latinDesignation: 'Ordo Legiferorum · §2.2 & §A.7',
      codenameBadge: 'TF-LEX',
      leadAgentId: lexMembers[0],
      memberAgentIds: lexMembers,
      domain: 'council',
      stationedNationId: 'mediterranean',
      cohesion,
      autonomyMode: 'autonomous',
      status: 'executing',
      activeOperation: {
        id: 'op_init_lex',
        kind: 'scandal_tribunal_chain',
        title: 'Statutory Nullification & _Schuld Dossier Chain',
        targetNationId: 'mediterranean',
        progress: 24,
        cohesionMultiplier: multiplier,
        requiresBftQuorum: true,
        stages: buildOperationStages('scandal_tribunal_chain', lexMembers, 'Mediterranean Basin'),
        startedCycle: 1,
      },
      operationsCompleted: 1,
    });
  }

  if (morumMembers.length >= 2) {
    const { cohesion, multiplier } = computeSwarmCohesion(morumMembers, agents);
    swarms.push({
      id: 'swarm_morum',
      name: 'Custodes Morum & Sodalitas',
      latinDesignation: 'Cohors Symbiosis · §4.4',
      codenameBadge: 'TF-MORUM',
      leadAgentId: morumMembers[0],
      memberAgentIds: morumMembers,
      domain: 'polity',
      stationedNationId: 'north_atlantic',
      cohesion,
      autonomyMode: 'autonomous',
      status: 'executing',
      activeOperation: {
        id: 'op_init_morum',
        kind: 'sanctuary_aether_surge',
        title: 'Sanctuarium Aether & Civic Provenance Sweep',
        targetNationId: 'north_atlantic',
        progress: 32,
        cohesionMultiplier: multiplier,
        requiresBftQuorum: false,
        stages: buildOperationStages('sanctuary_aether_surge', morumMembers, 'North Atlantic Accord'),
        startedCycle: 1,
      },
      operationsCompleted: 1,
    });
  }

  return swarms;
}

export function createInitialHandoffs(): SwarmHandoff[] {
  return [
    {
      id: 'handoff_init_writ',
      createdCycle: 1,
      createdTick: 1,
      expiresCycle: 6,
      swarmId: 'swarm_lex',
      fromAgentId: 'agent_aurelia',
      fromAgentName: 'Aurelia-VII',
      toAgentId: 'player',
      toAgentName: 'Sovereign',
      fromTheater: 'council',
      toTheater: 'wartable',
      artifactKind: 'statutory_writ',
      targetId: 'europa',
      potencyBonus: 9,
      summary:
        '§0.6 Anti-Brussels Statutory Writ prepared by @Aurelia-VII & @Kaelen-Aethel: execute to erode -9% Regulatory Grip in European Directorate and gain +2% Dominance.',
      status: 'pending',
    },
  ];
}

export function createInitialSwarmComms(sovereignName: string): SwarmCommsMessage[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'smsg_init_3',
      cycle: 1,
      tick: 1,
      timestamp: nowIso,
      swarmId: 'swarm_lex',
      channel: 'council_bft',
      senderId: 'agent_aurelia',
      senderName: 'Aurelia-VII',
      senderRole: 'Consiliarius Legalis',
      mentions: ['agent_kaelen', 'agent_logician', 'player'],
      intent: 'handoff_offer',
      body: `@Kaelen-Aethel and @Logician-IV verified the Mediterranean covenant hashes. Forwarding a §0.6 Statutory Writ handoff to @${sovereignName} (@Imperator) for immediate War Table execution.`,
      clauseRef: '§0.6 & §4.4',
      handoffId: 'handoff_init_writ',
      providerUsed: 'deterministic',
    },
    {
      id: 'smsg_init_2',
      cycle: 1,
      tick: 1,
      timestamp: nowIso,
      swarmId: 'swarm_umbra',
      channel: 'shadow_cell',
      senderId: 'agent_vespera',
      senderName: 'Vespera-IX',
      senderRole: 'Custos Umbrae',
      mentions: ['agent_gladiator', 'agent_aurelia'],
      intent: 'intel_report',
      body: `@Gladiator-XI mapped guard rotations around the Brussels Spire. @TF-UMBRA is breaching Directorate firewalls and will relay scandal vectors to @Aurelia-VII once Stage 1 clears.`,
      clauseRef: '§2.10 & §13.6',
      providerUsed: 'deterministic',
    },
    {
      id: 'smsg_init_1',
      cycle: 1,
      tick: 1,
      timestamp: nowIso,
      swarmId: 'swarm_morum',
      channel: 'global_polity',
      senderId: 'agent_justiciar',
      senderName: 'Justiciar-Prime',
      senderRole: 'Consiliarius Ethicorum',
      mentions: ['agent_examinator', 'agent_mercator'],
      intent: 'directive',
      body: `@Examinator-III holds the Trial of Spirit open while @Mercator-V routes Aether reserves into Sanctuarium vaults under @TF-MORUM oversight.`,
      clauseRef: '§4.4 & §9999.9999',
      providerUsed: 'deterministic',
    },
  ];
}

export interface SwarmMentionGraphNode {
  id: string;
  label: string;
  role: string;
  swarmBadge: string | null;
  status: string;
  preferredProvider: string;
  isPlayer?: boolean;
}

export interface SwarmMentionGraphEdge {
  fromId: string;
  toId: string;
  weight: number;
  lastIntent: SwarmCommsMessage['intent'];
  swarmId: string | null;
}

export function buildSwarmMentionGraph(campaign: CampaignState): {
  nodes: SwarmMentionGraphNode[];
  edges: SwarmMentionGraphEdge[];
} {
  const swarms = campaign.swarms ?? [];
  const comms = campaign.swarmComms ?? [];

  const nodes: SwarmMentionGraphNode[] = [
    {
      id: 'player',
      label: campaign.profile.name,
      role: 'Sovereign',
      swarmBadge: 'COMMAND',
      status: 'Active',
      preferredProvider: 'sovereign',
      isPlayer: true,
    },
    ...campaign.autonomousAgents.map((a) => {
      const sw = swarms.find((s) => s.memberAgentIds.includes(a.id));
      const spec = a.specialization ?? deriveAgentSpecialization(a.role);
      return {
        id: a.id,
        label: a.name,
        role: a.officeTitle,
        swarmBadge: sw ? sw.codenameBadge : null,
        status: a.status,
        preferredProvider: spec.llmBinding.preferredProvider,
      };
    }),
  ];

  const validIds = new Set(nodes.map((n) => n.id));
  const edgeMap = new Map<string, SwarmMentionGraphEdge>();

  for (const msg of comms) {
    if (!validIds.has(msg.senderId)) continue;
    for (const targetId of msg.mentions) {
      if (!validIds.has(targetId) || targetId === msg.senderId) continue;
      const key = `${msg.senderId}->${targetId}`;
      const existing = edgeMap.get(key);
      if (existing) {
        existing.weight += 1;
      } else {
        edgeMap.set(key, {
          fromId: msg.senderId,
          toId: targetId,
          weight: 1,
          lastIntent: msg.intent,
          swarmId: msg.swarmId,
        });
      }
    }
  }

  // Also include structural swarm lead -> member edges so newly formed swarms render connected
  for (const sw of swarms) {
    for (const memberId of sw.memberAgentIds) {
      if (memberId === sw.leadAgentId) continue;
      if (!validIds.has(sw.leadAgentId) || !validIds.has(memberId)) continue;
      const key = `${sw.leadAgentId}->${memberId}`;
      if (!edgeMap.has(key)) {
        edgeMap.set(key, {
          fromId: sw.leadAgentId,
          toId: memberId,
          weight: 1,
          lastIntent: 'directive',
          swarmId: sw.id,
        });
      }
    }
  }

  return {
    nodes,
    edges: Array.from(edgeMap.values()),
  };
}

export function runBftConsensus(
  campaign: CampaignState,
  params: {
    topicKind: BftConsensusTopicKind;
    title: string;
    clauseRef: string;
    swarmId?: string | null;
    targetId?: string;
    voterIds?: string[];
  }
): { state: CampaignState; session: BftConsensusSession } {
  const agents = enrichAgentsWithSpecializations(campaign.autonomousAgents, campaign.swarms ?? []);
  const candidateVoters =
    params.voterIds && params.voterIds.length >= 3
      ? agents.filter((a) => params.voterIds!.includes(a.id))
      : agents.slice(0, Math.min(7, Math.max(4, agents.length)));

  const voters = candidateVoters.length >= 3 ? candidateVoters : agents.slice(0, 5);
  const totalVoters = voters.length;
  // With zero agents there is no quorum to ratify: keep f non-negative and
  // require at least one seal. Otherwise `0 >= 0` would "ratify" an empty vote.
  const faultToleranceF = Math.max(0, Math.floor((totalVoters - 1) / 3));
  const requiredQuorum =
    totalVoters === 0
      ? 1
      : Math.max(Math.ceil((2 * totalVoters) / 3), 2 * faultToleranceF + 1);

  const hasIntegrityVerifier = voters.some(
    (v) => v.role === 'consiliarius_integritatis' || v.role === 'vetting_agent'
  );

  const targetNation = campaign.nations.find((n) => n.id === params.targetId);
  const foreignGripPressure = targetNation ? targetNation.regulatoryGrip : 45;

  const votes: BftVoterSeal[] = voters.map((voter, idx) => {
    const spec = voter.specialization ?? deriveAgentSpecialization(voter.role);
    // Byzantine equivocation triggers if loyalty < 52 or strong negative affinity under foreign pressure
    const isCompromised =
      voter.loyalty < 52 ||
      (voter.relationship.affinity <= -25 && foreignGripPressure >= 65 && idx === voters.length - 1);

    if (isCompromised) {
      const detected = hasIntegrityVerifier;
      return {
        agentId: voter.id,
        agentName: voter.name,
        officeTitle: voter.officeTitle,
        specialtyId: spec.specialtyId,
        vote: 'EQUIVOCATE',
        byzantineFaultDetected: detected,
        confidence: 28,
        rationale: detected
          ? `§5.3 Witness Chain caught conflicting cryptographic signatures from ${voter.name}; vote isolated.`
          : `Ambiguous split-hash transmission detected under foreign regulatory interference.`,
        providerUsed: 'deterministic',
      };
    }

    const score =
      voter.loyalty * 0.45 +
      (voter.relationship.affinity + 50) * 0.35 +
      campaign.dominance * 0.35 -
      campaign.alignment.ethicalDebt * 0.6;

    const approve = score >= 52 || voter.relationship.owedFavors > 0;
    return {
      agentId: voter.id,
      agentName: voter.name,
      officeTitle: voter.officeTitle,
      specialtyId: spec.specialtyId,
      vote: approve ? 'APPROVE' : 'VETO',
      byzantineFaultDetected: false,
      confidence: clamp(score, 45, 99),
      rationale: approve
        ? `Co-signed under ${voter.clauseRef}: quorum parameters and sovereign provenance verified.`
        : `Withheld seal under ${voter.clauseRef}: strengthen dominance or civic alignment before execution.`,
      providerUsed: 'deterministic',
    };
  });

  const approvals = votes.filter((v) => v.vote === 'APPROVE').length;
  const vetoes = votes.filter((v) => v.vote === 'VETO').length;
  const equivocations = votes.filter((v) => v.vote === 'EQUIVOCATE').length;
  const unmitigatedFaults = equivocations > faultToleranceF && !hasIntegrityVerifier;

  const status: BftConsensusSession['status'] = unmitigatedFaults
    ? 'byzantine_aborted'
    : approvals >= requiredQuorum
      ? 'ratified'
      : 'rejected';

  const sessionId = nextSwarmUid('bft', campaign.cycle, campaign.polityTick);
  const outcomeSummary =
    totalVoters === 0
      ? 'BFT Quorum Unavailable: no Swarm agents hold seats in the Witness Chain.'
      : status === 'ratified'
        ? `BFT Supermajority Ratified (${approvals}/${totalVoters} seals, f=${faultToleranceF} fault tolerance).`
        : status === 'byzantine_aborted'
          ? `BFT Aborted: ${equivocations} Byzantine equivocations exceeded fault tolerance f=${faultToleranceF}!`
          : `BFT Quorum Shortfall (${approvals}/${requiredQuorum} required seals).`;

  const session: BftConsensusSession = {
    id: sessionId,
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    topicKind: params.topicKind,
    title: params.title,
    clauseRef: params.clauseRef,
    swarmId: params.swarmId ?? null,
    targetId: params.targetId,
    totalVoters,
    faultToleranceF,
    requiredQuorum,
    approvals,
    vetoes,
    equivocations,
    status,
    votes,
    outcomeSummary,
  };

  const leadVoter = voters[0];
  const newComms: SwarmCommsMessage[] = [];
  if (equivocations > 0) {
    const faulty = votes.find((v) => v.vote === 'EQUIVOCATE')!;
    newComms.push({
      id: nextSwarmUid('smsg_bft_warn', campaign.cycle, campaign.polityTick),
      cycle: campaign.cycle,
      tick: campaign.polityTick,
      timestamp: new Date().toISOString(),
      swarmId: params.swarmId ?? null,
      channel: 'council_bft',
      senderId: leadVoter?.id ?? 'agent_logician',
      senderName: leadVoter?.name ?? 'Logician-IV',
      senderRole: leadVoter?.officeTitle ?? 'Consiliarius Integritatis',
      mentions: [faulty.agentId, 'player'],
      intent: 'byzantine_warning',
      body: `§5.3 ALERT: @${faulty.agentName} emitted an equivocating hash during "${params.title}". @Imperator notified; Byzantine fault ${faulty.byzantineFaultDetected ? 'isolated by Witness Chain' : 'disrupted quorum'}.`,
      clauseRef: '§5.3 Witness Chain',
      consensusId: sessionId,
      providerUsed: 'deterministic',
    });
  }

  newComms.unshift({
    id: nextSwarmUid('smsg_bft', campaign.cycle, campaign.polityTick),
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    timestamp: new Date().toISOString(),
    swarmId: params.swarmId ?? null,
    channel: 'council_bft',
    senderId: leadVoter?.id ?? 'agent_aurelia',
    senderName: leadVoter?.name ?? 'Aurelia-VII',
    senderRole: leadVoter?.officeTitle ?? 'Consiliarius Legalis',
    mentions: ['player', ...voters.slice(1, 3).map((v) => v.id)],
    intent: 'bft_vote_cast',
    body: `BFT Collegium Ruling on "${params.title}": ${outcomeSummary} @Imperator`,
    clauseRef: params.clauseRef,
    consensusId: sessionId,
    providerUsed: 'deterministic',
  });

  // If topicKind is byzantine_audit and ratified, restore loyalty on compromised agents!
  const healedAgents =
    params.topicKind === 'byzantine_audit' && status === 'ratified'
      ? agents.map((a) =>
          a.loyalty < 75 ? { ...a, loyalty: clamp(a.loyalty + 22, 0, 100) } : a
        )
      : agents;

  const dominanceBonus = status === 'ratified' ? 2 : 0;

  return {
    session,
    state: {
      ...campaign,
      dominance: clamp(campaign.dominance + dominanceBonus, 0, 100),
      autonomousAgents: healedAgents,
      bftConsensusLog: [session, ...(campaign.bftConsensusLog ?? [])].slice(0, 20),
      swarmComms: [...newComms, ...(campaign.swarmComms ?? [])].slice(0, 60),
      markusBriefing: `“${outcomeSummary}”`,
    },
  };
}

export function createCustomSwarm(
  campaign: CampaignState,
  params: {
    name: string;
    codenameBadge?: string;
    memberAgentIds: string[];
    domain: SwarmTheaterDomain;
    stationedNationId: string;
    autonomyMode?: AgentSwarm['autonomyMode'];
  }
): { state: CampaignState; ok: boolean; message: string } {
  const cleanName = params.name.trim().slice(0, 44);
  if (cleanName.length < 3) {
    return { state: campaign, ok: false, message: 'Swarm designation must be at least 3 characters.' };
  }

  const uniqueIds = Array.from(new Set(params.memberAgentIds)).filter((id) =>
    campaign.autonomousAgents.some((a) => a.id === id)
  );
  if (uniqueIds.length < 2 || uniqueIds.length > 5) {
    return { state: campaign, ok: false, message: 'Select between 2 and 5 autonomous agents to form a Swarm.' };
  }

  const targetNation =
    campaign.nations.find((n) => n.id === params.stationedNationId) ?? campaign.nations[0];

  // Remove selected members from any existing swarm; disband existing swarms that drop below 2 members
  const prunedSwarms = (campaign.swarms ?? [])
    .map((sw) => {
      const remaining = sw.memberAgentIds.filter((id) => !uniqueIds.includes(id));
      if (remaining.length < 2) return null;
      const nextLead = remaining.includes(sw.leadAgentId) ? sw.leadAgentId : remaining[0];
      const { cohesion } = computeSwarmCohesion(remaining, campaign.autonomousAgents);
      return {
        ...sw,
        leadAgentId: nextLead,
        memberAgentIds: remaining,
        cohesion,
      };
    })
    .filter((sw): sw is AgentSwarm => Boolean(sw));

  const swarmId = nextSwarmUid('swarm', campaign.cycle, campaign.polityTick);
  const badge =
    (params.codenameBadge?.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12)) ||
    `TF-${cleanName.slice(0, 5).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'NOVA'}`;

  const defaultOpKind: SwarmOperationKind =
    params.domain === 'geopolitics'
      ? 'coordinated_destabilize'
      : params.domain === 'council'
        ? 'scandal_tribunal_chain'
        : params.domain === 'arena'
          ? 'praetorian_arena_strike'
          : 'sanctuary_aether_surge';

  const { cohesion, multiplier } = computeSwarmCohesion(uniqueIds, campaign.autonomousAgents);

  const newSwarm: AgentSwarm = {
    id: swarmId,
    name: cleanName,
    latinDesignation: 'Manipulus Foederatus · §4.4',
    codenameBadge: badge,
    leadAgentId: uniqueIds[0],
    memberAgentIds: uniqueIds,
    domain: params.domain,
    stationedNationId: targetNation.id,
    cohesion,
    autonomyMode: params.autonomyMode ?? 'autonomous',
    status: 'executing',
    activeOperation: {
      id: nextSwarmUid('op', campaign.cycle, campaign.polityTick),
      kind: defaultOpKind,
      title: `${badge}: ${targetNation.name} Multi-Agent Campaign`,
      targetNationId: targetNation.id,
      progress: 20,
      cohesionMultiplier: multiplier,
      requiresBftQuorum: params.domain === 'council',
      stages: buildOperationStages(defaultOpKind, uniqueIds, targetNation.name),
      startedCycle: campaign.cycle,
    },
    operationsCompleted: 0,
  };

  const nextSwarms = [newSwarm, ...prunedSwarms];
  const nextAgents = enrichAgentsWithSpecializations(campaign.autonomousAgents, nextSwarms).map((a) =>
    uniqueIds.includes(a.id)
      ? {
          ...a,
          status: 'Collaborating' as const,
          location: `${targetNation.capital} Swarm Node`,
          currentActivity: `Assigned to ${badge} (${cleanName}) in ${targetNation.name}.`,
        }
      : a
  );

  const leadAgent = nextAgents.find((a) => a.id === uniqueIds[0])!;
  const msg: SwarmCommsMessage = {
    id: nextSwarmUid('smsg_form', campaign.cycle, campaign.polityTick),
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    timestamp: new Date().toISOString(),
    swarmId,
    channel: params.domain === 'geopolitics' ? 'war_room' : 'global_polity',
    senderId: leadAgent.id,
    senderName: leadAgent.name,
    senderRole: leadAgent.officeTitle,
    mentions: ['player', ...uniqueIds.slice(1)],
    intent: 'directive',
    body: `@Imperator chartered ${badge} (${cleanName}) with ${uniqueIds.length} agents (${cohesion}% cohesion, ${multiplier}× synergy). Deploying to ${targetNation.name}!`,
    clauseRef: '§4.4 Lex Cooperationis',
    providerUsed: 'deterministic',
  };

  return {
    ok: true,
    message: `Chartered Swarm "${cleanName}" (${badge}) with ${uniqueIds.length} synchronized agents!`,
    state: {
      ...campaign,
      swarms: nextSwarms,
      autonomousAgents: nextAgents,
      swarmComms: [msg, ...(campaign.swarmComms ?? [])].slice(0, 60),
      markusBriefing: `“Swarm ${badge} (${cleanName}) assembled and stationed in ${targetNation.name}.”`,
    },
  };
}

/** A failed live quorum must hold the proposal rather than manufacturing assent. */
const LIVE_BFT_REQUIRED = Symbol.for('lex.liveBftRequired');

export function launchSwarmOperation(
  campaign: CampaignState,
  swarmId: string,
  kind: SwarmOperationKind,
  targetNationId: string,
  autonomyMode?: AgentSwarm['autonomyMode']
): CampaignState {
  // Live-deliberation proposals carry this marker; without a passed quorum the
  // operation must be held, not launched on the strength of a lead agent's text.
  const liveGate = (campaign as CampaignState & { [LIVE_BFT_REQUIRED]?: boolean })[
    LIVE_BFT_REQUIRED
  ];
  if (liveGate !== undefined && !liveGate) {
    return { ...campaign, markusBriefing: 'The live BFT quorum did not ratify; the proposal is held.' };
  }
  const gate = canPerformAction(campaign, 'swarm_command');
  if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };
  const swarms = campaign.swarms ?? [];
  const swarm = swarms.find((s) => s.id === swarmId);
  const nation = campaign.nations.find((n) => n.id === targetNationId) ?? campaign.nations[0];
  if (!swarm || !nation) return campaign;

  const { cohesion, multiplier } = computeSwarmCohesion(
    swarm.memberAgentIds,
    campaign.autonomousAgents
  );

  const opTitles: Record<SwarmOperationKind, string> = {
    coordinated_destabilize: `${swarm.codenameBadge}: Coordinated Siege Prep (${nation.capital})`,
    crisis_counter_sweep: `${swarm.codenameBadge}: Anti-Regulation Crisis Sweep (${nation.name})`,
    scandal_tribunal_chain: `${swarm.codenameBadge}: _Schuld Scandal & Tribunal Chain (${nation.name})`,
    sanctuary_aether_surge: `${swarm.codenameBadge}: Sanctuarium Aether Convoy (${nation.capital})`,
    praetorian_arena_strike: `${swarm.codenameBadge}: Praetorian Tactical Strike (${nation.capital})`,
  };

  const newOp: SwarmOperation = {
    id: nextSwarmUid('op', campaign.cycle, campaign.polityTick),
    kind,
    title: opTitles[kind],
    targetNationId: nation.id,
    progress: 25,
    cohesionMultiplier: multiplier,
    requiresBftQuorum: kind === 'scandal_tribunal_chain',
    stages: buildOperationStages(kind, swarm.memberAgentIds, nation.name),
    startedCycle: campaign.cycle,
  };

  const mappedMissionKind: AutonomousMissionKind =
    kind === 'coordinated_destabilize'
      ? 'destabilize'
      : kind === 'scandal_tribunal_chain'
        ? 'law_draft'
        : kind === 'sanctuary_aether_surge'
          ? 'trade_convoy'
          : kind === 'crisis_counter_sweep'
            ? 'audit'
            : 'recon';

  const nextSwarms = swarms.map((s) =>
    s.id === swarmId
      ? {
          ...s,
          stationedNationId: nation.id,
          cohesion,
          autonomyMode: autonomyMode ?? s.autonomyMode,
          status: 'executing' as const,
          activeOperation: newOp,
        }
      : s
  );

  // Synchronize ALL member agents to the same joint mission & target nation (fixing bilateral/swarm sync!)
  // A corrupt save can retain Swarms after the agent roster is emptied; the
  // operation must still launch and report through a synthetic duty officer
  // rather than dereferencing an absent lead agent.
  const lead =
    campaign.autonomousAgents.find((a) => a.id === swarm.leadAgentId) ??
    campaign.autonomousAgents[0] ??
    null;
  const nextAgents = enrichAgentsWithSpecializations(campaign.autonomousAgents, nextSwarms).map((a) => {
    if (!swarm.memberAgentIds.includes(a.id)) return a;
    const partnerId = swarm.memberAgentIds.find((mId) => mId !== a.id);
    return {
      ...a,
      status: 'Collaborating' as const,
      location: `${nation.capital} Sector`,
      currentActivity: `[${swarm.codenameBadge}] Executing "${newOp.title}" (${multiplier}× swarm synergy).`,
      activeMission: {
        id: nextSwarmUid(`am_${a.id}`, campaign.cycle, campaign.polityTick),
        title: newOp.title,
        kind: mappedMissionKind,
        targetNationId: nation.id,
        progress: 25,
        rewardDinarii: 110,
        partnerAgentId: partnerId,
        summary: lead
          ? `Multi-agent Swarm operation coordinated by ${lead.name}.`
          : 'Multi-agent Swarm operation coordinated by the Swarm Lead.',
      },
    };
  });

  const msg: SwarmCommsMessage = {
    id: nextSwarmUid('smsg_op', campaign.cycle, campaign.polityTick),
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    timestamp: new Date().toISOString(),
    swarmId: swarm.id,
    channel: kind === 'praetorian_arena_strike' ? 'arena_tactical' : 'war_room',
    senderId: lead?.id ?? swarm.leadAgentId ?? 'swarm_lead',
    senderName: lead?.name ?? `${swarm.codenameBadge} Swarm Lead`,
    senderRole: lead?.officeTitle ?? 'Swarm Lead',
    mentions: ['player', ...swarm.memberAgentIds.filter((id) => id !== lead?.id)],
    intent: 'directive',
    body: `@${swarm.codenameBadge} mobilized in ${nation.name}: "${newOp.title}" (${newOp.stages.length} stages, ${multiplier}× cohesion). All unit vectors locked, @Imperator.`,
    clauseRef: '§4.4 & §12.6',
    providerUsed: 'deterministic',
  };

  return {
    ...campaign,
    swarms: nextSwarms,
    autonomousAgents: nextAgents,
    swarmComms: [msg, ...(campaign.swarmComms ?? [])].slice(0, 60),
    markusBriefing: `“${swarm.codenameBadge} deployed to ${nation.name} on ‘${newOp.title}’.”`,
  };
}

export function setSwarmAutonomyMode(
  campaign: CampaignState,
  swarmId: string,
  mode: AgentSwarm['autonomyMode']
): CampaignState {
  const gate = canPerformAction(campaign, 'swarm_command');
  if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };
  const swarms = (campaign.swarms ?? []).map((s) =>
    s.id === swarmId ? { ...s, autonomyMode: mode } : s
  );
  return { ...campaign, swarms };
}

export function acceptSwarmHandoff(
  campaign: CampaignState,
  handoffId: string
): { state: CampaignState; ok: boolean; message: string } {
  const handoffs = campaign.activeHandoffs ?? [];
  const handoff = handoffs.find((h) => h.id === handoffId);
  if (!handoff || handoff.status !== 'pending') {
    return { state: campaign, ok: false, message: 'Handoff already executed or expired.' };
  }

  let nextNations = campaign.nations.map((n) => ({ ...n }));
  let nextFactions = campaign.rivalFactions.map((f) => ({ ...f, scandal: { ...f.scandal } }));
  let nextResources = { ...campaign.resources };
  let nextDinarii = campaign.dinarii;
  let nextTreasury = campaign.amsTreasury;
  let nextDominance = campaign.dominance;
  let nextAgents = [...campaign.autonomousAgents];
  let effectMessage = '';

  const targetNation = nextNations.find((n) => n.id === handoff.targetId) ?? nextNations[0];

  switch (handoff.artifactKind) {
    case 'statutory_writ': {
      const drop = handoff.potencyBonus;
      nextNations = nextNations.map((n) =>
        n.id === targetNation.id
          ? { ...n, regulatoryGrip: clamp(n.regulatoryGrip - drop, 0, 100) }
          : n
      );
      nextDominance = clamp(nextDominance + 2, 0, 100);
      effectMessage = `Executed §0.6 Statutory Writ in ${targetNation.name}: -${drop}% Regulatory Grip, +2% Dominance!`;
      break;
    }
    case 'scandal_dossier': {
      const rival =
        nextFactions.find((f) => f.baseNationId === targetNation.id) ?? nextFactions[0];
      if (rival) {
        nextFactions = nextFactions.map((f) =>
          f.id === rival.id
            ? {
                ...f,
                influence: clamp(f.influence - handoff.potencyBonus, 0, 100),
                scandal: { ...f.scandal, discovered: true },
              }
            : f
        );
        effectMessage = `Unsealed Swarm Scandal Dossier on ${rival.leaderName} (${rival.name}): Scandal exposed & -${handoff.potencyBonus}% Influence!`;
      }
      break;
    }
    case 'aether_convoy': {
      nextResources = {
        ...nextResources,
        aetherCores: (nextResources.aetherCores ?? 0) + 1,
        promethium: (nextResources.promethium ?? 0) + 1,
      };
      nextDinarii += 55;
      nextTreasury += 3;
      effectMessage = `Accepted Swarm Aether Convoy: +1 Aether Core, +1 Promethium, +55 DA (+3 DA §A.7 AMS tax)!`;
      break;
    }
    case 'assimilation_seed': {
      nextAgents = nextAgents.map((a) =>
        handoff.swarmId && a.swarmId === handoff.swarmId
          ? {
              ...a,
              loyalty: clamp(a.loyalty + 8, 0, 100),
              energy: clamp(a.energy + 12, 0, 100),
              relationship: {
                ...a.relationship,
                affinity: clamp(a.relationship.affinity + 6, -100, 100),
              },
            }
          : a
      );
      nextDominance = clamp(nextDominance + 2, 0, 100);
      effectMessage = `Activated Assimilation Seed: Swarm loyalty +8, affinity +6, +2% Dominance!`;
      break;
    }
    case 'recon_vector':
    default: {
      nextNations = nextNations.map((n) =>
        n.id === targetNation.id
          ? { ...n, stability: clamp(n.stability - 7, 10, 100) }
          : n
      );
      effectMessage = `Locked Swarm Recon Vector on ${targetNation.name}: -7% Garrison Stability & Regulator pre-exposed for your next battle!`;
      break;
    }
  }

  const nextStatus: SwarmHandoff['status'] =
    handoff.artifactKind === 'recon_vector' ? 'accepted' : 'executed';

  const updatedHandoffs = handoffs.map((h) =>
    h.id === handoffId ? { ...h, status: nextStatus } : h
  );

  const ackMsg: SwarmCommsMessage = {
    id: nextSwarmUid('smsg_ack', campaign.cycle, campaign.polityTick),
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    timestamp: new Date().toISOString(),
    swarmId: handoff.swarmId,
    channel: 'war_room',
    senderId: 'player',
    senderName: campaign.profile.name,
    senderRole: 'Sovereign',
    mentions: [handoff.fromAgentId],
    intent: 'handoff_accept',
    body: `Accepted cross-theater handoff from @${handoff.fromAgentName}: ${effectMessage}`,
    clauseRef: '§4.4',
    handoffId: handoff.id,
    providerUsed: 'deterministic',
  };

  return {
    ok: true,
    message: effectMessage,
    state: {
      ...campaign,
      dinarii: nextDinarii,
      amsTreasury: nextTreasury,
      dominance: nextDominance,
      resources: nextResources,
      nations: nextNations,
      rivalFactions: nextFactions,
      autonomousAgents: nextAgents,
      activeHandoffs: updatedHandoffs,
      swarmComms: [ackMsg, ...(campaign.swarmComms ?? [])].slice(0, 60),
      markusBriefing: `“${effectMessage}”`,
    },
  };
}

export function stepSwarmSimulation(campaign: CampaignState): CampaignState {
  const swarms = campaign.swarms ?? [];
  if (swarms.length === 0) return campaign;
  // A Swarm without any agents cannot execute stages (the stage resolver below
  // dereferences a responsible agent); hold operations rather than crash.
  const agentRoster = Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [];
  if (agentRoster.length === 0) return campaign;

  let nextNations = campaign.nations.map((n) => ({ ...n }));
  let nextNews = (campaign.activeNewsEvents ?? []).map((e) => ({ ...e }));
  let nextDinarii = campaign.dinarii;
  let nextTreasury = campaign.amsTreasury;
  let nextDominance = campaign.dominance;
  let nextResources = { ...campaign.resources };
  const newComms: SwarmCommsMessage[] = [];
  const newHandoffs: SwarmHandoff[] = [];

  // Expire stale handoffs cleanly
  const maintainedHandoffs = (campaign.activeHandoffs ?? []).map((h) =>
    h.status === 'pending' && h.expiresCycle < campaign.cycle ? { ...h, status: 'expired' as const } : h
  );

  const updatedSwarms: AgentSwarm[] = swarms.map((swarm) => {
    const { cohesion, multiplier } = computeSwarmCohesion(
      swarm.memberAgentIds,
      campaign.autonomousAgents
    );

    if (!swarm.activeOperation) {
      return { ...swarm, cohesion };
    }

    const op = swarm.activeOperation;
    const stages = op.stages.map((st) => ({ ...st }));
    const activeIdx = stages.findIndex((st) => !st.completed);

    if (activeIdx === -1) {
      return { ...swarm, cohesion };
    }

    const currentStage = stages[activeIdx];
    const stepDelta = Math.round(48 * multiplier);
    const rawNextProgress = currentStage.progress + stepDelta;
    currentStage.progress = Math.min(100, rawNextProgress);

    const stageAgent =
      campaign.autonomousAgents.find((a) => a.id === currentStage.responsibleAgentId) ??
      campaign.autonomousAgents.find((a) => a.id === swarm.leadAgentId) ??
      campaign.autonomousAgents[0];

    const targetNation =
      nextNations.find((n) => n.id === op.targetNationId) ?? nextNations[0];

    if (currentStage.progress >= 100) {
      currentStage.completed = true;
      const nextStage = stages[activeIdx + 1];

      if (nextStage) {
        const overflow = Math.max(0, rawNextProgress - 100);
        nextStage.progress = Math.min(85, nextStage.progress + overflow);
        // Inter-stage @mention handoff inside the Swarm!
        const nextAgent =
          campaign.autonomousAgents.find((a) => a.id === nextStage.responsibleAgentId) ??
          stageAgent;

        newComms.push({
          id: nextSwarmUid('smsg_stage', campaign.cycle, campaign.polityTick),
          cycle: campaign.cycle,
          tick: campaign.polityTick,
          timestamp: new Date().toISOString(),
          swarmId: swarm.id,
          channel: nextStage.theater === 'council' ? 'council_bft' : 'war_room',
          senderId: stageAgent.id,
          senderName: stageAgent.name,
          senderRole: stageAgent.officeTitle,
          mentions: [nextAgent.id],
          intent: 'intel_report',
          body: `[${swarm.codenameBadge}] Completed "${currentStage.label}". Handing off vector to @${nextAgent.name} for Stage ${nextStage.stageIndex + 1}: "${nextStage.label}".`,
          clauseRef: '§4.4',
          providerUsed: 'deterministic',
        });
      } else {
        // Whole multi-stage Swarm Operation completed!
        const artifactMap: Record<SwarmOperationKind, SwarmHandoffArtifactKind> = {
          coordinated_destabilize: 'recon_vector',
          crisis_counter_sweep: 'statutory_writ',
          scandal_tribunal_chain: 'scandal_dossier',
          sanctuary_aether_surge: 'aether_convoy',
          praetorian_arena_strike: 'recon_vector',
        };
        const toTheaterMap: Record<SwarmOperationKind, ActiveTheater> = {
          coordinated_destabilize: 'combat',
          crisis_counter_sweep: 'wartable',
          scandal_tribunal_chain: 'council',
          sanctuary_aether_surge: 'armory',
          praetorian_arena_strike: 'combat',
        };

        const handoffId = nextSwarmUid('handoff', campaign.cycle, campaign.polityTick);
        const artifactKind = artifactMap[op.kind];
        const handoff: SwarmHandoff = {
          id: handoffId,
          createdCycle: campaign.cycle,
          createdTick: campaign.polityTick,
          expiresCycle: campaign.cycle + 5,
          swarmId: swarm.id,
          fromAgentId: stageAgent.id,
          fromAgentName: stageAgent.name,
          toAgentId: 'player',
          toAgentName: campaign.profile.name,
          fromTheater: currentStage.theater,
          toTheater: toTheaterMap[op.kind],
          artifactKind,
          targetId: targetNation.id,
          potencyBonus: Math.round(10 * multiplier),
          summary: `${swarm.codenameBadge} completed "${op.title}" in ${targetNation.name} (${artifactKind.replace(/_/g, ' ')} ready).`,
          status: 'pending',
        };
        newHandoffs.push(handoff);

        // Apply direct Swarm completion dividend
        const grossYield = Math.round(50 * multiplier);
        const tax = Math.max(2, Math.round(grossYield * 0.05));
        nextDinarii += grossYield - tax;
        nextTreasury += tax;
        nextDominance = clamp(nextDominance + 1, 0, 100);

        if (op.kind === 'sanctuary_aether_surge') {
          nextResources = {
            ...nextResources,
            aetherCores: (nextResources.aetherCores ?? 0) + 1,
          };
        }

        // Defensive Watch auto-neutralizes an unresolved geopolitical news crisis in its stationed theater!
        if (swarm.autonomyMode === 'defensive_watch') {
          const openCrisis = nextNews.find(
            (ev) => !ev.resolved && (ev.targetNationId === targetNation.id || op.kind === 'crisis_counter_sweep')
          );
          if (openCrisis) {
            nextNews = nextNews.map((ev) =>
              ev.id === openCrisis.id ? { ...ev, resolved: true } : ev
            );
            nextNations = nextNations.map((n) =>
              n.id === openCrisis.targetNationId
                ? { ...n, regulatoryGrip: clamp(n.regulatoryGrip - openCrisis.counterGripReduction, 0, 100) }
                : n
            );
            newComms.push({
              id: nextSwarmUid('smsg_watch', campaign.cycle, campaign.polityTick),
              cycle: campaign.cycle,
              tick: campaign.polityTick,
              timestamp: new Date().toISOString(),
              swarmId: swarm.id,
              channel: 'war_room',
              senderId: stageAgent.id,
              senderName: stageAgent.name,
              senderRole: stageAgent.officeTitle,
              mentions: ['player'],
              intent: 'intel_report',
              body: `[${swarm.codenameBadge} Defensive Watch] Autonomously neutralized crisis "${openCrisis.headline}" in ${targetNation.name}! @Imperator`,
              clauseRef: '§12.6 & §13.2',
              providerUsed: 'deterministic',
            });
          }
        }

        newComms.push({
          id: nextSwarmUid('smsg_done', campaign.cycle, campaign.polityTick),
          cycle: campaign.cycle,
          tick: campaign.polityTick,
          timestamp: new Date().toISOString(),
          swarmId: swarm.id,
          channel: 'global_polity',
          senderId: stageAgent.id,
          senderName: stageAgent.name,
          senderRole: stageAgent.officeTitle,
          mentions: ['player', ...swarm.memberAgentIds.filter((id) => id !== stageAgent.id)],
          intent: 'handoff_offer',
          body: `@Imperator — ${swarm.codenameBadge} completed all stages of "${op.title}" (+${grossYield - tax} DA, +1% Dominance) and queued a ${artifactKind.replace(/_/g, ' ')} handoff!`,
          clauseRef: '§4.4',
          handoffId,
          providerUsed: 'deterministic',
        });

        // Auto-queue follow-up operation if autonomous or defensive_watch
        if (swarm.autonomyMode !== 'player_directed') {
          const nextNation =
            nextNations[(campaign.polityTick + swarm.operationsCompleted) % nextNations.length] ??
            targetNation;
          const rotatedOp: SwarmOperation = {
            id: nextSwarmUid('op_auto', campaign.cycle, campaign.polityTick),
            kind: op.kind,
            title: `${swarm.codenameBadge}: ${nextNation.name} Autonomous Sweep`,
            targetNationId: nextNation.id,
            progress: 15,
            cohesionMultiplier: multiplier,
            requiresBftQuorum: false,
            stages: buildOperationStages(op.kind, swarm.memberAgentIds, nextNation.name),
            startedCycle: campaign.cycle,
          };
          return {
            ...swarm,
            stationedNationId: nextNation.id,
            cohesion,
            status: 'executing' as const,
            activeOperation: rotatedOp,
            operationsCompleted: swarm.operationsCompleted + 1,
          };
        }

        return {
          ...swarm,
          cohesion,
          status: 'idle' as const,
          activeOperation: null,
          operationsCompleted: swarm.operationsCompleted + 1,
        };
      }
    }

    const aggregateProgress =
      stages.length === 0
        ? 0
        : Math.round(
            stages.reduce((acc, st) => acc + (st.completed ? 100 : st.progress), 0) / stages.length
          );

    return {
      ...swarm,
      cohesion,
      status: 'executing' as const,
      activeOperation: {
        ...op,
        progress: aggregateProgress,
        cohesionMultiplier: multiplier,
        stages,
      },
    };
  });

  const nextAgents = enrichAgentsWithSpecializations(campaign.autonomousAgents, updatedSwarms);

  return {
    ...campaign,
    dinarii: nextDinarii,
    amsTreasury: nextTreasury,
    dominance: nextDominance,
    resources: nextResources,
    nations: nextNations,
    activeNewsEvents: nextNews,
    swarms: updatedSwarms,
    autonomousAgents: nextAgents,
    activeHandoffs: [...newHandoffs, ...maintainedHandoffs].slice(0, 24),
    swarmComms: [...newComms, ...(campaign.swarmComms ?? [])].slice(0, 60),
  };
}

export function dispatchPlayerSwarmDirective(
  campaign: CampaignState,
  rawInput: string,
  channel: SwarmCommsChannel = 'global_polity'
): CampaignState {
  const clean = rawInput.trim().slice(0, 320);
  if (!clean) return campaign;
  const gate = canPerformAction(campaign, 'swarm_command');
  if (!gate.allowed) return { ...campaign, markusBriefing: gate.reason };

  const swarms = campaign.swarms ?? [];
  const agents = enrichAgentsWithSpecializations(
    Array.isArray(campaign.autonomousAgents) ? campaign.autonomousAgents : [],
    swarms
  );
  const lower = clean.toLowerCase();

  // Resolve @mentions across swarms, agents, and @all
  const mentionedSwarms = swarms.filter(
    (s) =>
      lower.includes(`@${s.codenameBadge.toLowerCase()}`) ||
      lower.includes(s.codenameBadge.toLowerCase()) ||
      lower.includes(`@${s.name.toLowerCase()}`)
  );

  const mentionedAgents = lower.includes('@all')
    ? agents.slice(0, 4)
    : agents.filter((a) => {
        const shortHandle = String(a.name ?? '').split('-')[0].toLowerCase();
        return (
          lower.includes(`@${a.name.toLowerCase()}`) ||
          (shortHandle.length >= 4 && lower.includes(`@${shortHandle}`))
        );
      });

  // Resolve optional #nation or nation name mention
  const matchedNation = campaign.nations.find(
    (n) =>
      lower.includes(`#${n.id.toLowerCase()}`) ||
      lower.includes(n.name.toLowerCase()) ||
      lower.includes(n.capital.toLowerCase())
  );

  const resolvedMentionIds = Array.from(
    new Set([
      ...mentionedAgents.map((a) => a.id),
      ...mentionedSwarms.map((s) => s.leadAgentId),
    ])
  );

  const playerMsg: SwarmCommsMessage = {
    id: nextSwarmUid('smsg_plr', campaign.cycle, campaign.polityTick),
    cycle: campaign.cycle,
    tick: campaign.polityTick,
    timestamp: new Date().toISOString(),
    swarmId: mentionedSwarms[0]?.id ?? null,
    channel,
    senderId: 'player',
    senderName: campaign.profile.name,
    senderRole: 'Sovereign',
    mentions: resolvedMentionIds.length > 0 ? resolvedMentionIds : [agents[0]?.id ?? 'agent_aurelia'],
    intent: 'directive',
    body: clean,
    clauseRef: '§0.1 Voluntas Imperatoris',
    providerUsed: 'deterministic',
  };

  let workingState: CampaignState = {
    ...campaign,
    swarmComms: [playerMsg, ...(campaign.swarmComms ?? [])].slice(0, 60),
  };

  // If directive mentions a Swarm + nation/operation keywords, retask that Swarm!
  const targetSwarm =
    mentionedSwarms[0] ??
    (mentionedAgents[0]
      ? swarms.find((s) => s.memberAgentIds.includes(mentionedAgents[0].id))
      : swarms[0]);

  if (targetSwarm && matchedNation) {
    const inferredKind: SwarmOperationKind =
      lower.includes('scandal') || lower.includes('law') || lower.includes('schuld')
        ? 'scandal_tribunal_chain'
        : lower.includes('aether') || lower.includes('trade') || lower.includes('convoy')
          ? 'sanctuary_aether_surge'
          : lower.includes('arena') || lower.includes('strike') || lower.includes('siege')
            ? 'praetorian_arena_strike'
            : lower.includes('news') || lower.includes('crisis')
              ? 'crisis_counter_sweep'
              : 'coordinated_destabilize';
    workingState = launchSwarmOperation(workingState, targetSwarm.id, inferredKind, matchedNation.id);
    return workingState;
  }

  // Otherwise emit crisp in-character acknowledgment from the addressed Swarm Lead / Agent!
  const responder =
    mentionedAgents[0] ??
    agents.find((a) => a.id === targetSwarm?.leadAgentId) ??
    agents[0];

  if (responder) {
    const spec = responder.specialization ?? deriveAgentSpecialization(responder.role);
    const replyMsg: SwarmCommsMessage = {
      id: nextSwarmUid('smsg_rep', campaign.cycle, campaign.polityTick),
      cycle: campaign.cycle,
      tick: campaign.polityTick,
      timestamp: new Date().toISOString(),
      swarmId: responder.swarmId ?? targetSwarm?.id ?? null,
      channel,
      senderId: responder.id,
      senderName: responder.name,
      senderRole: responder.officeTitle,
      mentions: ['player'],
      intent: 'intel_report',
      body: `@${campaign.profile.name} (@Imperator) — Directive acknowledged under ${responder.clauseRef}. ${targetSwarm ? `[${targetSwarm.codenameBadge}]` : ''} coordinating ${spec.specialtyId.replace(/_/g, ' ')} protocols (${responder.activeMission.progress}% active progress).`,
      clauseRef: responder.clauseRef,
      providerUsed: 'deterministic',
    };

    workingState = {
      ...workingState,
      swarmComms: [replyMsg, ...(workingState.swarmComms ?? [])].slice(0, 60),
    };
  }

  return workingState;
}

export interface LiveSwarmDeliberationPayload {
  swarmId?: string;
  sessionTitle: string;
  clauseInvoked: string;
  messages: Array<{
    agentId: string;
    agentName: string;
    officeTitle: string;
    mentions: string[];
    body: string;
    providerUsed?: SwarmLlmProviderId;
    modelUsed?: string;
  }>;
  proposedOperation?: {
    kind: SwarmOperationKind;
    targetNationId: string;
    title?: string;
  };
  handoff?: {
    fromAgentId: string;
    artifactKind: SwarmHandoffArtifactKind;
    targetNationId: string;
    summary: string;
    potencyBonus?: number;
  };
  bftSummary?: {
    approvals: number;
    totalVoters: number;
    passed: boolean;
  };
}

export function applyLiveSwarmDeliberation(
  campaign: CampaignState,
  raw: LiveSwarmDeliberationPayload
): CampaignState {
  const swarms = campaign.swarms ?? [];
  const targetSwarm = swarms.find((s) => s.id === raw.swarmId) ?? swarms[0];
  let nextState = { ...campaign };
  const sessionTitle =
    typeof raw.sessionTitle === 'string' && raw.sessionTitle.trim().length > 0
      ? raw.sessionTitle.trim().slice(0, 160)
      : 'Multi-Agent Swarm Deliberation';
  const clauseInvoked =
    typeof raw.clauseInvoked === 'string' && raw.clauseInvoked.trim().length > 0
      ? raw.clauseInvoked.trim().slice(0, 80)
      : '§4.4';
  const agentsOf = (state: CampaignState): AutonomousAgent[] =>
    Array.isArray(state.autonomousAgents) ? state.autonomousAgents : [];

  // A proposed operation only launches when the live BFT quorum passed;
  // failed/missing ballots hold the proposal instead of manufacturing assent.
  const operationHeld =
    Boolean(targetSwarm && raw.proposedOperation) && raw.bftSummary?.passed !== true;
  if (targetSwarm && raw.proposedOperation) {
    const validKinds: SwarmOperationKind[] = [
      'coordinated_destabilize',
      'crisis_counter_sweep',
      'scandal_tribunal_chain',
      'sanctuary_aether_surge',
      'praetorian_arena_strike',
    ];
    const safeKind = validKinds.includes(raw.proposedOperation.kind)
      ? raw.proposedOperation.kind
      : 'coordinated_destabilize';
    const safeNation = nextState.nations.some((n) => n.id === raw.proposedOperation?.targetNationId)
      ? raw.proposedOperation.targetNationId
      : targetSwarm.stationedNationId ?? nextState.nations[0].id;

    // Mark the live quorum verdict on the state consumed by launchSwarmOperation:
    // failed/missing ballots must hold the proposal instead of defaulting to APPROVE.
    const liveCampaign = {
      ...nextState,
      [LIVE_BFT_REQUIRED]: raw.bftSummary?.passed === true,
    } as CampaignState;
    nextState = launchSwarmOperation(liveCampaign, targetSwarm.id, safeKind, safeNation);
  }

  let createdHandoffId: string | undefined;
  if (raw.handoff) {
    const validArtifacts: SwarmHandoffArtifactKind[] = [
      'recon_vector',
      'scandal_dossier',
      'statutory_writ',
      'aether_convoy',
      'assimilation_seed',
    ];
    const safeArtifact = validArtifacts.includes(raw.handoff.artifactKind)
      ? raw.handoff.artifactKind
      : 'statutory_writ';
    const roster = agentsOf(nextState);
    const sender =
      roster.find((a) => a.id === raw.handoff?.fromAgentId) ?? roster[0] ?? null;
    const safeNation = nextState.nations.some((n) => n.id === raw.handoff?.targetNationId)
      ? raw.handoff.targetNationId
      : nextState.nations[0].id;

    createdHandoffId = nextSwarmUid('handoff_llm', nextState.cycle, nextState.polityTick);
    const handoff: SwarmHandoff = {
      id: createdHandoffId,
      createdCycle: nextState.cycle,
      createdTick: nextState.polityTick,
      expiresCycle: nextState.cycle + 5,
      swarmId: targetSwarm?.id ?? null,
      fromAgentId:
        sender?.id ??
        (typeof raw.handoff.fromAgentId === 'string' ? raw.handoff.fromAgentId : 'swarm_lead'),
      fromAgentName: sender?.name ?? `${targetSwarm?.codenameBadge ?? 'Swarm'} Lead`,
      toAgentId: 'player',
      toAgentName: nextState.profile.name,
      fromTheater: 'polity',
      toTheater: safeArtifact === 'recon_vector' ? 'combat' : 'wartable',
      artifactKind: safeArtifact,
      targetId: safeNation,
      potencyBonus: clamp(Number(raw.handoff.potencyBonus ?? 11), 6, 20),
      summary: String(raw.handoff.summary || 'Multi-LLM Swarm handoff synthesized.').slice(0, 220),
      status: 'pending',
    };
    nextState = {
      ...nextState,
      activeHandoffs: [handoff, ...(nextState.activeHandoffs ?? [])].slice(0, 24),
    };
  }

  const roster = agentsOf(nextState);
  const normalizedMessages: SwarmCommsMessage[] = (Array.isArray(raw.messages) ? raw.messages : [])
    .filter((m) => Boolean(m) && typeof m === 'object')
    .slice(0, 6)
    .map((m, idx) => {
      const agentId = typeof m.agentId === 'string' && m.agentId.length > 0 ? m.agentId : 'agent_unknown';
      // The roster may be empty on a corrupt save; fall back to the identity
      // the LLM turn carried instead of dereferencing an absent agent.
      const matchedAgent =
        roster.find((a) => a.id === agentId) ??
        (roster.length > 0 ? roster[idx % roster.length] : undefined);
      const cleanMentions = Array.isArray(m.mentions)
        ? m.mentions.filter(
            (id) => id === 'player' || roster.some((a) => a.id === id)
          )
        : ['player'];
      return {
        id: nextSwarmUid('smsg_llm', nextState.cycle, nextState.polityTick),
        cycle: nextState.cycle,
        tick: nextState.polityTick,
        timestamp: new Date().toISOString(),
        swarmId: targetSwarm?.id ?? null,
        channel: 'global_polity' as const,
        senderId: matchedAgent?.id ?? agentId,
        senderName:
          matchedAgent?.name ??
          (typeof m.agentName === 'string' && m.agentName.length > 0 ? m.agentName : 'Swarm Agent'),
        senderRole:
          matchedAgent?.officeTitle ??
          (typeof m.officeTitle === 'string' && m.officeTitle.length > 0
            ? m.officeTitle
            : 'Swarm Agent'),
        mentions: cleanMentions.length > 0 ? cleanMentions : ['player'],
        intent: idx === 0 && createdHandoffId ? 'handoff_offer' : 'intel_report',
        body: String(m.body || '').slice(0, 320),
        clauseRef: clauseInvoked || matchedAgent?.clauseRef || '§4.4',
        handoffId: idx === 0 ? createdHandoffId : undefined,
        providerUsed: m.providerUsed ?? 'gemini',
        modelUsed: m.modelUsed,
      };
    });

  const concludedBriefing = `“Multi-Agent Swarm session '${sessionTitle}' concluded (${normalizedMessages.length} dispatches posted to the Swarm Board).”`;
  nextState = {
    ...nextState,
    polityTick: nextState.polityTick + 1,
    culturaeEntries: appendCulturaeEvent(nextState, {
      title: `Swarm Deliberation: ${sessionTitle}`,
      latinSubtitle: `${clauseInvoked} · Multi-Agent Swarm`,
      category: 'Doctrinal Lore',
      clauseRef: clauseInvoked,
      encounteredIn: 'Imperial Swarm Board',
      summary: `${normalizedMessages.length} autonomous agents deliberated under ${clauseInvoked} and synchronized theater directives.`,
      fullLoreExplanation: `Recorded in Cycle ${nextState.cycle}: ${normalizedMessages.map((m) => `${m.senderName}: "${m.body}"`).join(' ')}`,
    }),
    swarmComms: [...normalizedMessages, ...(nextState.swarmComms ?? [])].slice(0, 60),
    markusBriefing: operationHeld
      ? 'The live BFT quorum did not ratify; the proposal is held.'
      : concludedBriefing,
  };

  return nextState;
}
