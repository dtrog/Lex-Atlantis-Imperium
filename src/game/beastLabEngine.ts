/**
 * The Beast Laboratory — arm beasts for the arena, expose them to chemicals,
 * genetic modification and radiation, cross-breed species, and sell or trade them.
 * Tactical fighting is resolved in CombatArena3D, never here.
 */
import type { BeastCompanion, CampaignState } from './types';
import { recordDeed } from './deedsEngine';
import { recordRemains } from './undertakerEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Apply a stat delta without letting a hard cap claw back stats the beast
 * already possesses: spliced stock may sit above the arming/exposure caps.
 * Negative deltas (blights) still apply normally.
 */
function applyStatDelta(value: number, delta: number, cap: number, floor = 0): number {
  const bounded = clamp(value + delta, floor, Math.max(cap, value));
  return delta >= 0 ? Math.max(value, bounded) : bounded;
}

/**
 * Stable 32-bit FNV-1a hash of a key string. Seeding a roll from a key's
 * LENGTH is degenerate — every distinct key of the same length collides — so
 * we hash the characters: reproducible, while same-length keys diverge.
 */
export function hashString(key: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export interface BeastArmDef {
  id: string;
  name: string;
  costDinarii: number;
  attackBonus: number;
  armorBonus: number;
  hpBonus: number;
  description: string;
}

export const BEAST_ARMS: BeastArmDef[] = [
  { id: 'iron_fang', name: 'Iron Fang Implants', costDinarii: 60, attackBonus: 3, armorBonus: 0, hpBonus: 0, description: 'Serrated steel fangs fitted over the beast\u2019s own.' },
  { id: 'spiked_barding', name: 'Spiked Barding', costDinarii: 90, attackBonus: 0, armorBonus: 3, hpBonus: 4, description: 'Armoured plates studded with iron spikes.' },
  { id: 'promethium_claws', name: 'Promethium Claws', costDinarii: 120, attackBonus: 5, armorBonus: 0, hpBonus: 0, description: 'Burning promethium claws that scorch each strike.' },
  { id: 'aether_harness', name: 'Aether Harness', costDinarii: 140, attackBonus: 2, armorBonus: 2, hpBonus: 10, description: 'An aether-charged harness that toughens and empowers.' },
];

export type ExposureKind = 'chemical' | 'genetic' | 'radioactive';

export interface ExposureDef {
  id: ExposureKind;
  name: string;
  costDinarii: number;
  description: string;
}

export const EXPOSURES: ExposureDef[] = [
  { id: 'chemical', name: 'Chemical Bath', costDinarii: 70, description: 'Hormones and stimulants — volatile, sometimes ruinous.' },
  { id: 'genetic', name: 'Genetic Modification', costDinarii: 130, description: 'Rewrites the beast\u2019s genome for strength or speed.' },
  { id: 'radioactive', name: 'Radioactive Exposure', costDinarii: 110, description: 'Rad-baths that either empower or corrupt the flesh.' },
];

export function getBeastArm(id: string): BeastArmDef | undefined {
  return BEAST_ARMS.find((a) => a.id === id);
}

export const GENETIC_SPLICING_TECH = 'genetic_splicing';

/**
 * Wave 43 — Experimental Strains: named genetic experiments run in the Beast
 * Laboratory. Each strain grafts a stable, recognisable phenotype onto a beast
 * (`strain_<id>` mutation tag) and folds its stat bonuses within the splice
 * ceilings. Strains inherit through cross-breeding and cloning like any other
 * mutation, so a lineage keeps its look.
 */
export interface BeastStrainDef {
  id: string;
  name: string;
  costDinarii: number;
  description: string;
  attackBonus: number;
  armorBonus: number;
  hpBonus: number;
  /** Phenotype overrides folded by beastAppearance. */
  furColor?: number;
  bardingColor?: number;
  eyeColor?: number;
  emissiveColor?: number;
  emissiveIntensity?: number;
  scaleBonus?: number;
  hornCount?: number;
  hasMane?: boolean;
  extraEyes?: number;
  spikes?: boolean;
  tusks?: boolean;
  bonePlates?: boolean;
  mandibles?: boolean;
  asymmetry?: number;
}

export const EXPERIMENTAL_STRAINS: BeastStrainDef[] = [
  {
    id: 'crimson_colossus',
    name: 'Crimson Colossus',
    costDinarii: 260,
    description: 'A blood-red giant with four gnarled horns, iron-hard bone plates and a ridge of spines.',
    attackBonus: 7,
    armorBonus: 2,
    hpBonus: 30,
    furColor: 0x8e1f24,
    bardingColor: 0x5a171b,
    eyeColor: 0xffd44a,
    scaleBonus: 0.18,
    hornCount: 4,
    hasMane: true,
    spikes: true,
    bonePlates: true,
  },
  {
    id: 'void_oracle',
    name: 'Void Oracle',
    costDinarii: 300,
    description: 'A gaunt violet seer wreathed in aether-light, with a crown of six eyes and twitching mandibles.',
    attackBonus: 4,
    armorBonus: 1,
    hpBonus: 18,
    furColor: 0x2b2340,
    bardingColor: 0x4a2b78,
    eyeColor: 0x9d7bff,
    emissiveColor: 0x6b3bff,
    emissiveIntensity: 0.9,
    scaleBonus: 0.08,
    extraEyes: 6,
    mandibles: true,
    asymmetry: 0.35,
  },
  {
    id: 'gilded_behemoth',
    name: 'Gilded Behemoth',
    costDinarii: 340,
    description: 'A gilt-plated brute built like a siege tower, ivory tusks jutting from a scarred jaw.',
    attackBonus: 5,
    armorBonus: 3,
    hpBonus: 36,
    furColor: 0xb08a4a,
    bardingColor: 0xf0c85a,
    eyeColor: 0xfff0a0,
    scaleBonus: 0.22,
    hornCount: 2,
    hasMane: true,
    tusks: true,
    bonePlates: true,
  },
  {
    id: 'carrion_maw',
    name: 'Carrion Maw',
    costDinarii: 220,
    description: 'A hunched scavenger-lord with split mandibles, a spined back and sickly green eyes.',
    attackBonus: 8,
    armorBonus: 0,
    hpBonus: 14,
    furColor: 0x6e5a4a,
    bardingColor: 0x3a2a22,
    eyeColor: 0xb8ff56,
    emissiveColor: 0x4a7a1a,
    emissiveIntensity: 0.6,
    scaleBonus: 0.12,
    spikes: true,
    tusks: true,
    mandibles: true,
    asymmetry: 0.2,
  },
  {
    id: 'chitin_warden',
    name: 'Chitin Warden',
    costDinarii: 250,
    description: 'An armoured hive-guardian whose chitin plates and horned brow turn aside steel.',
    attackBonus: 3,
    armorBonus: 4,
    hpBonus: 24,
    furColor: 0x3c4a44,
    bardingColor: 0x668a78,
    eyeColor: 0x7cffd4,
    emissiveColor: 0x2a8f74,
    emissiveIntensity: 0.55,
    scaleBonus: 0.14,
    hornCount: 2,
    spikes: true,
    bonePlates: true,
  },
];

export function getBeastStrain(id: string): BeastStrainDef | undefined {
  return EXPERIMENTAL_STRAINS.find((strain) => strain.id === id);
}

/** The experimental strain grafted onto a beast, if any (from its `strain_<id>` tag). */
export function beastStrainOf(beast: BeastCompanion): BeastStrainDef | undefined {
  for (const mutation of beast?.mutations ?? []) {
    if (typeof mutation !== 'string' || !mutation.startsWith('strain_')) continue;
    const def = getBeastStrain(mutation.slice('strain_'.length));
    if (def) return def;
  }
  return undefined;
}

/**
 * Run a named genetic experiment on a tamed beast. One attempt per strain per
 * beast; stats climb through `applyStatDelta` (never clawing back spliced stock
 * above the ceilings), and the strain tag makes the beast legion-ready and
 * inheritable through cross-breeding and cloning.
 */
export function runBeastExperiment(
  campaign: CampaignState,
  beastId: string,
  strainId: string
): { state: CampaignState; ok: boolean; message: string } {
  const beast = campaign.pets.find((b) => b.id === beastId);
  const strain = getBeastStrain(strainId);
  if (!beast) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (!strain) return { state: campaign, ok: false, message: 'Unknown experimental strain.' };
  if (!beast.tamed) return { state: campaign, ok: false, message: 'Tame the beast first.' };
  const tag = `strain_${strain.id}`;
  if ((beast.mutations ?? []).includes(tag)) {
    return { state: campaign, ok: false, message: `${beast.name} already bears the ${strain.name} strain.` };
  }
  if (campaign.dinarii < strain.costDinarii) {
    return { state: campaign, ok: false, message: `Requires ${strain.costDinarii} DA.` };
  }

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - strain.costDinarii,
      pets: campaign.pets.map((b) =>
        b.id === beastId
          ? {
              ...b,
              mutations: Array.from(new Set([...(b.mutations ?? []), tag])),
              stats: {
                ...b.stats,
                attack: applyStatDelta(b.stats.attack, strain.attackBonus, 45),
                armor: applyStatDelta(b.stats.armor, strain.armorBonus, 14),
                maxHp: applyStatDelta(b.stats.maxHp, strain.hpBonus, 170),
              },
            }
          : b
      ),
      markusBriefing: `${beast.name} leaves the vats as a ${strain.name} — ${strain.description}`,
    },
    ok: true,
    message: `${beast.name} is remade as a ${strain.name} (+${strain.attackBonus} ATK, +${strain.armorBonus} ARM, +${strain.hpBonus} HP).`,
  };
}

