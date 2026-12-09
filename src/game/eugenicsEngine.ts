/**
 * Eugenics — the Atlantean trait standard, set in counsel with Markus Vellus.
 * Heirs that fail the standard may be terminated (infanticide / familicide) or
 * granted "eternal enslavement" as an act of benevolence. The unfit bring
 * income and are rendered into organic power plants for the Imperium's energy.
 */
import { depositAtrocityDebt } from './atrocityDebt';
import type {
  CampaignState,
  DynastyHeir,
  EugenicsPolicy,
  PowerPlant,
  Slave,
  TraitId,
  UnterkindChild,
} from './types';
import { recordDeed } from './deedsEngine';
import { recordRemains } from './undertakerEngine';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export const TRAIT_LABELS: Record<TraitId, string> = {
  silver_tongued: 'Silver-Tongued',
  iron_blooded: 'Iron-Blooded',
  shadow_fingered: 'Shadow-Fingered',
  ascetic_jurist: 'Ascetic Jurist',
  ruthless_machiavellian: 'Ruthless Machiavellian',
  benevolent_steward: 'Benevolent Steward',
};

export const ALL_TRAITS: TraitId[] = [
  'silver_tongued',
  'iron_blooded',
  'shadow_fingered',
  'ascetic_jurist',
  'ruthless_machiavellian',
  'benevolent_steward',
];

/** Petition Markus Vellus to establish which traits are positive and negative. */
export function chooseEugenicsTraits(
  campaign: CampaignState,
  approvedTraits: TraitId[],
  rejectedTraits: TraitId[]
): CampaignState {
  const policy: EugenicsPolicy = { active: true, approvedTraits, rejectedTraits };
  const state = {
    ...campaign,
    eugenicsPolicy: policy,
    markusBriefing:
      'Markus Vellus approves the trait standard. Those who carry a rejected trait — or lack an approved one — no longer fit the Imperium.',
  };
  return evaluateEugenics(state);
}

/** Whether an heir meets the Atlantean trait standard. */
export function isHeirFit(heir: DynastyHeir, policy: EugenicsPolicy): boolean {
  if (!policy.active) return true;
  const traits = heir.inheritedTraitIds ?? [];
  if (traits.some((t) => policy.rejectedTraits.includes(t))) return false;
  if (policy.approvedTraits.length === 0) return true;
  return traits.some((t) => policy.approvedTraits.includes(t));
}

/** Re-evaluate every heir against the current policy. */
export function evaluateEugenics(campaign: CampaignState): CampaignState {
  const policy = campaign.eugenicsPolicy ?? { active: false, approvedTraits: [], rejectedTraits: [] };
  if (!policy.active) return campaign;
  return {
    ...campaign,
    dynasty: {
      ...campaign.dynasty,
      heirs: campaign.dynasty.heirs.map((h) => ({
        ...h,
        eugenicsStatus: (isHeirFit(h, policy) ? 'fit' : 'unfit') as 'fit' | 'unfit',
      })),
    },
  };
}

/** Terminate a single unfit heir — infanticide, rendered into the grid. */
export function terminateUnfitHeir(
  campaign: CampaignState,
  heirId: string
): { state: CampaignState; ok: boolean; message: string } {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'Heir not found.' };
  if (heir.eugenicsStatus !== 'unfit') return { state: campaign, ok: false, message: 'This heir meets the standard.' };

  const income = 80;
  const energy = 30;
  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + income,
    energyStockpile: clamp(campaign.energyStockpile + energy, 0, 500),
    dynasty: { ...campaign.dynasty, heirs: campaign.dynasty.heirs.filter((h) => h.id !== heirId) },
    ethicalScore: clamp(campaign.ethicalScore - 15, -100, 100),
    markusBriefing: `${heir.name} failed the standard and was terminated (+${income} DA, +${energy} energy).`,
  };
  state = recordDeed(state, 'infanticide', `Terminated ${heir.name} for failing the trait standard.`);
  state = depositAtrocityDebt(
    state,
    'eugenics',
    60,
    `You culled ${heir.name} for failing the trait standard; the household will remember.`
  );
  return { state, ok: true, message: `${heir.name} terminated.` };
}

