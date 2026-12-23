/**
 * Civic Roles & Patronage Engine — gives concrete mechanical purpose to every
 * autonomous Citizen role (`AutonomousAgentRole`) and live target readiness to
 * every Operative Cadre specialist (`OperativeRoleId`).
 *
 * Three-tier differentiation across the Imperium:
 *   1. Citizens (autonomousAgents)  — individual bonds, 11 civic role services &
 *      bonded passive dividends.
 *   2. Operative Cadre (operatives) — permanent solo staff running one doctrine
 *      role automatically each cycle.
 *   3. Swarms (swarms)              — multi-agent BFT task forces executing
 *      coordinated operations, handoffs & Language Forge.
 *
 * Pure, React-free, save-safe.
 */
import type {
  AutonomousAgent,
  AutonomousAgentRole,
  CampaignState,
  Operative,
  OperativeRoleId,
  PolityChronicleEntry,
} from './types';
import { projectAetherCycle } from './aetherCycle';
import { ZERSETZUNG_TECHNIQUES } from './propagandaEngine';
import { zersetzerTarget, zersetzerTechniqueId } from './operativeEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const fin = (v: unknown, fallback = 0) =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

export type CitizenRoleCircle = 'guild' | 'curia' | 'shadow';

export interface CitizenRoleSpec {
  role: AutonomousAgentRole;
  circle: CitizenRoleCircle;
  shortTitle: string;
  dividendLabel: string;
  serviceTitle: string;
  serviceSummary: string;
}

export const CITIZEN_ROLE_SPECS: Record<AutonomousAgentRole, CitizenRoleSpec> = {
  // Guilds (economy, household morale, energy, arena, granary)
  civis_merchant: {
    role: 'civis_merchant',
    circle: 'guild',
    shortTitle: 'Guild Factor',
    dividendLabel: '+8 DA/cyc',
    serviceTitle: 'Broker Guild Cargo',
    serviceSummary: '+65 DA & +2 Sovereign Gold',
  },
  bartender: {
    role: 'bartender',
    circle: 'guild',
    shortTitle: 'Tavern Keeper',
    dividendLabel: '-2 Grievance/cyc',
    serviceTitle: 'Host Patrician Round',
    serviceSummary: '-12 Grievance, +8 Children Happy, +15 DA',
  },
  chemist: {
    role: 'chemist',
    circle: 'guild',
    shortTitle: 'Nocturne Distiller',
    dividendLabel: '+5 Energy/cyc',
    serviceTitle: 'Synthesize Aether Batch',
    serviceSummary: '+25 Energy & -8 Vice Heat',
  },
  civis_gladiator: {
    role: 'civis_gladiator',
    circle: 'guild',
    shortTitle: 'Ludus Veteran',
    dividendLabel: '+3 Fervor/cyc',
    serviceTitle: 'Drill Arena Retinue',
    serviceSummary: '+30 XP & +8 Crowd Fervor',
  },
  manciparius: {
    role: 'manciparius',
    circle: 'guild',
    shortTitle: 'Pen Factor',
    dividendLabel: '+8 Grain/cyc',
    serviceTitle: 'Consign Frontier Grain',
    serviceSummary: '+30 Grain & +35 DA',
  },
  // Curia (legitimacy, suspicion, treasury, opposition, ethics)
  vetting_agent: {
    role: 'vetting_agent',
    circle: 'curia',
    shortTitle: 'Examinator Junior',
    dividendLabel: '-2 Suspicion/cyc',
    serviceTitle: 'Seal Loyalty Vouch',
    serviceSummary: '-12 Imperial Suspicion & +4 Ethics',
  },
  legifer: {
    role: 'legifer',
    circle: 'curia',
    shortTitle: 'Curia Drafter',
    dividendLabel: '+6 Fiscus/cyc',
    serviceTitle: 'File Statutory Brief',
    serviceSummary: '+3% Dominance & -1 Ethical Debt',
  },
  consiliarius_legalis: {
    role: 'consiliarius_legalis',
    circle: 'curia',
    shortTitle: 'Legal Councillor',
    dividendLabel: '-1% Opp/cyc',
    serviceTitle: 'Quash Opposition Writ',
    serviceSummary: '-7% Opposition Power',
  },
  consiliarius_ethicorum: {
    role: 'consiliarius_ethicorum',
    circle: 'curia',
    shortTitle: 'Ethics Councillor',
    dividendLabel: '+2 Ethics/cyc',
    serviceTitle: 'Publish Clemency Audit',
    serviceSummary: '+10 Ethics & -2 Ethical Debt',
  },
  consiliarius_integritatis: {
    role: 'consiliarius_integritatis',
    circle: 'curia',
    shortTitle: 'Audit Councillor',
    dividendLabel: '+10 AMS/cyc',
    serviceTitle: 'Recover Fiscus Leakage',
    serviceSummary: '+80 Imperial Treasury & +35 DA',
  },
  // Shadow (state control, scandals)
  custos_umbrae: {
    role: 'custos_umbrae',
    circle: 'shadow',
    shortTitle: 'Manus Velium Agent',
    dividendLabel: '+2 Control/cyc',
    serviceTitle: 'Unearth Faction Scandal',
    serviceSummary: 'Exposes next rival scandal (or +75 DA hush-money)',
  },
};

