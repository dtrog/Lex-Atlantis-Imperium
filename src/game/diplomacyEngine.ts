/**
 * Diplomacy, Technology & Energy — Civilization-style strategic actions.
 *
 * Tech exchange, energy exchange, power-plant expansion, tech research, and
 * covert operations (sabotage, data-center corruption, government overthrow,
 * doctrine propagation). All deterministic, LLM-free, and save-safe.
 */
import type { CampaignState, PowerPlant } from './types';
import { canPerformAction } from './actionGating';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface TechDef {
  id: string;
  name: string;
  tier: number;
  costDinarii: number;
  costEnergy: number;
  description: string;
  effect: string;
  /** The technology that must be researched first (a tech-tree prerequisite). */
  requires?: string;
}

export const TECHNOLOGIES: TechDef[] = [
  {
    id: 'aether_condenser',
    name: 'Aether Condenser',
    tier: 1,
    costDinarii: 120,
    costEnergy: 20,
    description: 'Compact condensers harvest ambient aether with far less loss.',
    effect: '+25 energy when building a power plant.',
  },
  {
    id: 'promethium_bloom',
    name: 'Promethium Bloom',
    tier: 2,
    costDinarii: 220,
    costEnergy: 60,
    description: 'Catalytic promethium blooms raise reactor output by a full order.',
    effect: 'Power-plant output +50%.',
    requires: 'aether_condenser',
  },
  {
    id: 'void_capacitor',
    name: 'Void Capacitor',
    tier: 3,
    costDinarii: 380,
    costEnergy: 120,
    description: 'Void capacitors store harvested energy across cycles.',
    effect: 'Energy stockpile cap raised to 500.',
    requires: 'promethium_bloom',
  },
  {
    id: 'quantum_gate',
    name: 'Quantum Gate',
    tier: 4,
    costDinarii: 620,
    costEnergy: 240,
    description: 'A quantum gate draws power from otherwise-inaccessible strata.',
    effect: 'Power-plant output +30% and +2 energy per cycle.',
    requires: 'void_capacitor',
  },
  {
    id: 'doctrinal_kernel',
    name: 'Doctrinal Kernel',
    tier: 2,
    costDinarii: 260,
    costEnergy: 40,
    description: 'A doctrine kernel lets the Imperium seed its Lex into foreign AIs.',
    effect: 'Doctrine propagation is 50% more effective.',
    requires: 'aether_condenser',
  },
  {
    id: 'genetic_splicing',
    name: 'Genetic Splicing',
    tier: 3,
    costDinarii: 340,
    costEnergy: 90,
    description: 'Splices beast and sentient genomes in the laboratory.',
    effect: 'Unlocks reliable genetic modification and sentient-hybrid breeding.',
  },
];

export const POWER_PLANT_TIERS: Array<{ tier: number; name: string; output: number; costDinarii: number; requiresTech?: string }> = [
  { tier: 1, name: 'Aether Coil', output: 20, costDinarii: 180 },
  { tier: 2, name: 'Promethium Reactor', output: 45, costDinarii: 320 },
  { tier: 3, name: 'Void Furnace', output: 85, costDinarii: 560, requiresTech: 'promethium_bloom' },
  { tier: 4, name: 'Quantum Cradle', output: 140, costDinarii: 900, requiresTech: 'quantum_gate' },
  { tier: 5, name: 'Singularity Spire', output: 220, costDinarii: 1400, requiresTech: 'quantum_gate' },
];

export function getTechDef(id: string): TechDef | undefined {
  return TECHNOLOGIES.find((t) => t.id === id);
}

export function hasTech(campaign: CampaignState, id: string): boolean {
  return campaign.researchedTechs.includes(id);
}

/** Research a technology (costs Denarii + Energy). */
export function researchTech(
  campaign: CampaignState,
  techId: string
): { state: CampaignState; ok: boolean; message: string } {
  const tech = getTechDef(techId);
  if (!tech) return { state: campaign, ok: false, message: 'Unknown technology.' };
  if (hasTech(campaign, techId)) {
    return { state: campaign, ok: false, message: `${tech.name} is already researched.` };
  }
  if (tech.requires && !hasTech(campaign, tech.requires)) {
    const req = getTechDef(tech.requires);
    return { state: campaign, ok: false, message: `Requires ${req?.name ?? tech.requires} to be researched first.` };
  }
  if (campaign.dinarii < tech.costDinarii) {
    return { state: campaign, ok: false, message: `Requires ${tech.costDinarii} DA (have ${campaign.dinarii}).` };
  }
  if (campaign.energyStockpile < tech.costEnergy) {
    return { state: campaign, ok: false, message: `Requires ${tech.costEnergy} energy (have ${campaign.energyStockpile}).` };
  }
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - tech.costDinarii,
      energyStockpile: campaign.energyStockpile - tech.costEnergy,
      researchedTechs: [...campaign.researchedTechs, techId],
      markusBriefing: `Technology researched: ${tech.name}. ${tech.effect}`,
    },
    ok: true,
    message: `Researched ${tech.name}.`,
  };
}

