/**
 * The Imperial Agenda & Progression State Machine — deterministic, state-aware
 * stage derivation, contextual feature gating, and guided step recommendations.
 *
 * Stages:
 *   1. vetting    — Trial of Spirit (§9999) + Regula Octava 3D AP duel
 *   2. citizen    — Civis Atlantis: Armory, Skills, Alley Brawl, Vetting Agent
 *   3. magistrate — Doctrinal Office holder: Civic Quarter role duties, Council, Arena
 *   4. domus      — Household & Dynasty: Courtship, Marriage, Heirs, Ludi Cursus
 *   5. hegemon    — High Power: Swarms, Wunderwaffen, Eugenics, Faith & Divus
 *
 * Pure and save-safe.
 */
import type {
  ActiveTheater,
  CampaignState,
  DoctrinalOfficeId,
  DynastyHeir,
  ProgressionStage,
} from './types';
import { canPerformAction } from './actionGating';
import {
  CIVIC_DUTIES,
  CIVIC_ROLE_RANK_XP,
  civicRoleDuties,
  civicRoleProgress,
  civicRoleRankLabel,
  currentCivicRole,
} from './civicRoleEngine';
import { civicInstrumentForRole } from './civicInstruments';
import { hasMadchenPotential, MADCHEN_POTENTIAL, MADCHEN_TRAINING_CYCLES } from './madchenEngine';
import { nextMadchenBloodRite } from './madchenBloodRites';
import {
  MADCHEN_OPERATIONS,
  madchenBloodlust,
  madchenOperationReadiness,
} from './madchenOperations';
import { arenaTrialPending } from './arenaTrial';
import { hasJungenPotential, JUNGEN_POTENTIAL } from './jungenEngine';
import {
  JUNGEN_RITE_LABELS,
  jungenBoardView,
  jungenGraduationHint,
  jungenRiteSteps,
  nextJungenRite,
} from './jungenBoardUi';

/** In-page targets a guided CTA can scroll to once its theater has mounted. */
export type GuideAnchor =
  | 'household-hub-panel'
  | 'domus-heir-card'
  | 'madchen-blood-rites'
  | 'madchen-operations-panel'
  | 'jungen-panel'
  | 'jungen-mission-board'
  | 'civic-instruments'
  | 'civic-role-panel';

export type PolitySubTabId =
  | 'overview'
  | 'citizens'
  | 'swarm'
  | 'lineage'
  | 'arena'
  | 'offices'
  | 'culturae'
  | 'chronicle';

export type StageFeatureId =
  | 'vetting_trial'
  | 'codex'
  | 'skills'
  | 'armory'
  | 'alley_brawl'
  | 'advance_cycle'
  | 'polity_overview'
  | 'polity_citizens'
  | 'polity_offices'
  | 'polity_chronicle'
  | 'polity_arena'
  | 'polity_lineage'
  | 'polity_swarm'
  | 'polity_culturae'
  | 'wartable'
  | 'council'
  | 'world3d'
  | 'combat'
  | 'courtship'
  | 'domus_household'
  | 'ludi_cursus'
  | 'eugenics'
  | 'faith'
  | 'swarms'
  | 'wunderwaffen'
  | 'zersetzung'
  | 'torture'
  | 'asylum'
  | 'vice_economy'
  | 'slave_economy'
  | 'shadow_ops'
  | 'legio'
  | 'five_year_plans'
  | 'news_wire';

export interface CampaignObjective {
  id: string;
  title: string;
  detail: string;
  cta: string;
  theater: ActiveTheater;
  politySubTab?: Exclude<PolitySubTabId, 'overview'>;
  /** In-page anchor to scroll into view after switching theater/sub-tab. */
  anchor?: GuideAnchor;
  /** Civic duty to open once the role panel lands (same ready entry the CTA names). */
  focusDutyId?: string;
  /** Opens the research window directly from the civic world. */
  opensTechTree?: boolean;
  /** Launches the one real-time Trial of the Thumb from the guided card. */
  arenaTrial?: boolean;
  done: boolean;
  /** Lower sorts first. */
  priority: number;
}

export interface GuidedNextStep {
  stage: ProgressionStage;
  stageNumber: 1 | 2 | 3 | 4 | 5;
  totalStages: 5;
  stageLabel: string;
  title: string;
  detail: string;
  cta: string;
  theater: ActiveTheater;
  politySubTab?: PolitySubTabId;
  anchor?: GuideAnchor;
  /** Civic duty to open once the role panel lands (same ready entry the CTA names). */
  focusDutyId?: string;
  /** Launches the one real-time Trial of the Thumb from the guided card. */
  arenaTrial?: boolean;
}

/** Local rank lookup (mirrors DOCTRINAL_OFFICES[].rank without creating import cycles). */
const OFFICE_RANK: Record<DoctrinalOfficeId, number> = {
  aspirans: 0,
  civis: 1,
  vetting_agent: 2,
  libitinarius: 2,
  legifer: 3,
  debt_collector: 3,
  archivist: 3,
  bartender: 3,
  consiliarius_ethicorum: 4,
  executioner: 4,
  scientist: 4,
  secret_agent: 4,
  diplomat: 4,
  chemist: 4,
  consiliarius_integritatis: 5,
  interrogator: 5,
  psychiatrist: 5,
  eugenicist: 5,
  custos_umbrae: 6,
  speculator: 6,
  torturer: 6,
  imperator: 7,
};

const STAGE_ORDER: Record<ProgressionStage, number> = {
  vetting: 1,
  citizen: 2,
  magistrate: 3,
  domus: 4,
  hegemon: 5,
};

/**
 * Deterministically derive the player's current ProgressionStage from live state.
 * Never trusts persisted `campaign.progressionStage` alone so save tampering cannot bypass gates.
 */