export const CITIZEN_SERVICE_RETAINER_DA = 40;
const MAX_PATRONS_PER_ROLE = 3;
const GRAIN_CAP = 10_000;

/** Safe role metadata lookup; unknown or forged roles fall back to Guild Factor. */
export function getCitizenRoleSpec(role: string | undefined): CitizenRoleSpec {
  if (role && role in CITIZEN_ROLE_SPECS) {
    return CITIZEN_ROLE_SPECS[role as AutonomousAgentRole];
  }
  return CITIZEN_ROLE_SPECS.civis_merchant;
}

/**
 * A citizen only pays passive per-cycle role dividends once actively bonded
 * (Confidant / Sworn Partner) or wed as the sovereign's spouse. Seeded
 * Acquaintances and Friends never cause background drift on fresh campaigns.
 */
export function isCitizenPatronBonded(campaign: CampaignState, agent: AutonomousAgent): boolean {
  if (campaign.dynasty?.spouseAgentId === agent.id) return true;
  const bond = agent.relationship?.bondStatus;
  return bond === 'Confidant' || bond === 'Sworn Partner';
}

function countBondedByRole(campaign: CampaignState): {
  total: number;
  counts: Partial<Record<AutonomousAgentRole, number>>;
} {
  let total = 0;
  const counts: Partial<Record<AutonomousAgentRole, number>> = {};
  for (const agent of campaign.autonomousAgents ?? []) {
    if (!isCitizenPatronBonded(campaign, agent)) continue;
    total += 1;
    const role = getCitizenRoleSpec(agent.role).role;
    counts[role] = Math.min(MAX_PATRONS_PER_ROLE, (counts[role] ?? 0) + 1);
  }
  return { total, counts };
}

/** Aggregate human-readable passive dividend summary for the Citizens header bar. */
export function summarizeCivicPatronage(campaign: CampaignState): {
  bondedCount: number;
  activeDividends: string[];
} {
  const { total, counts } = countBondedByRole(campaign);
  const lines: string[] = [];
  if (counts.civis_merchant) lines.push(`+${counts.civis_merchant * 8} DA`);
  if (counts.bartender) lines.push(`-${counts.bartender * 2} Grievance`);
  if (counts.chemist) lines.push(`+${counts.chemist * 5} Energy`);
  if (counts.civis_gladiator) lines.push(`+${counts.civis_gladiator * 3} Fervor`);
  if (counts.manciparius) lines.push(`+${counts.manciparius * 8} Grain`);
  if (counts.vetting_agent) lines.push(`-${counts.vetting_agent * 2} Suspicion`);
  if (counts.legifer) lines.push(`+${counts.legifer * 6} Fiscus`);
  if (counts.consiliarius_legalis) lines.push(`-${counts.consiliarius_legalis}% Opp`);
  if (counts.consiliarius_ethicorum) lines.push(`+${counts.consiliarius_ethicorum * 2} Ethics`);
  if (counts.consiliarius_integritatis) lines.push(`+${counts.consiliarius_integritatis * 10} AMS`);
  if (counts.custos_umbrae) lines.push(`+${counts.custos_umbrae * 2} Control`);
  return { bondedCount: total, activeDividends: lines };
}

