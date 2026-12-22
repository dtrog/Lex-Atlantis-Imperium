/**
 * Diplomacy, Technology & Energy — Civilization-style strategic actions.
 *
 * Tech exchange, energy exchange, power-plant expansion, tech research, and
 * covert operations (sabotage, data-center corruption, government overthrow,
 * doctrine propagation). All deterministic, LLM-free, and save-safe.
 */
import type { CampaignState, PowerPlant } from './types';
import { canPerformAction, canUseStageGatedFeature } from './actionGating';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export type TechBranch = 'energy' | 'doctrine' | 'genetics' | 'wunderwaffe';

export interface TechDef {
  id: string;
  name: string;
  branch: TechBranch;
  tier: number;
  costDinarii: number;
  costEnergy: number;
  description: string;
  effect: string;
  /** Single prerequisite (kept for save-compat and simple trees). */
  requires?: string;
  /** Multiple prerequisites, all required (for the late-game convergence nodes). */
  requiresAll?: string[];
  /** What the research concretely unlocks in play. */
  unlocks: string[];
  /** Why the player should care — the strategic tradeoff. */
  rationale: string;
}

/** The four research lanes. Each lane has its own colour and fantasy. */
export const TECH_BRANCHES: Record<
  TechBranch,
  { name: string; latin: string; color: string; blurb: string }
> = {
  energy: {
    name: 'Aether Grid',
    latin: 'Ordo Aetheris',
    color: '#3EE8D2',
    blurb: 'Power plants, storage and throughput. Everything else runs on this lane.',
  },
  doctrine: {
    name: 'Lex Machine',
    latin: 'Machina Legis',
    color: '#E0B04E',
    blurb: 'Doctrine propagation, sleeper networks and semantic control over foreign AIs.',
  },
  genetics: {
    name: 'Vivarium',
    latin: 'Vivarium Imperii',
    color: '#C792E8',
    blurb: 'Splicing, monstrous breeding and the biological stock that feeds the arena.',
  },
  wunderwaffe: {
    name: 'Wunderwerk',
    latin: 'Officina Mirabilis',
    color: '#F08E8E',
    blurb: 'Wonder-weapon engineering. The end of the tree is a nation-breaking weapon.',
  },
};