export function deriveProgressionStage(campaign: CampaignState): ProgressionStage {
  if (!campaign.vetting?.completed) {
    return 'vetting';
  }

  const officeId = campaign.currentOfficeId ?? 'aspirans';
  const officeRank = OFFICE_RANK[officeId] ?? 0;
  // Offices the sovereign has already held stay earned. Switching back to a
  // lower seat must not demote the stage (and silently drop Lineage, Household
  // or an in-progress battle on the next save load).
  const highestHeldRank = (campaign.unlockedOfficeIds ?? []).reduce(
    (max, id) => Math.max(max, OFFICE_RANK[id] ?? 0),
    officeRank
  );
  const dominance = Number.isFinite(campaign.dominance) ? campaign.dominance : 0;
  const cycle = Number.isFinite(campaign.cycle) ? campaign.cycle : 1;

  // Stage 5: High Power (Rank >= 4 OR Dominance >= 45 OR top shadow/imperial offices)
  if (
    highestHeldRank >= 4 ||
    dominance >= 45 ||
    officeId === 'imperator' ||
    officeId === 'custos_umbrae' ||
    officeId === 'speculator'
  ) {
    return 'hegemon';
  }

  // Magistrate is the mandatory gate before Domus. Only once the sovereign has
  // claimed a Rank 2+ office (or reached the equivalent Dominance/cycle
  // threshold) may marriage, heirs, or courtship advance them to Domus.
  const isMagistrate = highestHeldRank >= 2 || dominance >= 26 || cycle >= 3;
  if (!isMagistrate) return 'citizen';

  // Stage 4: Domus & Dynasty (Married OR Heirs OR active Courtship OR Rank >= 3 OR Dominance >= 28)
  const hasSpouse = Boolean(campaign.dynasty?.spouseAgentId || campaign.dynasty?.spouseName);
  const hasHeirs = (campaign.dynasty?.heirs?.length ?? 0) > 0;
  const hasCourtship = (campaign.courtship?.progress ?? 0) > 0;
  if (hasSpouse || hasHeirs || hasCourtship || highestHeldRank >= 3 || dominance >= 28) {
    return 'domus';
  }

  // Stage 3: Magistrate
  return 'magistrate';
}

export function getAllowedTheatersForStage(
  stage: ProgressionStage,
  hasActiveCombat: boolean
): ActiveTheater[] {
  // 'wartable' is a Magistrate+ campaign nav entry again: it is hidden from
  // Citizens and restored in the same stage switch that opens the war room.
  let base: ActiveTheater[];
  switch (stage) {
    case 'vetting':
      base = ['polity', 'world3d', 'codex'];
      break;
    case 'citizen':
      base = ['polity', 'world3d', 'skills', 'armory', 'codex'];
      break;
    case 'magistrate':
    case 'domus':
    case 'hegemon':
    default:
      base = ['polity', 'world3d', 'wartable', 'council', 'codex', 'skills', 'armory'];
      break;
  }
  return hasActiveCombat ? [...base, 'combat'] : base;
}

export function canAccessStageTheater(
  campaign: CampaignState,
  theater: ActiveTheater,
  hasActiveCombat = false
): boolean {
  const stage = deriveProgressionStage(campaign);
  return getAllowedTheatersForStage(stage, hasActiveCombat).includes(theater);
}

/** Whether an objective's theater and Polity sub-tab are available at the current stage. */
export function canAccessObjective(
  campaign: CampaignState,
  objective: Pick<CampaignObjective, 'theater' | 'politySubTab'>
): boolean {
  if (!canAccessStageTheater(campaign, objective.theater)) return false;
  if (!objective.politySubTab) return true;
  const stage = deriveProgressionStage(campaign);
  return getAllowedPolitySubTabsForStage(stage).includes(objective.politySubTab);
}

export function getAllowedPolitySubTabsForStage(stage: ProgressionStage): PolitySubTabId[] {
  switch (stage) {
    case 'vetting':
      return [];
    case 'citizen':
      return ['overview', 'citizens', 'offices', 'chronicle'];
    case 'magistrate':
      return ['overview', 'citizens', 'arena', 'offices', 'chronicle'];
    case 'domus':
      return ['overview', 'citizens', 'lineage', 'arena', 'offices', 'chronicle'];
    case 'hegemon':
    default:
      return ['overview', 'citizens', 'swarm', 'lineage', 'arena', 'offices', 'culturae', 'chronicle'];
  }
}

export function canAccessStageFeature(
  campaign: CampaignState,
  feature: StageFeatureId
): boolean {
  const stage = deriveProgressionStage(campaign);
  const rank = STAGE_ORDER[stage];

  switch (feature) {
    case 'vetting_trial':
    case 'codex':
    case 'world3d':
      return true;
    case 'skills':
    case 'armory':
    case 'alley_brawl':
    case 'advance_cycle':
    case 'polity_overview':
    case 'polity_citizens':
    case 'polity_offices':
    case 'polity_chronicle':
    case 'combat':
      return rank >= STAGE_ORDER.citizen;
    case 'wartable':
    case 'council':
    case 'polity_arena':
    case 'courtship':
    case 'five_year_plans':
      return rank >= STAGE_ORDER.magistrate;
    case 'polity_lineage':
    case 'domus_household':
    case 'ludi_cursus':
      return rank >= STAGE_ORDER.domus;
    case 'polity_swarm':
    case 'polity_culturae':
    case 'eugenics':
    case 'faith':
    case 'swarms':
    case 'wunderwaffen':
    case 'zersetzung':
    case 'torture':
    case 'asylum':
    case 'vice_economy':
    case 'slave_economy':
    case 'shadow_ops':
    case 'legio':
    case 'news_wire':
      return rank >= STAGE_ORDER.hegemon;
    default:
      return false;
  }
}

/**
 * The research window is the Archivist instrument. Every other role reaches
 * the Officina Scientiae by holding an Archivist office, never by a direct CTA.
 */
export function hasResearchInstrument(campaign: CampaignState): boolean {
  return civicInstrumentForRole(currentCivicRole(campaign).id)?.id === 'research';
}

/** The ready duty a citizen/magistrate CTA names — the same entry the role panel lists first. */
function nextReadyCivicDutyId(campaign: CampaignState): string | undefined {
  return civicRoleDuties(campaign).find(
    (entry) => !entry.completedThisCycle && !entry.locked && !entry.reason,
  )?.duty.id;
}