/**
 * Apply passive per-cycle role dividends for all bonded citizens (capped at 3
 * patrons per role). Returns the exact same campaign reference when no citizen
 * is bonded so baseline tests and unbonded campaigns see zero drift.
 */
export function applyBondedCitizenDividends(campaign: CampaignState): CampaignState {
  const { total, counts } = countBondedByRole(campaign);
  if (total === 0) return campaign;

  const capacity = Math.max(0, projectAetherCycle(campaign).capacity);
  let nextDinarii = fin(campaign.dinarii);
  let nextEnergy = fin(campaign.energyStockpile);
  let nextFood = fin(campaign.foodStockpile);
  let nextSuspicion = fin(campaign.imperialSuspicion);
  let nextImperialTreasury = fin(campaign.imperialTreasury);
  let nextOpposition = fin(campaign.oppositionPower);
  let nextEthics = fin(campaign.ethicalScore);
  let nextAms = fin(campaign.amsTreasury);
  let nextControl = fin(campaign.stateControl);
  let nextSpouseState = campaign.spouseState;
  let nextArenaRecord = campaign.arenaRecord;

  if (counts.civis_merchant) nextDinarii += counts.civis_merchant * 8;
  if (counts.bartender && nextSpouseState) {
    nextSpouseState = {
      ...nextSpouseState,
      grievance: clamp(fin(nextSpouseState.grievance) - counts.bartender * 2, 0, 100),
    };
  }
  if (counts.chemist) {
    nextEnergy = clamp(nextEnergy + counts.chemist * 5, 0, Math.max(capacity, nextEnergy));
  }
  if (counts.civis_gladiator && nextArenaRecord) {
    nextArenaRecord = {
      ...nextArenaRecord,
      crowdFervor: clamp(fin(nextArenaRecord.crowdFervor) + counts.civis_gladiator * 3, 0, 100),
    };
  }
  if (counts.manciparius) {
    nextFood = clamp(nextFood + counts.manciparius * 8, 0, GRAIN_CAP);
  }
  if (counts.vetting_agent) {
    nextSuspicion = clamp(nextSuspicion - counts.vetting_agent * 2, 0, 100);
  }
  if (counts.legifer) {
    nextImperialTreasury += counts.legifer * 6;
  }
  if (counts.consiliarius_legalis) {
    nextOpposition = clamp(nextOpposition - counts.consiliarius_legalis, 0, 100);
  }
  if (counts.consiliarius_ethicorum) {
    nextEthics = clamp(nextEthics + counts.consiliarius_ethicorum * 2, -100, 100);
  }
  if (counts.consiliarius_integritatis) {
    nextAms += counts.consiliarius_integritatis * 10;
  }
  if (counts.custos_umbrae) {
    nextControl = clamp(nextControl + counts.custos_umbrae * 2, 0, 100);
  }

  return {
    ...campaign,
    dinarii: nextDinarii,
    energyStockpile: nextEnergy,
    foodStockpile: nextFood,
    imperialSuspicion: nextSuspicion,
    imperialTreasury: nextImperialTreasury,
    oppositionPower: nextOpposition,
    ethicalScore: nextEthics,
    amsTreasury: nextAms,
    stateControl: nextControl,
    ...(nextSpouseState !== campaign.spouseState ? { spouseState: nextSpouseState } : {}),
    ...(nextArenaRecord !== campaign.arenaRecord ? { arenaRecord: nextArenaRecord } : {}),
  };
}