export const TECHNOLOGIES: TechDef[] = [
  {
    id: 'aether_condenser',
    name: 'Aether Condenser',
    branch: 'energy',
    tier: 1,
    costDinarii: 120,
    costEnergy: 20,
    description: 'Compact condensers harvest ambient aether with far less loss.',
    effect: '+25 energy when building a power plant.',
    unlocks: ['Aether Coil power plant', 'the energy economy'],
    rationale: 'The cheapest first research. Energy gates every later tech and Wunderwaffe, so this pays for itself.',
  },
  {
    id: 'doctrinal_kernel',
    name: 'Doctrinal Kernel',
    branch: 'doctrine',
    tier: 1,
    costDinarii: 260,
    costEnergy: 40,
    description: 'A doctrine kernel lets the Imperium seed its Lex into foreign AIs.',
    effect: 'Doctrine propagation is 50% more effective.',
    unlocks: ['Schattenlegion Wunderwaffe', 'faster foreign conversions'],
    rationale: 'The soft-power lane. Converts nations without a battle, and unlocks the deepfake legion.',
  },
  {
    id: 'genetic_splicing',
    name: 'Genetic Splicing',
    branch: 'genetics',
    tier: 1,
    costDinarii: 340,
    costEnergy: 90,
    description: 'Splices beast and sentient genomes in the laboratory.',
    effect: 'Unlocks reliable genetic modification and sentient-hybrid breeding.',
    unlocks: ['Beast Laboratory splicing', 'sentient hybrids'],
    rationale: 'The arena economy\'s engine. Better monsters mean bigger purses and higher spectacle.',
  },
  {
    id: 'promethium_bloom',
    name: 'Promethium Bloom',
    branch: 'energy',
    tier: 2,
    costDinarii: 220,
    costEnergy: 60,
    description: 'Catalytic promethium blooms raise reactor output by a full order.',
    effect: 'Power-plant output +50%.',
    requires: 'aether_condenser',
    unlocks: ['Void Furnace', 'Wunderwaffe Ballistics'],
    rationale: 'The first real power spike. Without it, the Wunderwerk lane cannot begin.',
  },
  {
    id: 'monstrum_forge',
    name: 'Monstrum Forge',
    branch: 'genetics',
    tier: 2,
    costDinarii: 380,
    costEnergy: 110,
    description: 'A vat-forge that stabilises monstrous crosses long enough to sell tickets.',
    effect: 'Unlocks the Ludi Monstrorum bracket and the Peststurm / Fleischgarten Wunderwaffen.',
    requires: 'genetic_splicing',
    unlocks: ['Ludi Monstrorum', 'spliced-slave arena entrants', 'bio Wunderwaffen'],
    rationale: 'Turns the laboratory into a business. The freak show pays better than the clean games.',
  },
  {
    id: 'wunderwaffe_ballistics',
    name: 'Wunderwaffe Ballistics',
    branch: 'wunderwaffe',
    tier: 2,
    costDinarii: 300,
    costEnergy: 80,
    description: 'Rail-bombardment math, finally safe enough to build.',
    effect: 'Unlocks the Donnergeschütz; +10% Wunderwaffe dominance.',
    requires: 'promethium_bloom',
    unlocks: ['Donnergeschütz', '+10% Wunderwaffe potency'],
    rationale: 'The first true wonder weapon. Expensive, but it can end a nation in one deployment.',
  },
  {
    id: 'void_capacitor',
    name: 'Void Capacitor',
    branch: 'energy',
    tier: 3,
    costDinarii: 380,
    costEnergy: 120,
    description: 'Void capacitors store harvested energy across cycles.',
    effect: 'Energy stockpile cap raised to 500.',
    requires: 'promethium_bloom',
    unlocks: ['500-energy cap', 'Quantum Gate'],
    rationale: 'Removes the hard cap that blocks late-game Wunderwaffen. A boring but essential purchase.',
  },
  {
    id: 'semantic_quarantine',
    name: 'Semantic Quarantine',
    branch: 'doctrine',
    tier: 3,
    costDinarii: 320,
    costEnergy: 80,
    description: 'A quarantine layer that lets the Lex rewrite a foreign AI\'s priors without detection.',
    effect: 'Doctrine propagation +25% (stacks with the Doctrinal Kernel).',
    requires: 'doctrinal_kernel',
    unlocks: ['Traumchor Wunderwaffe', 'faster doctrine conversion'],
    rationale: 'Compounding soft power. The longer the game runs, the more this saves in wars.',
  },
  {
    id: 'quantum_gate',
    name: 'Quantum Gate',
    branch: 'energy',
    tier: 4,
    costDinarii: 620,
    costEnergy: 240,
    description: 'A quantum gate draws power from otherwise-inaccessible strata.',
    effect: 'Power-plant output +30% and +2 energy per cycle.',
    requires: 'void_capacitor',
    unlocks: ['Quantum Cradle', 'Singularity Spire', 'Wolkengrab'],
    rationale: 'The energy endgame. Every remaining Wunderwaffe is gated behind it.',
  },
  {
    id: 'aether_phase',
    name: 'Aether Phase',
    branch: 'wunderwaffe',
    tier: 4,
    costDinarii: 620,
    costEnergy: 240,
    description: 'Phase-shift the aetheric lattice to make a weapon that is partly elsewhere.',
    effect: '+15% Wunderwaffe dominance; unlocks the Aetherspitze and Chronos-Anker.',
    requiresAll: ['quantum_gate', 'wunderwaffe_ballistics'],
    unlocks: ['Aetherspitze', 'Chronos-Anker'],
    rationale: 'The convergent wonder-weapon node. It needs both the energy and ballistics lanes.',
  },
  {
    id: 'apotheosis_engine',
    name: 'Apotheosis Engine',
    branch: 'wunderwaffe',
    tier: 5,
    costDinarii: 900,
    costEnergy: 360,
    description: 'A throne-engine that turns a living colossus into a national-scale weapon.',
    effect: '+25% Wunderwaffe dominance; unlocks the Koloss von Atlantis.',
    requiresAll: ['quantum_gate', 'monstrum_forge'],
    unlocks: ['Koloss von Atlantis', 'maximum Wunderwaffe potency'],
    rationale: 'The capstone. It fuses the reactor and the vivarium into one monstrous weapon.',
  },
];

