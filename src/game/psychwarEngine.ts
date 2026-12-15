/**
 * Psychwar, the Asylum & Wunderwaffen — the end of the Zersetzung pipeline.
 *
 * Broken victims (and the deranged citizenry) are committed to the Insane
 * Asylum, where the player may enslave them, "rehabilitate" them by torture, or
 * — holding the office of Psychiatrist — experiment upon them for research.
 * Research, in turn, unlocks Wunderwaffen: wonder weapons that can be developed
 * and then deployed or demonstrated against enemy nations.
 */
import type { CampaignState, Slave } from './types';
import { recordDeed } from './deedsEngine';
import { canPerformAction } from './actionGating';
import { getTechDef } from './diplomacyEngine';
import { normalizeArenaRecord } from './arenaCircuitEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Corrupt/legacy inmate records must never mint NaN coin or energy. */
const finite = (value: number | undefined, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

export type WunderwaffeBranch = 'solar' | 'ballistic' | 'bio' | 'psych' | 'void' | 'chronal';

export interface WunderwaffeDef {
  id: string;
  name: string;
  /** The propaganda name the Imperium uses for it. */
  epithet: string;
  branch: WunderwaffeBranch;
  costDinarii: number;
  costEnergy: number;
  requiresTech?: string;
  /** Late-game weapons need several research nodes. */
  requiresTechs?: string[];
  description: string;
  /** The in-world justification and the price. */
  lore: string;
  /** A one-line summary of what deployment does. */
  effectLine: string;
  dominance: number;
  stability: number;
  regulatoryGrip: number;
  doctrineSpread: number;
  /** Devastating weapons can subjugate a nation outright. */
  subjugates: boolean;
  tyranny: number;
  shadow: number;
  /** Bio-weapons feed the arena's appetite for monstrosity. */
  arenaFervor?: number;
}

/**
 * The Wunderwerk catalogue. Each weapon is the payoff of a specific tech lane:
 * ballistics (sun/rail), bio (plague/monster), psych (deepfake/dream), void
 * (aether/cyber) and the chronal capstone. Deployment is one-use and permanence
 * is the point: a Wunderwaffe rewrites the strategic map.
 */
export const WUNDERWAFFEN_CATALOG: WunderwaffeDef[] = [
  {
    id: 'sonnengewehr',
    name: 'Sonnengewehr',
    epithet: 'The Sun Gun',
    branch: 'solar',
    costDinarii: 900,
    costEnergy: 300,
    description: 'A mirror array that folds sunlight into a lance of ruin.',
    lore:
      'Nine orbital mirrors, one burning line. The Legio Artificia calls it a strategic lantern; the target city calls it the end of the sky.',
    effectLine: 'Subjugates a nation: −40 stability, −30 regulatory grip, +14 dominance.',
    dominance: 14,
    stability: 40,
    regulatoryGrip: 30,
    doctrineSpread: 25,
    subjugates: true,
    tyranny: 8,
    shadow: 6,
  },
  {
    id: 'donner_geschuetz',
    name: 'Donnergeschütz',
    epithet: 'The Thunder Cannon',
    branch: 'ballistic',
    costDinarii: 1200,
    costEnergy: 420,
    requiresTech: 'wunderwaffe_ballistics',
    description: 'A rail-bombardment cannon that rewrites a city\'s skyline.',
    lore:
      'A single slug accelerated to a fraction of c. The Imperium sells the sound as thunder and the crater as urban renewal.',
    effectLine: 'Subjugates a nation: −35 stability, −35 regulatory grip, +12 dominance.',
    dominance: 12,
    stability: 35,
    regulatoryGrip: 35,
    doctrineSpread: 18,
    subjugates: true,
    tyranny: 7,
    shadow: 5,
  },
  {
    id: 'pest_sturm',
    name: 'Peststurm',
    epithet: 'The Plague Storm',
    branch: 'bio',
    costDinarii: 700,
    costEnergy: 180,
    requiresTech: 'monstrum_forge',
    description: 'An engineered miasma that sows sickness and surrender.',
    lore:
      'The Vivarium\'s first export. It does not kill a nation; it makes the nation beg the Imperium for medicine.',
    effectLine: 'Weakens a nation: −30 stability, −15 grip, +20 doctrine spread, +8 dominance.',
    dominance: 8,
    stability: 30,
    regulatoryGrip: 15,
    doctrineSpread: 20,
    subjugates: false,
    tyranny: 6,
    shadow: 4,
    arenaFervor: 6,
  },
  {
    id: 'schatten_legion',
    name: 'Schattenlegion',
    epithet: 'The Shadow Legion',
    branch: 'psych',
    costDinarii: 1000,
    costEnergy: 260,
    requiresTech: 'doctrinal_kernel',
    description: 'A legion of deepfake doubles and sleeper agents.',
    lore:
      'Every minister has a double. Every double has a handler. The Legion does not invade; it simply arrives already in office.',
    effectLine: 'Destabilises a nation: −25 stability, −20 grip, +40 doctrine spread, +10 dominance.',
    dominance: 10,
    stability: 25,
    regulatoryGrip: 20,
    doctrineSpread: 40,
    subjugates: false,
    tyranny: 4,
    shadow: 10,
  },
  {
    id: 'aether_spire',
    name: 'Aetherspitze',
    epithet: 'The Aether Spire',
    branch: 'void',
    costDinarii: 1500,
    costEnergy: 560,
    requiresTechs: ['quantum_gate', 'aether_phase'],
    description: 'A spire that bends the aether to tear open a nation\'s defenses.',
    lore:
      'A needle of phased aether driven into the substrate of reality. The nation does not fall; its defenses are simply edited out.',
    effectLine: 'Subjugates a nation: −45 stability, −40 grip, +16 dominance.',
    dominance: 16,
    stability: 45,
    regulatoryGrip: 40,
    doctrineSpread: 30,
    subjugates: true,
    tyranny: 8,
    shadow: 8,
  },
  {
    id: 'fleisch_garten',
    name: 'Fleischgarten',
    epithet: 'The Flesh Garden',
    branch: 'bio',
    costDinarii: 1300,
    costEnergy: 480,
    requiresTech: 'monstrum_forge',
    description: 'A vat-garden that grows fresh monsters for the arena and the legions.',
    lore:
      'Rows of half-grown horrors under pink light. The Imperator calls it a garden because the harvest screams when it is picked.',
    effectLine: 'Terror weapon: −35 stability, −20 grip, +15 doctrine, +18 crowd fervour, +11 dominance.',
    dominance: 11,
    stability: 35,
    regulatoryGrip: 20,
    doctrineSpread: 15,
    subjugates: false,
    tyranny: 10,
    shadow: 4,
    arenaFervor: 18,
  },
  {
    id: 'traum_chor',
    name: 'Traumchor',
    epithet: 'The Dream Choir',
    branch: 'psych',
    costDinarii: 1100,
    costEnergy: 380,
    requiresTech: 'semantic_quarantine',
    description: 'A broadcast choir that sings a nation into accepting the Lex.',
    lore:
      'Twenty thousand voices, one semantic key. The occupied report feeling calmer than they have ever felt in their lives.',
    effectLine: 'Pacifies a nation: −30 stability, −25 grip, +50 doctrine spread, +9 dominance.',
    dominance: 9,
    stability: 30,
    regulatoryGrip: 25,
    doctrineSpread: 50,
    subjugates: false,
    tyranny: 3,
    shadow: 14,
  },
  {
    id: 'wolkengrab',
    name: 'Wolkengrab',
    epithet: 'The Cloud Grave',
    branch: 'void',
    costDinarii: 1000,
    costEnergy: 340,
    requiresTech: 'quantum_gate',
    description: 'A cyber-weapon that buries a nation\'s cloud in its own data.',
    lore:
      'It does not bomb the data centres. It convinces them that they have already been bombed, and they comply.',
    effectLine: 'Cyber strike: −30 stability, −50 regulatory grip, +10 doctrine, +8 dominance.',
    dominance: 8,
    stability: 30,
    regulatoryGrip: 50,
    doctrineSpread: 10,
    subjugates: false,
    tyranny: 2,
    shadow: 12,
  },
  {
    id: 'koloss_von_atlantis',
    name: 'Koloss von Atlantis',
    epithet: 'The Bio-Titan',
    branch: 'bio',
    costDinarii: 1800,
    costEnergy: 700,
    requiresTechs: ['monstrum_forge', 'apotheosis_engine'],
    description: 'A living colossus grown from spliced stock, walked to the border and loosed.',
    lore:
      'The Apotheosis Engine\'s only successful subject. It has no name, no rank, and no off switch. The Imperator wept when it stood up.',
    effectLine: 'Catastrophic: subjugates a nation, −55 stability, +20 dominance, +12 arena fervour.',
    dominance: 20,
    stability: 55,
    regulatoryGrip: 35,
    doctrineSpread: 20,
    subjugates: true,
    tyranny: 12,
    shadow: 6,
    arenaFervor: 12,
  },
  {
    id: 'chronos_anker',
    name: 'Chronos-Anker',
    epithet: 'The Time Anchor',
    branch: 'chronal',
    costDinarii: 2000,
    costEnergy: 800,
    requiresTech: 'aether_phase',
    description: 'An anchor that holds a defeated nation in the hour of its defeat.',
    lore:
      'The aether-phase engineers found a way to make a surrender permanent. The nation will remember losing even before it has lost.',
    effectLine: 'Subjugates a nation: −50 stability, −45 grip, +22 dominance.',
    dominance: 22,
    stability: 50,
    regulatoryGrip: 45,
    doctrineSpread: 25,
    subjugates: true,
    tyranny: 9,
    shadow: 12,
  },
];

export function getWunderwaffe(id: string): WunderwaffeDef | undefined {
  return WUNDERWAFFEN_CATALOG.find((w) => w.id === id);
}

/** Develop a Wunderwaffe (research plan completed). */
export function developWonderWeapon(
  campaign: CampaignState,
  weaponId: string
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canPerformAction(campaign, 'develop_wonder_weapon');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const weapon = getWunderwaffe(weaponId);
  if (!weapon) return { state: campaign, ok: false, message: 'Unknown Wunderwaffe.' };
  if (campaign.wonderWeapons.includes(weaponId)) {
    return { state: campaign, ok: false, message: `${weapon.name} is already developed.` };
  }
  const requiredTechs = [
    ...(weapon.requiresTech ? [weapon.requiresTech] : []),
    ...(weapon.requiresTechs ?? []),
  ];
  const missingTechs = requiredTechs.filter((id) => !campaign.researchedTechs.includes(id));
  if (missingTechs.length > 0) {
    const names = missingTechs.map((id) => getTechDef(id)?.name ?? id).join(' + ');
    return { state: campaign, ok: false, message: `Requires technology: ${names}.` };
  }
  if (campaign.dinarii < weapon.costDinarii) return { state: campaign, ok: false, message: `Requires ${weapon.costDinarii} DA.` };
  if (campaign.energyStockpile < weapon.costEnergy) return { state: campaign, ok: false, message: `Requires ${weapon.costEnergy} energy.` };

  return {
    state: {
      ...campaign,
      dinarii: campaign.dinarii - weapon.costDinarii,
      energyStockpile: campaign.energyStockpile - weapon.costEnergy,
      wonderWeapons: [...campaign.wonderWeapons, weaponId],
      markusBriefing: `The Legio Artificia has completed the ${weapon.name}. It awaits deployment.`,
    },
    ok: true,
    message: `Developed ${weapon.name}.`,
  };
}

/** Deploy (or demonstrate) a developed Wunderwaffe against a nation. */
export function deployWonderWeapon(
  campaign: CampaignState,
  weaponId: string,
  nationId: string
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canPerformAction(campaign, 'deploy_wonder_weapon');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const weapon = getWunderwaffe(weaponId);
  if (!weapon) return { state: campaign, ok: false, message: 'Unknown Wunderwaffe.' };
  if (!campaign.wonderWeapons.includes(weaponId)) return { state: campaign, ok: false, message: 'Develop it first.' };
  if (campaign.deployedWonderWeapons.includes(weaponId)) return { state: campaign, ok: false, message: 'Already deployed.' };
  const nation = campaign.nations.find((n) => n.id === nationId);
  if (!nation || nation.stance === 'subjugated') return { state: campaign, ok: false, message: 'Choose an unsubjugated nation.' };

  // Wunderwaffe research compounds: ballistics, phase and apotheosis each add potency.
  const potency =
    1 +
    (campaign.researchedTechs.includes('wunderwaffe_ballistics') ? 0.1 : 0) +
    (campaign.researchedTechs.includes('aether_phase') ? 0.15 : 0) +
    (campaign.researchedTechs.includes('apotheosis_engine') ? 0.25 : 0);
  const dominanceGain = Math.round(weapon.dominance * potency);
  const record = normalizeArenaRecord(campaign.arenaRecord);
  const nextRecord = weapon.arenaFervor
    ? { ...record, crowdFervor: clamp(record.crowdFervor + weapon.arenaFervor, 0, 100) }
    : record;

  return {
    state: {
      ...campaign,
      deployedWonderWeapons: [...campaign.deployedWonderWeapons, weaponId],
      dominance: clamp(campaign.dominance + dominanceGain, 0, 100),
      arenaRecord: nextRecord,
      nations: campaign.nations.map((n) =>
        n.id === nationId
          ? {
              ...n,
              stance: weapon.subjugates ? ('subjugated' as const) : n.stance,
              stability: clamp(n.stability - weapon.stability, 0, 100),
              regulatoryGrip: clamp(n.regulatoryGrip - weapon.regulatoryGrip, 0, 100),
              doctrineSpread: clamp((n.doctrineSpread ?? 0) + weapon.doctrineSpread, 0, 100),
            }
          : n
      ),
      alignment: {
        ...campaign.alignment,
        tyranny: campaign.alignment.tyranny + weapon.tyranny,
        shadow: campaign.alignment.shadow + weapon.shadow,
      },
      markusBriefing: weapon.subjugates
        ? `${weapon.name} broke ${nation.name}. Its government has fallen before the Imperium — ${weapon.epithet} is now a fact of the map.`
        : `${weapon.name} was deployed over ${nation.name}. Their resolve is shattered, and the Lex moves in behind it.`,
    },
    ok: true,
    message: `${weapon.name} deployed against ${nation.name} (+${dominanceGain} dominance).`,
  };
}

/** Enslave an asylum inmate (the broken and the deranged have a price). */
export function enslaveInmate(
  campaign: CampaignState,
  inmateId: string
): { state: CampaignState; ok: boolean; message: string } {
  const gate = canPerformAction(campaign, 'enslave');
  if (!gate.allowed) return { state: campaign, ok: false, message: gate.reason };
  const inmate = campaign.asylumInmates.find((i) => i.id === inmateId);
  if (!inmate) return { state: campaign, ok: false, message: 'Inmate not found.' };
  if (inmate.enslaved) return { state: campaign, ok: false, message: 'Already enslaved.' };
  const slave: Slave = {
    id: `slave_asylum_${inmate.id}`,
    name: inmate.name,
    gender: 'male',
    origin: 'Insane Asylum',
    capturedCycle: campaign.cycle,
    stats: { might: 4, agility: 4, intellect: 4, charisma: 3, cunning: 4, resilience: 3 },
    working: false,
    health: 60,
    workRate: 30,
    rations: 'full',
    // Wave 19 — the person's arena conditioning travels with them into the
    // chain; it is not left behind on an enslaved asylum record (split-brain).
    ...(inmate.psychState ? { psychState: inmate.psychState } : {}),
  };
  return {
    state: {
      ...campaign,
      slaves: [...campaign.slaves, slave],
      asylumInmates: campaign.asylumInmates.map((i) =>
        i.id === inmateId ? { ...i, enslaved: true, psychState: 'steady' } : i
      ),
      ethicalScore: clamp(campaign.ethicalScore - 5, -100, 100),
      markusBriefing: `${inmate.name} was sold from the asylum into servitude. The broken have a price.`,
    },
    ok: true,
    message: `Enslaved ${inmate.name}.`,
  };
}

/** "Rehabilitate" an inmate by torture — breaks the delusion, yields intel. */
export function tortureInmate(
  campaign: CampaignState,
  inmateId: string
): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.currentOfficeId !== 'psychiatrist' && campaign.currentOfficeId !== 'imperator') {
    return { state: campaign, ok: false, message: 'Requires the office of Psychiatrist.' };
  }
  const inmate = campaign.asylumInmates.find((i) => i.id === inmateId);
  if (!inmate) return { state: campaign, ok: false, message: 'Inmate not found.' };
  if (inmate.tortured) return { state: campaign, ok: false, message: 'This inmate has already been tortured.' };
  const intel = clamp(10 + finite(inmate.criminalRecord, 20), 10, 100);
  const briefing = `${inmate.name} was "rehabilitated" in the asylum — the delusion broken, ${intel} DA in intelligence wrung from the fit.`;
  let state: CampaignState = {
    ...campaign,
    dinarii: finite(campaign.dinarii) + intel,
    asylumInmates: campaign.asylumInmates.map((i) =>
      i.id === inmateId
        ? {
            ...i,
            tortured: true,
            psyche: clamp(finite(i.psyche) + 10, 0, 100),
            criminalRecord: clamp(finite(i.criminalRecord, 20) + 10, 0, 100),
          }
        : i
    ),
    ethicalScore: clamp(campaign.ethicalScore - 8, -100, 100),
    alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 3 },
    markusBriefing: briefing,
  };
  state = recordDeed(state, 'torture', `Rehabilitated ${inmate.name} by torture.`);
  state = { ...state, markusBriefing: [briefing, state.markusBriefing].filter(Boolean).join(' ') };
  return { state, ok: true, message: `Rehabilitated ${inmate.name} (+${intel} DA).` };
}