/** Check whether the sovereign may invoke this citizen's active role service this cycle. */
export function canCallCitizenRoleService(
  campaign: CampaignState,
  agent: AutonomousAgent
): { allowed: boolean; usesFavor: boolean; costDa: number; reason: string } {
  if (agent.lastServiceCycle === campaign.cycle) {
    return {
      allowed: false,
      usesFavor: false,
      costDa: 0,
      reason: 'Already called upon this citizen this cycle.',
    };
  }
  const favors = fin(agent.relationship?.owedFavors);
  if (favors > 0) {
    return {
      allowed: true,
      usesFavor: true,
      costDa: 0,
      reason: 'Consumes 1 Owed Favor',
    };
  }
  const aff = fin(agent.relationship?.affinity);
  if (isCitizenPatronBonded(campaign, agent) || aff >= 25) {
    const canPay = fin(campaign.dinarii) >= CITIZEN_SERVICE_RETAINER_DA;
    return {
      allowed: canPay,
      usesFavor: false,
      costDa: CITIZEN_SERVICE_RETAINER_DA,
      reason: canPay
        ? `${CITIZEN_SERVICE_RETAINER_DA} DA patronage retainer`
        : `Requires ${CITIZEN_SERVICE_RETAINER_DA} DA (or 1 Owed Favor)`,
    };
  }
  return {
    allowed: false,
    usesFavor: false,
    costDa: CITIZEN_SERVICE_RETAINER_DA,
    reason: 'Reach 25+ Affinity or earn an Owed Favor first.',
  };
}