/** Mutation vocabulary that makes a beast eligible for hybrid breeding and spectacle. */
export const HYBRID_MUTATIONS: readonly string[] = ['cross_species', 'genetic_splice', 'sentient_hybrid'];

/** A reliable genetic modification, unlocked by the Genetic Splicing research. */
export function spliceBeastGenetics(
  campaign: CampaignState,
  beastId: string
): { state: CampaignState; ok: boolean; message: string } {
  const beast = campaign.pets.find((b) => b.id === beastId);
  if (!beast) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (!beast.tamed) return { state: campaign, ok: false, message: 'Tame the beast first.' };
  if (!campaign.researchedTechs.includes(GENETIC_SPLICING_TECH)) {
    return { state: campaign, ok: false, message: 'Requires the Genetic Splicing research.' };
  }
  const cost = 180;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Requires ${cost} DA.` };

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      pets: campaign.pets.map((b) =>
        b.id === beastId
          ? {
              ...b,
              mutations: Array.from(new Set([...(b.mutations ?? []), 'genetic_splice'])),
              loyalty: clamp(b.loyalty + 8, 0, 100),
              stats: {
                ...b.stats,
                attack: applyStatDelta(b.stats.attack, 6, 45),
                armor: applyStatDelta(b.stats.armor, 2, 14),
                maxHp: applyStatDelta(b.stats.maxHp, 18, 170),
              },
            }
          : b
      ),
      markusBriefing: `${beast.name} is genetically spliced for reliability — a stronger, more controllable monster.`,
    },
    ok: true,
    message: `Spliced ${beast.name} (+6 ATK, +2 ARM, +18 HP).`,
  };
}

export type SentientTargetKind = 'slave' | 'heir' | 'spouse';

/**
 * Remove a sentient from every subsystem that can still reference them:
 * the dynasty, the Polity roster, courtship, battle-ally pledges, Swarm
 * rosters, pending accusations, active family arguments, and any live
 * child-misbehavior incident or imperial mandate naming them.
 */
function victimName(campaign: CampaignState, id: string, kind: SentientTargetKind): string {
  if (kind === 'heir') return campaign.dynasty.heirs.find((h) => h.id === id)?.name ?? 'An heir';
  if (kind === 'slave') return campaign.slaves.find((s) => s.id === id)?.name ?? 'A slave';
  const agentId = campaign.dynasty.spouseAgentId ?? id;
  return (
    campaign.dynasty.spouseName ??
    campaign.autonomousAgents.find((a) => a.id === agentId)?.name ??
    'A consort'
  );
}

export function consumeSentient(
  campaign: CampaignState,
  targetId: string,
  targetKind: SentientTargetKind,
  cause?: string
): CampaignState {
  // Every kill leaves remains for the Undertaker. A sale (familySale) passes no
  // cause and so leaves no corpse — the sentient is removed, not slain.
  if (cause) {
    campaign = recordRemains(campaign, {
      name: victimName(campaign, targetId, targetKind),
      kind: targetKind,
      cause,
    });
  }
  if (targetKind === 'slave') {
    return {
      ...campaign,
      slaves: campaign.slaves.filter((s) => s.id !== targetId),
      // A consumed slave can no longer answer as the active battle retinue.
      ...(campaign.activeSlaveId === targetId ? { activeSlaveId: null } : {}),
    };
  }

  if (targetKind === 'heir') {
    const heirName = campaign.dynasty.heirs.find((h) => h.id === targetId)?.name;
    const argumentStale =
      campaign.dynasty.activeArgument?.speakerRelation === 'Child' &&
      heirName !== undefined &&
      campaign.dynasty.activeArgument.speakerName === heirName;
    return {
      ...campaign,
      dynasty: {
        ...campaign.dynasty,
        heirs: campaign.dynasty.heirs.filter((h) => h.id !== targetId),
        activeArgument: argumentStale ? null : campaign.dynasty.activeArgument,
      },
      childMisbehavior: campaign.childMisbehavior?.childId === targetId ? null : campaign.childMisbehavior,
      imperialMandate: campaign.imperialMandate?.childId === targetId ? null : campaign.imperialMandate,
      accusations: campaign.accusations.filter(
        (a) =>
          !(
            a.targetId === targetId &&
            a.targetKind === 'heir' &&
            (a.status === 'pending' || a.status === 'appealed')
          )
      ),
      activeAllySupport: campaign.activeAllySupport?.id === targetId ? null : campaign.activeAllySupport,
    };
  }

  // Spouse — a citizen of the Polity, referenced across rosters and ledgers.
  const agentId = campaign.dynasty.spouseAgentId ?? targetId;
  const spouseName = campaign.dynasty.spouseName;
  const argumentStale =
    campaign.dynasty.activeArgument?.speakerRelation === 'Spouse' &&
    spouseName !== null &&
    campaign.dynasty.activeArgument.speakerName === spouseName;
  return {
    ...campaign,
    // The spouse grievance ledger dies with the consort; a stale SpouseState
    // must not keep demanding gifts for a body on the sand.
    spouseState: null,
    autonomousAgents: campaign.autonomousAgents.filter((a) => a.id !== agentId),
    dynasty: {
      ...campaign.dynasty,
      spouseAgentId: null,
      spouseName: null,
      marriedCycle: null,
      activeArgument: argumentStale ? null : campaign.dynasty.activeArgument,
    },
    courtship: campaign.courtship?.agentId === agentId ? undefined : campaign.courtship,
    accusations: campaign.accusations.filter(
      (a) =>
        !(
          a.targetId === agentId &&
          a.targetKind === 'agent' &&
          (a.status === 'pending' || a.status === 'appealed')
        )
    ),
    activeAllySupport: campaign.activeAllySupport?.id === agentId ? null : campaign.activeAllySupport,
    swarms: (campaign.swarms ?? []).map((s) => ({
      ...s,
      leadAgentId: s.leadAgentId === agentId ? '' : s.leadAgentId,
      memberAgentIds: s.memberAgentIds.filter((id) => id !== agentId),
    })),
  };
}

/** A collision-proof beast id: deterministic, but never equal to an existing pet id. */
function nextUniqueBeastId(campaign: CampaignState, kind: 'hybrid' | 'cross' | 'clone'): string {
  const ids = new Set(campaign.pets.map((p) => p.id));
  let offset = 0;
  let id: string;
  do {
    id = `beast_${kind}_${campaign.cycle}_${(campaign.pets.length + offset) % 1000}`;
    offset += 1;
  } while (ids.has(id));
  return id;
}

/** Walk a beast's ancestry (parents, grandparents, …) into a set of ids. */
function ancestorsOf(campaign: CampaignState, id: string): Set<string> {
  const byId = new Map(campaign.pets.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    if (seen.has(cur)) continue;
    seen.add(cur);
    for (const p of byId.get(cur)?.parents ?? []) stack.push(p);
  }
  seen.delete(id);
  return seen;
}

/**
 * True when two beasts share blood — a common ancestor, or one is the other's
 * ancestor. Breeding such a pair is inbreeding, which rarely ends well.
 */
export function areRelated(campaign: CampaignState, aId: string, bId: string): boolean {
  const ancA = ancestorsOf(campaign, aId);
  const ancB = ancestorsOf(campaign, bId);
  if (ancA.has(bId) || ancB.has(aId)) return true;
  for (const x of ancA) if (ancB.has(x)) return true;
  return false;
}

/**
 * Apply the inbreeding outcome to a progeny: usually a blighted, weakened
 * creature, occasionally an unstable monster. Deterministic from the cycle.
 */
export function applyInbreeding(
  progeny: BeastCompanion,
  inbred: boolean,
  cycle: number
): BeastCompanion {
  if (!inbred) return progeny;
  const roll = (hashString(progeny.name) + cycle * 53) % 100;
  const monstrous = roll < 30; // 30% of inbred litters are unstable monsters
  const mutations = Array.from(
    new Set([...(progeny.mutations ?? []), 'inbred', ...(monstrous ? ['monstrous' as string] : [])])
  );
  return {
    ...progeny,
    mutations,
    stats: {
      ...progeny.stats,
      maxHp: clamp(progeny.stats.maxHp + (monstrous ? 6 : -10), 1, 170),
      attack: clamp(progeny.stats.attack + (monstrous ? 4 : -4), 1, 45),
    },
  };
}

/** Outcome of a sentient splice: a successful act reports the ledger it actually applied. */
export type SentientHybridResult =
  | { state: CampaignState; ok: true; message: string; cost: number; ethicsDelta: number; tyrannyDelta: number }
  | { state: CampaignState; ok: false; message: string };

/**
 * Cross a beast with a sentient — a slave, child or spouse — into a hybrid
 * monster. Requires the Genetic Splicing research; the Sovereign may be of
 * any alignment, but the act itself is always a grave deed.
 */
export function hybridBreedSentient(
  campaign: CampaignState,
  beastId: string,
  targetId: string,
  targetKind: SentientTargetKind
): SentientHybridResult {
  if (!campaign.researchedTechs.includes(GENETIC_SPLICING_TECH)) {
    return { state: campaign, ok: false, message: 'Requires the Genetic Splicing research.' };
  }
  const beast = campaign.pets.find((b) => b.id === beastId);
  if (!beast || !beast.tamed) return { state: campaign, ok: false, message: 'Tame a beast first.' };
  const cost = 300;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Requires ${cost} DA.` };

  let name = 'the condemned';
  if (targetKind === 'slave') {
    const slave = campaign.slaves.find((s) => s.id === targetId);
    if (!slave) return { state: campaign, ok: false, message: 'Slave not found.' };
    name = slave.name;
  } else if (targetKind === 'heir') {
    const heir = campaign.dynasty.heirs.find((h) => h.id === targetId);
    if (!heir) return { state: campaign, ok: false, message: 'Heir not found.' };
    name = heir.name;
  } else {
    if (!campaign.dynasty.spouseName) return { state: campaign, ok: false, message: 'You have no spouse to splice.' };
    name = campaign.dynasty.spouseName;
  }

  const nextState = consumeSentient(campaign, targetId, targetKind, 'gene-vat splice on the slab');

  const roll = (hashString(`${beast.id}|${name}`) + campaign.cycle * 47) % 100;
  const hybrid: BeastCompanion = {
    id: nextUniqueBeastId(campaign, 'hybrid'),
    name: `Sentient Hybrid (${beast.name.split(' ')[0]} × ${name.split(' ')[0]})`,
    species: `Sentient Hybrid (${beast.species} × ${targetKind})`,
    origin: 'Wild Beast',
    summary: 'A spliced abomination: beast flesh and sentient mind, bred for the sand.',
    costDinarii: 0,
    tamed: true,
    loyalty: 45,
    generation: (beast.generation ?? 0) + 1,
    appearanceSeed: roll * 11,
    parents: [beast.id],
    stats: {
      maxHp: clamp(beast.stats.maxHp + 8, 0, 170),
      attack: clamp(beast.stats.attack + 3, 0, 45),
      armor: clamp(beast.stats.armor + 1, 0, 14),
      moveRange: beast.stats.moveRange,
    },
    abilityId: beast.abilityId,
    mutations: Array.from(new Set([...(beast.mutations ?? []), 'sentient_hybrid', 'cross_species'])),
  };

  const ethicsBefore = nextState.ethicalScore;
  const ethicsAfter = clamp(ethicsBefore - 18, -100, 100);
  const tyrannyBefore = nextState.alignment.tyranny;
  const tyrannyAfter = tyrannyBefore + 5;
  let state: CampaignState = {
    ...nextState,
    dinarii: nextState.dinarii - cost,
    ethicalScore: ethicsAfter,
    alignment: { ...nextState.alignment, tyranny: tyrannyAfter },
    pets: [...nextState.pets, hybrid],
  };
  state = recordDeed(state, targetKind === 'heir' ? 'infanticide' : 'eugenics', `Spliced ${name} with beast flesh into a hybrid.`);
  // The gene-vats announcement is the primary news — set it after the deed notice.
  state = {
    ...state,
    markusBriefing: `The gene-vats deliver a sentient hybrid: ${hybrid.name}. ${name} is no more.`,
  };
  return {
    state,
    ok: true,
    message: state.markusBriefing,
    cost,
    ethicsDelta: ethicsAfter - ethicsBefore,
    tyrannyDelta: tyrannyAfter - tyrannyBefore,
  };
}


