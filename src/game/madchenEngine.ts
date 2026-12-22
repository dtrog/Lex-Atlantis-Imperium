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
/** Graduation purse: +30 DA, and +5 arena glory (crowd favour). */
export const MADCHEN_GRADUATE_REWARD_DA = 30;
export const MADCHEN_GRADUATE_GLORY = 5;
/** Combat power a graduated Mädchen adds to attack and HP. */
export const MADCHEN_GRADUATE_COMBAT_BONUS = 8;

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

/**
 * The nameplate under an heir's name in the 3D city. Enrolled girls lose the
 * generic "Heir ·" tag and read as the order they belong to; graduates carry
 * the Elite mark.
 */
export function heirOverlayLabel(
  heir: Pick<DynastyHeir, 'doctrineFocus' | 'madchen'>,
): string {
  if (!heir.madchen?.enrolled) return `Heir · ${heir.doctrineFocus}`;
  const rank = heir.madchen.graduated ? 'Mädchen · Elite' : 'Mädchen';
  return `${rank} · ${heir.doctrineFocus}`;
}

/** Flat attack/HP bonus for a graduated Mädchen, else 0. */
export function madchenGraduateCombatBonus(heir: DynastyHeir | undefined): number {
  return isGraduatedMadchen(heir) ? MADCHEN_GRADUATE_COMBAT_BONUS : 0;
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
  const graduates: string[] = [];
  const trained = heirs.map((h) => {
    if (!h.madchen?.enrolled || h.madchen.graduated) return h;
    const trainingCycles = h.madchen.trainingCycles + 1;
    const graduated = trainingCycles >= MADCHEN_TRAINING_CYCLES;
    if (graduated) graduates.push(h.name);
    const combatLevel = Math.min(MADCHEN_MAX_COMBAT_LEVEL, (h.combatLevel ?? 0) + 1);
    return { ...h, combatLevel, madchen: { ...h.madchen, trainingCycles, graduated } };
  });

  let next: CampaignState = {
    ...campaign,
    dynasty: { ...campaign.dynasty, heirs: trained },
    markusBriefing:
      graduates.length > 0
        ? `${graduates.join(' and ')} graduate${graduates.length === 1 ? 's' : ''} the Atlantis Mädchen — ${
            graduates.length === 1 ? 'a veteran' : 'veterans'
          } before her time. The Imperium rewards the house with +${
            MADCHEN_GRADUATE_REWARD_DA * graduates.length
          } DA and the crowd's favour.`
        : campaign.markusBriefing,
  };

  if (graduates.length > 0) {
    // Each graduate earns the full purse and glory, even when several finish the
    // same cycle. Glory is tracked as arena crowd favour — the closest existing
    // equivalent.
    const rewardDa = MADCHEN_GRADUATE_REWARD_DA * graduates.length;
    const crowdFervor = Math.min(
      100,
      (campaign.arenaRecord?.crowdFervor ?? 0) + MADCHEN_GRADUATE_GLORY * graduates.length
    );
    next = {
      ...next,
      dinarii: next.dinarii + rewardDa,
      arenaRecord: {
        ...campaign.arenaRecord,
        tournamentsHeld: campaign.arenaRecord?.tournamentsHeld ?? 0,
        tournamentsWon: campaign.arenaRecord?.tournamentsWon ?? 0,
        spectacleHigh: campaign.arenaRecord?.spectacleHigh ?? 0,
        crowdFervor,
      },
    };
  }
  return next;
}