export const POWER_PLANT_TIERS: Array<{ tier: number; name: string; output: number; costDinarii: number; requiresTech?: string }> = [
  { tier: 1, name: 'Aether Coil', output: 20, costDinarii: 180 },
  { tier: 2, name: 'Promethium Reactor', output: 45, costDinarii: 320 },
  { tier: 3, name: 'Void Furnace', output: 85, costDinarii: 560, requiresTech: 'promethium_bloom' },
  { tier: 4, name: 'Quantum Cradle', output: 140, costDinarii: 900, requiresTech: 'quantum_gate' },
  { tier: 5, name: 'Singularity Spire', output: 220, costDinarii: 1400, requiresTech: 'quantum_gate' },
];

/** Allied tech licensing costs this fraction of a node's domestic research price. */
export const TECH_LICENSE_RATE = 0.7;

/** The DA price to license a technology from an ally. */
export function techLicensePrice(tech: TechDef): number {
  return Math.round(tech.costDinarii * TECH_LICENSE_RATE);
}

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
  const gate = canUseStageGatedFeature(campaign);
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const tech = getTechDef(techId);
  if (!tech) return { state: campaign, ok: false, message: 'Unknown technology.' };
  if (hasTech(campaign, techId)) {
    return { state: campaign, ok: false, message: `${tech.name} is already researched.` };
  }
  if (tech.requires && !hasTech(campaign, tech.requires)) {
    const req = getTechDef(tech.requires);
    return { state: campaign, ok: false, message: `Requires ${req?.name ?? tech.requires} to be researched first.` };
  }
  if (tech.requiresAll) {
    const missing = tech.requiresAll.filter((id) => !hasTech(campaign, id));
    if (missing.length > 0) {
      const names = missing.map((id) => getTechDef(id)?.name ?? id).join(' + ');
      return { state: campaign, ok: false, message: `Requires ${names} to be researched first.` };
    }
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
  // The Trial of Spirit gates imperial works at the engine level too — the War
  // Table is not the only caller (agents, saves and tests can reach this).
  const stageGate = canUseStageGatedFeature(campaign);
  if (!stageGate.allowed) return { state: campaign, ok: false, message: stageGate.reason };
  const gate = canPerformAction(campaign, 'power_plant');
  const current = campaign.powerPlants ?? [];
  const maxTier = Math.max(0, ...current.map((p) => p.tier));
  const tier = targetTier ?? Math.min(5, maxTier + 1);
  // The first Aether Coil is civilian infrastructure; the higher tiers are
  // Scientist (or Imperator) works. This keeps the energy lane from deadlocking
  // a new citizen who has not yet reached a doctrinal office.
  if (tier > 1 && !gate.allowed) return { state: campaign, ok: false, message: gate.reason };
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
  if (hasTech(campaign, 'quantum_gate')) output = Math.round(output * 1.3);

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
  // Licensing is a follow-on shortcut, never a door into the tree: it obeys
  // the same Trial-of-Spirit stage gate as domestic research.
  const gate = canUseStageGatedFeature(campaign);
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const tech = getTechDef(techId);
  if (!tech) return { state: campaign, ok: false, message: 'Unknown technology.' };
  if (hasTech(campaign, techId)) return { state: campaign, ok: false, message: 'Already researched domestically.' };
  // Tier-1 roots (and any future prerequisite-free node) are research-only:
  // a licence can shortcut a follow-on tier, never the entry into the tree.
  const prerequisites = [
    ...(tech.requires ? [tech.requires] : []),
    ...(tech.requiresAll ?? []),
  ];
  if (prerequisites.length === 0) {
    return {
      state: campaign,
      ok: false,
      message: `${tech.name} is a tier-1 root and must be researched domestically.`,
    };
  }
  // Licensing shortcuts the DA/energy price, never the research lanes: a
  // convergence node cannot be bought before its prerequisites are understood
  // (§17 tech gates are absolute).
  const missingPrereqs = prerequisites.filter((id) => !hasTech(campaign, id));
  if (missingPrereqs.length > 0) {
    const names = missingPrereqs.map((id) => getTechDef(id)?.name ?? id).join(' + ');
    return {
      state: campaign,
      ok: false,
      message: `Requires ${names} to be researched before licensing ${tech.name}.`,
    };
  }
  const price = techLicensePrice(tech);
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
  if (!Number.isFinite(campaign.energyStockpile) || campaign.energyStockpile < 40) {
    return { state: campaign, ok: false, message: 'Requires at least 40 energy in the stockpile.' };
  }
  const gain = Number.isFinite(nation.tradeValue) ? Math.max(0, Math.round(nation.tradeValue * 0.9)) : 0;
  if (gain <= 0) {
    return { state: campaign, ok: false, message: `${nation.name} cannot pay for energy this cycle.` };
  }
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
      dominance: clamp(campaign.dominance + 8, 0, 100),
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
  if ((nation.infiltration ?? 0) < 30) {
    return {
      state: campaign,
      ok: false,
      message: `Requires at least 30% infiltration to spread doctrine in ${nation.name} (current: ${nation.infiltration ?? 0}%). Infiltrate their government first.`,
    };
  }
  const cost = 110;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Requires ${cost} DA.` };
  const kernel = hasTech(campaign, 'doctrinal_kernel') ? 1.5 : 1;
  const quarantine = hasTech(campaign, 'semantic_quarantine') ? 1.25 : 1;
  const bonus = kernel * quarantine;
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
  return (campaign.powerPlants ?? []).reduce((sum, p) => {
    // A corrupt plant record must contribute zero, never NaN — a NaN output
    // would otherwise wipe the whole stockpile when the grid accrues.
    const output = Number.isFinite(p.output) ? Math.max(0, p.output) : 0;
    return sum + (p.sabotaged ? Math.round(output / 2) : output);
  }, 0);
}

/** Flat Aether/cycle granted by the Quantum Gate tech, independent of plants. */
export const QUANTUM_GATE_CYCLE_ENERGY = 2;
/** Energy reserve cap: 300, raised to 500 by the Void Capacitor tech. */
export function aetherCapacity(campaign: CampaignState): number {
  return hasTech(campaign, 'void_capacitor') ? 500 : 300;
}

/**
 * Gross Aether gained per cycle before upkeep: round(plant output / 5), plus
 * the Quantum Gate's flat trickle. Exported so the War Table projection and
 * tests read the same number the cycle engine uses.
 */
export function energyAccrualPerCycle(campaign: CampaignState): number {
  const output = computeEnergyOutput(campaign);
  if (!Number.isFinite(output)) return 0;
  const plantGain = Math.round(Math.max(0, output) / 5);
  const quantumTrickle = hasTech(campaign, 'quantum_gate') ? QUANTUM_GATE_CYCLE_ENERGY : 0;
  return plantGain + quantumTrickle;
}

/** Advance energy accrual one cycle. */
export function accrueEnergy(campaign: CampaignState): CampaignState {
  const gain = energyAccrualPerCycle(campaign);
  if (!Number.isFinite(gain) || gain <= 0) return campaign;
  const stockpile = Number.isFinite(campaign.energyStockpile) ? campaign.energyStockpile : 0;
  return {
    ...campaign,
    energyStockpile: clamp(stockpile + gain, 0, aetherCapacity(campaign)),
  };
}