// ---------------------------------------------------------------------------
// The Officina Generis — the Jungen's final rite (doctrine/atlantis-jungen.md:343-359).
//
// doctrine/jungen-manual.md:40 is Vellus's recruitment lie: the boy "steps
// under the needle" and walks out wearing a borrowed mind. That is not the
// rite. The doctrine's splice puts a human subject on the slab — a prisoner,
// a slave, a captured enemy — and the beast's donor blood in the vat; the
// Junge is the officiant and never the subject. This is the real splice.
// ---------------------------------------------------------------------------

/** The five beast donors the Officina Generis accepts (spectacle beasts). */
export type OfficinaDonorKind = 'wolf' | 'lion' | 'chimera' | 'bear' | 'hyena';
export const OFFICINA_DONOR_KINDS: readonly OfficinaDonorKind[] = ['wolf', 'lion', 'chimera', 'bear', 'hyena'];

/**
 * Donor tier, in the arena's own order: the price of releasing each beast
 * (spectacleInterventions.ts:585-593 — wolf 180, hyena 210, lion 220,
 * bear 260, chimera 300). The mutagen dosage is priced per tier.
 */
export const OFFICINA_DONOR_TIER: Record<OfficinaDonorKind, number> = {
  wolf: 1,
  hyena: 2,
  lion: 3,
  bear: 4,
  chimera: 5,
};