/**
 * W2-ONBOARD-01 — after the fourth blood the `drilling` branch stops matching,
 * and the generic Domus Hub fallback used to send the player away from the very
 * panel that owns her next move. This picks the first covert rung on the target
 * the panel selects (first live non-Imperial regulator) through the engine's
 * own readiness check, and names the shortfall in arena wins when bloodlust is
 * the only thing missing.
 */
interface EliteMadchenGuide {
  heirName: string;
  targetName: string;
  label: string;
  ready: boolean;
  reason: string;
  bloodCost: number;
  bloodlust: number;
  bloodBlocked: boolean;
}

function nextEliteMadchenGuide(campaign: CampaignState): EliteMadchenGuide | undefined {
  const elite = (campaign.dynasty?.heirs ?? []).find(
    (heir) => heir.madchen?.enrolled && heir.madchen.graduated,
  );
  if (!elite) return undefined;
  const target = campaign.nations.find((nation) => nation.id !== 'imperium' && nation.regulatorAlive);
  if (!target) return undefined;
  const operations = elite.madchen?.operations ?? [];
  const nextOperation = MADCHEN_OPERATIONS.find(
    (def) =>
      !operations.some(
        (op) => op.kind === def.kind && op.success && op.targetId === target.id,
      ),
  );
  if (!nextOperation) return undefined;
  const readiness = madchenOperationReadiness(campaign, elite.id, nextOperation.kind, target.id);
  const bloodlust = madchenBloodlust(elite);
  // Readiness checks bloodlust before target/coin/heat, so a graduate who has
  // bled and still sits under the cost is blocked on bloodlust alone.
  const bloodBlocked =
    !readiness.ok &&
    elite.madchen?.firstBloodCycle !== undefined &&
    bloodlust < nextOperation.bloodCost;
  return {
    heirName: elite.name,
    targetName: target.name,
    label: nextOperation.label,
    ready: readiness.ok,
    reason: readiness.reason,
    bloodCost: nextOperation.bloodCost,
    bloodlust,
    bloodBlocked,
  };
}

/**
 * Wave 118 — why a daughter cannot enter the Atlantis Mädchen. Returns null
 * for sons, for girls already enrolled, and for girls who meet the grit bar,
 * so a household can repeat the engine's own sentence on the heir's card.
 */
export function getMadchenIneligibilityReason(heir: DynastyHeir): string | null {
  if (heir.gender !== 'female' || heir.madchen?.enrolled) return null;
  const verdict = hasMadchenPotential(heir);
  return verdict.potential ? null : verdict.reason;
}

/**
 * Wave 118 — the two schools each get their own Stage-4 slot. A mixed house
 * holds both at once (a drilling daughter and a son waiting for the rites),
 * and a house with only daughters still hears that the Atlantis Jungen exists.
 * A slot is null when that school has nothing left to say (no such child yet
 * is a hint step, not null).
 */
export interface SchoolGuideSlots {
  madchen: GuidedNextStep | null;
  jungen: GuidedNextStep | null;
}

interface SchoolSlot {
  step: GuidedNextStep | null;
  /** True only when the slot names something the player can do right now. */
  actionable: boolean;
}

function domusGuideStep(
  fields: Pick<GuidedNextStep, 'title' | 'detail' | 'cta' | 'anchor'> & { politySubTab?: PolitySubTabId },
): GuidedNextStep {
  return {
    stage: 'domus',
    stageNumber: 4,
    totalStages: 5,
    stageLabel: 'Stage 4 of 5 · Domus & Dynasty',
    theater: 'polity',
    ...fields,
  };
}

