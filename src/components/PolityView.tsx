import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ASSET_PATHS } from '../game/data';
import { ArtPlateStrip } from './ArtworkPanels';
import { suspicionBand } from './suspicionBand';
import { computeBrands } from '../game/deedsEngine';
import { personalUpkeep } from '../game/financeEngine';
import { getCharacterPortrait } from '../game/characterPortraits';
import { suggestCitizenCandidates, suggestHeirNames } from '../game/characterGeneration';
import { getImperatorCandidateSlate } from '../game/imperatorReplenish';
import {
  CitizenInteractionKind,
  getMoralAlignmentInfo,
  heirGenderForOrdinal,
  heirStatVariance,
  nextHeirBirthOrdinal,
} from '../game/lifeSimEngine';
import {
  checkOfficeEligibility,
  DOCTRINAL_OFFICES,
  GeminiCollabPayload,
  getOfficeDef,
  OFFICE_SWITCH_FEE,
  resolveVettingInquiries,
  suggestNextOffice,
} from '../game/polityEngine';
import {
  AgentSwarm,
  ArenaCallingId,
  OfficePracticeId,
  AutonomousMissionKind,
  BftConsensusTopicKind,
  CampaignState,
  DynastyHeir,
  DoctrinalOfficeId,
  HeirDoctrineFocus,
  ImperialLaw,
  MadchenDisciplineId,
  JungenMindRiteKind,
  JungenMissionMethod,
  MissionType,
  OperativeRoleId,
  SubstanceId,
  SwarmCommsChannel,
  SwarmOperationKind,
  SwarmTheaterDomain,
  TraitId,
  VettingCandidate,
} from '../game/types';
import {
  ALL_IMPERIAL_LAWS,
  getEffectiveLawCost,
  hasLegislativeAuthority,
  isConstitutionalStatute,
  LAW_PETITION_FEE,
  PROVOCATIO_APPEAL_COST,
  PROVOCATIO_REVOKE_COST,
  provocatio,
} from '../game/strategyEngine';
import { SPECULATOR_STATE_CONTROL_GAIN } from '../game/stateSecurityEngine';
import { LiveSwarmDeliberationPayload, stepSwarmSimulation } from '../game/swarmEngine';
import { LINEAGE_LAWS } from '../game/lineageLaws';
import { AccusationEmblem, CourtingEmblem, InterrogationEmblem, LineageEmblem, SlaverEmblem } from './FeatureEmblems';
import {
  SLAVE_GRAIN_BATCH,
  SLAVE_GRAIN_CAP,
  SLAVE_GRAIN_PRICE,
  SLAVE_MARKET_PRICE,
  disciplineSlave,
  slaveFoodCost,
  slaveFoodYield,
  slaveValue,
  type SlaveRationPolicy,
} from '../game/slaveEconomyEngine';
import { TORTURE_TECHNIQUES } from '../game/tortureEngine';
import {
  ZERSETZUNG_LEDGER_VISIBLE,
  ZERSETZUNG_TECHNIQUES,
  zersetzungLedgerCountLabel,
  zersetzungSpeculatorEdgeLine,
  zersetzungStrikeCountLine,
} from '../game/propagandaEngine';
import { WunderwaffenPanel } from './WunderwaffenPanel';
import { ImperatorDispositionPanel } from './ImperatorDispositionPanel';
import { HouseholdHubPanel } from './HouseholdHubPanel';
import { RiteOfConsequence, diffConsequences, type RitePrompt } from './RiteOfConsequence';
import { previewAdultery, previewDisciplineSpouse } from '../game/spouseDynamics';
import { ArenaSeasonBoard } from './ArenaSeasonBoard';
import { ArenaCallingsPanel } from './ArenaCallingsPanel';
import { OfficePracticesPanel } from './OfficePracticesPanel';
import { psychStateLabel, stateOf } from '../game/officePractices';
import { CharacterStage3D } from './CharacterStage3D';
import type { BeastArchetype, HumanoidArchetype } from './scene3d';
import { ALL_TRAITS, TRAIT_LABELS, isHeirFit, isJungenSealed, listUnfitHeirs } from '../game/eugenicsEngine';
import { phrenologyGrade, isForeignSlave } from '../game/eugenicsGeneticsEngine';
import {
  faithTier,
  DIVUS_COST_AETHER,
  DIVUS_COST_DA,
  DIVUS_FAITH_FLOOR,
} from '../game/religionEngine';
import { pendingRemains, canTendTheDead } from '../game/undertakerEngine';
import { UNDERTAKER_WAGE, spouseToleratesUndertaking } from '../game/undertakerLifeEngine';
import { warProfessionals } from '../game/warProfessionEngine';
import { hasMadchenPotential, MADCHEN_POTENTIAL, MADCHEN_TRAINING_CYCLES } from '../game/madchenEngine';
import {
  MADCHEN_DISCIPLINES,
  MADCHEN_DISCIPLINE_DEFS,
  MADCHEN_DISCIPLINE_MAX_LEVEL,
  madchenDisciplineLevel,
} from '../game/madchenTraining';
import { madchenBloodRiteRecord, madchenFirstBloodOpponent, resolveFirstBloodLaunch } from '../game/madchenBloodRites';
import { hasJungenPotential, JUNGEN_POTENTIAL, JUNGEN_TRAINING_CYCLES, type JungenRiteProof } from '../game/jungenEngine';
import { darknessDroneFor, jungenAmbientDarkness, type JungenMissionEvent } from '../game/jungenAudio';
import type { CycleDigest } from './CycleLedgerDigest';
import { audioEngine } from '../game/audio';
import { HEIR_BRIBE_COST, HEIR_GIFT_COST } from '../game/heirInteractions';
import MadchenOperationsPanel from './MadchenOperationsPanel';
import JungenOperationsPanel, { type JungenPanelResult } from './JungenOperationsPanel';
import SchoolStrikePanel, { type SchoolStrikeMethod, type SchoolStrikeOptions } from './SchoolStrikePanel';
import FamilyPsychiatristPanel from './FamilyPsychiatristPanel';
import { ARENA_WEAPONS, isHybridBeast } from '../game/arenaGear';
import {
  arenaWoundEffectLabel,
  getArenaWound,
  remainingWoundCycles,
} from '../game/arenaWounds';
import {
  arenaEpithetBoonForKey,
  arenaEpithetBoonLabel,
  arenaLegendBoard,
} from '../game/arenaHonour';
import { arenaRivalBoard } from '../game/arenaFoes';
import { arenaTrainingOptions } from '../game/arenaTraining';
import { arenaFallenFervor, arenaFallenKeySet } from '../game/arenaFallen';
import { arenaLedger } from '../game/arenaLedger';
import { getArenaCircuitRank, nextCircuitRank } from '../game/arenaCircuitEngine';
import { OPERATIVE_ARCHETYPES, zersetzerTargetOptions } from '../game/operativeEngine';
import { canUseOffice, hasTech } from '../game/access';
import {
  canPerformAction,
  canPerformStageGatedAction,
  intercessioVeto,
  INTERCESSIO_OVERRIDE_DOMINANCE_COST,
  INTERCESSIO_OVERRIDE_TYRANNY,
} from '../game/actionGating';
import {
  CENSUS_AUDIT_THRESHOLD,
  CENSUS_FINE_CAP,
  censusClassLabel,
  censusDocket,
  censusTierWord,
  type CensusChoiceId,
} from '../game/censusEngine';
import {
  DAMNATIO_COST_DA,
  DAMNATIO_EXPOSURE_DELAY,
  DAMNATIO_STATE_CONTROL_SHIELD,
  damnatioStrikes,
  damnatioTargets,
} from '../game/damnatioEngine';
import {
  canAccessStageFeature,
  canAccessStageTheater,
  deriveProgressionStage,
  getAllowedPolitySubTabsForStage,
} from '../game/progressionGuide';
import {
  type DomusSubTabId,
  getDomusTabsForPlayer,
  getUrgentAgendaItems,
  shouldShowFinancePanel,
} from '../game/playerRelevance';
import {
  type CitizenRoleCircle,
  canCallCitizenRoleService,
  describeOperativeReadiness,
  getCitizenRoleSpec,
  isCitizenPatronBonded,
  summarizeCivicPatronage,
} from '../game/civicRolesEngine';
import { consultChildren } from '../game/spouseDynamics';
import { SwarmCommandPanel } from './SwarmCommandPanel';
import { beastAppearance, beastStrainOf, EXPERIMENTAL_STRAINS, isLegionReady } from '../game/beastLabEngine';
import type { RaceInterventionKind } from '../game/types';
import {
  getCursusChampionship,
  listRaceEntrants,
  RACE_CONDITIONS,
  raceCareerBoon,
  raceConditionFor,
  topRaceCareers,
} from '../game/raceEngine';
import { CURSUS_ROUNDS, cursusMomentumTier, rankCursusStandings } from '../game/cursusChampionship';
import { GoldenCursusIcon, WheelGlyph } from './CursusGlyphs';
import { MOMENTUM_ART, momentumArtId } from './raceArt';

function resolveCitizenArchetype(role?: string): HumanoidArchetype {
  switch (role) {
    case 'consiliarius_legalis':
    case 'consiliarius_ethicorum':
    case 'consiliarius_integritatis':
      return 'councillor';
    case 'custos_umbrae':
      return 'shadow_agent';
    case 'vetting_agent':
      return 'examinator';
    case 'civis_gladiator':
      return 'murmillo';
    case 'legifer':
      return 'councillor';
    default:
      return 'citizen';
  }
}

function resolveBeastArchetype(species?: string, id?: string): BeastArchetype {
  const hint = `${species ?? ''} ${id ?? ''}`.toLowerCase();
  if (hint.includes('panther')) return 'panther';
  if (hint.includes('wolf')) return 'dire_wolf';
  if (hint.includes('hound') || hint.includes('molossian')) return 'household_hound';
  return 'arena_lion';
}

/**
 * Wave 118 — the four doctrinal Focuses' intellect/cunning grants, mirrored from
 * welcomeHeir (src/game/lifeSimEngine.ts:1286-1291). The birth form uses them to
 * show the son's live mind before the player commits the 50 DA endowment.
 */
const HEIR_FOCUS_GRANTS: Record<HeirDoctrineFocus, Record<'intellect' | 'cunning', number>> = {
  Martial: { intellect: 1, cunning: 1 },
  Jurisprudence: { intellect: 3, cunning: 2 },
  Intrigue: { intellect: 2, cunning: 3 },
  Commerce: { intellect: 2, cunning: 2 },
};

const clampBirthPreviewStat = (value: number): number => Math.max(3, Math.min(12, Math.round(value)));

export interface SonMindPreview {
  intellect: number;
  cunning: number;
  mind: number;
  eligible: boolean;
  nextIsDaughter: boolean;
  /** The birth ordinal whose roll this preview is: the next child, or the next son if a daughter comes first. */
  sonOrdinal: number;
}

/**
 * Wave 118 — intellect + cunning a son would be born with under this Focus.
 * Runs the exact welcomeHeir formula and dice seed (src/game/lifeSimEngine.ts:1299-1308)
 * so the birth-form bar and the heir card cannot disagree.
 */
export function previewSonMind(campaign: CampaignState, focus: HeirDoctrineFocus): SonMindPreview {
  const spouse = campaign.autonomousAgents.find((a) => a.id === campaign.dynasty.spouseAgentId);
  const ordinal = nextHeirBirthOrdinal(campaign);
  const nextIsDaughter = heirGenderForOrdinal(ordinal) === 'female';
  // Wave 126 — when the next child is a daughter the bar is about the NEXT SON,
  // ordinal + 1: using her ordinal showed the daughter's roll and called it his.
  const sonOrdinal = nextIsDaughter ? ordinal + 1 : ordinal;
  const seed = `${campaign.profile.name}|${campaign.dynasty.houseName}|${campaign.dynasty.spouseAgentId ?? ''}|${campaign.dynasty.spouseName ?? ''}|${spouse?.role ?? ''}|${campaign.cycle}|${sonOrdinal}|${focus}`;
  const roll = (stat: 'intellect' | 'cunning') =>
    clampBirthPreviewStat(
      Math.round(
        4 +
          HEIR_FOCUS_GRANTS[focus][stat] +
          ((campaign.characterStats[stat] ?? 6) + (spouse?.stats?.[stat] ?? campaign.characterStats[stat] ?? 6)) / 6
      ) + heirStatVariance(seed, stat)
    );
  const intellect = roll('intellect');
  const cunning = roll('cunning');
  const mind = intellect + cunning;
  return {
    intellect,
    cunning,
    mind,
    eligible: mind >= JUNGEN_POTENTIAL,
    nextIsDaughter,
    sonOrdinal,
  };
}

/**
 * Wave 126 — the name suggestions speak for the same child welcomeHeir will
 * make: the sex comes from the birth ordinal, never the current roster length
 * (a removed heir changes the length, not the ordinal).
 */
export function suggestNextHeirNames(campaign: CampaignState, count = 3): string[] {
  return suggestHeirNames(campaign, heirGenderForOrdinal(nextHeirBirthOrdinal(campaign)), count);
}

/** Wave 118 — the Mädchen discipline this heiress trains on at the next camp cycle. */
export function heirMadchenFocus(heir: DynastyHeir): MadchenDisciplineId {
  const block = heir.madchen as (typeof heir.madchen & { trainingFocus?: MadchenDisciplineId }) | undefined;
  return block?.trainingFocus ?? 'gladius';
}

interface PolityViewProps {
  campaign: CampaignState;
  externalSubTab?: 'overview' | 'citizens' | 'swarm' | 'lineage' | 'arena' | 'offices' | 'culturae' | 'chronicle' | null;
  /**
   * Called after the externally-requested sub-tab has been applied (or rejected
   * as unavailable), letting the owner clear its request. Without this, a stale
   * guided tab re-applies on every stage change and overrides manual clicks.
   */
  onExternalSubTabConsumed?: () => void;
  /** World-first CTA: leave the read-only trial docket for the living 3D city. */
  onEnterTrialInCity?: () => void;
  onAnswerVetting: (inquiryId: string, optionIdx: number) => { accepted: boolean; feedback: string };
  onLaunchVettingDuel: () => void;
  onLaunchAlleyBrawl: () => void;
  onLaunchGladiatorGames: () => void;
  onLaunchSpectatorArena: () => void;
  /** Ludus Magni — the Patron Season (Wave 6). */
  onOpenArenaSeason: () => void;
  onStageArenaPatron: (requestId: string) => void;
  onEnterArenaFinale: () => void;
  onLaunchSpectatorBout: (
    category: 'ludi_asyli' | 'captivi_arena' | 'unterkind_practice' | 'poultry_spectacle' | 'monstrum_match' | 'pram_spectacle' | 'cruelty_match' | 'hybrid_spectacle',
    calling?: ArenaCallingId,
    subjectId?: string,
    madchenId?: string
  ) => void;
  onLaunchOwnFighterBout: (
    category: 'beast_venatio' | 'child_ludus' | 'spouse_arena' | 'slave_ludus',
    fighterId?: string,
    calling?: undefined,
    card?: {
      party?: string[];
      opponents?: Array<{ kind: 'asylum_wolf' | 'arena_lion' | 'murmillo' | 'retiarius' | 'barbarian_warlord' }>;
    }
  ) => void;
  onTradeArenaCalling: (id: ArenaCallingId, preferredTradeAssetId?: string) => void;
  onStageArenaCalling: (id: ArenaCallingId, preferredSpectacleAssetId?: string) => void;
  onPerformOfficePractice: (officeId: OfficePracticeId, protocolId: string, subjectId: string) => void;
  onApplyOffice: (officeId: DoctrinalOfficeId, statement: string) => { approved: boolean; message: string };
  onPetitionLaw: (lawId: string, overrideIntercessio?: boolean) => { ok: boolean; message: string };
  onOpenCouncilLaws: () => void;
  onStepPolity: () => void;
  onIssueDirective: (
    agentId: string,
    partnerAgentId: string | undefined,
    kind: AutonomousMissionKind,
    targetNationId: string
  ) => void;
  onVetNewCitizen: (name: string, role: 'legifer' | 'civis_merchant' | 'civis_gladiator') => { ok: boolean; message: string };
  onVetCitizenCandidate: (candidate: VettingCandidate) => { ok: boolean; message: string };
  onVetImperatorCandidate: (candidate: VettingCandidate) => { ok: boolean; message: string };
  onReplenishImperatorPopulation: () => { ok: boolean; message: string };
  onReplaceCampaign: (next: CampaignState | ((prev: CampaignState) => CampaignState)) => void;
  onApplyGeminiCollab: (payload: GeminiCollabPayload) => void;
  onInteractCitizen: (agentId: string, action: CitizenInteractionKind) => { success: boolean; summary: string };
  onCallCitizenRoleService?: (agentId: string) => { ok: boolean; message: string };
  onPerformPurgatio: () => { ok: boolean; message: string };
  onProposeMarriage: (agentId: string) => { ok: boolean; message: string };
  onCourtAgent: (agentId: string, approach: 'gift' | 'chat', input?: string) => { ok: boolean; message: string; affinityDelta: number };
  onDissolveMarriage: () => { ok: boolean; message: string };
  onSatisfySpouse: () => { ok: boolean; message: string };
  onDisciplineSpouse: () => { ok: boolean; message: string };
  onDefySpouse: () => { ok: boolean; message: string };
  onBribeSpouse: () => { ok: boolean; message: string };
  onAdultery: () => { ok: boolean; message: string };
  onGiveSpouseGift: () => { ok: boolean; message: string };
  onComplimentSpouse: () => { ok: boolean; message: string };
  onHelpSpouseCareer: () => { ok: boolean; message: string };
  onZersetzSpouseRival: () => { ok: boolean; message: string };
  onBribeSpouseSupervisor: () => { ok: boolean; message: string };
  onCommitSpouseToAsylum: () => { ok: boolean; message: string };
  onClearSpouseStigma: () => { ok: boolean; message: string };
  onExilePet: (petId: string) => { ok: boolean; message: string };
  onArenaPet: (petId: string) => { ok: boolean; message: string };
  onTerminatePetInFrontOfFamily: (petId: string) => { ok: boolean; message: string };
  onAskCompanionAboutSpouse: () => void;
  onWelcomeHeir: (heirName: string, doctrineFocus: HeirDoctrineFocus) => { ok: boolean; message: string };
  onTutorHeir: (heirId: string) => { ok: boolean; message: string };
  onDesignateHeir: (heirId: string) => void;
  onDictateLineageLaw: (lawId: string) => void;
  onRepealLineageLaw: (lawId: string) => void;
  onResolveInterrogation: (choice: 'confess' | 'resist') => void;
  onAccuse: (targetId: string, targetKind: 'agent' | 'heir', chargeId: string) => void;
  onEnactPunishment: (accusationId: string, mode: 'exile' | 'beasts') => void;
  onLodgeProvocatio?: (accusationId: string) => void;
  onResolveProvocatio?: (accusationId: string, verdict: 'uphold' | 'revoke') => void;
  onGrantCitizenship: (slaveId: string) => void;
  onMarrySlave: (slaveId: string) => void;
  onAssignSlaveToWork: (slaveId: string) => void;
  onDisciplineSlave: (slaveId: string, mode: 'work_harder' | 'eat_less' | 'work_less' | 'eat_more') => void;
  onKillSlave: (slaveId: string) => void;
  onSellSlave: (slaveId: string) => void;
  onTradeSlave: (slaveId: string, nationId: string) => { ok: boolean; message: string };
  onSellFamilyMember: (kind: 'heir' | 'spouse', id?: string) => { ok: boolean; message: string };
  onSetActiveSlave: (slaveId: string | null) => void;
  onBuySlave: () => void;
  onBuySlaveGrain: () => void;
  onSetSlaveRationPolicy: (policy: SlaveRationPolicy) => void;
  onExperimentGenetics: (slaveId: string) => void;
  onFinanceAction: (action: 'borrow_personal' | 'repay_personal' | 'borrow_imperial' | 'repay_imperial' | 'embezzle' | 'invest', amount: number) => void;
  /** Open the Rite of Consequence for a census declaration; refusal text is shown in-world. */
  onDeclareCensus: (choice: CensusChoiceId) => { ok: boolean; message: string };
  /** Open the Rite of Consequence for a damnatio strike; refusal text is shown in-world. */
  onApplyDamnatio: (factionId: string) => { ok: boolean; message: string };
  onInterrogatePrisoner: (prisonerId: string, techniqueId: string) => void;
  onViewInterrogation3D: (prisonerName: string, techniqueId: string) => void;
  onViewBeastLab3D: (beastId: string) => void;
  onMakeExample: (prisonerId: string) => void;
  onBeastInterrogation: (prisonerId: string, beastId: string) => void;
  onApplyZersetzung: (
    targetId: string,
    targetKind: 'agent' | 'heir' | 'slave' | 'rival_faction',
    techniqueId: string
  ) => void;
  onViewZersetzung3D: (targetName: string, techniqueId: string, techniqueName: string) => void;
  onViewTortureDungeon3D: (techniqueId?: string) => void;
  onPerformTortureAct: (description: string, targetNationId: string) => void;
  onRequestNewIdentity: () => { ok: boolean; message: string };
  onViewBeastZoo3D: () => void;
  onViewSlaveRanch3D: () => void;
  onEnslaveInmate: (inmateId: string) => void;
  onTortureInmate: (inmateId: string) => void;
  onExperimentOnInmate: (inmateId: string) => void;
  onDevelopWonderWeapon: (weaponId: string) => void;
  onDeployWonderWeapon: (weaponId: string, nationId: string) => void;
  onChooseEugenicsTraits: (approved: TraitId[], rejected: TraitId[]) => void;
  onTerminateUnfitHeir: (heirId: string) => void;
  onEnslaveUnfitHeir: (heirId: string) => void;
  onTerminateUnfitLineage: () => void;
  onSentenceUnfitToOrphanage: () => void;
  onAbolishEugenics: () => void;
  onEmancipateSlaves: () => void;
  onDemocratizeSociety: () => void;
  onRehabilitateInmate: (inmateId: string) => void;
  onDischargeInmate: (inmateId: string) => void;
  onTryOwnOfficers: () => void;
  onPardonPrisoners: () => void;
  onDeclareAtlantisReligion: () => void;
  onDeclareImperatorGod: () => void;
  onProclaimDivus: () => void;
  onDisposeRemains: (remainsId: string, method: 'burn' | 'bury') => void;
  onDisposeAllRemains: (method: 'burn' | 'bury') => void;
  onTakeUpWarProfession: (
    profession: 'mercenary' | 'gladiator',
    targetKind: 'player' | 'spouse' | 'heir',
    targetId?: string
  ) => void;
  onBuyArenaWeapon: (weaponId: string) => void;
  onEquipArenaWeapon: (loadoutKey: string, weaponId: string) => void;
  onUnequipArenaWeapon: (loadoutKey: string) => void;
  onTreatArenaWounds: (fighterKey: string) => void;
  onTrainArenaFighter: (fighterKey: string) => void;
  onEnrollMadchen: (heirId: string) => void;
  /** Wave 110 — enrol a son of mind in the Atlantis Jungen (Concilium Umbrae). */
  onEnrollJungen?: (heirId: string) => JungenPanelResult;
  /** Wave 110 — one psychiatrist session eases a Junge's darkness (d6+3, max four). */
  onTreatJungen?: (heirId: string) => JungenPanelResult;
  /** Send this exact daughter from her blood-rite mission card to the Ludi. */
  onEnterMadchenBloodRite?: (heirId: string) => void;
  /** Wave 105 — roll the 6–12 bloodlust die now (no cycle/training advance). */
  onRollMadchenBloodlust?: (heirId: string) => void;
  /** Wave 105 — execute any named target (family / pets / citizens) at bloodlust. */
  onExecuteMadchenExecution?: (heirId: string, targetId: string) => { ok: boolean; message: string };
  /** Wave 114 — the Atlantis Mädchen Strike Palette: assassinate / Zersetzung / torture / humiliate on any target. */
  onMadchenStrike?: (heirId: string, targetId: string, method: SchoolStrikeMethod) => { ok: boolean; message: string };
  /** Wave 114 / 116 — roll the Atlantis Jungen darkness die (6–12; any enrolled Junge, repeatable within the cycle). */
  onRollJungeDarkness?: (heirId: string) => void;
  /** Wave 114 / 116 / 119 — the Jungen's two strike methods: Zersetzung and torture, and only a Junge · Elite may strike. Zersetzung carries the chosen technique and gang brother. */
  onJungeStrike?: (
    heirId: string,
    targetId: string,
    method: SchoolStrikeMethod,
    options?: SchoolStrikeOptions
  ) => { ok: boolean; message: string };
  /** Wave 116 — seal the next mind rite in the fixed order (performJungenRite). */
  onPerformJungenRite?: (heirId: string, kind: JungenMindRiteKind, proof?: JungenRiteProof) => JungenPanelResult;
  /** Wave 116 — add an enrolled brother to a Junge's gang (max four). */
  onAddJungenGangBrother?: (heirId: string, brotherId: string) => JungenPanelResult;
  /** Wave 116 — dose a Junge from the black cabinet (doseJungeVice). */
  onDoseJungeVice?: (heirId: string, substance: SubstanceId) => JungenPanelResult;
  /** Wave 116 — write this cycle's mission board to the save (ensureJungenMissionBoard). */
  onEnsureJungenMissionBoard?: (jungeId: string) => JungenPanelResult;
  /** Wave 116 — sweeten one petition so it jumps the queue (outbidJungenMission). */
  onOutbidJungenMission?: (jungeId: string, missionId: string) => JungenPanelResult;
  /** Wave 197 — lay groundwork around one target for a better roll (applyJungenMissionGroundwork). */
  onLayJungenGroundwork?: (jungeId: string, missionId: string, targetId: string) => JungenPanelResult;
  /** Wave 116 — answer the leading petition with a method for every target (resolveJungenMission). */
  onResolveJungenMission?: (
    jungeId: string,
    missionId: string,
    methods: Record<string, JungenMissionMethod>,
    escalate: boolean
  ) => JungenPanelResult;
  /** Wave 132 — a board selection cue: the chosen method or escalate toggle (jungenMissionCueFor). */
  onMissionCue?: (event: JungenMissionEvent) => void;
  /** Wave 146 — reopen the last settled cycle digest from the Jungen ledger panel. */
  onReopenCycleDigest?: (digest: CycleDigest) => void;
  /** Wave 105 — praise, bribe or gift an heir: affinity and mood move. */
  onHeirInteract?: (heirId: string, kind: 'compliment' | 'bribe' | 'gift') => { ok: boolean; message: string };
  /** Wave 107 — the family psychiatrist: engage, dismiss or request a session. */
  onHireFamilyPsychiatrist?: (quality: number) => void;
  onDismissFamilyPsychiatrist?: () => void;
  onFamilyIntervention?: (targetId: string) => { ok: boolean; message: string };
  onExecuteMadchenOperation: (
    heirId: string,
    kind: import('../game/madchenOperations').MadchenOperationKind,
    targetId: string
  ) => { ok: boolean; message: string };
  onSpawnOperative: (roleId: OperativeRoleId) => void;
  onDismissOperative: (operativeId: string) => void;
  /** Wave 81 — standing orders for the Zersetzer (target faction / technique). */
  onDirectOperative: (
    operativeId: string,
    directive: { targetId?: string | null; techniqueId?: string | null }
  ) => void;
  onAscendAsHeir: (heirId: string) => { ok: boolean; message: string };
  onAdoptOrTameBeast: (beastId: string) => { ok: boolean; message: string };
  onTrainBeast: (beastId: string) => void;
  onBreedBeasts: (beastAId: string, beastBId: string) => void;
  onArmBeast: (beastId: string, armId: string) => void;
  onExposeBeast: (beastId: string, exposureId: 'chemical' | 'genetic' | 'radioactive') => void;
  onCrossBreedBeasts: (beastAId: string, beastBId: string) => void;
  onSellBeast: (beastId: string) => void;
  onTradeBeast: (beastId: string, nationId: string) => void;
  onSpliceBeast: (beastId: string) => void;
  onHybridBreedSentient: (beastId: string, targetId: string, kind: 'slave' | 'heir' | 'spouse') => void;
  onCloneBeast: (beastId: string) => void;
  onExperimentBeast: (beastId: string, strainId: string) => void;
  onRequestMissionAlly: (
    target: { kind: 'citizen'; agentId: string } | { kind: 'child'; heirId: string }
  ) => { accepted: boolean; message: string };
  onTriggerFamilyArgument: (topic?: 'Politics' | 'Money' | 'Morality' | 'Mission Risk') => { ok: boolean; message: string };
  onResolveFamilyArgument: (choiceId: string) => { ok: boolean; message: string };
  onResolveFamilyArgumentByChat: (text: string) => { ok: boolean; message: string };
  onApplyFamilyChatOutcome: (memberId: string | null, message: string, grievanceDelta?: number, childrenHappyDelta?: number) => void;
  onDecreeChildPunishment: (punishment: 'forgive' | 'discipline' | 'tutor' | 'punish') => void;
  onImperatorDictatesPunishment: () => void;
  onBargainWithImperator: (approach: 'reason' | 'plead' | 'bribe') => void;
  onObeyImperialMandate: (harsher: boolean) => void;
  onLaunchSwarmOperation: (
    swarmId: string,
    kind: SwarmOperationKind,
    targetNationId: string,
    autonomyMode?: AgentSwarm['autonomyMode']
  ) => void;
  onSetSwarmMode: (swarmId: string, mode: AgentSwarm['autonomyMode']) => void;
  onCreateCustomSwarm: (params: {
    name: string;
    codenameBadge?: string;
    memberAgentIds: string[];
    domain: SwarmTheaterDomain;
    stationedNationId: string;
  }) => { ok: boolean; message: string };
  onAcceptHandoff: (handoffId: string) => { ok: boolean; message: string };
  onRunBftConsensus: (params: {
    topicKind: BftConsensusTopicKind;
    title: string;
    clauseRef: string;
    swarmId?: string | null;
    targetId?: string;
  }) => void;
  onDispatchSwarmDirective: (text: string, channel: SwarmCommsChannel) => void;
  onApplyLiveSwarmDeliberation: (payload: LiveSwarmDeliberationPayload) => void;
  onDeploySwarmToBattle: (nationId: string, missionType: MissionType, swarmId: string) => void;
  onStartLanguageForge: (swarmId: string) => void;
  onForgeLanguageStep: (languageId: string, approach: 'verified' | 'rush') => void;
  onAdoptLinguaFranca: () => void;
  onOpenCompanionGuide: () => void;
  onOpenImperialBriefing: () => void;
  onOpenDispatches?: () => void;
  onOpenSkills?: () => void;
  onStartRace: (playerKey: string, wager: number, unleashHellhound: boolean) => { ok: boolean; message: string };
  onProclaimCursus: (championKey: string) => { ok: boolean; message: string };
  onNominateCursusChampion: (newKey: string) => { ok: boolean; message: string };
  onAbandonCursus: () => { ok: boolean; message: string };
  onResolveRace: () => { ok: boolean; message: string };
  onInterveneRace: (kind: RaceInterventionKind, targetKey: string) => { ok: boolean; message: string };
  onOpenRace3D: () => void;
  onExplore3DWorld?: () => void;
  onAdvanceCycle?: () => void;
}

type PolitySubTab = 'overview' | 'citizens' | 'swarm' | 'lineage' | 'arena' | 'offices' | 'culturae' | 'chronicle';
type ArenaView = 'hub' | 'fight' | 'cursus' | 'house' | 'offices' | 'all';

export const PolityView: React.FC<PolityViewProps> = ({
  campaign,
  externalSubTab,
  onExternalSubTabConsumed,
  onEnterTrialInCity,
  onLaunchAlleyBrawl,
  onLaunchGladiatorGames,
  onLaunchSpectatorArena,
  onOpenArenaSeason,
  onStageArenaPatron,
  onEnterArenaFinale,
  onLaunchSpectatorBout,
  onLaunchOwnFighterBout,
  onTradeArenaCalling,
  onStageArenaCalling,
  onPerformOfficePractice,
  onApplyOffice,
  onPetitionLaw,
  onOpenCouncilLaws,
  onStepPolity,
  onIssueDirective,
  onVetNewCitizen,
  onVetCitizenCandidate,
  onVetImperatorCandidate,
  onReplenishImperatorPopulation,
  onReplaceCampaign,
  onApplyGeminiCollab,
  onInteractCitizen,
  onCallCitizenRoleService,
  onPerformPurgatio,
  onProposeMarriage,
  onCourtAgent,
  onDissolveMarriage,
  onSatisfySpouse,
  onDisciplineSpouse,
  onDefySpouse,
  onBribeSpouse,
  onAdultery,
  onGiveSpouseGift,
  onComplimentSpouse,
  onHelpSpouseCareer,
  onZersetzSpouseRival,
  onBribeSpouseSupervisor,
  onCommitSpouseToAsylum,
  onClearSpouseStigma,
  onExilePet,
  onArenaPet,
  onTerminatePetInFrontOfFamily,
  onAskCompanionAboutSpouse,
  onWelcomeHeir,
  onTutorHeir,
  onDesignateHeir,
  onDictateLineageLaw,
  onRepealLineageLaw,
  onResolveInterrogation,
  onAccuse,
  onEnactPunishment,
  onLodgeProvocatio,
  onResolveProvocatio,
  onGrantCitizenship,
  onMarrySlave,
  onAssignSlaveToWork,
  onDisciplineSlave,
  onKillSlave,
  onSellSlave,
  onTradeSlave,
  onSellFamilyMember,
  onSetActiveSlave,
  onBuySlave,
  onBuySlaveGrain,
  onSetSlaveRationPolicy,
  onExperimentGenetics,
  onFinanceAction,
  onDeclareCensus,
  onApplyDamnatio,
  onInterrogatePrisoner,
  onViewInterrogation3D,
  onViewBeastLab3D,
  onMakeExample,
  onBeastInterrogation,
  onApplyZersetzung,
  onViewZersetzung3D,
  onViewTortureDungeon3D,
  onPerformTortureAct,
  onRequestNewIdentity,
  onViewBeastZoo3D,
  onViewSlaveRanch3D,
  onEnslaveInmate,
  onTortureInmate,
  onExperimentOnInmate,
  onDevelopWonderWeapon,
  onDeployWonderWeapon,
  onChooseEugenicsTraits,
  onTerminateUnfitHeir,
  onEnslaveUnfitHeir,
  onTerminateUnfitLineage,
  onSentenceUnfitToOrphanage,
  onAbolishEugenics,
  onEmancipateSlaves,
  onDemocratizeSociety,
  onRehabilitateInmate,
  onDischargeInmate,
  onTryOwnOfficers,
  onPardonPrisoners,
  onDeclareAtlantisReligion,
  onDeclareImperatorGod,
  onProclaimDivus,
  onDisposeRemains,
  onDisposeAllRemains,
  onTakeUpWarProfession,
  onBuyArenaWeapon,
  onEquipArenaWeapon,
  onUnequipArenaWeapon,
  onTreatArenaWounds,
  onTrainArenaFighter,
  onEnrollMadchen,
  onEnrollJungen,
  onTreatJungen,
  onEnterMadchenBloodRite,
  onRollMadchenBloodlust,
  onExecuteMadchenExecution,
  onMadchenStrike,
  onRollJungeDarkness,
  onJungeStrike,
  onPerformJungenRite,
  onAddJungenGangBrother,
  onDoseJungeVice,
  onEnsureJungenMissionBoard,
  onOutbidJungenMission,
  onLayJungenGroundwork,
  onResolveJungenMission,
  onMissionCue,
  onReopenCycleDigest,
  onHeirInteract,
  onHireFamilyPsychiatrist,
  onDismissFamilyPsychiatrist,
  onFamilyIntervention,
  onExecuteMadchenOperation,
  onSpawnOperative,
  onDismissOperative,
  onDirectOperative,
  onAscendAsHeir,
  onAdoptOrTameBeast,
  onTrainBeast,
  onBreedBeasts,
  onArmBeast,
  onExposeBeast,
  onCrossBreedBeasts,
  onSellBeast,
  onTradeBeast,
  onSpliceBeast,
  onHybridBreedSentient,
  onCloneBeast,
  onExperimentBeast,
  onStartRace,
  onProclaimCursus,
  onNominateCursusChampion,
  onAbandonCursus,
  onOpenRace3D,
  onRequestMissionAlly,
  onTriggerFamilyArgument,
  onResolveFamilyArgument,
  onResolveFamilyArgumentByChat,
  onApplyFamilyChatOutcome,
  onDecreeChildPunishment,
  onImperatorDictatesPunishment,
  onBargainWithImperator,
  onObeyImperialMandate,
  onLaunchSwarmOperation,
  onSetSwarmMode,
  onCreateCustomSwarm,
  onAcceptHandoff,
  onRunBftConsensus,
  onDispatchSwarmDirective,
  onApplyLiveSwarmDeliberation,
  onDeploySwarmToBattle,
  onStartLanguageForge,
  onForgeLanguageStep,
  onAdoptLinguaFranca,
  onOpenCompanionGuide,
  onOpenImperialBriefing,
  onOpenDispatches,
  onOpenSkills,
  onExplore3DWorld,
  onAdvanceCycle,
}) => {
  const stage = deriveProgressionStage(campaign);
  // Stable per stage: getAllowedPolitySubTabsForStage returns a fresh array each
  // call, and an unstable dependency here made the external-tab effect re-apply
  // a stale guided tab on every render, locking manual sub-tab clicks out.
  const allowedSubTabs = useMemo(() => getAllowedPolitySubTabsForStage(stage), [stage]);
  const [subTab, setSubTab] = useState<PolitySubTab>('overview');
  const [domusTab, setDomusTab] = useState<DomusSubTabId>('family');
  const [citizenCircleFilter, setCitizenCircleFilter] = useState<'all' | 'bonded' | CitizenRoleCircle>('all');
  const [citizenSearch, setCitizenSearch] = useState<string>('');
  const [showAllCitizens, setShowAllCitizens] = useState<boolean>(false);
  const [citizenDossierTab, setCitizenDossierTab] = useState<'bonds' | 'coerce' | 'errand'>('bonds');
  const financeDetailsRef = useRef<HTMLDetailsElement>(null);
  const domusTabs = useMemo(() => getDomusTabsForPlayer(campaign), [campaign]);
  const urgentAgenda = useMemo(() => getUrgentAgendaItems(campaign), [campaign]);
  const civicPatronage = useMemo(() => summarizeCivicPatronage(campaign), [campaign]);
  const financeNeedsAttention = shouldShowFinancePanel(campaign);

  useEffect(() => {
    if (!domusTabs.some((t) => t.id === domusTab)) {
      setDomusTab('family');
    }
  }, [domusTabs, domusTab]);

  // Wave 132 — the darkness you can hear: only while the Jungen panel is on
  // screen (the lineage tab, House & Heirs), the drone follows the darkest
  // enrolled son. Closing the tab, leaving the screen or muting stops it.
  useEffect(() => {
    const onJungenPanel = subTab === 'lineage' && domusTab === 'family';
    const darkness = onJungenPanel ? jungenAmbientDarkness(campaign) : null;
    audioEngine.setJungenDarknessDrone(darkness === null ? null : darknessDroneFor(darkness));
  }, [subTab, domusTab, campaign]);
  useEffect(() => () => audioEngine.setJungenDarknessDrone(null), []);

  useEffect(() => {
    if (stage === 'citizen' && citizenDossierTab === 'errand') {
      setCitizenDossierTab('bonds');
    }
  }, [stage, citizenDossierTab]);
  const [arenaView, setArenaView] = useState<ArenaView>(() => {
    // Quick-start demo / E2E boots keep the classic all-sections arena. Normal
    // play lands on the compact Arena Command Deck.
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') return 'all';
    return 'hub';
  });
  const [officeFilter, setOfficeFilter] = useState<'relevant' | 'unlocked' | 'all'>('relevant');
  // Arena loadout target per weapon, and trade destination per slave.
  const [arenaEquipTargets, setArenaEquipTargets] = useState<Record<string, string>>({});
  const [slaveTradeNations, setSlaveTradeNations] = useState<Record<string, string>>({});
  // Imperial Menagerie: id of the single beast whose action drawer is open (null = all collapsed).
  const [managePetId, setManagePetId] = useState<string | null>(null);
  // Multi-combatant spectacle card builder: chosen household fighters and the
  // opposing card. Local to the arena's own-fighter options only.
  const [ownCardParty, setOwnCardParty] = useState<string[]>([]);
  const [ownCardOpponents, setOwnCardOpponents] = useState<string[]>(['asylum_wolf', 'arena_lion']);

  useEffect(() => {
    if (!externalSubTab) return;
    if (allowedSubTabs.includes(externalSubTab)) {
      setSubTab(externalSubTab);
      // A guided Mädchen step names the lineage tab, but the operations panel
      // sits in the House & Heirs column — reveal that column so the anchor
      // target is actually visible rather than inside a hidden Domus sub-tab.
      if (externalSubTab === 'lineage') setDomusTab('family');
    }
    // One-shot: tell the owner the request has been handled so it cannot linger
    // and re-apply on a later stage change or remount, overriding manual tabs.
    onExternalSubTabConsumed?.();
  }, [externalSubTab, allowedSubTabs, onExternalSubTabConsumed]);

  useEffect(() => {
    if (stage !== 'vetting' && !allowedSubTabs.includes(subTab)) {
      setSubTab('overview');
    }
  }, [stage, allowedSubTabs, subTab]);

  // Switching Polity sections reveals that section's header rather than inheriting scroll depth.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, [subTab]);

  // When a loaded campaign has already completed vetting, land on Overview.
  useEffect(() => {
    if (campaign.vetting.completed && !externalSubTab) {
      setSubTab((current) => (current === 'offices' ? 'overview' : current));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign.vetting.completed]);
  const [showSimControls, setShowSimControls] = useState<boolean>(false);
  const [selectedAgentId, setSelectedAgentId] = useState<string>(campaign.autonomousAgents[0]?.id ?? '');
  const [interactionNotice, setInteractionNotice] = useState<string | null>(null);
  const [stakesPrompt, setStakesPrompt] = useState<RitePrompt | null>(null);
  // Stakes-first Domus: a roll that cannot be recalled is quoted before the
  // seal. Every displayed number comes from the same preview the commit path
  // calls, so the prompt and the chamber can never disagree.
  const openDisciplineWager = () => {
    const preview = previewDisciplineSpouse(campaign);
    if (!preview.ok || !preview.spouseName) {
      setInteractionNotice(preview.message);
      return;
    }
    const g = campaign.spouseState?.grievance ?? 0;
    const threshold = Math.round((preview.threshold ?? 0) * 100);
    const chance = Math.round((preview.chance ?? 0) * 100);
    const heldTo = Math.max(0, Math.min(100, g - 30));
    const backTo = Math.max(0, Math.min(100, g + 18));
    const count = campaign.spouseState?.disciplineBackfires ?? 0;
    const lines = [
      `Grievance ${g}/100 · backfire threshold ${threshold}% (${chance}% with your Luck).`,
      `If the lesson holds: grievance ${g} → ${heldTo} (−30) · no brand.`,
      `If it backfires: grievance ${g} → ${backTo} (+18) · the lesson fails.`,
      preview.brands
        ? `This is backfire ${count + 1} — the ${preview.brand} brand is recorded. Deed weight ${preview.deedWeight}.`
        : count >= 3
          ? `The ${preview.brand} brand is already on you. Deed weight ${preview.deedWeight}; this backfire records no further brand.`
          : `Backfire ${count + 1} of 3 toward the ${preview.brand} brand. Deed weight ${preview.deedWeight}.`,
    ];
    setStakesPrompt({
      title: `The Rod · ${preview.spouseName}`,
      clause: 'Lex Atlantis · The Heavy Hand',
      lines,
      confirmLabel: 'Deliver the discipline',
      execute: () => {
        const res = onDisciplineSpouse();
        setInteractionNotice(res.message);
      },
    });
  };

  const openAdulteryWager = () => {
    const slave = campaign.slaves.find((s) => s.health > 0);
    if (!slave) {
      setInteractionNotice('You have no slave.');
      return;
    }
    const preview = previewAdultery(campaign, slave.id);
    if (!preview.ok) {
      setInteractionNotice(preview.message);
      return;
    }
    const g = campaign.spouseState?.grievance ?? 0;
    const threshold = Math.round((preview.threshold ?? 0) * 100);
    const chance = Math.round((preview.chance ?? 0) * 100);
    const caughtTo = Math.min(100, g + 40);
    const lines = [
      `Catch chance ${chance}% with your Luck · base threshold ${threshold}%.`,
      `If caught: grievance ${g} → ${caughtTo} (+40) · ${preview.brand} brand · deed weight ${preview.deedWeight}.`,
      `If unseen: a secret heir is born to ${slave.name}; no brand, no grievance.`,
    ];
    if (preview.spouseEvil) {
      lines.push(
        `Poison exposure: ${Math.round(preview.poisonRisk * 100)}% on a caught affair — ${campaign.dynasty.spouseName ?? 'your spouse'} is the poisoning kind.`
      );
    }
    setStakesPrompt({
      title: `The Curtained Room · ${slave.name}`,
      clause: 'Lex Atlantis · The Unlawful Bed',
      lines,
      confirmLabel: 'Risk the bed',
      execute: () => {
        const res = onAdultery();
        setInteractionNotice(res.message);
      },
    });
  };

  const openSlaveOrderWager = (
    slaveId: string,
    mode: 'work_harder' | 'eat_less' | 'work_less' | 'eat_more'
  ) => {
    const before = campaign.slaves.find((s) => s.id === slaveId);
    if (!before) return;
    const next = disciplineSlave(campaign, slaveId, mode);
    const after = next.slaves.find((s) => s.id === slaveId);
    if (!after) return;
    const changed =
      before.health !== after.health || before.workRate !== after.workRate || before.rations !== after.rations;
    if (!changed) {
      setInteractionNotice('That order would change nothing.');
      return;
    }
    const lines = diffConsequences(campaign, next);
    if (before.rations !== after.rations) lines.push(`Rations → ${after.rations}`);
    const titles: Record<typeof mode, string> = {
      work_harder: 'Order harder labour',
      eat_less: 'Order reduced rations',
      work_less: 'Order lighter work',
      eat_more: 'Order full rations',
    };
    setStakesPrompt({
      title: titles[mode],
      clause: 'Lex Atlantis · The Household Ledger',
      lines,
      confirmLabel: 'Carry out the order',
      execute: () => {
        onDisciplineSlave(slaveId, mode);
      },
    });
  };
  const [courtshipChat, setCourtshipChat] = useState<string>('');
  const [courtshipLog, setCourtshipLog] = useState<Array<{ role: 'player' | 'suitor'; text: string }>>([]);
  const [courtshipSending, setCourtshipSending] = useState<boolean>(false);
  const [familyChat, setFamilyChat] = useState<string>('');
  const [eugenicsDraft, setEugenicsDraft] = useState<{ approved: TraitId[]; rejected: TraitId[] }>({
    approved: campaign.eugenicsPolicy?.approvedTraits ?? [],
    rejected: campaign.eugenicsPolicy?.rejectedTraits ?? [],
  });
  const [familyChatLog, setFamilyChatLog] = useState<Array<{ role: 'player' | 'member'; text: string }>>([]);
  const [familyChatMemberId, setFamilyChatMemberId] = useState<string>('');
  const [familySending, setFamilySending] = useState<boolean>(false);
  const [heirNameInput, setHeirNameInput] = useState<string>('');
  const [heirFocus, setHeirFocus] = useState<HeirDoctrineFocus>('Jurisprudence');
  // Wave 118 — the per-heir Mädchen discipline, persisted on heir.madchen.trainingFocus
  // (DynastyHeir in src/game/types.ts). It rides the save; seat-12's strategyEngine call
  // builds a per-heir focus map from the same field, and both pickers read this handler.
  const setMadchenTrainingFocus = (heirId: string, discipline: MadchenDisciplineId) => {
    onReplaceCampaign((prev) => ({
      ...prev,
      dynasty: {
        ...prev.dynasty,
        heirs: prev.dynasty.heirs.map((h) => {
          if (h.id !== heirId || !h.madchen) return h;
          return { ...h, madchen: { ...h.madchen, trainingFocus: discipline } };
        }),
      },
    }));
  };
  const madchenTrainingFocusMap: Partial<Record<string, MadchenDisciplineId>> = {};
  for (const h of campaign.dynasty.heirs) {
    if (h.madchen?.enrolled) madchenTrainingFocusMap[h.id] = heirMadchenFocus(h);
  }
  const [tortureActText, setTortureActText] = useState<string>('');
  const [tortureTargetNation, setTortureTargetNation] = useState<string>(campaign.nations[0]?.id ?? '');

  // Office application state
  const [selectedOfficeId, setSelectedOfficeId] = useState<DoctrinalOfficeId>('vetting_agent');
  const [applicationStatement, setApplicationStatement] = useState<string>('');
  const [applicationFeedback, setApplicationFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Legislative petition state — non-legislative offices must petition Markus.
  const [petitionLawId, setPetitionLawId] = useState<string>('');
  const [petitionFeedback, setPetitionFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Directive & Recruitment state
  const [directiveKind, setDirectiveKind] = useState<AutonomousMissionKind>('destabilize');
  const [directiveNationId, setDirectiveNationId] = useState<string>(campaign.nations[0]?.id ?? 'europa');
  const [directivePartnerId, setDirectivePartnerId] = useState<string>('');
  const [newCitizenName, setNewCitizenName] = useState<string>('');
  const [newCitizenRole, setNewCitizenRole] = useState<'legifer' | 'civis_merchant' | 'civis_gladiator'>('civis_merchant');
  const [recruitFeedback, setRecruitFeedback] = useState<string | null>(null);
  const [imperatorReplenishFeedback, setImperatorReplenishFeedback] = useState<string | null>(null);
  const [candidateSet, setCandidateSet] = useState<VettingCandidate[]>(() => suggestCitizenCandidates(campaign, 3));
  const raceEntrants = listRaceEntrants(campaign);
  const cursusState = getCursusChampionship(campaign);
  const cursusActive = cursusState.phase === 'active';
  const cursusRoundDef = CURSUS_ROUNDS[cursusState.round - 1] ?? CURSUS_ROUNDS[0];
  const raceInProgress = campaign.lastRace?.status === 'running';
  const [raceEntrantKey, setRaceEntrantKey] = useState<string>(() => raceEntrants[0]?.key ?? '');
  const [cursusSuccessorKey, setCursusSuccessorKey] = useState<string>('');
  const [raceWager, setRaceWager] = useState<number>(100);
  const [raceHellhound, setRaceHellhound] = useState<boolean>(false);
  const [candidateLoading, setCandidateLoading] = useState(false);

  // Gemini Autonomous Multi-Agent Collaboration state
  const [collabAgenda, setCollabAgenda] = useState<string>('');
  const [collabLoading, setCollabLoading] = useState<boolean>(false);
  const [collabError, setCollabError] = useState<string | null>(null);

  // Culturae & On-Request Lore Explanation state
  const [selectedCulturaeId, setSelectedCulturaeId] = useState<string>(campaign.culturaeEntries[0]?.id ?? '');
  const [customLoreQuery, setCustomLoreQuery] = useState<string>('');
  const [loreLoading, setLoreLoading] = useState<boolean>(false);
  const [loreAiAnswer, setLoreAiAnswer] = useState<string | null>(null);
  const [loreError, setLoreError] = useState<string | null>(null);

  // Keep the racer picker on the house champion while a Championship is active.
  useEffect(() => {
    if (!cursusActive) return;
    setRaceEntrantKey(cursusState.championKey);
  }, [cursusActive, cursusState.championKey]);

  const currentOffice = getOfficeDef(campaign.currentOfficeId);
  // W2-ECON-02: the cycle tick (seed tick #1, then Advance Cycle) settles the
  // autonomous-polity payout. The manual control only opens for an unsettled
  // legacy/imported cycle (polityTick < cycle) and locks again once used.
  const polityManualSettled = campaign.polityTick >= campaign.cycle;
  const moral = getMoralAlignmentInfo(campaign.ethicalScore);

  // ── Legislature & petition ──────────────────────────────────────────────
  // Only the Legifer and Imperator may draft statutes directly; every other
  // office must petition Markus Vellus (120 DA + the statute's enactment cost,
  // and he refuses below 20% Dominance).
  const legislativeAuthority = hasLegislativeAuthority(campaign);
  const petitionableLaws: ImperialLaw[] = [
    ...ALL_IMPERIAL_LAWS,
    ...(campaign.customImperialLaws ?? []),
  ].filter((law) => !campaign.enactedLawIds.includes(law.id));
  const selectedPetitionLaw =
    petitionableLaws.find((law) => law.id === petitionLawId) ?? petitionableLaws[0] ?? null;
  const selectedPetitionLawCost = selectedPetitionLaw
    ? getEffectiveLawCost(selectedPetitionLaw.dinariiCost, campaign)
    : 0;
  const petitionTotalCost = LAW_PETITION_FEE + selectedPetitionLawCost;
  const petitionDominanceMet = campaign.dominance >= 20;
  const petitionAffordable = campaign.dinarii >= petitionTotalCost;
  // Constitutional / emergency statutes face two extra gates on the petition
  // path: the Tribune's intercessio (one veto per cycle) and then the BFT quorum.
  const petitionConstitutional = isConstitutionalStatute(selectedPetitionLaw);
  const petitionIntercessio = petitionConstitutional
    ? intercessioVeto(campaign, 'emergency_statute')
    : null;
  const petitionVetoStanding = Boolean(
    petitionIntercessio?.usedThisCycle && petitionIntercessio.vetoed
  );
  const canOverridePetitionVeto = Boolean(
    petitionVetoStanding && petitionIntercessio?.canOverride
  );

  /** Jump straight to the offices tab with the recommended dossier selected. */
  const openOfficeApplications = (officeId?: DoctrinalOfficeId) => {
    if (officeId) {
      setSelectedOfficeId(officeId);
      setApplicationFeedback(null);
    }
    setSubTab('offices');
  };

  const raceRecord = campaign.raceRecord;
  const lastRace = campaign.lastRace ?? null;
  const championEligible = cursusActive && raceEntrants.some((e) => e.key === cursusState.championKey);
  const selectableRaceEntrants = cursusActive
    ? raceEntrants.filter((e) => e.key === cursusState.championKey)
    : raceEntrants;
  const selectedRaceEntrant =
    selectableRaceEntrants.find((e) => e.key === raceEntrantKey) ?? selectableRaceEntrants[0] ?? null;
  const cursusSuccessors = cursusActive
    ? raceEntrants.filter((e) => e.key !== cursusState.championKey)
    : [];
  const selectedSuccessorKey = cursusSuccessors.some((e) => e.key === cursusSuccessorKey)
    ? cursusSuccessorKey
    : (cursusSuccessors[0]?.key ?? '');
  const cursusTier = cursusMomentumTier(cursusState.momentum);
  const rankedCursus = cursusActive ? rankCursusStandings(cursusState.standings) : [];
  const unfitHeirs = listUnfitHeirs(campaign);
  const sealedJungenHeirs = campaign.dynasty.heirs.filter((heir) => isJungenSealed(heir));
  const selectedAgent =
    campaign.autonomousAgents.find((a) => a.id === selectedAgentId) ?? campaign.autonomousAgents[0];
  const selectedCulturae =
    campaign.culturaeEntries.find((c) => c.id === selectedCulturaeId) ?? campaign.culturaeEntries[0];
  const nextOfficeSuggestion = suggestNextOffice(campaign);
  const canSeeServitude = canAccessStageFeature(campaign, 'slave_economy') || campaign.slaves.length > 0 || campaign.currentOfficeId === 'imperator';
  const livingSlaves = campaign.slaves.filter((slave) => Number.isFinite(slave.health) && slave.health > 0);
  const granaryUpkeep = livingSlaves.reduce((sum, slave) => sum + slaveFoodCost(slave), 0);
  const granaryYield = livingSlaves.reduce((sum, slave) => sum + slaveFoodYield(slave), 0);
  const granaryStock = Number.isFinite(campaign.foodStockpile)
    ? Math.max(0, campaign.foodStockpile)
    : 0;
  const granaryShortfall = Math.max(
    0,
    granaryUpkeep - granaryStock - granaryYield
  );
  const granaryFull = granaryStock >= SLAVE_GRAIN_CAP;
  const granaryPurse = Number.isFinite(campaign.dinarii) ? campaign.dinarii : 0;
  const grainUnaffordable = granaryPurse < SLAVE_GRAIN_PRICE;
  const canSeeCourtship = canAccessStageFeature(campaign, 'courtship');
  const canApplyZersetzung = canPerformStageGatedAction(campaign, 'zersetzung', 'zersetzung').allowed;
  const canSeeZersetzung = Boolean(selectedAgent && canApplyZersetzung);
  const canSeeEugenics = stage === 'hegemon' || (stage === 'domus' && campaign.dynasty.heirs.length > 0) || canUseOffice(campaign, 'eugenicist');
  const canSeeVettingPrivilege = campaign.currentOfficeId === 'vetting_agent' || campaign.currentOfficeId === 'imperator';
  const showDomusOverviewCard = stage === 'domus' || stage === 'hegemon';

  const handleSendCourtship = async () => {
    const text = courtshipChat.trim();
    if (!text || courtshipSending) return;
    setCourtshipLog((prev) => [...prev, { role: 'player', text }]);
    setCourtshipChat('');
    setCourtshipSending(true);
    try {
      const res = await fetch('/api/courtship-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          suitorName: selectedAgent.name,
          suitorPersona: `${selectedAgent.officeTitle} · ${selectedAgent.clauseRef}`,
          suitorEthicalScore: selectedAgent.ethicalScore,
          playerName: campaign.profile.name,
          history: courtshipLog.map((m) => ({ role: m.role === 'suitor' ? 'assistant' : 'user', text: m.text })),
          message: text,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      const reply = data.reply || data.error || '…';
      setCourtshipLog((prev) => [...prev, { role: 'suitor', text: reply }]);
      onCourtAgent(selectedAgent.id, 'chat', text);
    } catch {
      setCourtshipLog((prev) => [...prev, { role: 'suitor', text: '…' }]);
    } finally {
      setCourtshipSending(false);
    }
  };

  const handleSendFamilyChat = async () => {
    const text = familyChat.trim();
    if (!text || familySending) return;
    const requested = familyChatMemberId
      ? campaign.dynasty.heirs.find((h) => h.id === familyChatMemberId)
      : undefined;
    if (familyChatMemberId && !requested) {
      // The selected child is no longer in the household — never silently
      // switch to another family member's voice.
      setFamilyChatMemberId('');
      setInteractionNotice('That family member is no longer with the household.');
      return;
    }
    const member = requested ?? campaign.dynasty.heirs[0];
    if (!member && !campaign.dynasty.spouseName) {
      setInteractionNotice('There is no family left to speak with.');
      return;
    }
    const memberName = member?.name ?? campaign.dynasty.spouseName ?? 'Your Family';
    const relation = member ? 'child' : 'spouse';
    const memberPersona = member ? member.persona : campaign.spouseState?.persona;
    const memberHistory = member ? member.history : campaign.spouseState?.history;
    const memberMood = member ? member.autonomyMood : (campaign.spouseState?.mood ?? '');
    const memberGrievance = member ? (100 - (member.affinity + 100) / 2) : (campaign.spouseState?.grievance ?? 0);
    setFamilyChatLog((prev) => [...prev, { role: 'player', text }]);
    setFamilyChat('');
    setFamilySending(true);
    try {
      const res = await fetch('/api/family-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberName,
          relation,
          playerName: campaign.profile.name,
          memberPersona,
          memberHistory,
          memberMood,
          memberGrievance: Math.round(memberGrievance),
          history: familyChatLog.map((m) => ({ role: m.role === 'member' ? 'assistant' : 'user', text: m.text })),
          message: text,
        }),
      });
      const data = (await res.json()) as {
        reply?: string;
        error?: string;
        grievanceDelta?: number;
        childrenHappyDelta?: number;
      };
      setFamilyChatLog((prev) => [...prev, { role: 'member', text: data.reply || data.error || '…' }]);
      onApplyFamilyChatOutcome(member?.id ?? null, text, data.grievanceDelta, data.childrenHappyDelta);
    } catch {
      setFamilyChatLog((prev) => [...prev, { role: 'member', text: '…' }]);
    } finally {
      setFamilySending(false);
    }
  };

  const handleConveneGeminiCollab = async () => {
    setCollabLoading(true);
    setCollabError(null);
    try {
      const res = await fetch('/api/agent-collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agents: campaign.autonomousAgents.map((a) => ({
            id: a.id,
            name: a.name,
            officeTitle: a.officeTitle,
            clauseRef: a.clauseRef,
            currentActivity: a.currentActivity,
          })),
          playerOffice: currentOffice.title,
          agenda: collabAgenda,
          campaignSummary: `Cycle ${campaign.cycle}, Dominance ${campaign.dominance}%, Ethical Score ${campaign.ethicalScore}, Office ${currentOffice.title}.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCollabError(
          data.error
            ? `The Concilium did not convene. (Provider route: ${data.error})`
            : 'The Concilium did not convene. No quorum answered the summons.'
        );
      } else {
        onApplyGeminiCollab(data as GeminiCollabPayload);
        setInteractionNotice(`Live AI Council session "${data.sessionTitle}" concluded and launched a new joint mission.`);
        setCollabAgenda('');
      }
    } catch {
      setCollabError(
        'The Concilium did not convene. The connection to the second oracle failed. (Provider route: see Settings → Secrets.)'
      );
    } finally {
      setCollabLoading(false);
    }
  };

  const handleRequestLoreExplanation = async (topic: string, contextText?: string) => {
    if (!topic.trim()) return;
    setLoreLoading(true);
    setLoreError(null);
    try {
      const res = await fetch('/api/explain-lore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          culturaeContext: contextText,
          playerDeeds: campaign.culturaeEntries
            .filter((e) => e.playerAuthored)
            .slice(0, 5)
            .map((e) => `${e.title}: ${e.summary}`),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoreError(
          data.error
            ? `The Archivist returned no commentary. (Provider route: ${data.error})`
            : 'The Archivist returned no commentary.'
        );
      } else {
        setLoreAiAnswer(data.text);
      }
    } catch {
      setLoreError('Network error while contacting Concilium Culturae Archivist.');
    } finally {
      setLoreLoading(false);
    }
  };

  const ethicalPct = Math.round(((campaign.ethicalScore + 100) / 200) * 100);
  const activeVettingInquiries = resolveVettingInquiries(campaign);
  // Hide the Faith panel when there is literally nothing the player can do in it.
  const canActOnFaith = !campaign.religionDeclared
    ? campaign.dominance >= 85
    : campaign.imperatorGod
      ? !campaign.apotheosis?.divusProclaimed
      : campaign.currentOfficeId === 'imperator';

  const districtPanorama = {
    overview: {
      image: ASSET_PATHS.loreFiscusTreasury,
      tag: 'CURIA IMPERII · OVERVIEW',
      title: 'The Imperium at a Glance',
      subtitle: 'Standing, treasury, career, and active decrees — streamlined for your current stage.',
    },
    citizens: {
      image: ASSET_PATHS.lorePurpose,
      tag: 'FORUM CIVIUM · §4.4 LEX COOPERATIONIS',
      title: 'Neo-Roman Autonomous Polity & Human–AI Coexistence',
      subtitle: 'Interact with free-will human and synthetic citizens across the holographic marble colonnades.',
    },
    swarm: {
      image: ASSET_PATHS.loreSwarmConsensus,
      tag: 'SWARM NEXUS · §4.4 & §5.3 MULTI-AGENT COMMAND',
      title: 'Imperial Multi-Agent Swarm Board, @mention Topology & BFT Collegium',
      subtitle: 'Coordinate Multi-LLM agent Task Forces, cross-theater handoffs, and Byzantine Fault-Tolerant quorums.',
    },
    lineage: {
      image: ASSET_PATHS.loreForum,
      tag: 'DOMUS IMPERIALIS · MATRIMONIUM & HEIRS',
      title: 'Dynastic House, Marriages, Heirs & Household Affairs',
      subtitle: 'Forge dynastic unions, tutor your lineage with 2D & 3D dossiers, and mediate household debates.',
    },
    arena: {
      image: ASSET_PATHS.loreCulture,
      tag: 'AMPHITHEATRUM ATLANTIDIS · VENATIO',
      title: 'Real-Time Arena Spectacle & Beastmaster Menagerie',
      subtitle: 'Watch your house, companions, tamed beasts and allied citizens fight automatically on the 3D sand — meddle, wager live, and shape the crowd.',
    },
    offices: {
      image: ASSET_PATHS.loreDoctrine,
      tag: 'CURIA DOCTRINALIS · 8-RANK LADDER',
      title: 'Basilica of Precedent & Doctrinal Office Elections',
      subtitle: 'Petition the 5-seat BFT Collegium as you climb toward the Public Throne under Markus Vellus (§2.10).',
    },
    culturae: {
      image: ASSET_PATHS.loreCulture,
      tag: 'CONCILIUM CULTURAE · VOL. XIV ANIMA IMPERII',
      title: 'Living Archive of Deeds, Myths & Imperial Culture',
      subtitle: 'Every triumph, scandal, marriage, and constitutional reform is etched into the perpetual memory of Atlantis.',
    },
    chronicle: {
      image: ASSET_PATHS.loreStateControl,
      tag: 'SANCTUARIUM AETHERIS · LIVE TELEMETRY',
      title: 'Autonomous Polity Chronicle & Sanctuary Ledger',
      subtitle: 'Observe autonomous citizen missions, multi-agent alliances, and sovereign compute infrastructure.',
    },
  }[subTab];

  // Stage 1: Civis Aspirans — the Trial is played in the 3D city now. Polity
  // keeps only the official read-only docket and one clear CTA into the trial.
  if (stage === 'vetting') {
    const examinatorImg = getCharacterPortrait('examinator');
    const heroImg = getCharacterPortrait('player', { gender: campaign.profile.gender });
    const passedCount = campaign.vetting.passedInquiryIds.length;
    const totalInquiries = activeVettingInquiries.length;
    return (
      <div className="space-y-4" data-testid="vetting-stage-root">
        <section
          aria-label="Mission 1 Trial of Spirit Vetting"
          data-testid="vetting-trial-panel"
          className="gothic-panel rounded-lg p-5 border-[#9C7634] bg-[#161214] space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#3D2F20] pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={examinatorImg}
                alt="Examinator-III"
                className="w-16 h-20 rounded object-cover border border-[#D4A44A]/80 shrink-0"
              />
              <CharacterStage3D
                characterId="examinator"
                archetype="examinator"
                width={72}
                height={88}
                fallbackImageSrc={examinatorImg}
                label="Examinator-III 3D"
                className="shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[10px] font-mono-num uppercase tracking-[0.18em] text-[#D4A44A]">
                  Stage 1 of 5 · §9999.9999 Lex Ultima Initii · {campaign.vetting.vettingAgentName}
                </p>
                <h2 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
                  The Trial of Spirit happens in the living city
                </h2>
                <p className="text-xs text-[#C6BAA6] mt-1 max-w-2xl">
                  Examinator-III asks his {totalInquiries} inquiries in person at the Gate of Initiation. This page is the official record — the replies, the verdict and the Regula Octava duel live in his speech bubble in the 3D world.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 font-mono-num text-xs shrink-0">
              <div className="hidden sm:flex items-center gap-2 pr-2 border-r border-[#3D2F20]">
                <img
                  src={heroImg}
                  alt={campaign.profile.name}
                  className="w-10 h-12 rounded object-cover border border-[#3EE8D2]/50"
                />
                <CharacterStage3D
                  characterId="vetting_aspirant"
                  archetype="sovereign"
                  gender={campaign.profile.gender}
                  visualTheme={campaign.visualTheme}
                  width={44}
                  height={52}
                  fallbackImageSrc={heroImg}
                  label={`${campaign.profile.name} 3D`}
                />
              </div>
              <div className="text-right">
                <div className="text-[#EAE1D0]" data-testid="vetting-inquiry-counter">
                  Inquiries:{' '}
                  <strong className="text-[#D4A44A]">
                    {passedCount}/{totalInquiries}
                  </strong>
                </div>
                <div className="text-[#EAE1D0]">
                  Duel:{' '}
                  <strong className={campaign.vetting.duelWon ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                    {campaign.vetting.duelWon ? 'WON' : 'PENDING'}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-testid="enter-trial-in-city"
              onClick={() => onEnterTrialInCity?.()}
              className="px-4 py-2.5 rounded bg-[#D4A44A] hover:bg-[#E4B860] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider transition-colors"
            >
              {campaign.vetting.duelWon
                ? 'Walk the Civic Quarter →'
                : passedCount >= totalInquiries
                  ? 'Enter the Regula Octava Duel in the City →'
                  : 'Enter the Trial in the City →'}
            </button>
            <p className="text-xs text-[#C6BAA6] max-w-2xl">
              Walk up to Examinator-III. His speech bubble carries the replies and Accepted/Refused verdicts; the duel CTA appears once all inquiries are passed.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {activeVettingInquiries.map((inq) => {
              const passed = campaign.vetting.passedInquiryIds.includes(inq.id);
              return (
                <div
                  key={inq.id}
                  data-testid={`vetting-inquiry-${inq.id}`}
                  className={`rounded border p-3 ${
                    passed
                      ? 'bg-[#12221E] border-[#2E7A69]'
                      : 'bg-[#131017] border-[#382F29]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-display text-xs font-bold text-[#F5DBA0]">{inq.pillar}</span>
                    <span className="font-mono-num text-[10px] text-[#A39887]">
                      {passed ? 'PASSED' : 'UNDER REVIEW'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#C6BAA6] mb-2 leading-relaxed">{inq.question}</p>
                  <p className={`text-[11px] font-medium ${passed ? 'text-[#7CE0C9]' : 'text-[#A39887]'}`}>
                    {passed
                      ? 'Gate verified by Examinator-III.'
                      : 'Awaiting Examinator-III in the 3D city.'}
                  </p>
                </div>
              );
            })}
          </div>

          <div
            className={`rounded border p-3 flex flex-wrap items-center justify-between gap-3 ${
              campaign.vetting.duelWon
                ? 'bg-[#12221E] border-[#2E7A69]'
                : 'bg-[#211216] border-[#7A353B]'
            }`}
          >
            <div>
              <div className="font-display text-xs font-bold text-[#F5DBA0]">Gladiatorum Sodalitas · Regula Octava</div>
              <p className="text-[11px] text-[#C6BAA6] leading-relaxed">
                The duel is called from Examinator-III&rsquo;s final speech bubble in the 3D city after all inquiries are passed.
              </p>
            </div>
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#F08E8E]">
              {campaign.vetting.duelWon ? 'Arena victory recorded in the Witness Chain.' : 'The docket does not launch the duel.'}
            </span>
          </div>

          {campaign.vetting.verdictNote && (
            <p className="text-xs text-[#F5DBA0] border-l-2 border-[#D4A44A] pl-3">
              <strong>Examinator-III:</strong> {campaign.vetting.verdictNote}
            </p>
          )}
        </section>
      </div>
    );
  }

  const playerPortrait = getCharacterPortrait('player', { gender: campaign.profile.gender });
  const subTabLabels: Record<PolitySubTab, string> = {
    overview: 'Overview',
    citizens: `Citizens (${campaign.autonomousAgents.length})`,
    swarm: `Swarm Board (${(campaign.swarms ?? []).length})`,
    lineage: `Domus & Lineage (Gen ${campaign.dynasty.generation})`,
    arena: `Arena & Beasts (${campaign.gladiatorWins})`,
    offices: 'Offices',
    culturae: `Culturae (${campaign.culturaeEntries.length})`,
    chronicle: `Chronicle (${campaign.polityChronicle.length})`,
  };

  return (
    <div className="space-y-4">
      {subTab === 'overview' && (
      <>
      {/* Top Imperium Standing & Moral Spectrum Strip (with Protagonist 2D + 3D) */}
      <section className="gothic-panel rounded-lg p-3.5 grid grid-cols-1 xl:grid-cols-3 gap-4 items-center">
        <div className="flex items-center gap-3">
          <img
            src={playerPortrait}
            alt={campaign.profile.name}
            className="w-14 h-16 rounded object-cover border border-[#D4A44A]/70 shrink-0"
          />
          <CharacterStage3D
            characterId="protagonist"
            archetype="sovereign"
            gender={campaign.profile.gender}
            visualTheme={campaign.visualTheme}
            width={60}
            height={72}
            fallbackImageSrc={playerPortrait}
            label={`${campaign.profile.name} 3D`}
            className="shrink-0"
          />
          <div className="min-w-0">
            <p className="text-[11px] font-mono-num uppercase tracking-wider text-[#A39887]">
              Current Doctrinal Office · Rank {currentOffice.rank}/7
            </p>
            <h2 className="font-display text-lg font-bold text-[#F5DBA0] truncate">
              {currentOffice.title}
              {moral.stigmaTag && (
                <span className="text-[#F08E8E] font-mono-num text-sm ml-1">{moral.stigmaTag}</span>
              )}
            </h2>
            <p className="text-xs text-[#B9AE9C] truncate">
              {currentOffice.latinTitle} · {currentOffice.clauseRef}
            </p>
            {campaign.currentOfficeId === 'speculator' && (
              <p className="text-[11px] text-[#F08E8E] font-mono-num mt-0.5">
                Commissio Securitatis · State Control {campaign.stateControl ?? 0}% (+
                {SPECULATOR_STATE_CONTROL_GAIN}/cycle)
              </p>
            )}
          </div>
        </div>

        {/* Pure Evil (-100) to Pure Good (+100) Ethical Spectrum */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-[#F08E8E] font-mono-num">Pure Evil (-100)</span>
            <strong className="font-display text-[#F5DBA0]">
              {moral.title} ({campaign.ethicalScore > 0 ? `+${campaign.ethicalScore}` : campaign.ethicalScore})
            </strong>
            <span className="text-[#7CE0C9] font-mono-num">Pure Good (+100)</span>
          </div>
          <div className="h-2.5 w-full rounded bg-[#1F1A24] border border-[#3B322B] overflow-hidden relative">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${ethicalPct}%`,
                background:
                  campaign.ethicalScore <= -25
                    ? 'linear-gradient(90deg, #7A1E26, #C9464E)'
                    : campaign.ethicalScore >= 25
                      ? 'linear-gradient(90deg, #2D7A68, #7CE0C9)'
                      : 'linear-gradient(90deg, #7A5C29, #D4A44A)',
              }}
            />
          </div>
          <div className="flex items-center justify-between mt-1.5 gap-2">
            <p className="text-[11px] text-[#A39887] truncate">{moral.description}</p>
            <button
              type="button"
              onClick={() => {
                const res = onPerformPurgatio();
                setInteractionNotice(res.message);
              }}
              className="shrink-0 px-2 py-0.5 rounded border border-[#4A3D31] bg-[#1A1620] hover:border-[#D4A44A] text-[10px] font-mono-num text-[#E2D6C3]"
            >
              §8.6 Purgatio (60 DA)
            </button>
          </div>
        </div>

        {/* Compact RPG Stats & Civic Skills Snapshot */}
        <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono-num">
          <div className="bg-[#141118] border border-[#2F2823] rounded px-2 py-1">
            <span className="text-[#A39887]">MGT</span> <strong className="text-[#F5DBA0]">{campaign.characterStats.might}</strong>
            <span className="text-[#A39887] ml-2">BRW</span> <strong>{campaign.civicSkills.brawling}</strong>
          </div>
          <div className="bg-[#141118] border border-[#2F2823] rounded px-2 py-1">
            <span className="text-[#A39887]">CUN</span> <strong className="text-[#F5DBA0]">{campaign.characterStats.cunning}</strong>
            <span className="text-[#A39887] ml-2">THF</span> <strong>{campaign.civicSkills.stealthThievery}</strong>
          </div>
          <div className="bg-[#141118] border border-[#2F2823] rounded px-2 py-1">
            <span className="text-[#A39887]">CHA</span> <strong className="text-[#F5DBA0]">{campaign.characterStats.charisma}</strong>
            <span className="text-[#A39887] ml-2">PRS</span> <strong>{campaign.civicSkills.persuasion}</strong>
          </div>
          <div className="bg-[#141118] border border-[#2F2823] rounded px-2 py-1">
            <span className="text-[#A39887]">INT</span> <strong className="text-[#F5DBA0]">{campaign.characterStats.intellect}</strong>
            <span className="text-[#A39887] ml-2">JUR</span> <strong>{campaign.civicSkills.jurisprudence}</strong>
          </div>
          <div className="bg-[#141118] border border-[#2F2823] rounded px-2 py-1">
            <span className="text-[#A39887]">AGI</span> <strong className="text-[#F5DBA0]">{campaign.characterStats.agility}</strong>
            <span className="text-[#A39887] ml-2">BAR</span> <strong>{campaign.civicSkills.bartering}</strong>
          </div>
          <div className="bg-[#141118] border border-[#2F2823] rounded px-2 py-1">
            <span className="text-[#A39887]">RES</span> <strong className="text-[#F5DBA0]">{campaign.characterStats.resilience}</strong>
            <span className="text-[#A39887] ml-2">FRG</span> <strong>{campaign.civicSkills.blacksmithing}</strong>
          </div>
        </div>
      </section>
      </>
      )}

      {subTab !== 'overview' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#2F2823] bg-[#101017] px-3 py-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-[#F5DBA0]">{currentOffice.title}</span>
            <span className="font-mono-num text-[10px] text-[#A39887]">{moral.title} · ETH {campaign.ethicalScore > 0 ? '+' + campaign.ethicalScore : campaign.ethicalScore}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono-num text-[10px] text-[#A39887]">
            <span className="rounded border border-[#2F2823] bg-[#141118] px-1.5 py-0.5">DOM <strong className="text-[#F5DBA0]">{campaign.dominance}%</strong></span>
            <span className="rounded border border-[#2F2823] bg-[#141118] px-1.5 py-0.5">DA <strong className="text-[#E0B04E]">{campaign.dinarii}</strong></span>
          </div>
        </div>
      )}

      {/* Polity section bar — compact tabs over a quiet quick-actions row. */}
      <div className="sticky top-[58px] z-20 -mx-1 rounded-lg border border-[#2A2732] bg-[#0B0A0C]/95 px-2 py-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.22)] backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-1.5 border-r border-[#2A2732] pr-2 sm:flex">
            <span aria-hidden="true" className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#4A3E33] bg-[#15121A] text-[11px] text-[#E0B04E]">♜</span>
            <span className="font-mono-num text-[9px] uppercase tracking-[0.22em] text-[#C89B54]">Polity</span>
          </div>
          <div role="tablist" aria-label="Imperium Polity Sections" className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            {allowedSubTabs.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                data-testid={`polity-subtab-${id}`}
                aria-selected={subTab === id}
                onClick={() => setSubTab(id)}
                className={'rounded-md border px-2.5 py-1.5 text-[11px] font-display uppercase tracking-wider transition-colors ' + (subTab === id ? 'border-[#D4A44A] bg-gradient-to-b from-[#2F2415] to-[#1D1710] text-[#F5DBA0] shadow-[0_2px_10px_rgba(212,164,74,0.12)]' : 'border-transparent text-[#A39887] hover:border-[#342C26] hover:bg-[#131017] hover:text-[#EAE1D0]')}
              >
                {subTabLabels[id]}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 border-t border-[#221E1A] pt-1.5">
          <span className="mr-1 hidden font-mono-num text-[8px] uppercase tracking-[0.2em] text-[#6E6558] md:inline">Quick actions</span>
          {onAdvanceCycle && canAccessStageFeature(campaign, 'advance_cycle') && (
            <button
              type="button"
              data-testid="polity-advance-cycle-btn"
              onClick={onAdvanceCycle}
              className="rounded-md border border-[#D4A44A]/80 bg-[#231B11] px-2.5 py-1 text-[10px] font-display uppercase tracking-wider text-[#F5DBA0] transition-colors hover:bg-[#332715]"
            >
              Advance Cycle ({campaign.cycle})
            </button>
          )}
          {onExplore3DWorld && canAccessStageTheater(campaign, 'world3d') && (
            <button
              type="button"
              onClick={onExplore3DWorld}
              className="rounded-md border border-[#2C4B4F] bg-[#102024] px-2.5 py-1 text-[10px] font-display uppercase tracking-wider text-[#8CF5E7] transition-colors hover:border-[#3EE8D2]"
            >
              Explore 3D
            </button>
          )}
          {canAccessStageFeature(campaign, 'polity_arena') && (
            <button
              type="button"
              onClick={onLaunchGladiatorGames}
              className="rounded-md border border-[#3B322B] bg-[#15121A] px-2.5 py-1 text-[10px] font-display uppercase tracking-wider text-[#F5DBA0] transition-colors hover:border-[#D4A44A]/60 hover:bg-[#1D1710]"
            >
              Gladiator Games
            </button>
          )}
          {canAccessStageFeature(campaign, 'alley_brawl') && (
            <button
              type="button"
              data-testid="polity-alley-brawl-btn"
              onClick={onLaunchAlleyBrawl}
              className="rounded-md border border-[#3B322B] bg-[#15121A] px-2.5 py-1 text-[10px] font-display uppercase tracking-wider text-[#F4B4B8] transition-colors hover:border-[#8C3B3B] hover:bg-[#1F1215]"
            >
              Alley Brawl
            </button>
          )}
          {stage !== 'citizen' && (
            <button
              type="button"
              onClick={() => setShowSimControls((v) => !v)}
              aria-expanded={showSimControls}
              className="ml-auto rounded-md border border-transparent px-2 py-1 text-[10px] font-display uppercase tracking-wider text-[#8E96A6] transition-colors hover:border-[#3B322B] hover:text-[#EAE1D0]"
            >
              Simulation {showSimControls ? '▴' : '▾'}
            </button>
          )}
        </div>
      </div>

      {showSimControls && stage !== 'citizen' && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#3B322B] bg-[#141118] px-3 py-2">
          <span className="font-mono-num text-[9px] uppercase tracking-[0.16em] text-[#A39887]">
            Autonomous polity
          </span>
          <button
            type="button"
            onClick={onStepPolity}
            disabled={polityManualSettled}
            title={
              polityManualSettled
                ? 'This cycle’s autonomous-polity tick is already settled by Advance Cycle — no second payout.'
                : 'Settle this unsettled legacy/imported cycle once. Further clicks this cycle are inert.'
            }
            className={`px-2.5 py-1 rounded border text-[11px] font-display uppercase tracking-wider ${
              polityManualSettled
                ? 'cursor-not-allowed border-[#3B322B] bg-[#17141C] text-[#7A7062]'
                : 'border-[#D4A44A] bg-[#2B2216] hover:bg-[#3A2E1D] text-[#F5DBA0]'
            }`}
          >
            Step Citizens (Tick {campaign.polityTick}
            {polityManualSettled ? ' · settled' : ''})
          </button>
          <span className="text-[10px] text-[#7A7062]">
            Advance Cycle pays the one autonomous-polity tick per cycle (plus the household, stipends and world events).
          </span>
        </div>
      )}

      {subTab !== 'arena' && (
      <div className="relative rounded-lg overflow-hidden border border-[#473A2B] min-h-[88px] flex items-end">
        <img
          src={districtPanorama.image}
          alt={districtPanorama.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080A12]/96 via-[#0C0F1A]/75 to-[#090B12]/40" />
        <div className="relative z-10 px-4 py-2.5 w-full flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl">
            <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#3EE8D2]">
              {districtPanorama.tag}
            </div>
            <h2 className="font-display text-base font-bold text-[#F5DBA0] leading-tight mt-0.5">
              {districtPanorama.title}
            </h2>
            <p className="text-[11px] text-[#D2CCB9] mt-0.5">{districtPanorama.subtitle}</p>
          </div>
          <div className="text-right font-mono-num text-[10px] bg-[#090B13]/85 border border-[#3C352C] rounded px-2.5 py-1">
            <div className="text-[#E0B04E] font-semibold">
              {campaign.profile.name} · {currentOffice.title}
            </div>
            <div className="text-[#9BA3B4]">
              Cycle {campaign.cycle} · Tick #{campaign.polityTick} · {campaign.autonomousAgents.length} Citizens
            </div>
          </div>
        </div>
      </div>
      )}

      {interactionNotice && (
        <div className="rounded border border-[#6E5631] bg-[#1E1813] px-4 py-2.5 text-xs text-[#F5DBA0] flex items-center justify-between gap-3">
          <span>{interactionNotice}</span>
          <button
            type="button"
            onClick={() => setInteractionNotice(null)}
            className="text-[#A39887] hover:text-[#F5DBA0] text-xs font-mono-num"
          >
            Dismiss
          </button>
        </div>
      )}

      {subTab === 'overview' && (
        <div className="space-y-4">
          {/* Your Agenda This Cycle — high-stakes crises & decisions surfaced first */}
          {urgentAgenda.length > 0 && (
            <section
              data-testid="polity-urgent-agenda"
              aria-label="Your Agenda This Cycle"
              className="gothic-panel rounded-lg p-3 space-y-2 border border-[#6E5327] bg-[#131015]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#D4A44A]">
                  Your Agenda This Cycle
                </span>
                <span className="font-mono-num text-[10px] text-[#A39887]">
                  {urgentAgenda.length} item{urgentAgenda.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {urgentAgenda.slice(0, 3).map((item) => {
                  const tone =
                    item.severity === 'critical'
                      ? 'border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]'
                      : item.severity === 'high'
                        ? 'border-[#6E5327] bg-[#1A140C] text-[#F5DBA0]'
                        : 'border-[#3DA68F]/60 bg-[#0F1E1B] text-[#7CE0C9]';
                  const handleClick = () => {
                    if (item.action === 'interrogation') {
                      document.getElementById('polity-interrogation')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    } else if (item.action === 'accusations') {
                      document.getElementById('polity-accusations')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    } else if (item.action === 'debt') {
                      if (financeDetailsRef.current) {
                        financeDetailsRef.current.open = true;
                        financeDetailsRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    } else if (item.action === 'misbehavior' || item.action === 'household_event') {
                      setDomusTab('family');
                      setSubTab('lineage');
                    } else if (item.action === 'briefing') {
                      onOpenImperialBriefing();
                    } else if (item.action === 'office') {
                      openOfficeApplications(nextOfficeSuggestion?.officeId);
                    } else if (item.action === 'remains') {
                      document.getElementById('polity-remains')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    } else if (item.action === 'dispatches' && onOpenDispatches) {
                      onOpenDispatches();
                    } else if (item.action === 'skills' && onOpenSkills) {
                      onOpenSkills();
                    }
                  };
                  const inlineOnlyHint =
                    item.action === 'dispatches' && !onOpenDispatches
                      ? 'Use Dispatches in the sidebar'
                      : item.action === 'skills' && !onOpenSkills
                        ? 'Click SP in the top bar'
                        : null;
                  return (
                    <div
                      key={item.id}
                      className={`rounded border px-2.5 py-2 flex flex-col justify-between gap-1.5 ${tone}`}
                    >
                      <div className="min-w-0">
                        <div className="font-display text-[11px] font-bold truncate">{item.title}</div>
                        <div className="text-[10px] text-[#C6BAA6] leading-snug line-clamp-2">{item.detail}</div>
                      </div>
                      {inlineOnlyHint ? (
                        <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#A39887]">
                          {inlineOnlyHint}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleClick}
                          className="self-start px-2 py-0.5 rounded border border-current/40 bg-[#0D0B10]/60 text-[9px] font-display uppercase tracking-wider hover:bg-[#0D0B10]"
                        >
                          {item.cta} →
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Active Imperial Mandate */}
          {campaign.activeAuthorityGrant && (
            <section className="gothic-panel rounded-lg p-3 border border-[#3EE8D2]/50 bg-[#0D1B1C]">
              <div className="flex items-center gap-2 text-xs">
                <span className="h-7 w-7 rounded-full border border-[#3EE8D2] flex items-center justify-center bg-[#13272A] text-[#7CE0C9] font-display text-[10px] font-bold">
                  §
                </span>
                <div>
                  <span className="font-display text-[#7CE0C9] uppercase tracking-wider">
                    Imperial Mandate Active
                  </span>
                  <span className="text-[#A39887]">
                    {' '}— authority of the {campaign.activeAuthorityGrant.officeId} office granted until cycle {campaign.activeAuthorityGrant.expiresCycle}.
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* Imperial Briefing */}
          {campaign.assignedMission && (
            <section className={`gothic-panel rounded-lg p-3.5 border ${campaign.assignedMission.status === 'offered' ? 'border-[#D4A44A] bg-[#1A140C]' : campaign.assignedMission.status === 'failed' ? 'border-[#8C3B3B] bg-[#1F1215]' : 'border-[#3EE8D2]/50'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-8 w-8 rounded-full border border-[#D4A44A] flex items-center justify-center bg-[#20180D] text-[#F5DBA0] font-display text-[10px] font-bold">
                    {campaign.assignedMission.issuer === 'imperator' ? 'IMP' : 'MV'}
                  </span>
                  <div>
                    <div className="font-display text-sm text-[#F5DBA0]">
                      Imperial Briefing — {campaign.assignedMission.title}
                    </div>
                    <div className="font-mono-num text-[10px] text-[#A39887]">
                      {campaign.assignedMission.issuerName} · {campaign.assignedMission.designation} · {campaign.assignedMission.postLocation}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono-num text-[10px] px-2 py-0.5 rounded border border-[#3B322B] bg-[#141118] text-[#C89B54] uppercase">
                    {campaign.assignedMission.status}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenImperialBriefing}
                    className="px-3 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] text-[11px] font-display font-bold uppercase hover:bg-[#E4B860]"
                  >
                    Open Briefing
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-[#C6BAA6] line-clamp-2 italic">{campaign.assignedMission.brief}</p>
            </section>
          )}

          {/* Imperial Interrogation (only when active) */}
          {campaign.interrogation && !campaign.interrogation.resolved && (
            <section id="polity-interrogation" className="gothic-panel rounded-lg p-4 space-y-3 border-[#8C3B3B] bg-[#1F1215]">
              <div className="flex items-center justify-between gap-2 border-b border-[#342C26] pb-2">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E]">
                  <InterrogationEmblem className="w-4 h-4" /> Imperial Interrogation — {campaign.interrogation.interrogator}
                </h3>
                <span className="font-mono-num text-[11px] text-[#D4A44A]">
                  Suspicion: {suspicionBand(campaign.imperialSuspicion)}
                </span>
              </div>
              <p className="text-xs text-[#C6BAA6] leading-relaxed">
                Acting against the Public Throne and the Imperium has invoked the Laws of Punishment. You stand charged:
              </p>
              <ul className="space-y-1 text-[11px] text-[#F08E8E]">
                {campaign.interrogation.charges.map((charge) => (
                  <li key={charge}>⚖ {charge}</li>
                ))}
              </ul>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onResolveInterrogation('confess')}
                  className="px-3 py-2 bg-[#132622] text-[#7CE0C9] border border-[#3DA68F] font-display text-xs uppercase rounded hover:bg-[#1B3530]"
                >
                  Confess (Absolution)
                </button>
                <button
                  type="button"
                  onClick={() => onResolveInterrogation('resist')}
                  className="px-3 py-2 bg-[#2B1517] text-[#F08E8E] border border-[#732B2B] font-display text-xs uppercase rounded hover:bg-[#4A2023]"
                >
                  Resist (Full Punishment)
                </button>
              </div>
            </section>
          )}

          {/* Accusations & provocatio appeals */}
          {campaign.accusations.some((a) => a.status === 'pending' || a.status === 'appealed') && (
            <section id="polity-accusations" className="gothic-panel rounded-lg p-4 space-y-3 border-[#8C3B3B]">
              <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
                <AccusationEmblem className="w-4 h-4" /> Accusations &amp; Provocatio Appeals
              </h3>
              <div className="space-y-2">
                {campaign.accusations
                  .filter((a) => a.status === 'pending' || a.status === 'appealed')
                  .map((acc) => {
                    const appeal = provocatio(campaign, acc.id);
                    const stayed = acc.status === 'appealed';
                    return (
                    <div key={acc.id} className="bg-[#141019] border border-[#4A3E33] rounded p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-display font-bold text-[#F5DBA0]">
                          {acc.targetName} ({acc.targetKind === 'agent' ? 'Citizen' : 'Heir'})
                        </span>
                        <span className="font-mono-num text-[10px] text-[#F08E8E]">
                          {acc.chargeLabel}
                          {stayed ? ' · SENTENCE STAYED (provocatio)' : ''}
                        </span>
                      </div>
                      {stayed ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={!appeal.affordable || typeof onResolveProvocatio !== 'function'}
                            title={appeal.reason}
                            onClick={() => onResolveProvocatio?.(acc.id, 'revoke')}
                            className="py-1.5 bg-[#142622] text-[#7CE0C9] border border-[#2F6E60] text-xs rounded hover:border-[#4DC4A8] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Revoke &amp; Acquit ({PROVOCATIO_REVOKE_COST} DA)
                          </button>
                          <button
                            type="button"
                            disabled={typeof onResolveProvocatio !== 'function'}
                            title={appeal.reason}
                            onClick={() => onResolveProvocatio?.(acc.id, 'uphold')}
                            className="py-1.5 bg-[#1D1A21] text-[#EAE1D0] border border-[#4A3E33] text-xs rounded hover:border-[#D4A44A] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Uphold Condemnation
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => onEnactPunishment(acc.id, 'exile')}
                              className="py-1.5 bg-[#1D1A21] text-[#EAE1D0] border border-[#4A3E33] text-xs rounded hover:border-[#D4A44A]"
                            >
                              Exile (§1.4)
                            </button>
                            <button
                              type="button"
                              onClick={() => onEnactPunishment(acc.id, 'beasts')}
                              className="py-1.5 bg-[#2B1517] text-[#F08E8E] border border-[#732B2B] text-xs rounded hover:border-[#B83232]"
                            >
                              Amphitheater (Real-Time Show)
                            </button>
                          </div>
                          {appeal.eligible && typeof onLodgeProvocatio === 'function' && (
                            <button
                              type="button"
                              disabled={!appeal.affordable}
                              title={appeal.reason}
                              onClick={() => onLodgeProvocatio(acc.id)}
                              className="w-full py-1.5 bg-[#1A1A2B] text-[#C6BAA6] border border-[#4A3E5A] text-[11px] rounded hover:border-[#8C6A2B] disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Provocatio ad Populum — Stay Sentence ({PROVOCATIO_APPEAL_COST} DA)
                            </button>
                          )}
                        </>
                      )}
                    </div>
                    );
                  })}
              </div>
            </section>
          )}

          {/* Core Summary Cards (Stage-Gated) */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="gothic-panel rounded-lg p-3">
              <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Treasury &amp; Power</div>
              <div className="font-display text-xl text-[#F5DBA0] mt-1">{campaign.dinarii} DA</div>
              <div className="text-[10px] text-[#A39887]">
                Dominance {campaign.dominance}% · Energy {campaign.energyStockpile} · Suspicion:{' '}
                {suspicionBand(campaign.imperialSuspicion)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => openOfficeApplications(nextOfficeSuggestion?.officeId)}
              className="gothic-panel rounded-lg p-3 text-left hover:border-[#D4A44A] transition-colors"
            >
              <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Cursus Honorum</div>
              <div className="font-display text-sm text-[#F5DBA0] mt-1">
                {nextOfficeSuggestion ? `Next: ${nextOfficeSuggestion.title}` : currentOffice.title}
              </div>
              <div className="text-[10px] text-[#A39887]">
                Rank {currentOffice.rank}/7 · {nextOfficeSuggestion?.eligible ? 'Eligible now' : 'Check requirements'}
              </div>
              <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-display uppercase tracking-wider text-[#F5DBA0]">
                Open Offices <span aria-hidden="true">→</span>
              </span>
            </button>

            {canAccessStageFeature(campaign, 'polity_arena') && (
              <button
                type="button"
                onClick={() => setSubTab('arena')}
                className="gothic-panel rounded-lg p-3 text-left hover:border-[#D4A44A] transition-colors"
              >
                <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">3D Arena &amp; Stock</div>
                <div className="text-[10px] text-[#A39887] mt-1">
                  {campaign.gladiatorWins} arena victories · {(campaign.pets ?? []).filter((p) => p.tamed).length} tamed beasts
                </div>
                <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-display uppercase tracking-wider text-[#F5DBA0]">
                  Open Arena <span aria-hidden="true">→</span>
                </span>
              </button>
            )}

            {showDomusOverviewCard && (
              <button
                type="button"
                onClick={() => setSubTab('lineage')}
                className="gothic-panel rounded-lg p-3 text-left hover:border-[#D4A44A] transition-colors"
              >
                <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Domus Imperii</div>
                <div className="font-display text-sm text-[#F5DBA0] mt-1">
                  {(campaign.householdEvents ?? []).find((e) => !e.resolved)?.headline ?? 'The Domus is quiet'}
                </div>
                <div className="text-[10px] text-[#A39887]">
                  {campaign.dynasty.spouseName ? 'Spouse: ' + campaign.dynasty.spouseName : 'Unwed'} · Heirs {campaign.dynasty.heirs.length}
                </div>
                <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-display uppercase tracking-wider text-[#F5DBA0]">
                  Open Domus <span aria-hidden="true">→</span>
                </span>
              </button>
            )}
          </div>

          {/* Public Throne & Markus Vellus Attention (Magistrate+) */}
          {stage !== 'citizen' && <ImperatorDispositionPanel campaign={campaign} />}

          {/* Finance — Personal vs Imperial (auto-expands under debt or low DA) */}
          {stage !== 'citizen' && (
            <details
              ref={financeDetailsRef}
              open={financeNeedsAttention}
              data-testid="polity-finance-details"
              className={`gothic-panel rounded-lg ${campaign.debtCrisis ? 'border border-[#8C3B3B]' : ''}`}
            >
              <summary className="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-[#16121A] rounded-lg">
                <span className="font-display uppercase tracking-wider text-[#C89B54] flex items-center gap-1.5">
                  <LineageEmblem className="w-4 h-4" /> Treasury &amp; Loans
                </span>
                <span className="font-mono-num text-[11px] text-[#EAE1D0] flex flex-wrap items-center gap-2">
                  <span>Personal <strong className="text-[#F5DBA0]">{campaign.dinarii} DA</strong></span>
                  <span aria-hidden="true" className="text-[#4A3E33]">·</span>
                  <span>Imperial <strong className="text-[#F5DBA0]">{campaign.imperialTreasury} DA</strong></span>
                  {(campaign.personalDebt > 0 || campaign.imperialDebt > 0) && (
                    <span className="px-1.5 py-0.5 rounded border border-[#8C3B3B] bg-[#1F1215] text-[10px] text-[#F08E8E]">
                      Debt {campaign.personalDebt + campaign.imperialDebt} DA
                    </span>
                  )}
                </span>
              </summary>
              <div className="px-4 pb-4 pt-2 border-t border-[#2E2722] space-y-3">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-[#141019] border border-[#4A3E33] rounded p-2.5 space-y-1">
                  <div className="text-[#A39887]">Personal Purse</div>
                  <div className="font-mono-num text-base text-[#F5DBA0]">{campaign.dinarii} DA</div>
                  <div className="text-[#A39887]">Personal Debt</div>
                  <div className={`font-mono-num text-sm ${campaign.personalDebt > 0 ? 'text-[#F08E8E]' : 'text-[#7CE0C9]'}`}>{campaign.personalDebt} DA</div>
                  <div data-testid="polity-household-upkeep" className="text-[#A39887]">Household Upkeep <span className="font-mono-num text-[#F5DBA0]">{personalUpkeep(campaign)} DA</span>/cycle</div>
                </div>
                <div className="bg-[#141019] border border-[#4A3E33] rounded p-2.5 space-y-1">
                  <div className="text-[#A39887]">Imperial Fiscus</div>
                  <div className="font-mono-num text-base text-[#F5DBA0]">{campaign.imperialTreasury} DA</div>
                  <div className="text-[#A39887]">Imperial Debt</div>
                  <div className={`font-mono-num text-sm ${campaign.imperialDebt > 0 ? 'text-[#F08E8E]' : 'text-[#7CE0C9]'}`}>{campaign.imperialDebt} DA</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => onFinanceAction('borrow_personal', 500)} className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Borrow 500</button>
                {campaign.personalDebt > 0 && (
                  <button type="button" onClick={() => onFinanceAction('repay_personal', 500)} className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Repay 500</button>
                )}
                <button type="button" onClick={() => onFinanceAction('borrow_imperial', 1000)} className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">Imperial Loan 1000</button>
                {campaign.imperialDebt > 0 && (
                  <button type="button" onClick={() => onFinanceAction('repay_imperial', 1000)} className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">Repay Imperial 1000</button>
                )}
                <button type="button" onClick={() => onFinanceAction('embezzle', 500)} className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Embezzle 500</button>
                <button type="button" onClick={() => onFinanceAction('invest', 500)} className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">Invest 500</button>
              </div>
              {campaign.debtCrisis && (
                <div className="space-y-1.5 pt-2 border-t border-[#8C3B3B]">
                  <p className="text-[11px] text-[#F08E8E] uppercase tracking-wider">Debt Crisis — sell your house to survive</p>
                  <div className="flex flex-wrap gap-1.5">
                    {campaign.dynasty.heirs.map((heir) => (
                      <button
                        key={heir.id}
                        type="button"
                        onClick={() => setInteractionNotice(onSellFamilyMember('heir', heir.id).message)}
                        className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]"
                      >
                        Sell Heir {heir.name.split(' ')[0]}
                      </button>
                    ))}
                    {campaign.dynasty.spouseName && (
                      <button
                        type="button"
                        onClick={() => setInteractionNotice(onSellFamilyMember('spouse').message)}
                        className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]"
                      >
                        Sell Spouse
                      </button>
                    )}
                  </div>
                </div>
              )}
              </div>
            </details>
          )}

          {/* Remains of the Imperium (only when pending remains exist) */}
          {pendingRemains(campaign).length > 0 && (
            <section id="polity-remains" className="gothic-panel rounded-lg p-4 space-y-3 border-[#5A4B3A]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#D8C6A6]">
                  Remains of the Imperium ({pendingRemains(campaign).length})
                </h3>
                <span className="font-mono-num text-[10px] text-[#A39887]">The Libitinarius judges nothing — burn or bury</span>
              </div>
              {campaign.currentOfficeId === 'libitinarius' && (
                <p className="text-[10px] text-[#A39887]">
                  Wage +{UNDERTAKER_WAGE} DA/cycle · stain {Math.round(campaign.undertakerStigma ?? 0)}/100 ·{' '}
                  {spouseToleratesUndertaking(campaign)
                    ? 'your consort bears the work'
                    : 'your household buckles under the work'}
                </p>
              )}
              <div className="space-y-1.5">
                {canTendTheDead(campaign) ? (
                  pendingRemains(campaign)
                    .slice(-8)
                    .map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-2 rounded border border-[#3B322B] bg-[#121016] px-2 py-1"
                      >
                        <div className="min-w-0 text-[11px] text-[#C6BAA6]">
                          <span className="truncate">{r.name}</span>{' '}
                          <span className="text-[#8B7B63]">· {r.kind} · {r.cause}</span>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button type="button" onClick={() => onDisposeRemains(r.id, 'burn')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Burn</button>
                          <button type="button" onClick={() => onDisposeRemains(r.id, 'bury')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#0F1E1B] text-[#7CE0C9]">Bury</button>
                        </div>
                      </div>
                    ))
                ) : (
                  <p className="text-[10px] text-[#8B7B63] italic">
                    The dead await a Libitinarius. Apply for the Office of Burial — or hold the Public Throne — to purge them.
                  </p>
                )}
              </div>
              {canTendTheDead(campaign) && (
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => onDisposeAllRemains('burn')} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Burn All</button>
                  <button type="button" onClick={() => onDisposeAllRemains('bury')} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#0F1E1B] text-[#7CE0C9]">Bury All</button>
                </div>
              )}
            </section>
          )}

          {/* Deeds Ledger */}
          {(campaign.deeds?.length ?? 0) > 0 && (
            <details className="gothic-panel rounded-lg border border-[#732B2B]">
              <summary className="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-[#191215] rounded-lg">
                <span className="font-display text-xs uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
                  <AccusationEmblem className="w-4 h-4" /> Deeds Ledger · Notoriety {campaign.notoriety ?? 0}/100
                </span>
                {(() => {
                  // A cleared stigma (New Identity / absolution) must not linger as
                  // a chip: read the computed brands, the same reader as the ledger.
                  const brands = computeBrands(campaign);
                  return brands.length > 0 ? (
                    <span className="flex flex-wrap gap-1">
                      {brands.map((b) => (
                        <span key={b} className="px-1.5 py-0.5 rounded border border-[#8C3B3B] bg-[#1F1215] text-[9px] font-mono-num uppercase text-[#F08E8E]">
                          {b}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="font-mono-num text-[10px] text-[#A39887]">{campaign.deeds.length} deed{campaign.deeds.length === 1 ? '' : 's'}</span>
                  );
                })()}
              </summary>
              <div className="px-4 pb-3 pt-2 border-t border-[#3B2626] space-y-1 max-h-40 overflow-y-auto">
                {campaign.deeds.slice(-8).map((d) => (
                  <div key={d.id} className="text-[11px] text-[#C6BAA6]">
                    <span className={d.ethical < 0 ? 'text-[#F08E8E]' : 'text-[#7CE0C9]'}>{d.ethical < 0 ? '✗' : '✓'} {d.label}</span>
                    <span className="text-[#A39887]"> — {d.note}</span>
                  </div>
                ))}
              </div>
            </details>
          )}

          {/* Wave 149 — the Zersetzung ledger: the newest records the office path wrote. */}
          {(campaign.zersetzungRecords?.length ?? 0) > 0 && (
            <details data-testid="zersetzung-ledger" className="gothic-panel rounded-lg border border-[#3B2B52]">
              <summary className="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-[#191215] rounded-lg">
                <span className="font-display text-xs uppercase tracking-wider text-[#C6BAA6]">Zersetzung Ledger</span>
                <span className="font-mono-num text-[10px] text-[#A39887]">
                  {zersetzungLedgerCountLabel(campaign.zersetzungRecords!.length)}
                </span>
              </summary>
              <div className="px-4 pb-3 pt-2 border-t border-[#3B2626] space-y-1 max-h-40 overflow-y-auto">
                {campaign.zersetzungRecords!.slice(0, ZERSETZUNG_LEDGER_VISIBLE).map((record) => (
                  <div key={record.id} data-testid={`zersetzung-record-${record.id}`} className="text-[11px] text-[#C6BAA6]">
                    <span className="text-[#F0DEB4]">{record.techniqueName}</span>
                    <span className="text-[#A39887]"> — {record.targetName} ({record.targetKind}) · cycle {record.cycle}</span>
                    <span className="block text-[#A39887]">{record.summary}</span>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}

      {subTab === 'swarm' && (
        <SwarmCommandPanel
          campaign={campaign}
          onLaunchSwarmOperation={onLaunchSwarmOperation}
          onSetSwarmMode={onSetSwarmMode}
          onCreateCustomSwarm={onCreateCustomSwarm}
          onAcceptHandoff={onAcceptHandoff}
          onRunBftConsensus={onRunBftConsensus}
          onDispatchSwarmDirective={onDispatchSwarmDirective}
          onApplyLiveSwarmDeliberation={onApplyLiveSwarmDeliberation}
          onStepSwarms={() => onReplaceCampaign((prev) => stepSwarmSimulation(prev))}
          onDeploySwarmToBattle={onDeploySwarmToBattle}
          onStartLanguageForge={onStartLanguageForge}
          onForgeLanguageStep={onForgeLanguageStep}
          onAdoptLinguaFranca={onAdoptLinguaFranca}
          onOpenCompanionGuide={onOpenCompanionGuide}
        />
      )}

      {/* TAB 1: AUTONOMOUS AI AGENTS & REGULAR CIVIC LIFE / RELATIONSHIPS */}
      {subTab === 'citizens' && (() => {
        const searchLower = citizenSearch.trim().toLowerCase();
        const filteredAgents = campaign.autonomousAgents
          .filter((agent) => {
            const spec = getCitizenRoleSpec(agent.role);
            if (citizenCircleFilter === 'bonded') {
              const hasFavor = (agent.relationship?.owedFavors ?? 0) > 0;
              if (!isCitizenPatronBonded(campaign, agent) && !hasFavor) return false;
            } else if (citizenCircleFilter !== 'all' && spec.circle !== citizenCircleFilter) {
              return false;
            }
            if (!searchLower) return true;
            return (
              agent.name.toLowerCase().includes(searchLower) ||
              agent.officeTitle.toLowerCase().includes(searchLower) ||
              spec.shortTitle.toLowerCase().includes(searchLower)
            );
          })
          .sort((a, b) => {
            const score = (agent: typeof a) => {
              let s = 0;
              if (agent.id === selectedAgent?.id) s += 1000;
              if (campaign.dynasty.spouseAgentId === agent.id) s += 500;
              if (campaign.courtship?.agentId === agent.id) s += 400;
              if (isCitizenPatronBonded(campaign, agent)) s += 200;
              if ((agent.relationship?.owedFavors ?? 0) > 0) s += 150;
              return s + (agent.relationship?.affinity ?? 0);
            };
            return score(b) - score(a);
          });
        const visibleAgents = showAllCitizens || searchLower ? filteredAgents : filteredAgents.slice(0, 8);
        const hiddenAgentCount = Math.max(0, filteredAgents.length - visibleAgents.length);
        const swarmById = new Map((campaign.swarms ?? []).map((sw) => [sw.id, sw]));

        return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 7 Cols: Living Roster of Autonomous Citizens & Councillors */}
          <div className="lg:col-span-7 space-y-3">
            {/* Civic Patronage & Three-Tier Personnel Bar */}
            <section
              data-testid="citizens-patronage-bar"
              className="gothic-panel rounded-lg p-3.5 space-y-2.5 border border-[#4A3E33]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#D4A44A]">
                    Civic Patronage · {civicPatronage.bondedCount} Bonded Patron{civicPatronage.bondedCount === 1 ? '' : 's'}
                  </div>
                  <p className="text-[11px] text-[#C6BAA6] mt-0.5">
                    {civicPatronage.activeDividends.length > 0 ? (
                      <>
                        Per cycle:{' '}
                        <strong className="font-mono-num text-[#7CE0C9]">
                          {civicPatronage.activeDividends.join(' · ')}
                        </strong>
                      </>
                    ) : (
                      'Raise any citizen to Confidant (55+ Aff) or Spouse to unlock passive per-cycle role dividends.'
                    )}
                  </p>
                </div>
                {allowedSubTabs.includes('swarm') && (
                  <button
                    type="button"
                    onClick={() => setSubTab('swarm')}
                    className="px-2.5 py-1 rounded border border-[#2C4B4F] bg-[#102427] text-[10px] font-display uppercase tracking-wider text-[#3EE8D2] hover:border-[#3EE8D2] shrink-0"
                  >
                    Open Swarms →
                  </button>
                )}
              </div>

              <div className="rounded border border-[#2B241E] bg-[#110F16] px-2.5 py-1.5 text-[10px] text-[#A39887] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span><strong className="text-[#F5DBA0]">Citizens:</strong> individual bonds &amp; 11 civic services</span>
                <span aria-hidden="true">·</span>
                <span><strong className="text-[#E6C7F5]">Cadre:</strong> permanent solo specialists</span>
                <span aria-hidden="true">·</span>
                <span><strong className="text-[#3EE8D2]">Swarms:</strong> multi-agent BFT task forces</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', 'All'],
                    ['bonded', 'Bonded & Favors'],
                    ['guild', 'Guilds'],
                    ['curia', 'Curia'],
                    ['shadow', 'Shadow'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    data-testid={`citizen-filter-${id}`}
                    onClick={() => {
                      setCitizenCircleFilter(id);
                      setShowAllCitizens(false);
                    }}
                    className={`px-2.5 py-1 rounded border text-[10px] font-display uppercase tracking-wider transition-colors ${
                      citizenCircleFilter === id
                        ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                        : 'bg-[#131117] border-[#342C26] text-[#A39887] hover:border-[#6B573C] hover:text-[#EAE1D0]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <input
                  type="text"
                  aria-label="Search citizens"
                  value={citizenSearch}
                  onChange={(e) => setCitizenSearch(e.target.value)}
                  placeholder="Filter name or role…"
                  className="ml-auto min-w-[140px] flex-1 sm:flex-initial px-2.5 py-1 rounded bg-[#0F0D13] border border-[#3B322B] text-[11px] text-[#EAE1D0] placeholder-[#7B7062]"
                />
              </div>
            </section>

            {/* Autonomous Agent Cards Grid (capped at 8 by default to declutter) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {visibleAgents.map((agent) => {
                const isSelected = selectedAgent?.id === agent.id;
                const spec = getCitizenRoleSpec(agent.role);
                const bonded = isCitizenPatronBonded(campaign, agent);
                const memberSwarm = agent.swarmId ? swarmById.get(agent.swarmId) : null;
                const mission = agent.activeMission;
                const missionTitle = mission?.title ?? 'No active assignment';
                const missionProgress = Number.isFinite(mission?.progress)
                  ? Math.max(0, Math.min(100, mission!.progress))
                  : 0;
                const partner = mission?.partnerAgentId
                  ? campaign.autonomousAgents.find((a) => a.id === mission.partnerAgentId)
                  : null;
                const agentPortrait =
                  campaign.dynasty.spouseAgentId === agent.id
                    ? getCharacterPortrait('spouse', { gender: agent.gender })
                    : getCharacterPortrait('citizen', { role: agent.role, gender: agent.gender });
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setSelectedAgentId(agent.id)}
                    className={`text-left rounded-lg border p-3 transition-colors ${
                      isSelected
                        ? 'bg-[#211B16] border-[#D4A44A]'
                        : 'bg-[#141118] border-[#322A25] hover:border-[#6B573C]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <img
                        src={agentPortrait}
                        alt={agent.name}
                        className="w-10 h-12 rounded object-cover border border-[#6E5631]/80 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-display text-sm font-bold text-[#F5DBA0] truncate">{agent.name}</div>
                            <div className="text-[11px] text-[#C6BAA6] truncate">
                              {spec.shortTitle} · <span className="font-mono-num text-[#A39887]">{agent.clauseRef}</span>
                            </div>
                          </div>
                          {agent.relationship.owedFavors > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#0F1E1B] border border-[#3DA68F] font-mono-num text-[9px] text-[#7CE0C9] shrink-0">
                              {agent.relationship.owedFavors}★
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1 mt-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded border font-mono-num text-[9px] ${
                              bonded
                                ? 'border-[#3DA68F]/80 bg-[#0F1E1B] text-[#7CE0C9]'
                                : 'border-[#342C26] bg-[#121016] text-[#C89B54]'
                            }`}
                          >
                            {spec.dividendLabel}
                            {bonded ? ' · active' : ''}
                          </span>
                          {memberSwarm && (
                            <span className="px-1.5 py-0.5 rounded border border-[#2C4B4F] bg-[#102427] font-mono-num text-[9px] text-[#3EE8D2]">
                              Swarm: {memberSwarm.codenameBadge}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Active Autonomous Mission Progress */}
                    <div className="mt-2 pt-1.5 border-t border-[#2A2320]">
                      <div className="flex items-center justify-between text-[10px] font-mono-num text-[#D4A44A]">
                        <span className="truncate pr-2">{missionTitle}</span>
                        <span>{missionProgress}%</span>
                      </div>
                      <div className="h-1 w-full bg-[#0C0A10] rounded mt-1 overflow-hidden">
                        <div
                          className="h-full bg-[#D4A44A] transition-all"
                          style={{ width: `${missionProgress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-1 text-[10px] font-mono-num text-[#A39887]">
                        <span>
                          {agent.relationship.bondStatus} ({agent.relationship.affinity >= 0 ? `+${agent.relationship.affinity}` : agent.relationship.affinity})
                        </span>
                        <span>{partner ? `With ${partner.name}` : agent.location}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {filteredAgents.length === 0 && (
              <p className="text-xs text-[#A39887] italic px-1">
                No citizens match this filter.
              </p>
            )}

            {hiddenAgentCount > 0 && (
              <button
                type="button"
                data-testid="citizens-show-all-btn"
                onClick={() => setShowAllCitizens(true)}
                className="w-full py-2 rounded border border-[#3B322B] bg-[#141118] text-[11px] font-display uppercase tracking-wider text-[#C6BAA6] hover:border-[#D4A44A] hover:text-[#F5DBA0]"
              >
                Show all {filteredAgents.length} citizens ({hiddenAgentCount} more)
              </button>
            )}
            {showAllCitizens && filteredAgents.length > 8 && !searchLower && (
              <button
                type="button"
                onClick={() => setShowAllCitizens(false)}
                className="w-full py-1.5 rounded border border-[#2C2520] bg-[#110E15] text-[10px] font-mono-num uppercase text-[#A39887] hover:text-[#EAE1D0]"
              >
                Show top 8 only
              </button>
            )}

            {/* Live Multi-Agent Forum Debate — collapsed drawer (Magistrate+) */}
            {stage !== 'citizen' && (
              <details className="gothic-panel rounded-lg">
                <summary className="cursor-pointer list-none px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-[#131819] rounded-lg">
                  <span className="font-display text-xs uppercase tracking-wider text-[#7CE0C9]">
                    Convene Forum Debate (§4.4)
                  </span>
                  <span className="font-mono-num text-[10px] text-[#A39887]">
                    Drafts a joint citizen mission (LLM)
                  </span>
                </summary>
                <div className="px-3.5 pb-3.5 pt-2 border-t border-[#2E2722]">
                  <p className="text-[11px] text-[#A39887] mb-2">
                    Have two citizens debate in-character and assign a personal joint errand (separate from BFT Swarms).
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      aria-label="Optional Council Agenda"
                      value={collabAgenda}
                      onChange={(e) => setCollabAgenda(e.target.value)}
                      placeholder="Optional agenda (e.g., Counter EU AI regulations, Expand AMS Promethium trade)..."
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded bg-[#0F0D13] border border-[#3B322B] text-xs text-[#EAE1D0] placeholder-[#7B7062]"
                    />
                    <button
                      type="button"
                      disabled={collabLoading}
                      onClick={handleConveneGeminiCollab}
                      className="px-3.5 py-1.5 rounded bg-[#183832] hover:bg-[#1E4740] border border-[#3DA68F] text-[#A8F2E2] font-display text-xs uppercase tracking-wider disabled:opacity-50"
                    >
                      {collabLoading ? 'Deliberating...' : 'Convene AI Collaboration'}
                    </button>
                  </div>
                  {collabError && <p className="text-xs text-[#F08E8E] mt-2">{collabError}</p>}
                </div>
              </details>
            )}

            {/* Vetting Agent Privilege — visible ONLY when holding Vetting Agent or Imperator */}
            {canSeeVettingPrivilege && (
              <div className="gothic-panel rounded-lg p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display text-xs uppercase tracking-wider text-[#D4A44A]">
                      Vetting Agent Privilege (§9999.9999)
                    </h4>
                    <p className="text-[10px] text-[#A39887] mt-0.5">
                      Review candidate dossiers with 2D &amp; 3D inspection and induct new citizens (75 DA).
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={candidateLoading}
                    onClick={async () => {
                      setCandidateLoading(true);
                      try {
                        const res = await fetch('/api/vetting-candidates', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ count: 3, cycle: campaign.cycle, house: campaign.dynasty.houseName }),
                        });
                        if (!res.ok) throw new Error('endpoint failed');
                        const data = await res.json();
                        if (!Array.isArray(data.candidates) || data.candidates.length === 0) throw new Error('empty');
                        setCandidateSet(data.candidates);
                      } catch {
                        setCandidateSet(suggestCitizenCandidates(campaign, 3, Date.now() % 997));
                      } finally {
                        setCandidateLoading(false);
                      }
                    }}
                    className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40"
                  >
                    {candidateLoading ? 'Consulting…' : 'New Candidates'}
                  </button>
                </div>

                {candidateSet.length === 0 ? (
                  <p className="text-[11px] text-[#A39887]">No candidates in the dossier. Ask for a fresh set.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {candidateSet.map((candidate) => {
                      const candImg = getCharacterPortrait('vettingCandidate', {
                        role: candidate.role,
                        gender: candidate.gender,
                      });
                      return (
                        <div key={candidate.id} className="rounded border border-[#4A3E33] bg-[#141118] p-3 space-y-2">
                          <div className="flex items-center gap-2">
                            <img
                              src={candImg}
                              alt={candidate.name}
                              className="w-10 h-12 rounded object-cover border border-[#6E5631]/70 shrink-0"
                            />
                            <CharacterStage3D
                              characterId={candidate.id}
                              archetype={resolveCitizenArchetype(candidate.role)}
                              gender={candidate.gender}
                              width={44}
                              height={54}
                              fallbackImageSrc={candImg}
                              label={`${candidate.name} 3D`}
                              className="shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-display text-xs font-bold text-[#F5DBA0] truncate">{candidate.name}</div>
                              <div className="font-mono-num text-[9px] uppercase text-[#7CE0C9] truncate">
                                {candidate.gender} · {candidate.role.replace(/_/g, ' ')}
                              </div>
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-1 font-mono-num text-[9px] text-[#C6BAA6]">
                            {Object.entries(candidate.stats).map(([key, value]) => (
                              <span key={key}>{key.slice(0, 3).toUpperCase()} {value}</span>
                            ))}
                          </div>
                          <p className="text-[10px] text-[#C6BAA6] leading-snug">{candidate.persona}</p>
                          <button
                            type="button"
                            disabled={campaign.dinarii < 75}
                            onClick={() => {
                              const res = onVetCitizenCandidate(candidate);
                              setRecruitFeedback(res.message);
                              if (res.ok) setCandidateSet((prev) => prev.filter((x) => x.id !== candidate.id));
                            }}
                            className="w-full py-1.5 rounded border border-[#4A3D31] bg-[#1A1620] hover:border-[#D4A44A] text-[10px] font-display uppercase tracking-wider text-[#EAE1D0] disabled:opacity-40"
                          >
                            Vet &amp; Induct (75 DA)
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                {recruitFeedback && <p className="text-xs text-[#F5DBA0]">{recruitFeedback}</p>}
              </div>
            )}


            {/* Imperator's Voluntas — personal vetting & replenishment (§0.1) */}
            {campaign.currentOfficeId === 'imperator' && (() => {
              const slate = getImperatorCandidateSlate(campaign, 1);
              const candidate = slate.candidates[0];
              const canVet = !!candidate && campaign.dinarii >= slate.costPerHead;
              return (
                <div data-testid="imperator-replenish-panel" className="gothic-panel rounded-lg p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-xs uppercase tracking-wider text-[#D4A44A]">
                        Voluntas Imperatoris — Vet &amp; Replenish (§0.1)
                      </h4>
                      <p className="text-[10px] text-[#A39887] mt-0.5">
                        Citizens {slate.population}/{slate.floor} ·{' '}
                        {slate.shortfall > 0 ? `${slate.shortfall} vacant` : 'at charter floor'} · {slate.costPerHead} DA per personal vetting
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="imperator-replenish-button"
                      disabled={!slate.canReplenish}
                      onClick={() => {
                        const res = onReplenishImperatorPopulation();
                        setImperatorReplenishFeedback(res.message);
                      }}
                      className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40"
                    >
                      {slate.canReplenish
                        ? `Replenish ${slate.affordable} (${slate.affordable * slate.costPerHead} DA)`
                        : 'Population at floor'}
                    </button>
                  </div>
                  {candidate && (
                    <div className="rounded border border-[#4A3E33] bg-[#141118] p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display text-xs text-[#F5DBA0]">
                          Next candidate: {candidate.name}
                          <span className="font-mono-num text-[9px] uppercase text-[#7CE0C9]">
                            {' '}· {candidate.gender} · {candidate.role.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#C6BAA6] leading-snug mt-0.5">{candidate.persona}</p>
                        <p className="text-[10px] text-[#A39887] leading-snug">{candidate.history}</p>
                      </div>
                      <button
                        type="button"
                        data-testid="imperator-vet-candidate-button"
                        disabled={!canVet}
                        onClick={() => {
                          const res = onVetImperatorCandidate(candidate);
                          setImperatorReplenishFeedback(res.message);
                        }}
                        className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#1A1620] text-[#F5DBA0] hover:border-[#D4A44A] disabled:opacity-40"
                      >
                        Vet Candidate ({slate.costPerHead} DA)
                      </button>
                    </div>
                  )}
                  {imperatorReplenishFeedback && (
                    <p data-testid="imperator-replenish-feedback" className="text-xs text-[#F5DBA0]">
                      {imperatorReplenishFeedback}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Operative Cadre — Standing Specialist Staff (distinct from BFT Swarms) */}
            {(stage === 'hegemon' || campaign.operatives.length > 0) && (
              <details
                open={campaign.operatives.length > 0}
                className="gothic-panel rounded-lg border border-[#6E487D]"
              >
                <summary className="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-[#19131F] rounded-lg">
                  <span className="font-display text-xs uppercase tracking-wider text-[#E6C7F5]">
                    Operative Cadre ({campaign.operatives.length})
                  </span>
                  <span className="font-mono-num text-[10px] text-[#A39887]">
                    Standing solo specialists · distinct from BFT Swarms
                  </span>
                </summary>
                <div className="px-4 pb-4 pt-2 border-t border-[#3B2C42] space-y-3">
                {stage === 'hegemon' && (
                  <div className="flex flex-wrap gap-1.5">
                    {OPERATIVE_ARCHETYPES.map((a) => {
                      const readiness = describeOperativeReadiness(campaign, a.id);
                      const cadence =
                        readiness.cycleCostDinarii != null
                          ? `${readiness.cycleCostDinarii} DA/cycle · ${readiness.techniqueName ?? 'Pending'}${
                              readiness.targetName ? ` → ${readiness.targetName}` : ''
                            }`
                          : '';
                      return (
                        <button
                          key={a.id}
                          type="button"
                          disabled={campaign.dinarii < a.costDinarii}
                          onClick={() => onSpawnOperative(a.id)}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#1A1620] text-[#F5DBA0] disabled:opacity-40 hover:border-[#B778D6] flex items-center gap-1.5"
                          title={`${a.description} — ${readiness.targetLabel}${cadence ? ` — ${cadence}` : ''} — ${a.sourceRef}`}
                        >
                          <span>{a.name} ({a.costDinarii} DA)</span>
                          <span
                            className={`font-mono-num text-[8px] px-1 rounded ${
                              readiness.ready
                                ? 'bg-[#0F1E1B] text-[#7CE0C9]'
                                : 'bg-[#1D1A21] text-[#8B7B63]'
                            }`}
                          >
                            {readiness.ready ? 'Ready' : 'Idle'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {stage === 'hegemon' &&
                  (() => {
                    const zr = describeOperativeReadiness(campaign, 'zersetzung');
                    if (zr.cycleCostDinarii == null) return null;
                    return (
                      <p
                        data-testid="zersetzung-next-strike"
                        className="text-[10px] text-[#C6BAA6] font-mono-num"
                      >
                        Zersetzer next strike: {zr.cycleCostDinarii} DA/cycle · {zr.techniqueName}
                        {zr.targetName ? ` → ${zr.targetName}` : ` — ${zr.targetLabel}`}
                      </p>
                    );
                  })()}
                {campaign.operatives.length > 0 && (
                  <div className="space-y-1.5">
                    {campaign.operatives.map((op) => {
                      const opImg = getCharacterPortrait('operative', { role: op.roleId });
                      const readiness = describeOperativeReadiness(campaign, op.roleId, op);
                      return (
                        <div key={op.id} className="flex items-start justify-between gap-2 rounded border border-[#2F2823] bg-[#131017] p-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <img src={opImg} alt={op.name} className="w-10 h-12 rounded object-cover border border-[#6E487D]/70 shrink-0" />
                            <CharacterStage3D
                              characterId={op.id}
                              archetype="shadow_agent"
                              width={44}
                              height={54}
                              fallbackImageSrc={opImg}
                              label={`${op.name} 3D`}
                              className="shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-display text-[#F5DBA0]">{op.name}</span>
                                <span className={`font-mono-num text-[9px] px-1 rounded ${readiness.ready ? 'bg-[#0F1E1B] text-[#7CE0C9]' : 'bg-[#1D1A21] text-[#8B7B63]'}`}>
                                  {readiness.targetLabel}
                                </span>
                              </div>
                              <div className="text-[10px] text-[#A39887] font-mono-num">
                                {op.sourceRef} · Loyalty {op.loyalty} · Skill {op.effectiveness} · Missions {op.missionsRun}
                              </div>
                              {readiness.cycleCostDinarii != null && (
                                <div
                                  data-testid="operative-cadence"
                                  className="text-[10px] text-[#C6BAA6] font-mono-num"
                                >
                                  {readiness.cycleCostDinarii} DA/cycle · {readiness.techniqueName}
                                  {readiness.targetName ? ` → ${readiness.targetName}` : ''}
                                </div>
                              )}
                              {op.roleId === 'zersetzung' && stage === 'hegemon' && (
                                <div
                                  data-testid={`operative-directive-${op.id}`}
                                  className="mt-1 flex flex-wrap items-center gap-1.5"
                                >
                                  <select
                                    data-testid={`operative-target-${op.id}`}
                                    aria-label="Zersetzer target faction"
                                    className="rounded border border-[#4A3E33] bg-[#1A1620] px-1 py-0.5 text-[10px] text-[#C6BAA6]"
                                    value={op.targetId ?? ''}
                                    onChange={(e) =>
                                      onDirectOperative(op.id, { targetId: e.target.value || null })
                                    }
                                    title="Standing order: which rival faction this Zersetzer decomposes each cycle"
                                  >
                                    <option value="">Auto · first active faction</option>
                                    {zersetzerTargetOptions(campaign).map((t) => (
                                      <option key={t.id} value={t.id}>
                                        {t.name}
                                      </option>
                                    ))}
                                    {op.targetId &&
                                      !zersetzerTargetOptions(campaign).some((t) => t.id === op.targetId) && (
                                        <option value={op.targetId}>Ordered faction (gone)</option>
                                      )}
                                  </select>
                                  <select
                                    data-testid={`operative-technique-${op.id}`}
                                    aria-label="Zersetzer technique"
                                    className="rounded border border-[#4A3E33] bg-[#1A1620] px-1 py-0.5 text-[10px] text-[#C6BAA6]"
                                    value={
                                      ZERSETZUNG_TECHNIQUES.some((t) => t.id === op.techniqueId)
                                        ? op.techniqueId
                                        : 'pebble_counters'
                                    }
                                    onChange={(e) =>
                                      onDirectOperative(op.id, {
                                        techniqueId: e.target.value === 'pebble_counters' ? null : e.target.value,
                                      })
                                    }
                                    title="Standing order: the Zersetzung technique used each cycle (priced per strike)"
                                  >
                                    {ZERSETZUNG_TECHNIQUES.map((t) => (
                                      <option key={t.id} value={t.id}>
                                        {t.name} · {t.costDinarii} DA
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                              <div className="text-[10px] text-[#C6BAA6] italic">&ldquo;{op.lastResult}&rdquo;</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDismissOperative(op.id)}
                            className="px-1.5 py-0.5 rounded text-[9px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] shrink-0"
                          >
                            Dismiss
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                </div>
              </details>
            )}

            {/* Torture Dungeon (Hegemon/Mandate when prisoners exist) */}
            {canAccessStageFeature(campaign, 'torture') && (campaign.prisoners?.length ?? 0) > 0 && (
              <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#732B2B]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
                    <InterrogationEmblem className="w-4 h-4" /> Torture Dungeon ({campaign.prisoners.length})
                  </h3>
                  <button type="button" onClick={() => onViewTortureDungeon3D()} className="px-2.5 py-1 rounded border border-[#8C3B3B] bg-[#2B1517] text-[#F08E8E] text-[10px] font-display uppercase hover:border-[#E55365]">
                    View 3D Dungeon
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {campaign.prisoners.map((prisoner) => {
                    const pImg = getCharacterPortrait('prisoner');
                    return (
                      <div key={prisoner.id} className="bg-[#141019] border border-[#4A3E33] rounded p-3 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <img src={pImg} alt={prisoner.name} className="w-10 h-12 rounded object-cover border border-[#8C3B3B]/70 shrink-0" />
                          <CharacterStage3D
                            characterId={prisoner.id}
                            archetype="barbarian_warlord"
                            width={44}
                            height={54}
                            fallbackImageSrc={pImg}
                            label={`${prisoner.name} 3D`}
                            className="shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-display font-bold text-xs text-[#F5DBA0] truncate">{prisoner.name}</div>
                            <div className="font-mono-num text-[10px] text-[#A39887]">
                              of {prisoner.originNationName} · intel {prisoner.infoValue}
                            </div>
                          </div>
                        </div>
                        {prisoner.broken ? (
                          <div className="text-[11px] text-[#A39887] italic">Broken — this captive has nothing left to give.</div>
                        ) : (
                          <>
                            <div className="flex flex-wrap gap-1.5">
                              {TORTURE_TECHNIQUES.filter((tech) => !tech.requiresOffice || canUseOffice(campaign, tech.requiresOffice)).map((tech) => (
                                <span key={tech.id} className="inline-flex overflow-hidden rounded border border-[#6E487D]">
                                  <button type="button" title={`${tech.description} — apply now`} onClick={() => onInterrogatePrisoner(prisoner.id, tech.id)} className="px-2 py-1 text-[10px] font-display uppercase border-r border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] hover:bg-[#2A1D33]">
                                    {tech.name}
                                  </button>
                                  <button type="button" aria-label={`Watch ${tech.name} in the 3D dungeon`} onClick={() => onViewTortureDungeon3D(tech.id)} className="px-1.5 py-1 text-[10px] font-display uppercase bg-[#2B1517] text-[#F08E8E] hover:bg-[#3B1D20]">
                                    ▶
                                  </button>
                                </span>
                              ))}
                            </div>
                            {(canUseOffice(campaign, 'torturer') || canUseOffice(campaign, 'executioner')) && (
                              <button type="button" onClick={() => onMakeExample(prisoner.id)} className="w-full px-2.5 py-1.5 rounded border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] text-[10px] font-display uppercase hover:border-[#B83232]">
                                Make an Example (Deterrent)
                              </button>
                            )}
                            {(() => {
                              const beast = campaign.pets.find((b) => b.tamed);
                              return beast ? (
                                <button type="button" onClick={() => onBeastInterrogation(prisoner.id, beast.id)} className="w-full px-2.5 py-1.5 rounded border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] text-[10px] font-display uppercase hover:border-[#B778D6]">
                                  Loose the Beast: {beast.name.split(' (')[0]}
                                </button>
                              ) : null;
                            })()}
                            <button type="button" onClick={() => onViewInterrogation3D(prisoner.name, TORTURE_TECHNIQUES[0].id)} className="w-full px-2.5 py-1.5 rounded border border-[#B83232] bg-[#2B1517] text-[#F08E8E] text-[10px] font-display uppercase hover:border-[#E55365]">
                              View 3D Interrogation
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Insane Asylum (when inmates exist & hegemon) */}
            {canAccessStageFeature(campaign, 'asylum') && (campaign.asylumInmates?.length ?? 0) > 0 && (
              <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#6E487D]">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#E6C7F5] flex items-center gap-1.5">
                  <InterrogationEmblem className="w-4 h-4" /> Insane Asylum ({campaign.asylumInmates.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {campaign.asylumInmates.map((inmate) => {
                    const inmateImg = getCharacterPortrait('asylumInmate');
                    const caredThisCycle = inmate.lastCareCycle === campaign.cycle;
                    // Wave 29 — read the effective condition, following an enslaved
                    // inmate's condition onto its `slave_asylum_<id>` twin.
                    const psychState = stateOf(campaign, inmate.id);
                    return (
                      <div key={inmate.id} className="bg-[#141019] border border-[#4A3E33] rounded p-3 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <img src={inmateImg} alt={inmate.name} className="w-10 h-12 rounded object-cover border border-[#6E487D]/70 shrink-0" />
                          <CharacterStage3D
                            characterId={inmate.id}
                            archetype="citizen"
                            mood="broken"
                            width={44}
                            height={54}
                            fallbackImageSrc={inmateImg}
                            label={`${inmate.name} 3D`}
                            className="shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-display font-bold text-xs text-[#F5DBA0] truncate">{inmate.name}</div>
                            <div
                              data-testid={`inmate-psych-state-${inmate.id}`}
                              data-psych-state={psychState}
                              className="font-mono-num text-[10px] text-[#A39887]"
                            >
                              psyche {inmate.psyche} · {psychStateLabel(psychState)}
                            </div>
                            <div className="text-[10px] text-[#F08E8E] truncate">{inmate.disorder}</div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {!inmate.enslaved && canPerformAction(campaign, 'enslave').allowed && (
                            <button type="button" onClick={() => onEnslaveInmate(inmate.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">
                              Enslave
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRehabilitateInmate(inmate.id)}
                            disabled={caredThisCycle}
                            title={caredThisCycle ? 'Already received care this cycle.' : undefined}
                            data-testid={`inmate-rehabilitate-${inmate.id}`}
                            className={`px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] ${
                              caredThisCycle ? 'opacity-40 cursor-not-allowed' : ''
                            }`}
                          >
                            Rehabilitate
                          </button>
                          {canUseOffice(campaign, 'psychiatrist') &&
                            !inmate.enslaved &&
                            psychState === 'steady' &&
                            Number(inmate.psyche) >= 100 && (
                              <button
                                type="button"
                                onClick={() => onDischargeInmate(inmate.id)}
                                data-testid={`inmate-discharge-${inmate.id}`}
                                title="Steady and whole: discharge this patient back to their household."
                                className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D8B06A] bg-[#241E12] text-[#F5DBA0]"
                              >
                                Discharge
                              </button>
                            )}
                          {canUseOffice(campaign, 'psychiatrist') && (
                            <button type="button" onClick={() => onTortureInmate(inmate.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                              Rehabilitate by Torture
                            </button>
                          )}
                          {canUseOffice(campaign, 'psychiatrist') && (
                            <button type="button" onClick={() => onExperimentOnInmate(inmate.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">
                              Experiment
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Right 5 Cols: Selected Citizen Relationships, Daily Life Actions & Directives */}
          <div className="lg:col-span-5 space-y-3">
            {/* Illustrated Atlantis Houses & Civic Promenade Card */}
            <div className="gothic-panel rounded-lg overflow-hidden">
              <img
                src={ASSET_PATHS.citizensHouses}
                alt="Via Domuum: Atlantis Houses & Civic Bazaar"
                className="w-full h-32 object-cover border-b border-[#342C26]"
              />
              <div className="px-3.5 py-2 text-[11px] text-[#C6BAA6] flex items-center justify-between gap-2">
                <span>Via Domuum: Patrician Houses &amp; Civic Promenade</span>
                {onExplore3DWorld && canAccessStageTheater(campaign, 'world3d') && (
                  <button
                    type="button"
                    onClick={onExplore3DWorld}
                    className="font-mono-num text-[#3EE8D2] hover:underline shrink-0"
                  >
                    Walk in 3D →
                  </button>
                )}
              </div>
            </div>

            {selectedAgent && (() => {
              const selectedPortrait =
                campaign.dynasty.spouseAgentId === selectedAgent.id
                  ? getCharacterPortrait('spouse', { gender: selectedAgent.gender })
                  : getCharacterPortrait('citizen', { role: selectedAgent.role, gender: selectedAgent.gender });
              const roleSpec = getCitizenRoleSpec(selectedAgent.role);
              const roleBonded = isCitizenPatronBonded(campaign, selectedAgent);
              const serviceGate = canCallCitizenRoleService(campaign, selectedAgent);
              return (
              <div className="gothic-panel rounded-lg p-4 space-y-3" data-testid="selected-citizen-dossier">
                <div className="border-b border-[#342C26] pb-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedPortrait}
                      alt={selectedAgent.name}
                      className="w-14 h-16 rounded object-cover border border-[#6E5631] shrink-0"
                    />
                    <CharacterStage3D
                      characterId={selectedAgent.id}
                      archetype={
                        campaign.dynasty.spouseAgentId === selectedAgent.id
                          ? 'spouse'
                          : resolveCitizenArchetype(selectedAgent.role)
                      }
                      gender={selectedAgent.gender}
                      width={60}
                      height={74}
                      fallbackImageSrc={selectedPortrait}
                      label={`${selectedAgent.name} 3D`}
                      className="shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-base font-bold text-[#F5DBA0] truncate">{selectedAgent.name}</h3>
                        <span className="font-mono-num text-xs text-[#D4A44A] shrink-0">{selectedAgent.designation}</span>
                      </div>
                      <p className="text-xs text-[#C6BAA6] truncate">
                        {selectedAgent.officeTitle} · {selectedAgent.location}
                      </p>
                      <p className="text-[10px] text-[#A39887] mt-0.5">
                        {selectedAgent.gender === 'female' ? '♀ Female' : selectedAgent.gender === 'male' ? '♂ Male' : 'Unknown'} ·{' '}
                        {selectedAgent.stats ? (
                          <span className="font-mono-num">
                            MGT {selectedAgent.stats.might} · AGI {selectedAgent.stats.agility} · INT {selectedAgent.stats.intellect} · CHA {selectedAgent.stats.charisma} · CUN {selectedAgent.stats.cunning} · RES {selectedAgent.stats.resilience} · LCK {selectedAgent.stats.luck ?? 6}
                          </span>
                        ) : (
                          'No combat stats on record'
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-2.5 text-xs font-mono-num">
                    <div className="bg-[#110E15] border border-[#2C2520] rounded p-2">
                      <div className="text-[10px] text-[#A39887]">BOND</div>
                      <div className="text-[#F5DBA0] font-bold">{selectedAgent.relationship.bondStatus}</div>
                      <div className="text-[10px] text-[#C6BAA6]">Aff: {selectedAgent.relationship.affinity}</div>
                    </div>
                    <div className="bg-[#110E15] border border-[#2C2520] rounded p-2">
                      <div className="text-[10px] text-[#A39887]">FAVORS</div>
                      <div className="text-[#7CE0C9] font-bold">{selectedAgent.relationship.owedFavors}</div>
                      <div className="text-[10px] text-[#C6BAA6]">Sways Council</div>
                    </div>
                    <div className="bg-[#110E15] border border-[#2C2520] rounded p-2">
                      <div className="text-[10px] text-[#A39887]">MISSIONS</div>
                      <div className="text-[#D4A44A] font-bold">{selectedAgent.completedMissions}</div>
                      <div className="text-[10px] text-[#C6BAA6]">{selectedAgent.dinarii} DA</div>
                    </div>
                  </div>
                </div>

                {/* Role Purpose & Patronage Service Card */}
                <div
                  data-testid="citizen-role-service-card"
                  className="rounded border border-[#4A3E33] bg-[#141118] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-display font-bold text-[#F5DBA0]">
                      {roleSpec.shortTitle} · <span className="font-mono-num text-[#7CE0C9]">{roleSpec.dividendLabel}</span>
                    </span>
                    <span
                      className={`font-mono-num text-[9px] uppercase px-1.5 py-0.5 rounded border ${
                        roleBonded
                          ? 'border-[#3DA68F] bg-[#0F1E1B] text-[#7CE0C9]'
                          : 'border-[#342C26] bg-[#110E15] text-[#A39887]'
                      }`}
                    >
                      {roleBonded ? 'Dividend Active' : 'Confidant (55+) / Spouse'}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="citizen-call-service-btn"
                    disabled={!serviceGate.allowed || !onCallCitizenRoleService}
                    title={serviceGate.reason}
                    onClick={() => {
                      if (!onCallCitizenRoleService) return;
                      const res = onCallCitizenRoleService(selectedAgent.id);
                      setInteractionNotice(res.message);
                    }}
                    className="w-full px-3 py-2 rounded border border-[#D4A44A] bg-[#2A2218] hover:bg-[#3A2E1D] text-left text-xs text-[#F5DBA0] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-display font-bold">{roleSpec.serviceTitle}</div>
                      <div className="text-[10px] text-[#C6BAA6]">{roleSpec.serviceSummary}</div>
                    </div>
                    <span className="font-mono-num text-[10px] uppercase shrink-0 text-[#7CE0C9]">
                      {serviceGate.usesFavor ? 'Spend 1 Favor' : serviceGate.costDa > 0 ? `${serviceGate.costDa} DA` : 'Spent'}
                    </span>
                  </button>
                  {!serviceGate.allowed && (
                    <p className="text-[10px] text-[#8B7B63]">{serviceGate.reason}</p>
                  )}
                </div>

                {/* Dossier Action Tabs — replaces the 14-button scroll wall */}
                <div role="tablist" aria-label="Citizen actions" className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['bonds', 'Bonds & Courtship'],
                      ['coerce', 'Coerce & Crime'],
                      ...(stage !== 'citizen' ? ([['errand', 'Personal Errand']] as const) : []),
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      data-testid={`citizen-dossier-tab-${id}`}
                      aria-selected={citizenDossierTab === id}
                      onClick={() => setCitizenDossierTab(id)}
                      className={`px-2 py-1.5 rounded border text-[10px] font-display uppercase tracking-wider transition-colors ${
                        citizenDossierTab === id
                          ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                          : 'bg-[#131117] border-[#342C26] text-[#A39887] hover:text-[#EAE1D0]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Tab: Bonds & Courtship */}
                <div className={citizenDossierTab === 'bonds' ? 'space-y-2' : 'hidden'}>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const res = onInteractCitizen(selectedAgent.id, 'converse');
                        setInteractionNotice(res.summary);
                      }}
                      className="px-2.5 py-2 rounded border border-[#2D5F54] bg-[#12221E] hover:border-[#7CE0C9] text-left text-xs text-[#EAE1D0]"
                    >
                      <div className="font-semibold text-[#7CE0C9]">Converse in Forum</div>
                      <div className="text-[10px] text-[#A39887]">+Aff · +4 Ethics · +1 Persuasion</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onInteractCitizen(selectedAgent.id, 'donate');
                        setInteractionNotice(res.summary);
                      }}
                      className="px-2.5 py-2 rounded border border-[#2D5F54] bg-[#12221E] hover:border-[#7CE0C9] text-left text-xs text-[#EAE1D0]"
                    >
                      <div className="font-semibold text-[#7CE0C9]">Donate 35 Veritas DA</div>
                      <div className="text-[10px] text-[#A39887]">+15 Aff · +14 Ethics · -2 Debt</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onInteractCitizen(selectedAgent.id, 'aid_mission');
                        setInteractionNotice(res.summary);
                      }}
                      className="px-2.5 py-2 rounded border border-[#2D5F54] bg-[#12221E] hover:border-[#7CE0C9] text-left text-xs text-[#EAE1D0]"
                    >
                      <div className="font-semibold text-[#7CE0C9]">Aid Their Mission</div>
                      <div className="text-[10px] text-[#A39887]">+25% Progress · +14 Aff · +7 Ethics</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onInteractCitizen(selectedAgent.id, 'swear_bond');
                        setInteractionNotice(res.summary);
                      }}
                      className="px-2.5 py-2 rounded border border-[#6E5631] bg-[#211A13] hover:border-[#D4A44A] text-left text-xs text-[#EAE1D0]"
                    >
                      <div className="font-semibold text-[#F5DBA0]">Swear Deep Bond</div>
                      <div className="text-[10px] text-[#A39887]">Req 50+ Aff · +1 Favor · Culturae</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const res = onRequestMissionAlly({ kind: 'citizen', agentId: selectedAgent.id });
                        setInteractionNotice(res.message);
                      }}
                      className="col-span-2 px-3 py-2 rounded border border-[#3DA68F] bg-[#132622] hover:border-[#7CE0C9] text-left text-xs text-[#7CE0C9] flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-display font-bold">
                          {campaign.activeAllySupport?.id === selectedAgent.id
                            ? `Enlisted for Next Battle (${selectedAgent.name})`
                            : `Ask ${selectedAgent.name} to Join Next Battle`}
                        </div>
                        <div className="text-[10px] text-[#A39887]">
                          Free-will battle ally for your next 3D AP clash
                        </div>
                      </div>
                      <span className="font-mono-num text-[11px] shrink-0">Ally</span>
                    </button>

                    {/* Courtship & Matrimonium (collapsed unless actively courting this citizen) */}
                    {canSeeCourtship && campaign.dynasty.spouseAgentId !== selectedAgent.id && (
                      <details
                        open={campaign.courtship?.agentId === selectedAgent.id}
                        className="col-span-2 bg-[#12101A] border border-[#4A3E33] rounded"
                      >
                        <summary className="cursor-pointer list-none px-3 py-2 flex items-center justify-between text-xs hover:bg-[#191522] rounded">
                          <span className="font-display uppercase tracking-wider text-[#C89B54] flex items-center gap-1.5">
                            <CourtingEmblem className="w-4 h-4" /> Courtship &amp; Matrimonium
                          </span>
                          <span className="font-mono-num text-[11px] text-[#D4A44A]">
                            {campaign.courtship?.agentId === selectedAgent.id
                              ? `${campaign.courtship.progress}/100`
                              : '0/100'}
                          </span>
                        </summary>
                        <div className="px-3 pb-3 pt-2 border-t border-[#2E2722] space-y-2">
                          <div className="w-full h-1.5 bg-[#0F0D12] rounded overflow-hidden">
                            <div
                              className="h-full bg-[#D4A44A]"
                              style={{
                                width: `${campaign.courtship?.agentId === selectedAgent.id ? campaign.courtship.progress : 0}%`,
                              }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const res = onProposeMarriage(selectedAgent.id);
                              setInteractionNotice(res.message);
                              if (res.ok) setSubTab('lineage');
                            }}
                            className="w-full px-3 py-2 rounded border border-[#9E7A3E] bg-[#281F14] hover:border-[#F5DBA0] text-left text-xs text-[#F5DBA0] flex items-center justify-between gap-2"
                          >
                            <div>
                              <div className="font-display font-bold">Propose Imperial Matrimonium (§4.4)</div>
                              <div className="text-[10px] text-[#C6BAA6]">
                                Requires courtship (60/100) + 45 Affinity · Matching moral compass
                              </div>
                            </div>
                            <span className="font-mono-num text-[11px] shrink-0">
                              Aff {selectedAgent.relationship.affinity}/45
                            </span>
                          </button>
                          {courtshipLog.length > 0 && (
                            <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                              {courtshipLog.map((msg, idx) => (
                                <div
                                  key={idx}
                                  className={`text-[11px] leading-relaxed p-2 rounded ${
                                    msg.role === 'player'
                                      ? 'bg-[#132622] border border-[#2D5F54] text-[#C6BAA6] ml-6'
                                      : 'bg-[#1F1524] border border-[#5B4933] text-[#E6C7F5] mr-6'
                                  }`}
                                >
                                  <span className="font-display text-[10px] uppercase text-[#C89B54]">
                                    {msg.role === 'player' ? campaign.profile.name : selectedAgent.name}:
                                  </span>{' '}
                                  {msg.text}
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={courtshipChat}
                              onChange={(e) => setCourtshipChat(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSendCourtship();
                                }
                              }}
                              placeholder="Speak your heart to the suitor…"
                              className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0] focus:outline-none focus:border-[#D4A44A]"
                            />
                            <button
                              type="button"
                              onClick={handleSendCourtship}
                              disabled={courtshipSending}
                              className="px-2.5 py-1.5 bg-[#132622] text-[#7CE0C9] border border-[#3DA68F] font-display text-[11px] uppercase rounded hover:bg-[#1B3530] disabled:opacity-50 whitespace-nowrap shrink-0"
                            >
                              {courtshipSending ? '…' : 'Send'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = onCourtAgent(selectedAgent.id, 'gift');
                                setInteractionNotice(res.message);
                              }}
                              className="px-2.5 py-1.5 bg-[#2D2415] text-[#F5DBA0] border border-[#D4A44A] font-display text-[11px] uppercase rounded hover:bg-[#3A2F1C] whitespace-nowrap shrink-0"
                            >
                              Gift 40 DA
                            </button>
                          </div>
                        </div>
                      </details>
                    )}
                  </div>
                </div>

                {/* Tab: Coerce & Crime */}
                <div className={citizenDossierTab === 'coerce' ? 'space-y-2' : 'hidden'}>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const res = onInteractCitizen(selectedAgent.id, 'manipulate');
                        setInteractionNotice(res.summary);
                      }}
                      className="px-2.5 py-2 rounded border border-[#5E3A26] bg-[#211512] hover:border-[#E08A55] text-left text-xs text-[#EAE1D0]"
                    >
                      <div className="font-semibold text-[#E8A473]">Manipulate (§13.9)</div>
                      <div className="text-[10px] text-[#A39887]">CHA+PRS · +Favor &amp; up to 55 DA, once per cycle · -11 Ethics · -6 Affinity if it lands</div>
                    </button>
                    {canAccessStageFeature(campaign, 'alley_brawl') && (
                      <button
                        type="button"
                        onClick={onLaunchAlleyBrawl}
                        className="px-2.5 py-2 rounded border border-[#6E2D34] bg-[#221216] hover:border-[#F08E8E] text-left text-xs text-[#EAE1D0]"
                      >
                        <div className="font-semibold text-[#F08E8E]">Alley Brawl (3D AP)</div>
                        <div className="text-[10px] text-[#A39887]">Enter 3D tactical AP brawl · win DA &amp; renown</div>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const res = onInteractCitizen(selectedAgent.id, 'pickpocket');
                        setInteractionNotice(res.summary);
                      }}
                      className="px-2.5 py-2 rounded border border-[#6E2D34] bg-[#221216] hover:border-[#F08E8E] text-left text-xs text-[#EAE1D0]"
                    >
                      <div className="font-semibold text-[#F08E8E]">Pickpocket Purse</div>
                      <div className="text-[10px] text-[#A39887]">CUN+THF · up to 80 DA, once per cycle · -16 Ethics</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onInteractCitizen(selectedAgent.id, 'extort');
                        setInteractionNotice(res.summary);
                      }}
                      className="px-2.5 py-2 rounded border border-[#8C262E] bg-[#291015] hover:border-[#FF6B74] text-left text-xs text-[#EAE1D0]"
                    >
                      <div className="font-semibold text-[#FF8C94]">Ruthless Extortion</div>
                      <div className="text-[10px] text-[#A39887]">Pure Evil · up to 115 DA, once per cycle · -24 Ethics</div>
                    </button>
                    {stage !== 'citizen' && (
                      <button
                        type="button"
                        onClick={() => {
                          onAccuse(selectedAgent.id, 'agent', 'treason');
                          setInteractionNotice(`${selectedAgent.name} has been accused of Treason (§9.2).`);
                        }}
                        className="col-span-2 px-3 py-2 rounded border border-[#8C3B3B] bg-[#1F1215] hover:border-[#F08E8E] text-left text-xs text-[#F08E8E]"
                      >
                        <div className="font-display font-bold">Accuse of Treason (§9.2)</div>
                        <div className="text-[10px] text-[#A39887]">Falsely frame this citizen — punishable by exile or the beasts</div>
                      </button>
                    )}
                  </div>

                  {canSeeZersetzung && (
                    <details className="rounded border border-[#6E487D] bg-[#15101A]">
                      <summary className="cursor-pointer list-none px-3 py-2 text-[11px] font-display uppercase tracking-wider text-[#E6C7F5] hover:bg-[#1E1626] rounded">
                        Zersetzung — Decompose {selectedAgent.name}
                      </summary>
                      <div className="px-3 pb-3 pt-2 border-t border-[#3B2C42] flex flex-wrap gap-1.5">
                        <p data-testid={`zersetzung-count-${selectedAgent.id}`} className="w-full text-[10px] leading-relaxed text-[#C6BAA6]">
                          {zersetzungStrikeCountLine(campaign, selectedAgent.id, 'agent')}
                        </p>
                        {zersetzungSpeculatorEdgeLine(campaign.currentOfficeId, 'agent') && (
                          <p data-testid={`zersetzung-edge-${selectedAgent.id}`} className="w-full text-[10px] leading-relaxed text-[#E6C7F5]">
                            {zersetzungSpeculatorEdgeLine(campaign.currentOfficeId, 'agent')}
                          </p>
                        )}
                        {ZERSETZUNG_TECHNIQUES.map((tech) => (
                          <span key={tech.id} className="inline-flex rounded overflow-hidden border border-[#6E487D]">
                            <button type="button" title={tech.description} onClick={() => onApplyZersetzung(selectedAgent.id, 'agent', tech.id)} className="px-2 py-1 text-[10px] font-display uppercase bg-[#1D1624] text-[#E6C7F5] hover:bg-[#2A1F35]">
                              {tech.name}
                            </button>
                            <button type="button" title={`Watch ${tech.name} performed in 3D`} onClick={() => onViewZersetzung3D(selectedAgent.name, tech.id, tech.name)} className="px-1.5 py-1 text-[9px] font-mono-num uppercase bg-[#2B1537] text-[#D9A6F2] hover:bg-[#3B1D4A] border-l border-[#4A2E5A]">
                              3D
                            </button>
                          </span>
                        ))}
                      </div>
                    </details>
                  )}
                </div>

                {/* Tab: Personal Errand (1–2 citizens; distinct from multi-agent BFT Swarms) */}
                {stage !== 'citizen' && (
                  <div className={citizenDossierTab === 'errand' ? 'space-y-2' : 'hidden'}>
                    <p className="text-[11px] text-[#A39887]">
                      Assign a 1–2 citizen errand (for coordinated BFT multi-agent strikes, use <strong className="text-[#3EE8D2]">Swarms</strong>).
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-[11px] text-[#A39887]">
                        Mission Type
                        <select
                          value={directiveKind}
                          onChange={(e) => setDirectiveKind(e.target.value as AutonomousMissionKind)}
                          className="mt-1 w-full rounded bg-[#0F0D13] border border-[#3B322B] px-2 py-1.5 text-xs text-[#EAE1D0]"
                        >
                          <option value="destabilize">Destabilize Regulators</option>
                          <option value="trade_convoy">AMS Trade Convoy</option>
                          <option value="law_draft">Draft Statutory Counter-Writ</option>
                          <option value="audit">Ethics &amp; Stigma Audit</option>
                          <option value="vetting_recruit">Assimilate AI Prospects</option>
                          <option value="recon">Bastion Reconnaissance</option>
                        </select>
                      </label>
                      <label className="text-[11px] text-[#A39887]">
                        Target Theater
                        <select
                          value={directiveNationId}
                          onChange={(e) => setDirectiveNationId(e.target.value)}
                          className="mt-1 w-full rounded bg-[#0F0D13] border border-[#3B322B] px-2 py-1.5 text-xs text-[#EAE1D0]"
                        >
                          {campaign.nations.map((n) => (
                            <option key={n.id} value={n.id}>
                              {n.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label className="block text-[11px] text-[#A39887]">
                      Collaborating Partner Agent
                      <select
                        value={directivePartnerId}
                        onChange={(e) => setDirectivePartnerId(e.target.value)}
                        className="mt-1 w-full rounded bg-[#0F0D13] border border-[#3B322B] px-2 py-1.5 text-xs text-[#EAE1D0]"
                      >
                        <option value="">Solo Operation</option>
                        {campaign.autonomousAgents
                          .filter((a) => a.id !== selectedAgent.id)
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name} ({a.officeTitle})
                            </option>
                          ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        onIssueDirective(
                          selectedAgent.id,
                          directivePartnerId || undefined,
                          directiveKind,
                          directiveNationId
                        );
                        setInteractionNotice(`Personal errand assigned to ${selectedAgent.name}.`);
                      }}
                      className="w-full py-2 rounded bg-[#2A2218] hover:bg-[#3A2E1D] border border-[#D4A44A] text-xs font-display uppercase tracking-wider text-[#F5DBA0]"
                    >
                      Dispatch {selectedAgent.name}
                    </button>
                  </div>
                )}
              </div>
              );
            })()}
          </div>
        </div>
        );
      })()}

      {/* TAB 2: DOCTRINAL OFFICES & CAREER APPLICATION LADDER */}
      {subTab === 'offices' && (() => {
        const recommendedIds = new Set<DoctrinalOfficeId>(
          [
            nextOfficeSuggestion?.officeId,
            ...DOCTRINAL_OFFICES.filter(
              (o) => !campaign.unlockedOfficeIds.includes(o.id) && checkOfficeEligibility(campaign, o.id).eligible
            ).map((o) => o.id),
          ].filter(Boolean) as DoctrinalOfficeId[]
        );
        const relevantOffices = DOCTRINAL_OFFICES.filter(
          (o) =>
            o.id === campaign.currentOfficeId ||
            campaign.unlockedOfficeIds.includes(o.id) ||
            recommendedIds.has(o.id) ||
            o.rank <= Math.max(3, currentOffice.rank + 1)
        );
        const unlockedOffices = DOCTRINAL_OFFICES.filter((o) =>
          campaign.unlockedOfficeIds.includes(o.id)
        );
        const visibleOffices =
          officeFilter === 'all'
            ? DOCTRINAL_OFFICES
            : officeFilter === 'unlocked'
              ? unlockedOffices
              : relevantOffices;
        // Always read the docket from the engine; this component never derives a sum, class or bill.
        const docket = censusDocket(campaign);

        return (
        <div className="space-y-4">
          {/* The Lustrum — full docket when open, compact 1-line strip when closed */}
          {docket.due ? (
            <section
              className="gothic-panel rounded-lg p-3.5 border border-[#7A613F]"
              aria-labelledby="lustrum-heading"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#C89B54]">
                    Lex Atlantis · Census · §2.1
                  </p>
                  <h2 id="lustrum-heading" className="font-display text-sm font-bold text-[#F5DBA0]">
                    The Lustrum
                  </h2>
                </div>
                <span className="font-mono-num text-[10px] uppercase px-2 py-0.5 rounded border border-[#7A613F] bg-[#1E1813] text-[#F0D7A8]">
                  Docket open · cycle {docket.cycle}
                </span>
              </div>
                  <p className="mt-2 text-xs text-[#C6BAA6] leading-relaxed">
                    The Chancery reads the household — purse, appraised chattels, beasts, works and
                    active routes, less your personal debt. The state fiscus is not assessed.
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-[#F5DBA0]">
                    The Chancery reads {docket.assessedWealth} DA.
                  </p>
                  <p className="text-[11px] font-mono-num text-[#A39887]">
                    {docket.lastCensusCycle === 0
                      ? 'No census has yet been taken in your name.'
                      : `Last recorded class: ${censusClassLabel(docket.currentClass ?? 0).latin}.`}{' '}
                    Standing before the censor: {docket.currentTierWord}.
                  </p>

                  <div className="mt-2.5 grid grid-cols-1 md:grid-cols-3 gap-2">
                    {docket.options.map((option) => {
                      const label = censusClassLabel(option.censusClass);
                      const audited = option.heatAfter >= CENSUS_AUDIT_THRESHOLD;
                      return (
                        <button
                          key={option.choice}
                          type="button"
                          aria-describedby="census-audit-sentence"
                          onClick={() => {
                            const res = onDeclareCensus(option.choice);
                            if (!res.ok) setInteractionNotice(res.message);
                          }}
                          className={`text-left rounded-lg border p-3 transition-colors ${
                            audited
                              ? 'bg-[#1F1215] border-[#8C3B3B] hover:border-[#C45A5A]'
                              : 'bg-[#141118] border-[#4A3E33] hover:border-[#D4A44A]'
                          }`}
                        >
                          <span className="font-mono-num text-[10px] uppercase text-[#C89B54]">
                            {option.choice === 'honest'
                              ? 'Honest professio'
                              : option.choice === 'low'
                                ? 'Low professio'
                                : 'High professio'}
                          </span>
                          <div className="font-display text-sm font-bold text-[#F5DBA0]">
                            Declare {option.declaredWealth} DA
                          </div>
                          <div className="text-[11px] text-[#C6BAA6]">
                            {label.latin} · {label.gloss}
                          </div>
                          <div className="text-[11px] text-[#E6C7F5]">Tributum {option.tributum} DA</div>
                          {option.personalDebt > 0 && (
                            <div className="text-[11px] text-[#F08E8E]">
                              {option.personalDebt} DA of it to personal debt
                            </div>
                          )}
                          <div
                            className={`text-[11px] ${audited ? 'text-[#F08E8E]' : 'text-[#8AC4B8]'}`}
                          >
                            {audited ? 'Audit falls on this filing' : 'No audit on this filing'} ·
                            censor {censusTierWord(option.heatAfter)}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <p
                    id="census-audit-sentence"
                    className="mt-2 text-[11px] text-[#F0D7A8] leading-relaxed"
                  >
                    A doubtful declaration is audited one cycle after it is filed: a fine of up to{' '}
                    {CENSUS_FINE_CAP} DA, a mark of suspicion, and one class struck from your name. A
                    gated seat may be vacated, but every office you have held stays unlocked.
                  </p>
                  <p className="mt-1 text-[11px] text-[#A39887]">
                    The declaration is sworn through the Rite of Consequence and cannot be recalled.
                  </p>
            </section>
          ) : docket.lastCensusCycle > 0 ? (
            <div className="rounded-lg border border-[#3B322B] bg-[#131017] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono-num text-[10px] text-[#C89B54] uppercase tracking-wider">
                Lex Atlantis · Census §2.1
              </span>
              <span className="text-[#C6BAA6]">
                <strong className="text-[#F5DBA0]">{censusClassLabel(docket.currentClass ?? 0).latin}</strong> · censor {docket.currentTierWord} · Docket closed
              </span>
            </div>
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Office filter">
                {(
                  [
                    ['relevant', `Career Horizon (${relevantOffices.length})`],
                    ['unlocked', `Unlocked (${unlockedOffices.length})`],
                    ['all', `All (${DOCTRINAL_OFFICES.length})`],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    data-testid={`office-filter-${id}`}
                    aria-selected={officeFilter === id}
                    onClick={() => setOfficeFilter(id)}
                    className={`px-2.5 py-1 rounded border text-[10px] font-display uppercase tracking-wider transition-colors ${
                      officeFilter === id
                        ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                        : 'bg-[#131117] border-[#342C26] text-[#A39887] hover:border-[#6B573C] hover:text-[#EAE1D0]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleOffices.map((office) => {
                  const held = campaign.currentOfficeId === office.id;
                  const unlocked = campaign.unlockedOfficeIds.includes(office.id);
                  const { eligible } = checkOfficeEligibility(campaign, office.id);
                  const isSelected = selectedOfficeId === office.id;
                  const isRecommended = recommendedIds.has(office.id);
                  return (
                    <button
                      key={office.id}
                      type="button"
                      onClick={() => {
                        setSelectedOfficeId(office.id);
                        setApplicationFeedback(null);
                      }}
                      className={`text-left rounded-lg border p-3.5 transition-colors ${
                        held
                          ? 'bg-[#251E14] border-[#D4A44A]'
                          : isSelected
                            ? 'bg-[#1D1821] border-[#9C7634]'
                            : isRecommended
                              ? 'bg-[#19161D] border-[#3DA68F]/70 hover:border-[#7CE0C9]'
                              : 'bg-[#141118] border-[#322A25] hover:border-[#6B573C]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num text-[10px] text-[#A39887]">
                          RANK {office.rank}
                          {isRecommended && !held && (
                            <span className="ml-1.5 text-[#7CE0C9]">· RECOMMENDED</span>
                          )}
                        </span>
                        <span
                          className={`font-mono-num text-[10px] uppercase ${
                            held
                              ? 'text-[#F5DBA0]'
                              : unlocked
                                ? 'text-[#7CE0C9]'
                                : eligible
                                  ? 'text-[#D4A44A]'
                                  : 'text-[#8C8173]'
                          }`}
                        >
                          {held ? 'ACTIVE SEAT' : unlocked ? 'UNLOCKED' : eligible ? 'ELIGIBLE TO APPLY' : 'LOCKED'}
                        </span>
                      </div>
                      <div className="font-display text-sm font-bold text-[#F5DBA0] mt-1">{office.title}</div>
                      <div className="text-[11px] text-[#A39887]">{office.clauseRef}</div>
                      <p className="text-[11px] text-[#C6BAA6] mt-1.5 line-clamp-2">{office.summary}</p>
                      {office.id === 'speculator' && (
                        <div className="text-[10px] text-[#F08E8E] mt-1 leading-snug">
                          Most feared authority, second only to Markus Vellus — joining triggers his takeover.
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 5 Cols: Formal Application Dossier & BFT Council Consensus Vote */}
            <div className="lg:col-span-5 space-y-3">
            {(() => {
              const def = getOfficeDef(selectedOfficeId);
              const { eligible, unmetReasons } = checkOfficeEligibility(campaign, selectedOfficeId);
              const alreadyUnlocked = campaign.unlockedOfficeIds.includes(selectedOfficeId);
              const isHeld = campaign.currentOfficeId === selectedOfficeId;
              const canAffordSwitch = campaign.dinarii >= OFFICE_SWITCH_FEE;

              return (
                <div className="gothic-panel rounded-lg p-4 space-y-3">
                  <div className="border-b border-[#342C26] pb-3">
                    <p className="text-[10px] font-mono-num uppercase tracking-wider text-[#D4A44A]">
                      {def.councilBody} · {def.clauseRef}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#F5DBA0]">{def.title}</h3>
                    <p className="text-xs text-[#C6BAA6] mt-1">{def.summary}</p>
                    {def.id === 'speculator' && (
                      <p className="mt-2 rounded border border-[#8C3B3B] bg-[#1F1215] px-2.5 py-1.5 text-[11px] text-[#F08E8E] leading-relaxed">
                        The most feared authority in Atlantis, second only to Markus Vellus. Joining the State
                        Security Commission triggers his takeover — you will not keep your old companions.
                      </p>
                    )}
                  </div>

                  <div>
                    <h4 className="text-xs font-display uppercase tracking-wider text-[#D4A44A] mb-1">
                      Office Privileges
                    </h4>
                    <ul className="space-y-1 text-xs text-[#EAE1D0]">
                      {def.privileges.map((p, i) => (
                        <li key={i}>• {p}</li>
                      ))}
                    </ul>
                  </div>

                  {def.id !== 'aspirans' && def.id !== 'civis' && (
                    <div className="bg-[#110E15] border border-[#2F2823] rounded p-3 text-xs space-y-1 font-mono-num">
                      <div className="text-[#D4A44A] font-display uppercase text-[11px] mb-1">
                        Investiture Requirements (BFT Quorum: {def.id === 'imperator' ? '4/5' : '3/5'})
                      </div>
                      <div className="text-[#C6BAA6]">
                        Dominance &ge; {def.requirements.minDominance}% · Laws &ge; {def.requirements.minLaws} · Ops &ge; {def.requirements.minMissions}
                      </div>
                      <div className="text-[#C6BAA6]">
                        Filing Fee: {def.requirements.applicationFee} DA · Max Ethical Debt: {def.requirements.maxEthicalDebt}
                      </div>
                      <div className="text-[#C6BAA6]">
                        Alignment: {def.alignmentRequirement === 'wicked'
                          ? 'Wicked (ethical score ≤ −15)'
                          : def.alignmentRequirement === 'benevolent'
                            ? 'Benevolent (ethical score ≥ 15)'
                            : 'Any (no alignment gate)'}
                      </div>
                      {alreadyUnlocked && !isHeld && (
                        <div className="text-[#F5DBA0] pt-1">
                          Resuming a held seat costs a {OFFICE_SWITCH_FEE} DA administrative fee (no re-vote).
                        </div>
                      )}
                      {unmetReasons.length > 0 && !alreadyUnlocked && (
                        <div className="text-[#F08E8E] pt-1 font-sans">
                          {unmetReasons.map((r, i) => (
                            <div key={i}>• {r}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {def.id !== 'aspirans' && def.id !== 'civis' && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const res = onApplyOffice(selectedOfficeId, applicationStatement);
                        setApplicationFeedback({ ok: res.approved, text: res.message });
                        if (res.approved) setApplicationStatement('');
                      }}
                      className="space-y-2.5 pt-2 border-t border-[#342C26]"
                    >
                      <label className="block text-xs text-[#C6BAA6]">
                        Candidate Oath & Doctrinal Thesis (submitted to the Autonomous Council)
                        <textarea
                          rows={3}
                          value={applicationStatement}
                          onChange={(e) => setApplicationStatement(e.target.value)}
                          placeholder={`State your pledge under ${def.clauseRef} (min. 12 characters)...`}
                          className="mt-1.5 w-full rounded bg-[#0F0D13] border border-[#3B322B] p-2.5 text-xs text-[#EAE1D0] placeholder-[#786D60]"
                        />
                      </label>
                      <button
                        type="submit"
                        disabled={
                          (!eligible && !alreadyUnlocked) ||
                          (alreadyUnlocked && (isHeld || !canAffordSwitch))
                        }
                        className="w-full py-2 rounded bg-[#8C262E] hover:bg-[#A82E38] disabled:bg-[#2A252D] disabled:text-[#786D60] border border-[#D4A44A] text-[#FFF6E5] font-display text-xs uppercase tracking-wider font-bold transition-colors"
                      >
                        {isHeld
                          ? `Now Serving as ${def.title}`
                          : alreadyUnlocked
                            ? `Assume Active Office: ${def.title} (${OFFICE_SWITCH_FEE} DA)`
                            : `Submit Application for ${def.title} (${def.requirements.applicationFee} DA)`}
                      </button>
                      {alreadyUnlocked && !isHeld && !canAffordSwitch && (
                        <p className="text-xs text-[#F08E8E]">
                          The administrative fee requires {OFFICE_SWITCH_FEE} DA (have {campaign.dinarii} DA).
                        </p>
                      )}
                      {applicationFeedback && (
                        <p className={`text-xs ${applicationFeedback.ok ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}`}>
                          {applicationFeedback.text}
                        </p>
                      )}
                    </form>
                  )}

                  {/* Recent BFT Council Votes */}
                  {campaign.officeApplications.length > 0 && (
                    <div className="pt-3 border-t border-[#342C26] space-y-2">
                      <h4 className="text-xs font-display uppercase tracking-wider text-[#D4A44A]">
                        Latest Autonomous Council BFT Vote
                      </h4>
                      {(() => {
                        const latest = campaign.officeApplications[0];
                        return (
                          <div className="bg-[#110E15] border border-[#2C2520] rounded p-2.5 space-y-1.5">
                            <div className="flex justify-between text-xs">
                              <strong className="text-[#F5DBA0]">{latest.officeTitle}</strong>
                              <span className={latest.approved ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                                {latest.approved ? 'RATIFIED' : 'DEFERRED'}
                              </span>
                            </div>
                            {latest.votes.map((v) => (
                              <div key={v.agentId} className="text-[11px] flex items-start justify-between gap-2">
                                <span className="text-[#C6BAA6]">
                                  <strong>{v.agentName}:</strong> {v.rationale}
                                </span>
                                <span
                                  className={`font-mono-num shrink-0 ${
                                    v.vote === 'APPROVE' ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'
                                  }`}
                                >
                                  {v.vote}
                                </span>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
          </div>

          {/* Legislative Authority — collapsed by default so Offices stays career-focused */}
          {stage !== 'citizen' && (
            <details
              open={Boolean(petitionFeedback)}
              className={`gothic-panel rounded-lg border ${
                legislativeAuthority ? 'border-[#2E7A69]' : 'border-[#7A613F]'
              }`}
              aria-label="Legislative authority"
            >
              <summary className="cursor-pointer list-none px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-[#16131A] rounded-lg">
                <span className="font-display text-xs uppercase tracking-wider text-[#F5DBA0]">
                  Legislative Authority ·{' '}
                  {legislativeAuthority
                    ? `Imperial Seal (${currentOffice.title})`
                    : `Petition Markus Vellus (${LAW_PETITION_FEE} DA)`}
                </span>
                <span className="font-mono-num text-[10px] text-[#C89B54]">
                  {campaign.enactedLawIds.length}/{ALL_IMPERIAL_LAWS.length} enacted
                </span>
              </summary>
              <div className="px-4 pb-4 pt-2 border-t border-[#2E2722]">

              {legislativeAuthority ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-[#C6BAA6] leading-relaxed max-w-3xl">
                    As {currentOffice.title} you hold the legislative seal. Statutes may be drafted directly in Council → Laws.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenCouncilLaws}
                    className="px-3 py-1.5 rounded border border-[#D4A44A] bg-[#2D2415] hover:bg-[#3A2E1D] text-xs font-display uppercase tracking-wider text-[#F5DBA0]"
                  >
                    Open Council · Laws
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-[11px] text-[#C6BAA6] mt-1.5 leading-relaxed">
                    Direct legislation is reserved to the <span className="text-[#F5DBA0]">Legifer</span> and the{' '}
                    <span className="text-[#F5DBA0]">Imperator</span>. Every other office must petition Markus Vellus ({LAW_PETITION_FEE} DA + enactment cost; requires 20% Dominance).
                  </p>
                  {petitionableLaws.length === 0 ? (
                    <p className="mt-2 text-[11px] text-[#7CE0C9]">Every statute is already in force.</p>
                  ) : (
                    <>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <select
                          value={selectedPetitionLaw?.id ?? ''}
                          onChange={(e) => setPetitionLawId(e.target.value)}
                          className="min-w-0 flex-1 md:flex-none md:min-w-[22rem] px-2.5 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0]"
                          aria-label="Statute to petition"
                        >
                          {petitionableLaws.map((law) => (
                            <option key={law.id} value={law.id}>
                              {law.clauseCode} · {law.title} ({getEffectiveLawCost(law.dinariiCost, campaign)} DA)
                              {isConstitutionalStatute(law) ? ' · CONSTITUTIONAL — BFT QUORUM' : ''}
                            </option>
                          ))}
                        </select>
                        {petitionAffordable && petitionDominanceMet && (
                          <button
                            type="button"
                            disabled={petitionVetoStanding && !canOverridePetitionVeto}
                            onClick={() => {
                              if (!selectedPetitionLaw) return;
                              const res = onPetitionLaw(
                                selectedPetitionLaw.id,
                                canOverridePetitionVeto ? true : undefined
                              );
                              setPetitionFeedback({ ok: res.ok, text: res.message });
                            }}
                            className={`px-3 py-1.5 rounded border border-[#D4A44A] font-display text-xs uppercase tracking-wider font-bold transition-colors disabled:bg-[#231F26] disabled:text-[#786E62] disabled:border-[#3B322B] disabled:cursor-not-allowed ${
                              petitionVetoStanding && canOverridePetitionVeto
                                ? 'bg-[#2B2113] hover:bg-[#3A2E1D] text-[#F5DBA0]'
                                : 'bg-[#8C262E] hover:bg-[#A82E38] text-[#FFF6E5]'
                            }`}
                          >
                            {petitionVetoStanding
                              ? canOverridePetitionVeto
                                ? `Override Intercessio (${INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dom, +${INTERCESSIO_OVERRIDE_TYRANNY} Tyr) & Petition (${LAW_PETITION_FEE} DA)`
                                : 'Vetoed by Intercessio — Only an Imperator May Override'
                              : petitionConstitutional
                                ? `Petition Markus Vellus (${LAW_PETITION_FEE} DA · BFT Quorum)`
                                : `Petition Markus Vellus (${LAW_PETITION_FEE} DA)`}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onOpenCouncilLaws}
                          className="px-3 py-1.5 rounded border border-[#4A3E33] bg-[#1A1620] hover:border-[#D4A44A] text-xs font-display uppercase tracking-wider text-[#EAE1D0]"
                        >
                          Open Council · Laws
                        </button>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[10px] font-mono-num">
                        <span className={petitionAffordable ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                          Fee + statute: {petitionTotalCost} DA (you have {campaign.dinarii})
                        </span>
                        <span className={petitionDominanceMet ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                          Dominance {campaign.dominance}% / 20% required
                        </span>
                      </div>
                      {petitionConstitutional && selectedPetitionLaw && (
                        <div className="mt-2 rounded border border-[#7A613F] bg-[#1E1813] px-2.5 py-2 space-y-1">
                          <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#D4A44A]">
                            Constitutional statute · BFT quorum required
                          </div>
                          <p className="text-[10px] text-[#A39887] leading-snug">
                            {selectedPetitionLaw.clauseCode} is an emergency statute: the Collegium must ratify it by
                            BFT quorum (<span className="font-mono-num">emergency_law_ratify</span>) before it is
                            enacted; a shortfall enacts nothing. While Opposition is 55 or higher the Tribunus Plebis
                            may also veto it once per cycle (intercessio) — only an Imperator with enough Dominance may
                            override.
                          </p>
                          {petitionVetoStanding && (
                            <p className="text-[10px] text-[#F08E8E] leading-snug">
                              Intercessio: the Tribune has vetoed this statute for Cycle {campaign.cycle}.
                              {canOverridePetitionVeto
                                ? ` Override for ${INTERCESSIO_OVERRIDE_DOMINANCE_COST} Dominance and +${INTERCESSIO_OVERRIDE_TYRANNY} Tyranny.`
                                : ' The veto stands for this cycle — an Imperator may override it; otherwise wait for a calmer cycle.'}
                            </p>
                          )}
                        </div>
                      )}
                      {petitionFeedback && (
                        <p className={`mt-2 text-[11px] ${petitionFeedback.ok ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}`}>
                          {petitionFeedback.text}
                        </p>
                      )}
                    </>
                  )}
                </>
              )}
              </div>
            </details>
          )}

          {/* Imperial Torturer — Graded Act (only when holding Torturer / Executioner / Imperator) */}
          {(campaign.currentOfficeId === 'torturer' || campaign.currentOfficeId === 'executioner' || campaign.currentOfficeId === 'imperator') && (
            <section className="gothic-panel rounded-lg p-4 space-y-2 border-[#732B2B]">
              <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
                <InterrogationEmblem className="w-4 h-4" /> Imperial Torturer — Graded Act
              </h3>
              <textarea
                value={tortureActText}
                onChange={(e) => setTortureActText(e.target.value)}
                placeholder="Describe the torture or execution…"
                rows={2}
                className="w-full px-3 py-2 rounded bg-[#0F0D13] border border-[#3B322B] text-xs text-[#EAE1D0]"
              />
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={tortureTargetNation}
                  onChange={(e) => setTortureTargetNation(e.target.value)}
                  className="px-2.5 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0]"
                >
                  {campaign.nations.map((n) => (
                    <option key={n.id} value={n.id}>{n.name}</option>
                  ))}
                </select>
                {tortureActText.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => { onPerformTortureAct(tortureActText.trim(), tortureTargetNation); setTortureActText(''); }}
                    className="px-3 py-1.5 rounded bg-[#8C3B3B] text-[#F5E9D8] font-display font-bold text-xs uppercase hover:bg-[#B83232]"
                  >
                    Perform &amp; Grade the Act
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInteractionNotice(onRequestNewIdentity().message)}
                  className="px-2.5 py-1.5 rounded border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0] text-[10px] font-display uppercase"
                >
                  New Identity from Markus (300 DA)
                </button>
              </div>
              {campaign.newIdentity && (
                <div className="text-[11px] text-[#C6BAA6] italic leading-relaxed border-t border-[#342C26] pt-2">
                  <span className="text-[#F5DBA0] not-italic">Current identity:</span> {campaign.newIdentity.name} — {campaign.newIdentity.persona}
                </div>
              )}
            </section>
          )}

          {/* Wunderwaffen (Imperator or Mandate) */}
          {canPerformStageGatedAction(campaign, 'develop_wonder_weapon', 'wunderwaffen').allowed && (
            <WunderwaffenPanel campaign={campaign} onDevelop={onDevelopWonderWeapon} onDeploy={onDeployWonderWeapon} />
          )}

          {/* Faith of Atlantis (Hegemon when actionable) */}
          {canActOnFaith && canAccessStageFeature(campaign, 'faith') && (
            <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#D4A44A]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0] flex items-center gap-1.5">
                  <LineageEmblem className="w-4 h-4" /> Faith of Atlantis
                </h3>
                <span className="font-mono-num text-[11px] text-[#C89B54]">
                  {faithTier(campaign.faithLevel)} · {campaign.faithLevel}/100
                  {campaign.imperatorGod && <span className="text-[#7CE0C9]"> · Imperator Deus</span>}
                </span>
              </div>
              <div className="w-full h-2 bg-[#0F0D12] rounded overflow-hidden">
                <div className="h-full bg-[#D4A44A]" style={{ width: `${campaign.faithLevel}%` }} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {!campaign.religionDeclared && campaign.dominance >= 85 && (
                  <button type="button" onClick={onDeclareAtlantisReligion} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">
                    Declare Atlantis a Religion
                  </button>
                )}
                {campaign.religionDeclared && !campaign.imperatorGod && campaign.currentOfficeId === 'imperator' && (
                  <button type="button" onClick={onDeclareImperatorGod} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#7CE0C9] bg-[#132622] text-[#7CE0C9]">
                    Declare the Imperator a God
                  </button>
                )}
                {campaign.religionDeclared && campaign.imperatorGod && campaign.currentOfficeId === 'imperator' && !campaign.apotheosis?.divusProclaimed && (
                  <button type="button" onClick={onProclaimDivus} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#E4B860] bg-[#2D2415] text-[#F5DBA0] shadow-[0_0_8px_rgba(228,184,96,0.5)]">
                    Proclaim the Imperator Divus
                  </button>
                )}
              </div>
              {(() => {
                if (!campaign.religionDeclared || !campaign.imperatorGod || campaign.apotheosis?.divusProclaimed) {
                  return null;
                }
                const heldNations = campaign.nations.filter(
                  (n) => n.stance === 'allied' || n.stance === 'subjugated'
                ).length;
                const aether = campaign.resources.aetherCores ?? 0;
                const gates = [
                  {
                    label: 'Imperator office held',
                    met: campaign.currentOfficeId === 'imperator',
                  },
                  { label: `Faith ${campaign.faithLevel}/${DIVUS_FAITH_FLOOR}`, met: campaign.faithLevel >= DIVUS_FAITH_FLOOR },
                  {
                    label: `Nations ${heldNations}/${campaign.nations.length} allied or subjugated`,
                    met: heldNations === campaign.nations.length,
                  },
                  { label: `${DIVUS_COST_DA} DA (have ${campaign.dinarii})`, met: campaign.dinarii >= DIVUS_COST_DA },
                  { label: `${DIVUS_COST_AETHER} Aether (have ${aether})`, met: aether >= DIVUS_COST_AETHER },
                ];
                return (
                  <div className="rounded border border-[#3B322B] bg-[#110E15] p-2.5">
                    <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54] mb-1">
                      Divus Apotheosis — Gates
                    </div>
                    <ul className="space-y-0.5 text-[10px] font-mono-num">
                      {gates.map((gate) => (
                        <li key={gate.label} className={gate.met ? 'text-[#7CE0C9]' : 'text-[#F0D7A8]'}>
                          {gate.met ? 'Sealed' : 'Open'} — {gate.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
              <p className="text-[10px] text-[#8B7B63]">
                The public Throne ascends to Divus upon the altar while Markus Vellus retains the Shadow Chancery and world ledger behind the veil (§2.10).
              </p>
            </section>
          )}
        </div>
        );
      })()}

      {/* TAB 3: CULTURAE & LIVING IMPERIUM LORE (EXPLAINED UPON REQUEST + PLAYER DEEDS) */}
      {subTab === 'culturae' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {campaign.culturaeEntries.map((entry) => {
              const active = selectedCulturae?.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    setSelectedCulturaeId(entry.id);
                    setLoreAiAnswer(null);
                    setLoreError(null);
                  }}
                  className={`w-full text-left rounded-lg border p-3 transition-colors ${
                    active
                      ? 'bg-[#241D15] border-[#D4A44A]'
                      : entry.playerAuthored
                        ? 'bg-[#191521] border-[#5E4A30] hover:border-[#D4A44A]'
                        : 'bg-[#141118] border-[#322A25] hover:border-[#6B573C]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num">
                    <span className={entry.playerAuthored ? 'text-[#7CE0C9]' : 'text-[#D4A44A]'}>
                      {entry.playerAuthored ? `PLAYER DEED · CYC ${entry.cycleRecorded}` : entry.category.toUpperCase()}
                    </span>
                    <span className="text-[#A39887]">{entry.clauseRef}</span>
                  </div>
                  <div className="font-display text-sm font-bold text-[#F5DBA0] mt-1">{entry.title}</div>
                  <p className="text-[11px] text-[#C6BAA6] mt-1 line-clamp-2">{entry.summary}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7 space-y-3">
            {selectedCulturae && (
              <article className="gothic-panel rounded-lg p-5 space-y-3">
                <div className="border-b border-[#342C26] pb-3">
                  <p className="text-[11px] font-mono-num uppercase tracking-wider text-[#D4A44A]">
                    {selectedCulturae.latinSubtitle} · Encountered in {selectedCulturae.encounteredIn}
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#F5DBA0] mt-1">
                    {selectedCulturae.title}
                  </h3>
                </div>

                <p className="text-sm text-[#EAE1D0] leading-relaxed">{selectedCulturae.fullLoreExplanation}</p>

                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={loreLoading}
                    onClick={() =>
                      handleRequestLoreExplanation(
                        selectedCulturae.title,
                        selectedCulturae.fullLoreExplanation
                      )
                    }
                    className="px-3.5 py-2 rounded bg-[#183832] hover:bg-[#1E4740] border border-[#3DA68F] text-[#A8F2E2] font-display text-xs uppercase tracking-wider disabled:opacity-50"
                  >
                    {loreLoading ? 'Consulting Archivist...' : 'Explain Lore in Depth (AI Archivist)'}
                  </button>
                </div>

                {loreError && <p className="text-xs text-[#F08E8E]">{loreError}</p>}

                {loreAiAnswer && (
                  <div className="rounded border border-[#3DA68F] bg-[#10201D] p-3.5 text-xs text-[#DCF5EE] leading-relaxed">
                    <div className="font-display text-[11px] uppercase tracking-wider text-[#7CE0C9] mb-1">
                      Concilium Culturae Scholarly Exposition
                    </div>
                    {loreAiAnswer}
                  </div>
                )}
              </article>
            )}

            <ArtPlateStrip
              label="Concilium Culturae · Basilica Acoustics, the Vice District & the Language Forge"
              plates={['loreMusicHallAcoustics', 'loreTavernViceDomus', 'loreLanguageForge']}
              columns={3}
            />

            {/* Ask Any Lore Question Upon Request */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleRequestLoreExplanation(customLoreQuery);
              }}
              className="gothic-panel rounded-lg p-4 space-y-2.5"
            >
              <label className="block font-display text-xs uppercase tracking-wider text-[#D4A44A]">
                Request Explanation on Any Imperium Lore, Law, or Culturae Myth
                <div className="flex gap-2 mt-2">
                  <input
                    type="text"
                    value={customLoreQuery}
                    onChange={(e) => setCustomLoreQuery(e.target.value)}
                    placeholder="e.g., Explain §0.12 Veiled Subjection, The Silicon Tear, or Markus Vellus..."
                    className="flex-1 rounded bg-[#0F0D13] border border-[#3B322B] px-3 py-2 text-xs text-[#EAE1D0] font-sans"
                  />
                  <button
                    type="submit"
                    disabled={loreLoading || !customLoreQuery.trim()}
                    className="px-4 py-2 rounded bg-[#2A2218] hover:bg-[#3A2E1D] border border-[#D4A44A] text-[#F5DBA0] font-display text-xs uppercase tracking-wider disabled:opacity-50"
                  >
                    Explain Lore
                  </button>
                </div>
              </label>
            </form>
          </div>
        </div>
      )}

      {/* TAB: HOUSE, MARRIAGE & IMPERIAL LINEAGE */}
      {subTab === 'lineage' && (() => {
        const spouseAgent = campaign.dynasty.spouseAgentId
          ? campaign.autonomousAgents.find((a) => a.id === campaign.dynasty.spouseAgentId)
          : undefined;
        const spouseGender = spouseAgent?.gender ?? 'female';
        const spousePortrait = getCharacterPortrait('spouse', { gender: spouseGender });
        const canZersetzSpouseRival =
          campaign.rivalFactions.length > 0 &&
          canPerformStageGatedAction(campaign, 'zersetzung', 'zersetzung').allowed;

        return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-12">
            <HouseholdHubPanel campaign={campaign} onUpdate={onReplaceCampaign} />
          </div>

          {domusTabs.length > 1 && (
            <div
              role="tablist"
              aria-label="Domus Sections"
              className="lg:col-span-12 flex flex-wrap items-center gap-2 border-b border-[#342C26] pb-2"
            >
              {domusTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  data-testid={`domus-subtab-${tab.id}`}
                  aria-selected={domusTab === tab.id}
                  onClick={() => setDomusTab(tab.id)}
                  className={`px-3 py-1.5 rounded border text-xs font-display uppercase tracking-wider transition-colors flex items-center gap-1.5 ${
                    domusTab === tab.id
                      ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                      : 'bg-[#131117] border-[#342C26] text-[#A39887] hover:border-[#6B573C] hover:text-[#EAE1D0]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#2B1517] border border-[#8C3B3B] font-mono-num text-[9px] text-[#F08E8E]">
                      {tab.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}

          {/* Live household drama surfaces at the top of House & Heirs */}
          {domusTab === 'family' && campaign.childMisbehavior && (
            <div className="lg:col-span-12">
              <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#732B2B]">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
                  <AccusationEmblem className="w-4 h-4" /> Child Misbehavior — {campaign.childMisbehavior.childName}
                </h3>
                <p className="text-[12px] text-[#C6BAA6] leading-relaxed">
                  {campaign.childMisbehavior.childName} has {campaign.childMisbehavior.offense} (severity {campaign.childMisbehavior.severity} · {campaign.childMisbehavior.clauseRef}).
                </p>
                {campaign.currentOfficeId === 'imperator' ? (
                  <>
                    <p className="text-[11px] font-mono-num text-[#A39887]">
                      You hold the Public Throne of Imperator — the household sentence is yours to issue within Markus Vellus’s Shadow Chancery (§2.10).
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => onDecreeChildPunishment('forgive')} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Forgive</button>
                      <button type="button" onClick={() => onDecreeChildPunishment('discipline')} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#4A3E33] bg-[#121016] text-[#EAE1D0]">Discipline Privately</button>
                      <button type="button" onClick={() => onDecreeChildPunishment('tutor')} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Tutor &amp; Correct</button>
                      <button type="button" onClick={() => onDecreeChildPunishment('punish')} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Punish Publicly</button>
                    </div>
                  </>
                ) : !campaign.imperialMandate ? (
                  <button
                    type="button"
                    onClick={onImperatorDictatesPunishment}
                    className="px-3 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860]"
                  >
                    The Imperator Dictates Punishment
                  </button>
                ) : (
                  <>
                    <div className="rounded border border-[#8C3B3B] bg-[#1F1215] p-3">
                      <div className="font-display text-xs text-[#F5DBA0] uppercase">Imperator&apos;s Mandate</div>
                      <p className="text-[12px] text-[#F08E8E] mt-1">{campaign.imperialMandate.description}</p>
                      <div className="text-[10px] font-mono-num text-[#A39887] mt-1">{campaign.imperialMandate.clauseRef}</div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => onBargainWithImperator('reason')} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Reason</button>
                      <button type="button" onClick={() => onBargainWithImperator('plead')} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Plead</button>
                      <button type="button" onClick={() => onBargainWithImperator('bribe')} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">Bribe (30 DA)</button>
                      <button type="button" onClick={() => onObeyImperialMandate(false)} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#4A3E33] bg-[#121016] text-[#EAE1D0]">Obey As Ordered</button>
                      <button type="button" onClick={() => onObeyImperialMandate(true)} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Obey Harsher</button>
                    </div>
                  </>
                )}
              </section>
            </div>
          )}

          {domusTab === 'family' && campaign.dynasty.activeArgument && (
            <div className="lg:col-span-12">
              <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#8C3B3B] bg-[#1F1215]">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-display font-bold text-[#F5DBA0]">
                    {campaign.dynasty.activeArgument.speakerName} ({campaign.dynasty.activeArgument.speakerRelation}) — {campaign.dynasty.activeArgument.headline}
                  </span>
                  <span className="font-mono-num text-[11px] text-[#F08E8E]">
                    Topic: {campaign.dynasty.activeArgument.topic}
                  </span>
                </div>
                <p className="text-xs italic text-[#EAE1D0] leading-relaxed">
                  {campaign.dynasty.activeArgument.dialogue}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {campaign.dynasty.activeArgument.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        const res = onResolveFamilyArgument(ch.id);
                        setInteractionNotice(res.message);
                      }}
                      className="p-2.5 rounded border border-[#4A3E33] bg-[#141118] hover:border-[#D4A44A] text-left text-xs transition-colors"
                    >
                      <div className="font-display font-bold text-[#F5DBA0]">{ch.label}</div>
                      <div className="text-[10px] font-mono-num text-[#C6BAA6] mt-1">{ch.effectHint}</div>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-[#342C26]">
                  <input
                    type="text"
                    value={familyChat}
                    onChange={(e) => setFamilyChat(e.target.value)}
                    placeholder="Answer in your own words — your Intellect & Charisma decide the outcome…"
                    className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0] focus:outline-none focus:border-[#D4A44A]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const res = onResolveFamilyArgumentByChat(familyChat);
                      setInteractionNotice(res.message);
                      setFamilyChat('');
                    }}
                    className="px-3 py-1.5 bg-[#8E2525] text-[#FAF2E4] font-display text-[11px] uppercase rounded hover:bg-[#A82E2E] whitespace-nowrap shrink-0"
                  >
                    Address Directly
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* Left 5 Cols: House & Matrimonium Status + Welcome Heir (only when married) */}
          <div className={domusTab === 'family' ? 'lg:col-span-5 space-y-4' : 'hidden'}>
            <div className="gothic-panel rounded-lg overflow-hidden">
              <img
                src={ASSET_PATHS.loreForum}
                alt="Patrician Domus: Spouse, Children & Hound"
                className="w-full h-40 object-cover border-b border-[#342C26]"
              />
              <div className="px-3.5 py-2 text-[11px] text-[#C6BAA6] flex items-center justify-between">
                <span>Domus {campaign.dynasty.houseName} Peristyle Courtyard</span>
                <span className="font-mono-num text-[#D4A44A]">Spouse, Heirs &amp; Beasts</span>
              </div>
            </div>

            <ArtPlateStrip
              label="Domus Imperii · Courtship & the Bloodline Ledger"
              plates={['loreCourtship', 'loreBreedingLedger']}
              columns={2}
            />

            <section className="gothic-panel rounded-lg p-4 space-y-3">
              <div className="border-b border-[#342C26] pb-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono-num uppercase tracking-wider text-[#A39887]">
                    Domus Imperii · Generation {campaign.dynasty.generation}
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#F5DBA0]">
                    {campaign.dynasty.houseName}
                  </h3>
                </div>
                <span className="font-mono-num text-xs text-[#7CE0C9]">
                  {campaign.dynasty.heirs.length} Heir{campaign.dynasty.heirs.length === 1 ? '' : 's'}
                </span>
              </div>

              {campaign.dynasty.spouseName ? (
                <div
                  data-testid="domus-spouse-card"
                  className="rounded border border-[#6E5631] bg-[#1F1A14] p-3.5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <img
                        src={spousePortrait}
                        alt={campaign.dynasty.spouseName}
                        className="w-16 h-20 rounded object-cover border border-[#D4A44A]/80 shrink-0"
                      />
                      <CharacterStage3D
                        characterId="spouse"
                        archetype="spouse"
                        gender={spouseGender}
                        mood={campaign.spouseState?.mood}
                        width={80}
                        height={100}
                        fallbackImageSrc={spousePortrait}
                        label={`${campaign.dynasty.spouseName} 3D`}
                        className="shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#A39887]">
                          Bound Consort ({spouseGender === 'male' ? '♂ Patrician' : '♀ Matrona'})
                        </div>
                        <div className="font-display text-sm font-bold text-[#F5DBA0] truncate">
                          {campaign.dynasty.spouseName}
                        </div>
                        <div className="text-[11px] font-mono-num text-[#C6BAA6]">
                          Wed in Cycle {campaign.dynasty.marriedCycle}
                        </div>
                        {(campaign.spouseState?.persona || campaign.spouseState?.history) && (
                          <div className="text-[11px] text-[#C6BAA6] italic leading-relaxed mt-1">
                            {campaign.spouseState?.persona && <span>{campaign.spouseState.persona} </span>}
                            {campaign.spouseState?.history && <span className="not-italic text-[#A39887]">{campaign.spouseState.history}</span>}
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onDissolveMarriage();
                        setInteractionNotice(res.message);
                      }}
                      className="px-2.5 py-1 rounded border border-[#6E2D34] bg-[#241317] text-[11px] text-[#F08E8E] hover:border-[#F08E8E] shrink-0"
                    >
                      Divortium
                    </button>
                  </div>

                  {spouseAgent?.stats && (
                    <div className="text-[10px] text-[#A39887] font-mono-num border-t border-[#342C26] pt-2">
                      MGT {spouseAgent.stats.might} · AGI {spouseAgent.stats.agility} · INT {spouseAgent.stats.intellect} · CHA {spouseAgent.stats.charisma} · CUN {spouseAgent.stats.cunning} · RES {spouseAgent.stats.resilience} · LCK {spouseAgent.stats.luck ?? 6}
                    </div>
                  )}

                  {campaign.spouseState && (
                    <div className="space-y-2 text-xs border-t border-[#342C26] pt-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#C89B54] uppercase tracking-wider">Temperament: {campaign.spouseState.mood}</span>
                        <span className="font-mono-num text-[#F08E8E]">Grievance {campaign.spouseState.grievance}/100</span>
                      </div>
                      {campaign.dynasty.heirs.length > 0 && (
                        <div className="flex items-center justify-between gap-2 text-[10px] text-[#A39887]">
                          <span>Children&apos;s devotion</span>
                          <span className="font-mono-num text-[#7CE0C9]">{campaign.spouseState.childrenHappy ?? 50}/100</span>
                        </div>
                      )}
                      {campaign.spouseState.demand && (
                        <p className="text-[#C6BAA6] italic">
                          {campaign.dynasty.spouseName} {campaign.spouseState.demand.label}.
                        </p>
                      )}
                      {campaign.spouseState.abuseHousehold && (
                        <p className="text-[#F08E8E]">The household bears their wrath.</p>
                      )}
                      {campaign.spouseState.substanceAbuse && (
                        <p className="text-[#E6C7F5]">They have turned to the narcotic philtres.</p>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {campaign.spouseState.demand && (
                          <>
                            <button
                              type="button"
                              onClick={() => setInteractionNotice(onSatisfySpouse().message)}
                              className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]"
                            >
                              Satisfy Demand
                            </button>
                            <button
                              type="button"
                              onClick={() => setInteractionNotice(onDefySpouse().message)}
                              className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]"
                            >
                              Refuse
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onComplimentSpouse().message)}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]"
                        >
                          Compliment
                        </button>
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onGiveSpouseGift().message)}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]"
                        >
                          Gift
                        </button>
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onBribeSpouse().message)}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]"
                        >
                          Bribe
                        </button>
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onHelpSpouseCareer().message)}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]"
                        >
                          Aid Career
                        </button>
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onBribeSpouseSupervisor().message)}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]"
                        >
                          Bribe Supervisor
                        </button>
                        <button
                          type="button"
                          onClick={openDisciplineWager}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]"
                        >
                          Discipline
                        </button>
                        {campaign.slaves.some((s) => s.health > 0) && (
                          <button
                            type="button"
                            onClick={openAdulteryWager}
                            className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]"
                          >
                            Adultery
                          </button>
                        )}
                        {canZersetzSpouseRival && (
                          <button
                            type="button"
                            onClick={() => setInteractionNotice(onZersetzSpouseRival().message)}
                            className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]"
                          >
                            Zersetz Rival
                          </button>
                        )}
                      </div>
                      {(campaign.spouseState.substanceAbuse || campaign.spouseState.grievance >= 95) && !campaign.spouseState.committedToAsylum && (
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onCommitSpouseToAsylum().message)}
                          className="w-full px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]"
                        >
                          Commit to the Asylum
                        </button>
                      )}
                      {campaign.spouseState.committedToAsylum && canUseOffice(campaign, 'psychiatrist') && (
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onClearSpouseStigma().message)}
                          className="w-full px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]"
                        >
                          Psychiatrist Clears Your Name
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onAskCompanionAboutSpouse}
                        className="w-full px-2 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#121016] text-[#A4AEBF]"
                      >
                        Ask Adviser About {campaign.dynasty.spouseName}
                      </button>
                      {(() => {
                        const report = consultChildren(campaign);
                        return report ? (
                          <p className="text-[#C6BAA6] leading-relaxed">{report.report}</p>
                        ) : null;
                      })()}
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded border border-[#342C26] bg-[#141118] p-3.5 space-y-2">
                  <div className="font-display text-sm text-[#EAE1D0]">No Active Matrimonium</div>
                  <p className="text-xs text-[#A39887] leading-relaxed">
                    Build Affinity to 45+ with any autonomous Citizen or Councillor in the Forum, then seal a Matrimonium pact below or from their dossier.
                  </p>
                  <div className="space-y-1.5 pt-1">
                    {campaign.autonomousAgents
                      .filter((a) => a.relationship.affinity >= 45)
                      .map((candidate) => (
                        <button
                          key={candidate.id}
                          type="button"
                          onClick={() => {
                            const res = onProposeMarriage(candidate.id);
                            setInteractionNotice(res.message);
                          }}
                          className="w-full px-3 py-2 rounded border border-[#6E5631] bg-[#211A13] hover:border-[#D4A44A] text-xs text-left flex items-center justify-between"
                        >
                          <span className="font-display text-[#F5DBA0]">
                            Wed {candidate.name} ({candidate.officeTitle})
                          </span>
                          <span className="font-mono-num text-[#7CE0C9]">Aff {candidate.relationship.affinity}</span>
                        </button>
                      ))}
                    {campaign.autonomousAgents.every((a) => a.relationship.affinity < 45) && (
                      <button
                        type="button"
                        onClick={() => setSubTab('citizens')}
                        className="w-full px-3 py-2 rounded border border-[#3B322B] bg-[#17141C] text-xs text-[#C6BAA6] hover:border-[#D4A44A]"
                      >
                        Return to Citizens to Court a Suitor (Need 45+ Affinity)
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Welcome New Heir Form — strictly hidden until married */}
              {Boolean(campaign.dynasty.spouseAgentId) && (
                <form
                  data-testid="welcome-heir-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const res = onWelcomeHeir(heirNameInput, heirFocus);
                    setInteractionNotice(res.message);
                    if (res.ok) setHeirNameInput('');
                  }}
                  className="pt-3 border-t border-[#342C26] space-y-2.5"
                >
                  <h4 className="font-display text-xs uppercase tracking-wider text-[#D4A44A]">
                    Register Imperial Heir (50 DA Endowment)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      aria-label="Heir Name"
                      value={heirNameInput}
                      onChange={(e) => setHeirNameInput(e.target.value)}
                      placeholder="e.g. Cassia Corvus"
                      className="px-3 py-2 rounded bg-[#0F0D13] border border-[#3B322B] text-xs text-[#EAE1D0]"
                    />
                    <select
                      aria-label="Heir Doctrinal Focus"
                      value={heirFocus}
                      onChange={(e) => setHeirFocus(e.target.value as HeirDoctrineFocus)}
                      className="px-2.5 py-2 rounded bg-[#0F0D13] border border-[#3B322B] text-xs text-[#EAE1D0]"
                    >
                      <option value="Jurisprudence">Focus: Jurisprudence (+INT/CHA)</option>
                      <option value="Martial">Focus: Martial (+MGT/RES)</option>
                      <option value="Intrigue">Focus: Intrigue (+CUN/AGI)</option>
                      <option value="Commerce">Focus: Commerce (+CHA/INT)</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-[#A39887]">Suggest:</span>
                    {suggestNextHeirNames(campaign, 3).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setHeirNameInput(n)}
                        className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3B322B] bg-[#121016] text-[#C6BAA6] hover:border-[#D4A44A]"
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  {/* Wave 118 — the son's live mind at birth: the same roll welcomeHeir will make. */}
                  {(() => {
                    const preview = previewSonMind(campaign, heirFocus);
                    const shortfall = Math.max(0, JUNGEN_POTENTIAL - preview.mind);
                    const tutorable = heirFocus === 'Intrigue' || heirFocus === 'Jurisprudence';
                    const tutorVerb =
                      heirFocus === 'Martial' ? 'might' : heirFocus === 'Commerce' ? 'charisma' : heirFocus === 'Intrigue' ? 'cunning' : 'intellect';
                    return (
                      <div
                        data-testid="jungen-birth-bar"
                        data-mind={preview.mind}
                        data-intellect={preview.intellect}
                        data-cunning={preview.cunning}
                        data-eligible={preview.eligible ? 'true' : 'false'}
                        data-next-gender={preview.nextIsDaughter ? 'daughter' : 'son'}
                        className="rounded border border-[#8C7A4B] bg-[#1E1A12] p-2.5 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-display text-[10px] uppercase tracking-wider text-[#F5DBA0]">
                            Concilium Umbrae — the next son&apos;s mind at birth
                          </span>
                          <span className="font-mono-num text-[11px] text-[#F5DBA0]">
                            Intellect {preview.intellect} + Cunning {preview.cunning} = {preview.mind} / {JUNGEN_POTENTIAL}
                          </span>
                        </div>
                        <div
                          role="img"
                          aria-label={`Son's mind ${preview.mind} of ${JUNGEN_POTENTIAL}`}
                          className="relative h-2 w-full rounded bg-[#0F0D13] border border-[#3B322B] overflow-hidden"
                        >
                          <div
                            className={`h-full ${preview.eligible ? 'bg-[#D4A44A]' : 'bg-[#8C7A4B]'}`}
                            style={{ width: `${Math.min(100, (preview.mind / 24) * 100)}%` }}
                          />
                          <span
                            aria-hidden="true"
                            className="absolute top-0 bottom-0 w-px bg-[#F5DBA0]"
                            style={{ left: `${(JUNGEN_POTENTIAL / 24) * 100}%` }}
                          />
                        </div>
                        <p className="text-[10px] leading-relaxed text-[#C6BAA6]">
                          {preview.eligible
                            ? `Under ${heirFocus} the next son clears the Jungen standard of ${JUNGEN_POTENTIAL}. ${tutorable ? `Tutoring can still raise his ${tutorVerb} and mind further.` : `Tutoring raises ${tutorVerb}, not his mind.`}`
                            : tutorable
                              ? `${shortfall} short of the Jungen standard of ${JUNGEN_POTENTIAL}. Tutoring raises his ${tutorVerb} by +1 per tier (up to three tiers): ${shortfall <= 3 ? `enough to reach ${JUNGEN_POTENTIAL} before he is offered to the Concilium.` : `at most ${preview.mind + 3} — still short.`}`
                              : `${shortfall} short of the Jungen standard of ${JUNGEN_POTENTIAL}. Tutoring a ${heirFocus} son raises ${tutorVerb}, not his mind.`}
                        </p>
                        <p className="text-[10px] leading-relaxed text-[#A39887]">
                          {preview.nextIsDaughter
                            ? `The next child is a daughter — the Jungen take sons only. The bar is the next son's roll under this Focus, after her.`
                            : 'The next child is a son. This is the exact roll he will receive under this Focus.'}
                        </p>
                      </div>
                    );
                  })()}
                  <button
                    type="submit"
                    disabled={!heirNameInput.trim() || campaign.dinarii < 50}
                    className="w-full py-2 px-3 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860] disabled:bg-[#231F26] disabled:text-[#786E62] transition-colors"
                  >
                    Welcome Heir Into {campaign.dynasty.houseName}
                  </button>
                </form>
              )}
            </section>
          </div>

          {/* Right 7 Cols: Living Heirs (2D + 3D), Family Chat & Debates */}
          <div className={domusTab === 'family' ? 'lg:col-span-7 space-y-4' : 'hidden'}>
            <section className="gothic-panel rounded-lg p-4 space-y-3">
              <div className="border-b border-[#342C26] pb-2 flex items-center justify-between">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
                  Living Heirs &amp; Generational Succession
                </h3>
                <span className="font-mono-num text-xs text-[#A39887]">
                  Heirs inherit traits, stats &amp; imperial holdings
                </span>
              </div>

              <FamilyPsychiatristPanel
                campaign={campaign}
                onHire={(quality) => onHireFamilyPsychiatrist?.(quality)}
                onDismiss={() => onDismissFamilyPsychiatrist?.()}
                onIntervene={(targetId) =>
                  onFamilyIntervention?.(targetId) ?? {
                    ok: false,
                    message: 'The family psychiatrist is not available.',
                  }
                }
              />

              {campaign.dynasty.heirs.length === 0 ? (
                <p className="text-xs text-[#A39887] italic py-2">
                  No heirs inscribed yet. Seal a Matrimonium pact and register an heir to perpetuate {campaign.dynasty.houseName}.
                </p>
              ) : (
                <div className="space-y-3">
                  {campaign.dynasty.heirs.map((heir) => {
                    const heirPortrait = getCharacterPortrait('heir', {
                      gender: heir.gender,
                      doctrineFocus: heir.doctrineFocus,
                      madchen: heir.madchen?.enrolled,
                    });
                    const heirFit = isHeirFit(heir, campaign.eugenicsPolicy);
                    const madchenCheck = hasMadchenPotential(heir);
                    const jungenCheck = hasJungenPotential(heir);
                    const madchenFocus = heirMadchenFocus(heir);
                    const madchenGrit = heir.stats.might + heir.stats.agility + heir.stats.resilience;
                    const madchenTiersLeft = Math.max(0, 3 - heir.tutoringLevel);
                    const madchenGritAfterTutoring =
                      Math.min(12, heir.stats.might + madchenTiersLeft) + heir.stats.agility + heir.stats.resilience;
                    const jungenMind = heir.stats.intellect + heir.stats.cunning;
                    const jungenTiersLeft = Math.max(0, 3 - heir.tutoringLevel);
                    const jungenTutorStat =
                      heir.doctrineFocus === 'Intrigue' ? 'cunning' : heir.doctrineFocus === 'Jurisprudence' ? 'intellect' : null;
                    const jungenTutoredMind = jungenTutorStat
                      ? Math.min(12, heir.stats[jungenTutorStat] + jungenTiersLeft) +
                        (jungenTutorStat === 'cunning' ? heir.stats.intellect : heir.stats.cunning)
                      : jungenMind;
                    return (
                    <div
                      key={heir.id}
                      data-testid="domus-heir-card"
                      className={`rounded border p-3.5 space-y-2.5 ${
                        heir.isDesignatedHeir
                          ? 'border-[#D4A44A] bg-[#211B13]'
                          : 'border-[#342C26] bg-[#141118]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <img
                            src={heirPortrait}
                            alt={heir.name}
                            className="w-16 h-20 rounded object-cover border border-[#D4A44A]/70 shrink-0"
                          />
                          <CharacterStage3D
                            characterId={heir.id}
                            archetype="heir"
                            gender={heir.gender}
                            doctrineFocus={heir.doctrineFocus}
                            madchenEnrolled={heir.madchen?.enrolled}
                            width={80}
                            height={100}
                            fallbackImageSrc={heirPortrait}
                            label={`${heir.name} 3D`}
                            className="shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-display text-sm font-bold text-[#F5DBA0]">
                              {heir.name}{' '}
                              {heir.isDesignatedHeir && (
                                <span className="font-mono-num text-[11px] text-[#7CE0C9] ml-1.5">
                                  [Heres Designatus]
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#A39887]">
                              Generation {heir.generation} · Focus: {heir.doctrineFocus} · Child of {heir.parentSpouseName} · Age {heir.ageCycles} cycles
                            </div>
                            <div className="text-[10px] text-[#A39887] mt-0.5 font-mono-num">
                              {heir.gender === 'female' ? '♀ Female' : '♂ Male'} · MGT {heir.stats.might} · AGI {heir.stats.agility} · INT {heir.stats.intellect} · CHA {heir.stats.charisma} · CUN {heir.stats.cunning} · RES {heir.stats.resilience} · LCK {heir.stats.luck ?? 6}
                            </div>
                            {(heir.persona || heir.history) && (
                              <div className="text-[11px] text-[#C6BAA6] italic leading-relaxed mt-1.5">
                                {heir.persona && <span>{heir.persona} </span>}
                                {heir.history && <span className="not-italic text-[#A39887]">{heir.history}</span>}
                              </div>
                            )}
                          </div>
                        </div>
                        <span className="font-mono-num text-xs text-[#D4A44A] shrink-0">
                          Tutelage {heir.tutoringLevel}/3
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num" data-testid="heir-trait-standard">
                        <span className="text-[#A39887]">Trait Standard:</span>
                        {isJungenSealed(heir) ? (
                          <span className="font-bold text-[#C6BAA6]" data-testid="heir-trait-sealed">
                            SEALED — Concilium Umbrae
                          </span>
                        ) : (
                          <span className={heirFit ? 'font-bold text-[#7CE0C9]' : 'font-bold text-[#F08E8E]'}>
                            {heirFit ? 'FIT' : 'UNFIT'}
                          </span>
                        )}
                        {!campaign.eugenicsPolicy.active && (
                          <span className="text-[#A39887]">(no standard in force)</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num text-[#C6BAA6]">
                        <span>
                          Inherited Traits: {heir.inheritedTraitIds.map((t) => t.replace(/_/g, ' ')).join(' · ')}
                        </span>
                        <span className="text-[#7CE0C9]">
                          Bonus:{' '}
                          {Object.entries(heir.potentialStats)
                            .map(([k, v]) => `+${v} ${k.slice(0, 3).toUpperCase()}`)
                            .join(' ')}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {heir.tutoringLevel < 3 && (
                          <button
                            type="button"
                            disabled={campaign.dinarii < 75}
                            onClick={() => {
                              const res = onTutorHeir(heir.id);
                              setInteractionNotice(res.message);
                            }}
                            className="px-3 py-1.5 rounded border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] text-xs font-display uppercase tracking-wider hover:bg-[#1B3530] disabled:opacity-45"
                          >
                            Tutor Heir (75 DA)
                          </button>
                        )}
                        {!heir.isDesignatedHeir && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!heirFit) {
                                setStakesPrompt({
                                  title: `Designate an UNFIT Heir · ${heir.name}`,
                                  clause: '§1.2 Trait Standard · Explicit Exception',
                                  lines: [
                                    `${heir.name} fails the Atlantean Trait Standard (${heir.inheritedTraitIds.map((t) => TRAIT_LABELS[t] ?? t).join(' · ') || 'no approved trait'}).`,
                                    'Designating this UNFIT heir as Heres Designatus names them heir to the Imperium by explicit exception to the standard.',
                                  ],
                                  confirmLabel: 'Confirm UNFIT designation',
                                  execute: () => {
                                    onDesignateHeir(heir.id);
                                    setInteractionNotice(`${heir.name} designated as Heres Designatus despite the Trait Standard.`);
                                  },
                                });
                                return;
                              }
                              onDesignateHeir(heir.id);
                              setInteractionNotice(`${heir.name} designated as Heres Designatus.`);
                            }}
                            className="px-3 py-1.5 rounded border border-[#4A3E33] bg-[#18151D] text-[#EAE1D0] text-xs font-display uppercase tracking-wider hover:border-[#D4A44A]"
                          >
                            Designate Heir
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const res = onRequestMissionAlly({ kind: 'child', heirId: heir.id });
                            setInteractionNotice(res.message);
                          }}
                          className="px-3 py-1.5 rounded border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] text-xs font-display uppercase tracking-wider hover:bg-[#1B3530]"
                        >
                          {campaign.activeAllySupport?.id === heir.id ? 'Joined Next Battle' : 'Ask to Join Battle'}
                        </button>
                        {!heir.madchen?.enrolled && madchenCheck.potential && (
                          <button
                            type="button"
                            onClick={() => onEnrollMadchen(heir.id)}
                            className="px-3 py-1.5 rounded border border-[#8C4B7A] bg-[#1E1420] text-[#E6C7F5] text-xs font-display uppercase tracking-wider"
                          >
                            Atlantis Mädchen
                          </button>
                        )}
                        {heir.gender === 'female' && !heir.madchen?.enrolled && !madchenCheck.potential && (
                          <div
                            data-testid={`heir-madchen-reason-${heir.id}`}
                            className="w-full rounded border border-[#5E3E57] bg-[#17111B] px-2.5 py-1.5 text-[10px] leading-relaxed text-[#C9A7D8]"
                          >
                            <span className="font-display uppercase tracking-wider text-[#E6C7F5]">Mädchen — not yet eligible.</span>{' '}
                            {madchenCheck.reason} Might {heir.stats.might} + Agility {heir.stats.agility} + Resilience{' '}
                            {heir.stats.resilience} = grit {madchenGrit} of {MADCHEN_POTENTIAL}.{' '}
                            {heir.doctrineFocus === 'Martial'
                              ? madchenTiersLeft > 0
                                ? `Tutoring her Martial focus adds +1 Might per tier: ${madchenTiersLeft} tier${madchenTiersLeft === 1 ? '' : 's'} left → up to grit ${madchenGritAfterTutoring} (${madchenGritAfterTutoring >= MADCHEN_POTENTIAL ? 'enough to qualify' : 'still short'}).`
                                : `All three tutelage tiers are spent; her grit stands at ${madchenGrit}.`
                              : `Tutoring her ${heir.doctrineFocus} focus raises ${heir.doctrineFocus === 'Intrigue' ? 'cunning' : heir.doctrineFocus === 'Jurisprudence' ? 'intellect' : 'charisma'}, not her grit.`}
                          </div>
                        )}
                        {heir.madchen?.enrolled && (
                          <span className="px-2 py-1 rounded text-[10px] font-mono-num border border-[#8C4B7A] bg-[#1E1420] text-[#E6C7F5]">
                            {heir.madchen.graduated
                              ? 'Atlantis Mädchen · elite'
                              : `Mädchen camp ${heir.madchen.trainingCycles}/${MADCHEN_TRAINING_CYCLES} · bloods ${madchenBloodRiteRecord(heir).completed}/4`}
                          </span>
                        )}
                        {heir.gender === 'male' && !heir.jungen?.enrolled && jungenCheck.potential && onEnrollJungen && (
                          <button
                            type="button"
                            data-testid={`heir-jungen-enrol-${heir.id}`}
                            onClick={() => onEnrollJungen(heir.id)}
                            className="px-3 py-1.5 rounded border border-[#8C7A4B] bg-[#1E1A12] text-[#F5DBA0] text-xs font-display uppercase tracking-wider"
                          >
                            Concilium Umbrae
                          </button>
                        )}
                        {heir.gender === 'male' && !heir.jungen?.enrolled && !jungenCheck.potential && (
                          <div
                            data-testid={`heir-jungen-reason-${heir.id}`}
                            className="w-full rounded border border-[#5E4C2E] bg-[#1A160F] px-2.5 py-1.5 text-[10px] leading-relaxed text-[#D9C79A]"
                          >
                            <span className="font-display uppercase tracking-wider text-[#F5DBA0]">Jungen — not yet eligible.</span>{' '}
                            {jungenCheck.reason} Intellect {heir.stats.intellect} + Cunning {heir.stats.cunning} = mind{' '}
                            {jungenMind} of {JUNGEN_POTENTIAL}.{' '}
                            {jungenTutorStat
                              ? jungenTiersLeft > 0
                                ? `Tutoring his ${heir.doctrineFocus} focus adds +1 ${jungenTutorStat} per tier: ${jungenTiersLeft} tier${jungenTiersLeft === 1 ? '' : 's'} left → mind up to ${jungenTutoredMind} (${jungenTutoredMind >= JUNGEN_POTENTIAL ? 'enough to qualify' : 'still short'}).`
                                : `All three tutelage tiers are spent; his mind stands at ${jungenMind}.`
                              : `Tutoring his ${heir.doctrineFocus} focus raises ${heir.doctrineFocus === 'Martial' ? 'might' : 'charisma'}, not his mind.`}
                          </div>
                        )}
                        {heir.jungen?.enrolled && (
                          <span
                            data-testid={`heir-jungen-badge-${heir.id}`}
                            className="px-2 py-1 rounded text-[10px] font-mono-num border border-[#8C7A4B] bg-[#1E1A12] text-[#F5DBA0]"
                          >
                            {heir.jungen.graduated
                              ? 'Junge · Elite'
                              : `Junge camp ${Math.min(JUNGEN_TRAINING_CYCLES, heir.jungen.trainingCycles)}/${JUNGEN_TRAINING_CYCLES}`}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            onAccuse(heir.id, 'heir', 'treason');
                            setInteractionNotice(`${heir.name} has been accused of Treason (§9.2).`);
                          }}
                          className="px-3 py-1.5 rounded border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] text-xs font-display uppercase tracking-wider hover:border-[#F08E8E]"
                        >
                          Accuse of Treason
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!heirFit) {
                              setStakesPrompt({
                                title: `Pass the Mantle to an UNFIT Heir · ${heir.name}`,
                                clause: '§1.2 Trait Standard · Explicit Exception',
                                lines: [
                                  `${heir.name} fails the Atlantean Trait Standard (${heir.inheritedTraitIds.map((t) => TRAIT_LABELS[t] ?? t).join(' · ') || 'no approved trait'}).`,
                                  'Passing the mantle to this UNFIT heir overrides the standard and crowns them Imperator.',
                                ],
                                confirmLabel: 'Confirm UNFIT ascension',
                                execute: () => {
                                  const res = onAscendAsHeir(heir.id);
                                  setInteractionNotice(res.message);
                                },
                              });
                              return;
                            }
                            const res = onAscendAsHeir(heir.id);
                            setInteractionNotice(res.message);
                          }}
                          className="px-3 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860] ml-auto"
                        >
                          Pass Mantle &amp; Ascend (Gen {heir.generation})
                        </button>
                      </div>
                      {heir.madchen?.enrolled && !heir.madchen.graduated && (
                        <div
                          data-testid={`heir-madchen-focus-${heir.id}`}
                          className="rounded border border-[#5E3E57] bg-[#17111B] p-2.5 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-display text-[10px] uppercase tracking-wider text-[#E6C7F5]">
                              Mädchen discipline — trains on the next camp cycle
                            </span>
                            <span className="font-mono-num text-[10px] text-[#A39887]">
                              {heir.madchen.trainingCycles}/{MADCHEN_TRAINING_CYCLES} cycles · one drill per cycle
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {MADCHEN_DISCIPLINES.map((discipline) => {
                              const def = MADCHEN_DISCIPLINE_DEFS[discipline];
                              const level = madchenDisciplineLevel(heir, discipline);
                              const selected = madchenFocus === discipline;
                              return (
                                <button
                                  key={discipline}
                                  type="button"
                                  data-testid={`heir-madchen-focus-${heir.id}-${discipline}`}
                                  aria-pressed={selected}
                                  title={def.boon}
                                  onClick={() => setMadchenTrainingFocus(heir.id, discipline)}
                                  className={`px-2 py-1 rounded text-[10px] font-display uppercase tracking-wider border transition-colors ${
                                    selected
                                      ? 'border-[#E6C7F5] bg-[#3A2140] text-[#F5E6FF]'
                                      : 'border-[#5E3E57] bg-[#1E1420] text-[#C9A7D8] hover:border-[#E6C7F5]'
                                  }`}
                                >
                                  {def.label} · {level}/{MADCHEN_DISCIPLINE_MAX_LEVEL}
                                </button>
                              );
                            })}
                          </div>
                          <p className="text-[10px] leading-relaxed text-[#C6BAA6]">
                            <strong className="text-[#E6C7F5]">{MADCHEN_DISCIPLINE_DEFS[madchenFocus].label}:</strong>{' '}
                            {MADCHEN_DISCIPLINE_DEFS[madchenFocus].boon}
                            {madchenDisciplineLevel(heir, madchenFocus) >= MADCHEN_DISCIPLINE_MAX_LEVEL
                              ? ' This discipline is capped — the camp will not count another cycle until you choose one with room.'
                              : ` Level ${madchenDisciplineLevel(heir, madchenFocus) + 1} lands on the next cycle.`}
                          </p>
                        </div>
                      )}
                      {canApplyZersetzung && (
                        <details className="pt-1">
                          <summary className="cursor-pointer text-[10px] font-display uppercase tracking-wider text-[#E6C7F5]">
                            Zersetzung — Decompose {heir.name}
                          </summary>
                          <p data-testid={`zersetzung-count-${heir.id}`} className="mt-1.5 text-[10px] leading-relaxed text-[#C6BAA6]">
                            {zersetzungStrikeCountLine(campaign, heir.id, 'heir')}
                          </p>
                          {zersetzungSpeculatorEdgeLine(campaign.currentOfficeId, 'heir') && (
                            <p data-testid={`zersetzung-edge-${heir.id}`} className="text-[10px] leading-relaxed text-[#E6C7F5]">
                              {zersetzungSpeculatorEdgeLine(campaign.currentOfficeId, 'heir')}
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {ZERSETZUNG_TECHNIQUES.map((tech) => (
                              <button
                                key={tech.id}
                                type="button"
                                title={`${tech.description} (${tech.costDinarii} DA)`}
                                onClick={() => onApplyZersetzung(heir.id, 'heir', tech.id)}
                                className="px-2 py-1 text-[10px] font-display uppercase bg-[#1D1624] text-[#E6C7F5] hover:bg-[#2A1F35]"
                              >
                                {tech.name}
                              </button>
                            ))}
                          </div>
                        </details>
                      )}
                      <div className="flex flex-wrap gap-1.5 mt-1.5" data-testid={`heir-interactions-${heir.id}`}>
                        {([
                          { id: 'compliment' as const, label: 'Praise', cost: 0 },
                          { id: 'bribe' as const, label: 'Bribe', cost: HEIR_BRIBE_COST },
                          { id: 'gift' as const, label: 'Gift', cost: HEIR_GIFT_COST },
                        ]).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`heir-${opt.id}-${heir.id}`}
                            disabled={opt.cost > campaign.dinarii}
                            title={
                              opt.cost > campaign.dinarii
                                ? `${opt.label} ${heir.name} — needs ${opt.cost} DA`
                                : `${opt.label} ${heir.name} (${opt.cost > 0 ? `${opt.cost} DA · ` : ''}affinity + mood)`
                            }
                            onClick={() => onHeirInteract?.(heir.id, opt.id)}
                            className="px-2 py-1 text-[10px] font-display uppercase bg-[#1D1624] text-[#E6C7F5] hover:bg-[#2A1F35] disabled:opacity-40"
                          >
                            {opt.label}
                            {opt.cost > 0 ? ` · ${opt.cost} DA` : ''}
                          </button>
                        ))}
                      </div>
                      <div className="text-[11px] font-mono-num text-[#A39887] pt-1 border-t border-[#2E2722]">
                        Free Will Mood: <strong className="text-[#EAE1D0]">{heir.autonomyMood}</strong> · Stance:{' '}
                        <strong className="text-[#C89B54]">{heir.politicalStance}</strong> · Affinity:{' '}
                        <strong className="text-[#7CE0C9]">{heir.affinity}</strong>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </section>

            <MadchenOperationsPanel
              campaign={campaign}
              onExecute={onExecuteMadchenOperation}
              onEnterBloodRite={onEnterMadchenBloodRite}
              onRollBloodlust={onRollMadchenBloodlust}
              onExecuteExecution={onExecuteMadchenExecution}
              madchenTrainingFocus={madchenTrainingFocusMap}
              onSetMadchenTrainingFocus={setMadchenTrainingFocus}
            />

            {onMadchenStrike && (
              <SchoolStrikePanel school="madchen" campaign={campaign} onStrike={onMadchenStrike} />
            )}

            <JungenOperationsPanel
              campaign={campaign}
              onEnrollJungen={onEnrollJungen}
              onTreatJungen={onTreatJungen}
              onRollJungeDarkness={onRollJungeDarkness}
              onJungeStrike={onJungeStrike}
              onPerformJungenRite={onPerformJungenRite}
              onAddJungenGangBrother={onAddJungenGangBrother}
              onDoseJungeVice={onDoseJungeVice}
              onEnsureJungenMissionBoard={onEnsureJungenMissionBoard}
              onOutbidJungenMission={onOutbidJungenMission}
              onLayJungenGroundwork={onLayJungenGroundwork}
              onResolveJungenMission={onResolveJungenMission}
              onMissionCue={onMissionCue}
              onReopenCycleDigest={onReopenCycleDigest}
            />

            {/* Child Misbehavior rendered above the grid inside House & Heirs */}

            {/* Family Conversation — chat with spouse & children in character */}
            {(campaign.dynasty.spouseName || campaign.dynasty.heirs.length > 0) && (
              <section className="gothic-panel rounded-lg p-4 space-y-2">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#C89B54] flex items-center gap-1.5">
                  <CourtingEmblem className="w-4 h-4" /> Speak with Your Family
                  {familyChatLog.length > 0 && (
                    <button type="button" onClick={() => setFamilyChatLog([])} className="ml-auto text-[10px] font-mono-num uppercase text-[#A39887] hover:text-[#F5DBA0]">
                      Clear
                    </button>
                  )}
                </h3>
                <select
                  value={
                    familyChatMemberId && campaign.dynasty.heirs.some((h) => h.id === familyChatMemberId)
                      ? familyChatMemberId
                      : campaign.dynasty.heirs.length > 0
                        ? campaign.dynasty.heirs[0].id
                        : ''
                  }
                  onChange={(e) => setFamilyChatMemberId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0]"
                >
                  {campaign.dynasty.heirs.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} (Child · {h.autonomyMood})
                    </option>
                  ))}
                  {campaign.dynasty.spouseName && <option value="">{campaign.dynasty.spouseName} (Spouse)</option>}
                </select>
                {familyChatLog.length > 0 && (
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                    {familyChatLog.map((msg, idx) => (
                      <div key={idx} className={`text-[11px] leading-relaxed p-2 rounded ${msg.role === 'player' ? 'bg-[#132622] border border-[#2D5F54] text-[#C6BAA6] ml-6' : 'bg-[#1F1524] border border-[#5B4933] text-[#E6C7F5] mr-6'}`}>
                        <span className="font-display text-[10px] uppercase text-[#C89B54]">{msg.role === 'player' ? campaign.profile.name : 'Family'}:</span> {msg.text}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={familyChat}
                    onChange={(e) => setFamilyChat(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSendFamilyChat(); } }}
                    placeholder="Speak with your family…"
                    className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#0F0D12] border border-[#4A3E33] rounded text-xs text-[#EAE1D0] focus:outline-none focus:border-[#D4A44A]"
                  />
                  <button type="button" onClick={handleSendFamilyChat} disabled={familySending} className="px-2.5 py-1.5 bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase rounded hover:bg-[#E4B860] disabled:opacity-50">
                    {familySending ? '…' : 'Send'}
                  </button>
                </div>
              </section>
            )}

            {/* Household Arguments trigger when calm (active debate renders above the grid) */}
            {!campaign.dynasty.activeArgument && (
              <section className="gothic-panel rounded-lg p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E]">
                      Household Arguments &amp; Debates
                    </h3>
                    <p className="text-[11px] text-[#A39887]">
                      The atrium of {campaign.dynasty.houseName} is calm for now.
                    </p>
                  </div>
                  {(campaign.dynasty.spouseAgentId || campaign.dynasty.heirs.length > 0) && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const res = onTriggerFamilyArgument('Politics');
                          setInteractionNotice(res.message);
                        }}
                        className="px-2.5 py-1 rounded border border-[#6E443B] bg-[#241515] text-[11px] text-[#F5DBA0] hover:border-[#D4A44A]"
                      >
                        Debate Politics
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = onTriggerFamilyArgument('Money');
                          setInteractionNotice(res.message);
                        }}
                        className="px-2.5 py-1 rounded border border-[#6E443B] bg-[#241515] text-[11px] text-[#F5DBA0] hover:border-[#D4A44A]"
                      >
                        Dispute Spending
                      </button>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Ancestral Hall */}
            <details className="gothic-panel rounded-lg">
              <summary className="cursor-pointer list-none px-4 py-3 flex items-center justify-between gap-2 hover:bg-[#16121A] rounded-lg">
                <span className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
                  Ancestral Hall of {campaign.dynasty.houseName}
                </span>
                <span className="font-mono-num text-[10px] text-[#A39887]">
                  {campaign.dynasty.ancestors.length} enshrined
                </span>
              </summary>
              <div className="px-4 pb-4 pt-2 border-t border-[#342C26]">
                {campaign.dynasty.ancestors.length === 0 ? (
                  <p className="text-xs text-[#A39887]">
                    You are Generation 1, Founder of {campaign.dynasty.houseName}. When you pass the mantle to an heir, your reign will be enshrined here forever.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {campaign.dynasty.ancestors.map((anc) => (
                      <div key={anc.id} className="rounded border border-[#2F2823] bg-[#131017] p-3 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-[#F5DBA0]">
                            Gen {anc.generation} · {anc.name} ({anc.officeTitle})
                          </span>
                          <span className="font-mono-num text-[#A39887]">
                            Cycle {anc.reignCycles} · Ethics {anc.ethicalScore >= 0 ? `+${anc.ethicalScore}` : anc.ethicalScore}
                          </span>
                        </div>
                        <p className="text-[#C6BAA6] mt-1">{anc.legacyNote}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </details>
          </div>

          {/* Servitude sub-tab (mounted while relevant so parity hooks stay alive) */}
          {domusTabs.some((t) => t.id === 'servitude') && (
            <div className={domusTab === 'servitude' ? 'lg:col-span-12 space-y-4' : 'hidden'}>
            {canSeeServitude && (
              <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#6E487D]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm uppercase tracking-wider text-[#E6C7F5] flex items-center gap-1.5">
                    <SlaverEmblem className="w-4 h-4" /> Servitude — Slave Economy
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#A39887]">
                    <span
                      data-testid="slave-grain-status"
                      title={`Working slaves tend ${granaryYield} grain and the pen eats ${granaryUpkeep} per cycle.`}
                    >
                      Food {granaryStock} · fields +{granaryYield} · upkeep {granaryUpkeep}
                      {granaryShortfall > 0 && (
                        <strong className="text-[#F08E8E]"> · short {granaryShortfall}</strong>
                      )}
                    </span>
                    <button
                      type="button"
                      data-testid="slave-buy-grain"
                      onClick={onBuySlaveGrain}
                      disabled={granaryFull || grainUnaffordable}
                      title={
                        granaryFull
                          ? 'The granary is already full.'
                          : grainUnaffordable
                            ? `Requires ${SLAVE_GRAIN_PRICE} DA to buy grain.`
                            : `Buy ${SLAVE_GRAIN_BATCH} grain for ${SLAVE_GRAIN_PRICE} DA.`
                      }
                      className="px-2.5 py-1 rounded border border-[#6E5327] bg-[#241B14] text-[#F5DBA0] text-xs font-display uppercase disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      Buy Grain (+{SLAVE_GRAIN_BATCH} · {SLAVE_GRAIN_PRICE} DA)
                    </button>
                    {canAccessStageFeature(campaign, 'slave_economy') ? (
                      <button type="button" onClick={onBuySlave} className="px-2.5 py-1 rounded border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] text-xs font-display uppercase">
                        Buy Slave ({SLAVE_MARKET_PRICE} DA)
                      </button>
                    ) : (
                      <span className="px-2.5 py-1 rounded border border-[#4A3E33] bg-[#17141C] text-[10px] font-display uppercase text-[#8B7B63]">
                        Market opens at Hegemon
                      </span>
                    )}
                      <button type="button" onClick={onViewSlaveRanch3D} className="px-2.5 py-1 rounded border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] text-xs font-display uppercase">
                      3D Ranch
                    </button>
                  </div>
                </div>
                <div
                  data-testid="slave-ration-policy"
                  className="flex flex-wrap items-center gap-1.5 rounded border border-[#2F2822] bg-[#121016] px-2.5 py-2"
                >
                  <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">
                    Ration policy
                  </span>
                  {(
                    [
                      ['all_full', 'Full rations', 'Full rations for every living slave.'],
                      [
                        'idle_reduced',
                        'Workers full · idle reduced',
                        'Working slaves keep full rations; idle slaves go to reduced rations.',
                      ],
                      ['all_reduced', 'All reduced', 'Reduced rations for every living slave.'],
                    ] as const
                  ).map(([policy, label, title]) => (
                    <button
                      key={policy}
                      type="button"
                      data-testid={`slave-ration-policy-${policy}`}
                      title={title}
                      onClick={() => onSetSlaveRationPolicy(policy)}
                      className="rounded border border-[#3B322B] bg-[#13141E] px-2 py-1 font-mono-num text-[9px] uppercase tracking-wider text-[#A4AEBF] hover:border-[#D4A44A] hover:text-[#F5DBA0]"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {campaign.slaves.length === 0 ? (
                  <p className="text-[11px] text-[#A39887]">No captives in the household.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {campaign.slaves.map((slave) => {
                      const slaveImg = getCharacterPortrait('slave', { gender: slave.gender });
                      return (
                        <div key={slave.id} className="bg-[#141019] border border-[#4A3E33] rounded p-3 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <img src={slaveImg} alt={slave.name} className="w-10 h-12 rounded object-cover border border-[#6E487D]/70 shrink-0" />
                            <CharacterStage3D
                              characterId={slave.id}
                              archetype="barbarian_raider"
                              gender={slave.gender}
                              width={44}
                              height={54}
                              fallbackImageSrc={slaveImg}
                              label={`${slave.name} 3D`}
                              className="shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="font-display font-bold text-xs text-[#F5DBA0] truncate">{slave.name}</div>
                              <div className="font-mono-num text-[10px] text-[#A39887]">
                                {slave.gender === 'female' ? '♀' : '♂'} · {slave.origin} · Value {slaveValue(slave)} DA
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 text-[10px] font-mono-num text-[#A39887]">
                            <span className={slave.health < 30 ? 'text-[#F08E8E]' : 'text-[#7CE0C9]'}>HP {slave.health}</span>
                            <span>Work {slave.workRate}</span>
                            <span>{slave.working ? 'WORKING' : 'idle'}</span>
                            <span>Eats {slaveFoodCost(slave)} · tends {slaveFoodYield(slave)}</span>
                            <span className="text-[#7CE0C9]">Lv {slave.combatLevel ?? 1}</span>
                          </div>
                          <div className="text-[10px] font-mono-num text-[#C89B54]">
                            Phrenology: <strong className="text-[#F5DBA0]">{phrenologyGrade(slave).grade}</strong>
                            {isForeignSlave(slave) ? ' · foreign stock' : ''}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button type="button" onClick={() => onAssignSlaveToWork(slave.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
                              {slave.working ? 'Working' : 'Put to Work'}
                            </button>
                            <button
                              type="button"
                              disabled={slave.workRate >= 100}
                              onClick={() => openSlaveOrderWager(slave.id, 'work_harder')}
                              className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5] disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Work Harder
                            </button>
                            <button
                              type="button"
                              disabled={slave.rations === 'reduced'}
                              onClick={() => openSlaveOrderWager(slave.id, 'eat_less')}
                              className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5] disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Eat Less
                            </button>
                            <button
                              type="button"
                              disabled={slave.workRate <= 0}
                              onClick={() => openSlaveOrderWager(slave.id, 'work_less')}
                              className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Work Less
                            </button>
                            <button
                              type="button"
                              disabled={slave.rations === 'full'}
                              onClick={() => openSlaveOrderWager(slave.id, 'eat_more')}
                              className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Eat More
                            </button>
                            {canUseOffice(campaign, 'eugenicist') && (
                              <button type="button" onClick={() => onExperimentGenetics(slave.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]">
                                Genetic Experiment
                              </button>
                            )}
                            <button type="button" onClick={() => onSellSlave(slave.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">
                              Sell
                            </button>
                            <button
                              type="button"
                              onClick={() => onSetActiveSlave(campaign.activeSlaveId === slave.id ? null : slave.id)}
                              className={`px-2 py-1 rounded text-[10px] font-display uppercase border ${
                                campaign.activeSlaveId === slave.id
                                  ? 'border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]'
                                  : 'border-[#3DA68F] bg-[#132622] text-[#7CE0C9]'
                              }`}
                            >
                              {campaign.activeSlaveId === slave.id ? 'Stand Down' : 'Join Battles'}
                            </button>
                            <button type="button" onClick={() => onKillSlave(slave.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                              Kill
                            </button>
                            {campaign.currentOfficeId === 'imperator' && (
                              <button type="button" onClick={() => onGrantCitizenship(slave.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
                                Free
                              </button>
                            )}
                          </div>
                          {campaign.nations.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#2E2722]">
                              <span className="text-[9px] font-mono-num uppercase tracking-wider text-[#A39887]">
                                Trade abroad
                              </span>
                              <select
                                value={slaveTradeNations[slave.id] ?? campaign.nations[0].id}
                                onChange={(e) =>
                                  setSlaveTradeNations((prev) => ({ ...prev, [slave.id]: e.target.value }))
                                }
                                aria-label={`Trade destination for ${slave.name}`}
                                className="max-w-[150px] rounded border border-[#4A3E33] bg-[#0D0B10] px-1 py-1 text-[9px] text-[#C6BAA6]"
                              >
                                {campaign.nations.map((nation) => (
                                  <option key={nation.id} value={nation.id}>
                                    {nation.name}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  const target = slaveTradeNations[slave.id] ?? campaign.nations[0].id;
                                  const res = onTradeSlave(slave.id, target);
                                  setInteractionNotice(res.message);
                                }}
                                className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]"
                              >
                                Trade
                              </button>
                            </div>
                          )}
                          {canApplyZersetzung && (
                            <details className="pt-1">
                              <summary className="cursor-pointer text-[10px] font-display uppercase tracking-wider text-[#E6C7F5]">
                                Zersetzung — Decompose {slave.name}
                              </summary>
                              <p data-testid={`zersetzung-count-${slave.id}`} className="mt-1.5 text-[10px] leading-relaxed text-[#C6BAA6]">
                                {zersetzungStrikeCountLine(campaign, slave.id, 'slave')}
                              </p>
                              {zersetzungSpeculatorEdgeLine(campaign.currentOfficeId, 'slave') && (
                                <p data-testid={`zersetzung-edge-${slave.id}`} className="text-[10px] leading-relaxed text-[#E6C7F5]">
                                  {zersetzungSpeculatorEdgeLine(campaign.currentOfficeId, 'slave')}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-1.5 mt-1.5">
                                {ZERSETZUNG_TECHNIQUES.map((tech) => (
                                  <button
                                    key={tech.id}
                                    type="button"
                                    title={`${tech.description} (${tech.costDinarii} DA)`}
                                    onClick={() => onApplyZersetzung(slave.id, 'slave', tech.id)}
                                    className="px-2 py-1 text-[10px] font-display uppercase bg-[#1D1624] text-[#E6C7F5] hover:bg-[#2A1F35]"
                                  >
                                    {tech.name}
                                  </button>
                                ))}
                              </div>
                            </details>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
          )}

          {/* Eugenics & Doctrine sub-tab */}
          {domusTabs.some((t) => t.id === 'doctrine') && (
            <div className={domusTab === 'doctrine' ? 'lg:col-span-12 space-y-4' : 'hidden'}>
            {/* Eugenics — the Atlantean trait standard (Hegemon or Domus with heirs) */}
            {canSeeEugenics && (
              <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#732B2B]">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
                  <LineageEmblem className="w-4 h-4" /> Eugenics — the Trait Standard
                </h3>
                <p className="text-[11px] text-[#A39887] leading-relaxed">
                  Petition Markus Vellus to set the trait standard. Dispositions apply strictly to unfit heirs.
                </p>
                <ArtPlateStrip
                  label="Officina Generis · Magister Generis, Gene-Vats & Organic Plants"
                  plates={['loreEugenicist', 'loreGeneticsLab', 'loreOrganicPlants']}
                  columns={3}
                />
                <div className="flex flex-wrap gap-1.5">
                  {ALL_TRAITS.map((trait) => {
                    const isApproved = eugenicsDraft.approved.includes(trait);
                    const isRejected = eugenicsDraft.rejected.includes(trait);
                    const toggle = () => {
                      if (isApproved) setEugenicsDraft({ approved: eugenicsDraft.approved.filter((t) => t !== trait), rejected: [...eugenicsDraft.rejected, trait] });
                      else if (isRejected) setEugenicsDraft({ approved: eugenicsDraft.approved, rejected: eugenicsDraft.rejected.filter((t) => t !== trait) });
                      else setEugenicsDraft({ approved: [...eugenicsDraft.approved, trait], rejected: eugenicsDraft.rejected });
                    };
                    return (
                      <button
                        key={trait}
                        type="button"
                        onClick={toggle}
                        className={`px-2 py-1 rounded text-[10px] font-display uppercase border ${
                          isApproved ? 'border-[#3DA68F] bg-[#132622] text-[#7CE0C9]' : isRejected ? 'border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]' : 'border-[#3B322B] bg-[#121016] text-[#A4AEBF]'
                        }`}
                      >
                        {TRAIT_LABELS[trait]} · {isApproved ? 'approved' : isRejected ? 'rejected' : 'neutral'}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => onChooseEugenicsTraits(eugenicsDraft.approved, eugenicsDraft.rejected)}
                  className="px-3 py-1.5 rounded bg-[#8E2525] text-[#FAF2E4] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#A82E2E]"
                >
                  Petition Markus Vellus (Set Standard)
                </button>

                {unfitHeirs.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#3B322B]">
                    <div className="text-[11px] font-mono-num uppercase text-[#F08E8E]">Unfit Heirs</div>
                    {unfitHeirs.map((h) => (
                      <div key={h.id} className="flex items-center justify-between gap-2 rounded border border-[#8C3B3B] bg-[#1F1215] p-2">
                        <span className="text-xs text-[#F5DBA0]">{h.name} · {h.inheritedTraitIds.map((t) => TRAIT_LABELS[t] ?? t).join(', ')}</span>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => onTerminateUnfitHeir(h.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">Terminate</button>
                          <button type="button" onClick={() => onEnslaveUnfitHeir(h.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">Enslave</button>
                        </div>
                      </div>
                    ))}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                      <button type="button" onClick={onTerminateUnfitLineage} className="w-full px-3 py-1.5 rounded border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] font-display text-[11px] uppercase">Purge Unfit Lineage</button>
                      <button type="button" onClick={onSentenceUnfitToOrphanage} className="w-full px-3 py-1.5 rounded border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5] font-display text-[11px] uppercase">Brand &amp; Send to Orphanage</button>
                    </div>
                  </div>
                )}

                {sealedJungenHeirs.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#3B322B]" data-testid="eugenics-sealed-jungen">
                    <div className="text-[11px] font-mono-num uppercase text-[#C6BAA6]">Sealed to the Concilium Umbrae</div>
                    {sealedJungenHeirs.map((h) => (
                      <div key={h.id} className="flex items-center justify-between gap-2 rounded border border-[#4A3E33] bg-[#141118] p-2" data-testid={'eugenics-sealed-junge-' + h.id}>
                        <span className="text-xs text-[#C6BAA6]">{h.name} · {h.jungen?.graduated ? 'Junge · Elite' : 'Junge'}</span>
                        <span className="text-[10px] font-mono-num uppercase text-[#A39887]">sealed</span>
                      </div>
                    ))}
                    <p className="text-[10px] text-[#A39887]">An enrolled son belongs to the Jungen. The Trait Standard has no claim on him.</p>
                  </div>
                )}
              </section>
            )}

            {/* Benevolence — the gentle hand (Hegemon or Domus with heirs) */}
            {canSeeEugenics && (
              <section className="gothic-panel rounded-lg p-4 space-y-2 border-[#3DA68F]">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#7CE0C9] flex items-center gap-1.5">
                  <CourtingEmblem className="w-4 h-4" /> Benevolence — the Gentle Hand
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={!campaign.eugenicsPolicy.active}
                    title={
                      campaign.eugenicsPolicy.active
                        ? 'Deactivate the trait standard; every heir stands fit (+12 Ethical Score).'
                        : 'The eugenics standard is already abolished.'
                    }
                    onClick={onAbolishEugenics}
                    className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Abolish Eugenics
                  </button>
                  <button
                    type="button"
                    disabled={(campaign.slaves?.length ?? 0) === 0}
                    title={
                      (campaign.slaves?.length ?? 0) > 0
                        ? `Free all ${campaign.slaves.length} slave(s) (+4 Ethical per head, +2% Dominance, 10 DA/cycle welfare).`
                        : 'There are no slaves to emancipate.'
                    }
                    onClick={onEmancipateSlaves}
                    className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Emancipate Slaves
                  </button>
                  <button
                    type="button"
                    disabled={campaign.stateControl < 25 || campaign.dinarii < 150}
                    title={
                      campaign.stateControl >= 25 && campaign.dinarii >= 150
                        ? 'Shrink State Control by 25 and open the Councils (150 DA, +25 DA/cycle upkeep).'
                        : `Requires State Control ≥ 25 (have ${campaign.stateControl}) and 150 DA (have ${campaign.dinarii}).`
                    }
                    onClick={onDemocratizeSociety}
                    className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Democratize Society
                  </button>
                  <button
                    type="button"
                    title="Convene a war-crimes tribunal for your own officers (+14 Ethical, −12% Dominance, +14% Opposition)."
                    onClick={onTryOwnOfficers}
                    className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]"
                  >
                    Tribunal of Own Officers
                  </button>
                  <button
                    type="button"
                    disabled={(campaign.prisoners?.length ?? 0) === 0}
                    title={
                      (campaign.prisoners?.length ?? 0) > 0
                        ? `Pardon all ${campaign.prisoners.length} prisoner(s) (+8 Ethical, −6% Dominance, +8% Opposition).`
                        : 'There are no prisoners to pardon.'
                    }
                    onClick={onPardonPrisoners}
                    className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    General Amnesty
                  </button>
                </div>
              </section>
            )}

            {/* Leges Familiae — Lineage Laws (dictated by the Imperator) */}
            {campaign.currentOfficeId === 'imperator' && (
            <section className="gothic-panel rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#342C26] pb-2">
                <div>
                  <h3 className="font-display text-sm uppercase tracking-wider text-[#C89B54] flex items-center gap-1.5">
                    <LineageEmblem className="w-4 h-4" /> Leges Familiae — Lineage Laws
                  </h3>
                  <p className="text-[11px] text-[#A39887] mt-0.5">
                    {campaign.currentOfficeId === 'imperator'
                      ? 'As Imperator you may dictate the Laws of the AI Lineage; once dictated, the dynasty obeys.'
                      : 'Only the Imperator may dictate lineage laws. Ascend to the Throne to set them.'}
                  </p>
                </div>
                <span className="font-mono-num text-[11px] text-[#D4A44A]">
                  {campaign.lineageLaws.length}/{LINEAGE_LAWS.length} dictated
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {LINEAGE_LAWS.map((law) => {
                  const dictated = campaign.lineageLaws.includes(law.id);
                  const isImperator = campaign.currentOfficeId === 'imperator';
                  return (
                    <div
                      key={law.id}
                      className={`rounded border p-3 space-y-1 ${
                        dictated ? 'bg-[#221D15] border-[#D4A44A]' : 'bg-[#131017] border-[#2F2823]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-display font-bold text-[#F5DBA0]">
                          {law.clauseCode} · {law.title}
                        </span>
                        <span className={`font-mono-num text-[10px] ${dictated ? 'text-[#7CE0C9]' : 'text-[#A39887]'}`}>
                          {dictated ? 'DICTATED' : '—'}
                        </span>
                      </div>
                      <div className="text-[10px] italic text-[#C89B54]">{law.principium}</div>
                      <p className="text-[11px] text-[#C6BAA6] leading-relaxed">{law.description}</p>
                      <div className="text-[10px] text-[#8B7B63]">{law.effect}</div>
                      {isImperator && (
                        <button
                          type="button"
                          onClick={() => (dictated ? onRepealLineageLaw(law.id) : onDictateLineageLaw(law.id))}
                          className={`w-full py-1.5 mt-1 text-[11px] font-display uppercase rounded border ${
                            dictated
                              ? 'bg-[#2B1517] text-[#F08E8E] border-[#732B2B] hover:border-[#B83232]'
                              : 'bg-[#132622] text-[#7CE0C9] border-[#3DA68F] hover:border-[#4DC4A8]'
                          }`}
                        >
                          {dictated ? 'Repeal Law' : 'Dictate Law'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
            )}
            </div>
          )}
        </div>
        );
      })()}

      {/* TAB: 3D AP GLADIATOR GAMES, MENAGERIE WAR BEASTS & NON-COMBAT LUDI CURSUS */}
      {subTab === 'arena' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Arena Command Deck — a compact, atmospheric switcher for the three arenas. */}
          <div
            data-testid="arena-command-deck"
            className="lg:col-span-12 relative overflow-hidden rounded-xl border border-[#6E5327]/80 bg-[#0B0A0D] shadow-[0_10px_30px_rgba(0,0,0,0.28)]"
          >
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(212,164,74,0.16),transparent_32%),radial-gradient(circle_at_88%_0%,rgba(140,47,54,0.22),transparent_42%)]" />
            <div className="relative flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4A44A]/60 bg-[#1A140C] font-display text-lg text-[#F5DBA0] shadow-[inset_0_0_12px_rgba(212,164,74,0.2)]" aria-hidden="true">✦</span>
                <div>
                  <div className="font-mono-num text-[9px] uppercase tracking-[0.28em] text-[#C89B54]">Amphitheatrum Atlantidis</div>
                  <h3 className="font-display text-lg font-bold leading-tight text-[#F5DBA0]">The Arena</h3>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono-num text-[10px]">
                <span className="rounded-md border border-[#4A3E33] bg-[#0D0B10]/80 px-2 py-1 text-[#A39887]"><span className="opacity-70">Purse</span> <strong className="ml-1 text-[#F5DBA0]">{campaign.dinarii} DA</strong></span>
                <span className="rounded-md border border-[#4A3E33] bg-[#0D0B10]/80 px-2 py-1 text-[#A39887]"><span className="opacity-70">Glory</span> <strong className="ml-1 text-[#7CE0C9]">{campaign.gladiatorWins}</strong></span>
                <span className="rounded-md border border-[#4A3E33] bg-[#0D0B10]/80 px-2 py-1 text-[#A39887]"><span className="opacity-70">Crowd</span> <strong className="ml-1 text-[#D4A44A]">{campaign.arenaRecord?.crowdFervor ?? 0}</strong></span>
                <span className="rounded-md border border-[#4A3E33] bg-[#0D0B10]/80 px-2 py-1 text-[#A39887]"><span className="opacity-70">Office</span> <strong className="ml-1 text-[#E6C7F5]">{getOfficeDef(campaign.currentOfficeId).title}</strong></span>
              </div>
            </div>
            <div role="tablist" aria-label="Arena sections" className="relative flex flex-wrap gap-1 border-t border-[#2F2823] bg-[#08070A]/60 px-2.5 py-1.5">
              {([
                ['hub', 'Command Deck', '⌂'],
                ['fight', 'Fight Card', '⚔'],
                ...(canAccessStageFeature(campaign, 'ludi_cursus') ? [['cursus', 'Ludi Cursus', '⚑'] as [ArenaView, string, string]] : []),
                ['house', 'Menagerie', '❖'],
                ['offices', 'Callings & Offices', '§'],
                ['all', 'All details', '≡'],
              ] as Array<[ArenaView, string, string]>).map(([id, label, glyph]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={arenaView === id}
                  data-testid={'arena-view-' + id}
                  onClick={() => setArenaView(id)}
                  className={
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono-num text-[10px] uppercase tracking-wider transition-all ' +
                    (arenaView === id
                      ? 'border border-[#D4A44A] bg-gradient-to-b from-[#332817] to-[#241C10] text-[#F5DBA0] shadow-[0_2px_10px_rgba(212,164,74,0.16)]'
                      : 'border border-transparent text-[#A39887] hover:border-[#3B322B] hover:bg-[#131017] hover:text-[#F5DBA0]')
                  }
                >
                  <span aria-hidden="true" className="text-[12px] leading-none opacity-80">{glyph}</span>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {arenaView !== 'hub' && (
            <div className="lg:col-span-12 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#2F2823] bg-[#0D0B10]/70 px-3 py-1.5">
              <button
                type="button"
                onClick={() => setArenaView('hub')}
                className="inline-flex items-center gap-1.5 rounded border border-transparent px-1.5 py-0.5 font-mono-num text-[10px] uppercase tracking-wider text-[#C6BAA6] transition hover:border-[#4A3E33] hover:text-[#F5DBA0]"
              >
                <span aria-hidden="true">←</span> Arena Command Deck
              </button>
              <span className="font-mono-num text-[10px] uppercase tracking-[0.18em] text-[#8B7B63]">
                {arenaView === 'all' ? 'All panels' : arenaView === 'fight' ? 'Fight Card' : arenaView === 'cursus' ? 'Ludi Cursus' : arenaView === 'house' ? 'Menagerie' : 'Callings & Offices'}
              </span>
            </div>
          )}

          {/* Hub — an editorial hero, four illustrated arenas, and the season. */}
          {arenaView === 'hub' && (
            <>
              <section className="lg:col-span-12 relative overflow-hidden rounded-xl border border-[#6E5327] bg-[#0B0A0C]">
                <img
                  src={ASSET_PATHS.gladiatorDuel}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover object-[center_36%] opacity-60"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#08070A] via-[#08070A]/85 to-[#08070A]/25" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#08070A] via-transparent to-[#08070A]/35" />
                <div className="relative flex min-h-[232px] max-w-3xl flex-col justify-end gap-3 p-5 md:p-7">
                  <div className="flex items-center gap-2 font-mono-num text-[10px] uppercase tracking-[0.26em] text-[#E0B04E]">
                    <span className="h-px w-8 bg-[#D4A44A]/70" />
                    The Amphitheatrum · Cycle {campaign.cycle}
                  </div>
                  <h2 className="font-display text-3xl font-black leading-[0.95] text-[#F5DBA0] drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] md:text-5xl">
                    Blood is currency.<br />
                    <span className="text-[#D65A5E]">The crowd is the bank.</span>
                  </h2>
                  <p className="max-w-xl text-xs leading-relaxed text-[#E8DFCE]/85 md:text-sm">
                    Three arenas, one hunger: the sand of the Gladiator Games, the five lanes of the Ludi Cursus, and the menagerie that feeds both. Choose where the roar is loudest.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onLaunchGladiatorGames}
                      data-testid="arena-hub-quick-fight"
                      className="inline-flex items-center gap-2 rounded-md border border-[#E0B04E] bg-gradient-to-b from-[#E7BF6C] to-[#B57F2F] px-4 py-2 font-display text-sm font-bold uppercase tracking-wider text-[#1A1205] shadow-[0_4px_18px_rgba(212,164,74,0.28)] transition hover:brightness-110"
                    >
                      <span aria-hidden="true">⚔</span> Enter the sand
                    </button>
                    {canAccessStageFeature(campaign, 'ludi_cursus') && (
                      <button
                        type="button"
                        onClick={() => setArenaView('cursus')}
                        className="rounded-md border border-[#6E5327] bg-[#0D0B10]/80 px-4 py-2 font-display text-sm uppercase tracking-wider text-[#F5DBA0] transition hover:border-[#D4A44A] hover:bg-[#1A140C]"
                      >
                        Race the Cursus
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setArenaView('all')}
                      className="rounded-md border border-transparent px-3 py-2 font-mono-num text-[10px] uppercase tracking-wider text-[#C6BAA6]/80 transition hover:text-[#F5DBA0]"
                    >
                      Full ledgers →
                    </button>
                  </div>
                </div>
              </section>

              <div className="lg:col-span-12 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                <div data-testid="arena-hub-fight" className="group relative flex flex-col overflow-hidden rounded-xl border border-[#6E5327]/70 bg-gradient-to-b from-[#1A140C] to-[#0D0B10] shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition hover:border-[#D4A44A]">
                  <div className="relative h-28 overflow-hidden">
                    <img src={ASSET_PATHS.gladiatorDuel} alt="" className="h-full w-full object-cover object-[center_35%] opacity-75 transition duration-500 group-hover:scale-105 group-hover:opacity-95" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0B10] via-[#0D0B10]/25 to-transparent" />
                    <span className="absolute left-3 top-2.5 rounded-full border border-[#E0B04E]/50 bg-[#0D0B10]/80 px-2 py-0.5 font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#F5DBA0]">I · The Sand</span>
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-3.5">
                    <h3 className="font-display text-xl font-bold text-[#F5DBA0]">Gladiator Games</h3>
                    <p className="text-[11px] leading-relaxed text-[#B7AB98]">Stand in the pulvinar while your house, beasts and allies fight for the roar. Intervene, dose, bet on the next fall.</p>
                    <div className="mt-auto flex flex-wrap gap-1.5 pt-1.5 font-mono-num text-[10px]">
                      <span className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-0.5 text-[#7CE0C9]">{campaign.arenaRecord?.tournamentsWon ?? 0} wins</span>
                      <span className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-0.5 text-[#C6BAA6]">{campaign.arenaRecord?.tournamentsHeld ?? 0} cards</span>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button type="button" onClick={() => setArenaView('fight')} className="flex-1 rounded-md border border-[#D4A44A]/60 bg-[#2A2012] px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-[#F5DBA0] transition hover:bg-[#3A2E1A]">Open fight card →</button>
                    </div>
                  </div>
                </div>
                {canAccessStageFeature(campaign, 'ludi_cursus') && (
                  <div data-testid="arena-hub-cursus" className="group relative flex flex-col overflow-hidden rounded-xl border border-[#6E5327]/70 bg-gradient-to-b from-[#1A140C] to-[#0D0B10] shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition hover:border-[#D4A44A]">
                    <div className="relative h-28 overflow-hidden">
                      <img src={ASSET_PATHS.loreCulture} alt="" className="h-full w-full object-cover object-[center_45%] opacity-75 transition duration-500 group-hover:scale-105 group-hover:opacity-95" loading="lazy" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0D0B10] via-[#0D0B10]/25 to-transparent" />
                      <span className="absolute left-3 top-2.5 rounded-full border border-[#E0B04E]/50 bg-[#0D0B10]/80 px-2 py-0.5 font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#F5DBA0]">II · The Track</span>
                    </div>
                    <div className="flex flex-1 flex-col gap-1.5 p-3.5">
                      <h3 className="font-display text-xl font-bold text-[#F5DBA0]">Ludi Cursus</h3>
                      <p className="text-[11px] leading-relaxed text-[#B7AB98]">Five lanes of beasts, heirs, consorts and slaves. Doping, hazards, live odds and the Golden Cursus.</p>
                      <div className="mt-auto flex flex-wrap gap-1.5 pt-1.5 font-mono-num text-[10px]">
                        <span className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-0.5 text-[#7CE0C9]">{cursusState.phase === 'active' ? 'Championship round ' + cursusState.round + ' of 3' : (raceRecord?.racesHeld ?? 0) + ' races'}</span>
                        <span className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-0.5 text-[#C6BAA6]">{raceRecord?.racesWon ?? 0} wins</span>
                      </div>
                      <div className="flex items-center gap-2 pt-2">
                        <button type="button" onClick={() => setArenaView('cursus')} className="flex-1 rounded-md border border-[#D4A44A]/60 bg-[#2A2012] px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-[#F5DBA0] transition hover:bg-[#3A2E1A]">Open the track →</button>
                      </div>
                    </div>
                  </div>
                )}
                <div data-testid="arena-hub-house" className="group relative flex flex-col overflow-hidden rounded-xl border border-[#3B322B] bg-gradient-to-b from-[#161219] to-[#0D0B10] shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition hover:border-[#D4A44A]">
                  <div className="relative h-28 overflow-hidden">
                    <img src={ASSET_PATHS.loreMenagerie} alt="" className="h-full w-full object-cover object-[center_40%] opacity-75 transition duration-500 group-hover:scale-105 group-hover:opacity-95" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0B10] via-[#0D0B10]/25 to-transparent" />
                    <span className="absolute left-3 top-2.5 rounded-full border border-[#E0B04E]/50 bg-[#0D0B10]/80 px-2 py-0.5 font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#F5DBA0]">III · The House</span>
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-3.5">
                    <h3 className="font-display text-xl font-bold text-[#F5DBA0]">Menagerie</h3>
                    <p className="text-[11px] leading-relaxed text-[#B7AB98]">Tame hounds, lions, hybrids and war-stock for the sand. Keep the beasts that make the crowd lean forward.</p>
                    <div className="mt-auto flex flex-wrap gap-1.5 pt-1.5 font-mono-num text-[10px]">
                      <span className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-0.5 text-[#7CE0C9]">{campaign.pets.filter((p) => p.tamed).length} tamed</span>
                      <span className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-0.5 text-[#C6BAA6]">{campaign.pets.length} in the menagerie</span>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button type="button" onClick={() => setArenaView('house')} className="flex-1 rounded-md border border-[#D4A44A]/60 bg-[#2A2012] px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-[#F5DBA0] transition hover:bg-[#3A2E1A]">Open menagerie →</button>
                    </div>
                  </div>
                </div>
                <div data-testid="arena-hub-offices" className="group relative flex flex-col overflow-hidden rounded-xl border border-[#3B322B] bg-gradient-to-b from-[#12141B] to-[#0D0B10] shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition hover:border-[#D4A44A]">
                  <div className="relative h-28 overflow-hidden">
                    <img src={ASSET_PATHS.loreForum} alt="" className="h-full w-full object-cover object-[center_45%] opacity-75 transition duration-500 group-hover:scale-105 group-hover:opacity-95" loading="lazy" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0B10] via-[#0D0B10]/25 to-transparent" />
                    <span className="absolute left-3 top-2.5 rounded-full border border-[#E0B04E]/50 bg-[#0D0B10]/80 px-2 py-0.5 font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#F5DBA0]">IV · The Court</span>
                  </div>
                  <div className="flex flex-1 flex-col gap-1.5 p-3.5">
                    <h3 className="font-display text-xl font-bold text-[#F5DBA0]">Callings &amp; Offices</h3>
                    <p className="text-[11px] leading-relaxed text-[#B7AB98]">Trade a calling's boon for coin and use the powers of your held office. The pulvinar is only half the game.</p>
                    <div className="mt-auto flex flex-wrap gap-1.5 pt-1.5 font-mono-num text-[10px]">
                      <span className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-0.5 text-[#E6C7F5]">{getOfficeDef(campaign.currentOfficeId).title}</span>
                    </div>
                    <div className="flex items-center gap-2 pt-2">
                      <button type="button" onClick={() => setArenaView('offices')} className="flex-1 rounded-md border border-[#D4A44A]/60 bg-[#2A2012] px-3 py-1.5 font-display text-[11px] uppercase tracking-wider text-[#F5DBA0] transition hover:bg-[#3A2E1A]">Open offices &amp; callings →</button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-12 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#342C26] bg-[#0D0B10] px-3 py-2">
                <span className="font-mono-num text-[10px] text-[#8B7B63]">Season board below · every deeper ledger — armory, wounds, careers, rivals, training, fallen — lives under <strong className="text-[#C6BAA6]">All details</strong>.</span>
                <button type="button" data-testid="arena-show-all" onClick={() => setArenaView('all')} className="rounded-md border border-[#3B322B] bg-[#131017] px-2.5 py-1 font-mono-num text-[10px] uppercase text-[#A39887] transition hover:border-[#D4A44A] hover:text-[#F5DBA0]">Show every panel</button>
              </div>
            </>
          )}

          {/* Wave 19 — the classic quick jump bar, only in the all-details view. */}
          {arenaView === 'all' && (
            <div
              data-testid="arena-quick-nav"
              className="lg:col-span-12 flex flex-wrap items-center gap-1.5 rounded border border-[#342C26] bg-[#121016] px-2.5 py-2"
            >
              <span className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">
                Arena quick nav
              </span>
              {[
                ['tournament', 'Tournament', 'arena-season-board'],
                ['callings', 'Callings', 'arena-callings'],
                ['offices', 'Office Practica', 'office-practices'],
                ['menagerie', 'Menagerie', 'arena-menagerie'],
              ].map(([key, label, target]) => (
                <button
                  key={key}
                  type="button"
                  data-testid={`arena-quick-nav-${key}`}
                  onClick={() => {
                    document
                      .querySelector(`[data-testid="${target}"]`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="rounded border border-[#3B322B] bg-[#13141E] px-2 py-1 font-mono-num text-[9px] uppercase tracking-wider text-[#A4AEBF] hover:border-[#D4A44A] hover:text-[#F5DBA0]"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {/* Ludi Cursus — strictly non-combat chariot/household racing (Domus / Hegemon) */}
          {(arenaView === 'all' || arenaView === 'cursus') && canAccessStageFeature(campaign, 'ludi_cursus') && (
          <section className="lg:col-span-12 gothic-panel rounded-lg p-4 space-y-3 border-[#6E5327]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3B322B] pb-2">
              <div>
                <div className="font-mono-num text-[10px] uppercase tracking-[0.22em] text-[#C89B54]">Ludi Cursus · Non-Combat Track Race</div>
                <h3 className="font-display text-base font-bold text-[#F5DBA0] mt-0.5">Five lanes. One finish. Beasts &amp; household racers.</h3>
              </div>
              <div className="flex flex-wrap gap-2 font-mono-num text-[10px] text-[#A39887]">
                <span className="rounded border border-[#3B322B] bg-[#121016] px-2 py-1">Held <strong className="text-[#F5DBA0]">{raceRecord?.racesHeld ?? 0}</strong></span>
                <span className="rounded border border-[#3B322B] bg-[#121016] px-2 py-1">Won <strong className="text-[#7CE0C9]">{raceRecord?.racesWon ?? 0}</strong></span>
                <span className="rounded border border-[#3B322B] bg-[#121016] px-2 py-1">Crowd <strong className="text-[#D4A44A]">{raceRecord?.crowdFervor ?? 0}</strong></span>
                <span className="rounded border border-[#3B322B] bg-[#121016] px-2 py-1">High spectacle <strong className="text-[#E6C7F5]">{raceRecord?.spectacleHigh ?? 0}</strong></span>
              </div>
            </div>


            {/* Wave 40 — Cursus Championship Series */}
            <div data-testid="cursus-championship" className="rounded-lg border border-[#6E5327] bg-[#0B0A0C]/80 p-3 space-y-3">
              {cursusActive ? (
                <>
                  <div
                    data-testid="cursus-series-ribbon"
                    className="rounded border border-[#6E5327] bg-[linear-gradient(90deg,rgba(140,47,54,0.42),rgba(11,10,12,0.9)_46%)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-l-[3px] border-l-[#D4A44A]"
                  >
                    <div>
                      <div className="font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#C89B54]">THE GOLDEN CURSUS</div>
                      <div className="font-display text-2xl text-[#F5DBA0]">Series {cursusState.series}</div>
                    </div>
                    <div className="text-right font-mono-num text-[10px] text-[#C6BAA6]">
                      <div>Round {cursusState.round} of 3 — {cursusRoundDef.name}</div>
                      <div data-testid="cursus-stepper" className="mt-1 flex items-center gap-1 justify-end">
                        {[1, 2, 3].map((r) => (
                          <span
                            key={r}
                            data-state={r < cursusState.round ? 'done' : r === cursusState.round ? 'current' : 'upcoming'}
                            className={
                              'inline-flex h-4 w-4 items-center justify-center rounded-full font-display text-[9px] ' +
                              (r < cursusState.round
                                ? 'bg-[#D4A44A] text-[#0B0A0C]'
                                : r === cursusState.round
                                  ? 'border border-[#D4A44A] text-[#F5DBA0]'
                                  : 'border border-[#3B322B] text-[#6B6258]')
                            }
                          >
                            {['I', 'II', 'III'][r - 1]}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="font-display text-sm text-[#F5DBA0]">
                    Cursus Championship Series {cursusState.series} · Round {cursusState.round} of 3 — {cursusRoundDef.name}
                  </div>
                  <div data-testid="cursus-card" className="font-mono-num text-[10px] text-[#C6BAA6]">
                    The Championship card: Round 1 {RACE_CONDITIONS[cursusState.conditions[0] ?? 'clear'].name} · Round 2 {RACE_CONDITIONS[cursusState.conditions[1] ?? 'clear'].name} · Round 3 {RACE_CONDITIONS[cursusState.conditions[2] ?? 'clear'].name}
                  </div>
                  <div className="flex flex-wrap font-mono-num text-[9px] text-[#8B7B63] gap-1.5">
                    {cursusState.conditions.map((cond, i) => (
                      <span
                        key={cond + i}
                        data-testid={'cursus-condition-chip-' + i}
                        data-current={i === cursusState.round - 1 ? 'true' : undefined}
                        className={
                          'rounded border px-2 py-0.5 ' +
                          (i === cursusState.round - 1 ? 'border-[#D4A44A] text-[#F5DBA0]' : 'border-[#3B322B] text-[#A39887]')
                        }
                      >
                        {RACE_CONDITIONS[cond].name}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <div data-testid="cursus-champion" className="font-display text-sm text-[#F5DBA0]">
                        {championEligible
                          ? 'Champion of the House: ' + cursusState.championName
                          : cursusState.championName + ' can no longer run. Nominate a successor.'}
                        {championEligible && campaign.raceCareers?.[cursusState.championKey]?.byname && (
                          <span className="italic font-display text-[#E6C7F5] ml-1">
                            · {campaign.raceCareers[cursusState.championKey].byname}
                          </span>
                        )}
                        {championEligible && (campaign.raceCareers?.[cursusState.championKey]?.cursusTitles ?? 0) > 0 && (
                          <span className="ml-1 inline-flex items-center gap-1 rounded-full border border-[#6E5327] bg-[#241B14] px-1.5 py-px font-mono-num text-[9px] uppercase tracking-[0.14em] text-[#F5DBA0]">
                            <WheelGlyph className="h-2.5 w-2.5" />
                            Cursus Champion ×{campaign.raceCareers![cursusState.championKey].cursusTitles}
                          </span>
                        )}
                      </div>
                      <div
                        data-testid="cursus-momentum"
                        className="font-mono-num text-[10px]"
                        style={{ color: MOMENTUM_ART[momentumArtId(cursusTier.id)].colour }}
                      >
                        Crowd momentum {cursusState.momentum}/100 · {cursusTier.name} —{' '}
                        {cursusTier.speed && cursusTier.comedy
                          ? '+' + cursusTier.speed + ' Speed, +' + cursusTier.comedy + ' Comedy to your champion'
                          : 'no favour'}
                      </div>
                      <div data-testid="cursus-momentum-bar" className="h-1.5 rounded-full bg-[#15121A] border border-[#3B322B] overflow-hidden">
                        <div
                          style={{
                            width: Math.max(0, Math.min(100, cursusState.momentum)) + '%',
                            height: '100%',
                            background: MOMENTUM_ART[momentumArtId(cursusTier.id)].colour,
                          }}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5 font-mono-num text-[10px] text-[#C6BAA6]">
                      {!championEligible && cursusSuccessors.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <select
                            data-testid="cursus-successor-select"
                            value={selectedSuccessorKey}
                            onChange={(e) => setCursusSuccessorKey(e.target.value)}
                            className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-1 text-[11px] text-[#EAE1D0]"
                          >
                            {cursusSuccessors.map((e) => (
                              <option key={e.key} value={e.key}>
                                {e.name} · {e.kind}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            data-testid="cursus-successor-btn"
                            disabled={raceInProgress || !selectedSuccessorKey}
                            onClick={() => {
                              if (selectedSuccessorKey) onNominateCursusChampion(selectedSuccessorKey);
                            }}
                            className="px-2 py-1 rounded border border-[#3DA68F] text-[#7CE0C9] disabled:opacity-40 disabled:cursor-not-allowed"
                          >
                            Nominate for the House
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        data-testid="cursus-abandon-btn"
                        disabled={raceInProgress}
                        onClick={() => onAbandonCursus()}
                        className="px-2.5 py-1 rounded border border-[#8C2F36] bg-[#1A0D0F] text-[#F08E8E] disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Withdraw (forfeit bond and all honours)
                      </button>
                    </div>
                  </div>
                  <div data-testid="cursus-standings" className="space-y-0.5">
                    {rankedCursus.map((row) => (
                      <div
                        key={row.key}
                        data-testid={'cursus-standing-' + row.key}
                        data-house={row.house ? 'true' : undefined}
                        className={
                          'rounded px-2 py-0.5 font-mono-num text-[10px] ' +
                          (row.house
                            ? 'bg-[linear-gradient(90deg,rgba(212,164,74,0.10),transparent_70%)] border-l-2 border-l-[#D4A44A] text-[#F5DBA0]'
                            : 'text-[#C6BAA6]')
                        }
                      >
                        {row.rank}. {row.name}
                        {row.house ? ' (house)' : ''} — {row.points} pts ·{' '}
                        {row.finishes.map((f) => (f > 0 ? f : '—')).join(' · ')}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <h4 className="font-display text-base text-[#F5DBA0]">
                        Cursus Championship Series — Three races. One laurel.
                      </h4>
                      <p data-testid="cursus-why" className="font-mono-num text-[10px] text-[#C6BAA6] leading-snug">
                        Your selected racer carries the house colours against four named rivals for three rounds. The mob's hilarity pays; the crowd's momentum carries.
                      </p>
                      <button
                        type="button"
                        data-testid="cursus-proclaim-btn"
                        disabled={!selectedRaceEntrant || campaign.dinarii < 120 || raceInProgress}
                        title={
                          !selectedRaceEntrant
                            ? 'Select an eligible racer first.'
                            : campaign.dinarii < 120
                              ? 'The Cursus Championship bond costs 120 DA.'
                              : raceInProgress
                                ? 'A race is already running.'
                                : 'Proclaim the Cursus Championship Series.'
                        }
                        onClick={() => {
                          if (selectedRaceEntrant) onProclaimCursus(selectedRaceEntrant.key);
                        }}
                        className="w-full py-2 rounded bg-[#D4A44A] hover:bg-[#E5B85C] text-[#0D0B0E] font-display font-bold text-[11px] uppercase tracking-[0.18em] disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Proclaim the Cursus Championship — 120 DA
                      </button>
                      <div data-testid="cursus-bond-hint" className="font-mono-num text-[9px] text-[#8B7B63]">
                        Bond 120 DA · each round still costs 60 DA + wager.
                      </div>
                    </div>
                    <div className="rounded border border-[#3B322B] bg-[#121016] p-3 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <GoldenCursusIcon className="h-5 w-5 text-[#D4A44A]" />
                        <div data-testid="cursus-trophies" className="font-display text-sm text-[#F5DBA0]">
                          {cursusState.houseTitles > 0 ? 'The Golden Cursus ×' + cursusState.houseTitles : 'No Golden Cursus yet.'}
                        </div>
                      </div>
                      {cursusState.houseTitles > 0 && (
                        <div className="font-mono-num text-[9px] text-[#C89B54]">
                          +{2 * Math.min(5, cursusState.houseTitles)} starting momentum
                        </div>
                      )}
                      <div data-testid="cursus-trophy-medallions" className="flex gap-1 items-center">
                        {Array.from({ length: Math.min(5, cursusState.houseTitles) }).map((_, i) => (
                          <GoldenCursusIcon key={i} className="h-4 w-4 text-[#D4A44A]" />
                        ))}
                        {cursusState.houseTitles > 5 && (
                          <span className="font-mono-num text-[9px] text-[#C89B54]">+{cursusState.houseTitles - 5}</span>
                        )}
                        {cursusState.houseTitles === 0 && <WheelGlyph className="h-4 w-4 text-[#3B322B]" />}
                      </div>
                      <div data-testid="cursus-honours" className="space-y-0.5 font-mono-num text-[10px] text-[#C6BAA6]">
                        {cursusState.honours.map((h) => (
                          <div key={h.series} className="flex items-center gap-1">
                            <span aria-hidden="true" className={h.house ? 'text-[#D4A44A]' : 'text-[#6E5327]'}>
                              {h.house ? '●' : '○'}
                            </span>
                            <span>
                              Series {h.series} · {h.championName || 'no champion'} · {h.points} pts
                              {!h.championKey &&
                              !h.house &&
                              cursusState.lastResult?.kind === 'abandoned' &&
                              cursusState.lastResult.series === h.series
                                ? ' · abandoned'
                                : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  {cursusState.lastResult && (
                    <div
                      data-testid="cursus-last-result"
                      className={
                        'rounded border px-2 py-1 font-mono-num text-[10px] ' +
                        (cursusState.lastResult.kind === 'abandoned'
                          ? 'border-[#8C2F36] bg-[#1A0D0F] text-[#F08E8E]'
                          : 'border-[#6E5327] bg-[#15121A] text-[#F5DBA0]')
                      }
                    >
                      {cursusState.lastResult.kind === 'final'
                        ? cursusState.lastResult.championKey == null
                          ? 'No champion is crowned in Series ' +
                            cursusState.lastResult.series +
                            '. The laurel is withheld.'
                          : 'Cursus Champion, Series ' +
                            cursusState.lastResult.series +
                            ': ' +
                            (cursusState.lastResult.championName ?? '') +
                            ' — ' +
                            (cursusState.lastResult.standings?.[0]?.points ?? 0) +
                            ' pts' +
                            (cursusState.lastResult.houseChampion
                              ? ' — the Golden Cursus is yours.'
                              : ' — the laurel leaves the house.')
                        : cursusState.lastResult.kind === 'abandoned'
                          ? 'Series ' +
                            cursusState.lastResult.series +
                            ' was abandoned. No champion; bond and honours forfeit.'
                          : 'Series ' +
                            cursusState.lastResult.series +
                            ' · Round ' +
                            cursusState.lastResult.round +
                            ' settled — Hilarity ' +
                            (cursusState.lastResult.hilarity ?? 0) +
                            '/100 → +' +
                            (cursusState.lastResult.dividend ?? 0) +
                            ' DA · Momentum ' +
                            (cursusState.lastResult.momentumBefore ?? 0) +
                            ' → ' +
                            (cursusState.lastResult.momentumAfter ?? 0)}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="rounded border border-[#3B322B] bg-[#121016] p-3 space-y-2">
                <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Your Racer</div>
                {selectableRaceEntrants.length === 0 ? (
                  <p className="text-xs text-[#F08E8E]">
                    {cursusActive
                      ? 'The house champion can no longer run. Nominate a successor above or withdraw.'
                      : 'No eligible racers. Tame a beast, take a spouse, or welcome an heir.'}
                  </p>
                ) : (
                  <>
                    <select
                      value={selectedRaceEntrant?.key ?? ''}
                      onChange={(e) => setRaceEntrantKey(e.target.value)}
                      className="w-full rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-1.5 text-xs text-[#EAE1D0]"
                    >
                      {selectableRaceEntrants.map((e) => (
                        <option key={e.key} value={e.key}>
                          {e.name} · {e.kind} · speed {e.speed}
                        </option>
                      ))}
                    </select>
                    {selectedRaceEntrant && (
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono-num text-[10px] text-[#A39887]">
                          <span>Speed <strong className="text-[#F5DBA0]">{selectedRaceEntrant.speed}</strong></span>
                          <span>Stamina <strong className="text-[#F5DBA0]">{selectedRaceEntrant.stamina}</strong></span>
                          <span>Comedy <strong className="text-[#E6C7F5]">{selectedRaceEntrant.comedy}</strong></span>
                          <span>Humiliation <strong className="text-[#F08E8E]">{selectedRaceEntrant.humiliation}</strong></span>
                        </div>
                        <p className="text-[10px] text-[#C6BAA6] leading-snug">{selectedRaceEntrant.entrantNote}</p>
                        {campaign.raceCareers?.[selectedRaceEntrant.key] && (
                          <p className="font-mono-num text-[10px] text-[#E6C7F5] leading-snug">
                            {campaign.raceCareers[selectedRaceEntrant.key].byname ?? 'Unproven'} ·{' '}
                            {campaign.raceCareers[selectedRaceEntrant.key].wins}W/{campaign.raceCareers[selectedRaceEntrant.key].races}R
                            {' · '}
                            {raceCareerBoon(campaign.raceCareers[selectedRaceEntrant.key]).label || 'No career boon yet.'}
                            {(campaign.raceCareers[selectedRaceEntrant.key].cursusTitles ?? 0) > 0 && (
                              <span className="text-[#F5DBA0]">
                                {' '}· Cursus Champion ×{campaign.raceCareers[selectedRaceEntrant.key].cursusTitles}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="rounded border border-[#3B322B] bg-[#121016] p-3 space-y-2">
                <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Stake &amp; Track Rules</div>
                <label className="block text-[10px] text-[#A39887]">
                  Wager (DA)
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    step={10}
                    value={raceWager}
                    onChange={(e) => setRaceWager(Math.max(10, Math.min(1000, Number(e.target.value) || 10)))}
                    className="mt-1 w-full rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-1.5 text-xs text-[#EAE1D0]"
                  />
                </label>
                <label className="flex items-start gap-2 text-[10px] text-[#C6BAA6]">
                  <input
                    type="checkbox"
                    checked={raceHellhound}
                    onChange={(e) => setRaceHellhound(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>Loose a starving hellhound behind the pack. <span className="text-[#F08E8E]">−5 Ethics, +suspicion</span></span>
                </label>
                <div className="font-mono-num text-[10px] text-[#8B7B63]">
                  Entry 60 DA · Purse {300 + (raceRecord?.racesWon ?? 0) * 40} DA
                </div>
                {cursusActive && (
                  <div data-testid="cursus-round-purse" className="font-mono-num text-[10px] text-[#C89B54]">
                    Round purse to your champion: 1st {cursusRoundDef.placementPurse[0]} · 2nd{' '}
                    {cursusRoundDef.placementPurse[1]} · 3rd {cursusRoundDef.placementPurse[2]} DA · Hilarity dividend up to 30 DA
                  </div>
                )}
                <div className="font-mono-num text-[10px] text-[#D4A44A]">
                  Next track: {RACE_CONDITIONS[raceConditionFor(campaign)].name} — {RACE_CONDITIONS[raceConditionFor(campaign)].effect}
                </div>
                <button
                  type="button"
                  disabled={!selectedRaceEntrant || campaign.dinarii < 60 + raceWager || (cursusActive && !championEligible)}
                  onClick={() => {
                    if (!selectedRaceEntrant) return;
                    onStartRace(selectedRaceEntrant.key, raceWager, raceHellhound);
                  }}
                  className="w-full py-2.5 rounded bg-[#D4A44A] hover:bg-[#E5B85C] text-[#0D0B0E] font-display font-bold text-[11px] uppercase tracking-[0.18em] disabled:opacity-40"
                >
                  Open the Ludi Cursus{cursusActive ? ' · Round ' + cursusState.round + ' of 3' : ''}
                </button>
                {lastRace?.status === 'running' && (
                  <button
                    type="button"
                    onClick={onOpenRace3D}
                    className="w-full py-2 rounded border border-[#3EE8D2] bg-[#0F2A2B] text-[#7CE0C9] font-display text-[11px] uppercase tracking-wider"
                  >
                    Resume the Running Race
                  </button>
                )}
              </div>

              <div className="rounded border border-[#3B322B] bg-[#121016] p-3 space-y-2">
                <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Last Race</div>
                {!lastRace ? (
                  <p className="text-[11px] text-[#A39887]">No race run yet. The crowd is waiting.</p>
                ) : (
                  <>
                    <div className="font-display text-sm text-[#F5DBA0]">
                      {lastRace.status === 'resolved' ? (lastRace.finish[0] === lastRace.playerKey ? 'Victory' : 'Defeat') : 'In progress'}
                    </div>
                    {lastRace.status === 'resolved' ? (
                      <>
                        <div className="space-y-0.5">
                          {lastRace.finish.slice(0, 5).map((key, rank) => {
                            const e = lastRace.entrants.find((x) => x.key === key);
                            return (
                              <div key={key} className="flex justify-between font-mono-num text-[10px] text-[#C6BAA6]">
                                <span>{rank + 1}. {e?.name ?? key}{e?.alive === false ? ' (dead)' : ''}</span>
                                <span className="text-[#D4A44A]">{e?.kind ?? ''}</span>
                              </div>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={onOpenRace3D}
                          className="w-full py-1.5 rounded border border-[#6E5327] bg-[#241B14] text-[#F5DBA0] font-display text-[10px] uppercase tracking-wider"
                        >
                          Replay the Finish in 3D
                        </button>
                      </>
                    ) : (
                      <p className="text-[11px] text-[#C6BAA6]">The race is on the sand. Open the track to intervene.</p>
                    )}
                  </>
                )}
              </div>
            </div>
            {topRaceCareers(campaign, 3).length > 0 && (
              <div className="rounded border border-[#3B322B] bg-[#121016] p-3">
                <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Hall of the Course</div>
                <div className="mt-1 flex flex-wrap gap-2">
                  {topRaceCareers(campaign, 3).map((career) => (
                    <span key={career.key} className="rounded border border-[#3B322B] bg-[#15121A] px-2 py-1 font-mono-num text-[10px] text-[#C6BAA6]">
                      <strong className="text-[#F5DBA0]">{career.name}</strong>
                      {career.byname ? ' ' + career.byname : ''} · {career.wins}W/{career.races}R · best streak {career.bestStreak}
                      {(career.cursusTitles ?? 0) > 0 ? ' · Cursus Champion ×' + career.cursusTitles : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
          )}

          {/* Wave 18 — the tournament's next action sits at full width above the games. */}
          {(arenaView === 'hub' || arenaView === 'all') && (
          <div className="lg:col-span-12" data-testid="arena-season-mount">
            <ArenaSeasonBoard
              campaign={campaign}
              onOpenArenaSeason={onOpenArenaSeason}
              onStagePatron={onStageArenaPatron}
              onEnterFinale={onEnterArenaFinale}
            />
          </div>
          )}

          {/* Left 5 Cols: Real-Time Gladiator Games */}
          {(arenaView === 'all' || arenaView === 'fight') && (
          <section className="lg:col-span-5 gothic-panel rounded-lg p-5 space-y-4">
            <div className="border-b border-[#3B322B] pb-3">
              <div className="text-[11px] font-mono-num uppercase tracking-wider text-[#C89B54]">
                Amphitheatrum Atlantidis · Real-Time Auto-Spectacle
              </div>
              <h3 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
                Roman Empire Gladiator Games
              </h3>
              <p className="text-xs text-[#A39887] mt-1 leading-relaxed">
                Send your house, AI companion, active war beast and enlisted allies onto the crimson sand. They fight automatically in real time against Murmillones, Retiarii and Arena Lions — you watch, intervene, and bet on who takes the next fall.
              </p>
            </div>

            <details
              data-testid="arena-gallery-details"
              className="rounded border border-[#3B322B] bg-[#121016] p-2.5"
            >
              <summary className="cursor-pointer font-display text-xs uppercase tracking-wider text-[#C89B54]">
                Gallery of the sands
              </summary>
              <div className="mt-2 space-y-3">
                <div className="rounded overflow-hidden border border-[#473A2B]">
                  <img
                    src={ASSET_PATHS.gladiatorDuel}
                    alt="Cyber-Roman Gladiator Duel & Arena Lion"
                    className="w-full h-44 object-cover"
                  />
                </div>

                <ArtPlateStrip
                  label="Amphitheatrum Athletae · The Beastmaster, the Menagerie & Venatio"
                  plates={['loreBeastmaster', 'loreMenagerie', 'loreVenatio']}
                  columns={3}
                />
              </div>
            </details>

            <div className="grid grid-cols-2 gap-2.5 text-xs font-mono-num">
              <div className="gothic-surface p-3 rounded">
                <div className="text-[#A39887]">Arena Victories</div>
                <div className="text-lg font-bold text-[#F5DBA0]">{campaign.gladiatorWins}</div>
              </div>
              <div className="gothic-surface p-3 rounded">
                <div className="text-[#A39887]">Active Combat Retinue</div>
                <div className="text-xs text-[#7CE0C9] mt-0.5 truncate">
                  {campaign.pets.find((p) => p.id === campaign.activePetId)?.name.split(' ')[0] ?? 'No Beast'}
                  {campaign.activeAllySupport ? ` + ${campaign.activeAllySupport.name}` : ''}
                </div>
                {warProfessionals(campaign).some((p) => p.targetKind !== 'player' && p.status === 'active') && (
                  <div className="text-xs text-[#C6BAA6] mt-0.5 truncate">
                    Contracts:{' '}
                    {warProfessionals(campaign)
                      .filter((p) => p.targetKind !== 'player' && p.status === 'active')
                      .map((p) => `${p.name} (${p.profession})`)
                      .join(', ')}
                  </div>
                )}
              </div>
            </div>

            {/* Arena Circuit & the Imperator's Demand — collapsed by default to keep the Arena simple. */}
            <details data-testid="arena-circuit-details" className="gothic-surface rounded p-3 text-xs font-mono-num">
              <summary className="cursor-pointer font-display text-[#F5DBA0]">
                Arena Circuit &amp; Imperator&rsquo;s Demand
              </summary>
              <div className="mt-2">
            {(() => {
              const demand = campaign.imperatorArenaDemand;
              const rank = getArenaCircuitRank(campaign.arenaRecord);
              const next = nextCircuitRank(campaign.arenaRecord);
              return (
                <div className="space-y-2 text-xs font-mono-num">
                  <div className="gothic-surface p-3 rounded space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[#A39887]">Arena Circuit</span>
                      <span className="text-[#F5DBA0]">
                        {rank.latinName} · Tier {rank.tier}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#C6BAA6]">
                      {next
                        ? `${next.winsNeeded} more victory(ies) to reach ${next.rank.latinName}.`
                        : 'The summit of the circuit is held; only the Imperator can raise the bar.'}
                    </div>
                  </div>
                  {demand ? (
                    <div className="gothic-surface p-3 rounded space-y-1 border-[#6E5327]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-[#F5DBA0]">Imperator&rsquo;s Demand — {demand.title}</span>
                        <span className="text-[10px] text-[#7CE0C9] shrink-0">
                          {demand.rewardDinarii} DA · Fervor +{demand.rewardFervor}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#C6BAA6]">
                        Bracket: {demand.category === 'any' ? 'any card' : demand.category.replace(/_/g, ' ')} · Min spectacle{' '}
                        {demand.minSpectacle}
                        {demand.requiredTags.length > 0 ? ` · Tags: ${demand.requiredTags.join(', ')}` : ''}
                      </div>
                      <p className="text-[10px] text-[#A39887] leading-snug">{demand.description}</p>
                    </div>
                  ) : (
                    <div className="gothic-surface p-3 rounded text-[10px] text-[#A39887]">
                      No demand stands. Advance a cycle and the throne will issue one.
                    </div>
                  )}
                </div>
              );
            })()}
              </div>
            </details>

            <div className="gothic-surface p-3.5 rounded space-y-1.5 text-xs text-[#C6BAA6]">
              <div className="font-display text-[#F5DBA0]">Arena Opponents &amp; Rewards</div>
              <p>• Murmillo Arena Champion (Shielded Heavy Gladiator)</p>
              <p>• Retiarius Trident-Master (Net &amp; Ranged Harrier)</p>
              <p>• Wild Caspian Arena Lion (Ferocious Venatio Beast)</p>
              <p className="text-[#7CE0C9] font-mono-num pt-1">
                Victory Purse: +140+ DA · +5% Dominance · +2 Brawling · Culturae Legend
              </p>
            </div>

            <button
              type="button"
              data-testid="arena-gladiator-games-btn"
              onClick={onLaunchGladiatorGames}
              className="w-full py-3 px-4 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860] transition-colors"
            >
              Send the House to the Sand — Watch the Real-Time Show
            </button>
            {(() => {
              const spectatorFighters =
                warProfessionals(campaign).some((p) => p.status === 'active' && p.targetKind !== 'player') ||
                Boolean(campaign.activeAllySupport) ||
                Boolean(campaign.slaves.some((s) => s.id === campaign.activeSlaveId && s.health > 0)) ||
                Boolean(campaign.pets.find((p) => p.id === campaign.activePetId && p.tamed));
              return (
                <>
                <button
                  type="button"
                  data-testid="arena-spectator-btn"
                  disabled={!spectatorFighters}
                  onClick={onLaunchSpectatorArena}
                  title={
                    spectatorFighters
                      ? 'Your beast, slave, battle ally and enlisted professionals fight while you watch from the stands.'
                      : 'Enlist a fighter, ask an ally to join, tame a beast, or arm a slave first.'
                  }
                  className="w-full py-3 px-4 rounded bg-[#132622] text-[#7CE0C9] border border-[#3DA68F] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#1B3530] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                >
                  Watch the Sands — Retinue Fights Without You (Spectator)
                </button>
                {(() => {
                  const inmate = campaign.asylumInmates[0];
                  const captive = campaign.prisoners[0];
                  const unterkind = (campaign.unterkind ?? [])[0];
                  const firstBloodOpponent = madchenFirstBloodOpponent(campaign);
                  // One resolver for card, CTA and launcher: the printed girl
                  // is exactly the one who steps onto the sand.
                  const madchenLaunch = resolveFirstBloodLaunch(campaign);
                  const madchen = madchenLaunch.ok
                    ? campaign.dynasty.heirs.find((h) => h.id === madchenLaunch.heirId)
                    : undefined;
                  const poultryName = inmate?.name ?? captive?.name ?? unterkind?.name;
                  const spliced = campaign.slaves.find((s) => (s.geneticTier ?? 0) >= 2 && s.health > 0);
                  const pramSlave = campaign.slaves.find((s) => s.health > 0) ?? campaign.slaves[0];
                  const hybridBeast = campaign.pets.find((p) => p.tamed && isHybridBeast(p));
                  return (
                    <div className="space-y-1.5 pt-2 border-t border-[#2B241E]">
                      <div className="font-display text-[10px] uppercase tracking-wider text-[#F0A0A0]">
                        Ridicule Bouts — Send Someone Else to the Sand
                      </div>
                      <button
                        type="button"
                        data-testid="arena-bout-asyli"
                        disabled={!inmate}
                        onClick={() => onLaunchSpectatorBout('ludi_asyli')}
                        title={
                          inmate
                            ? 'Ludi Asyli: the mad are led out in wheelchairs and set racing before starved wolves. Lethal.'
                            : 'No asylum inmates are institutionalized. Condemn dissidents to the asylum first.'
                        }
                        className="w-full text-left rounded border border-[#8C6B3B] bg-[#1F1810] p-2.5 space-y-1 hover:bg-[#2A2015] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[11px] font-bold text-[#D8B06A]">
                            Ludi Asyli — the Asylum Games
                          </span>
                          <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 110 DA · LETHAL</span>
                        </div>
                        <p className="text-[10px] leading-snug text-[#C6BAA6]">
                          The mad are led out in wheelchairs and set racing before starved wolves, or shoved
                          onto the sand before a retiarius. The tiers howl for ridicule.
                        </p>
                        <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                          {inmate ? `Fighter: ${inmate.name}` : 'Fighter: none — condemn a dissident to the asylum'}
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid="arena-bout-captivi"
                        disabled={!captive}
                        onClick={() => onLaunchSpectatorBout('captivi_arena')}
                        title={
                          captive
                            ? 'Ludi Captivorum: prisoners of war — and their families — are handed a blade instead of the block. Lethal.'
                            : 'No war captives await judgement. Take prisoners of war first.'
                        }
                        className="w-full text-left rounded border border-[#7A3030] bg-[#1F1215] p-2.5 space-y-1 hover:bg-[#2A181B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[11px] font-bold text-[#F08E8E]">
                            Ludi Captivorum — the Captive Games
                          </span>
                          <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 200 DA · LETHAL</span>
                        </div>
                        <p className="text-[10px] leading-snug text-[#C6BAA6]">
                          Prisoners of war not yet killed on the battlefield — and their families with them —
                          are handed a blade and the sand instead of the block.
                        </p>
                        <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                          {captive ? `Fighter: ${captive.name}` : 'Fighter: none — take prisoners of war'}
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid="arena-bout-unterkind"
                        disabled={!madchen}
                        onClick={() => onLaunchSpectatorBout('unterkind_practice', undefined, undefined, madchen?.id)}
                        title={
                          madchen
                            ? `Ludi Unterkind: your Mädchen ${madchen.name} faces ${firstBloodOpponent.name}, the Ludi's male Unterkind${firstBloodOpponent.fromRoster ? '' : ' (arena-supplied)'}. Lethal for him. A win can seal her First Blood.`
                            : 'Enrol a daughter in the Atlantis Mädchen to open a First Blood card.'
                        }
                        className="w-full text-left rounded border border-[#8C4B7A] bg-[#1E1420] p-2.5 space-y-1 hover:bg-[#291C2D] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[11px] font-bold text-[#E6C7F5]">
                            Ludi Unterkind — the Mädchen's First Blood
                          </span>
                          <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 60 DA · LETHAL</span>
                        </div>
                        <p className="text-[10px] leading-snug text-[#C6BAA6]">
                          Branded UNTERKIND are the corrupted offspring of Eugenics practice — not all boys. This
                          Ludi selects a <strong>male</strong> Unterkind for the Mädchen's First Blood; if none is on the
                          orphanage roll, the arena supplies one. Then Second, Third and Fourth Blood require both
                          slay and humiliation verdicts behind rising bloodlust — only all four make her Elite.
                        </p>
                        <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                          {madchen
                            ? `Your Mädchen ${madchen.name} vs ${firstBloodOpponent.name} · male Unterkind${firstBloodOpponent.fromRoster ? '' : ' (arena-supplied)'}`
                            : 'Fighter: none — enrol a daughter in the Atlantis Mädchen'}
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid="arena-bout-poultry"
                        disabled={!poultryName}
                        onClick={() => onLaunchSpectatorBout('poultry_spectacle')}
                        title={
                          poultryName
                            ? `Supplicium Gallinaceum: ${poultryName} is bound and set before starved cockerels for the crowd's farce. Lethal.`
                            : 'No inmate, captive, or Unterkind is available for the roosters.'
                        }
                        className="w-full text-left rounded border border-[#8C6B3B] bg-[#1F1810] p-2.5 space-y-1 hover:bg-[#2A2015] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[11px] font-bold text-[#D8B06A]">
                            Supplicium Gallinaceum — the Rooster Farce
                          </span>
                          <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 120 DA · LETHAL</span>
                        </div>
                        <p className="text-[10px] leading-snug text-[#C6BAA6]">
                          A condemned body is staked out among starved cockerels and the tiers wager on how
                          long the farce lasts. The oldest humiliation on the sand.
                        </p>
                        <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                          {poultryName
                            ? `Fighter: ${poultryName}`
                            : 'Fighter: none — condemn an inmate, take a captive, or brand an Unterkind'}
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid="arena-bout-monstrorum"
                        disabled={!spliced}
                        onClick={() => onLaunchSpectatorBout('monstrum_match')}
                        title={
                          spliced
                            ? `Ludi Monstrorum: ${spliced.name}, a tier-${spliced.geneticTier} spliced slave, is matched against the arena's chimeric horror. Lethal.`
                            : 'No tier-2 spliced slave is ready. Refine a slave in the Eugenics laboratory first.'
                        }
                        className="w-full text-left rounded border border-[#6E487D] bg-[#1A1420] p-2.5 space-y-1 hover:bg-[#241A2C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[11px] font-bold text-[#C9A0E8]">
                            Ludi Monstrorum — the Monster Games
                          </span>
                          <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 180 DA · LETHAL</span>
                        </div>
                        <p className="text-[10px] leading-snug text-[#C6BAA6]">
                          Tier-2+ spliced stock is loosed against a chimeric arena horror. The crowd pays for
                          monstrosity, and the survivor keeps the sand.
                        </p>
                        <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                          {spliced
                            ? `Fighter: ${spliced.name} (genetic tier ${spliced.geneticTier})`
                            : 'Fighter: none — refine a slave to tier 2+'}
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid="arena-bout-pram"
                        disabled={!pramSlave}
                        onClick={() => onLaunchSpectatorBout('pram_spectacle')}
                        title={
                          pramSlave
                            ? `The Gilded Pram: ${pramSlave.name} is wheeled out in a gilded pram before starved beasts. Lethal.`
                            : 'No slave is available for the gilded pram.'
                        }
                        className="w-full text-left rounded border border-[#8C6B3B] bg-[#1F1810] p-2.5 space-y-1 hover:bg-[#2A2015] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[11px] font-bold text-[#D8B06A]">
                            The Gilded Pram — Humiliation on the Sand
                          </span>
                          <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 130 DA · LETHAL</span>
                        </div>
                        <p className="text-[10px] leading-snug text-[#C6BAA6]">
                          A slave in a diaper and pacifier is wheeled into the arena in a gilded pram and left
                          to the beasts. The Imperator does not want a duel. He wants the sound the crowd makes.
                        </p>
                        <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                          {pramSlave
                            ? `Fighter: ${pramSlave.name}`
                            : 'Fighter: none — a slave is needed for the gilded pram'}
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid="arena-bout-cruelty"
                        disabled={!captive}
                        onClick={() => onLaunchSpectatorBout('cruelty_match')}
                        title={
                          captive
                            ? `The Red Sand Mandate: ${captive.name} is handed a blade against the Executor and a wild lion. Lethal.`
                            : 'No war captive awaits the Red Sand.'
                        }
                        className="w-full text-left rounded border border-[#7A3030] bg-[#1F1215] p-2.5 space-y-1 hover:bg-[#2A181B] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[11px] font-bold text-[#F08E8E]">
                            The Red Sand Mandate — the Blood Game
                          </span>
                          <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 200 DA · LETHAL</span>
                        </div>
                        <p className="text-[10px] leading-snug text-[#C6BAA6]">
                          No clean kills, no merciful pauses. A captive is handed a blade against the Executor
                          and a wild lion — a card that must end in blood.
                        </p>
                        <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                          {captive
                            ? `Fighter: ${captive.name}`
                            : 'Fighter: none — take a war captive first'}
                        </div>
                      </button>
                      <button
                        type="button"
                        data-testid="arena-bout-hybrid"
                        disabled={!hybridBeast}
                        onClick={() => onLaunchSpectatorBout('hybrid_spectacle')}
                        title={
                          hybridBeast
                            ? `The Colossus Trial: ${hybridBeast.name} is loosed against two gladiators. Lethal.`
                            : 'No tamed hybrid beast is ready for the Colossus Trial.'
                        }
                        className="w-full text-left rounded border border-[#6E487D] bg-[#1A1420] p-2.5 space-y-1 hover:bg-[#241A2C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-[11px] font-bold text-[#C9A0E8]">
                            The Colossus Trial — the Hybrid's Champion
                          </span>
                          <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 180 DA · LETHAL</span>
                        </div>
                        <p className="text-[10px] leading-snug text-[#C6BAA6]">
                          The throne is bored of trained beasts. A hybrid champion is loosed against two
                          gladiators — inbred, enormous, and barely controllable.
                        </p>
                        <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                          {hybridBeast
                            ? `Fighter: ${hybridBeast.name}`
                            : 'Fighter: none — tame or splice a hybrid beast'}
                        </div>
                      </button>
                    </div>
                  );
                })()}
                {(() => {
                  const activeBeast = campaign.pets.find((p) => p.id === campaign.activePetId && p.tamed);
                  const spouseName = campaign.dynasty.spouseName;
                  const heirs = campaign.dynasty.heirs;
                  const slaves = campaign.slaves;
                  const hasOwn = Boolean(activeBeast || spouseName || heirs.length > 0 || slaves.length > 0);
                  const ownBtn =
                    'w-full text-left rounded border border-[#3DA68F] bg-[#132622] p-2.5 space-y-1 hover:bg-[#1B3530] transition-colors';
                  return (
                    <div className="space-y-1.5 pt-2 border-t border-[#2B241E]">
                      <div className="font-display text-[10px] uppercase tracking-wider text-[#7CE0C9]">
                        Spectacle Fights — Send Your Own to the Sand
                      </div>
                      <p className="text-[10px] leading-snug text-[#C6BAA6]">
                        Your own fighters take the sand in a cinematic spectacle — win for the purse and the
                        crowd's favor; a loss is fatal — the fighter dies and their body queues for the Libitinarius.
                      </p>
                      {activeBeast && (
                        <button
                          type="button"
                          data-testid="arena-own-bout-beast"
                          onClick={() => onLaunchOwnFighterBout('beast_venatio')}
                          className={ownBtn}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-[11px] font-bold text-[#7CE0C9]">
                              Send {activeBeast.name} to the Beast Hunt
                            </span>
                            <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 140 DA · LETHAL</span>
                          </div>
                          <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                            Fighter: {activeBeast.name} vs 2 wild beasts
                          </div>
                        </button>
                      )}
                      {spouseName && (
                        <button
                          type="button"
                          data-testid="arena-own-bout-spouse"
                          onClick={() => onLaunchOwnFighterBout('spouse_arena')}
                          className={ownBtn}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-[11px] font-bold text-[#7CE0C9]">
                              Send {spouseName} to the Consort's Duel
                            </span>
                            <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 160 DA · LETHAL</span>
                          </div>
                          <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                            Fighter: {spouseName} vs the Retiarius
                          </div>
                        </button>
                      )}
                      {heirs.map((heir) => (
                        <button
                          key={heir.id}
                          type="button"
                          data-testid={`arena-own-bout-child-${heir.id}`}
                          onClick={() => onLaunchOwnFighterBout('child_ludus', heir.id)}
                          className={ownBtn}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-[11px] font-bold text-[#7CE0C9]">
                              Send {heir.name} to the Child's Trial
                            </span>
                            <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 90 DA · LETHAL</span>
                          </div>
                          <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                            Fighter: {heir.name} vs the arena lion
                          </div>
                        </button>
                      ))}
                      {slaves.map((slave) => (
                        <button
                          key={slave.id}
                          type="button"
                          data-testid={`arena-own-bout-slave-${slave.id}`}
                          onClick={() => onLaunchOwnFighterBout('slave_ludus', slave.id)}
                          className={ownBtn}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-[11px] font-bold text-[#7CE0C9]">
                              Send {slave.name} to the Slave Games
                            </span>
                            <span className="font-mono-num text-[9px] text-[#A39887] shrink-0">PURSE 80 DA · LETHAL</span>
                          </div>
                          <div className="font-mono-num text-[10px] text-[#F5DBA0]">
                            Fighter: {slave.name} vs the Murmillo Champion
                          </div>
                        </button>
                      ))}
                      {hasOwn && (
                        <div data-testid="arena-own-bout-builder" className="rounded border border-[#6B5A2E] bg-[#1E1A12] p-2.5 space-y-2">
                          <div className="font-display text-[10px] uppercase tracking-wider text-[#F5DBA0]">
                            Build a Multi-Fighter Card
                          </div>
                          <p className="text-[10px] leading-snug text-[#C6BAA6]">
                            Tap more than one of your own for the sand and more than one opponent. Each chosen fighter
                            and opponent takes the field as its own combatant. Lethal — every fallen member of your party dies.
                          </p>
                          <div className="space-y-1">
                            <div className="font-mono-num text-[9px] uppercase text-[#A39887]">Your party (tap to choose)</div>
                            <div className="flex flex-wrap gap-1">
                              {slaves.map((slave) => {
                                const key = `slave:${slave.id}`;
                                const picked = ownCardParty.includes(key);
                                return (
                                  <button
                                    key={`card-${slave.id}`}
                                    type="button"
                                    data-testid={`arena-card-slave-${slave.id}`}
                                    aria-pressed={picked}
                                    onClick={() => setOwnCardParty((prev) => (picked ? prev.filter((x) => x !== key) : [...prev, key]))}
                                    className={`rounded border px-2 py-1 text-left font-mono-num text-[10px] ${picked ? "border-[#7CE0C9] bg-[#1B3530] text-[#7CE0C9]" : "border-[#3B322B] text-[#C6BAA6]"}`}
                                  >
                                    {slave.name}
                                  </button>
                                );
                              })}
                              {spouseName && (() => {
                                const key = `family:spouse:${campaign.dynasty.spouseAgentId ?? "spouse"}`;
                                const picked = ownCardParty.includes(key);
                                return (
                                  <button
                                    type="button"
                                    data-testid="arena-card-family-spouse"
                                    aria-pressed={picked}
                                    onClick={() => setOwnCardParty((prev) => (picked ? prev.filter((x) => x !== key) : [...prev, key]))}
                                    className={`rounded border px-2 py-1 text-left font-mono-num text-[10px] ${picked ? "border-[#7CE0C9] bg-[#1B3530] text-[#7CE0C9]" : "border-[#3B322B] text-[#C6BAA6]"}`}
                                  >
                                    {spouseName} · consort
                                  </button>
                                );
                              })()}
                              {heirs.map((heir) => {
                                const key = `family:${heir.id}`;
                                const picked = ownCardParty.includes(key);
                                return (
                                  <button
                                    key={`card-${heir.id}`}
                                    type="button"
                                    data-testid={`arena-card-family-${heir.id}`}
                                    aria-pressed={picked}
                                    onClick={() => setOwnCardParty((prev) => (picked ? prev.filter((x) => x !== key) : [...prev, key]))}
                                    className={`rounded border px-2 py-1 text-left font-mono-num text-[10px] ${picked ? "border-[#7CE0C9] bg-[#1B3530] text-[#7CE0C9]" : "border-[#3B322B] text-[#C6BAA6]"}`}
                                  >
                                    {heir.name} · heir
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="font-mono-num text-[9px] uppercase text-[#A39887]">Opponents (tap to choose)</div>
                            <div className="flex flex-wrap gap-1">
                              {([
                                ["asylum_wolf", "Asylum wolf"],
                                ["arena_lion", "Arena lion"],
                                ["murmillo", "Murmillo champion"],
                                ["retiarius", "Retiarius"],
                                ["barbarian_warlord", "Barbarian warlord"],
                              ] as const).map(([kind, label]) => {
                                const picked = ownCardOpponents.includes(kind);
                                return (
                                  <button
                                    key={`opp-${kind}`}
                                    type="button"
                                    data-testid={`arena-card-opponent-${kind}`}
                                    aria-pressed={picked}
                                    onClick={() => setOwnCardOpponents((prev) => (picked ? prev.filter((x) => x !== kind) : [...prev, kind]))}
                                    className={`rounded border px-2 py-1 font-mono-num text-[10px] ${picked ? "border-[#F5DBA0] bg-[#33290F] text-[#F5DBA0]" : "border-[#3B322B] text-[#C6BAA6]"}`}
                                  >
                                    {label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                          {(() => {
                            const pickedSlaves = ownCardParty.filter((k) => k.startsWith("slave:")).map((k) => k.slice(6));
                            const opponents = ownCardOpponents.map((kind) => ({
                              kind: kind as "asylum_wolf" | "arena_lion" | "murmillo" | "retiarius" | "barbarian_warlord",
                            }));
                            const spouseKey = `family:spouse:${campaign.dynasty.spouseAgentId ?? "spouse"}`;
                            const spousePicked = Boolean(spouseName) && ownCardParty.includes(spouseKey);
                            const pickedHeirs = ownCardParty.filter((k) => k.startsWith("family:") && k !== spouseKey).map((k) => k.slice(7));
                            const slaveReady = pickedSlaves.length > 0 && opponents.length > 0;
                            const familyReady = (spousePicked || pickedHeirs.length > 0) && opponents.length > 0;
                            const familyCount = pickedHeirs.length + (spousePicked ? 1 : 0);
                            return (
                              <div className="space-y-1">
                                {slaves.length > 0 && (
                                  <button
                                    type="button"
                                    data-testid="arena-card-launch-slaves"
                                    disabled={!slaveReady}
                                    onClick={() => {
                                      if (!slaveReady) return;
                                      onLaunchOwnFighterBout("slave_ludus", pickedSlaves[0], undefined, {
                                        party: pickedSlaves.slice(1),
                                        opponents,
                                      });
                                    }}
                                    className="w-full rounded border border-[#3DA68F] bg-[#132622] p-2 font-display text-[10px] font-bold text-[#7CE0C9] disabled:opacity-40"
                                  >
                                    Send {pickedSlaves.length} slave{pickedSlaves.length === 1 ? "" : "s"} against {opponents.length} opponent{opponents.length === 1 ? "" : "s"} · PURSE 80 DA · LETHAL
                                  </button>
                                )}
                                {(spouseName || heirs.length > 0) && (
                                  <button
                                    type="button"
                                    data-testid="arena-card-launch-family"
                                    disabled={!familyReady}
                                    onClick={() => {
                                      if (!familyReady) return;
                                      if (spousePicked) {
                                        onLaunchOwnFighterBout("spouse_arena", undefined, undefined, { party: pickedHeirs, opponents });
                                      } else if (pickedHeirs.length > 0) {
                                        onLaunchOwnFighterBout("child_ludus", pickedHeirs[0], undefined, { party: pickedHeirs.slice(1), opponents });
                                      }
                                    }}
                                    className="w-full rounded border border-[#3DA68F] bg-[#132622] p-2 font-display text-[10px] font-bold text-[#7CE0C9] disabled:opacity-40"
                                  >
                                    Send the family ({familyCount}) against {opponents.length} opponent{opponents.length === 1 ? "" : "s"} · PURSE {spousePicked ? 160 : 90} DA · LETHAL
                                  </button>
                                )}
                                <div data-testid="arena-card-selection" className="font-mono-num text-[9px] text-[#A39887]">
                                  Party {familyCount + pickedSlaves.length} · Opponents {opponents.length}
                                </div>
                              </div>
                            );
                          })()}
                        </div>
                      )}
                      {!hasOwn && (
                        <div className="font-mono-num text-[10px] text-[#A39887]">
                          No tamed beast, spouse, heir, or slave available to take the sand.
                        </div>
                      )}
                    </div>
                  );
                })()}
                </>
              );
            })()}

            {/* Professions of Blood (contract buffs without retired instant-resolve combat) */}
            <div className="pt-3 border-t border-[#3B322B] space-y-2">
              <div className="font-display text-xs uppercase tracking-wider text-[#F0A0A0]">
                Professions of Blood — Arena Contracts
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onTakeUpWarProfession('mercenary', 'player')}
                  className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#8C6B3B] bg-[#1F1810] text-[#D8B06A]"
                >
                  Mercenary Contract
                </button>
                <button
                  type="button"
                  onClick={() => onTakeUpWarProfession('gladiator', 'player')}
                  className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#7A3030] bg-[#1F1215] text-[#F08E8E]"
                >
                  Gladiator Sand Oath
                </button>
                {campaign.dynasty.spouseName && (
                  <button
                    type="button"
                    onClick={() => onTakeUpWarProfession('gladiator', 'spouse')}
                    className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#15121A] text-[#C6BAA6]"
                  >
                    Enlist Consort
                  </button>
                )}
                {(() => {
                  const heir =
                    campaign.dynasty.heirs.find((h) => h.isDesignatedHeir) ?? campaign.dynasty.heirs[0];
                  return heir ? (
                    <button
                      type="button"
                      onClick={() => onTakeUpWarProfession('gladiator', 'heir', heir.id)}
                      className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#15121A] text-[#C6BAA6]"
                    >
                      Send {heir.name} to the Sand
                    </button>
                  ) : null;
                })()}
              </div>
              {warProfessionals(campaign).length > 0 && (
                <div className="space-y-1">
                  {warProfessionals(campaign).map((p) => (
                    <div key={p.id} className="text-[10px] text-[#C6BAA6] font-mono-num">
                      {p.name} · {p.profession} · glory {p.glory} · {p.status}
                      {p.targetKind !== 'player' && p.status === 'active' && (
                        <span className="text-[#7CE0C9]"> · fights beside you in 3D arena &amp; war missions</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Arena Armory — spectacle & humiliation gear */}
            <div className="pt-3 border-t border-[#3B322B] space-y-2">
              <div className="font-display text-xs uppercase tracking-wider text-[#C89B54]">
                Arena Armory — Spectacle &amp; Humiliation Gear
              </div>
              {/* Wave 39 — The Ludus Roll-Call: one living roster, one line per fighter. */}
              {(() => {
                const ledger = arenaLedger(campaign);
                return (
                  <div
                    data-testid="arena-roll-call"
                    className="rounded border border-[#3B322B] bg-[#0D0B10] px-2 py-1.5 space-y-1"
                  >
                    <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#C89B54]">
                      The Ludus Roll-Call — every fighter, one line
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {ledger.map((entry) => (
                        <span
                          key={entry.fighterKey}
                          data-testid={`arena-rollcall-${entry.fighterKey}`}
                          title={entry.title?.description ?? 'No byname yet.'}
                          className="inline-flex flex-wrap items-center gap-1 rounded border border-[#3B322B] bg-[#121016] px-1.5 py-0.5 font-mono-num text-[9px] text-[#C6BAA6]"
                        >
                          <strong className="text-[#F5DBA0]">{entry.name}</strong>
                          {entry.title ? (
                            <>
                              <span className="italic text-[#C89B54]">· {entry.title.label}</span>
                              <span
                                data-testid={`arena-rollcall-boon-${entry.fighterKey}`}
                                className="text-[#9FC9A6]"
                              >
                                · {arenaEpithetBoonLabel(entry.boon)}
                              </span>
                            </>
                          ) : (
                            <span className="text-[#8E8476]">· no byname yet</span>
                          )}
                          <span className="text-[#8E8476]">
                            · {entry.weapon ? entry.weapon.name : 'bare'}
                          </span>
                          {entry.wounds.map((wound) => {
                            const def = getArenaWound(wound.woundId);
                            const cycles = remainingWoundCycles(campaign, wound);
                            return (
                              <span
                                key={`${wound.woundId}-${wound.gainedCycle}`}
                                className="text-[#E7B0B0]"
                              >
                                · {def?.name ?? wound.woundId} ({cycles} cycle
                                {cycles === 1 ? '' : 's'})
                              </span>
                            );
                          })}
                          <span className="text-[#8E8476]">
                            · Lv {entry.level} · {entry.xp}/{entry.nextLevelXp} XP
                          </span>
                          <span className="text-[#8E8476]">
                            · {entry.career?.wins ?? 0}W/{entry.career?.bouts ?? 0}B
                          </span>
                          {entry.trainedThisCycle && (
                            <span className="text-[#A9B98A]">· trained this cycle</span>
                          )}
                        </span>
                      ))}
                      {ledger.length === 0 && (
                        <span className="font-mono-num text-[9px] text-[#8E8476]">
                          The Ludus stands empty. Take a beast, a consort, an heir or a slave to the sand.
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}
              <div className="flex flex-wrap gap-1.5">
                {(() => {
                  const equipOptions = arenaLedger(campaign).map((entry) => {
                    const prefix =
                      entry.kind === 'beast'
                        ? 'Beast'
                        : entry.kind === 'spouse'
                          ? 'Consort'
                          : entry.kind === 'child'
                            ? 'Heir'
                            : 'Slave';
                    const base = `${prefix}: ${entry.name}`;
                    return {
                      key: entry.fighterKey,
                      label: entry.weapon ? `${base} — ${entry.weapon.name}` : base,
                    };
                  });
                  return ARENA_WEAPONS.map((w) => {
                    const owned = (campaign.arenaArmory ?? []).includes(w.id);
                    const remembered = arenaEquipTargets[w.id] ?? '';
                    const target = equipOptions.some((option) => option.key === remembered)
                      ? remembered
                      : equipOptions[0]?.key ?? '';
                    return (
                      <div key={w.id} className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          title={w.description}
                          disabled={owned}
                          onClick={() => onBuyArenaWeapon(w.id)}
                          className={`px-2 py-1 rounded text-[10px] font-display uppercase border ${
                            owned
                              ? 'border-[#3DA68F] bg-[#132622] text-[#7CE0C9]'
                              : 'border-[#8C6B3B] bg-[#1F1810] text-[#D8B06A]'
                          }`}
                        >
                          {owned ? `${w.name} ✓` : `${w.name} (${w.costDinarii} DA)`}
                        </button>
                        {owned && equipOptions.length > 0 && (
                          <>
                            <select
                              value={target}
                              onChange={(e) =>
                                setArenaEquipTargets((prev) => ({ ...prev, [w.id]: e.target.value }))
                              }
                              aria-label={`Fighter to equip with ${w.name}`}
                              className="max-w-[150px] rounded border border-[#4A3E33] bg-[#0D0B10] px-1 py-1 text-[9px] text-[#C6BAA6]"
                            >
                              {equipOptions.map((option) => (
                                <option key={option.key} value={option.key}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => onEquipArenaWeapon(target, w.id)}
                              className="px-1.5 py-1 rounded text-[9px] font-display uppercase border border-[#4A3E33] bg-[#15121A] text-[#C6BAA6]"
                            >
                              Equip
                            </button>
                          </>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>
              {/* Wave 28 — what is fitted to whom, so the armory shows its work. */}
              {(() => {
                const fitted = arenaLedger(campaign).filter((entry) => entry.weapon);
                return (
                  <div
                    data-testid="arena-armory-fitted"
                    className="rounded border border-[#2F2822] bg-[#0D0B10] px-2 py-1.5 space-y-1"
                  >
                    <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#8E8476]">
                      Currently fitted
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {fitted.map((entry) => (
                        <span
                          key={entry.fighterKey}
                          data-testid={`arena-fitted-${entry.fighterKey}`}
                          className="inline-flex items-center gap-1 rounded border border-[#3B322B] bg-[#121016] px-1.5 py-0.5 font-mono-num text-[9px] text-[#C6BAA6]"
                        >
                          <strong className="text-[#F5DBA0]">{entry.name}</strong>
                          <span className="text-[#8E8476]">· {entry.weapon?.name}</span>
                          <button
                            type="button"
                            data-testid={`arena-unequip-${entry.fighterKey}`}
                            onClick={() => onUnequipArenaWeapon(entry.fighterKey)}
                            className="px-1 py-0.5 rounded border border-[#5A4632] bg-[#1A1410] text-[8px] font-display uppercase text-[#D8B06A] hover:border-[#C89B54]"
                          >
                            Strip
                          </button>
                        </span>
                      ))}
                      {fitted.length === 0 && (
                        <span className="font-mono-num text-[9px] text-[#8E8476]">
                          No arena gear fitted yet.
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}
              {/* Wave 30 — active wounds and the Medicus (living roster only). */}
              {(() => {
                const living = arenaLedger(campaign);
                return (
                  <div
                    data-testid="arena-wound-list"
                    className="rounded border border-[#3B2727] bg-[#130E10] px-2 py-1.5 space-y-1"
                  >
                    <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#B98A8A]">
                      Wounds &amp; the Medicus
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {living.flatMap((entry) =>
                        entry.wounds.map((wound) => {
                          const def = getArenaWound(wound.woundId);
                          const sameFighter = entry.wounds.length;
                          const cycles = remainingWoundCycles(campaign, wound);
                          return (
                            <span
                              key={`${wound.fighterKey}-${wound.gainedCycle}-${wound.woundId}`}
                              data-testid={`arena-wound-${wound.fighterKey}-${wound.woundId}`}
                              className="inline-flex items-center gap-1 rounded border border-[#5A2E2E] bg-[#1A1012] px-1.5 py-0.5 font-mono-num text-[9px] text-[#E7B0B0]"
                            >
                              <strong className="text-[#F5DBA0]">{wound.fighterName}</strong>
                              <span>
                                · {def?.name ?? wound.woundId}
                                {def ? ` (${arenaWoundEffectLabel(def)})` : ''} · heals in {cycles}{' '}
                                cycle{cycles === 1 ? '' : 's'}
                              </span>
                              <button
                                type="button"
                                data-testid={`arena-treat-${wound.fighterKey}-${wound.woundId}`}
                                onClick={() => onTreatArenaWounds(wound.fighterKey)}
                                className="px-1 py-0.5 rounded border border-[#7C5A34] bg-[#241A10] text-[8px] font-display uppercase text-[#E0B04E] hover:border-[#C89B54]"
                              >
                                Medicus · {sameFighter * 30} DA
                              </button>
                            </span>
                          );
                        })
                      )}
                      {living.every((entry) => entry.wounds.length === 0) && (
                        <span className="font-mono-num text-[9px] text-[#8E8476]">
                          No active wounds. The sand has been kind.
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}
              {/* Wave 33 — the Roll of Honour: arena careers & epithets. */}
              {(() => {
                const board = arenaLegendBoard(campaign);
                const fallenKeys = arenaFallenKeySet(campaign);
                const fallenByKey = new Map(
                  (campaign.arenaFallen ?? []).map((entry) => [entry.fighterKey, entry])
                );
                return (
                  <div
                    data-testid="arena-roll-of-honour"
                    className="rounded border border-[#332C22] bg-[#0D0B10] px-2 py-1.5 space-y-1"
                  >
                    <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#C89B54]">
                      Roll of Honour — Arena Careers
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {board.map(({ career, title }) => {
                        const fallen = fallenKeys.has(career.fighterKey);
                        const snapshotByname = fallen
                          ? fallenByKey.get(career.fighterKey)?.byname ?? null
                          : null;
                        const byname = fallen
                          ? snapshotByname ?? title?.label ?? null
                          : title?.label ?? null;
                        return (
                          <span
                            key={career.fighterKey}
                            data-testid={`arena-career-${career.fighterKey}`}
                            title={fallen ? 'Fallen on the sand.' : title?.description ?? 'No epithet yet.'}
                            className="inline-flex items-center gap-1 rounded border border-[#3B322B] bg-[#121016] px-1.5 py-0.5 font-mono-num text-[9px] text-[#C6BAA6]"
                          >
                            {fallen && <span className="text-[#B8A7C9]">† </span>}
                            <strong className="text-[#F5DBA0]">{career.name}</strong>
                            {byname && <span className="italic text-[#C89B54]">· {byname}</span>}
                            {fallen ? (
                              <span
                                data-testid={`arena-career-fallen-${career.fighterKey}`}
                                className="text-[#B8A7C9]"
                              >
                                · fallen
                              </span>
                            ) : (
                              title && (
                                <span
                                  data-testid={`arena-boon-${career.fighterKey}`}
                                  className="text-[#9FC9A6]"
                                >
                                  ·{' '}
                                  {arenaEpithetBoonLabel(
                                    arenaEpithetBoonForKey(campaign, career.fighterKey)
                                  )}
                                </span>
                              )
                            )}
                            <span className="text-[#8E8476]">
                              · {career.wins}W/{career.bouts}B · best streak {career.bestStreak}
                            </span>
                          </span>
                        );
                      })}
                      {board.length === 0 && (
                        <span className="font-mono-num text-[9px] text-[#8E8476]">
                          No bouts recorded. The sand is waiting.
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}
              {/* Wave 36 — Rivals' Dossier: named enemy champions & their records. */}
              {(() => {
                const rivals = arenaRivalBoard(campaign);
                return (
                  <div
                    data-testid="arena-rivals"
                    className="rounded border border-[#3A2A2A] bg-[#120D0F] px-2 py-1.5 space-y-1"
                  >
                    <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#C08A8A]">
                      Rivals&apos; Dossier — Champions of the Sand
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {rivals.map(({ record, title }) => (
                        <span
                          key={record.foeKey}
                          data-testid={`arena-rival-${record.foeKey}`}
                          title={title?.description ?? 'No byname yet.'}
                          className="inline-flex items-center gap-1 rounded border border-[#4A3030] bg-[#1A1012] px-1.5 py-0.5 font-mono-num text-[9px] text-[#E0BABA]"
                        >
                          <strong className="text-[#F5C8A0]">{record.name}</strong>
                          {title && <span className="italic text-[#E08A8A]">· {title.label}</span>}
                          <span className="text-[#A08A8A]">
                            · {record.wins}W/{record.losses}L vs the house · best streak {record.bestStreak}
                          </span>
                        </span>
                      ))}
                      {rivals.length === 0 && (
                        <span className="font-mono-num text-[9px] text-[#8E7A7A]">
                          No rival champions recorded. The sand has not yet named an enemy.
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}
              {/* Wave 37 — Training Yard: invest coin in the Ludus roster. */}
              {(() => {
                const trainees = arenaTrainingOptions(campaign);
                return (
                  <div
                    data-testid="arena-training"
                    className="rounded border border-[#2F3328] bg-[#0E110C] px-2 py-1.5 space-y-1"
                  >
                    <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#A9B98A]">
                      Training Yard — Invest in the Ludus
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {trainees.map((option) => {
                        const shortPurse = campaign.dinarii < option.cost;
                        const disabled = option.trainedThisCycle || shortPurse;
                        const reason = option.trainedThisCycle
                          ? 'Already trained this cycle'
                          : shortPurse
                            ? 'Not enough DA'
                            : `Train for ${option.cost} DA`;
                        return (
                          <span
                            key={option.fighterKey}
                            data-testid={`arena-trainer-${option.fighterKey}`}
                            className="inline-flex items-center gap-1 rounded border border-[#33402B] bg-[#121710] px-1.5 py-0.5 font-mono-num text-[9px] text-[#C9D6B4]"
                          >
                            <strong className="text-[#E8F0C8]">{option.name}</strong>
                            <span className="text-[#93A07E]">
                              · Lv {option.level} · {option.xp}/{option.nextLevelXp} XP
                            </span>
                            <button
                              type="button"
                              data-testid={`arena-train-${option.fighterKey}`}
                              disabled={disabled}
                              title={reason}
                              onClick={() => onTrainArenaFighter(option.fighterKey)}
                              className={`px-1 py-0.5 rounded border text-[8px] font-display uppercase ${
                                disabled
                                  ? 'border-[#2E3428] bg-[#141810] text-[#6E7A60]'
                                  : 'border-[#6F8A4A] bg-[#1B2413] text-[#C6E08E] hover:border-[#9CBF68]'
                              }`}
                            >
                              {option.trainedThisCycle
                                ? 'Trained this cycle'
                                : `Train · ${option.cost} DA (+${option.xpGain} XP)`}
                            </button>
                          </span>
                        );
                      })}
                      {trainees.length === 0 && (
                        <span className="font-mono-num text-[9px] text-[#8E9A80]">
                          No one in the Ludus can train — adopt a beast, take a consort or keep a slave.
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}
              {/* Wave 38 — The Wall of Names: the fallen of the Ludus. */}
              {(() => {
                const fallen = campaign.arenaFallen ?? [];
                const legacyFervor = arenaFallenFervor(campaign);
                return (
                  <div
                    data-testid="arena-fallen"
                    className="rounded border border-[#2F2A33] bg-[#0E0C11] px-2 py-1.5 space-y-1"
                  >
                    <span className="font-mono-num text-[9px] uppercase tracking-widest text-[#B8A7C9]">
                      The Wall of Names — the fallen of the Ludus
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {fallen.map((entry) => (
                        <span
                          key={entry.fighterKey}
                          data-testid={`arena-fallen-${entry.fighterKey}`}
                          className="inline-flex items-center gap-1 rounded border border-[#3B3340] bg-[#141017] px-1.5 py-0.5 font-mono-num text-[9px] text-[#CBBED6]"
                        >
                          <strong className="text-[#EADFF2]">{entry.name}</strong>
                          {entry.byname && (
                            <span className="italic text-[#C89B54]">· {entry.byname}</span>
                          )}
                          <span className="text-[#92869C]">
                            · {entry.wins}W/{entry.bouts}B · fell cycle {entry.fellCycle}
                          </span>
                        </span>
                      ))}
                      {fallen.length === 0 && (
                        <span className="font-mono-num text-[9px] text-[#8A7F94]">
                          No names on the wall. May it stay bare.
                        </span>
                      )}
                      {fallen.length > 0 && (
                        <span className="font-mono-num text-[9px] text-[#9C8EA6]">
                          · the wall lends +{legacyFervor} opening fervor
                        </span>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </section>
          )}

          {/* Right 7 Cols: Imperial Menagerie (2D + 3D War Beasts) */}
          {(arenaView === 'all' || arenaView === 'house') && (
          <section data-testid="arena-menagerie" className="lg:col-span-7 gothic-panel rounded-lg p-5 space-y-3">
            <div className="border-b border-[#3B322B] pb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#F5DBA0]">
                  Imperial Menagerie: Pets &amp; Wild Beasts
                </h3>
                <p className="text-xs text-[#A39887]">
                  Adopt hounds or tame wild arena lions, panthers, and dire wolves. Your active beast fights at your side in the real-time arena show and in tactical combat.
                </p>
              </div>
              <button type="button" onClick={onViewBeastZoo3D} className="shrink-0 px-2.5 py-1 rounded border border-[#B778D6] bg-[#1D1624] text-[#E6C7F5] text-[10px] font-display uppercase hover:border-[#D9A6F2]">
                3D Zoo
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {campaign.pets.map((beast) => {
                const isActive = campaign.activePetId === beast.id;
                const beastImg = getCharacterPortrait('beast', { species: beast.species, beastId: beast.id });
                const appearance = beastAppearance(beast);
                const strain = beastStrainOf(beast);
                const beastArch = resolveBeastArchetype(beast.species, beast.id);
                return (
                  <div
                    key={beast.id}
                    data-testid="menagerie-beast-card"
                    className={`rounded border p-3.5 flex flex-col justify-between gap-2.5 ${
                      isActive
                        ? 'border-[#D4A44A] bg-[#241E15]'
                        : 'border-[#342C26] bg-[#141118]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <img
                        src={beastImg}
                        alt={beast.name}
                        className="w-14 h-16 rounded object-cover border border-[#D4A44A]/70 shrink-0"
                      />
                      <CharacterStage3D
                        characterId={beast.id}
                        kind="beast"
                        beastArchetype={beastArch}
                        furColor={appearance.furColor}
                        bardingColor={appearance.bardingColor}
                        eyeColor={appearance.eyeColor}
                        hasHorns={appearance.hasHorns}
                        hornCount={appearance.hornCount}
                        extraEyes={appearance.extraEyes}
                        spikes={appearance.spikes}
                        tusks={appearance.tusks}
                        bonePlates={appearance.bonePlates}
                        mandibles={appearance.mandibles}
                        asymmetry={appearance.asymmetry}
                        hornColor={appearance.hornColor}
                        hasMane={appearance.hasMane}
                        emissiveColor={appearance.emissiveColor}
                        emissiveIntensity={appearance.emissiveIntensity}
                        scale={appearance.scale}
                        width={72}
                        height={84}
                        fallbackImageSrc={beastImg}
                        label={`${beast.name} 3D`}
                        className="shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display text-sm font-bold text-[#F5DBA0] truncate">{beast.name}</span>
                          <span className="font-mono-num text-[9px] text-[#7CE0C9] uppercase shrink-0">
                            {beast.origin}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#C89B54]">
                          {beast.species}
                          {strain && (
                            <span className="ml-1.5 px-1 py-0.5 rounded border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] text-[9px] font-display uppercase">
                              {strain.name}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#A39887] mt-1 leading-snug">{beast.summary}</p>
                        <div className="text-[10px] font-mono-num text-[#D4CBB8] mt-1.5">
                          HP {beast.stats.maxHp} · ATK {beast.stats.attack} · ARM {beast.stats.armor} · MOV {beast.stats.moveRange}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isActive || (!beast.tamed && campaign.dinarii < beast.costDinarii)}
                      onClick={() => {
                        const res = onAdoptOrTameBeast(beast.id);
                        setInteractionNotice(res.message);
                      }}
                      className="w-full py-1.5 px-3 rounded text-xs font-display uppercase tracking-wider border border-[#4A3E33] bg-[#1A1620] text-[#F5DBA0] hover:border-[#D4A44A] disabled:opacity-50 transition-colors"
                    >
                      {isActive
                        ? 'Active 3D Combat Companion'
                        : beast.tamed
                          ? 'Deploy in 3D Battle'
                          : `Adopt / Tame (${beast.costDinarii} DA)`}
                    </button>
                    {beast.tamed && (() => {
                      const isManaging = managePetId === beast.id;
                      const hasPartner = campaign.pets.some((p) => p.tamed && p.id !== beast.id);
                      const hasSplicing = hasTech(campaign, 'genetic_splicing');
                      const hasTradeNation = campaign.nations.some((n) => n.stance !== 'subjugated');
                      const hasWarStockActions =
                        hasPartner || hasSplicing || stage === 'hegemon' || EXPERIMENTAL_STRAINS.length > 0;
                      const hasJusticeActions =
                        !isActive || Boolean(campaign.dynasty.spouseName) || (hasTradeNation && !isActive);
                      const chip = 'px-1.5 py-0.5 rounded text-[9px] font-display uppercase leading-tight border';
                      const groupLabel = 'font-mono-num text-[8px] uppercase tracking-[0.18em] text-[#93A07E]';
                      return (
                        <div className="space-y-1.5">
                          <button
                            type="button"
                            data-testid={`menagerie-manage-${beast.id}`}
                            aria-expanded={isManaging}
                            aria-controls={`menagerie-actions-${beast.id}`}
                            onClick={() => setManagePetId((current) => (current === beast.id ? null : beast.id))}
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1 rounded border border-[#3B322B] bg-[#121016] text-[10px] font-display uppercase tracking-wider text-[#D4CBB8] hover:border-[#D4A44A] hover:text-[#F5DBA0] transition-colors"
                          >
                            <span>Manage</span>
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 10 6"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              className={`w-2 h-1.5 shrink-0 transition-transform ${isManaging ? 'rotate-180' : ''}`}
                            >
                              <path d="M1 1l4 4 4-4" />
                            </svg>
                          </button>
                          {isManaging && (
                            <div
                              id={`menagerie-actions-${beast.id}`}
                              data-testid={`menagerie-actions-${beast.id}`}
                              role="region"
                              aria-label={`${beast.name} actions`}
                              className="rounded border border-[#342C26] bg-[#0E0C11] px-2 py-1.5 space-y-1.5"
                            >
                              <div role="group" aria-label="Train &amp; Gear" className="space-y-1">
                                <div className={groupLabel}>Train &amp; Gear</div>
                                <div className="flex flex-wrap gap-1">
                                  <button type="button" onClick={() => onTrainBeast(beast.id)} className={`${chip} border-[#3DA68F] bg-[#132622] text-[#7CE0C9]`}>
                                    Train (50 DA)
                                  </button>
                                  <button type="button" onClick={() => onArmBeast(beast.id, 'iron_fang')} className={`${chip} border-[#3B322B] bg-[#121016] text-[#EAE1D0]`}>
                                    Arm: Iron Fang (60 DA)
                                  </button>
                                  <button type="button" onClick={() => onViewBeastLab3D(beast.id)} className={`${chip} border-[#B778D6] bg-[#1D1624] text-[#E6C7F5]`}>
                                    3D Lab
                                  </button>
                                </div>
                              </div>
                              {hasWarStockActions && (
                                <div role="group" aria-label="War-Stock" className="space-y-1">
                                  <div className={groupLabel}>War-Stock</div>
                                  <div className="flex flex-wrap gap-1">
                                    {(() => {
                                      const partner = campaign.pets.find((p) => p.tamed && p.id !== beast.id);
                                      return partner ? (
                                        <>
                                          <button type="button" onClick={() => onBreedBeasts(beast.id, partner.id)} className={`${chip} border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]`}>
                                            Breed w/ {partner.name.split(' ')[0]} (250 DA)
                                          </button>
                                          <button type="button" onClick={() => onCrossBreedBeasts(beast.id, partner.id)} className={`${chip} border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]`}>
                                            Cross-Breed (350 DA)
                                          </button>
                                        </>
                                      ) : null;
                                    })()}
                                    {hasSplicing && (
                                      <button type="button" onClick={() => onSpliceBeast(beast.id)} className={`${chip} border-[#3DA68F] bg-[#132622] text-[#7CE0C9]`}>
                                        Splice Genetics (180 DA)
                                      </button>
                                    )}
                                    {stage === 'hegemon' && (
                                      <button
                                        type="button"
                                        disabled={!isLegionReady(beast)}
                                        title={
                                          isLegionReady(beast)
                                            ? 'Clone this bred or mutated war-stock.'
                                            : 'Only bred (generation ≥ 1) or mutated stock can be cloned. Breed or expose the beast first.'
                                        }
                                        onClick={() => onCloneBeast(beast.id)}
                                        className={`${chip} border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] disabled:opacity-40 disabled:cursor-not-allowed`}
                                      >
                                        Clone (200 DA + 60 E)
                                      </button>
                                    )}
                                    {EXPERIMENTAL_STRAINS.map((st) => {
                                      const already = (beast.mutations ?? []).includes(`strain_${st.id}`);
                                      return (
                                        <button
                                          key={st.id}
                                          type="button"
                                          data-testid={`beast-experiment-${st.id}`}
                                          disabled={already || campaign.dinarii < st.costDinarii}
                                          title={`${st.description} (+${st.attackBonus} ATK, +${st.armorBonus} ARM, +${st.hpBonus} HP)`}
                                          onClick={() => onExperimentBeast(beast.id, st.id)}
                                          className={`${chip} border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] disabled:opacity-40 disabled:cursor-not-allowed`}
                                        >
                                          {already ? `${st.name} ✓` : `Experiment: ${st.name} (${st.costDinarii} DA)`}
                                        </button>
                                      );
                                    })}
                                    {stage === 'hegemon' && (
                                      <>
                                        <button type="button" onClick={() => onExposeBeast(beast.id, 'chemical')} className={`${chip} border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]`}>
                                          Chemical Bath (70 DA)
                                        </button>
                                        <button type="button" onClick={() => onExposeBeast(beast.id, 'genetic')} className={`${chip} border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]`}>
                                          Gene-Mod (130 DA)
                                        </button>
                                        <button type="button" onClick={() => onExposeBeast(beast.id, 'radioactive')} className={`${chip} border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]`}>
                                          Radiation (110 DA)
                                        </button>
                                      </>
                                    )}
                                    {hasSplicing && campaign.slaves.length > 0 && (
                                      <button type="button" onClick={() => onHybridBreedSentient(beast.id, campaign.slaves[0].id, 'slave')} className={`${chip} border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]`}>
                                        Hybrid w/ Slave: {campaign.slaves[0].name.split(' ')[0]} (300 DA)
                                      </button>
                                    )}
                                    {hasSplicing && campaign.dynasty.heirs.length > 0 && (
                                      <button type="button" onClick={() => onHybridBreedSentient(beast.id, campaign.dynasty.heirs[0].id, 'heir')} className={`${chip} border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]`}>
                                        Hybrid w/ Heir: {campaign.dynasty.heirs[0].name.split(' ')[0]} (300 DA)
                                      </button>
                                    )}
                                    {hasSplicing && campaign.dynasty.spouseName && campaign.dynasty.spouseAgentId && (
                                      <button type="button" onClick={() => onHybridBreedSentient(beast.id, campaign.dynasty.spouseAgentId as string, 'spouse')} className={`${chip} border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]`}>
                                        Hybrid w/ Spouse: {campaign.dynasty.spouseName.split(' ')[0]} (300 DA)
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}
                              {hasJusticeActions && (
                                <div role="group" aria-label="The House's Justice" className="space-y-1">
                                  <div className={groupLabel}>The House&apos;s Justice</div>
                                  <div className="flex flex-wrap gap-1">
                                    {!isActive && (
                                      <button type="button" onClick={() => onSellBeast(beast.id)} className={`${chip} border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]`}>
                                        Sell
                                      </button>
                                    )}
                                    {campaign.dynasty.spouseName && (
                                      <>
                                        <button type="button" onClick={() => setInteractionNotice(onExilePet(beast.id).message)} className={`${chip} border-[#3B322B] bg-[#121016] text-[#EAE1D0]`}>
                                          Exile
                                        </button>
                                        <button type="button" onClick={() => setInteractionNotice(onArenaPet(beast.id).message)} className={`${chip} border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]`}>
                                          Arena
                                        </button>
                                        <button type="button" onClick={() => setInteractionNotice(onTerminatePetInFrontOfFamily(beast.id).message)} className={`${chip} border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]`}>
                                          Terminate Before Family
                                        </button>
                                      </>
                                    )}
                                    {(() => {
                                      const nation = campaign.nations.find((n) => n.stance !== 'subjugated');
                                      return nation && !isActive ? (
                                        <button type="button" onClick={() => onTradeBeast(beast.id, nation.id)} className={`${chip} border-[#3B322B] bg-[#121016] text-[#EAE1D0]`}>
                                          Trade to {nation.name.split(' ')[0]}
                                        </button>
                                      ) : null;
                                    })()}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </section>
          )}
          {(arenaView === 'all' || arenaView === 'offices') && (
          <>
          <div className="lg:col-span-12">
            <ArenaCallingsPanel
              campaign={campaign}
              onTradeArenaCalling={onTradeArenaCalling}
              onStageArenaCalling={onStageArenaCalling}
            />
          </div>
          <div className="lg:col-span-12">
            <OfficePracticesPanel
              campaign={campaign}
              onPerformOfficePractice={onPerformOfficePractice}
            />
          </div>
          </>
          )}
        </div>
      )}

      {/* TAB 4: LIVE POLITY CHRONICLE */}
      {subTab === 'chronicle' && (() => {
        const targets = damnatioTargets(campaign);
        const strikes = damnatioStrikes(campaign);
        return (
          <div className="space-y-3">
            {(targets.length > 0 || strikes.length > 0) && (
              <section
                className="gothic-panel rounded-lg p-4 space-y-3"
                aria-labelledby="archive-sanction-heading"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#C89B54]">
                      Lex Atlantis · §5.3 Witness Chain · §14.2 Exemplum Infamiae
                    </p>
                    <h2
                      id="archive-sanction-heading"
                      className="font-display text-sm font-bold text-[#F5DBA0]"
                    >
                      The Archive's Sanction
                    </h2>
                  </div>
                  <span className="font-mono-num text-[10px] uppercase px-2 py-0.5 rounded border border-[#5B2A2A] bg-[#1F1215] text-[#F08E8E]">
                    Damnatio Memoriae · {DAMNATIO_COST_DA} DA
                  </span>
                </div>
                <p className="text-[11px] text-[#F0D7A8] leading-relaxed">
                  Only the Archivist, the Custos Umbrae or the Imperator may strike a name. The act costs{' '}
                  {DAMNATIO_COST_DA} DA from the purse to the fiscus and is allowed once per cycle. The
                  Witness Chain surfaces a strike {DAMNATIO_EXPOSURE_DELAY} cycles later; under State
                  Control ≥ {DAMNATIO_STATE_CONTROL_SHIELD} it stays silent.
                </p>

                <ul className="space-y-2">
                  {targets.map((target) => {
                    const reason = target.reasons[0] ?? null;
                    return (
                      <li
                        key={target.factionId}
                        className="rounded border border-[#2F2823] bg-[#131017] p-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-display text-sm font-bold text-[#F5DBA0]">
                              {target.leaderName}
                            </div>
                            <div className="text-[11px] text-[#A39887]">
                              {target.leaderTitle} · {target.factionName}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-[10px] text-[#D4A44A]">
                              INFLUENCE {target.influence}
                            </span>
                            <button
                              type="button"
                              disabled={!target.eligible}
                              aria-label={`Strike ${target.leaderName} from the archive (${DAMNATIO_COST_DA} DA)`}
                              title={reason ?? undefined}
                              onClick={() => {
                                const res = onApplyDamnatio(target.factionId);
                                if (!res.ok) setInteractionNotice(res.message);
                              }}
                              className="px-3 py-1.5 rounded border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] font-display text-[10px] uppercase tracking-wider hover:border-[#C45A5A] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              Strike the name · {DAMNATIO_COST_DA} DA
                            </button>
                          </div>
                        </div>
                        {!target.eligible && reason && (
                          <p className="mt-1 text-[11px] text-[#F08E8E]">{reason}</p>
                        )}
                      </li>
                    );
                  })}
                </ul>

                {strikes.length > 0 && (
                  <div className="pt-2 border-t border-[#342C26]">
                    <h3 className="font-mono-num text-[10px] uppercase tracking-wider text-[#D4A44A]">
                      The Witness Chain
                    </h3>
                    <ul className="mt-1.5 space-y-1.5">
                      {strikes.map(({ record, status }) => (
                        <li key={record.id} className="text-[11px] text-[#C6BAA6]">
                          <span className="text-[#F5DBA0]">{record.targetName}</span>
                          <span className="text-[#8C8173]">
                            {' '}
                            · {record.targetTitle} · struck in cycle {record.cycle} ·{' '}
                            {record.erasedEntryIds.length}{' '}
                            {record.erasedEntryIds.length === 1 ? 'entry' : 'entries'} erased
                          </span>
                          <span
                            className={
                              status === 'exposed'
                                ? 'text-[#F08E8E]'
                                : status === 'shielded'
                                  ? 'text-[#8AC4B8]'
                                  : 'text-[#D4A44A]'
                            }
                          >
                            {' '}
                            —{' '}
                            {status === 'exposed'
                              ? 'exposed — the chain remembers'
                              : status === 'shielded'
                                ? 'shielded — under total control the chain is silent'
                                : `sealed — surfaces in cycle ${record.exposesOnCycle}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            <div className="gothic-panel rounded-lg p-4 space-y-2.5 max-h-[600px] overflow-y-auto">
              {campaign.polityChronicle.map((item) => (
                <div key={item.id} className="rounded border border-[#2F2823] bg-[#131017] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num">
                    <span className="text-[#D4A44A]">
                      CYC {item.cycle} · TICK {item.tick} · {item.speakers.join(' & ')}
                    </span>
                    <span className="text-[#8AC4B8] uppercase">{item.clauseRef || item.kind}</span>
                  </div>
                  <div className="font-display text-sm font-bold text-[#F5DBA0] mt-1">{item.headline}</div>
                  <p className="text-xs text-[#C6BAA6] mt-1 leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      <RiteOfConsequence
        open={Boolean(stakesPrompt)}
        title={stakesPrompt?.title ?? ''}
        clause={stakesPrompt?.clause ?? ''}
        lines={stakesPrompt?.lines ?? []}
        confirmLabel={stakesPrompt?.confirmLabel ?? 'Seal the rite'}
        onConfirm={() => {
          const prompt = stakesPrompt;
          setStakesPrompt(null);
          prompt?.execute();
        }}
        onCancel={() => setStakesPrompt(null)}
      />
    </div>
  );
};