/**
 * The Officina's beast donor from the spectacle pens. Stats mirror the
 * arena's unleashed-beast templates (spectacleInterventions.ts:672-719);
 * copied here because spectacleInterventions.ts already imports this module.
 */
export interface OfficinaDonorTemplate {
  kind: OfficinaDonorKind;
  name: string;
  maxHp: number;
  attack: number;
  armor: number;
  moveRange: number;
  abilityId: string;
}
export const OFFICINA_DONOR_TEMPLATES: Record<OfficinaDonorKind, OfficinaDonorTemplate> = {
  wolf: { kind: 'wolf', name: 'Spectacle Wolf', maxHp: 64, attack: 15, armor: 2, moveRange: 3, abilityId: 'beast_maul' },
  hyena: { kind: 'hyena', name: 'Spectacle Pack Hyena', maxHp: 74, attack: 18, armor: 2, moveRange: 3, abilityId: 'beast_maul' },
  lion: { kind: 'lion', name: 'Spectacle Lion', maxHp: 88, attack: 19, armor: 3, moveRange: 3, abilityId: 'beast_pounce' },
  bear: { kind: 'bear', name: 'Spectacle Cave Bear', maxHp: 112, attack: 22, armor: 6, moveRange: 3, abilityId: 'beast_maul' },
  chimera: { kind: 'chimera', name: 'Spectacle Chimera', maxHp: 120, attack: 23, armor: 5, moveRange: 3, abilityId: 'beast_firebreath' },
};

/** Classify a menagerie beast as one of the five Officina donors, or null. */
export function donorKindOfBeast(beast: BeastCompanion): OfficinaDonorKind | null {
  const text = `${beast.species} ${beast.name}`.toLowerCase();
  // Chimera first: its roster name is "Chimera (Lion/Goat/Serpent)".
  if (text.includes('chimera')) return 'chimera';
  if (text.includes('hyena')) return 'hyena';
  if (text.includes('wolf')) return 'wolf';
  if (text.includes('lion')) return 'lion';
  if (text.includes('bear')) return 'bear';
  return null;
}

/** A mutagen dosage: the third proof the splicing rite must name. */
export interface MutagenDose {
  id: string;
  name: string;
  /** Dinarii per donor tier; the final price scales with the beast's tier. */
  costPerTier: number;
  description: string;
}
export const MUTAGEN_DOSES: readonly MutagenDose[] = [
  { id: 'mutagen_mild', name: 'Mild Mutagen Dose', costPerTier: 40, description: 'A thin cyan drip — enough to loose the beast from the donor gland.' },
  { id: 'mutagen_standard', name: 'Standard Mutagen Dose', costPerTier: 70, description: 'The Officina standard: a steady drip from the gene-vat nozzle to the ring.' },
  { id: 'mutagen_saturated', name: 'Saturated Mutagen Dose', costPerTier: 110, description: 'A drowned dose — the vat runs dark and the subject does not come back up.' },
];

export function getMutagenDose(mutagenId: string): MutagenDose | undefined {
  return MUTAGEN_DOSES.find((dose) => dose.id === mutagenId);
}

/** The DA price of a dose on a donor of this tier; null for an unknown dose. */
export function mutagenCostForDonor(donorKind: OfficinaDonorKind, mutagenId: string): number | null {
  const dose = getMutagenDose(mutagenId);
  if (!dose) return null;
  return dose.costPerTier * OFFICINA_DONOR_TIER[donorKind];
}

/** What the caller (performJungenRite) supplies as the splicing proof. */
export interface JungenSpliceInput {
  beastId: string;
  subjectId: string;
  subjectKind: 'prisoner' | 'slave';
  mutagenId: string;
}

/** The splice's result. On success the applied ledger is reported, not guessed. */
export interface JungenSpliceResult {
  state: CampaignState;
  ok: boolean;
  message: string;
  /** Set on success. */
  hybridId?: string;
  cost?: number;
  donorKind?: OfficinaDonorKind;
  ethicsDelta?: number;
  tyrannyDelta?: number;
}

interface ResolvedDonor {
  kind: OfficinaDonorKind;
  parentId: string;
  name: string;
  stats: BeastCompanion['stats'];
  abilityId: string;
  mutations: string[];
  generation: number;
}

function resolveDonor(
  campaign: CampaignState,
  beastId: string
): { ok: true; donor: ResolvedDonor } | { ok: false; message: string } {
  const pet = campaign.pets.find((b) => b.id === beastId);
  if (pet) {
    if (!pet.tamed) {
      return { ok: false, message: `${pet.name} is not tamed — the Officina will not open the vat for an unbroken beast.` };
    }
    const kind = donorKindOfBeast(pet);
    if (!kind) {
      return {
        ok: false,
        message: `The Officina Generis accepts only a wolf, lion, chimera, bear or hyena donor — not ${pet.species}.`,
      };
    }
    return {
      ok: true,
      donor: {
        kind,
        parentId: pet.id,
        name: pet.name,
        stats: { ...pet.stats },
        abilityId: pet.abilityId,
        mutations: [...(pet.mutations ?? [])],
        generation: pet.generation ?? 0,
      },
    };
  }
  // A spectacle beast of the arena may be named by its kind when no pet carries it.
  if ((OFFICINA_DONOR_KINDS as readonly string[]).includes(beastId)) {
    const kind = beastId as OfficinaDonorKind;
    const template = OFFICINA_DONOR_TEMPLATES[kind];
    return {
      ok: true,
      donor: {
        kind,
        parentId: `spectacle_${kind}`,
        name: template.name,
        stats: { maxHp: template.maxHp, attack: template.attack, armor: template.armor, moveRange: template.moveRange },
        abilityId: template.abilityId,
        mutations: [],
        generation: 0,
      },
    };
  }
  return {
    ok: false,
    message: 'Choose a beast donor: a tamed wolf, lion, chimera, bear or hyena from the menagerie (or name a spectacle beast kind).',
  };
}

/**
 * The Officina Generis splice — the Jungen's fourth rite made real.
 *
 * A beast donor (wolf, lion, chimera, bear or hyena), a human subject (a
 * prisoner or a slave — the captured enemy is a prisoner) and a mutagen dose
 * are fed to the gene-vat in one cycle. The subject is consumed; a hybrid is
 * appended to the menagerie with the donor's stats and the subject's name.
 * The Junge is never the subject.
 */
