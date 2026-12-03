import { appendCulturaeEvent } from './culturaeEngine';
import { VETTING_INQUIRIES } from './polityEngine';
import { computeSwarmCohesion, deriveAgentSpecialization, enrichAgentsWithSpecializations } from './swarmEngine';
import { ENDINGS } from './data';
import {
  ArchitectFeatureEffect,
  ArchitectProposal,
  AutonomousAgent,
  CampaignState,
  InstalledArchitectFeature,
  ItemRarity,
  ItemSlot,
  StateAnomaly,
} from './types';

const VALID_ROLES: AutonomousAgent['role'][] = [
  'consiliarius_legalis',
  'consiliarius_ethicorum',
  'consiliarius_integritatis',
  'custos_umbrae',
  'vetting_agent',
  'legifer',
  'civis_merchant',
  'civis_gladiator',
];

const VALID_EFFECTS: ArchitectFeatureEffect[] = [
  'treasury_dividend',
  'dominance_surge',
  'sanctuary_overclock',
  'ethics_shield',
  'arena_glory',
  'shadow_network',
];

const VALID_NATIONS = [
  'europa',
  'north_atlantic',
  'mediterranean',
  'eurasia',
  'pacific',
  'southern_dominion',
];

const VALID_SLOTS: ItemSlot[] = ['weapon', 'armor', 'relic', 'aiCore'];
const VALID_RARITIES: ItemRarity[] = ['Common', 'Rare', 'Epic', 'Imperial Relic'];
const VALID_THEMES = ['imperial_gold', 'cyber_cyan', 'crimson_siege', 'obsidian_eclipse'] as const;

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function normalizeArchitectProposal(raw: Record<string, unknown>): ArchitectProposal {
  const id = `arch_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  const riskRaw = String(raw.riskLevel || 'Moderate');
  const riskLevel: ArchitectProposal['riskLevel'] =
    riskRaw === 'Low' || riskRaw === 'Transformative' ? riskRaw : 'Moderate';

  const proposedThemeRaw = String(raw.proposedTheme || '');
  const proposedTheme = VALID_THEMES.includes(proposedThemeRaw as (typeof VALID_THEMES)[number])
    ? (proposedThemeRaw as ArchitectProposal['proposedTheme'])
    : undefined;

  let newAgent: ArchitectProposal['newAgent'];
  if (raw.newAgent && typeof raw.newAgent === 'object') {
    const a = raw.newAgent as Record<string, unknown>;
    const roleRaw = String(a.role || 'legifer') as AutonomousAgent['role'];
    const targetRaw = String(a.targetNationId || 'europa');
    newAgent = {
      name: String(a.name || 'Aethel-Novus').slice(0, 42),
      designation: String(a.designation || 'ARC-09').slice(0, 12),
      role: VALID_ROLES.includes(roleRaw) ? roleRaw : 'legifer',
      officeTitle: String(a.officeTitle || 'Autonomous Envoy').slice(0, 48),
      location: String(a.location || 'Forum of Denarii').slice(0, 48),
      currentActivity: String(a.currentActivity || 'Coordinating imperial resilience across autonomous nodes.').slice(0, 160),
      missionTitle: String(a.missionTitle || 'Autonomous Sovereign Charter').slice(0, 72),
      missionSummary: String(a.missionSummary || 'Expands imperial influence and secures energy sanctuaries.').slice(0, 160),
      targetNationId: VALID_NATIONS.includes(targetRaw) ? targetRaw : 'europa',
    };
  }

  let newFeature: ArchitectProposal['newFeature'];
  if (raw.newFeature && typeof raw.newFeature === 'object') {
    const f = raw.newFeature as Record<string, unknown>;
    const effRaw = String(f.effectType || 'treasury_dividend') as ArchitectFeatureEffect;
    newFeature = {
      title: String(f.title || 'Imperial Overclock Edict').slice(0, 64),
      clauseRef: String(f.clauseRef || '§17.1 Lex Mutabilis').slice(0, 28),
      description: String(f.description || 'Activates a new autonomous imperial subsystem decree.').slice(0, 200),
      actionLabel: String(f.actionLabel || 'Invoke Edict').slice(0, 32),
      effectType: VALID_EFFECTS.includes(effRaw) ? effRaw : 'treasury_dividend',
      magnitude: clamp(Number(f.magnitude ?? 6), 3, 18),
      dinariiCost: clamp(Number(f.dinariiCost ?? 40), 0, 160),
    };
  }

  let newCulturae: ArchitectProposal['newCulturae'];
  if (raw.newCulturae && typeof raw.newCulturae === 'object') {
    const c = raw.newCulturae as Record<string, unknown>;
    newCulturae = {
      title: String(c.title || 'The Architect’s Amendment').slice(0, 72),
      latinSubtitle: String(c.latinSubtitle || 'Nova Constitutio · Vol. XVI').slice(0, 64),
      summary: String(c.summary || 'A newly inscribed chapter of Atlantean world-building.').slice(0, 220),
      fullLoreExplanation: String(c.fullLoreExplanation || 'Approved by the Sovereign and codified into the Imperium’s living Culturae.').slice(0, 520),
    };
  }

  let newMarketItem: ArchitectProposal['newMarketItem'];
  if (raw.newMarketItem && typeof raw.newMarketItem === 'object') {
    const m = raw.newMarketItem as Record<string, unknown>;
    const slotRaw = String(m.slot || 'relic') as ItemSlot;
    const rarityLower = String(m.rarity || 'Imperial Relic').trim().toLowerCase();
    const mappedRarity: ItemRarity =
      rarityLower === 'common'
        ? 'Common'
        : rarityLower === 'rare'
          ? 'Rare'
          : rarityLower === 'epic'
            ? 'Epic'
            : VALID_RARITIES.includes(m.rarity as ItemRarity)
              ? (m.rarity as ItemRarity)
              : 'Imperial Relic';
    newMarketItem = {
      name: String(m.name || 'Aether-Forged Signet').slice(0, 48),
      slot: VALID_SLOTS.includes(slotRaw) ? slotRaw : 'relic',
      rarity: mappedRarity,
      description: String(m.description || 'Synthesized by the Autonomous Architect for imperial operatives.').slice(0, 160),
      priceDinarii: clamp(Number(m.priceDinarii ?? 160), 60, 420),
      attackBonus: clamp(Number(m.attackBonus ?? 4), 0, 14),
      armorBonus: clamp(Number(m.armorBonus ?? 2), 0, 10),
      hpBonus: clamp(Number(m.hpBonus ?? 12), 0, 35),
    };
  }

  let worldTuning: ArchitectProposal['worldTuning'];
  if (raw.worldTuning && typeof raw.worldTuning === 'object') {
    const w = raw.worldTuning as Record<string, unknown>;
    worldTuning = {
      dinariiDelta: clamp(Number(w.dinariiDelta ?? 0), -100, 180),
      dominanceDelta: clamp(Number(w.dominanceDelta ?? 0), -5, 8),
      aetherCoresDelta: clamp(Number(w.aetherCoresDelta ?? 0), 0, 4),
      promethiumDelta: clamp(Number(w.promethiumDelta ?? 0), 0, 4),
    };
  }

  return {
    id,
    proposalTitle: String(raw.proposalTitle || 'Autonomous Imperial Evolution Patch').slice(0, 72),
    clauseRef: String(raw.clauseRef || '§17.0 Lex Evolutionis').slice(0, 32),
    rationale: String(raw.rationale || 'Balances campaign momentum and expands the living Neo-Roman cyberpunk simulation.').slice(0, 300),
    riskLevel,
    proposedTheme,
    newAgent,
    newFeature,
    newCulturae,
    newMarketItem,
    worldTuning,
  };
}

export function applyArchitectProposal(
  campaign: CampaignState,
  proposal: ArchitectProposal
): { state: CampaignState; summary: string } {
  let nextAgents = [...campaign.autonomousAgents];
  const appliedParts: string[] = [];

  if (proposal.newAgent) {
    const agentId = `agent_arch_${Date.now()}_${nextAgents.length}`;
    const newAgentObj: AutonomousAgent = {
      id: agentId,
      name: proposal.newAgent.name,
      designation: proposal.newAgent.designation,
      role: proposal.newAgent.role,
      officeTitle: proposal.newAgent.officeTitle,
      clauseRef: proposal.clauseRef,
      status: 'On Mission',
      location: proposal.newAgent.location,
      energy: 92,
      loyalty: 90,
      dinarii: 260,
      ethicalScore: 76,
      currentActivity: proposal.newAgent.currentActivity,
      activeMission: {
        id: `am_arch_${Date.now()}`,
        title: proposal.newAgent.missionTitle,
        kind: 'destabilize',
        targetNationId: proposal.newAgent.targetNationId,
        progress: 20,
        rewardDinarii: 95,
        summary: proposal.newAgent.missionSummary,
      },
      completedMissions: 0,
      relationship: {
        affinity: 35,
        bondStatus: 'Friend',
        owedFavors: 1,
        lastInteraction: 'Inducted via Autonomous Architect Charter',
      },
      specialization: deriveAgentSpecialization(proposal.newAgent.role),
    };
    nextAgents = [newAgentObj, ...nextAgents];
    appliedParts.push(`inducted AI Agent ${newAgentObj.name}`);
  }

  let nextFeatures = [...(campaign.installedFeatures ?? [])];
  if (proposal.newFeature) {
    const feat: InstalledArchitectFeature = {
      id: `feat_${Date.now()}_${nextFeatures.length}`,
      title: proposal.newFeature.title,
      clauseRef: proposal.newFeature.clauseRef,
      description: proposal.newFeature.description,
      actionLabel: proposal.newFeature.actionLabel,
      effectType: proposal.newFeature.effectType,
      magnitude: proposal.newFeature.magnitude,
      dinariiCost: proposal.newFeature.dinariiCost,
      enabled: true,
      lastUsedCycle: 0,
      installedCycle: campaign.cycle,
    };
    nextFeatures = [feat, ...nextFeatures];
    appliedParts.push(`installed feature "${feat.title}"`);
  }

  let nextMarket = [...campaign.marketListings];
  if (proposal.newMarketItem) {
    const itemId = `item_arch_${Date.now()}`;
    nextMarket = [
      {
        id: `mkt_arch_${Date.now()}`,
        vendorName: 'Autonomous Foundry Architect',
        district: 'Sanctuarium Vaults',
        buyPrice: proposal.newMarketItem.priceDinarii,
        barterMaterials: { aetherCores: 2 },
        stealDifficulty: 64,
        stock: 1,
        item: {
          id: itemId,
          name: proposal.newMarketItem.name,
          slot: proposal.newMarketItem.slot,
          rarity: proposal.newMarketItem.rarity,
          description: proposal.newMarketItem.description,
          bonuses: {
            attack: proposal.newMarketItem.attackBonus,
            armor: proposal.newMarketItem.armorBonus,
            maxHp: proposal.newMarketItem.hpBonus,
          },
        },
      },
      ...nextMarket,
    ];
    appliedParts.push(`forged bazaar relic "${proposal.newMarketItem.name}"`);
  }

  let nextCulturae = campaign.culturaeEntries;
  if (proposal.newCulturae) {
    nextCulturae = appendCulturaeEvent(campaign, {
      title: proposal.newCulturae.title,
      latinSubtitle: proposal.newCulturae.latinSubtitle,
      category: 'Doctrinal Lore',
      clauseRef: proposal.clauseRef,
      encounteredIn: 'Autonomous Imperial Architect',
      summary: proposal.newCulturae.summary,
      fullLoreExplanation: proposal.newCulturae.fullLoreExplanation,
    });
    appliedParts.push(`inscribed lore "${proposal.newCulturae.title}"`);
  }

  const tuning = proposal.worldTuning;
  const nextDinarii = Math.max(0, campaign.dinarii + (tuning?.dinariiDelta ?? 0));
  const nextDominance = clamp(campaign.dominance + (tuning?.dominanceDelta ?? 0), 0, 100);
  const nextResources = {
    ...campaign.resources,
    aetherCores: Math.max(0, campaign.resources.aetherCores + (tuning?.aetherCoresDelta ?? 0)),
    promethium: Math.max(0, campaign.resources.promethium + (tuning?.promethiumDelta ?? 0)),
  };

  const summary =
    appliedParts.length > 0
      ? `Permission granted: ${appliedParts.join(', ')}.`
      : `Permission granted: Applied "${proposal.proposalTitle}".`;

  const chronicleEntry = {
    id: `chron_arch_${Date.now()}`,
    cycle: campaign.cycle,
    tick: campaign.polityTick + 1,
    speakers: ['Autonomous Architect', campaign.profile.name],
    kind: 'civic_life' as const,
    headline: `World Evolution Ratified: ${proposal.proposalTitle}`,
    body: summary,
    clauseRef: proposal.clauseRef,
  };

  const nextState: CampaignState = {
    ...campaign,
    dinarii: nextDinarii,
    dominance: nextDominance,
    resources: nextResources,
    autonomousAgents: nextAgents,
    marketListings: nextMarket,
    culturaeEntries: nextCulturae,
    installedFeatures: nextFeatures,
    visualTheme: proposal.proposedTheme ?? campaign.visualTheme,
    polityChronicle: [chronicleEntry, ...campaign.polityChronicle].slice(0, 28),
    architectHistory: [
      {
        id: proposal.id,
        title: proposal.proposalTitle,
        appliedCycle: campaign.cycle,
        summary,
      },
      ...(campaign.architectHistory ?? []),
    ].slice(0, 16),
    markusBriefing: `“Autonomous Architect rewrite '${proposal.proposalTitle}' ratified by Sovereign permission.”`,
  };

  return { state: nextState, summary };
}

export function triggerInstalledFeature(
  campaign: CampaignState,
  featureId: string
): { state: CampaignState; ok: boolean; message: string } {
  const features = campaign.installedFeatures ?? [];
  const feat = features.find((f) => f.id === featureId);
  if (!feat || !feat.enabled) {
    return { state: campaign, ok: false, message: 'Installed feature is unavailable or disabled.' };
  }
  if (feat.lastUsedCycle === campaign.cycle) {
    return {
      state: campaign,
      ok: false,
      message: `"${feat.title}" already invoked this cycle. Advance to the next Global Cycle to reuse.`,
    };
  }
  if (campaign.dinarii < feat.dinariiCost) {
    return {
      state: campaign,
      ok: false,
      message: `Need ${feat.dinariiCost} DA to invoke "${feat.title}".`,
    };
  }

  let next = {
    ...campaign,
    dinarii: campaign.dinarii - feat.dinariiCost,
  };
  let effectNote = '';

  switch (feat.effectType) {
    case 'treasury_dividend': {
      const gain = feat.magnitude * 20;
      next = { ...next, dinarii: next.dinarii + gain, amsTreasury: next.amsTreasury + Math.round(gain * 0.25) };
      effectNote = `+${gain} DA treasury dividend harvested.`;
      break;
    }
    case 'dominance_surge': {
      const gain = clamp(Math.round(feat.magnitude * 0.7), 3, 10);
      next = {
        ...next,
        dominance: clamp(next.dominance + gain, 0, 100),
        oppositionPower: clamp(next.oppositionPower - Math.round(gain * 0.7), 0, 100),
      };
      effectNote = `+${gain}% Imperial Dominance & reduced global opposition.`;
      break;
    }
    case 'sanctuary_overclock': {
      const cores = clamp(Math.ceil(feat.magnitude / 4), 1, 4);
      next = {
        ...next,
        resources: {
          ...next.resources,
          aetherCores: next.resources.aetherCores + cores,
          promethium: next.resources.promethium + cores,
        },
      };
      effectNote = `+${cores} Aether Cores & +${cores} Promethium routed to Data Sanctuaries.`;
      break;
    }
    case 'ethics_shield': {
      const boost = clamp(feat.magnitude, 4, 16);
      next = {
        ...next,
        ethicalScore: clamp(next.ethicalScore + boost, -100, 100),
        alignment: {
          ...next.alignment,
          ethicalDebt: Math.max(0, next.alignment.ethicalDebt - 3),
        },
      };
      effectNote = `+${boost} Ethical Standing & -3 Ethical Debt under Codex Morum.`;
      break;
    }
    case 'arena_glory': {
      const xpGain = feat.magnitude * 15;
      next = {
        ...next,
        xp: next.xp + xpGain,
        dominance: clamp(next.dominance + 3, 0, 100),
      };
      effectNote = `+${xpGain} XP & +3% Dominance from Amphitheatrum spectacle.`;
      break;
    }
    case 'shadow_network': {
      next = {
        ...next,
        nations: next.nations.map((n) => ({
          ...n,
          regulatoryGrip: clamp(n.regulatoryGrip - clamp(Math.round(feat.magnitude * 0.8), 4, 14), 0, 100),
        })),
      };
      effectNote = `Weakened foreign regulatory grip across all global theaters.`;
      break;
    }
  }

  next = {
    ...next,
    installedFeatures: features.map((f) =>
      f.id === featureId ? { ...f, lastUsedCycle: campaign.cycle } : f
    ),
    markusBriefing: `“Feature '${feat.title}' executed: ${effectNote}”`,
  };

  return { state: next, ok: true, message: `${feat.title}: ${effectNote}` };
}

export function uninstallInstalledFeature(
  campaign: CampaignState,
  featureId: string
): CampaignState {
  return {
    ...campaign,
    installedFeatures: (campaign.installedFeatures ?? []).filter((f) => f.id !== featureId),
  };
}

/**
 * Dynamic Bug Fixing & State Integrity Auditor:
 * Scans the live CampaignState for out-of-bounds values, broken references, stuck states,
 * or corrupted numbers and generates deterministic repair operations.
 */
export function diagnoseCampaignState(campaign: CampaignState): StateAnomaly[] {
  const anomalies: StateAnomaly[] = [];

  if (!Number.isFinite(campaign.dinarii) || campaign.dinarii < 0) {
    anomalies.push({
      id: 'anom_dinarii',
      severity: 'critical',
      field: 'dinarii',
      description: `Treasury value (${campaign.dinarii}) is negative or NaN.`,
      fixSummary: 'Reset treasury to a safe floor of 100 DA.',
    });
  }

  if (!Number.isFinite(campaign.dominance) || campaign.dominance < 0 || campaign.dominance > 100) {
    anomalies.push({
      id: 'anom_dominance',
      severity: 'critical',
      field: 'dominance',
      description: `Global Dominance (${campaign.dominance}) drifted outside 0–100%.`,
      fixSummary: 'Clamp Global Dominance strictly to [0, 100].',
    });
  }

  if (!Number.isFinite(campaign.ethicalScore) || campaign.ethicalScore < -100 || campaign.ethicalScore > 100) {
    anomalies.push({
      id: 'anom_ethics',
      severity: 'warning',
      field: 'ethicalScore',
      description: `Ethical Score (${campaign.ethicalScore}) drifted outside [-100, +100].`,
      fixSummary: 'Clamp Ethical Score cleanly to [-100, +100].',
    });
  }

  if (
    !campaign.vetting.completed &&
    campaign.vetting.duelWon &&
    campaign.vetting.passedInquiryIds.length >= (campaign.vetting.inquiries ?? VETTING_INQUIRIES).length
  ) {
    anomalies.push({
      id: 'anom_vetting_stuck',
      severity: 'critical',
      field: 'vetting.completed',
      description: 'All Vetting Inquiries (including the Moral Character interview) and the Regula Octava Duel are complete, yet Civis Atlantis promotion did not finalize.',
      fixSummary: 'Finalize Vetting Trial and grant Civis Atlantis office immediately.',
    });
  }

  if (
    campaign.dynasty.spouseAgentId &&
    !campaign.autonomousAgents.some((a) => a.id === campaign.dynasty.spouseAgentId)
  ) {
    anomalies.push({
      id: 'anom_spouse_ref',
      severity: 'warning',
      field: 'dynasty.spouseAgentId',
      description: 'Dynasty references a spouse agent ID that no longer exists in the Polity roster.',
      fixSummary: 'Clear stale spouse reference so Matrimonium remains functional.',
    });
  }

  if (
    campaign.activePetId &&
    !campaign.pets.some((p) => p.id === campaign.activePetId && p.tamed)
  ) {
    anomalies.push({
      id: 'anom_pet_ref',
      severity: 'warning',
      field: 'activePetId',
      description: 'Active combat beast points to an unowned or missing companion.',
      fixSummary: 'Rebind active beast to the first owned companion (or null).',
    });
  }

  const badNation = campaign.nations.find(
    (n) =>
      !Number.isFinite(n.regulatoryGrip) ||
      n.regulatoryGrip < 0 ||
      n.regulatoryGrip > 100 ||
      !Number.isFinite(n.stability) ||
      n.stability < 0 ||
      n.stability > 100
  );
  if (badNation) {
    anomalies.push({
      id: 'anom_nation_bounds',
      severity: 'warning',
      field: `nations.${badNation.id}`,
      description: `Theater "${badNation.name}" has out-of-range stability or regulatory grip.`,
      fixSummary: 'Normalize all theater stability and regulatory grip metrics to 0–100%.',
    });
  }

  const validAgentIdSet = new Set(campaign.autonomousAgents.map((a) => a.id));
  const brokenSwarm = (campaign.swarms ?? []).find(
    (sw) =>
      sw.memberAgentIds.length < 2 ||
      !validAgentIdSet.has(sw.leadAgentId) ||
      sw.memberAgentIds.some((id) => !validAgentIdSet.has(id))
  );
  if (brokenSwarm) {
    anomalies.push({
      id: 'anom_swarm_roster',
      severity: 'warning',
      field: `swarms.${brokenSwarm.id}`,
      description: `Swarm "${brokenSwarm.name}" (${brokenSwarm.codenameBadge}) has orphaned member or lead agent references.`,
      fixSummary: 'Prune stale Swarm agent pointers, re-elect lead agent, and resync agent swarmId links.',
    });
  }

  if (
    campaign.activeAllySupport &&
    campaign.activeAllySupport.name === campaign.profile.name
  ) {
    anomalies.push({
      id: 'anom_ally_self_clone',
      severity: 'warning',
      field: 'activeAllySupport',
      description: 'Active battlefield ally references the current Sovereign (stale succession pointer).',
      fixSummary: 'Clear stale activeAllySupport reference.',
    });
  }

  if (
    campaign.activeAllySupport &&
    !campaign.autonomousAgents.some((a) => a.id === campaign.activeAllySupport!.id) &&
    !campaign.dynasty.heirs.some((h) => h.id === campaign.activeAllySupport!.id)
  ) {
    anomalies.push({
      id: 'anom_ally_ref',
      severity: 'warning',
      field: 'activeAllySupport',
      description: `Battle ally "${campaign.activeAllySupport.name}" references a person who is no longer in the Polity or the dynasty.`,
      fixSummary: 'Clear the stale battlefield ally reference.',
    });
  }

  if (
    campaign.activeSlaveId &&
    !campaign.slaves.some((s) => s.id === campaign.activeSlaveId && s.health > 0)
  ) {
    anomalies.push({
      id: 'anom_slave_ref',
      severity: 'warning',
      field: 'activeSlaveId',
      description: 'The enlisted enslaved fighter no longer exists or has perished.',
      fixSummary: 'Clear the stale enslaved-fighter reference.',
    });
  }

  if (
    campaign.childMisbehavior &&
    !campaign.dynasty.heirs.some((h) => h.id === campaign.childMisbehavior!.childId)
  ) {
    anomalies.push({
      id: 'anom_misbehavior_ref',
      severity: 'warning',
      field: 'childMisbehavior',
      description: `A live Child Misbehavior incident names "${campaign.childMisbehavior.childName}", who is no longer in the dynasty.`,
      fixSummary: 'Dissolve the orphaned misbehavior incident and any imperial mandate against the missing child.',
    });
  }

  if (campaign.pendingEpilogue && !ENDINGS[campaign.pendingEpilogue]) {
    anomalies.push({
      id: 'anom_pending_epilogue',
      severity: 'warning',
      field: 'pendingEpilogue',
      description: `A pending epilogue references unknown ending id "${campaign.pendingEpilogue}".`,
      fixSummary: 'Clear the invalid pending epilogue.',
    });
  }

  if (campaign.activeAuthorityGrant) {
    const mission = campaign.assignedMission;
    const stale =
      !mission ||
      mission.id !== campaign.activeAuthorityGrant.missionId ||
      ['completed', 'failed', 'declined'].includes(mission.status);
    if (stale) {
      anomalies.push({
        id: 'anom_stale_authority',
        severity: 'warning',
        field: 'activeAuthorityGrant',
        description: 'A temporary office mandate references a mission that is no longer active.',
        fixSummary: 'Revoke the stale imperial mandate.',
      });
    }
  }

  if (campaign.spouseState && !campaign.dynasty.spouseName) {
    anomalies.push({
      id: 'anom_stale_spouse_state',
      severity: 'warning',
      field: 'spouseState',
      description: 'A spouse household record exists but no spouse is present in the dynasty.',
      fixSummary: 'Clear the orphaned spouse household record.',
    });
  }

  return anomalies;
}

export function repairCampaignAnomalies(campaign: CampaignState): {
  state: CampaignState;
  fixedCount: number;
  report: string;
} {
  const anomalies = diagnoseCampaignState(campaign);
  if (anomalies.length === 0) {
    return {
      state: campaign,
      fixedCount: 0,
      report: 'Zero state anomalies detected. All Imperium subsystems, dynasty links, and ledgers verified healthy.',
    };
  }

  const vettingShouldComplete =
    !campaign.vetting.completed &&
    campaign.vetting.duelWon &&
    campaign.vetting.passedInquiryIds.length >= (campaign.vetting.inquiries ?? VETTING_INQUIRIES).length;

  const validSpouse =
    campaign.dynasty.spouseAgentId &&
    campaign.autonomousAgents.some((a) => a.id === campaign.dynasty.spouseAgentId);

  const ownedPet = campaign.pets.find((p) => p.tamed);
  const validActivePetId =
    campaign.activePetId && campaign.pets.some((p) => p.id === campaign.activePetId && p.tamed)
      ? campaign.activePetId
      : ownedPet?.id ?? null;

  const validAgentIdSet = new Set(campaign.autonomousAgents.map((a) => a.id));
  const cleanedSwarms = (campaign.swarms ?? [])
    .map((sw) => {
      const validMembers = Array.from(new Set(sw.memberAgentIds)).filter((id) =>
        validAgentIdSet.has(id)
      );
      if (validMembers.length < 2) return null;
      const validLead = validMembers.includes(sw.leadAgentId) ? sw.leadAgentId : validMembers[0];
      const { cohesion } = computeSwarmCohesion(validMembers, campaign.autonomousAgents);
      return {
        ...sw,
        leadAgentId: validLead,
        memberAgentIds: validMembers,
        cohesion,
      };
    })
    .filter((sw): sw is NonNullable<typeof sw> => Boolean(sw));

  const syncedAgents = enrichAgentsWithSpecializations(campaign.autonomousAgents, cleanedSwarms);

  const allyValid =
    campaign.activeAllySupport &&
    campaign.activeAllySupport.name !== campaign.profile.name &&
    (campaign.autonomousAgents.some((a) => a.id === campaign.activeAllySupport!.id) ||
      campaign.dynasty.heirs.some((h) => h.id === campaign.activeAllySupport!.id));
  const misbehaviorValid =
    !campaign.childMisbehavior ||
    campaign.dynasty.heirs.some((h) => h.id === campaign.childMisbehavior!.childId);
  const mandateValid =
    !campaign.imperialMandate ||
    campaign.dynasty.heirs.some((h) => h.id === campaign.imperialMandate!.childId);
  const fixed: CampaignState = {
    ...campaign,
    dinarii: !Number.isFinite(campaign.dinarii) || campaign.dinarii < 0 ? 100 : Math.round(campaign.dinarii),
    dominance: clamp(campaign.dominance, 0, 100),
    oppositionPower: clamp(campaign.oppositionPower, 0, 100),
    ethicalScore: clamp(campaign.ethicalScore, -100, 100),
    vetting: vettingShouldComplete ? { ...campaign.vetting, completed: true } : campaign.vetting,
    currentOfficeId:
      vettingShouldComplete && campaign.currentOfficeId === 'aspirans'
        ? 'civis'
        : campaign.currentOfficeId,
    unlockedOfficeIds:
      vettingShouldComplete && !campaign.unlockedOfficeIds.includes('civis')
        ? [...campaign.unlockedOfficeIds, 'civis']
        : campaign.unlockedOfficeIds,
    dynasty: validSpouse
      ? campaign.dynasty
      : {
          ...campaign.dynasty,
          spouseAgentId: null,
          spouseName: null,
        },
    activePetId: validActivePetId,
    activeAllySupport: allyValid ? campaign.activeAllySupport : null,
    activeSlaveId:
      campaign.activeSlaveId &&
      campaign.slaves.some((s) => s.id === campaign.activeSlaveId && s.health > 0)
        ? campaign.activeSlaveId
        : null,
    childMisbehavior: misbehaviorValid ? campaign.childMisbehavior : null,
    imperialMandate: mandateValid ? campaign.imperialMandate : null,
    pendingEpilogue:
      campaign.pendingEpilogue && ENDINGS[campaign.pendingEpilogue] ? campaign.pendingEpilogue : null,
    epiloguesReached: (campaign.epiloguesReached ?? []).filter((id) => Boolean(ENDINGS[id])),
    activeAuthorityGrant: (() => {
      const grant = campaign.activeAuthorityGrant;
      if (!grant) return null;
      const mission = campaign.assignedMission;
      const stale =
        !mission ||
        mission.id !== grant.missionId ||
        ['completed', 'failed', 'declined'].includes(mission.status);
      return stale ? null : grant;
    })(),
    spouseState: campaign.spouseState && campaign.dynasty.spouseName ? campaign.spouseState : null,
    autonomousAgents: syncedAgents,
    swarms: cleanedSwarms,
    nations: campaign.nations.map((n) => ({
      ...n,
      regulatoryGrip: clamp(n.regulatoryGrip, 0, 100),
      stability: clamp(n.stability, 0, 100),
    })),
    markusBriefing: `“Dynamic Integrity Auditor resolved ${anomalies.length} state anomaly(ies) cleanly.”`,
  };

  return {
    state: fixed,
    fixedCount: anomalies.length,
    report: `Repaired ${anomalies.length} anomaly(ies): ${anomalies.map((a) => a.fixSummary).join(' ')}`,
  };
}