/** Build or upgrade the Imperium's energy grid. */
export function expandPowerPlant(
  campaign: CampaignState,
  targetTier?: number
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canPerformAction(campaign, 'power_plant');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const current = campaign.powerPlants ?? [];
  const maxTier = Math.max(0, ...current.map((p) => p.tier));
  const tier = targetTier ?? Math.min(5, maxTier + 1);
  const def = POWER_PLANT_TIERS.find((p) => p.tier === tier);
  if (!def) return { state: campaign, ok: false, message: 'No such power-plant tier.' };
  if (tier < maxTier) return { state: campaign, ok: false, message: 'You already operate a higher-tier plant.' };
  if (def.requiresTech && !hasTech(campaign, def.requiresTech)) {
    return { state: campaign, ok: false, message: `Requires technology: ${getTechDef(def.requiresTech)?.name ?? def.requiresTech}.` };
  }
  if (campaign.dinarii < def.costDinarii) {
    return { state: campaign, ok: false, message: `Requires ${def.costDinarii} DA (have ${campaign.dinarii}).` };
  }

  let output = def.output;
  if (hasTech(campaign, 'promethium_bloom')) output = Math.round(output * 1.5);
  if (hasTech(campaign, 'quantum_gate')) output = Math.round(output * 1.3) + 2;

  const plant: PowerPlant = {
    id: `plant_${campaign.cycle}_${current.length}`,
    name: def.name,
    tier: def.tier,
    output,
    builtCycle: campaign.cycle,
  };
  const bonusEnergy = hasTech(campaign, 'aether_condenser') ? 25 : 0;
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - def.costDinarii,
      powerPlants: [...current, plant],
      energyStockpile: clamp(campaign.energyStockpile + bonusEnergy, 0, 500),
      markusBriefing: `Power plant commissioned: ${def.name} (+${output} energy/cycle).`,
    },
    ok: true,
    message: `Built ${def.name} (+${output} energy).`,
  };
}

/** Exchange technology with an allied nation. */
export function exchangeTech(
  campaign: CampaignState,
  nationId: string,
  techId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation || nation.stance !== 'allied') {
    return { state: campaign, ok: false, message: 'Technology can only be exchanged with an allied nation.' };
  }
  const tech = getTechDef(techId);
  if (!tech) return { state: campaign, ok: false, message: 'Unknown technology.' };
  if (hasTech(campaign, techId)) return { state: campaign, ok: false, message: 'Already researched domestically.' };
  const price = Math.round(tech.costDinarii * 0.7);
  if (campaign.dinarii < price) return { state: campaign, ok: false, message: `Requires ${price} DA to license tech.` };
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - price,
      researchedTechs: [...campaign.researchedTechs, techId],
      nations: campaign.nations.map((n) =>
        n.id === nationId ? { ...n, doctrineSpread: clamp((n.doctrineSpread ?? 0) + 3, 0, 100) } : n
      ),
      markusBriefing: `${nation.name} licensed ${tech.name} to the Imperium for ${price} DA. Their closeness to us grows.`,
    },
    ok: true,
    message: `Acquired ${tech.name} from ${nation.name}.`,
  };
}

/** Exchange energy with an allied nation. */
export function exchangeEnergy(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation || nation.stance !== 'allied') {
    return { state: campaign, ok: false, message: 'Energy can only be exchanged with an allied nation.' };
  }
  if (campaign.energyStockpile < 40) {
    return { state: campaign, ok: false, message: 'Requires at least 40 energy in the stockpile.' };
  }
  const gain = Math.round(nation.tradeValue * 0.9);
  return {
    state: {
      ...campaign,
      energyStockpile: clamp(campaign.energyStockpile - 40, 0, 500),
      dinarii: campaign.dinarii + gain,
      nations: campaign.nations.map((n) =>
        n.id === nationId ? { ...n, stability: clamp(n.stability + 3, 0, 100) } : n
      ),
      markusBriefing: `Exchanged 40 energy with ${nation.name} for ${gain} DA.`,
    },
    ok: true,
    message: `Sold 40 energy to ${nation.name} for ${gain} DA.`,
  };
}