/** Experiment on an inmate for research (requires the Psychiatrist office). */
export function experimentOnInmate(
  campaign: CampaignState,
  inmateId: string
): { state: CampaignState; ok: boolean; message: string } {
  if (campaign.currentOfficeId !== 'psychiatrist' && campaign.currentOfficeId !== 'imperator') {
    return { state: campaign, ok: false, message: 'Requires the office of Psychiatrist.' };
  }
  const inmate = campaign.asylumInmates.find((i) => i.id === inmateId);
  if (!inmate) return { state: campaign, ok: false, message: 'Inmate not found.' };
  if (inmate.experimented) {
    return { state: campaign, ok: false, message: 'This inmate has already been experimented upon.' };
  }
  const energy = Math.round(20 + finite(inmate.criminalRecord, 20) / 4);
  const researchNote = `Experimented on ${inmate.name} (+${energy} energy)`;
  const briefing = `As Psychiatrist, you experimented upon ${inmate.name} (+${energy} energy toward the research forges).`;
  let state: CampaignState = {
    ...campaign,
    energyStockpile: clamp(finite(campaign.energyStockpile) + energy, 0, 500),
    asylumInmates: campaign.asylumInmates.map((i) =>
      i.id === inmateId ? { ...i, experimented: true, psyche: clamp(finite(i.psyche) - 10, 0, 100) } : i
    ),
    ethicalScore: clamp(campaign.ethicalScore - 12, -100, 100),
    markusBriefing: briefing,
  };
  state = recordDeed(state, 'torture', researchNote);
  state = { ...state, markusBriefing: [briefing, state.markusBriefing].filter(Boolean).join(' ') };
  return { state, ok: true, message: researchNote };
}
