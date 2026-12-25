/**
 * The Atlantis Mädchen — the elite of Atlantis.
 *
 * Girls of promise are sent to the training camps and tournament circuits to be
 * forged into veterans before puberty, their innocence and beauty a shield of
 * deception (§2.10 Memoranda on Asymmetric Personnel). Send her at once, if she
 * has potential.
 */
import type { CampaignState, DynastyHeir, MadchenDisciplineId } from './types';
import {
  advanceMadchenDiscipline,
  emptyMadchenDisciplines,
  madchenTrainingGraduationReady,
} from './madchenTraining';

/** Grit threshold (might + agility + resilience) for Mädchen potential. */
export const MADCHEN_POTENTIAL = 14;
/**
 * Legacy drill count kept for display and old saves. Wave 103 (E1): graduation
 * is driven by the discipline tree (`madchenTraining.ts`), not by this counter.
 */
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
          h.id === heirId
            ? { ...h, madchen: { enrolled: true, trainingCycles: 0, graduated: false, disciplines: emptyMadchenDisciplines() } }
            : h
        ),
      },
      markusBriefing: `${heir.name} is sent to the Atlantis Mädchen training camps. She will learn the blade before she learns to weep.`,
    },
    ok: true,
    message: `${heir.name} joins the Atlantis Mädchen.`,
  };
}

/**
 * The one graduation gate. ONE discipline at level 4 AND all four bloods are
 * required (Wave 103 E1); a guarded legacy-shaped fixture may still seed
 * graduated: true directly. Graduation plants the Knife rung of the E5 legend
 * ladder on her ledger; the rank itself is always re-derived from her record.
 */
function awardMadchenGraduation(campaign: CampaignState, heirIds: string[]): CampaignState {
  const ids = new Set(heirIds);
  const graduates = campaign.dynasty.heirs.filter((h) => ids.has(h.id)).map((h) => h.name);
  if (graduates.length === 0) return campaign;
  const graduatedHeirs = campaign.dynasty.heirs.map((h) =>
    ids.has(h.id)
      ? {
          ...h,
          madchen: {
            ...h.madchen!,
            graduated: true,
            legend: { rank: 'knife' as const, tier: 0, updatedCycle: campaign.cycle },
          },
        }
      : h
  );
  const rewardDa = MADCHEN_GRADUATE_REWARD_DA * graduates.length;
  const crowdFervor = Math.min(
    100,
    (campaign.arenaRecord?.crowdFervor ?? 0) + MADCHEN_GRADUATE_GLORY * graduates.length
  );
  return {
    ...campaign,
    dynasty: { ...campaign.dynasty, heirs: graduatedHeirs },
    dinarii: campaign.dinarii + rewardDa,
    arenaRecord: {
      ...campaign.arenaRecord,
      tournamentsHeld: campaign.arenaRecord?.tournamentsHeld ?? 0,
      tournamentsWon: campaign.arenaRecord?.tournamentsWon ?? 0,
      spectacleHigh: campaign.arenaRecord?.spectacleHigh ?? 0,
      crowdFervor,
    },
    markusBriefing: `${graduates.join(' and ')} graduate${graduates.length === 1 ? 's' : ''} the Atlantis Mädchen — ${
      graduates.length === 1 ? 'a veteran' : 'veterans'
    } before her time. The Imperium rewards the house with +${rewardDa} DA and the crowd's favour.`,
  };
}

/** Which discipline a tutor drills this cycle: one id for all, or a per-heir map. */
export type MadchenTrainingFocus = MadchenDisciplineId | Partial<Record<string, MadchenDisciplineId>>;

function focusForHeir(focus: MadchenTrainingFocus, heirId: string): MadchenDisciplineId {
  if (typeof focus === 'string') return focus;
  return focus[heirId] ?? 'gladius';
}

/**
 * Each cycle the camps drill each girl in her CHOSEN discipline. A girl already
 * at that discipline's cap is a no-op for the cycle; graduating needs one
 * discipline at level 4 plus all four bloods, never the legacy counter alone.
 * The per-cycle +1 combatLevel (cap 6) is kept from the original training loop.
 */
export function stepMadchenTraining(
  campaign: CampaignState,
  focus: MadchenTrainingFocus = 'gladius',
): CampaignState {
  const heirs = campaign.dynasty.heirs;
  // Defensive backstop for a state loaded exactly at the final gate.
  const alreadyReady = heirs.filter((h) => madchenTrainingGraduationReady(h)).map((h) => h.id);
  if (alreadyReady.length > 0) return awardMadchenGraduation(campaign, alreadyReady);

  let changed = false;
  const trained = heirs.map((h) => {
    if (!h.madchen?.enrolled || h.madchen.graduated) return h;
    const discipline = focusForHeir(focus, h.id);
    const advanced = advanceMadchenDiscipline(h, discipline);
    if (!advanced) return h;
    changed = true;
    const baseCycles = Number.isFinite(h.madchen.trainingCycles) ? h.madchen.trainingCycles : 0;
    const trainingCycles = baseCycles + 1;
    const combatLevel = Math.min(MADCHEN_MAX_COMBAT_LEVEL, (h.combatLevel ?? 0) + 1);
    return { ...advanced, combatLevel, madchen: { ...advanced.madchen!, trainingCycles } };
  });
  if (!changed) return campaign;

  const drilled: CampaignState = { ...campaign, dynasty: { ...campaign.dynasty, heirs: trained } };
  const ready = trained.filter((h) => madchenTrainingGraduationReady(h)).map((h) => h.id);
  return ready.length > 0 ? awardMadchenGraduation(drilled, ready) : drilled;
}

/**
 * Called after a victorious arena bout settles its final blood rite. If she has
 * already mastered one discipline (level 4) she immediately earns the Elite mark
 * and the graduation purse — never before, and never twice (graduated is the latch).
 */
export function graduateMadchenIfReady(campaign: CampaignState, heirId: string): CampaignState {
  const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
  if (!heir || !madchenTrainingGraduationReady(heir)) return campaign;
  return awardMadchenGraduation(campaign, [heirId]);
}