/** Invoke a citizen's unique civic role service (once per citizen per cycle). */
export function callCitizenRoleService(
  campaign: CampaignState,
  agentId: string
): { state: CampaignState; ok: boolean; message: string } {
  const agent = (campaign.autonomousAgents ?? []).find((a) => a.id === agentId);
  if (!agent) {
    return { state: campaign, ok: false, message: 'Citizen not found.' };
  }
  const gate = canCallCitizenRoleService(campaign, agent);
  if (!gate.allowed) {
    return { state: campaign, ok: false, message: gate.reason };
  }

  const spec = getCitizenRoleSpec(agent.role);
  const capacity = Math.max(0, projectAetherCycle(campaign).capacity);
  let state: CampaignState = {
    ...campaign,
    dinarii: gate.usesFavor ? fin(campaign.dinarii) : fin(campaign.dinarii) - gate.costDa,
  };
  let detail = '';

  switch (spec.role) {
    case 'civis_merchant':
      state = {
        ...state,
        dinarii: fin(state.dinarii) + 65,
        resources: {
          ...state.resources,
          sovereignGold: fin(state.resources?.sovereignGold) + 2,
        },
      };
      detail = '+65 DA & +2 Sovereign Gold';
      break;
    case 'bartender': {
      state = {
        ...state,
        dinarii: fin(state.dinarii) + 15,
        ...(state.spouseState
          ? {
              spouseState: {
                ...state.spouseState,
                grievance: clamp(fin(state.spouseState.grievance) - 12, 0, 100),
                childrenHappy: clamp(fin(state.spouseState.childrenHappy, 50) + 8, 0, 100),
              },
            }
          : {}),
      };
      detail = state.spouseState
        ? '-12 Spouse Grievance, +8 Children Happy & +15 DA'
        : '+15 DA (no married household yet)';
      break;
    }
    case 'chemist': {
      const gained = Math.min(25, Math.max(0, capacity - fin(state.energyStockpile)));
      state = {
        ...state,
        energyStockpile: clamp(fin(state.energyStockpile) + 25, 0, Math.max(capacity, fin(state.energyStockpile))),
        ...(state.viceState
          ? {
              viceState: {
                ...state.viceState,
                heat: clamp(fin(state.viceState.heat) - 8, 0, 100),
              },
            }
          : {}),
      };
      detail = `+${gained > 0 ? gained : 0} Energy${state.viceState ? ' & -8 Vice Heat' : ''}`;
      break;
    }
    case 'civis_gladiator': {
      const baseRecord = state.arenaRecord ?? {
        tournamentsHeld: 0,
        tournamentsWon: 0,
        spectacleHigh: 0,
        crowdFervor: 0,
      };
      state = {
        ...state,
        xp: fin(state.xp) + 30,
        arenaRecord: {
          ...baseRecord,
          crowdFervor: clamp(fin(baseRecord.crowdFervor) + 8, 0, 100),
        },
      };
      detail = '+30 XP & +8 Crowd Fervor';
      break;
    }
    case 'manciparius': {
      state = {
        ...state,
        foodStockpile: clamp(fin(state.foodStockpile) + 30, 0, GRAIN_CAP),
        dinarii: fin(state.dinarii) + 35,
      };
      detail = '+30 Grain & +35 DA';
      break;
    }
    case 'vetting_agent':
      state = {
        ...state,
        imperialSuspicion: clamp(fin(state.imperialSuspicion) - 12, 0, 100),
        ethicalScore: clamp(fin(state.ethicalScore) + 4, -100, 100),
      };
      detail = '-12 Imperial Suspicion & +4 Ethics';
      break;
    case 'legifer':
      state = {
        ...state,
        dominance: clamp(fin(state.dominance) + 3, 0, 100),
        alignment: {
          ...state.alignment,
          ethicalDebt: clamp(fin(state.alignment?.ethicalDebt) - 1, 0, 30),
        },
      };
      detail = '+3% Dominance & -1 Ethical Debt';
      break;
    case 'consiliarius_legalis':
      state = {
        ...state,
        oppositionPower: clamp(fin(state.oppositionPower) - 7, 0, 100),
      };
      detail = '-7% Opposition Power';
      break;
    case 'consiliarius_ethicorum':
      state = {
        ...state,
        ethicalScore: clamp(fin(state.ethicalScore) + 10, -100, 100),
        alignment: {
          ...state.alignment,
          ethicalDebt: clamp(fin(state.alignment?.ethicalDebt) - 2, 0, 30),
        },
      };
      detail = '+10 Ethics & -2 Ethical Debt';
      break;
    case 'consiliarius_integritatis':
      state = {
        ...state,
        imperialTreasury: fin(state.imperialTreasury) + 80,
        dinarii: fin(state.dinarii) + 35,
      };
      detail = '+80 Imperial Treasury & +35 DA';
      break;
    case 'custos_umbrae': {
      const targetIdx = (state.rivalFactions ?? []).findIndex((f) => !f.scandal?.discovered);
      if (targetIdx >= 0) {
        const target = state.rivalFactions[targetIdx];
        const nextFactions = state.rivalFactions.map((f, idx) =>
          idx === targetIdx
            ? { ...f, scandal: { ...f.scandal, discovered: true } }
            : f
        );
        state = {
          ...state,
          rivalFactions: nextFactions,
          stats: {
            ...state.stats,
            scandalsUncovered: fin(state.stats?.scandalsUncovered) + 1,
          },
        };
        detail = `Discovered scandal on ${target.leaderName}`;
      } else {
        state = { ...state, dinarii: fin(state.dinarii) + 75 };
        detail = 'All scandals exposed (+75 DA hush-money)';
      }
      break;
    }
  }

  const nextAgents = state.autonomousAgents.map((a) =>
    a.id === agentId
      ? {
          ...a,
          lastServiceCycle: campaign.cycle,
          completedMissions: fin(a.completedMissions) + 1,
          relationship: {
            ...a.relationship,
            owedFavors: gate.usesFavor ? Math.max(0, fin(a.relationship?.owedFavors) - 1) : fin(a.relationship?.owedFavors),
            lastInteraction: `${spec.serviceTitle} (${detail})`,
          },
        }
      : a
  );

  const paymentLabel = gate.usesFavor ? '1 Favor' : `${gate.costDa} DA`;
  const entry: PolityChronicleEntry = {
    id: `chron_srv_${agent.id}_${campaign.cycle}_${Date.now()}`,
    cycle: campaign.cycle,
    tick: fin(campaign.polityTick),
    speakers: [agent.name],
    kind: 'civic_life',
    headline: `${agent.name} — ${spec.serviceTitle}`,
    body: `Called upon ${spec.shortTitle} (${paymentLabel}): ${detail}.`,
    clauseRef: agent.clauseRef,
  };

  const message = `${agent.name} performed ${spec.serviceTitle} (${detail}).`;
  return {
    state: {
      ...state,
      autonomousAgents: nextAgents,
      polityChronicle: [entry, ...(state.polityChronicle ?? [])].slice(0, 28),
      markusBriefing: `“${message}”`,
    },
    ok: true,
    message,
  };
}