function madchenSchoolSlot(campaign: CampaignState, heirs: DynastyHeir[]): SchoolSlot {
  const drilling = heirs.find((heir) => heir.madchen?.enrolled && !heir.madchen.graduated);
  if (drilling) {
    const cycles = Math.min(
      MADCHEN_TRAINING_CYCLES,
      Math.max(0, drilling.madchen?.trainingCycles ?? 0),
    );
    if (cycles >= MADCHEN_TRAINING_CYCLES) {
      const nextRite = nextMadchenBloodRite(drilling);
      const requirements = nextRite
        ? nextRite.requirements.map((r) => `${r.label} ${r.current}/${r.required}`).join(' · ')
        : 'All four bloods are sealed.';
      return {
        actionable: true,
        step: domusGuideStep({
          title: nextRite
            ? `${drilling.name}: seal the ${nextRite.title} to become Elite — ${nextRite.charge}`
            : `${drilling.name}: seal her Elite rank`,
          detail:
            `She has finished ${MADCHEN_TRAINING_CYCLES}/${MADCHEN_TRAINING_CYCLES} drills, but drills alone do not make a Mädchen Elite. ` +
            (nextRite
              ? `${nextRite.charge} Current mission: ${requirements}. `
              : 'All four bloods are sealed; close her training cycle to claim the Elite mark. ') +
            'Seal the First Blood in the Ludi Unterkind bout, then each named rite bout; her near-berserk rampage is the Fourth Blood.',
          cta: 'Open the Blood Rite Missions',
          politySubTab: 'lineage',
          anchor: 'madchen-blood-rites',
        }),
      };
    }
    return {
      actionable: true,
      step: domusGuideStep({
        title: 'The Mädchen are drilling',
        detail:
          `${drilling.name} is at the Atlantis Mädchen camp (${cycles}/${MADCHEN_TRAINING_CYCLES} drills). ` +
          'Cross another cycle to continue her training, or open her heir card to choose her training focus and follow the drill.',
        cta: 'Open the Heir Card',
        politySubTab: 'lineage',
        anchor: 'domus-heir-card',
      }),
    };
  }
  const eliteGuide = nextEliteMadchenGuide(campaign);
  if (eliteGuide) {
    return {
      actionable: true,
      step: domusGuideStep({
        title:
          eliteGuide.bloodBlocked
            ? `${eliteGuide.heirName}: hunger still rising — ${eliteGuide.label} ${eliteGuide.targetName}`
            : `${eliteGuide.heirName} · Elite — ${eliteGuide.label} ${eliteGuide.targetName}`,
        detail:
          (eliteGuide.bloodBlocked
            ? `${eliteGuide.reason} Her hunger rises each cycle — and every later arena win adds to it, while covert work spends it. `
            : `${eliteGuide.reason}. `) +
          'Open the Mädchen Dossier under Polity → Domus & Lineage for sabotage, bombing and assassination.',
        cta: 'Open the Mädchen Dossier',
        politySubTab: 'lineage',
        anchor: 'madchen-operations-panel',
      }),
    };
  }
  const eligible = heirs.find((heir) => !heir.madchen?.enrolled && hasMadchenPotential(heir).potential);
  if (eligible) {
    return {
      actionable: true,
      step: domusGuideStep({
        title: 'Send her to the Atlantis Mädchen',
        detail:
          `${eligible.name} has the grit for the Atlantis Mädchen. Open her heir card under Polity → Domus & Lineage ` +
          'and send her to the training camps — four drills and four sealed bloods make her Mädchen · Elite. Choose her training focus there (Gladius, Silence, Venom or Beastmastery).',
        cta: 'Open Her Heir Card',
        politySubTab: 'lineage',
        anchor: 'domus-heir-card',
      }),
    };
  }
  const blockedDaughter = heirs.find((heir) => getMadchenIneligibilityReason(heir) !== null);
  if (blockedDaughter) {
    const reason = getMadchenIneligibilityReason(blockedDaughter) ?? '';
    return {
      actionable: false,
      step: domusGuideStep({
        title: `${blockedDaughter.name}: not yet of the Mädchen — ${reason}`,
        detail:
          `${reason} The Atlantis Mädchen take daughters whose grit (might + agility + resilience) reaches ${MADCHEN_POTENTIAL}. ` +
          'Open her heir card to tutor her; the same sentence is printed on the card beside her grit.',
        cta: 'Open Her Heir Card',
        politySubTab: 'lineage',
        anchor: 'domus-heir-card',
      }),
    };
  }
  if (heirs.some((heir) => heir.gender === 'female')) return { actionable: false, step: null };
  return {
    actionable: false,
    step: domusGuideStep({
      title: 'The Atlantis Mädchen await a daughter',
      detail:
        `The Atlantis Mädchen take daughters whose grit (might + agility + resilience) reaches ${MADCHEN_POTENTIAL}. ` +
        'This house has no daughter yet — the firstborn child is a daughter. A son may enter the Concilium Umbrae instead.',
      cta: 'Open Domus & Lineage',
      politySubTab: 'lineage',
    }),
  };
}

function jungenSchoolSlot(campaign: CampaignState, heirs: DynastyHeir[]): SchoolSlot {
  const graduate = heirs.find((heir) => heir.jungen?.enrolled && heir.jungen.graduated);
  if (graduate) {
    const board = jungenBoardView(campaign, graduate.id);
    if (!board.boardDrawn) {
      return {
        actionable: true,
        step: domusGuideStep({
          title: `${graduate.name} is Junge · Elite — draw the mission board for cycle ${campaign.cycle}`,
          detail:
            'Open the Jungen Mission Board under Polity → Domus & Lineage and press “Draw the board”. Four petitions are then dealt for the cycle; ' +
            'the purse decides the queue (outbid a rival petition to jump ahead), then choose a method for ' +
            'every target and answer the leading petition. Resolve the board before the cycle turns.',
          cta: 'Open the Jungen Mission Board',
          politySubTab: 'lineage',
          anchor: 'jungen-mission-board',
        }),
      };
    }
    if (board.total > 0 && board.resolvedCount >= board.total) {
      return {
        actionable: true,
        step: domusGuideStep({
          title: `${graduate.name} · Elite — the board is answered for cycle ${campaign.cycle}`,
          detail:
            'Every petition on this cycle’s Jungen Mission Board is resolved. Cross another cycle to deal a fresh board, or open the board to review the resolutions and the purse.',
          cta: 'Open the Jungen Mission Board',
          politySubTab: 'lineage',
          anchor: 'jungen-mission-board',
        }),
      };
    }
    return {
      actionable: true,
      step: domusGuideStep({
        title: `${graduate.name} is Junge · Elite — answer a petition on the mission board`,
        detail:
          'Open the Jungen Mission Board under Polity → Domus & Lineage. The board is drawn for this cycle: four petitions, ' +
          'and the purse decides the queue (outbid a rival petition to jump ahead), then choose a method for ' +
          'every target and answer the leading petition. Resolve the board before the cycle turns.',
        cta: 'Open the Jungen Mission Board',
        politySubTab: 'lineage',
        anchor: 'jungen-mission-board',
      }),
    };
  }
  const drillingJunge = heirs.find((heir) => heir.jungen?.enrolled && !heir.jungen.graduated);
  if (drillingJunge) {
    const nextRite = nextJungenRite(drillingJunge);
    const steps = jungenRiteSteps(drillingJunge);
    const sealed = steps.filter((step) => step.sealed).length;
    return {
      actionable: true,
      step: domusGuideStep({
        title: nextRite
          ? `${drillingJunge.name}: seal the ${JUNGEN_RITE_LABELS[nextRite]} rite for the Atlantis Jungen`
          : `${drillingJunge.name}: all four Jungen rites sealed — finish the drills`,
        detail:
          `${drillingJunge.name} is of the Atlantis Jungen (${sealed}/4 mind rites sealed). ` +
          (nextRite
            ? `The rites are sealed in order: Zersetzung → torture → interrogation → splicing. Seal the ${JUNGEN_RITE_LABELS[nextRite]} rite next — read its brief in the Jungen Panel, choose its target, and the seal raises his darkness. `
            : 'Seal the next rite in order from the Jungen Panel; each one raises his darkness. ') +
          `${jungenGraduationHint(drillingJunge) ?? ''} Four drills and all four rites make him Junge · Elite.`,
        cta: 'Open the Jungen Panel',
        politySubTab: 'lineage',
        anchor: 'jungen-panel',
      }),
    };
  }
  const eligibleJunge = heirs.find((heir) => !heir.jungen?.enrolled && hasJungenPotential(heir).potential);
  if (eligibleJunge) {
    return {
      actionable: true,
      step: domusGuideStep({
        title: 'Send him to the Atlantis Jungen',
        detail:
          `${eligibleJunge.name} has the mind for the Atlantis Jungen. Open his heir card under Polity → Domus & Lineage ` +
          'and enrol him in the Concilium Umbrae — four drills and four mind rites (Zersetzung, torture, interrogation, splicing) make him Junge · Elite.',
        cta: 'Open the Jungen Panel',
        politySubTab: 'lineage',
        anchor: 'jungen-panel',
      }),
    };
  }
  const blockedSon = heirs.find(
    (heir) => heir.gender === 'male' && !heir.jungen?.enrolled && !hasJungenPotential(heir).potential,
  );
  if (blockedSon) {
    const verdict = hasJungenPotential(blockedSon);
    return {
      actionable: false,
      step: domusGuideStep({
        title: `${blockedSon.name}: not yet of the Jungen — ${verdict.reason}`,
        detail:
          `${verdict.reason} The Atlantis Jungen take sons whose intellect + cunning reaches ${JUNGEN_POTENTIAL}. ` +
          'Open his heir card to tutor him; the same sentence is printed beside his mind on the card.',
        cta: 'Open the Jungen Panel',
        politySubTab: 'lineage',
        anchor: 'jungen-panel',
      }),
    };
  }
  if (heirs.some((heir) => heir.gender === 'male')) return { actionable: false, step: null };
  return {
    actionable: false,
    step: domusGuideStep({
      title: 'The Atlantis Jungen await a son',
      detail:
        `The Atlantis Jungen take sons whose intellect + cunning reaches ${JUNGEN_POTENTIAL}. ` +
        `This house has no son yet — a second child is a son. Until he is of age, the Atlantis Mädchen take daughters of grit ${MADCHEN_POTENTIAL}.`,
      cta: 'Open Domus & Lineage',
      politySubTab: 'lineage',
    }),
  };
}