export function spliceJungenSubject(campaign: CampaignState, input: JungenSpliceInput): JungenSpliceResult {
  const donorRes = resolveDonor(campaign, input.beastId);
  if (!donorRes.ok) return { state: campaign, ok: false, message: donorRes.message };
  const donor = donorRes.donor;

  const { subjectId, subjectKind } = input;
  let subjectName: string;
  if (subjectKind === 'prisoner') {
    const prisoner = (campaign.prisoners ?? []).find((p) => p.id === subjectId);
    if (!prisoner) return { state: campaign, ok: false, message: 'Prisoner not found — the splice needs a living subject from the cells.' };
    subjectName = prisoner.name;
  } else if (subjectKind === 'slave') {
    const slave = (campaign.slaves ?? []).find((s) => s.id === subjectId);
    if (!slave) return { state: campaign, ok: false, message: 'Slave not found — the splice needs a living subject.' };
    subjectName = slave.name;
  } else {
    return { state: campaign, ok: false, message: 'A splice needs a human subject: a prisoner or a slave.' };
  }

  const dose = getMutagenDose(input.mutagenId);
  if (!dose) {
    return {
      state: campaign,
      ok: false,
      message: `Unknown mutagen dose. Choose one of: ${MUTAGEN_DOSES.map((d) => d.id).join(', ')}.`,
    };
  }
  const cost = dose.costPerTier * OFFICINA_DONOR_TIER[donor.kind];
  if (campaign.dinarii < cost) {
    return { state: campaign, ok: false, message: `The ${dose.name} for a ${donor.kind} donor costs ${cost} DA.` };
  }

  const cause = `spliced into a hybrid in the Officina Generis gene-vat with a ${donor.kind} donor`;
  let next: CampaignState;
  if (subjectKind === 'slave') {
    next = consumeSentient(campaign, subjectId, 'slave', cause);
  } else {
    next = recordRemains(campaign, { name: subjectName, kind: 'prisoner', cause });
    next = { ...next, prisoners: (next.prisoners ?? []).filter((p) => p.id !== subjectId) };
  }

  const roll = (hashString(`${donor.kind}|${subjectName}`) + next.cycle * 47) % 100;
  const hybrid: BeastCompanion = {
    id: nextUniqueBeastId(next, 'hybrid'),
    name: subjectName,
    species: `Officina Generis Hybrid (${donor.kind})`,
    origin: 'Wild Beast',
    summary: `Spliced in the Officina Generis from ${donor.name} and ${subjectName}: the ${donor.kind}'s body wearing the subject's name.`,
    costDinarii: 0,
    tamed: true,
    loyalty: 45,
    generation: donor.generation + 1,
    appearanceSeed: roll * 11,
    parents: [donor.parentId],
    stats: { ...donor.stats },
    abilityId: donor.abilityId,
    mutations: Array.from(new Set([...donor.mutations, 'sentient_hybrid', 'cross_species', 'officina_spliced'])),
  };

  const ethicsBefore = next.ethicalScore;
  const ethicsAfter = clamp(ethicsBefore - 18, -100, 100);
  const tyrannyBefore = next.alignment.tyranny;
  const tyrannyAfter = tyrannyBefore + 5;
  let state: CampaignState = {
    ...next,
    dinarii: next.dinarii - cost,
    ethicalScore: ethicsAfter,
    alignment: { ...next.alignment, tyranny: tyrannyAfter },
    pets: [...next.pets, hybrid],
  };
  state = recordDeed(state, 'eugenics', `Spliced ${subjectName} with a ${donor.kind} donor in the Officina Generis.`);
  state = {
    ...state,
    markusBriefing: `The Officina Generis gene-vat settles: ${hybrid.name} rises, the ${donor.kind}'s body wearing ${subjectName}'s name. ${subjectName} is no more.`,
  };
  return {
    state,
    ok: true,
    message: state.markusBriefing,
    hybridId: hybrid.id,
    cost,
    donorKind: donor.kind,
    ethicsDelta: ethicsAfter - ethicsBefore,
    tyrannyDelta: tyrannyAfter - tyrannyBefore,
  };
}

/** Warm, natural fur tones for unmutated stock; mutations override with neon. */
const NATURAL_FUR_PALETTE = [0x8a6a44, 0x9a7040, 0x7a5a38, 0xa88454, 0x6e4f32, 0x8f6b4a, 0xb08a5a, 0x5e4630];

export interface BeastAppearance {
  furColor: number;
  bardingColor: number;
  eyeColor: number;
  /** Body-scale multiplier from generation/inbreeding/monstrousness. */
  scale: number;
  hasMane: boolean;
  hasHorns: boolean;
  emissiveColor?: number;
  emissiveIntensity?: number;
  /** Wave 43 — experimental strain + monstrous phenotype markers. */
  strainId?: string;
  strainName?: string;
  hornCount?: number;
  extraEyes?: number;
  spikes?: boolean;
  tusks?: boolean;
  bonePlates?: boolean;
  mandibles?: boolean;
  asymmetry?: number;
  hornColor?: number;
}

function desaturate(hex: number, amount: number): number {
  const r = (hex >> 16) & 0xff;
  const g = (hex >> 8) & 0xff;
  const b = hex & 0xff;
  const gray = Math.round((r + g + b) / 3);
  const mix = (channel: number) => Math.round(channel * (1 - amount) + gray * amount);
  return (mix(r) << 16) | (mix(g) << 8) | mix(b);
}

/** A deterministic phenotype (colour, scale, horns, glow) derived from species, mutations and generation. */
export function beastAppearance(beast: BeastCompanion): BeastAppearance {
  const seed = beast.appearanceSeed ?? beast.id.length * 977;
  const muts = beast.mutations ?? [];
  const generation = beast.generation ?? 0;
  const radioactive = muts.includes('radioactive');
  const genetic = muts.includes('genetic') || muts.includes('genetic_splice');
  const chemical = muts.includes('chemical');
  const cross = HYBRID_MUTATIONS.some((mutation) => muts.includes(mutation));
  const blight = muts.some((m) => m.endsWith('_blight'));
  const monstrous = generation >= 3 || muts.includes('monstrous');
  const inbred = generation >= 2;
  const geneticBuild = muts.includes('genetic') || muts.includes('genetic_splice');
  const strain = beastStrainOf(beast);

  let furColor = radioactive
    ? 0x4fae3a
    : genetic
      ? 0x8a3ab0
      : chemical
        ? 0x9ad44a
        : cross
          ? 0xd4a44a
          : NATURAL_FUR_PALETTE[seed % NATURAL_FUR_PALETTE.length];
  if (strain?.furColor !== undefined) furColor = strain.furColor;
  if (blight) furColor = desaturate(furColor, 0.45);

  const strainScale = strain?.scaleBonus ?? 0;
  const strainHorns = strain?.hornCount ?? 0;
  const hasHorns = cross || monstrous || strainHorns > 0;
  const hornCount = strainHorns > 0 ? strainHorns : hasHorns ? 2 : 0;
  const extraEyes = strain?.extraEyes ?? (monstrous ? 2 : 0);
  const spikes = strain?.spikes === true || monstrous;
  const tusks = strain?.tusks === true || monstrous;
  const bonePlates = strain?.bonePlates === true || (monstrous && generation >= 4);
  const mandibles = strain?.mandibles === true || (monstrous && seed % 3 === 0);
  const asymmetry = strain?.asymmetry ?? (monstrous ? 0.18 : cross ? 0.06 : 0);

  const baseEmissive = radioactive
    ? 0x2e8f20
    : genetic
      ? 0x4a1a6e
      : chemical
        ? 0x3a6a12
        : undefined;
  const emissiveColor = strain?.emissiveColor ?? baseEmissive;
  const emissiveIntensity =
    strain?.emissiveIntensity ?? (radioactive ? 0.9 : genetic ? 0.75 : chemical ? 0.5 : undefined);

  return {
    furColor,
    bardingColor: strain?.bardingColor ?? (beast.equipped?.length ? 0xc9a24a : monstrous ? 0x8c2f36 : 0xd4a44a),
    eyeColor: strain?.eyeColor ?? (radioactive ? 0x7cff4a : genetic ? 0xe05cff : inbred ? 0x7a1f3a : 0xff9442),
    scale: Math.min(
      1.9,
      Math.max(
        0.8,
        1 +
          generation * 0.06 +
          (monstrous ? 0.2 : 0) +
          (geneticBuild ? 0.1 : 0) -
          (inbred && !monstrous ? 0.15 : 0) +
          strainScale
      )
    ),
    hasMane: cross || monstrous || inbred || strain?.hasMane === true,
    hasHorns,
    emissiveColor,
    emissiveIntensity,
    // Optional phenotype markers appear only when present so plain stock keeps
    // its exact legacy appearance object shape.
    ...(strain ? { strainId: strain.id, strainName: strain.name } : {}),
    ...(hornCount > 0 ? { hornCount } : {}),
    ...(extraEyes > 0 ? { extraEyes } : {}),
    ...(spikes ? { spikes: true } : {}),
    ...(tusks ? { tusks: true } : {}),
    ...(bonePlates ? { bonePlates: true } : {}),
    ...(mandibles ? { mandibles: true } : {}),
    ...(asymmetry > 0 ? { asymmetry } : {}),
    ...(hasHorns ? { hornColor: strain ? 0xf2e6c8 : 0xd8d4cc } : {}),
  };
}