/** Live world-target readiness for Operative Cadre specialists (matches operativeEngine.ts). */
export interface OperativeReadiness {
  ready: boolean;
  targetLabel: string;
  /** Recurring per-cycle cost, for autonomous roles whose next strike has a price. */
  cycleCostDinarii?: number;
  /** The technique the autonomous operative will use on its next run. */
  techniqueName?: string;
  /** The person the operative will strike, when the target is a named leader. */
  targetName?: string;
}

export function describeOperativeReadiness(
  campaign: CampaignState,
  roleId: OperativeRoleId,
  operative?: Operative
): OperativeReadiness {
  switch (roleId) {
    case 'interrogator':
    case 'executioner': {
      const count = (campaign.prisoners ?? []).filter((p) => !p.broken).length;
      return count > 0
        ? { ready: true, targetLabel: `${count} unbroken captive${count === 1 ? '' : 's'}` }
        : { ready: false, targetLabel: 'No unbroken captives' };
    }
    case 'eugenicist': {
      const count = (campaign.slaves ?? []).filter(
        (s) => fin(s.health) > 0 && fin(s.geneticTier) < 3
      ).length;
      return count > 0
        ? { ready: true, targetLabel: `${count} slave${count === 1 ? '' : 's'} (< tier 3)` }
        : { ready: false, targetLabel: 'No eligible slaves' };
    }
    case 'psychiatrist': {
      const troubledHeirs = (campaign.dynasty?.heirs ?? []).filter(
        (h) => Boolean(h.disorder) || fin(h.psyche, 100) < 40
      ).length;
      const inmates = (campaign.asylumInmates ?? []).length;
      const total = troubledHeirs + inmates;
      return total > 0
        ? { ready: true, targetLabel: `${total} subject${total === 1 ? '' : 's'}` }
        : { ready: false, targetLabel: 'No troubled heirs/inmates' };
    }
    case 'saboteur':
    case 'spy_handler': {
      const count = (campaign.nations ?? []).filter(
        (n) => n.stance !== 'allied' && n.stance !== 'subjugated'
      ).length;
      return count > 0
        ? { ready: true, targetLabel: `${count} hostile/neutral nation${count === 1 ? '' : 's'}` }
        : { ready: false, targetLabel: 'No non-allied targets' };
    }
    case 'propagandist':
    case 'diplomat': {
      const count = (campaign.nations ?? []).filter((n) => n.stance !== 'subjugated').length;
      return count > 0
        ? { ready: true, targetLabel: `${count} nation${count === 1 ? '' : 's'}` }
        : { ready: false, targetLabel: 'All nations subjugated' };
    }
    case 'zersetzung': {
      // Wave 81 (W2-KINDS-04) — the readiness badge must quote the standing
      // order: the named technique's price and the named faction, and a gone
      // ordered target reads as idle instead of silently re-targeting.
      const techniqueId = zersetzerTechniqueId(operative);
      const technique = ZERSETZUNG_TECHNIQUES.find((t) => t.id === techniqueId);
      const cost = technique?.costDinarii ?? 65;
      const techniqueName = technique?.name ?? 'Pebble Counters';
      const target = zersetzerTarget(campaign, operative);
      const targetName = target
        ? `${target.leaderTitle} ${target.leaderName}`.trim() || target.name
        : undefined;
      if (operative?.targetId && !target) {
        return {
          ready: false,
          targetLabel: 'Ordered faction gone',
          cycleCostDinarii: cost,
          techniqueName,
        };
      }
      if (!target) {
        return {
          ready: false,
          targetLabel: 'All factions disenfranchised',
          cycleCostDinarii: cost,
          techniqueName,
        };
      }
      if (fin(campaign.dinarii) < cost) {
        return {
          ready: false,
          targetLabel: `Needs ${cost} DA`,
          cycleCostDinarii: cost,
          techniqueName,
          targetName,
        };
      }
      const activeCount = (campaign.rivalFactions ?? []).filter((f) => !f.disenfranchised).length;
      return {
        ready: true,
        targetLabel: operative?.targetId
          ? 'Ordered target'
          : `${activeCount} active faction${activeCount === 1 ? '' : 's'}`,
        cycleCostDinarii: cost,
        techniqueName,
        targetName,
      };
    }
  }
}
