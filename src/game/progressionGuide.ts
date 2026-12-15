/**
 * The Imperial Agenda & Progression State Machine — deterministic, state-aware
 * stage derivation, contextual feature gating, and guided step recommendations.
 *
 * Stages:
 *   1. vetting    — Trial of Spirit (§9999) + Regula Octava 3D AP duel
 *   2. citizen    — Civis Atlantis: Armory, Skills, Alley Brawl, Vetting Agent
 *   3. magistrate — Doctrinal Office holder: War Table, Council, 3D Imperium, Arena
 *   4. domus      — Household & Dynasty: Courtship, Marriage, Heirs, Ludi Cursus
 *   5. hegemon    — High Power: Swarms, Wunderwaffen, Eugenics, Faith & Divus
 *
 * Pure and save-safe.
 */
import type {
  ActiveTheater,
  CampaignState,
  DoctrinalOfficeId,
  ProgressionStage,
} from './types';
import { canPerformAction } from './actionGating';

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
  /** Opens the research window directly (War Table). */
  opensTechTree?: boolean;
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
  let base: ActiveTheater[];
  switch (stage) {
    case 'vetting':
      base = ['polity', 'codex'];
      break;
    case 'citizen':
      base = ['polity', 'skills', 'armory', 'codex'];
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
    case 'world3d':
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

export function getGuidedNextStep(campaign: CampaignState): GuidedNextStep {
  const stage = deriveProgressionStage(campaign);

  if (stage === 'vetting') {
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
          'Complete all four Trial of Spirit inquiries under §9999.9999, then defeat Examinator-III in 3D AP combat to unlock Civis Atlantis citizenship.',
        cta: 'Continue Trial of Spirit',
        theater: 'polity',
      };
    }
    return {
      stage,
      stageNumber: 1,
      totalStages: 5,
      stageLabel: 'Stage 1 of 5 · Civis Aspirans',
      title: duelWon ? 'Seal Citizenship Record' : 'Enter the Regula Octava 3D Duel',
      detail:
        'Your doctrinal inquiries are verified. Step into the 3D trial ground and win the turn-based AP duel against Examinator-III.',
      cta: 'Enter Regula Octava Duel',
      theater: 'polity',
    };
  }

  if (stage === 'citizen') {
    if ((campaign.skillPoints ?? 0) > 0) {
      return {
        stage,
        stageNumber: 2,
        totalStages: 5,
        stageLabel: 'Stage 2 of 5 · Civis Atlantis',
        title: `Spend ${campaign.skillPoints} Skill Point(s) & Equip Gear`,
        detail:
          'Strengthen your sovereign in the Skill Tree and Armory, spar in an Alley Brawl, then apply for Vetting Agent (20% Dominance, 80 DA) to unlock Stage 3 — or reach 26% Dominance without an office.',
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
        'Apply for Vetting Agent (Rank 2, requires 20% Dominance and 80 DA) in Polity → Offices to unlock the War Table, Council Audiences, and 3D Imperium; without an office, those unlock at 26% Dominance.',
      cta: 'Open Offices',
      theater: 'polity',
      politySubTab: 'offices',
    };
  }

  if (stage === 'magistrate') {
    if ((campaign.powerPlants ?? []).length === 0 || (campaign.researchedTechs ?? []).length === 0) {
      return {
        stage,
        stageNumber: 3,
        totalStages: 5,
        stageLabel: 'Stage 3 of 5 · Magistrate',
        title: 'Build Energy Infrastructure & Open Research',
        detail:
          'Visit the War Table to raise an Aether Coil, open a research lane, or launch a 3D AP Siege/Assassination mission.',
        cta: 'Open War Table',
        theater: 'wartable',
      };
    }
    if ((campaign.stats?.lawsDrafted ?? 0) === 0) {
      return {
        stage,
        stageNumber: 3,
        totalStages: 5,
        stageLabel: 'Stage 3 of 5 · Magistrate',
        title: 'Petition Markus Vellus for Your First Law',
        detail:
          'Visit Council → Laws to petition Markus Vellus for a statute, or court a citizen in Polity → Citizens to unlock Domus & Lineage.',
        cta: 'Open Council',
        theater: 'council',
      };
    }
    return {
      stage,
      stageNumber: 3,
      totalStages: 5,
      stageLabel: 'Stage 3 of 5 · Magistrate',
      title: 'Court a Citizen or Ascend to Legifer (Rank 3)',
      detail:
        'Begin a Courtship in Polity → Citizens (or claim a Rank 3 office) to unlock Domus & Dynasty management.',
      cta: 'Meet Citizens',
      theater: 'polity',
      politySubTab: 'citizens',
    };
  }

  if (stage === 'domus') {
    const hasSpouse = Boolean(campaign.dynasty?.spouseAgentId || campaign.dynasty?.spouseName);
    const hasHeirs = (campaign.dynasty?.heirs?.length ?? 0) > 0;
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
    return {
      stage,
      stageNumber: 4,
      totalStages: 5,
      stageLabel: 'Stage 4 of 5 · Domus & Dynasty',
      title: 'Ascend to Hegemon (Rank 4+ or 45% Dominance)',
      detail:
        'Win a Gladiator Games real-time show, expand your empire on the War Table, and claim a Rank 4 office to unlock High Power systems.',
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
        ? 'Consolidate World Hegemony & Divus Apotheosis'
        : 'Claim the Public Imperator Throne (§0.1)',
    detail:
      campaign.currentOfficeId === 'imperator'
        ? 'Command Swarms, Wunderwaffen, and the Faith of Atlantis across all theaters while Markus Vellus’s Shadow Chancery tends the ledger.'
        : 'Reach Custos Umbrae (Rank 6 — Guardian of Shadows) and 72% Dominance to claim the public Imperator seat under Markus Vellus’s Concilium Umbrae (Shadow Council, §2.10).',
    cta: campaign.currentOfficeId === 'imperator' ? 'Open War Table' : 'Open Offices',
    theater: campaign.currentOfficeId === 'imperator' ? 'wartable' : 'polity',
    politySubTab: campaign.currentOfficeId === 'imperator' ? undefined : 'offices',
  };
}

const has = (campaign: CampaignState, techId: string) =>
  (campaign.researchedTechs ?? []).includes(techId);

export function getCampaignObjectives(campaign: CampaignState): CampaignObjective[] {
  const gladiatorWins = campaign.gladiatorWins ?? 0;
  const tamedCount = (campaign.pets ?? []).filter((p) => p.tamed).length;
  const heirs = campaign.dynasty?.heirs?.length ?? 0;
  const hasSpouse = Boolean(campaign.dynasty?.spouseName);
  const hasPlant = (campaign.powerPlants ?? []).length > 0;
  const demand = campaign.imperatorArenaDemand ?? null;
  const hasTech = (campaign.researchedTechs ?? []).length > 0;
  const canBuildWunderwaffe = canPerformAction(campaign, 'develop_wonder_weapon').allowed;

  const objectives: CampaignObjective[] = [
    {
      id: 'vetting',
      title: 'Pass the Trial of Spirit',
      detail:
        'Answer Examinator-III (4 inquiries), then win the Regula Octava 3D AP duel. Nothing else in the Imperium unlocks until you are a Civis Atlantis.',
      cta: 'Go to the Trial',
      theater: 'polity',
      done: Boolean(campaign.vetting?.completed),
      priority: 0,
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
      id: 'first_research',
      title: 'Open a research lane',
      detail:
        'Pick one lane and commit: Aether Grid funds everything, Lex Machine converts nations, Vivarium feeds the arena, Wunderwerk ends wars.',
      cta: 'Open the Tech Tree',
      theater: 'wartable',
      opensTechTree: true,
      done: hasTech,
      priority: 2,
    },
    {
      id: 'power_plant',
      title: 'Break ground on a power plant',
      detail:
        'Energy gates every late tech and Wunderwaffe. Build an Aether Coil, then research Promethium Bloom for a 50% output jump.',
      cta: 'Open the War Table',
      theater: 'wartable',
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