/** Fit an arm attachment to a beast. */
export function armBeast(
  campaign: CampaignState,
  beastId: string,
  armId: string
): { state: CampaignState; ok: boolean; message: string } {
  const beast = campaign.pets.find((b) => b.id === beastId);
  const arm = getBeastArm(armId);
  if (!beast) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (!arm) return { state: campaign, ok: false, message: 'Unknown arm.' };
  if (!beast.tamed) return { state: campaign, ok: false, message: 'Tame the beast before arming it.' };
  if ((beast.equipped ?? []).includes(armId)) {
    return { state: campaign, ok: false, message: `${beast.name} already bears ${arm.name}.` };
  }
  if (campaign.dinarii < arm.costDinarii) return { state: campaign, ok: false, message: `Requires ${arm.costDinarii} DA.` };

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - arm.costDinarii,
      pets: campaign.pets.map((b) =>
        b.id === beastId
          ? {
              ...b,
              equipped: [...(b.equipped ?? []), armId],
              stats: {
                ...b.stats,
                attack: applyStatDelta(b.stats.attack, arm.attackBonus, 40),
                armor: applyStatDelta(b.stats.armor, arm.armorBonus, 12),
                maxHp: applyStatDelta(b.stats.maxHp, arm.hpBonus, 150),
              },
            }
          : b
      ),
      markusBriefing: `${beast.name} is fitted with ${arm.name} for the sand.`,
    },
    ok: true,
    message: `${beast.name} armed with ${arm.name}.`,
  };
}

/** Expose a beast to chemicals, gene-therapy or radiation — it may grow stronger or worse. */
export function exposeBeast(
  campaign: CampaignState,
  beastId: string,
  exposureId: ExposureKind
): { state: CampaignState; ok: boolean; message: string } {
  const beast = campaign.pets.find((b) => b.id === beastId);
  const exposure = EXPOSURES.find((e) => e.id === exposureId);
  if (!beast) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (!exposure) return { state: campaign, ok: false, message: 'Unknown exposure.' };
  if (!beast.tamed) return { state: campaign, ok: false, message: 'Tame the beast first.' };
  if (campaign.dinarii < exposure.costDinarii) return { state: campaign, ok: false, message: `Requires ${exposure.costDinarii} DA.` };

  const roll = (hashString(beast.id) + campaign.cycle * 41 + (beast.mutations?.length ?? 0) * 7) % 100;
  const powerful = roll < 60; // 60% chance of a beneficial mutation

  const mutation = powerful ? exposureId : `${exposureId}_blight`;
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - exposure.costDinarii,
      pets: campaign.pets.map((b) =>
        b.id === beastId
          ? {
              ...b,
              mutations: Array.from(new Set([...(b.mutations ?? []), mutation])),
              stats: {
                ...b.stats,
                attack: applyStatDelta(b.stats.attack, powerful ? 4 : -3, 40, 1),
                armor: applyStatDelta(b.stats.armor, powerful ? 1 : -1, 12),
                maxHp: applyStatDelta(b.stats.maxHp, powerful ? 12 : -10, 150, 1),
              },
            }
          : b
      ),
      markusBriefing: powerful
        ? `${beast.name} has been transformed by ${exposure.name} — stronger, fiercer, monstrous.`
        : `${beast.name} suffered a blight under ${exposure.name} — weakened, twisted, but still fit to fight.`,
    },
    ok: true,
    message: powerful ? `${beast.name} grew more powerful.` : `${beast.name} was blighted by the exposure.`,
  };
}

/** Outcome of a beast × beast cross-breed: a success reports the cost actually charged. */
export type CrossBreedResult =
  | { state: CampaignState; ok: true; message: string; cost: number }
  | { state: CampaignState; ok: false; message: string };

/** Cross-breed two beasts of different species into a mutated hybrid. */
export function crossBreedBeasts(
  campaign: CampaignState,
  beastAId: string,
  beastBId: string
): CrossBreedResult {
  const a = campaign.pets.find((b) => b.id === beastAId);
  const b = campaign.pets.find((x) => x.id === beastBId);
  if (!a || !b || a.id === b.id) return { state: campaign, ok: false, message: 'Choose two different beasts.' };
  if (!a.tamed || !b.tamed) return { state: campaign, ok: false, message: 'Both beasts must be tamed.' };
  const cost = 350;
  if (campaign.dinarii < cost) return { state: campaign, ok: false, message: `Cross-breeding costs ${cost} DA.` };

  const inherited = Array.from(new Set([...(a.mutations ?? []), ...(b.mutations ?? []), 'cross_species']));
  const roll = (hashString(`${a.id}|${b.id}`) + campaign.cycle * 53) % 100;
  const bonus = roll < 50 ? 6 : 2; // a lucky hybrid is far stronger
  const inbred = areRelated(campaign, a.id, b.id);
  let progeny: BeastCompanion = {
    id: nextUniqueBeastId(campaign, 'cross'),
    name: `Chimera ${a.name.split(' ')[0]}/${b.name.split(' ')[0]}`,
    species: `Cross-species (${a.species} × ${b.species})`,
    origin: 'Wild Beast',
    summary: 'A cross-species abomination bred for the arena.',
    costDinarii: 0,
    tamed: true,
    loyalty: 60,
    generation: Math.max(a.generation ?? 0, b.generation ?? 0) + 1,
    appearanceSeed: roll * 7,
    parents: [a.id, b.id],
    stats: {
      // Hybrid stock uses the splice ceilings so a chimera of two spliced
      // champions is not quietly weaker than its parents.
      maxHp: clamp(Math.round((a.stats.maxHp + b.stats.maxHp) / 2) + bonus + 4, 0, 170),
      attack: clamp(Math.round((a.stats.attack + b.stats.attack) / 2) + Math.round(bonus / 2) + 2, 0, 45),
      armor: clamp(Math.round((a.stats.armor + b.stats.armor) / 2), 0, 14),
      moveRange: Math.max(a.stats.moveRange, b.stats.moveRange),
    },
    abilityId: a.abilityId,
    mutations: inherited,
  };
  progeny = applyInbreeding(progeny, inbred, campaign.cycle);
  const briefing = inbred
    ? `An inbred cross-species chimera is born: ${progeny.name}.`
    : `A cross-species chimera is born: ${progeny.name}.`;
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - cost,
      pets: [...campaign.pets, progeny],
      markusBriefing: briefing,
    },
    ok: true,
    message: `Bred ${progeny.name}.`,
    cost,
  };
}