/**
 * Wave 118 — both school slots at once for a Stage-4 house (after the spouse
 * and heir steps are cleared). Each slot is independent of the other school.
 */
export function getSchoolGuideSlots(campaign: CampaignState): SchoolGuideSlots {
  const empty: SchoolGuideSlots = { madchen: null, jungen: null };
  if (deriveProgressionStage(campaign) !== 'domus') return empty;
  const hasSpouse = Boolean(campaign.dynasty?.spouseAgentId || campaign.dynasty?.spouseName);
  const heirs = campaign.dynasty?.heirs ?? [];
  if (!hasSpouse || heirs.length === 0) return empty;
  return {
    madchen: madchenSchoolSlot(campaign, heirs).step,
    jungen: jungenSchoolSlot(campaign, heirs).step,
  };
}

export function getGuidedNextStep(campaign: CampaignState): GuidedNextStep {
  const stage = deriveProgressionStage(campaign);

  if (stage === 'vetting') {
    if (arenaTrialPending(campaign)) {
      return {
        stage,
        stageNumber: 1,
        totalStages: 5,
        stageLabel: 'Stage 1 of 5 · Civis Aspirans',
        title: 'Trial of the Thumb',
        detail:
          'Before the Examinator-III inquiries, the Amphitheatrum offers one nonlethal real-time trial. Watch the house take the sand, back it once, and give the fallen a sparing or humiliating thumb. Skip it and no coin is lost; the trial is offered once this campaign.',
        cta: 'Enter the Trial of the Thumb',
        theater: 'combat',
        arenaTrial: true,
      };
    }
    const inquiries = campaign.vetting?.inquiries ?? [];
    const passed = campaign.vetting?.passedInquiryIds?.length ?? 0;
    const totalInq = Math.max(1, inquiries.length || 4);
    const duelWon = Boolean(campaign.vetting?.duelWon);
    if (passed < totalInq) {
      return {
        stage,
        stageNumber: 1,
        totalStages: 5,
        stageLabel: 'Stage 1 of 5 · Civis Aspirans',
        title: `Answer Examinator-III (${passed}/${totalInq} Inquiries)`,
        detail:
          'Meet Examinator-III in the 3D city and answer his speech-bubble inquiries under §9999.9999. Then defeat him in the Regula Octava duel to unlock Civis Atlantis citizenship.',
        cta: 'Face Examinator-III',
        theater: 'world3d',
      };
    }
    return {
      stage,
      stageNumber: 1,
      totalStages: 5,
      stageLabel: 'Stage 1 of 5 · Civis Aspirans',
      title: duelWon ? 'Seal Citizenship Record' : 'Enter the Regula Octava 3D Duel',
      detail:
        'Your doctrinal inquiries are verified. Return to Examinator-III in the city and enter the Regula Octava duel from his speech bubble.',
      cta: 'Enter Regula Octava Duel',
      theater: 'world3d',
    };
  }

  if (stage === 'citizen') {
    const role = currentCivicRole(campaign);
    if (!campaign.civicRole?.lastResult) {
      return {
        stage,
        stageNumber: 2,
        totalStages: 5,
        stageLabel: 'Stage 2 of 5 · Civis Atlantis',
        title: `Walk the Civic Quarter as ${role.name}`,
        detail: `Take one of your three ${role.verb} duties at a civic post. Each role has its own decisions and consequences — the city is where those decisions are paid for; the war itself is directed from the War Table once you hold a magistrate's chair.`,
        cta: 'Enter the Civic Quarter',
        theater: 'world3d',
        anchor: 'civic-role-panel',
        focusDutyId: nextReadyCivicDutyId(campaign),
      };
    }
    // After sealing a duty the next ready post is the real next step in the
    // street — do not jump the player to the 2D Skills tree while Post II is
    // still ready. Only when no duty is available do the older steps return.
    const dutyEntries = civicRoleDuties(campaign);
    const nextReadyDuty = dutyEntries.find(
      (entry) => !entry.completedThisCycle && !entry.locked && !entry.reason,
    );
    if (nextReadyDuty) {
      const post = ['I', 'II', 'III'][nextReadyDuty.index] ?? 'I';
      return {
        stage,
        stageNumber: 2,
        totalStages: 5,
        stageLabel: 'Stage 2 of 5 · Civis Atlantis',
        title: `Take Post ${post} — ${nextReadyDuty.duty.title}`,
        detail: `Your ${role.name} duties for this cycle are not done. ${nextReadyDuty.duty.description} When all three are sealed, Advance Cycle reopens the posts — or claim a new office in Polity → Offices.`,
        cta: `Take Post ${post}`,
        theater: 'world3d',
        anchor: 'civic-role-panel',
        focusDutyId: nextReadyDuty.duty.id,
      };
    }
    // GP-09: when every remaining post is rank-locked the old fall-through sent
    // a 20-XP Citizen to the Skill Tree or "Claim Your First Office" — a dead
    // end, because the only way to earn the missing XP is to Advance Cycle
    // and walk the reopened posts again. Name the lock, the shortfall, and the
    // move that opens it; the Civic Role panel carries the button.
    const rankLockedDuty = dutyEntries.find(
      (entry) => !entry.completedThisCycle && entry.locked,
    );
    if (rankLockedDuty) {
      const post = ['I', 'II', 'III'][rankLockedDuty.index] ?? 'I';
      const threshold = CIVIC_ROLE_RANK_XP[rankLockedDuty.duty.minRank - 1] ?? 0;
      const xp = civicRoleProgress(campaign).xp;
      const xpNeeded = Math.max(0, threshold - xp);
      return {
        stage,
        stageNumber: 2,
        totalStages: 5,
        stageLabel: 'Stage 2 of 5 · Civis Atlantis',
        title: `Advance Cycle — ${xpNeeded} XP to Post ${post}`,
        detail: `Post ${post} — ${rankLockedDuty.duty.title} — opens at ${role.name} rank ${civicRoleRankLabel(rankLockedDuty.duty.minRank)} (${threshold} XP); you hold ${xp} XP — ${xpNeeded} more XP needed. Advance Cycle reopens the duties you have sealed, so walking them again earns the XP that unlocks this post. Your sealed docket stays on the record.`,
        cta: 'Advance Cycle',
        theater: 'world3d',
        anchor: 'civic-role-panel',
        focusDutyId: rankLockedDuty.duty.id,
      };
    }
    if ((campaign.skillPoints ?? 0) > 0) {
      return {
        stage,
        stageNumber: 2,
        totalStages: 5,
        stageLabel: 'Stage 2 of 5 · Civis Atlantis',
        title: `Spend ${campaign.skillPoints} Skill Point(s) & Equip Gear`,
        detail:
          'Strengthen your civic character in the Skill Tree and Armory, spar in an Alley Brawl, then apply for a new office in Polity → Offices. Your office changes your civic role and its three distinct duties.',
        cta: 'Open Skill Tree',
        theater: 'skills',
      };
    }
    return {
      stage,
      stageNumber: 2,
      totalStages: 5,
      stageLabel: 'Stage 2 of 5 · Civis Atlantis',
      title: 'Claim Your First Office: Vetting Agent',
      detail:
        'Apply for Vetting Agent (Rank 2, requires 20% Dominance and 80 DA) in Polity → Offices. The office makes you a Vetting Agent: three new examination duties in the Civic Quarter, plus Council audiences and Stage 3.',
      cta: 'Open Offices',
      theater: 'polity',
      politySubTab: 'offices',
    };
  }

  if (stage === 'magistrate') {
    const role = currentCivicRole(campaign);
    // All three duties sealed this cycle: re-arm the guide instead of sending
    // the player back to a docket whose posts all read "Sealed". First name
    // the Amphitheatrum show, then the courtship → Domus on-ramp.
    // RT88-04: only an actually sealed slate re-arms the guide. A rank-locked or
    // otherwise unavailable duty also makes nextReadyCivicDutyId undefined — that
    // player must still read the "Serve as …" docket, not "your three duties are sealed".
    const dutiesThisCycle = civicRoleDuties(campaign);
    const allDutiesSealed =
      dutiesThisCycle.length > 0 && dutiesThisCycle.every((entry) => entry.completedThisCycle);
    if (nextReadyCivicDutyId(campaign) === undefined && allDutiesSealed) {
      const firstArenaDone =
        getCampaignObjectives(campaign).find((objective) => objective.id === 'first_arena')?.done ?? false;
      if (!firstArenaDone) {
        return {
          stage,
          stageNumber: 3,
          totalStages: 5,
          stageLabel: 'Stage 3 of 5 · Magistrate',
          title: 'Take your house to the Amphitheatrum',
          detail:
            'Your three duties are sealed for this cycle. Send your house into a Gladiator Games real-time show: watch the sand, intervene and wager live — the purse, the crowd and the Imperator’s attention all begin there.',
          cta: 'Open the Arena',
          theater: 'polity',
          politySubTab: 'arena',
        };
      }
      return {
        stage,
        stageNumber: 3,
        totalStages: 5,
        stageLabel: 'Stage 3 of 5 · Magistrate',
        title: 'Court a citizen to found a Domus',
        detail:
          'Open Polity → Citizens, pick a citizen and expand Courtship & Matrimonium. Requires courtship (60/100) + 45 Affinity and a matching moral compass; a ranked office also opens Domus & Dynasty.',
        cta: 'Open Citizens',
        theater: 'polity',
        politySubTab: 'citizens',
      };
    }
    return {
      stage,
      stageNumber: 3,
      totalStages: 5,
      stageLabel: 'Stage 3 of 5 · Magistrate',
      title: `Serve as ${role.name}: open your duty docket`,
      detail:
        `Your office changed your civic role. Walk to a civic post and use the ${role.verb} duty docket; every role now has different decisions, effects and trust. A ranked office or a courtship still opens Domus & Dynasty.`,
      cta: 'Open Civic Duties',
      theater: 'world3d',
      anchor: 'civic-role-panel',
      focusDutyId: nextReadyCivicDutyId(campaign),
    };
  }

  if (stage === 'domus') {
    const hasSpouse = Boolean(campaign.dynasty?.spouseAgentId || campaign.dynasty?.spouseName);
    const heirs = campaign.dynasty?.heirs ?? [];
    const hasHeirs = heirs.length > 0;
    if (!hasSpouse) {
      return {
        stage,
        stageNumber: 4,
        totalStages: 5,
        stageLabel: 'Stage 4 of 5 · Domus & Dynasty',
        title: 'Court & Seal Imperial Matrimonium',
        detail:
          'Raise Affinity (45+) and Courtship (60+) with an aligned citizen in Polity → Citizens, then seal marriage to build your Domus.',
        cta: 'Open Citizens',
        theater: 'polity',
        politySubTab: 'citizens',
      };
    }
    if (!hasHeirs) {
      return {
        stage,
        stageNumber: 4,
        totalStages: 5,
        stageLabel: 'Stage 4 of 5 · Domus & Dynasty',
        title: 'Welcome & Tutor an Imperial Heir',
        detail:
          'Open Polity → House & Lineage to register an heir (with full 2D + 3D character dossier), train beasts, or climb toward Rank 4.',
        cta: 'Open Domus & Lineage',
        theater: 'polity',
        politySubTab: 'lineage',
      };
    }
    const madchenSlot = madchenSchoolSlot(campaign, heirs);
    const jungenSlot = jungenSchoolSlot(campaign, heirs);
    const schoolSlot = madchenSlot.actionable
      ? madchenSlot
      : jungenSlot.actionable
        ? jungenSlot
        : undefined;
    if (schoolSlot?.step) return schoolSlot.step;
    if (hasHeirs) {
      return {
        stage,
        stageNumber: 4,
        totalStages: 5,
        stageLabel: 'Stage 4 of 5 · Domus & Dynasty',
        title: 'Hold a rite in the Domus Hub',
        detail:
          'Open Polity → House & Lineage and use the Domus Hub to hold a rite — invest an office, discipline the house, or keep an Ascetic Observance (one per cycle). Three consecutive observances earn the Codex label Ascetic, and a chain that includes a coin-costing vow pays an Auctoritas-scaled civic stipend of 25 + floor(Auctoritas / 5) DA (max 50).',
        cta: 'Open the Domus Hub',
        theater: 'polity',
        politySubTab: 'lineage',
        anchor: 'household-hub-panel',
      };
    }
    return {
      stage,
      stageNumber: 4,
      totalStages: 5,
      stageLabel: 'Stage 4 of 5 · Domus & Dynasty',
      title: 'Ascend to Hegemon (Rank 4+ or 45% Dominance)',
      detail:
        'Win a Gladiator Games real-time show, serve your civic role at the quarter’s posts, and claim a Rank 4 office to unlock High Power systems.',
      cta: 'Open Offices',
      theater: 'polity',
      politySubTab: 'offices',
    };
  }

  return {
    stage: 'hegemon',
    stageNumber: 5,
    totalStages: 5,
    stageLabel: 'Stage 5 of 5 · Hegemon & Divus',
    title:
      campaign.currentOfficeId === 'imperator'
        ? 'Steward the City & the Divus Question'
        : 'Claim the Public Imperator Throne (§0.1)',
    detail:
      campaign.currentOfficeId === 'imperator'
        ? 'Walk the Civic Quarter as Steward, hear the ward’s petitions, and weigh the Faith of Atlantis while Markus Vellus’s Shadow Chancery tends the ledger. Command the Operative Cadre and its theatre of interrogation from the Polity tabs, and open Vice & Labs for your own habit.'
        : 'Reach Custos Umbrae (Rank 6 — Guardian of Shadows) and 72% Dominance to claim the public Imperator seat under Markus Vellus’s Concilium Umbrae (Shadow Council, §2.10). The Operative Cadre and its theatre of interrogation answer to High Power; the Vice & Labs tab names your own habit.',
    cta: campaign.currentOfficeId === 'imperator' ? 'Walk the Civic Quarter' : 'Open Offices',
    theater: campaign.currentOfficeId === 'imperator' ? 'world3d' : 'polity',
    politySubTab: campaign.currentOfficeId === 'imperator' ? undefined : 'offices',
  };
}

