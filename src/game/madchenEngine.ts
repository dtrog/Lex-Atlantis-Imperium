/**
 * The Atlantis Mädchen — the elite of Atlantis.
 *
 * Girls of promise are sent to the training camps and tournament circuits to be
 * forged into veterans before puberty, their innocence and beauty a shield of
 * deception (§2.10 Memoranda on Asymmetric Personnel). Send her at once, if she
 * has potential.
 */
import type { CampaignState, DynastyHeir } from './types';

/** Grit threshold (might + agility + resilience) for Mädchen potential. */
export const MADCHEN_POTENTIAL = 14;
export const MADCHEN_TRAINING_CYCLES = 4;
export const MADCHEN_MAX_COMBAT_LEVEL = 6;

export interface MadchenPotential {
  potential: boolean;
  reason: string;
}

/** Does this heir have the makings of the Atlantis Mädchen? */
export function hasMadchenPotential(heir: DynastyHeir): MadchenPotential {
  if (heir.gender !== 'female') {
    return { potential: false, reason: 'The Atlantis Mädchen are girls only.' };
  }
  const grit = heir.stats.might + heir.stats.agility + heir.stats.resilience;
  if (grit < MADCHEN_POTENTIAL) {
    return { potential: false, reason: `Her grit (${grit}) is beneath the Mädchen standard of ${MADCHEN_POTENTIAL}.` };
  }
  return { potential: true, reason: `Grit ${grit} — send her to the training camps at once.` };
}

/** A graduated Mädchen — an elite professional blade. */
export function isGraduatedMadchen(heir: DynastyHeir | undefined): boolean {
  return Boolean(heir?.madchen?.enrolled && heir.madchen.graduated);
}

/** Enrol a girl of promise in the Atlantis Mädchen training camps. */
export function enrollInMadchen(
  campaign: CampaignState,
  heirId: string
): { state: CampaignState; ok: boolean; message: string } {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir) return { state: campaign, ok: false, message: 'No such heir.' };
  if (heir.madchen?.enrolled) return { state: campaign, ok: false, message: `${heir.name} is already of the Mädchen.` };
  const check = hasMadchenPotential(heir);
  if (!check.potential) return { state: campaign, ok: false, message: check.reason };
  return {
    state: {
      ...campaign,
      dynasty: {
        ...campaign.dynasty,
        heirs: campaign.dynasty.heirs.map((h) =>
          h.id === heirId ? { ...h, madchen: { enrolled: true, trainingCycles: 0, graduated: false } } : h
        ),
      },
      markusBriefing: `${heir.name} is sent to the Atlantis Mädchen training camps. She will learn the blade before she learns to weep.`,
    },
    ok: true,
    message: `${heir.name} joins the Atlantis Mädchen.`,
  };
}

/** Each cycle the camps drill their girls — combat level rises toward graduation. */
export function stepMadchenTraining(campaign: CampaignState): CampaignState {
  const heirs = campaign.dynasty.heirs;
  if (!heirs.some((h) => h.madchen?.enrolled && !h.madchen.graduated)) return campaign;
  let newlyGraduated: string | null = null;
  const trained = heirs.map((h) => {
    if (!h.madchen?.enrolled || h.madchen.graduated) return h;
    const trainingCycles = h.madchen.trainingCycles + 1;
    const graduated = trainingCycles >= MADCHEN_TRAINING_CYCLES;
    if (graduated) newlyGraduated = h.name;
    const combatLevel = Math.min(MADCHEN_MAX_COMBAT_LEVEL, (h.combatLevel ?? 0) + 1);
    return { ...h, combatLevel, madchen: { ...h.madchen, trainingCycles, graduated } };
  });
  return {
    ...campaign,
    dynasty: { ...campaign.dynasty, heirs: trained },
    markusBriefing: newlyGraduated
      ? `${newlyGraduated} graduates the Atlantis Mädchen — a veteran before her time.`
      : campaign.markusBriefing,
  };
}