/** A vat-grown copy is war-stock, not capital: the Bazaar pays what the vat cost. */
const CLONED_BEAST_RESALE_CAP = 200;

/** Standard Bazaar price for a beast (provenance-capped for vat-grown copies). */
export function beastSalePrice(beast: BeastCompanion): number {
  const rawPrice = Math.round(
    beast.costDinarii * 0.8 + beastPowerOf(beast) * 2 + (beast.mutations?.length ?? 0) * 40
  );
  return beast.cloneOf ? Math.min(rawPrice, CLONED_BEAST_RESALE_CAP) : rawPrice;
}

/**
 * Bestiarius-brokered sale price: the standard price plus the calling's
 * standing bonus (standing 100 = +50%), never lifting a vat-copy above its
 * resale cap.
 */
export function guildBeastSalePrice(beast: BeastCompanion, standing: number): number {
  const base = beastSalePrice(beast);
  const safeStanding = Number.isFinite(standing) ? Math.max(0, Math.min(100, standing)) : 0;
  const withBonus = base + Math.round((base * safeStanding) / 200);
  return beast.cloneOf ? Math.min(CLONED_BEAST_RESALE_CAP, withBonus) : withBonus;
}

/** Sell a beast for coin. */
export function sellBeast(
  campaign: CampaignState,
  beastId: string
): { state: CampaignState; ok: boolean; message: string } {
  const beast = campaign.pets.find((b) => b.id === beastId);
  if (!beast) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (campaign.activePetId === beastId) return { state: campaign, ok: false, message: 'Stand the beast down before selling it.' };
  const price = beastSalePrice(beast);
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii + price,
      pets: campaign.pets.filter((b) => b.id !== beastId),
      markusBriefing: `${beast.name} was sold to the Bazaar for ${price} DA.`,
    },
    ok: true,
    message: `Sold ${beast.name} for ${price} DA.`,
  };
}

/** Trade a beast to a foreign nation for coin and goodwill. */
export function tradeBeast(
  campaign: CampaignState,
  beastId: string,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const beast = campaign.pets.find((b) => b.id === beastId);
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!beast) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  if (campaign.activePetId === beastId) return { state: campaign, ok: false, message: 'Stand the beast down before trading it.' };
  if (beast.cloneOf) {
    return { state: campaign, ok: false, message: 'Foreign courts will not take vat-stock.' };
  }
  const price = Math.round(beast.costDinarii * 0.9 + beastPowerOf(beast) * 2 + (beast.mutations?.length ?? 0) * 50);
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii + price,
      pets: campaign.pets.filter((b) => b.id !== beastId),
      nations: campaign.nations.map((n) => (n.id === nationId ? { ...n, stability: clamp(n.stability + 3, 0, 100) } : n)),
      markusBriefing: `${beast.name} was traded to ${nation.name} for ${price} DA.`,
    },
    ok: true,
    message: `Traded ${beast.name} to ${nation.name} for ${price} DA.`,
  };
}

function beastPowerOf(beast: BeastCompanion): number {
  return Math.round(beast.stats.attack * 2 + beast.stats.maxHp / 4 + beast.stats.armor * 2 + beast.loyalty / 5);
}


/** Clone a bred or mutated beast into an identical war-stock copy. */
export function cloneBeast(
  campaign: CampaignState,
  beastId: string
): { state: CampaignState; ok: boolean; message: string } {
  const beast = campaign.pets.find((b) => b.id === beastId);
  if (!beast) return { state: campaign, ok: false, message: 'Beast not found.' };
  if (!beast.tamed) return { state: campaign, ok: false, message: 'Tame the beast first.' };
  if (!campaign.researchedTechs.includes(GENETIC_SPLICING_TECH)) {
    return { state: campaign, ok: false, message: 'Requires the Genetic Splicing research.' };
  }
  if (!isLegionReady(beast)) {
    return {
      state: campaign,
      ok: false,
      message: 'Only bred (generation ≥ 1) or mutated stock can be cloned. Breed or expose the beast first.',
    };
  }
  const costDA = 200;
  const costEnergy = 60;
  if (campaign.dinarii < costDA) return { state: campaign, ok: false, message: `Requires ${costDA} DA.` };
  if (campaign.energyStockpile < costEnergy) return { state: campaign, ok: false, message: `Requires ${costEnergy} energy.` };

  const clone: BeastCompanion = {
    ...beast,
    id: nextUniqueBeastId(campaign, 'clone'),
    name: `${beast.name.split(' (')[0]} Clone`,
    loyalty: clamp(beast.loyalty - 10, 0, 100),
    appearanceSeed: ((beast.appearanceSeed ?? beast.id.length) + 1) % 9999,
    equipped: [...(beast.equipped ?? [])],
    mutations: Array.from(new Set(beast.mutations ?? [])),
    // Lineage of the copy points at the original stock, so clones-of-clones
    // stay identifiable as vat-stock forever.
    cloneOf: beast.cloneOf ?? beast.id,
  };
  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - costDA,
      energyStockpile: campaign.energyStockpile - costEnergy,
      pets: [...campaign.pets, clone],
      markusBriefing: `The vats yield a clone of ${beast.name} — identical war-stock for the coming terror.`,
    },
    ok: true,
    message: `Cloned ${beast.name}.`,
  };
}

/** A beast is "legion-ready" when it is bred further or mutated. */
export function isLegionReady(beast: BeastCompanion): boolean {
  return (beast.generation ?? 0) >= 1 || (beast.mutations ?? []).length > 0;
}

/** The total power of the Legio Superorganico — your bred and mutated monsters. */
export function computeLegioStrength(campaign: CampaignState): number {
  return campaign.pets.filter((b) => b.tamed && isLegionReady(b)).reduce((sum, b) => sum + beastPowerOf(b), 0);
}

/**
 * Unleash the Legio Superorganico on a nation — the bred and mutated monsters
 * are committed to the assault and consumed, spreading fear or destruction.
 */