const has = (campaign: CampaignState, techId: string) =>
  (campaign.researchedTechs ?? []).includes(techId);

/**
 * The Gutter's Cut is the first ready civic choice whose effects pay coin
 * (see `worldRites.gutterCutOffer`). We do not store a separate flag: the
 * campaign's own `lastResult` names the duty and the choice, and the choice
 * definition says whether it paid. Read-only: no save shape changes.
 */
function tookGutterCut(campaign: CampaignState): boolean {
  const last = campaign.civicRole?.lastResult;
  if (!last) return false;
  const duty = CIVIC_DUTIES.find((entry) => entry.id === last.dutyId);
  const choice = duty?.choices.find((entry) => entry.id === last.choiceId);
  return (choice?.effects.dinarii ?? 0) > 0;
}

export function getCampaignObjectives(campaign: CampaignState): CampaignObjective[] {
  const gladiatorWins = campaign.gladiatorWins ?? 0;
  const tamedCount = (campaign.pets ?? []).filter((p) => p.tamed).length;
  const heirs = campaign.dynasty?.heirs?.length ?? 0;
  const hasSpouse = Boolean(campaign.dynasty?.spouseName);
  const hasPlant = (campaign.powerPlants ?? []).length > 0;
  const demand = campaign.imperatorArenaDemand ?? null;
  const hasTech = (campaign.researchedTechs ?? []).length > 0;
  const researchInstrument = hasResearchInstrument(campaign);
  const canBuildWunderwaffe = canPerformAction(campaign, 'develop_wonder_weapon').allowed;

  const objectives: CampaignObjective[] = [
    {
      id: 'vetting',
      title: 'Pass the Trial of Spirit',
      detail:
        'Answer Examinator-III (4 inquiries), then win the Regula Octava 3D AP duel. Nothing else in the Imperium unlocks until you are a Civis Atlantis.',
      cta: 'Go to the Trial',
      theater: 'world3d',
      done: Boolean(campaign.vetting?.completed),
      priority: 0,
    },
    {
      id: 'civic_duty',
      title: 'Take your first civic duty in the Quarter',
      detail:
        'Cross the north bridge to the Civic Quarter and answer a role duty at a civic post. Your office sets the role — citizen, vetting agent, steward and more — and each role has its own three decisions.',
      cta: 'Enter the Civic Quarter',
      theater: 'world3d',
      anchor: 'civic-role-panel',
      focusDutyId: nextReadyCivicDutyId(campaign),
      done: Boolean(campaign.civicRole?.lastResult),
      priority: 1,
    },
    {
      id: 'first_arena',
      title: 'Win a Gladiator Games Real-Time Show',
      detail:
        'Send your house into the Amphitheatrum\'s real-time auto-resolved show. Watch the sand, intervene and wager live — the purse, the crowd and the Imperator\'s attention all begin there.',
      cta: 'Open the Arena',
      theater: 'polity',
      politySubTab: 'arena',
      done: gladiatorWins > 0,
      priority: 1,
    },
    {
      id: 'imperator_demand',
      title: 'Answer the Imperator\'s demand',
      detail: demand
        ? `"${demand.title}" — ${demand.description} Reward: ${demand.rewardDinarii} DA, and suspicion cools.`
        : 'No demand stands. Advance a cycle and the throne will issue one.',
      cta: 'Open the Arena',
      theater: 'polity',
      politySubTab: 'arena',
      done: (campaign.arenaRecord?.demandsFulfilled ?? 0) > 0,
      priority: 1,
    },
    {
      id: 'dynasty',
      title: 'Secure the Domus',
      detail:
        'Marry, welcome an heir, or tame another beast. Family and war-stock are the long game: they fight, breed and scheme with you.',
      cta: 'Open the Domus',
      theater: 'polity',
      politySubTab: 'lineage',
      done: hasSpouse && heirs > 0 && tamedCount >= 2,
      priority: 3,
    },
    {
      id: 'brokers_scale',
      title: "Weigh The Gutter's Cut at The Broker's Scale",
      detail:
        "The Broker's Scale stands at the corner of the Civic Quarter. Its Gutter's Cut is your role's first predatory choice — a quiet payment now, someone else's burden later. Take the cut or leave the scale clean.",
      cta: "Walk to The Broker's Scale",
      theater: 'world3d',
      done: tookGutterCut(campaign),
      priority: 6,
    },
    {
      id: 'first_research',
      title: 'Open a civic research lane',
      detail: researchInstrument
        ? 'Pick one lane and commit: Aether Grid keeps the city lit, the Lex Machine archive preserves civic memory, the Vivarium feeds the arena and the Wunderwerk workshop serves the city’s public works.'
        : 'Research is an Archivist instrument. Hold an Archivist office — Archivist, Scientist, Chemist, Psychiatrist, Eugenicist or Libitinarius — then open the Officina Scientiae from the Civic Instruments panel.',
      cta: researchInstrument ? 'Open the Tech Tree' : 'Open Civic Instruments',
      theater: 'world3d',
      anchor: researchInstrument ? undefined : 'civic-instruments',
      opensTechTree: researchInstrument,
      done: hasTech,
      priority: 2,
    },
    {
      id: 'power_plant',
      title: 'Break ground on a power plant',
      detail:
        'Energy gates every late city work. An Aether Coil is the Steward’s charge; research Promethium Bloom for a 50% output jump.',
      cta: 'Open the Civic Quarter',
      theater: 'world3d',
      done: hasPlant,
      priority: 2,
    },
    {
      id: 'monstrum',
      title: 'Forge a monster for the sand',
      detail:
        'Research Genetic Splicing and the Monstrum Forge, then deploy a cross-bred beast alongside you in the real-time Gladiator Games show.',
      cta: 'Open the Arena',
      theater: 'polity',
      politySubTab: 'arena',
      done: has(campaign, 'monstrum_forge'),
      priority: 4,
    },
    {
      id: 'first_wunderwaffe',
      title: 'Build a Wunderwaffe',
      detail:
        'Reach the Imperator\'s office (or an imperial mandate), then develop a wonder weapon. Each is a one-use strategic rewrite.',
      cta: 'Open the Wunderwaffen',
      theater: 'polity',
      politySubTab: 'offices',
      done: (campaign.wonderWeapons ?? []).length > 0,
      priority: 5,
    },
    {
      id: 'skills',
      title: 'Spend your Skill Points',
      detail:
        'Skills buff the sovereign rather than gate actions. Six doctrinal branches; four nodes unlock active combat abilities.',
      cta: 'Open the Skill Tree',
      theater: 'skills',
      done: (campaign.skillPoints ?? 0) === 0 && (campaign.unlockedSkillIds ?? []).length > 0,
      priority: 3,
    },
    {
      id: 'council',
      title: 'Take an audience',
      detail:
        'Petition the Imperator Throne, Council, or Markus Vellus (Manus Velium) for laws, missions and authority.',
      cta: 'Open the Council',
      theater: 'council',
      done: (campaign.unlockedOfficeIds ?? []).length > 2 || campaign.currentOfficeId === 'imperator',
      priority: 4,
    },
  ];

  return objectives
    .filter((objective) => objective.id !== 'imperator_demand' || Boolean(demand))
    .filter((objective) => objective.id !== 'first_wunderwaffe' || canBuildWunderwaffe || objective.done)
    .sort((a, b) => Number(a.done) - Number(b.done) || a.priority - b.priority);
}

/** The next three incomplete objectives, plus completion totals. */
export function nextObjectives(campaign: CampaignState, limit = 3): {
  next: CampaignObjective[];
  done: number;
  total: number;
} {
  const all = getCampaignObjectives(campaign);
  return {
    next: all.filter((o) => !o.done).slice(0, limit),
    done: all.filter((o) => o.done).length,
    total: all.length,
  };
}