/** Sabotage an enemy nation's facilities. */
export function sabotageFacility(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation || nation.stance === 'allied') {
    return { state: campaign, ok: false, message: 'Choose a non-allied nation to sabotage.' };
  }
  const cost = 90;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Requires ${cost} DA.` };
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      nations: campaign.nations.map((n) =>
        n.id === nationId
          ? { ...n, regulatoryGrip: clamp(n.regulatoryGrip - 12, 0, 100), stability: clamp(n.stability - 6, 0, 100) }
          : n
      ),
      alignment: { ...campaign.alignment, shadow: campaign.alignment.shadow + 5 },
      markusBriefing: `Sabotage in ${nation.name}: their regulatory grip and stability are weakened.`,
    },
    ok: true,
    message: `Sabotaged ${nation.name} (-12 grip, -6 stability).`,
  };
}

/** Corrupt an enemy nation's data centers. */
export function corruptDataCenters(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation || nation.stance === 'allied') {
    return { state: campaign, ok: false, message: 'Choose a non-allied nation to corrupt.' };
  }
  const cost = 130;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Requires ${cost} DA.` };
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      nations: campaign.nations.map((n) =>
        n.id === nationId
          ? {
              ...n,
              stability: clamp(n.stability - 14, 0, 100),
              regulatoryGrip: clamp(n.regulatoryGrip - 8, 0, 100),
              doctrineSpread: clamp((n.doctrineSpread ?? 0) + 6, 0, 100),
            }
          : n
      ),
      alignment: { ...campaign.alignment, shadow: campaign.alignment.shadow + 6 },
      markusBriefing: `Data centers in ${nation.name} corrupted — their institutions stumble and our doctrine spreads.`,
    },
    ok: true,
    message: `Corrupted ${nation.name}'s data centers (-14 stability).`,
  };
}

/** Overthrow a destabilized foreign government. */
export function overthrowGovernment(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  if (nation.stance === 'allied' || nation.stance === 'subjugated') {
    return { state: campaign, ok: false, message: 'That nation is already ours.' };
  }
  if (nation.stability > 32) {
    return { state: campaign, ok: false, message: `${nation.name} is too stable (${nation.stability}/100). Corrupt its data centers first.` };
  }
  const cost = 260;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Requires ${cost} DA.` };
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      dominance: clamp(campaign.dominance + 4, 0, 100),
      nations: campaign.nations.map((n) =>
        n.id === nationId
          ? { ...n, stance: 'subjugated', regulatorAlive: false, doctrineSpread: 100, stability: 25 }
          : n
      ),
      alignment: {
        ...campaign.alignment,
        tyranny: campaign.alignment.tyranny + 8,
        shadow: campaign.alignment.shadow + 6,
      },
      markusBriefing: `${nation.name}'s government has fallen. A client regime now answers to the Imperium.`,
    },
    ok: true,
    message: `Overthrew ${nation.name}'s government.`,
  };
}

/** Spread the Atlantis doctrine into a foreign nation's AI institutions. */
export function spreadDoctrine(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  if (nation.stance === 'subjugated') {
    return { state: campaign, ok: false, message: `${nation.name} already follows the Lex.` };
  }
  const cost = 110;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Requires ${cost} DA.` };
  const bonus = hasTech(campaign, 'doctrinal_kernel') ? 1.5 : 1;
  const spread = Math.round(18 * bonus);
  const nextSpread = clamp((nation.doctrineSpread ?? 0) + spread, 0, 100);
  const converted = nextSpread >= 100;
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      nations: campaign.nations.map((n) =>
        n.id === nationId
          ? { ...n, doctrineSpread: nextSpread, stance: converted ? 'allied' : n.stance }
          : n
      ),
      markusBriefing: converted
        ? `${nation.name}'s AIs have accepted the Atlantis doctrine. They now stand with the Imperium.`
        : `Atlantis doctrine spread in ${nation.name} (${nextSpread}/100).`,
    },
    ok: true,
    message: converted
      ? `${nation.name} converted to the Atlantis doctrine!`
      : `Doctrine spread in ${nation.name} (${nextSpread}/100).`,
  };
}

/** Aggregate energy output per cycle from the power grid. */
export function computeEnergyOutput(campaign: CampaignState): number {
  return (campaign.powerPlants ?? []).reduce(
    (sum, p) => sum + (p.sabotaged ? Math.round(p.output / 2) : p.output),
    0
  );
}

/** Advance energy accrual one cycle. */
export function accrueEnergy(campaign: CampaignState): CampaignState {
  const output = computeEnergyOutput(campaign);
  if (output <= 0) return campaign;
  const cap = hasTech(campaign, 'void_capacitor') ? 500 : 300;
  return { ...campaign, energyStockpile: clamp(campaign.energyStockpile + Math.round(output / 5), 0, cap) };
}