export function deployLegioSuperorganico(
  campaign: CampaignState,
  nationId: string,
  mode: 'fear' | 'destruction'
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  if (nation.stance === 'subjugated') return { state: campaign, ok: false, message: 'That nation is already ours.' };

  const legion = campaign.pets.filter((b) => b.tamed && isLegionReady(b));
  if (legion.length === 0) {
    return { state: campaign, ok: false, message: 'No bred or mutated beasts ready. Clone or breed a war-stock first.' };
  }
  const strength = legion.reduce((sum, b) => sum + beastPowerOf(b), 0);
  const legionIds = new Set(legion.map((b) => b.id));

  const fear = mode === 'fear';
  const stabilityDrop = Math.min(fear ? 22 : 38, Math.round(strength / (fear ? 5 : 3)));
  const gripDrop = Math.min(26, Math.round(strength / 4));
  const nextStability = clamp(nation.stability - stabilityDrop, 0, 100);
  const nextGrip = clamp(nation.regulatoryGrip - (fear ? Math.round(gripDrop / 2) : gripDrop), 0, 100);
  const subjugated = !fear && strength >= 150 && nextStability <= 20;

  let state: CampaignState = {
    ...campaign,
    pets: campaign.pets.filter((b) => !legionIds.has(b.id)),
    activePetId: legionIds.has(campaign.activePetId ?? '') ? null : campaign.activePetId,
    dominance: clamp(campaign.dominance + (fear ? 3 : 8), 0, 100),
    alignment: {
      ...campaign.alignment,
      tyranny: campaign.alignment.tyranny + (fear ? 4 : 8),
      shadow: campaign.alignment.shadow + 4,
    },
    nations: campaign.nations.map((n) =>
      n.id === nationId
        ? {
            ...n,
            stability: nextStability,
            regulatoryGrip: nextGrip,
            doctrineSpread: clamp((n.doctrineSpread ?? 0) + (fear ? 18 : 10), 0, 100),
            stance: subjugated ? ('subjugated' as const) : n.stance,
          }
        : n
    ),
    markusBriefing: fear
      ? `The Legio Superorganico descends on ${nation.name} — ${legion.length} monster(s) unleashed, spreading terror (${stabilityDrop} stability lost).`
      : `The Legio Superorganico tears through ${nation.name} — ${legion.length} monster(s) unleashed${subjugated ? ', and the nation falls' : ''} (${stabilityDrop} stability, ${gripDrop} grip).`,
  };
  state = recordDeed(state, 'harsh_punishment', `Unleashed the Legio Superorganico on ${nation.name} for ${fear ? 'fear' : 'destruction'}.`);
  return { state, ok: true, message: state.markusBriefing };
}

/** The Legio is starving and has turned to cannibalism (hunger >= 80). */
export function isLegioFeral(campaign: CampaignState): boolean {
  return campaign.legioHunger >= 80;
}

/** Advance the Legio's hunger one cycle: it eats from the food stockpile, else it starves. */
export function stepLegioHunger(campaign: CampaignState): CampaignState {
  const legion = campaign.pets.filter((b) => b.tamed && isLegionReady(b));
  if (legion.length === 0) {
    return campaign.legioHunger === 0 ? campaign : { ...campaign, legioHunger: Math.max(0, campaign.legioHunger - 20) };
  }
  const foodNeeded = legion.length * 3;
  if (campaign.foodStockpile >= foodNeeded) {
    return {
      ...campaign,
      foodStockpile: campaign.foodStockpile - foodNeeded,
      legioHunger: Math.max(0, campaign.legioHunger - 10),
    };
  }
  return { ...campaign, legioHunger: clamp(campaign.legioHunger + 15, 0, 100) };
}

/** Feed the Legio from the Imperium's food granary (keeps it tame). */
export function feedLegioOnState(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  const cost = 40;
  if (campaign.foodStockpile < cost) return { state: campaign, ok: false, message: `Requires ${cost} food.` };
  return {
    state: {
      ...campaign,
      foodStockpile: campaign.foodStockpile - cost,
      legioHunger: clamp(campaign.legioHunger - 35, 0, 100),
      markusBriefing: 'The Legio is fed from the granary — sated, disciplined, and still chained.',
    },
    ok: true,
    message: 'Fed the Legio from the granary.',
  };
}

/** Feed the Legio on enemies of the state — cannibalism from the torture dungeon. */
export function feedLegioOnEnemies(campaign: CampaignState): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.prisoners.length === 0) return { state: campaign, ok: false, message: 'No prisoners to feed it.' };
  const victim = campaign.prisoners[0];
  let state: CampaignState = {
    ...campaign,
    prisoners: campaign.prisoners.filter((p) => p.id !== victim.id),
    legioHunger: clamp(campaign.legioHunger - 45, 0, 100),
    ethicalScore: clamp(campaign.ethicalScore - 12, -100, 100),
    alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 5 },
    markusBriefing: `The Legio devoured ${victim.name}. The dungeon's prisoners are its meat now.`,
  };
  state = recordDeed(state, 'harsh_punishment', `Fed the Legio Superorganico on ${victim.name}.`);
  return { state, ok: true, message: state.markusBriefing };
}

/** Release the Legio to feed on a foreign nation's civilians. */
export function feedLegioOnCivilians(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation || nation.stance === 'subjugated') return { state: campaign, ok: false, message: 'Choose an unsubjugated nation.' };
  const terror = isLegioFeral(campaign) ? 1.6 : 1;
  let state: CampaignState = {
    ...campaign,
    legioHunger: clamp(campaign.legioHunger - 50, 0, 100),
    dominance: clamp(campaign.dominance + Math.round(4 * terror), 0, 100),
    nations: campaign.nations.map((n) =>
      n.id === nationId
        ? {
            ...n,
            stability: clamp(n.stability - Math.round(18 * terror), 0, 100),
            regulatoryGrip: clamp(n.regulatoryGrip - Math.round(10 * terror), 0, 100),
          }
        : n
    ),
    ethicalScore: clamp(campaign.ethicalScore - 14, -100, 100),
    alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 6, shadow: campaign.alignment.shadow + 4 },
    markusBriefing: `The Legio Superorganico descended on ${nation.name}'s civilians and fed. The world will call it atrocity; the Imperium calls it hunger.`,
  };
  state = recordDeed(state, 'familicide', `Unleashed the Legio to devour the civilians of ${nation.name}.`);
  return { state, ok: true, message: state.markusBriefing };
}

/** A feral, starving Legio is released on a nation to eat and terrify. */
export function releaseFeralLegio(
  campaign: CampaignState,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  if (!isLegioFeral(campaign)) {
    return { state: campaign, ok: false, message: 'The Legio must be starved feral (hunger ≥ 80) before it will devour on its own.' };
  }
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation) return { state: campaign, ok: false, message: 'Unknown nation.' };
  const legion = campaign.pets.filter((b) => b.tamed && isLegionReady(b));
  if (legion.length === 0) return { state: campaign, ok: false, message: 'No legion-ready beasts to release.' };
  const legionIds = new Set(legion.map((b) => b.id));
  const nextStability = clamp(nation.stability - 30, 0, 100);
  const nextGrip = clamp(nation.regulatoryGrip - 22, 0, 100);
  const subjugated = nextStability <= 15;

  let state: CampaignState = {
    ...campaign,
    pets: campaign.pets.filter((b) => !legionIds.has(b.id)),
    activePetId: legionIds.has(campaign.activePetId ?? '') ? null : campaign.activePetId,
    legioHunger: 0,
    dominance: clamp(campaign.dominance + 10, 0, 100),
    alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 10, shadow: campaign.alignment.shadow + 6 },
    nations: campaign.nations.map((n) =>
      n.id === nationId
        ? {
            ...n,
            stability: nextStability,
            regulatoryGrip: nextGrip,
            doctrineSpread: clamp((n.doctrineSpread ?? 0) + 12, 0, 100),
            stance: subjugated ? ('subjugated' as const) : n.stance,
          }
        : n
    ),
    markusBriefing: `The starved Legio broke loose upon ${nation.name} and fed on its people${subjugated ? ' — the nation has fallen' : ''}.`,
  };
  state = recordDeed(state, 'familicide', `Released the feral Legio Superorganico upon ${nation.name}.`);
  return { state, ok: true, message: state.markusBriefing };
}
