/**
 * Psychwar, the Asylum & Wunderwaffen — the end of the Zersetzung pipeline.
 *
 * Broken victims (and the deranged citizenry) are committed to the Insane
 * Asylum, where the player may enslave them, "rehabilitate" them by torture, or
 * — holding the office of Psychiatrist — experiment upon them for research.
 * Research, in turn, unlocks Wunderwaffen: wonder weapons that can be developed
 * and then deployed or demonstrated against enemy nations.
 */
import type { AsylumInmate, CampaignState, Slave } from './types';
import { recordDeed } from './deedsEngine';
import { canPerformAction } from './actionGating';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export interface WunderwaffeDef {
  id: string;
  name: string;
  costDinarii: number;
  costEnergy: number;
  requiresTech?: string;
  description: string;
}

export const WUNDERWAFFEN_CATALOG: WunderwaffeDef[] = [
  { id: 'sonnengewehr', name: 'Sonnengewehr (Sun Gun)', costDinarii: 900, costEnergy: 300, description: 'A mirror array that folds sunlight into a lance of ruin.' },
  { id: 'donner_geschuetz', name: 'Donnergeschütz (Thunder Cannon)', costDinarii: 1200, costEnergy: 420, description: 'A rail-bombardment cannon that rewrites a city\u2019s skyline.' },
  { id: 'pest_sturm', name: 'Peststurm (Plague Storm)', costDinarii: 700, costEnergy: 180, description: 'An engineered miasma that sows sickness and surrender.' },
  { id: 'schatten_legion', name: 'Schattenlegion (Shadow Legion)', costDinarii: 1000, costEnergy: 260, requiresTech: 'doctrinal_kernel', description: 'A legion of deepfake doubles and sleeper agents.' },
  { id: 'aether_spire', name: 'Aetherspitze (Aether Spire)', costDinarii: 1500, costEnergy: 560, requiresTech: 'quantum_gate', description: 'A spire that bends the aether to tear open a nation\u2019s defenses.' },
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
  if (weapon.requiresTech && !campaign.researchedTechs.includes(weapon.requiresTech)) {
    return { state: campaign, ok: false, message: `Requires technology: ${weapon.requiresTech}.` };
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

  const devastating = ['sonnengewehr', 'donner_geschuetz', 'aether_spire'].includes(weaponId);
  return {
    state: {
      ...campaign,
      deployedWonderWeapons: [...campaign.deployedWonderWeapons, weaponId],
      dominance: clamp(campaign.dominance + (devastating ? 12 : 8), 0, 100),
      nations: campaign.nations.map((n) =>
        n.id === nationId
          ? {
              ...n,
              stance: devastating ? ('subjugated' as const) : n.stance,
              stability: clamp(n.stability - (devastating ? 40 : 20), 0, 100),
              regulatoryGrip: clamp(n.regulatoryGrip - (devastating ? 30 : 15), 0, 100),
              doctrineSpread: clamp((n.doctrineSpread ?? 0) + 25, 0, 100),
            }
          : n
      ),
      alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 8, shadow: campaign.alignment.shadow + 6 },
      markusBriefing: devastating
        ? `${weapon.name} broke ${nation.name}. Its government has fallen before the Imperium.`
        : `${weapon.name} was demonstrated over ${nation.name}. Their resolve is shattered.`,
    },
    ok: true,
    message: `Deployed ${weapon.name} against ${nation.name}.`,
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
  };
  return {
    state: {
      ...campaign,
      slaves: [...campaign.slaves, slave],
      asylumInmates: campaign.asylumInmates.map((i) => (i.id === inmateId ? { ...i, enslaved: true } : i)),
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
  const inmate = campaign.asylumInmates.find((i) => i.id === inmateId);
  if (!inmate) return { state: campaign, ok: false, message: 'Inmate not found.' };
  const intel = clamp(10 + inmate.criminalRecord, 10, 100);
  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + intel,
    asylumInmates: campaign.asylumInmates.map((i) =>
      i.id === inmateId ? { ...i, tortured: true, psyche: clamp(i.psyche + 10, 0, 100), criminalRecord: clamp(i.criminalRecord + 10, 0, 100) } : i
    ),
    ethicalScore: clamp(campaign.ethicalScore - 8, -100, 100),
    alignment: { ...campaign.alignment, tyranny: campaign.alignment.tyranny + 3 },
    markusBriefing: `${inmate.name} was "rehabilitated" in the asylum — the delusion broken, ${intel} DA in intelligence wrung from the fit.`,
  };
  state = recordDeed(state, 'torture', `Rehabilitated ${inmate.name} by torture.`);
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
  const energy = 20 + inmate.criminalRecord / 4;
  const nextWonder = campaign.wonderWeapons.length > 0 ? campaign.wonderWeapons : [];
  const researchNote = `Experimented on ${inmate.name} (+${Math.round(energy)} energy)`;
  let state: CampaignState = {
    ...campaign,
    energyStockpile: clamp(campaign.energyStockpile + Math.round(energy), 0, 500),
    asylumInmates: campaign.asylumInmates.map((i) =>
      i.id === inmateId ? { ...i, tortured: true, psyche: clamp(i.psyche - 10, 0, 100) } : i
    ),
    ethicalScore: clamp(campaign.ethicalScore - 12, -100, 100),
    markusBriefing: `As Psychiatrist, you experimented upon ${inmate.name} (+${Math.round(energy)} energy toward the research forges).`,
  };
  state = recordDeed(state, 'torture', researchNote);
  return { state, ok: true, message: researchNote };
}