/** Grant an unfit heir eternal enslavement — benevolence, and an organic power source. */
export function enslaveUnfitHeir(
  campaign: CampaignState,
  heirId: string
): { state: CampaignState; ok: boolean; message: string } {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'Heir not found.' };
  if (heir.eugenicsStatus !== 'unfit') return { state: campaign, ok: false, message: 'This heir meets the standard.' };

  const slave: Slave = {
    id: `slave_eugenics_${heirId}`,
    name: heir.name,
    gender: heir.gender,
    origin: 'Eternal Enslavement',
    capturedCycle: campaign.cycle,
    stats: heir.stats,
    working: true,
    health: 80,
    workRate: 50,
    rations: 'full',
  };
  const plant: PowerPlant = {
    id: `organic_${heirId}`,
    name: 'Organic Power Plant',
    tier: 1,
    output: 25,
    builtCycle: campaign.cycle,
  };
  const income = 60;
  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + income,
    energyStockpile: clamp(campaign.energyStockpile + 20, 0, 500),
    slaves: [...campaign.slaves, slave],
    powerPlants: [...campaign.powerPlants, plant],
    dynasty: { ...campaign.dynasty, heirs: campaign.dynasty.heirs.filter((h) => h.id !== heirId) },
    markusBriefing: `${heir.name} was granted eternal enslavement — an act of benevolence. Their labor now feeds the organic power plants (+${income} DA, +25 energy/cycle).`,
  };
  state = recordDeed(state, 'eugenics', `Enslaved ${heir.name} eternally for failing the trait standard.`);
  state = depositAtrocityDebt(
    state,
    'eugenics',
    70,
    `You bound ${heir.name} to eternal slavery; the bloodline remembers.`
  );
  return { state, ok: true, message: `${heir.name} enslaved eternally.` };
}

/** Terminate every unfit heir — familicide. */
export function terminateUnfitLineage(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  const unfit = campaign.dynasty.heirs.filter((h) => h.eugenicsStatus === 'unfit');
  if (unfit.length === 0) return { state: campaign, ok: false, message: 'No unfit heirs to terminate.' };
  const income = unfit.length * 80;
  const energy = unfit.length * 30;
  let state: CampaignState = {
    ...campaign,
    dinarii: campaign.dinarii + income,
    energyStockpile: clamp(campaign.energyStockpile + energy, 0, 500),
    dynasty: { ...campaign.dynasty, heirs: campaign.dynasty.heirs.filter((h) => h.eugenicsStatus !== 'unfit') },
    ethicalScore: clamp(campaign.ethicalScore - 30, -100, 100),
    markusBriefing: `The unfit lineage was purged (+${income} DA, +${energy} energy). The standard is absolute.`,
  };
  state = recordDeed(state, 'familicide', `Purged ${unfit.length} unfit heir(s) for failing the trait standard.`);
  // The bodies are left for the Libitinarius to burn or bury.
  for (const heir of unfit) {
    state = recordRemains(state, { name: heir.name, kind: 'heir', cause: 'purged for failing the trait standard', location: 'the domus' });
  }
  return { state, ok: true, message: `Terminated ${unfit.length} unfit heir(s).` };
}

/**
 * Send unfit children to the orphanage branded UNTERKIND — the eugenics reject,
 * marked on the forehead and sold to the arena as fodder for the Atlantis
 * Mädchen's first kills.
 */
export function sentenceUnfitToOrphanage(
  campaign: CampaignState
): { state: CampaignState; ok: boolean; message: string } {
  const unfit = campaign.dynasty.heirs.filter((h) => h.eugenicsStatus === 'unfit');
  if (unfit.length === 0) return { state: campaign, ok: false, message: 'No unfit children to brand.' };
  const branded: UnterkindChild[] = unfit.map((h) => ({
    id: `unterkind_${h.id}`,
    name: h.name,
    ageCycles: h.ageCycles,
    brand: 'Unterkind' as const,
  }));
  let state: CampaignState = {
    ...campaign,
    dynasty: { ...campaign.dynasty, heirs: campaign.dynasty.heirs.filter((h) => h.eugenicsStatus !== 'unfit') },
    unterkind: [...(campaign.unterkind ?? []), ...branded],
    markusBriefing: `${unfit.length} unfit child(ren) branded UNTERKIND and sent to the orphanage. The Mädchen will use them soon enough.`,
  };
  state = recordDeed(
    state,
    'eugenics',
    `Branded ${unfit.length} unfit child(ren) UNTERKIND and sent them to the orphanage.`
  );
  return { state, ok: true, message: `${unfit.length} branded UNTERKIND.` };
}
