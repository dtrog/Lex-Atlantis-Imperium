import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArmoryView } from './components/ArmoryView';
import { CharacterCustomizer } from './components/CharacterCustomizer';
import { CodexView, type CodexSection } from './components/CodexView';
import { CouncilView, GeneratedMission } from './components/CouncilView';
import { DemoWalkthroughOverlay } from './components/DemoWalkthroughOverlay';
import { EnvoyDrawer } from './components/EnvoyDrawer';
import { CompanionChatDrawer } from './components/CompanionChatDrawer';
import { EndingModal, EpilogueModal, PauseModal } from './components/GameModals';
import { HouseSigilIcon } from './components/GothicIcons';
import { ImperiumWorld3DView } from './components/ImperiumWorld3DView';
import type { WorldRiteOutcome } from './components/WorldRitesPanel';
import { PolityView } from './components/PolityView';
import { SaveLoadModal } from './components/SaveLoadModal';
import { SkillTreeView } from './components/SkillTreeView';
import { CombatArena3D } from './components/CombatArena3D';
import { TitleScreen } from './components/TitleScreen';
import { FullscreenToggle } from './components/FullscreenToggle';
import { WarTableView } from './components/WarTableView';
import { WorldDispatchInbox } from './components/WorldDispatchInbox';
import { applyAudienceOutcome, AudienceOutcome } from './game/audienceEngine';
import { audioEngine } from './game/audio';
import {
  CENSUS_AUDIT_THRESHOLD,
  CENSUS_FINE_CAP,
  applyCensusDeclaration,
  censusClassLabel,
  censusDocket,
  censusTierWord,
} from './game/censusEngine';
import { applyDamnatio } from './game/damnatioEngine';
import { getImperatorMood } from './game/imperatorTemperament';
import {
  civicRoleDuties,
  currentCivicRole,
  performCivicRoleDuty,
} from './game/civicRoleEngine';
import { executeMissionPlan } from './game/missionPlannerEngine';
import {
  abandonCursusChampionship,
  doseRacer,
  getCursusChampionship,
  getRaceRecord,
  interveneInRace,
  nominateCursusChampion,
  placeRaceBet,
  proclaimCursusChampionship,
  resolveRace,
  sabotageRacer,
  startRace,
  unleashHazard,
} from './game/raceEngine';
import { tavernForecast } from './game/tavernEngine';
import { musicEngine } from './game/musicEngine';
import { PunishmentCeremony } from './components/PunishmentCeremony';
import { RiteOfConsequence, diffConsequences, type RitePrompt } from './components/RiteOfConsequence';
import {
  CycleLedgerDigest,
  CyclePreflight,
  buildCycleDigest,
  captureCycleSnapshot,
  persistCycleDigest,
  type CycleDigest,
} from './components/CycleLedgerDigest';
import { BattleSummary, type BattleRoleReveal } from './components/BattleSummary';
import { BattleTransition } from './components/BattleTransition';
import {
  createInitialDemoResults,
  DEMO_WALKTHROUGH_STEPS,
  DemoMoralPath,
  DemoStepResult,
  executeDemoStep,
  randomDemoMoralPath,
} from './game/demoWalkthrough';
import {
  activateCompanionGuidance,
  buildCombatOutcome,
  createCombatEncounter,
  executeAbility,
  executeEnemyTurn,
  executeMove,
  executeNpcAlliesTurn,
  spendArenaDestabilisation,
  triggerSwarmOverwatch,
} from './game/combatEngine';
import {
  SPECTACLE_INTERVENTION_COSTS,
  interventionEntry,
  spectacleBuyMob,
  spectacleDose,
  spectacleRipClothes,
  spectacleSabotage,
  spectacleUnleashBeast,
  spectacleVerdict,
  type SpectacleBeast,
} from './game/spectacleInterventions';
import { gradeBout } from './game/spectacleGrade';
import { placeArenaWager, settleArenaWager } from './game/arenaWager';
import { advanceArenaShow, placeArenaShowLiveBet, startArenaShow } from './game/arenaShow';
import { isArenaShowMission, recordArenaTrialVerdict } from './game/arenaTrial';
// Wave 8 — Fight Plan setter lives alongside the Wave 7 show API.
import { setArenaShowPlan } from './game/arenaShow';
import { arenaAudio } from './game/arenaAudio';
import { brandChallengerChampion } from './game/championCourt';
import { openArenaSeason, stageArenaSeasonCard } from './game/arenaSeason';
import { applyArenaStipulation } from './game/arenaStipulations';
import { brandGladiatorRival } from './game/arenaRivals';
import {
  activeWorldDispatches,
  pendingWorldDispatchCount,
  respondToWorldDispatch,
  settleArenaChallenge,
  worldDispatchById,
} from './game/livingWorld/model';
import {
  acceptSwarmHandoff,
  applyLiveSwarmDeliberation,
  createCustomSwarm,
  dispatchPlayerSwarmDirective,
  launchSwarmOperation,
  runBftConsensus,
  setSwarmAutonomyMode,
} from './game/swarmEngine';
import {
  adoptOrTameBeast,
  ascendAsHeir,
  barterMarketItem,
  buyMarketItem,
  CitizenInteractionKind,
  courtAgent,
  designateHeir,
  dissolveMarriage,
  interactWithCitizen,
  performPurgatioRitual,
  proposeMarriage,
  requestMissionAllySupport,
  resolveFamilyArgument,
  resolveFamilyArgumentByChat,
  setActiveSlave,
  stealMarketItem,
  triggerFamilyArgument,
  tutorHeir,
  welcomeHeir,
} from './game/lifeSimEngine';
import { satisfySpouseDemand, disciplineSpouse, defySpouseDemand, bribeSpouse, attemptAdultery as attemptAdulteryCore, applyFamilyChatOutcome } from './game/spouseDynamics';
import {
  giveSpouseGift,
  complimentSpouse,
  helpSpouseCareer,
  zersetzSpouseRival,
  bribeSpouseSupervisor,
  commitSpouseToAsylum,
  clearSpouseStigma,
  exilePet,
  arenaPet,
  terminatePetInFrontOfFamily,
} from './game/familyRelationships';
import {
  answerVettingInquiry,
  applyForDoctrinalOffice,
  applyGeminiCollaboration,
  GeminiCollabPayload,
  getOfficeDef,
  issuePolityDirective,
  stepAutonomousPolityManual,
  vetNewAutonomousCitizen,
  vetCitizenCandidate,
  requestNewIdentity,
} from './game/polityEngine';
import { replenishImperatorPopulation, vetImperatorCandidate } from './game/imperatorReplenish';
import { callCitizenRoleService } from './game/civicRolesEngine';
import {
  advanceGlobalCycle,
  ALL_IMPERIAL_LAWS,
  applyCombatOutcome,
  applyGeopoliticalNewsEvents,
  craftRecipe,
  createInitialCampaign,
  generateStandingMissions,
  declareAlliance,
  declareWar,
  dictateLineageLaw,
  repealLineageLaw,
  applyImperialDictate,
  repealImperialDictate,
  resolveInterrogation,
  accuseOfCrime,
  enactPunishment,
  lodgeProvocatio,
  resolveProvocatio,
  conductSlaveRaid,
  grantCitizenship,
  marrySlave,
  argueWithCompanion,
  fightWithCompanion,
  threatenCompanion,
  accuseCompanion,
  endCompanionship,
  chooseCompanion,
  decreeChildPunishmentAsImperator,
  imperatorDictatesPunishment,
  bargainWithImperator,
  obeyImperialMandate,
  draftImperialLaw,
  repealImperialLaw,
  draftTargetedCustomLaw,
  getEffectiveLawCost,
  hasLegislativeAuthority,
  LAW_PETITION_FEE,
  petitionLaw,
  equipItem,
  establishTradeRoute,
  maximizeTradeRoutes,
  TRADE_ROUTE_COST,
  executeShadowScheme,
  executeSpyMission,
  firstBloodAftermath,
  instructSleeperCell,
  activateSleeperCell,
  plantSleeperCell,
  investInFiveYearPlan,
  leverageRivalScandal,
  resolveNarrativeChoice,
  resolveNewsCounterAction,
  uncoverRivalScandal,
  unlockSkillNode,
} from './game/strategyEngine';
import type { FirstBloodAftermath } from './game/strategyEngine';
import {
  researchTech,
  expandPowerPlant,
  exchangeTech,
  exchangeEnergy,
  sabotageFacility,
  corruptDataCenters,
  overthrowGovernment,
  spreadDoctrine,
} from './game/diplomacyEngine';
import { fortifyInfrastructure } from './game/infrastructureThreats';
import {
  startLanguageForge,
  forgeLanguageStep,
  adoptLinguaFranca,
} from './game/languageForgeEngine';
import {
  councilEnactsLaw,
  proposeThreatMission,
} from './game/strategicCounselEngine';
import {
  assignSlaveToWork,
  disciplineSlave,
  killSlave,
  sellSlave,
  buySlave,
  buySlaveGrain,
  setSlaveRationPolicy,
  tradeSlave,
} from './game/slaveEconomyEngine';
import { sellFamilyMember } from './game/familySale';
import {
  borrowPersonal,
  repayPersonalDebt,
  borrowImperial,
  repayImperialDebt,
  transferToPersonal,
  transferToImperial,
} from './game/financeEngine';
import { capturePrisoner, interrogatePrisoner, makeExample, beastInterrogation, applyTortureAct, TORTURE_TECHNIQUES, tortureDungeonRoster } from './game/tortureEngine';
import { spreadPropaganda, applyZersetzung, adjustStateControl } from './game/propagandaEngine';
import { sealChanceryVeil, declineChanceryVeil } from './game/chanceryVeil';
import { conductSurveillanceSweep } from './game/stateSecurityEngine';
import { enslaveInmate, tortureInmate, experimentOnInmate, developWonderWeapon, deployWonderWeapon } from './game/psychwarEngine';
import { chooseEugenicsTraits, terminateUnfitHeir, enslaveUnfitHeir, terminateUnfitLineage, sentenceUnfitToOrphanage } from './game/eugenicsEngine';
import { abolishEugenics, emancipateSlaves, democratizeSociety, rehabilitateInmate, dischargeInmate, humanitarianAid, proposeAlliance, tryOwnOfficers, pardonPrisoners } from './game/benevolenceEngine';
import { infiltrateGovernment, rewriteForeignLaws, swayPublicOpinion } from './game/infiltrationEngine';
import { experimentGenetics } from './game/eugenicsGeneticsEngine';
import { declareAtlantisReligion, declareImperatorGod, proclaimDivus } from './game/religionEngine';
import { disposeRemains, disposeAllRemains } from './game/undertakerEngine';
import { takeUpWarProfession } from './game/warProfessionEngine';
import {
  applyArenaCallingBoon,
  arenaCallingOffer,
  performArenaCallingTrade,
  recordArenaCallingSpectacle,
} from './game/arenaCallings';
import { applySubjectPsychologyToEncounter, performOfficePractice } from './game/officePractices';
import { buyArenaWeapon, equipArenaWeapon, unequipArenaWeapon, isHybridBeast } from './game/arenaGear';
import { treatArenaWounds } from './game/arenaWounds';
import { trainArenaFighter } from './game/arenaTraining';
import { enrollInMadchen } from './game/madchenEngine';
import {
  addJungenGangBrother,
  enrollInJungen,
  graduateJungenIfReady,
  performJungenRite,
  treatJungeDarkness,
  type JungenRiteProof,
} from './game/jungenEngine';
import { jungeStrike, jungeTargetList, rollJungeDarkness } from './game/jungeTargetOps';
import { jungenStageVictim } from './game/jungenStageVictim';
import { doseJungeVice } from './game/jungenOperations';
import { jungenLedgeCrossed, jungenMissionCueFor, jungenSeizureCuesIn, type JungenMissionEvent } from './game/jungenAudio';
import {
  applyJungenMissionGroundwork,
  ensureJungenMissionBoard,
  jungenMissionBoardLock,
  outbidJungenMission,
  resolveJungenMission,
} from './game/jungenMissionBoard';
import { performMadchenOperation, rollMadchenBloodlust, type MadchenOperationKind } from './game/madchenOperations';
import { madchenTargetList, performMadchenExecution } from './game/madchenExecutions';
import { stageRequest, type StageRequest, type StageRequestInput } from './game/worldStageDirector';
import {
  madchenStrikeFn,
  type SchoolStrikeMethod,
  type SchoolStrikeOptions,
} from './components/SchoolStrikePanel';
import { complimentHeir, bribeHeir, giftHeir } from './game/heirInteractions';
import { hireFamilyPsychiatrist, dismissFamilyPsychiatrist, requestFamilyIntervention } from './game/familyPsychiatrist';
import { madchenStrikeSceneForExecution, madchenStrikeSceneForOperation, type MadchenStrikeScene } from './game/madchenStrikeCine';
import { madchenFirstBloodOpponent, madchenRiteBoutSetup, resolveFirstBloodLaunch } from './game/madchenBloodRites';
import { spawnOperative, dismissOperative, directOperative } from './game/operativeEngine';
import { trainBeast, breedBeasts } from './game/beastArenaEngine';
import { armBeast, exposeBeast, crossBreedBeasts, sellBeast, tradeBeast, beastAppearance, spliceBeastGenetics, hybridBreedSentient, cloneBeast, deployLegioSuperorganico, feedLegioOnState, feedLegioOnEnemies, feedLegioOnCivilians, releaseFeralLegio, runBeastExperiment, type BeastAppearance } from './game/beastLabEngine';
import { RaceTrack3D } from './components/RaceTrack3D';
import { TechTreeModal } from './components/TechTreeModal';
import { CompanionGuideModal } from './components/CompanionGuideModal';
import { CampaignObjectivesPanel } from './components/CampaignObjectivesPanel';
import NewPlayerPathPanel from './components/NewPlayerPathPanel';
import { CommandPalette, type CommandPaletteAction } from './components/CommandPalette';
import { FieldManualModal } from './components/FieldManualModal';
import {
  type CampaignObjective,
  canAccessStageFeature,
  canAccessStageTheater,
  deriveProgressionStage,
  getAllowedPolitySubTabsForStage,
  getAllowedTheatersForStage,
  getGuidedNextStep,
  hasResearchInstrument,
} from './game/progressionGuide';
import { canLaunchCombatMission } from './game/actionGating';
import { ImperialBriefingModal } from './components/ImperialBriefingModal';
import { acceptImperialMission, acknowledgeMissionResult, declineImperialMission } from './game/imperialMissionEngine';
import { Interrogation3D } from './components/Interrogation3D';
import { BeastBreeding3D } from './components/BeastBreeding3D';
import { EugenicsExperiment3D, type EugenicsCinematicScene } from './components/EugenicsExperiment3D';
import { DomusCeremony3D } from './components/DomusCeremony3D';
import {
  announceDomusCeremony,
  ceremonyForAdultery,
  ceremonyForDiscipline,
  ceremonyForSlaveOrder,
  subscribeDomusCeremony,
  type DomusCeremonyScene,
} from './game/domusCeremony';
import { DeedCinematic3D } from './components/DeedCinematic3D';
import { MadchenStrikeCinematic3D } from './components/MadchenStrikeCinematic3D';
import {
  announceDeedCinematic,
  deedCinematicScene,
  statusCinematicScene,
  subscribeDeedCinematic,
  takeFreshDeeds,
  type DeedCinematicScene,
} from './game/deedCinematic';
import { nocturneLedger } from './game/nocturneStory';
import { Zersetzung3D } from './components/Zersetzung3D';
import { TortureDungeon3D } from './components/TortureDungeon3D';
import { BeastZoo3D } from './components/BeastZoo3D';
import { SlaveRanch3D } from './components/SlaveRanch3D';
import {
  hasAnySavedGame,
  loadGameFromSlot,
  loadMostRecentSave,
  SaveGamePayload,
  saveGameToSlot,
} from './game/saveSystem';
import {
  ActiveTheater,
  ArchitectProposal,
  ArenaBetKind,
  ArenaCallingId,
  OfficePracticeId,
  ArenaShowPlanId,
  ArenaWeaponId,
  AutonomousMissionKind,
  CampaignState,
  CharacterProfile,
  CombatState,
  CombatVisualEvent,
  DoctrinalOfficeId,
  GameScreen,
  GeopoliticalNewsEvent,
  HeirDoctrineFocus,
  ImperialLaw,
  JungenMindRiteKind,
  JungenMissionMethod,
  MissionType,
  NationState,
  Prisoner,
  RaceBetKind,
  RaceHazardKind,
  RaceInterventionKind,
  SpectacleInterventionEntry,
  SpectacleInterventionKind,
  SubstanceId,
  WorldArenaLaunch,
} from './game/types';
import {
  applyArchitectProposal,
  repairCampaignAnomalies,
  triggerInstalledFeature,
  uninstallInstalledFeature,
} from './game/worldArchitect';

const DEFAULT_PROFILE: CharacterProfile = {
  name: 'Valerius Corvus',
  gender: 'male',
  roleId: 'arbitrator',
  companionId: 'sentinel',
  sigilId: 'aquila',
  traitIds: ['ascetic_jurist', 'silver_tongued'],
};

/**
 * Visual-event history cap for a single bout. Wave 7 real-time shows run
 * 15–18 s and easily emit more than 60 events, so the old cap dropped the
 * opening exchanges that feed the barker, the crowd and the grade. The
 * intervention ledger keeps its own smaller cap (60).
 */
export const BOUT_EVENT_CAP = 300;

/** Ledger kinds for the pre-existing dose/sabotage verbs (they predate the union). */
const DOSE_LEDGER_KIND: Record<
  'alcohol' | 'soma' | 'nectar' | 'dust',
  SpectacleInterventionKind
> = {
  alcohol: 'dose_alcohol',
  soma: 'dose_soma',
  nectar: 'dose_nectar',
  dust: 'dose_dust',
};
const SABOTAGE_LEDGER_KIND: Record<
  'chemical' | 'alcohol' | 'comfort',
  SpectacleInterventionKind
> = {
  chemical: 'sabotage_chemical',
  alcohol: 'sabotage_alcohol',
  comfort: 'sabotage_comfort',
};
/** What the dose verb spends: tavern stock costs DA, vice compounds come from supply. */
const DOSE_LEDGER_COST: Record<'alcohol' | 'soma' | 'nectar' | 'dust', number> = {
  alcohol: 25,
  soma: 0,
  nectar: 0,
  dust: 0,
};
/** What the sabotage verb spends (mirrors spectacleSabotage's own table). */
const SABOTAGE_LEDGER_COST: Record<'chemical' | 'alcohol' | 'comfort', number> = {
  chemical: 120,
  alcohol: 120,
  comfort: 150,
};

/**
 * Scroll to and briefly highlight the Stage 1 Trial of Spirit panel when a
 * guided CTA routes the player to Polity during vetting (no sub-tab exists yet,
 * so the CTA would otherwise land with no visible target).
 */
function spotlightVettingTrial() {
  window.setTimeout(() => {
    const panel = document.querySelector<HTMLElement>('[data-testid="vetting-trial-panel"]');
    if (!panel) return;
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const originalOutline = panel.style.outline;
    const originalOffset = panel.style.outlineOffset;
    panel.style.outline = '2px solid #D4A44A';
    panel.style.outlineOffset = '4px';
    window.setTimeout(() => {
      panel.style.outline = originalOutline;
      panel.style.outlineOffset = originalOffset;
    }, 1600);
  }, 60);
}

/**
 * Bring the living 3D city into view when a guided CTA already points at
 * world3d (the old CTA set the same theater and visibly did nothing).
 */
function spotlightWorld3D() {
  window.setTimeout(() => {
    const world = document.querySelector<HTMLElement>('[data-testid="world3d-view"]');
    if (!world) return;
    world.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const originalOutline = world.style.outline;
    const originalOffset = world.style.outlineOffset;
    world.style.outline = '2px solid #D4A44A';
    world.style.outlineOffset = '4px';
    window.setTimeout(() => {
      world.style.outline = originalOutline;
      world.style.outlineOffset = originalOffset;
    }, 1600);
  }, 80);
}

const GUIDE_ANCHORS = new Set([
  'household-hub-panel',
  'domus-heir-card',
  'madchen-blood-rites',
  'madchen-operations-panel',
  'jungen-panel',
  'jungen-mission-board',
  'civic-instruments',
  'civic-role-panel',
]);

/**
 * A guided CTA can name an in-page target. Wait for the theater/sub-tab to
 * mount (it may take a frame or two), then bring that target to the middle of
 * the viewport. Unknown anchors are ignored, never turned into selectors.
 */
function scrollGuideAnchor(anchor: string | undefined) {
  if (!anchor || !GUIDE_ANCHORS.has(anchor)) return;
  const tryScroll = (attempt: number) => {
    const target = document.querySelector<HTMLElement>(`[data-testid="${anchor}"]`);
    // A target inside a hidden Domus sub-tab is mounted but unreachable; keep
    // waiting for the owning panel to reveal it instead of scrolling nowhere.
    if (target && target.offsetParent !== null) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (attempt < 40) window.setTimeout(() => tryScroll(attempt + 1), 60);
  };
  window.setTimeout(() => tryScroll(0), 120);
}

function playJungenMissionCue(event: JungenMissionEvent): void {
  const cue = jungenMissionCueFor(event);
  if (cue === 'playWhisper') audioEngine.playWhisper();
  else audioEngine.playJungenCue(cue);
}

export default function App() {
  const autostart =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1';

  const [savedExists, setSavedExists] = useState<boolean>(() => hasAnySavedGame());
  const [saveModalOpen, setSaveModalOpen] = useState<boolean>(false);
  const [saveModalMode, setSaveModalMode] = useState<'both' | 'load_only'>('both');
  const [systemToast, setSystemToast] = useState<string | null>(null);
  const [punishmentCeremony, setPunishmentCeremony] = useState<{
    offenderName: string;
    clause: string;
    mode: 'beasts' | 'harsher';
  } | null>(null);
  // Irreversible acts pass through one rite overlay before the engine runs.
  const [ritePrompt, setRitePrompt] = useState<RitePrompt | null>(null);
  // The cycle ledger: pre-flight warning, then the settled-cycle digest.
  const [cycleDigest, setCycleDigest] = useState<CycleDigest | null>(null);
  const [cyclePreflight, setCyclePreflight] = useState<{ warning: string } | null>(null);
  const [battleSummary, setBattleSummary] = useState<{
    victory: boolean;
    xpEarned: number;
    dinariiEarned: number;
    levelBefore: number;
    levelAfter: number;
    skillPointsGained: number;
    newMaxAp: number;
    roleReveal?: BattleRoleReveal | null;
    /** Wave-95: the Mädchen bout's heir-side story, derived from the settled campaign pair. */
    aftermath?: FirstBloodAftermath | null;
  } | null>(null);
  const [race3DOpen, setRace3DOpen] = useState<boolean>(false);
  const [techTreeOpen, setTechTreeOpen] = useState<boolean>(false);
  const [companionGuideOpen, setCompanionGuideOpen] = useState<boolean>(false);
  const [fieldManualOpen, setFieldManualOpen] = useState<boolean>(false);
  const [imperialBriefingOpen, setImperialBriefingOpen] = useState<boolean>(false);
  const [companionSeed, setCompanionSeed] = useState<{ text: string; nonce: number } | null>(null);
  const lastOfferedMissionRef = useRef<string | null>(null);
  const [guidePolityTab, setGuidePolityTab] = useState<'citizens' | 'swarm' | 'lineage' | 'arena' | 'offices' | 'culturae' | 'chronicle' | null>(null);
  const [civicFocusRequest, setCivicFocusRequest] = useState<{ dutyId: string; nonce: number } | null>(null);
  const civicFocusNonceRef = useRef(0);
  // PolityView reports back once it has applied a guided sub-tab, so the request
  // is one-shot and cannot re-apply over the player's later manual choices.
  const consumeGuidePolityTab = useCallback(() => setGuidePolityTab(null), []);
  const [interrogation3D, setInterrogation3D] = useState<{ prisonerName: string; techniqueId: string } | null>(null);
  const [zersetzung3D, setZersetzung3D] = useState<{ targetName: string; techniqueId: string; techniqueName: string } | null>(null);
  const [tortureDungeon3D, setTortureDungeon3D] = useState<{ techniqueId?: string; prisonerName?: string } | null>(null);
  const [beastZoo3D, setBeastZoo3D] = useState<boolean>(false);
  const [slaveRanch3D, setSlaveRanch3D] = useState<boolean>(false);
  const [beastLab3D, setBeastLab3D] = useState<{
    parentAName: string;
    parentAColors: BeastAppearance;
    parentBName: string;
    parentBColors: BeastAppearance;
    progenyName: string;
    progenyColors: BeastAppearance;
    mode: 'breed' | 'crossbreed';
  } | null>(null);
  const [eugenicsCinematic, setEugenicsCinematic] = useState<EugenicsCinematicScene | null>(null);
  const [domusCeremony, setDomusCeremony] = useState<DomusCeremonyScene | null>(null);
  useEffect(() => subscribeDomusCeremony((scene) => setDomusCeremony(scene)), []);
  const [deedCinematic, setDeedCinematic] = useState<DeedCinematicScene | null>(null);
  // Wave 108 — the Mädchen's strike cinema (an execution or operation just landed).
  const [strikeCine, setStrikeCine] = useState<MadchenStrikeScene | null>(null);
  const deedQueueRef = useRef<DeedCinematicScene[]>([]);
  const deedCinematicOpenRef = useRef(false);
  const heavyOverlayRef = useRef(false);
  useEffect(() => {
    heavyOverlayRef.current = !!(eugenicsCinematic || domusCeremony);
  }, [eugenicsCinematic, domusCeremony]);
  useEffect(() => subscribeDeedCinematic((scene) => {
    if (heavyOverlayRef.current || deedCinematicOpenRef.current) {
      deedQueueRef.current.push(scene);
    } else {
      deedCinematicOpenRef.current = true;
      setDeedCinematic(scene);
    }
  }), []);
  const flushDeedQueue = () => {
    const next = deedQueueRef.current.shift();
    if (next) {
      deedCinematicOpenRef.current = true;
      setDeedCinematic(next);
    } else {
      deedCinematicOpenRef.current = false;
      setDeedCinematic(null);
    }
  };
  // The Censor's Ledger: announce a brand only when its id first enters the
  // ledger. Existing ids never re-fire after a rerender, reorder or save load.
  const seenDeedIdsRef = useRef<Set<string> | null>(null);
  // Household status: someone fell to the bottle.
  const householdAlcoholicRef = useRef(false);
  const [screen, setScreen] = useState<GameScreen>(autostart ? 'playing' : 'title');
  // A clean start (and the autostart/dev boot) lands in the living 3D city.
  // The title flow's startNewCampaign also sets world3d explicitly.
  const [theater, setTheater] = useState<ActiveTheater>(() => (autostart ? 'world3d' : 'polity'));
  const [battleTransition, setBattleTransition] = useState<'enter' | 'exit' | null>(null);
  const previousTheaterRef = useRef<ActiveTheater>('polity');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  useEffect(() => {
    const onCommandPaletteKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onCommandPaletteKey);
    return () => window.removeEventListener('keydown', onCommandPaletteKey);
  }, []);
  const [campaign, setCampaign] = useState<CampaignState>(() => createInitialCampaign(DEFAULT_PROFILE));
  // The Censor's Ledger: announce a brand for each newly earned deed once.
  useEffect(() => {
    const deeds = campaign.deeds ?? [];
    if (!seenDeedIdsRef.current) {
      seenDeedIdsRef.current = new Set(deeds.map((deed) => deed.id));
      return;
    }
    const fresh = takeFreshDeeds(deeds, seenDeedIdsRef.current);
    for (const deed of fresh) announceDeedCinematic(deedCinematicScene(deed, campaign.notoriety));
  }, [campaign.deeds, campaign.notoriety]);
  // Household status: someone fell to the bottle.
  useEffect(() => {
    const dependents = nocturneLedger(campaign).alcoholDependents;
    if (dependents > 0 && !householdAlcoholicRef.current) {
      householdAlcoholicRef.current = true;
      announceDeedCinematic(statusCinematicScene('alcoholic', campaign.cycle, campaign.notoriety));
    } else if (dependents <= 0) {
      householdAlcoholicRef.current = false;
    }
  }, [campaign, campaign.cycle, campaign.notoriety]);
  // Auto-open the Imperial Briefing the first time a new mission is offered.
  useEffect(() => {
    const m = campaign.assignedMission;
    if (m && m.status === 'offered' && lastOfferedMissionRef.current !== m.id) {
      lastOfferedMissionRef.current = m.id;
      setImperialBriefingOpen(true);
    }
  }, [campaign.assignedMission]);

  const [combat, setCombat] = useState<CombatState | null>(null);
  // Bumped on every loaded save payload so a mounted arena can rebase one-shot
  // cues (Crowd Surge) without replaying a beat that belongs to the saved past.
  const [combatLoadEpoch, setCombatLoadEpoch] = useState(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [sandboxContinued, setSandboxContinued] = useState<boolean>(false);
  // Bout telemetry: the raw event stream and intervention ledger feed the
  // barker, the crowd meter, the grade and the wager projection. Both are
  // capped and mirrored onto CombatState (Wave 6) so a mid-bout save/reload
  // restores the same story. They are single-bout state: cleared on conclude.
  const [boutEvents, setBoutEvents] = useState<CombatVisualEvent[]>([]);
  const [spectacleLedger, setSpectacleLedger] = useState<SpectacleInterventionEntry[]>([]);
  const [worldInboxOpen, setWorldInboxOpen] = useState<boolean>(false);

  // --- Ambient music director (layered, mood-adaptive procedural score) ---
  useEffect(() => {
    const startMusic = () => {
      musicEngine.start();
      musicEngine.setMuted(muted);
    };
    // Browsers require a user gesture before audio can begin.
    window.addEventListener('pointerdown', startMusic, { once: true });
    window.addEventListener('keydown', startMusic, { once: true });
    return () => {
      window.removeEventListener('pointerdown', startMusic);
      window.removeEventListener('keydown', startMusic);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    musicEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    musicEngine.setMood(screen === 'title' ? 'title' : theater);
  }, [screen, theater]);

  useEffect(() => () => musicEngine.stop(), []);

  // Dynamically synthesized Gemini AI laws & missions
  const [extraLaws, setExtraLaws] = useState<ImperialLaw[]>([]);
  const [generatedMissions, setGeneratedMissions] = useState<GeneratedMission[]>([]);

  // Context-Aware Envoy & Google Maps Agent Drawer
  const [envoyOpen, setEnvoyOpen] = useState<boolean>(false);
  const [envoyMode, setEnvoyMode] = useState<'advisor' | 'swarm' | 'maps' | 'llm'>('advisor');
  const [focusedNationForMaps, setFocusedNationForMaps] = useState<NationState | null>(null);

  // Interactive Live Demo Walkthrough & Full-Feature Test Coverage state
  const [demoActive, setDemoActive] = useState<boolean>(false);
  const [demoPlaying, setDemoPlaying] = useState<boolean>(false);
  const [demoStepIndex, setDemoStepIndex] = useState<number>(0);
  const [demoSpeed, setDemoSpeed] = useState<1 | 2 | 4>(1);
  const [demoCompleted, setDemoCompleted] = useState<boolean>(false);
  const [demoResults, setDemoResults] = useState<DemoStepResult[]>(() => createInitialDemoResults());
  const [demoPolityTab, setDemoPolityTab] = useState<
    'citizens' | 'swarm' | 'lineage' | 'arena' | 'offices' | 'culturae' | 'chronicle' | null
  >(null);
  const [demoCouncilTab, setDemoCouncilTab] = useState<
    'audience' | 'politics' | 'laws' | 'history' | 'codex' | null
  >(null);
  // One-shot request to open a specific Council tab (e.g. from the Polity CTA).
  const [councilTabRequest, setCouncilTabRequest] = useState<
    'audience' | 'politics' | 'laws' | 'history' | 'codex' | null
  >(null);
  const [codexSection, setCodexSection] = useState<CodexSection>('companion');
  const [demoRevealAdvice, setDemoRevealAdvice] = useState<boolean>(false);
  const demoMoralPathRef = useRef<DemoMoralPath>('good');
  const preDemoSnapshotRef = useRef<{
    screen: GameScreen;
    theater: ActiveTheater;
    campaign: CampaignState;
    combat: CombatState | null;
    extraLaws: ImperialLaw[];
  } | null>(null);
  const demoStateRef = useRef<{ campaign: CampaignState; combat: CombatState | null }>({
    campaign,
    combat,
  });
  demoStateRef.current = { campaign, combat };
  // Wave 7: synchronous latest-state refs for the real-time arena rAF tick.
  // Repeated tick calls inside one frame must each see the previous call's
  // committed combat (setState is async), so the tick handler writes these
  // before scheduling a render and every render re-syncs them.
  const campaignRef = useRef(campaign);
  const combatRef = useRef<CombatState | null>(combat);
  campaignRef.current = campaign;
  combatRef.current = combat;
  const lastArenaToastRef = useRef<{ message: string; at: number } | null>(null);
  const lastArenaAutosaveRef = useRef(0);

  // Sync document.body.dataset.state strictly to the Game State Machine
  useEffect(() => {
    const mapped = screen === 'customize' ? 'title' : screen;
    document.body.dataset.state = mapped;
  }, [screen]);

  // Clamp active theater whenever progression stage changes outside live Demo playback
  useEffect(() => {
    if (screen !== 'playing' || demoActive) return;
    // War is playable again at Magistrate rank. Old saves and tampered payloads
    // that ask for the War Table before that stage still resume in the city.
    if (theater === 'wartable' && !canAccessStageTheater(campaign, 'wartable', Boolean(combat))) {
      setTheater(canAccessStageTheater(campaign, 'world3d', Boolean(combat)) ? 'world3d' : 'polity');
      return;
    }
    if (!canAccessStageTheater(campaign, theater, Boolean(combat))) {
      setTheater('polity');
    }
  }, [screen, demoActive, campaign, theater, combat]);

  // FF7-style swirl transition whenever the city hands off to a battle and
  // when the tactical field hands control back to the walkable world.
  useEffect(() => {
    if (screen !== 'playing') {
      previousTheaterRef.current = theater;
      return;
    }
    const wasCombat = previousTheaterRef.current === 'combat';
    const isCombat = theater === 'combat';
    if (isCombat && !wasCombat) {
      setBattleTransition('enter');
      audioEngine.playBattleCall();
    } else if (!isCombat && wasCombat) setBattleTransition('exit');
    previousTheaterRef.current = theater;
  }, [screen, theater]);

  const showToast = useCallback((msg: string) => {
    setSystemToast(msg);
    window.setTimeout(() => {
      setSystemToast((prev) => (prev === msg ? null : prev));
    }, 4200);
  }, []);

  /** Accumulate a combat state's new visual events into the bout stream. */
  const appendBoutEvents = useCallback((next: CombatState) => {
    const events = next.lastActionEvents ?? [];
    if (events.length === 0) return;
    setBoutEvents((prev) => [...prev, ...events].slice(-BOUT_EVENT_CAP));
  }, []);

  // Wave 6: keep the same capped arrays on CombatState so autosave, F5 and a
  // page reload carry the barker/crowd/grade/wager story with the bout. The
  // reference guard means this effect settles after one pass — it never
  // re-triggers itself or a render loop.
  useEffect(() => {
    setCombat((prev) => {
      if (!prev) return prev;
      if (prev.boutEvents === boutEvents && prev.spectacleLedger === spectacleLedger) return prev;
      return {
        ...prev,
        boutEvents: boutEvents.slice(-BOUT_EVENT_CAP),
        spectacleLedger,
      };
    });
  }, [boutEvents, spectacleLedger]);

  // Defensive save view: the mirror effect lands the same arrays on `combat`
  // right after they change; this merged object also covers the frame before
  // that effect commits, so autosave / F5 / manual saves never drop telemetry.
  const savedCombat = useMemo<CombatState | null>(
    () =>
      combat
        ? { ...combat, boutEvents: boutEvents.slice(-BOUT_EVENT_CAP), spectacleLedger }
        : null,
    [combat, boutEvents, spectacleLedger]
  );

  // Graded show quality: computed ONCE here and passed down to the arena. It is
  // the single source of truth for the verdict card AND for settlement.
  const spectacleGrade = useMemo(
    () =>
      combat && combat.missionType === 'gladiator_games'
        ? gradeBout({
            combat,
            campaign,
            events: boutEvents,
            interventions: spectacleLedger,
            card: combat.spectatorBout,
          })
        : null,
    [combat, campaign, boutEvents, spectacleLedger]
  );

  // Living-world deps are built inline so the engine never imports this file.
  const livingWorldDeps = useMemo(
    () => ({
      stage: deriveProgressionStage(campaign),
      createStandingMission: (nationId: string, cycle: number) => {
        const nation = campaign.nations.find((n) => n.id === nationId);
        return nation ? (generateStandingMissions([nation], cycle, 1)[0] ?? null) : null;
      },
    }),
    [campaign]
  );

  // Latest autosave flush, refreshed on every state change so a pagehide handler
  // can persist without re-subscribing.
  const autosaveFlushRef = useRef<(() => void) | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);

  // Persist autosave, debounced: a synchronous localStorage write on every
  // campaign/combat change janks the UI, and quota failures previously vanished.
  useEffect(() => {
    if (screen !== 'playing') {
      autosaveFlushRef.current = null;
      return;
    }
    autosaveFlushRef.current = () => {
      const res = saveGameToSlot('autosave', campaign, savedCombat, theater, extraLaws);
      if (res.ok) setSavedExists(true);
      else showToast(res.error ?? 'Autosave failed: browser storage is unavailable.');
    };
    if (autosaveTimerRef.current !== null) window.clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = window.setTimeout(() => {
      autosaveTimerRef.current = null;
      autosaveFlushRef.current?.();
    }, 700);
    return () => {
      if (autosaveTimerRef.current !== null) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
    };
  }, [campaign, savedCombat, theater, extraLaws, screen, showToast]);

  // Flush the pending autosave when the tab is hidden or closed so the last
  // state change is not lost inside the debounce window.
  useEffect(() => {
    const flush = () => autosaveFlushRef.current?.();
    const onPageHide = () => flush();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const applyLoadedPayload = useCallback(
    (payload: SaveGamePayload, notice: string) => {
      audioEngine.playSealStamp();
      // Loading a ledger is not earning a brand: mark every loaded deed as
      // already seen, and drop any old cinematic/queue from the prior campaign.
      seenDeedIdsRef.current = new Set((payload.campaign.deeds ?? []).map((deed) => deed.id));
      deedQueueRef.current = [];
      deedCinematicOpenRef.current = false;
      setDeedCinematic(null);
      householdAlcoholicRef.current = true;
      setCampaign(payload.campaign);
      setCombat(payload.combat);
      setCombatLoadEpoch((epoch) => epoch + 1);
      setTheater(payload.combat ? 'combat' : payload.theater);
      setExtraLaws(payload.extraLaws ?? []);
      setSandboxContinued(Boolean(payload.campaign.endingReached));
      // Wave 6: mid-bout telemetry rides on the saved CombatState. Legacy
      // payloads have no arrays — fall back to [] (and keep the caps).
      setBoutEvents(
        Array.isArray(payload.combat?.boutEvents)
          ? (payload.combat?.boutEvents ?? []).slice(-BOUT_EVENT_CAP)
          : []
      );
      setSpectacleLedger(
        Array.isArray(payload.combat?.spectacleLedger)
          ? (payload.combat?.spectacleLedger ?? []).slice(-60)
          : []
      );
      setScreen('playing');
      setSavedExists(true);
      showToast(notice);
    },
    [showToast]
  );

  // Trigger the terminal Ending modal automatically if a defeat ending is reached.
  useEffect(() => {
    if (campaign.endingReached && !sandboxContinued && screen === 'playing') {
      audioEngine.playDefeat();
      setScreen('gameover');
    }
  }, [campaign.endingReached, sandboxContinued, screen]);

  // Continue the reign past a milestone epilogue (never terminal).
  const continueFromEpilogue = useCallback(() => {
    const id = campaign.pendingEpilogue;
    if (!id) return;
    setCampaign((prev) => ({
      ...prev,
      pendingEpilogue: null,
      epiloguesReached: [...(prev.epiloguesReached ?? []), id],
    }));
  }, [campaign.pendingEpilogue]);

  // Declared before the long-lived objective click handler; assigned below once
  // launchCombatMission's current campaign closure is available.
  const arenaTrialLauncherRef = useRef<() => void>(() => {});
  const handleSelectObjective = useCallback(
    (objective: CampaignObjective) => {
      audioEngine.playClick();
      setFieldManualOpen(false);
      if (objective.arenaTrial) {
        arenaTrialLauncherRef.current();
        return;
      }
      if (objective.opensTechTree && !hasResearchInstrument(campaign)) {
        setGuidePolityTab(null);
        showToast(
          'Research is the Archivist instrument. Hold an Archivist office — Archivist, Scientist, Chemist, Psychiatrist, Eugenicist or Libitinarius — to open the Officina Scientiae.',
        );
        return;
      }
      if (objective.opensTechTree) {
        setGuidePolityTab(null);
        if (canAccessStageTheater(campaign, 'world3d', Boolean(combat))) {
          setTheater('world3d');
        }
        setTechTreeOpen(true);
        return;
      }
      const objectiveTheater: ActiveTheater = objective.theater;
      if (!canAccessStageTheater(campaign, objectiveTheater, Boolean(combat))) {
        setGuidePolityTab(null);
        setTheater('polity');
        return;
      }
      if (objective.focusDutyId) {
        civicFocusNonceRef.current += 1;
        setCivicFocusRequest({ dutyId: objective.focusDutyId, nonce: civicFocusNonceRef.current });
      }
      if (objective.theater === 'polity') {
        const allowedSubs = getAllowedPolitySubTabsForStage(deriveProgressionStage(campaign));
        const safeSub =
          objective.politySubTab && allowedSubs.includes(objective.politySubTab)
            ? objective.politySubTab
            : null;
        // Clear first, then set on the next tick: a repeated click on the same
        // objective must still drive the tab, and a lingering value must not
        // keep overriding the player's own sub-tab choices.
        setGuidePolityTab(null);
        if (safeSub) {
          window.setTimeout(() => setGuidePolityTab(safeSub), 0);
        }
        setTheater('polity');
        // The vetting objective targets the Trial of Spirit panel, which has no
        // sub-tab yet — scroll to and flash it so the CTA visibly lands.
        if (!safeSub && deriveProgressionStage(campaign) === 'vetting') {
          spotlightVettingTrial();
        }
        scrollGuideAnchor(objective.anchor);
        return;
      }
      setGuidePolityTab(null);
      setTheater(objectiveTheater);
      if (objectiveTheater === 'world3d') spotlightWorld3D();
      scrollGuideAnchor(objective.anchor);
    },
    [campaign, combat, showToast]
  );

  // Advance one Imperial Cycle and surface a single in-fiction telegraph when a
  // deferred atrocity debt (Debitum Cruentum) comes due this cycle, so +Cycle
  // has a visible consequence instead of silently resolving the debt.
  // Settle one cycle and record what moved. The snapshot is taken BEFORE the
  // pipeline runs because advanceGlobalCycle may mutate nested state; comparing
  // live objects after the call could under-report or report nothing at all.
  const performAdvance = useCallback(() => {
    const snapshot = captureCycleSnapshot(campaign);
    const next = advanceGlobalCycle(campaign);
    // Wave 146 — the digest is kept with the campaign: a cold load reopens it
    // from the Jungen ledger panel, not from a transient piece of state.
    const digest = buildCycleDigest(snapshot, next);
    setCycleDigest(digest);
    setCampaign(persistCycleDigest(next, digest));
    // Wave 125 — the seizure is written by the cycle, never by the strike:
    // its 2.45 s sting is played once here, after the ledger has moved.
    if (jungenSeizureCuesIn(campaign, next).length > 0) {
      audioEngine.playJungenCue('jungen_seizure');
    }
    const debtDue = (campaign.atrocityDebts ?? []).some((d) => (d.dueCycle ?? 0) <= campaign.cycle + 1);
    if (debtDue) showToast('A debt came due: the wronged remember.');
  }, [campaign, showToast]);

  // Advance one Imperial Cycle. A narrowed eye or a debt due is foreseen before
  // the cycle turns — never discovered afterwards in the digest.
  const advanceCycle = useCallback(() => {
    const debtDue = (campaign.atrocityDebts ?? []).some((d) => (d.dueCycle ?? 0) <= campaign.cycle + 1);
    const narrowedEye = (campaign.alignment?.tyranny ?? 0) >= 25;
    if (debtDue || narrowedEye) {
      setCyclePreflight({
        warning: debtDue
          ? 'A debt of blood comes due this cycle: the wronged will present their bill, and the Chancery will record how you answer.'
          : 'The court’s eye has narrowed. Cross the cycle and the Chancery will take note of what it sees.',
      });
      return;
    }
    performAdvance();
  }, [campaign, performAdvance]);

  const startNewCampaign = useCallback((profile: CharacterProfile) => {
    audioEngine.playSealStamp();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    seenDeedIdsRef.current = null;
    deedQueueRef.current = [];
    deedCinematicOpenRef.current = false;
    setDeedCinematic(null);
    setCampaign(createInitialCampaign(profile));
    setCombat(null);
    // F5: transient bout telemetry is per-campaign, never inherited by the next
    // dynasty. The ledger feeds the barker/crowd meter and the world inbox is
    // chrome, so both must be cleared alongside the campaign swap.
    setBoutEvents([]);
    setSpectacleLedger([]);
    setWorldInboxOpen(false);
    // World-first: a clean Enter Imperium lands in the living 3D city, where
    // Examinator-III's in-world Trial of Spirit waits at the Gate.
    setTheater('world3d');
    setSandboxContinued(false);
    setScreen('playing');
  }, []);

  const resumeSavedCampaign = useCallback(() => {
    const payload = loadMostRecentSave();
    if (!payload) {
      startNewCampaign(DEFAULT_PROFILE);
      return;
    }
    applyLoadedPayload(payload, `Resumed "${payload.label}".`);
  }, [startNewCampaign, applyLoadedPayload]);

  // Execute one live Demo Walkthrough step + real UI navigation + live /api/llm-config check
  const runDemoStepAtIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(DEMO_WALKTHROUGH_STEPS.length - 1, index));
      const spec = DEMO_WALKTHROUGH_STEPS[clamped];
      const startedAt = performance.now();

      setDemoStepIndex(clamped);
      setDemoResults((prev) =>
        prev.map((r, i) => (i === clamped ? { ...r, status: 'running' } : r))
      );

      const { campaign: curCampaign, combat: curCombat } = demoStateRef.current;
      const out = executeDemoStep(spec.id, curCampaign, curCombat, undefined, demoMoralPathRef.current);

      setCampaign(out.campaign);
      setCombat(out.combat);
      setScreen('playing');
      setTheater(spec.ui.theater);
      setDemoPolityTab(spec.ui.politySubTab ?? null);
      setDemoCouncilTab(spec.ui.councilTab ?? null);
      if (spec.ui.codexSection) setCodexSection(spec.ui.codexSection);
      setDemoRevealAdvice(Boolean(spec.ui.revealCompanionAdvice));
      setEnvoyOpen(Boolean(spec.ui.envoyOpen));
      if (spec.ui.envoyMode) setEnvoyMode(spec.ui.envoyMode);
      setSaveModalOpen(Boolean(spec.ui.saveModalOpen));

      const allPassed = out.assertions.length > 0 && out.assertions.every((a) => a.passed);
      const elapsed = Math.max(1, Math.round(performance.now() - startedAt));

      setDemoResults((prev) =>
        prev.map((r, i) =>
          i === clamped
            ? {
                ...r,
                status: allPassed ? 'passed' : 'failed',
                assertions: out.assertions,
                summaryNote: out.summaryNote,
                durationMs: elapsed,
              }
            : r
        )
      );

      // Step 9 (multi_llm_config): also perform real live HTTP check against /api/llm-config
      if (spec.id === 'multi_llm_config') {
        fetch('/api/llm-config')
          .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
          .then(({ ok, d }) => {
            const liveCheckPassed =
              ok &&
              Array.isArray(d?.providers) &&
              d.providers.some((p: { id?: string }) => p.id === 'gemini');
            setDemoResults((prev) =>
              prev.map((r, i) => {
                if (i !== clamped) return r;
                const nextAssertions = [
                  ...r.assertions.filter((a) => !a.label.startsWith('Live /api/llm-config')),
                  {
                    label: 'Live /api/llm-config Endpoint Verified',
                    passed: liveCheckPassed,
                    detail: liveCheckPassed
                      ? `HTTP 200 · Active: ${d.activeProvider}/${d.activeModel} (${d.providers.length} providers)`
                      : 'Failed to reach /api/llm-config',
                  },
                ];
                return {
                  ...r,
                  status: nextAssertions.every((a) => a.passed) ? 'passed' : 'failed',
                  assertions: nextAssertions,
                };
              })
            );
          })
          .catch(() => {
            // Keep deterministic checks intact if offline
          });
      }

      if (clamped === DEMO_WALKTHROUGH_STEPS.length - 1) {
        setDemoCompleted(true);
        setDemoPlaying(false);
        audioEngine.playVictory();
      } else {
        audioEngine.playClick();
      }
    },
    []
  );

  const startDemoWalkthrough = useCallback(() => {
    audioEngine.playSealStamp();
    preDemoSnapshotRef.current = {
      screen,
      theater,
      campaign,
      combat,
      extraLaws,
    };
    demoMoralPathRef.current = randomDemoMoralPath();
    setDemoResults(createInitialDemoResults());
    setDemoCompleted(false);
    setDemoActive(true);
    setDemoPlaying(true);
    setSaveModalOpen(false);
    setEnvoyOpen(false);
    runDemoStepAtIndex(0);
  }, [screen, theater, campaign, combat, extraLaws, runDemoStepAtIndex]);

  // Auto-advance timer while demo is playing
  useEffect(() => {
    if (!demoActive || !demoPlaying || demoCompleted) return;
    const spec = DEMO_WALKTHROUGH_STEPS[demoStepIndex];
    if (!spec) return;
    const delay = Math.max(900, Math.round(spec.durationMs / demoSpeed));
    const timer = window.setTimeout(() => {
      if (demoStepIndex < DEMO_WALKTHROUGH_STEPS.length - 1) {
        runDemoStepAtIndex(demoStepIndex + 1);
      } else {
        setDemoCompleted(true);
        setDemoPlaying(false);
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [demoActive, demoPlaying, demoCompleted, demoStepIndex, demoSpeed, runDemoStepAtIndex]);

  const exitDemoKeepState = useCallback(() => {
    setDemoActive(false);
    setDemoPlaying(false);
    setEnvoyOpen(false);
    showToast('Demo Walkthrough ended — continuing with the enriched campaign state.');
  }, [showToast]);

  const exitDemoRestoreState = useCallback(() => {
    const snap = preDemoSnapshotRef.current;
    setDemoActive(false);
    setDemoPlaying(false);
    setEnvoyOpen(false);
    setSaveModalOpen(false);
    if (snap) {
      setCampaign(snap.campaign);
      setCombat(snap.combat);
      setTheater(snap.theater);
      setExtraLaws(snap.extraLaws);
      setScreen(snap.screen);
    }
  }, []);

  // Only the world's “Enter the Real-Time Show” owns this first-show theatre
  // request. Comparing the object identity prevents a later unrelated arena
  // from inheriting the flag after a combat tick has replaced the object.
  const arenaTheatreEntryRef = useRef<CombatState | null>(null);
  // One-shot request from the world-launched show back to the arena terrace.
  const [arenaReturnFocusRequest, setArenaReturnFocusRequest] = useState<{ landmarkId: 'gladiators'; nonce: number } | null>(null);
  const arenaReturnFocusNonceRef = useRef(0);
  // Wave 118 Lane B — the citadel stage. A landed deed opens ONE one-shot
  // stage in the walking world (camera travel to the site, the beat, restore)
  // instead of a detached overlay. The world view consumes it and calls
  // onStageRequestHandled; the nonce makes every deed a fresh stage.
  const [worldStageRequest, setWorldStageRequest] = useState<StageRequest | null>(null);
  const worldStageNonceRef = useRef(0);
  const openWorldStage = useCallback((input: Omit<StageRequestInput, 'nonce'>) => {
    // The deed click also unlocks the arena audio graph; the stage's cues fire
    // later on the beat clock with atMs 0 (missionAudio.ts:323).
    arenaAudio.unlock();
    worldStageNonceRef.current += 1;
    const reducedMotion =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;
    setWorldStageRequest(stageRequest({ ...input, reducedMotion, nonce: worldStageNonceRef.current }));
    // Wave 197 — a stage requested from the Polity screen must bring the 3D
    // theatre forward; before this the request was set and never seen.
    setTheater('world3d');
  }, []);
  // Wave 197 — a mission answers several targets: play their stages one after another.
  const worldStageQueueRef = useRef<Omit<StageRequestInput, 'nonce'>[]>([]);
  const openWorldStageSequence = useCallback(
    (inputs: Omit<StageRequestInput, 'nonce'>[]) => {
      if (inputs.length === 0) return;
      worldStageQueueRef.current = inputs.slice(1);
      openWorldStage(inputs[0]);
    },
    [openWorldStage]
  );
  const handleWorldStageHandled = useCallback(() => {
    const next = worldStageQueueRef.current.shift();
    if (next) openWorldStage(next);
    else setWorldStageRequest(null);
  }, [openWorldStage]);
  const launchCombatMission = useCallback(
    (nationId: string, missionType: MissionType, bonusDinarii = 0, swarmId?: string, theatreOnOpen = false) => {
      if (!demoActive) {
        const gate = canLaunchCombatMission(campaign, missionType);
        if (!gate.allowed) {
          showToast(gate.reason ?? 'This combat engagement is not yet unlocked at your current stage.');
          return;
        }
      }
      const nation = campaign.nations.find((n) => n.id === nationId) ?? campaign.nations[0];
      audioEngine.playSealStamp();
      const encounter = createCombatEncounter(nation, missionType, campaign, {
        swarmId: swarmId ?? null,
        bonusDinarii,
      });
      setBoutEvents([]);
      setSpectacleLedger([]);
      if (isArenaShowMission(missionType)) {
        try {
          arenaAudio.unlock();
        } catch {
          // Audio is a nicety; the show must launch even without Web Audio.
        }
      }
      // Wave 7: every Amphitheatrum card is a real-time auto-resolved show.
      // Non-arena missions keep the turn-based opening ally exchange.
      const started = isArenaShowMission(missionType)
        ? startArenaShow(encounter, campaign)
        : executeNpcAlliesTurn(encounter, campaign);
      // The origin travels on the combat state so a tick cannot lose it.
      // Only the Amphitheatrum's hallowed real card returns to its terrace;
      // the vetting trial goes back to the world at the inquiry prompt.
      const shown = theatreOnOpen && isArenaShowMission(missionType)
        ? (missionType === 'gladiator_games'
            ? { ...started, arenaOrigin: 'world3d' as const }
            : { ...started })
        : started;
      arenaTheatreEntryRef.current = shown === started ? null : shown;
      setBoutEvents((shown.lastActionEvents ?? []).slice(-BOUT_EVENT_CAP));
      setCombat(shown);
      setTheater('combat');
    },
    [campaign, demoActive, showToast]
  );
  arenaTrialLauncherRef.current = () => {
    launchCombatMission(campaign.nations[0].id, 'arena_trial', 0, undefined, true);
  };

  const launchSpectatorArena = useCallback(() => {
    if (!demoActive) {
      const gate = canLaunchCombatMission(campaign, 'gladiator_games');
      if (!gate.allowed) {
        showToast(gate.reason ?? 'This combat engagement is not yet unlocked at your current stage.');
        return;
      }
    }
    const nation = campaign.nations[0];
    audioEngine.playSealStamp();
    const encounter = createCombatEncounter(nation, 'gladiator_games', campaign, {
      spectator: true,
    });
    setBoutEvents([]);
    setSpectacleLedger([]);
    // The retinue fights without the sovereign in the one real-time show style.
    try {
      arenaAudio.unlock();
    } catch {
      // Audio is a nicety; the show must launch even without Web Audio.
    }
    const started = startArenaShow(encounter, campaign);
    setBoutEvents((started.lastActionEvents ?? []).slice(-BOUT_EVENT_CAP));
    setCombat(started);
    setTheater('combat');
  }, [campaign, demoActive, showToast]);

  const launchSpectatorBout = useCallback(
    (
      category: 'ludi_asyli' | 'captivi_arena' | 'unterkind_practice' | 'poultry_spectacle' | 'monstrum_match' | 'pram_spectacle' | 'cruelty_match' | 'hybrid_spectacle',
      calling?: ArenaCallingId,
      subjectId?: string,
      madchenId?: string
    ) => {
      if (!demoActive) {
        const gate = canLaunchCombatMission(campaign, 'gladiator_games');
        if (!gate.allowed) {
          showToast(gate.reason ?? 'This combat engagement is not yet unlocked at your current stage.');
          return false;
        }
      }
      // Ludi Unterkind fields the player's own Mädchen; the Unterkind is the
      // victim, never the fighter. W2-MADCHEN-FIRSTBLOOD-01: the card, the
      // blood-rite CTA and this launcher share ONE resolver, so the girl named
      // on screen is always the girl who steps onto the sand. Without an
      // enrolled Mädchen the bout refuses instead of falling back to a child.
      const requestedMadchenId =
        category === 'unterkind_practice' && typeof madchenId === 'string' && madchenId.length > 0
          ? madchenId
          : undefined;
      const madchenLaunch =
        category === 'unterkind_practice' ? resolveFirstBloodLaunch(campaign, requestedMadchenId) : undefined;
      const madchen = madchenLaunch?.ok
        ? campaign.dynasty.heirs.find((h) => h.id === madchenLaunch.heirId)
        : undefined;
      if (category === 'unterkind_practice' && !madchen) {
        showToast(madchenLaunch?.reason ?? 'Enrol a daughter in the Atlantis Mädchen first.');
        return false;
      }
      const unterkind = category === 'unterkind_practice' ? undefined : (campaign.unterkind ?? [])[0];
      // A calling can name exactly which subject enters its show. When it
      // does, never silently substitute someone else; a stale id rejects the
      // launch so the player sees the refusal and the card refreshes.
      const hasSubject = typeof subjectId === 'string' && subjectId.length > 0;
      const selectedInmate = hasSubject
        ? campaign.asylumInmates.find((i) => i.id === subjectId)
        : undefined;
      const selectedPrisoner = hasSubject
        ? campaign.prisoners.find((p) => p.id === subjectId)
        : undefined;
      const selectedUnterkind = hasSubject
        ? (campaign.unterkind ?? []).find((u) => u.id === subjectId)
        : undefined;
      const selectedSpliced = hasSubject
        ? campaign.slaves.find(
            (s) => s.id === subjectId && (s.geneticTier ?? 0) >= 2 && s.health > 0
          )
        : undefined;
      const inmate = hasSubject ? selectedInmate : campaign.asylumInmates[0];
      const prisoner = hasSubject ? selectedPrisoner : campaign.prisoners[0];
      // Ludi Monstrorum: tier-2+ spliced stock is loosed against a chimeric horror.
      const spliced =
        category === 'monstrum_match'
          ? hasSubject
            ? selectedSpliced
            : campaign.slaves.find((s) => (s.geneticTier ?? 0) >= 2 && s.health > 0)
          : undefined;
      // Supplicium Gallinaceum: the condemned are thrown to the roosters. Any
      // institutionalized or captive body will do for the crowd's farce.
      const poultryFighter =
        category === 'poultry_spectacle'
          ? hasSubject
            ? selectedInmate
              ? { kind: 'asylum' as const, id: selectedInmate.id, name: selectedInmate.name }
              : selectedPrisoner
                ? { kind: 'prisoner' as const, id: selectedPrisoner.id, name: selectedPrisoner.name }
                : selectedUnterkind
                  ? { kind: 'unterkind' as const, id: selectedUnterkind.id, name: selectedUnterkind.name }
                  : null
            : campaign.asylumInmates[0]
              ? { kind: 'asylum' as const, id: campaign.asylumInmates[0].id, name: campaign.asylumInmates[0].name }
              : campaign.prisoners[0]
                ? { kind: 'prisoner' as const, id: campaign.prisoners[0].id, name: campaign.prisoners[0].name }
                : (campaign.unterkind ?? [])[0]
                  ? {
                      kind: 'unterkind' as const,
                      id: (campaign.unterkind ?? [])[0].id,
                      name: (campaign.unterkind ?? [])[0].name,
                    }
                  : null
          : null;
      // Wave 31 — The Gilded Pram: the first living slave is wheeled out in
      // the gilded pram; The Red Sand Mandate takes the first war captive; The
      // Colossus Trial looses the first tamed hybrid beast.
      const pramSlave =
        category === 'pram_spectacle'
          ? (campaign.slaves.find((s) => s.health > 0) ?? campaign.slaves[0])
          : undefined;
      const hybridBeast =
        category === 'hybrid_spectacle' ? campaign.pets.find((p) => p.tamed && isHybridBeast(p)) : undefined;
      const fighter =
        madchen
          ? {
              kind: 'madchen' as const,
              id: madchen.id,
              name: madchen.name,
              heirId: madchen.id,
            }
          : category === 'ludi_asyli' && inmate
            ? { kind: 'asylum' as const, id: inmate.id, name: inmate.name }
            : category === 'captivi_arena' && prisoner
              ? { kind: 'prisoner' as const, id: prisoner.id, name: prisoner.name }
              : category === 'poultry_spectacle'
                ? poultryFighter
                : category === 'monstrum_match' && spliced
                  ? { kind: 'slave' as const, id: spliced.id, name: spliced.name }
                  : category === 'pram_spectacle' && pramSlave
                    ? { kind: 'slave' as const, id: pramSlave.id, name: pramSlave.name }
                    : category === 'cruelty_match' && prisoner
                      ? { kind: 'prisoner' as const, id: prisoner.id, name: prisoner.name }
                      : category === 'hybrid_spectacle' && hybridBeast
                        ? { kind: 'beast' as const, id: hybridBeast.id, name: hybridBeast.name }
                        : unterkind
                          ? { kind: 'unterkind' as const, id: unterkind.id, name: unterkind.name }
                          : null;
      if (!fighter) {
        showToast('No one from that roster is available for the sand.');
        return false;
      }
      // First Blood's opponent is explicitly the Ludi's male Unterkind. Other
      // Unterkinder keep their own recorded sex; no blanket recast here.
      // Wave 105 — the next blood rite decides the card: Second Blood fields
      // the Mädchen vs two Unterkind (2-vs-1); Third Blood a beast and three
      // Unterkind. Everything else keeps the single First Blood opponent.
      const riteBout = madchen ? madchenRiteBoutSetup(campaign, madchen.id) : null;
      const firstBloodVictim = madchen && !riteBout ? madchenFirstBloodOpponent(campaign) : undefined;
      const victim =
        fighter.kind === 'madchen' && firstBloodVictim
          ? {
              kind: 'unterkind' as const,
              id: firstBloodVictim.id,
              name: firstBloodVictim.name,
              gender: firstBloodVictim.gender,
            }
          : undefined;
      const nation = campaign.nations[0];
      audioEngine.playSealStamp();
      const spectatorBout = riteBout
        ? { category, fighter, bloodRite: riteBout.bloodRite, victims: riteBout.victims }
        : { category, fighter, victim };
      let encounter = createCombatEncounter(nation, 'gladiator_games', campaign, {
        spectator: true,
        spectatorBout,
      });
      encounter = applySubjectPsychologyToEncounter(encounter, campaign, fighter.id);
      if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling);
      setBoutEvents([]);
      setSpectacleLedger([]);
      try {
        arenaAudio.unlock();
      } catch {
        // Audio is a nicety; the show must launch even without Web Audio.
      }
      const started = startArenaShow(encounter, campaign);
      setBoutEvents((started.lastActionEvents ?? []).slice(-BOUT_EVENT_CAP));
      setCombat(started);
      setTheater('combat');
      return true;
    },
    [campaign, demoActive, showToast]
  );

  const launchOwnFighterBout = useCallback(
    (
      category: 'beast_venatio' | 'child_ludus' | 'spouse_arena' | 'slave_ludus',
      fighterId?: string,
      calling?: ArenaCallingId,
      /**
       * Multi-combatant card builder (arena own-fighter options only):
       * party = extra household fighter ids beside the lead; opponents =
       * the opposing card the player chose. Omitted on every single-fighter
       * button, which keeps its old card untouched.
       */
      card?: {
        party?: string[];
        opponents?: Array<{ kind: 'asylum_wolf' | 'arena_lion' | 'murmillo' | 'retiarius' | 'barbarian_warlord' }>;
      }
    ) => {
      if (!demoActive) {
        const gate = canLaunchCombatMission(campaign, 'gladiator_games');
        if (!gate.allowed) {
          showToast(gate.reason ?? 'This combat engagement is not yet unlocked at your current stage.');
          return false;
        }
      }
      const fighter =
        category === 'beast_venatio'
          ? (() => {
              const pet = campaign.pets.find((p) => p.id === campaign.activePetId && p.tamed);
              return pet ? { kind: 'beast' as const, id: pet.id, name: pet.name } : null;
            })()
          : category === 'child_ludus'
            ? (() => {
                const heir = campaign.dynasty.heirs.find((h) => h.id === fighterId) ?? campaign.dynasty.heirs[0];
                return heir ? { kind: 'child' as const, id: heir.id, name: heir.name, heirId: heir.id } : null;
              })()
            : category === 'spouse_arena'
              ? (() => {
                  const agentId = campaign.dynasty.spouseAgentId;
                  const name = campaign.dynasty.spouseName;
                  return agentId && name ? { kind: 'spouse' as const, id: agentId, name } : null;
                })()
              : (() => {
                  const slave = campaign.slaves.find((s) => s.id === fighterId) ?? campaign.slaves[0];
                  return slave ? { kind: 'slave' as const, id: slave.id, name: slave.name } : null;
                })();
      if (!fighter) {
        showToast('No one from your roster is available for the sand.');
        return false;
      }
      const nation = campaign.nations[0];
      // Party members ride the same roster the lead came from: slaves on the
      // Slave Games card, heirs (and the consort as lead) on a family card.
      const party = (card?.party ?? [])
        .filter((id) => id !== fighter.id)
        .map((id) => {
          if (category === 'slave_ludus') {
            const slave = campaign.slaves.find((s) => s.id === id);
            return slave ? { kind: 'slave' as const, id: slave.id, name: slave.name } : null;
          }
          const heir = campaign.dynasty.heirs.find((h) => h.id === id);
          return heir ? { kind: 'child' as const, id: heir.id, name: heir.name, heirId: heir.id } : null;
        })
        .filter((m): m is NonNullable<typeof m> => Boolean(m))
        .filter((m, i, arr) => arr.findIndex((x) => x.id === m.id) === i);
      const opponents = (card?.opponents ?? []).slice(0, 5);
      audioEngine.playSealStamp();
      let encounter = createCombatEncounter(nation, 'gladiator_games', campaign, {
        spectator: true,
        spectatorBout: {
          category,
          fighter,
          ...(party.length > 0 ? { party } : {}),
          ...(opponents.length > 0 ? { opponents } : {}),
        },
      });
      encounter = applySubjectPsychologyToEncounter(encounter, campaign, fighter.id);
      if (calling) encounter = applyArenaCallingBoon(encounter, campaign, calling);
      setBoutEvents([]);
      setSpectacleLedger([]);
      try {
        arenaAudio.unlock();
      } catch {
        // Audio is a nicety; the show must launch even without Web Audio.
      }
      const started = startArenaShow(encounter, campaign);
      setBoutEvents((started.lastActionEvents ?? []).slice(-BOUT_EVENT_CAP));
      setCombat(started);
      setTheater('combat');
      return true;
    },
    [campaign, demoActive, showToast]
  );

  /** Wave 12–14 — the arena callings: one trade deal and one spectacle per cycle. */
  const tradeArenaCalling = useCallback(
    (id: ArenaCallingId, preferredTradeAssetId?: string) => {
      const res = performArenaCallingTrade(campaign, id, preferredTradeAssetId);
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      setCampaign(res.state);
      showToast(res.message);
    },
    [campaign, showToast]
  );

  const stageArenaCalling = useCallback(
    (id: ArenaCallingId, preferredSpectacleAssetId?: string) => {
      const offer = arenaCallingOffer(campaign, id, undefined, preferredSpectacleAssetId);
      if (!offer.spectacle.available) {
        showToast(offer.spectacle.reason);
        return;
      }
      let launched = false;
      if (id === 'breeder') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);
      else if (id === 'psychiatrist') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);
      else if (id === 'executioner') launched = launchSpectatorBout('poultry_spectacle', id, offer.spectacle.assetId);
      else if (id === 'eugenicist') launched = launchSpectatorBout('monstrum_match', id, offer.spectacle.assetId);
      else if (id === 'chemist') launched = launchSpectatorBout('captivi_arena', id, offer.spectacle.assetId);
      else if (id === 'libitinarius') launched = launchSpectatorBout('ludi_asyli', id, offer.spectacle.assetId);
      else if (id === 'beastmaster') launched = launchOwnFighterBout('beast_venatio', undefined, id);
      else if (id === 'slaver' && offer.spectacle.assetId) {
        launched = launchOwnFighterBout('slave_ludus', offer.spectacle.assetId, id);
      }
      if (!launched) return;
      const recorded = recordArenaCallingSpectacle(campaign, id, offer.spectacle.assetId);
      if (recorded.ok) setCampaign(recorded.state);
    },
    [campaign, launchSpectatorBout, launchOwnFighterBout, showToast]
  );

  /** Wave 16 — playable Doctrinal Office practica; the engine gates office/cycle/costs. */
  const performOfficePracticeAction = useCallback(
    (officeId: OfficePracticeId, protocolId: string, subjectId: string) => {
      const res = performOfficePractice(campaign, officeId, protocolId, subjectId);
      if (!res.ok) {
        showToast(res.message);
        return { ok: false, message: res.message };
      }
      setCampaign(res.state);
      showToast(res.message);
      return { ok: true, message: res.message };
    },
    [campaign, showToast]
  );

  /**
   * W2-H — Three Dark Verbs: the world view's `onWorldSentence` callback.
   * The Sentence at the Carnifex's Dais routes through the existing office
   * practice handler: Executioner → Public Example on the first war captive.
   */
  const performWorldSentence = useCallback(
    (subjectId: string): WorldRiteOutcome =>
      performOfficePracticeAction('executioner', 'public_example', subjectId),
    [performOfficePracticeAction]
  );

  /**
   * W2-H — Three Dark Verbs: the world view's `onWorldWhisper` callback.
   * The Whisper uses the existing Zersetzung engine (and its exact Council
   * gate): Rumor Seeding against a rival legation — 60 DA, influence −9,
   * Shadow +3. Returns the outcome so WorldRitesPanel can echo it inline.
   */
  const performWorldWhisper = useCallback(
    (rivalId: string): WorldRiteOutcome => {
      const res = applyZersetzung(campaign, rivalId, 'rival_faction', 'rumor_seeding');
      if (!res.ok) {
        showToast(res.message);
        return { ok: false, message: res.message };
      }
      setCampaign(res.state);
      showToast(res.message);
      return { ok: true, message: res.message };
    },
    [campaign, showToast]
  );

  /**
   * W2-H — spread into <ImperiumWorld3DView> below. The lead's world-view
   * integration adds these two optional props to ImperiumWorld3DViewProps
   * and forwards them to <WorldRitesPanel onWorldSentence onWorldWhisper>.
   * Spreading a typed object keeps App type-safe even before that prop pair
   * lands in the view; the handlers then go live with no further App edit.
   */
  const worldRiteCallbacks = {
    onWorldSentence: performWorldSentence,
    onWorldWhisper: performWorldWhisper,
  };

  /** Open a living-world arena challenge (C6) as a normal Gladiator Games bout. */
  const launchWorldArenaChallenge = useCallback(
    (launch: WorldArenaLaunch) => {
      if (!demoActive) {
        const gate = canLaunchCombatMission(campaign, 'gladiator_games');
        if (!gate.allowed) {
          showToast(gate.reason ?? 'This combat engagement is not yet unlocked at your current stage.');
          return;
        }
      }
      const nation = campaign.nations.find((n) => n.id === launch.nationId) ?? campaign.nations[0];
      if (!nation) {
        showToast('No nation answers the challenge.');
        return;
      }
      audioEngine.playSealStamp();
      const encounter = createCombatEncounter(nation, 'gladiator_games', campaign, {});
      // Champion's Court: the named challenger becomes the strongest enemy on the card.
      const branded = brandChallengerChampion(encounter, launch.challengerName);
      const ready: CombatState = { ...branded, livingWorldChallengeId: launch.challengeId };
      setBoutEvents([]);
      setSpectacleLedger([]);
      try {
        arenaAudio.unlock();
      } catch {
        // Audio is a nicety; the show must launch even without Web Audio.
      }
      const started = startArenaShow(ready, campaign);
      setBoutEvents((started.lastActionEvents ?? []).slice(-BOUT_EVENT_CAP));
      setCombat(started);
      setTheater('combat');
    },
    [campaign, demoActive, showToast]
  );

  /** Proclaim a new Ludus Magni season (Wave 6). No combat is launched. */
  const handleOpenArenaSeason = useCallback(() => {
    const res = openArenaSeason(campaign);
    if (!res.ok) {
      showToast(res.message || 'The Ludus Magni cannot be proclaimed yet.');
      return;
    }
    audioEngine.playSealStamp();
    setCampaign(res.campaign);
    showToast(res.message);
  }, [campaign, showToast]);

  /**
   * Stage a patron card or the Grand Munus, then launch a real gladiator_games
   * bout shaped by the stipulation and the named rival. Both are applied once,
   * before the opening ally turn, and the card metadata is carried across it.
   */
  const launchArenaSeasonCard = useCallback(
    (target: { kind: 'patron'; requestId: string } | { kind: 'finale' }) => {
      if (!demoActive) {
        const gate = canLaunchCombatMission(campaign, 'gladiator_games');
        if (!gate.allowed) {
          showToast(gate.reason ?? 'This combat engagement is not yet unlocked at your current stage.');
          return;
        }
      }
      const res = stageArenaSeasonCard(campaign, target);
      if (!res.ok || !res.launch) {
        showToast(res.message);
        return;
      }
      const launch = res.launch;
      const stagedCampaign = res.campaign;
      const rival = stagedCampaign.arenaSeason?.rivals.find((r) => r.id === launch.rivalId);
      const nation =
        (rival?.nationId
          ? stagedCampaign.nations.find((n) => n.id === rival.nationId)
          : undefined) ?? stagedCampaign.nations[0];
      if (!rival || !nation) {
        showToast('The rival champion or their nation is missing from the ledger — the card cannot be staged.');
        return;
      }
      audioEngine.playSealStamp();
      const encounter = createCombatEncounter(nation, 'gladiator_games', stagedCampaign, {});
      const stipulated = applyArenaStipulation(encounter, launch.stipulationId);
      const branded = brandGladiatorRival(stipulated, rival, launch.kind === 'finale');
      const ready: CombatState = {
        ...branded,
        arenaSeasonCard: launch.card,
        arenaOpponent: launch.opponent,
        arenaStipulation: launch.stipulationId,
        boutEvents: [],
        spectacleLedger: [],
      };
      setCampaign(stagedCampaign);
      setBoutEvents([]);
      setSpectacleLedger([]);
      try {
        arenaAudio.unlock();
      } catch {
        // Audio is a nicety; the show must launch even without Web Audio.
      }
      // Every Ludus Magni card — patron or finale — enters the real-time show.
      const started = startArenaShow(ready, stagedCampaign);
      // Re-stamp the card so settlement sees it even if the engine returned a clone.
      const carded: CombatState = {
        ...started,
        arenaSeasonCard: launch.card,
        arenaOpponent: launch.opponent,
        arenaStipulation: launch.stipulationId,
      };
      setBoutEvents((carded.lastActionEvents ?? []).slice(-BOUT_EVENT_CAP));
      setCombat(carded);
      setTheater('combat');
      showToast(res.message);
    },
    [campaign, demoActive, showToast]
  );

  const handleStageArenaPatron = useCallback(
    (requestId: string) => launchArenaSeasonCard({ kind: 'patron', requestId }),
    [launchArenaSeasonCard]
  );

  const handleEnterArenaFinale = useCallback(
    () => launchArenaSeasonCard({ kind: 'finale' }),
    [launchArenaSeasonCard]
  );

  /** Answer a dispatch through the single resolver, then honour a launch intent. */
  const resolveDispatch = useCallback(
    (dispatchId: string, responseId: string) => {
      const res = respondToWorldDispatch(campaign, dispatchId, responseId, livingWorldDeps);
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      audioEngine.playSealStamp();
      setCampaign(res.state);
      showToast(res.message);
      if (res.launch) {
        setWorldInboxOpen(false);
        launchWorldArenaChallenge(res.launch);
      }
    },
    [campaign, livingWorldDeps, showToast, launchWorldArenaChallenge]
  );

  /** Re-open an already-accepted challenge (never re-resolves the dispatch). */
  const handleEnterSand = useCallback(
    (dispatchId: string) => {
      const dispatch = worldDispatchById(campaign, dispatchId);
      if (!dispatch || dispatch.kind !== 'arena_challenge' || dispatch.status !== 'accepted') {
        showToast('That challenge no longer waits on the sand.');
        return;
      }
      setWorldInboxOpen(false);
      launchWorldArenaChallenge({
        challengeId: dispatch.id,
        nationId: campaign.nations[0]?.id ?? '',
        category: dispatch.payload.category,
        challengerName: dispatch.payload.challengerName,
      });
    },
    [campaign, launchWorldArenaChallenge, showToast]
  );

  const handleEndCombatTurn = useCallback(() => {
    if (!combat || combat.phase !== 'player' || combat.arenaShow) return;
    audioEngine.playClick();
    const afterEnemy = executeEnemyTurn(combat, campaign.profile.companionId);
    if (afterEnemy.phase === 'defeat') {
      appendBoutEvents(afterEnemy);
      audioEngine.playDefeat();
      setCombat(afterEnemy);
      return;
    }
    // NPC allies act autonomously at the start of the new player phase.
    // `executeNpcAlliesTurn` returns the enemy events it received plus the ally
    // events it produced, so appending its result once is exactly one copy of
    // the whole turn — appending `afterEnemy` as well would double them.
    const afterAllies = executeNpcAlliesTurn(afterEnemy, campaign);
    appendBoutEvents(afterAllies);
    setCombat(afterAllies);
  }, [combat, campaign, appendBoutEvents]);

  /**
   * Back the sovereign's own card before the first blow. Only the gladiator
   * games accept a purse; `placeArenaWager` owns every gate (mission, phase,
   * turn, first action, one wager, stake limits) and deducts the stake exactly
   * once. The wager rides on `CombatState.arenaWager`, so a mid-bout save
   * cannot place or settle twice.
   */
  const handlePlaceWager = useCallback(
    (kind: ArenaBetKind, amount: number) => {
      if (!combat) return;
      const res = placeArenaWager(campaign, combat, kind, amount);
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      audioEngine.playSealStamp();
      setCampaign(res.campaign);
      setCombat(res.combat);
      showToast(res.message);
    },
    [combat, campaign, showToast]
  );

  /**
   * Wave 7 — the real-time arena tick. CombatArena3D's rAF accumulator calls
   * this with 50 ms show steps. It reads the latest campaign/combat from
   * synchronous refs so several steps inside one frame never re-run a stale
   * state, and writes those refs before scheduling the render.
   */
  const handleArenaShowTick = useCallback(
    (dtMs: number) => {
      const currentCombat = combatRef.current;
      if (!currentCombat || !currentCombat.arenaShow || currentCombat.phase !== 'player') return;
      let res;
      try {
        res = advanceArenaShow(campaignRef.current, currentCombat, dtMs);
      } catch (err) {
        console.warn('[App] arena show tick failed', err);
        return;
      }
      if (
        res.combat === currentCombat &&
        res.campaign === campaignRef.current &&
        res.events.length === 0 &&
        res.messages.length === 0
      ) {
        return;
      }
      if (res.campaign !== campaignRef.current) {
        campaignRef.current = res.campaign;
        setCampaign(res.campaign);
      }
      if (res.combat !== combatRef.current) {
        combatRef.current = res.combat;
        setCombat(res.combat);
      }
      const events = res.events;
      if (events.length > 0) {
        setBoutEvents((prev) => [...prev, ...events].slice(-BOUT_EVENT_CAP));
      }
      if (res.messages.length > 0) {
        // A busy step (hazard cascade, several deaths) can return many lines:
        // only the latest reaches the toast, and an identical line inside the
        // same beat is not repeated.
        const message = res.messages[res.messages.length - 1];
        const previous = lastArenaToastRef.current;
        const now = Date.now();
        if (!previous || previous.message !== message || now - previous.at > 1500) {
          lastArenaToastRef.current = { message, at: now };
          showToast(message);
        }
        for (const text of res.messages) {
          if (/live ticket/i.test(text)) {
            try {
              arenaAudio.playArenaBet(/lost/i.test(text) ? 'lose' : 'win');
            } catch {
              // Sound must never break the simulation tick.
            }
          }
        }
      }
      // A live show commits a new combat every 50 ms, which keeps resetting the
      // debounced autosave effect. Flush it on a slower cadence while ticking so
      // a crash mid-bout cannot lose the whole show; pagehide/visibility flush
      // still covers an immediate close.
      const now = Date.now();
      if (now - lastArenaAutosaveRef.current >= 1500) {
        lastArenaAutosaveRef.current = now;
        autosaveFlushRef.current?.();
      }
    },
    [showToast]
  );

  /** Wave 7 — stake on the next fighter to fall (live book, any time while it is open). */
  const handlePlaceArenaShowLiveBet = useCallback(
    (side: 'house' | 'enemy', amount: number) => {
      const currentCombat = combatRef.current;
      if (!currentCombat) return;
      let res;
      try {
        res = placeArenaShowLiveBet(campaignRef.current, currentCombat, side, amount);
      } catch (err) {
        console.warn('[App] live book placement failed', err);
        showToast('The bookmaker\u2019s slate could not be read.');
        return;
      }
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      campaignRef.current = res.campaign;
      setCampaign(res.campaign);
      combatRef.current = res.combat;
      setCombat(res.combat);
      try {
        arenaAudio.playArenaBet('stake');
      } catch {
        // Sound must never break a placement.
      }
      showToast(res.message);
    },
    [showToast]
  );

  const handleConcludeCombat = useCallback(() => {
    if (!combat) return;
    const outcome = buildCombatOutcome(combat, campaign);
    // Attach the grade ONCE: the same numbers the verdict card showed are what
    // settlement pays (fixed purses are untouched for ungraded outcomes).
    const graded = spectacleGrade
      ? { ...outcome, spectacle: spectacleGrade.spectacle, spectacleGrade }
      : outcome;
    if (outcome.victory) {
      audioEngine.playVictory();
    } else {
      audioEngine.playDefeat();
    }
    const returnToWorldArena = combat.missionType === 'gladiator_games' && combat.arenaOrigin === 'world3d';
    const returnTheater: ActiveTheater = returnToWorldArena
      ? 'world3d'
      : combat.missionType === 'brawl' || combat.missionType === 'gladiator_games'
        ? 'polity'
        : combat.missionType === 'siege' || combat.missionType === 'assassination'
          ? 'wartable'
          : 'world3d';

    const levelBefore = campaign.level;
    let next = applyCombatOutcome(campaign, graded);
    // A humiliation's after-shock is spent by the one arena card that felt it.
    next = spendArenaDestabilisation(next, combat.missionType);
    if (combat.livingWorldChallengeId) {
      next = settleArenaChallenge(next, combat.livingWorldChallengeId, {
        won: outcome.victory,
        spectacle: graded.spectacle ?? 0,
      });
    }
    // The purse settles exactly once, after every other payout and before the
    // summary diff, so `dinariiEarned` includes the wager payout. The engine
    // guards `arenaWager.settled`, so a re-fired conclusion cannot pay twice.
    let wagerMessage: string | null = null;
    if (combat.arenaWager) {
      const settledWager = settleArenaWager(next, combat, graded, spectacleGrade);
      next = settledWager.campaign;
      wagerMessage = settledWager.message;
    }
    if (outcome.victory && ['siege', 'assassination', 'brawl'].includes(combat.missionType)) {
      next = capturePrisoner(next, outcome.nationId, combat.missionType as Prisoner['source']);
    }
    const levelAfter = next.level;
    const skillPointsGained = next.skillPoints - campaign.skillPoints;
    const newMaxAp = Math.min(6, 2 + Math.floor(levelAfter / 3));
    // The won Regula Octava is where the sovereign first meets their civic
    // role. Reveal it in the battle summary and return them to the street.
    let roleReveal: BattleRoleReveal | null = null;
    if (outcome.victory && combat.missionType === 'vetting_duel' && next.vetting.completed) {
      const role = currentCivicRole(next);
      roleReveal = {
        name: role.name,
        latin: role.latin,
        verb: role.verb,
        summary: role.summary,
        accent: role.accent,
        duties: civicRoleDuties(next).map((entry) => ({
          post: ['I', 'II', 'III'][entry.index] ?? 'I',
          title: entry.duty.title,
        })),
      };
    }

    // Wave-95 W2-FIRSTBLOOD-AFTERMATH-01: read the Mädchen bout's heir-side story
    // off the campaign pair the settlement just produced. The sovereign's `xp`
    // is untouched on this path (hence the old +0 tile); the heir's XP, the
    // sealed First Blood and the blood-rite ladder are the numbers that moved.
    const aftermath = firstBloodAftermath(campaign, next, graded);

    setCampaign(next);
    setBattleSummary({
      victory: outcome.victory,
      xpEarned: next.xp - campaign.xp,
      dinariiEarned: next.dinarii - campaign.dinarii,
      levelBefore,
      levelAfter,
      skillPointsGained,
      newMaxAp,
      roleReveal,
      aftermath,
    });
    setBoutEvents([]);
    setSpectacleLedger([]);
    setCombat(null);
    if (returnToWorldArena) {
      // A fresh world mount starts at its default camera. Bump a nonce so the
      // remounted view frames the gladiator terrace and its beasts exactly once.
      const nonce = ++arenaReturnFocusNonceRef.current;
      setArenaReturnFocusRequest({ landmarkId: 'gladiators', nonce });
    }
    setTheater(returnTheater);
    if (wagerMessage) showToast(wagerMessage);
  }, [combat, campaign, spectacleGrade, showToast]);

  /** Close the battle summary; a won Mädchen bout lands on her ladder (Domus → Lineage). */
  const handleDismissBattleSummary = useCallback(() => {
    if (battleSummary?.aftermath?.returnToLadder) {
      setTheater('polity');
      setGuidePolityTab('lineage');
    }
    setBattleSummary(null);
  }, [battleSummary]);

  /** Leave the optional vetting trial without penalty or a career change. */
  const handleSkipArenaTrial = useCallback(() => {
    const current = combatRef.current;
    if (!current || current.missionType !== 'arena_trial') return;
    const next = recordArenaTrialVerdict(campaignRef.current, 'skipped');
    campaignRef.current = next;
    setCampaign(next);
    setBoutEvents([]);
    setSpectacleLedger([]);
    combatRef.current = null;
    setCombat(null);
    setTheater('world3d');
    showToast('You leave the sand. The trial is behind you; your inquiry docket is untouched.');
  }, [showToast]);

  /**
   * Wave 8 — the house's Fight Plan. A pure engine call gated to the
   * pre-first-fall window; it never touches AP, turn order or fighter commands.
   */
  const handleSetArenaShowPlan = useCallback(
    (plan: ArenaShowPlanId) => {
      const currentCombat = combatRef.current;
      if (!currentCombat || !currentCombat.arenaShow) return;
      let res;
      try {
        res = setArenaShowPlan(currentCombat, plan);
      } catch (err) {
        console.warn('[App] fight plan change failed', err);
        showToast('The lanista could not hear the order over the crowd.');
        return;
      }
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      const changed = res.combat !== currentCombat;
      if (changed) {
        combatRef.current = res.combat;
        setCombat(res.combat);
        try {
          arenaAudio.playArenaCue('buff_chime');
        } catch {
          // Sound must never break the order.
        }
      }
      if (changed && res.message) showToast(res.message);
    },
    [showToast]
  );

  const handleSpectacleDose = useCallback(
    (substance: 'alcohol' | 'soma' | 'nectar' | 'dust') => {
      if (!combat) return;
      const res = spectacleDose(campaign, combat, substance);
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      audioEngine.playSealStamp();
      setCampaign(res.campaign);
      setCombat(res.combat);
      setSpectacleLedger((prev) => [
        ...prev,
        interventionEntry(
          DOSE_LEDGER_KIND[substance],
          combat.turn,
          DOSE_LEDGER_COST[substance],
          res.message
        ),
      ].slice(-60));
      showToast(res.message);
    },
    [combat, campaign, showToast]
  );

  const handleSpectacleSabotage = useCallback(
    (method: 'chemical' | 'alcohol' | 'comfort') => {
      if (!combat) return;
      const res = spectacleSabotage(campaign, combat, method);
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      audioEngine.playSealStamp();
      setCampaign(res.campaign);
      setCombat(res.combat);
      setSpectacleLedger((prev) => [
        ...prev,
        interventionEntry(
          SABOTAGE_LEDGER_KIND[method],
          combat.turn,
          SABOTAGE_LEDGER_COST[method],
          res.message
        ),
      ].slice(-60));
      showToast(res.message);
    },
    [combat, campaign, showToast]
  );

  /** Loose a beast on the sand (once per bout, cost printed on the button). */
  const handleUnleashBeast = useCallback(
    (beast: SpectacleBeast) => {
      if (!combat) return;
      const res = spectacleUnleashBeast(campaign, combat, beast);
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      audioEngine.playSealStamp();
      setCampaign(res.campaign);
      setCombat(res.combat);
      setSpectacleLedger((prev) => [
        ...prev,
        interventionEntry(
          'unleash_beast',
          combat.turn,
          SPECTACLE_INTERVENTION_COSTS[`unleash_${beast}`],
          res.message
        ),
      ].slice(-60));
      showToast(res.message);
    },
    [combat, campaign, showToast]
  );

  /** Buy the mob: laurels warm the tiers, the chant buys one more step. */
  const handleBuyMob = useCallback(
    (kind: 'laurels' | 'chant') => {
      if (!combat) return;
      const res = spectacleBuyMob(campaign, combat, kind);
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      audioEngine.playSealStamp();
      setCampaign(res.campaign);
      setCombat(res.combat);
      setSpectacleLedger((prev) => [
        ...prev,
        interventionEntry(
          'buy_mob',
          combat.turn,
          kind === 'laurels'
            ? SPECTACLE_INTERVENTION_COSTS.mob_laurels
            : SPECTACLE_INTERVENTION_COSTS.mob_chant,
          res.message
        ),
      ].slice(-60));
      showToast(res.message);
    },
    [combat, campaign, showToast]
  );

  /** Humiliations clothes-rip: tear one slave's gown off — free, once per
   * unit per bout; the bare form is durable combat state and the crowd feels the scandal. */
  const handleSpectacleRipClothes = useCallback((unitId?: string) => {
    if (!combat) return;
    const res = spectacleRipClothes(campaign, combat, unitId);
    if (!res.ok) {
      showToast(res.message);
      return;
    }
    setCampaign(res.campaign);
    setCombat(res.combat);
    setSpectacleLedger((prev) => [
      ...prev,
      interventionEntry('rip_clothes', combat.turn, 0, res.message),
    ].slice(-60));
    showToast(res.message);
  }, [combat, campaign, showToast]);

  /** The sovereign's thumbs — once per bout, and never a ledger entry (its own card). */
  const handleSpectacleVerdict = useCallback(
    (choice: 'spare' | 'slay' | 'humiliate') => {
      if (!combat) return;
      const res = spectacleVerdict(campaign, combat, choice);
      if (!res.ok) {
        showToast(res.message);
        return;
      }
      audioEngine.playSealStamp();
      setCampaign(res.campaign);
      setCombat(res.combat);
      showToast(res.message);
    },
    [combat, campaign, showToast]
  );

  // Global keyboard bindings: Enter/Space on Title, Esc/P Pause, M Mute, 1-4 & Space in Combat
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target instanceof Element ? e.target : null;
      const tag = targetEl?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (screen === 'title' && !isTyping && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startNewCampaign(DEFAULT_PROFILE);
        return;
      }

      if (isTyping) return;

      if (e.key === 'm' || e.key === 'M') {
        const nextMuted = audioEngine.toggleMute();
        setMuted(nextMuted);
        return;
      }

      if (e.key === 'F5' && screen === 'playing') {
        e.preventDefault();
        const res = saveGameToSlot('slot_1', campaign, savedCombat, theater, extraLaws);
        if (res.ok) {
          setSavedExists(true);
          audioEngine.playSealStamp();
          showToast('Quick-Saved campaign to Ledger Slot 1 [F5].');
        }
        return;
      }

      if (e.key === 'F9' && screen === 'playing') {
        e.preventDefault();
        const payload = loadGameFromSlot('slot_1');
        if (!payload) {
          showToast('No Quick-Save in Ledger Slot 1 yet — press F5 to make one.');
          return;
        }
        applyLoadedPayload(payload, 'Quick-Loaded Ledger Slot 1 [F9].');
        return;
      }

      if (e.key === 'Escape') {
        // A rite theatre owns Escape while it is open: it skips after one beat
        // or closes after the last. Without this, the global handler also
        // paused the campaign behind the chamber (and re-rendered it mid-key).
        if (domusCeremony || deedCinematic || eugenicsCinematic) return;
        if (ritePrompt) {
          setRitePrompt(null);
          return;
        }
        if (cycleDigest) {
          setCycleDigest(null);
          return;
        }
        if (cyclePreflight) {
          setCyclePreflight(null);
          return;
        }
        if (saveModalOpen) {
          setSaveModalOpen(false);
          return;
        }
        if (worldInboxOpen) {
          setWorldInboxOpen(false);
          return;
        }
        if (envoyOpen) {
          setEnvoyOpen(false);
          return;
        }
        if (screen === 'playing') {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
        return;
      }

      if (e.key === 'p' || e.key === 'P') {
        if (ritePrompt || cycleDigest || cyclePreflight) return;
        if (screen === 'playing') {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
        return;
      }

      // Tactical combat hotkeys (1-4 select ability, Space ends turn)
      if (screen === 'playing' && theater === 'combat' && combat && combat.phase === 'player') {
        // Wave 7: the real-time arena show is watch-only. No hotkey — Space,
        // 1–4 or anything else — may issue a command while the sand moves.
        if (combat.arenaShow) return;
        if (e.key === ' ') {
          // Wave 6: Space never ends a turn in a cinematic spectacle card —
          // the show auto-plays and a focused Pause/Resume keeps its native
          // Space activation. In tactical combat the documented Space hotkey
          // still ends the turn after a click left focus on a tile/ability
          // button; preventDefault stops that button from being re-activated.
          // Text-entry/contenteditable focus always keeps Space for typing.
          if (combat.spectacle || isTyping || targetEl?.closest('[contenteditable]')) return;
          e.preventDefault();
          handleEndCombatTurn();
          return;
        }
        if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          const unit = combat.units.find((u) => u.id === combat.selectedUnitId && u.faction === 'player');
          if (unit && unit.abilityIds[idx]) {
            audioEngine.playClick();
            setCombat((prev) => (prev ? { ...prev, selectedAbilityId: unit.abilityIds[idx] } : prev));
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    theater,
    combat,
    saveModalOpen,
    envoyOpen,
    worldInboxOpen,
    ritePrompt,
    cycleDigest,
    cyclePreflight,
    domusCeremony,
    deedCinematic,
    eugenicsCinematic,
    startNewCampaign,
    savedCombat,
    handleEndCombatTurn,
    applyLoadedPayload,
  ]);

  // Switching theaters starts at that theater's header rather than inheriting the scroll depth.
  // NOTE: keep this hook above the early screen returns so the hook order never changes.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, [theater]);

  if (screen === 'title') {
    return (
      <>
        <TitleScreen
          hasSavedCampaign={savedExists}
          onStartCampaign={() => startNewCampaign(DEFAULT_PROFILE)}
          onContinueCampaign={resumeSavedCampaign}
          onOpenLoadModal={() => {
            audioEngine.playClick();
            setSaveModalMode('load_only');
            setSaveModalOpen(true);
          }}
          onCustomize={() => {
            audioEngine.playClick();
            setScreen('customize');
          }}
          onStartDemo={startDemoWalkthrough}
        />
        <SaveLoadModal
          open={saveModalOpen}
          mode={saveModalMode}
          campaign={campaign}
          combat={savedCombat}
          theater={theater}
          extraLaws={extraLaws}
          onLoadPayload={applyLoadedPayload}
          onSaveComplete={(msg) => {
            setSavedExists(true);
            showToast(msg);
          }}
          onClose={() => setSaveModalOpen(false)}
        />
      </>
    );
  }

  if (screen === 'customize') {
    return (
      <CharacterCustomizer
        initialProfile={campaign.profile}
        onConfirm={(profile) => startNewCampaign(profile)}
        onBack={() => setScreen('title')}
      />
    );
  }

  const office = getOfficeDef(campaign.currentOfficeId);
  const genderedOfficeTitle =
    campaign.profile.gender === 'female' && office.id === 'imperator'
      ? 'Imperatrix Atlantis'
      : office.title;

  const progressionStage = deriveProgressionStage(campaign);
  const worldDispatchCount = pendingWorldDispatchCount(campaign);
  const stageGuide = getGuidedNextStep(campaign);
  const allowedTheaters = getAllowedTheatersForStage(progressionStage, Boolean(combat));
  const visibleTheaters: ActiveTheater[] = allowedTheaters;
  const theaterLabels: Record<ActiveTheater, string> = {
    polity: progressionStage === 'vetting' ? 'Vetting — Trial of Spirit' : 'Polity',
    world3d: '3D Imperium',
    wartable: 'War Table',
    combat: 'Battle',
    council: 'Council',
    codex: 'Codex',
    skills: `Skills (${campaign.skillPoints})`,
    armory: 'Armory',
  };

  const theaterGlyphs: Record<ActiveTheater, string> = {
    polity: '♜',
    world3d: '◈',
    wartable: '⚔',
    combat: '✹',
    council: '⚖',
    codex: '✦',
    skills: '✧',
    armory: '⛨',
  };

  const imperatorWickedness = campaign.imperatorWickedness ?? 0;
  const imperatorMood = getImperatorMood(imperatorWickedness);
  const imperatorMoodLabel =
    imperatorMood === 'benevolent' ? 'Benevolent' : imperatorMood === 'sadistic' ? 'Sadistic' : 'Pragmatic';
  const imperatorMoodClass =
    imperatorMood === 'benevolent'
      ? 'text-[#7CE0C9] border-[#3DA68F]/60 bg-[#0F1E1B]'
      : imperatorMood === 'sadistic'
        ? 'text-[#F08E8E] border-[#8C3B3B]/70 bg-[#1F1215]'
        : 'text-[#F5DBA0] border-[#D4A44A]/50 bg-[#1A1610]';

  const themeBorderClass =
    campaign.visualTheme === 'cyber_cyan'
      ? 'border-b-[#3EE8D2]/70 shadow-[0_2px_20px_rgba(62,232,210,0.14)]'
      : campaign.visualTheme === 'crimson_siege'
        ? 'border-b-[#E04B56]/70 shadow-[0_2px_20px_rgba(224,75,86,0.16)]'
        : campaign.visualTheme === 'obsidian_eclipse'
          ? 'border-b-[#C792E8]/70 shadow-[0_2px_20px_rgba(199,146,232,0.15)]'
          : 'border-b-[#343040]';

  const commandPolityTabLabels: Record<string, string> = {
    overview: 'Overview',
    citizens: 'Citizens',
    swarm: 'Swarm Board',
    lineage: 'Domus & Lineage',
    arena: 'Arena & Beasts',
    offices: 'Offices',
    culturae: 'Culturae',
    chronicle: 'Chronicle',
  };

  const commandPaletteActions: CommandPaletteAction[] = [
    ...visibleTheaters.map((id) => ({
      id: 'theater-' + id,
      label: theaterLabels[id],
      group: 'Theaters',
      hint: 'Switch theater',
      glyph: theaterGlyphs[id],
      keywords: id,
      onRun: () => {
        setCouncilTabRequest(null);
        if (canAccessStageTheater(campaign, id, Boolean(combat))) setTheater(id);
      },
    })),
    ...getAllowedPolitySubTabsForStage(progressionStage).map((tabId) => ({
      id: 'polity-' + tabId,
      label: 'Polity · ' + (commandPolityTabLabels[tabId] ?? tabId),
      group: 'Polity sections',
      hint: 'Jump straight to this Polity section',
      glyph: '◈',
      keywords: 'polity ' + tabId,
      onRun: () => {
        setTheater('polity');
        setGuidePolityTab(null);
        if (tabId !== 'overview') window.setTimeout(() => setGuidePolityTab(tabId), 0);
      },
    })),
    ...(canAccessStageFeature(campaign, 'advance_cycle')
      ? [
          {
            id: 'advance-cycle',
            label: 'Advance Cycle',
            group: 'Global actions',
            hint: 'Run the household, stipends and world events',
            glyph: '⏭',
            keywords: 'next turn end cycle',
            onRun: advanceCycle,
          },
        ]
      : []),
    {
      id: 'save',
      label: 'Save or Load Ledger',
      group: 'Global actions',
      hint: 'Save, load or export a campaign (F5 quick-save · F9 quick-load)',
      glyph: '▣',
      keywords: 'save load export import archive',
      onRun: () => {
        setSaveModalMode('both');
        setSaveModalOpen(true);
      },
    },
    {
      id: 'manual',
      label: 'Open Field Manual',
      group: 'Global actions',
      hint: 'How to rule, fight and gamble',
      glyph: '?',
      keywords: 'help guide manual rules',
      onRun: () => setFieldManualOpen(true),
    },
    ...(allowedTheaters.includes('skills')
      ? [
          {
            id: 'skills',
            label: 'Skills & Advancement',
            group: 'Global actions',
            hint: 'Spend ' + campaign.skillPoints + ' Skill Points',
            glyph: '✧',
            keywords: 'skill points level up advancement',
            onRun: () => setTheater('skills'),
          },
        ]
      : []),
    {
      id: 'envoy',
      label: 'Envoy & Maps',
      group: 'Global actions',
      hint: 'Open the envoy drawer, AI chat and maps',
      glyph: '✉',
      keywords: 'chat advisor maps envoy',
      onRun: () => {
        setEnvoyMode('advisor');
        setEnvoyOpen(true);
      },
    },
    {
      id: 'dispatches',
      label: 'World Dispatches',
      group: 'Global actions',
      hint: 'Answer pending world dispatches (' + worldDispatchCount + ')',
      glyph: '⚑',
      keywords: 'inbox dispatches letters',
      onRun: () => setWorldInboxOpen(true),
    },
  ];

  return (
    <div className="min-h-screen w-full bg-[#0B0A0C] text-[#EAE1D0] flex flex-col">
      {/* Unified World-Matched Imperial HUD — identity/resources row + always-visible theater row */}
      <header className={`sticky top-0 z-30 bg-[#10111A]/97 backdrop-blur border-b ${themeBorderClass}`}>
        {/* Row 1 — identity, resources, global utilities */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 xl:px-5 py-1.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 text-[#F5DBA0] whitespace-nowrap shrink-0">
              <HouseSigilIcon sigil={campaign.profile.sigilId} className="w-5 h-5 text-[#E0B04E]" />
              <div className="leading-tight">
                <div className="font-display text-xs xl:text-sm font-bold tracking-wide">
                  {campaign.profile.name}
                </div>
                <div className="text-[10px] font-mono-num text-[#9DA7BA]">
                  {genderedOfficeTitle} · {campaign.dynasty.houseName}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-mono-num min-w-0 overflow-hidden border-l border-[#2B2F3E] pl-2.5">
              <span className="whitespace-nowrap" title="Global Imperial Dominance">
                <span className="text-[#8E98AD] mr-0.5">DOM</span>
                <strong className="text-[#F5DBA0]">{campaign.dominance}%</strong>
              </span>
              <span aria-hidden="true" className="text-[#3C4154]">·</span>
              <span className="whitespace-nowrap" title="Denarius Atlantis Treasury">
                <span className="text-[#8E98AD] mr-0.5">DA</span>
                <strong className="text-[#E0B04E]">{campaign.dinarii}</strong>
              </span>
              <span aria-hidden="true" className="text-[#3C4154] hidden sm:inline">·</span>
              <span className="hidden sm:inline whitespace-nowrap" title="Ethical Standing (-100 Pure Evil to +100 Pure Good)">
                <span className="text-[#8E98AD] mr-0.5">ETH</span>
                <strong
                  className={
                    campaign.ethicalScore <= -25
                      ? 'text-[#F08E8E]'
                      : campaign.ethicalScore >= 25
                        ? 'text-[#3EE8D2]'
                        : 'text-[#EAE1D0]'
                  }
                >
                  {campaign.ethicalScore > 0 ? `+${campaign.ethicalScore}` : campaign.ethicalScore}
                </strong>
              </span>
              {allowedTheaters.includes('skills') && (
                <>
                  <span aria-hidden="true" className="text-[#3C4154]">·</span>
                  <button
                    type="button"
                    data-testid="hud-skills-shortcut"
                    onClick={() => {
                      audioEngine.playClick();
                      setTheater('skills');
                    }}
                    title={
                      campaign.skillPoints > 0
                        ? `Open Skills & Advancement — spend ${campaign.skillPoints} Skill Points`
                        : 'Open Skills & Advancement'
                    }
                    className={`px-1.5 py-0.5 rounded border transition-colors whitespace-nowrap ${
                      campaign.skillPoints > 0
                        ? 'border-[#3DA68F]/60 bg-[#0F1E1B] text-[#7CE0C9] hover:border-[#3EE8D2]'
                        : 'border-[#2E3142] bg-[#12141B] text-[#A4AEBF] hover:border-[#6B573C] hover:text-[#EAE1D0]'
                    }`}
                  >
                    <span className="mr-0.5">SP</span>
                    <strong>{campaign.skillPoints}</strong>
                  </button>
                </>
              )}
              <span aria-hidden="true" className="text-[#3C4154]">·</span>
              <span className="whitespace-nowrap" title="Campaign Cycle">
                <span className="text-[#8E98AD] mr-0.5">CYC</span>
                <strong className="text-[#EAE1D0]">{campaign.cycle}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <FullscreenToggle testId="hud-fullscreen-toggle" />
            <button
              type="button"
              data-testid="command-palette-open"
              onClick={() => {
                audioEngine.playClick();
                setCommandPaletteOpen(true);
              }}
              title="Open the Imperial Command palette (Ctrl/⌘ K)"
              className="inline-flex items-center gap-2 rounded-md border border-[#342C26] bg-[#0B0A0C] px-3 py-1.5 font-mono-num text-[10px] uppercase tracking-wider text-[#C6BAA6] transition-colors hover:border-[#D4A44A] hover:text-[#F5DBA0]"
            >
              <span aria-hidden="true" className="text-[#E0B04E]">✦</span>
              <span>Jump to…</span>
              <kbd className="hidden rounded border border-[#3B322B] bg-[#131017] px-1 py-0.5 text-[9px] text-[#8B8172] sm:inline">⌘K</kbd>
            </button>
          </div>
        </div>


      </header>

      <div className="flex flex-1 w-full min-h-0 flex-col lg:flex-row">
        <aside className="w-full shrink-0 border-b border-[#252838] bg-[#0C0D15]/80 lg:sticky lg:top-[57px] lg:h-[calc(100vh-57px)] lg:w-60 lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <div className="flex flex-col gap-3 p-3">
            <nav aria-label="Campaign Theaters" className="flex flex-col gap-3">
              {([
                ['Imperium', ['polity', 'world3d', 'wartable']],
                ['Power', ['council', 'combat']],
                ['The Self', ['codex', 'skills', 'armory']],
              ] as Array<[string, ActiveTheater[]]>).map(([groupLabel, ids]) => {
                const visible = ids.filter((id) => visibleTheaters.includes(id));
                if (visible.length === 0) return null;
                return (
                  <div key={groupLabel}>
                    <div className="mb-1 px-2 font-mono-num text-[8px] uppercase tracking-[0.24em] text-[#6E6558]">{groupLabel}</div>
                    <div className="flex flex-wrap gap-1 lg:flex-col lg:flex-nowrap">
                      {visible.map((id) => (
                        <button
                          key={id}
                          type="button"
                          data-testid={`nav-tab-${id}`}
                          aria-current={theater === id ? 'page' : undefined}
                          onClick={() => {
                            audioEngine.playClick();
                            setCouncilTabRequest(null);
                            if (canAccessStageTheater(campaign, id, Boolean(combat))) {
                              setTheater(id);
                            }
                          }}
                          className={`group flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-[11px] font-display uppercase tracking-wider transition-colors whitespace-nowrap lg:w-full ${
                            theater === id
                              ? 'border-[#D4A44A]/80 bg-gradient-to-r from-[#2D2415] to-[#1A1510] text-[#F5DBA0] shadow-[inset_2px_0_0_#D4A44A]'
                              : 'border-transparent text-[#A4AEBF] hover:border-[#3B322B] hover:bg-[#131017] hover:text-[#EAE1D0]'
                          }`}
                        >
                          <span aria-hidden="true" data-glyph={theaterGlyphs[id]} className={`nav-glyph w-4 text-center text-[12px] ${theater === id ? 'text-[#E0B04E]' : 'text-[#6E6558] group-hover:text-[#C89B54]'}`} />
                          <span className="min-w-0 truncate">{theaterLabels[id]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </nav>

            <div className="space-y-2.5 border-t border-[#252838] pt-3 lg:mt-auto">
              <div className="rounded-lg border border-[#342C26] bg-[#121016] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#C89B54]">Cycle {campaign.cycle}</span>
                  <span
                    data-testid="progression-stage-badge"
                    data-stage={progressionStage}
                    title={'Current Progression Stage: ' + stageGuide.stageLabel}
                    className="rounded border border-[#6E5327]/70 bg-[#231B11] px-1.5 py-0.5 text-[8px] uppercase tracking-[0.12em] text-[#F5DBA0]"
                  >
                    {stageGuide.stageLabel.replace(/^Stage\s+\d+\s+of\s+\d+\s*·\s*/i, '')}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span
                    title={
                      'Imperator wickedness ' +
                      (imperatorWickedness >= 0 ? '+' : '') +
                      imperatorWickedness +
                      ' / 100 — ' +
                      imperatorMoodLabel +
                      '. Slave raids and arena cruelty are judged by this needle.'
                    }
                    className={`inline-flex px-1.5 py-0.5 rounded border font-mono-num text-[9px] uppercase tracking-wider ${imperatorMoodClass}`}
                  >
                    <span className="opacity-70 mr-1">Throne</span>
                    <strong>{imperatorMoodLabel}</strong>
                  </span>
                </div>
                {canAccessStageFeature(campaign, 'advance_cycle') && (
                  <button
                    type="button"
                    data-testid="hud-advance-cycle-btn"
                    onClick={() => {
                      audioEngine.playClick();
                      advanceCycle();
                    }}
                    title="Advance one Imperial Cycle (process household, stipends & world events)"
                    className="mt-2 w-full px-2.5 py-1.5 rounded text-[10px] font-display uppercase tracking-wider border border-[#D4A44A]/80 bg-gradient-to-b from-[#332817] to-[#241C10] text-[#F5DBA0] hover:border-[#E0B04E] hover:from-[#3A2E1A] hover:to-[#2A2113] transition-colors whitespace-nowrap"
                  >
                    Advance Cycle →
                  </button>
                )}
              </div>
              <div>
                <div className="mb-1 px-1 font-mono-num text-[8px] uppercase tracking-[0.24em] text-[#6E6558]">Ledgers &amp; Envoys</div>
                          <div className="flex min-w-0 flex-wrap items-center justify-start gap-1.5">
            {progressionStage !== 'vetting' && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setFieldManualOpen((v) => !v);
                }}
                title="Open the Field Manual — how to rule, fight and gamble"
                className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase tracking-wider border border-[#2C4B4F] bg-[#102427] text-[#7CE0C9] hover:border-[#3EE8D2] transition-colors whitespace-nowrap shrink-0"
              >
                Manual
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                audioEngine.playClick();
                setSaveModalMode('both');
                setSaveModalOpen(true);
              }}
              title="Save or Load Imperial Ledger (F5 Quick-Save · F9 Quick-Load)"
              className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase tracking-wider border border-[#5B492A] bg-[#1E1915] text-[#F5DBA0] hover:border-[#E0B04E] transition-colors whitespace-nowrap shrink-0"
            >
              Save
            </button>

            {canAccessStageFeature(campaign, 'swarms') && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setEnvoyMode('swarm');
                  setEnvoyOpen((o) => (envoyMode === 'swarm' ? !o : true));
                }}
                title="Open Multi-Agent Swarm Feed & Cross-Theater Handoffs"
                className={`px-2.5 py-1.5 rounded text-[11px] font-display uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 ${
                  envoyOpen && envoyMode === 'swarm'
                    ? 'bg-[#102427] border-[#3EE8D2] text-[#8CF5E7]'
                    : 'bg-[#151622] border-[#2C4B4F] text-[#3EE8D2] hover:border-[#3EE8D2]'
                }`}
              >
                Swarms ({(campaign.swarms ?? []).length})
              </button>
            )}

            {progressionStage !== 'vetting' && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setEnvoyMode('advisor');
                  setEnvoyOpen((o) => !o);
                }}
                className={`px-2.5 py-1.5 rounded text-[11px] font-display uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 ${
                  envoyOpen
                    ? 'bg-[#112A2B] border-[#3EE8D2] text-[#3EE8D2]'
                    : 'bg-[#151622] border-[#2C4B4F] text-[#7CE0C9] hover:border-[#3EE8D2]'
                }`}
              >
                Envoy &amp; Maps
              </button>
            )}

            {progressionStage !== 'vetting' && !demoActive && (
              <button
                type="button"
                data-testid="hud-world-inbox-btn"
                aria-label={`World dispatches — ${worldDispatchCount} pending`}
                aria-expanded={worldInboxOpen}
                aria-haspopup="dialog"
                onClick={() => {
                  audioEngine.playClick();
                  setWorldInboxOpen((o) => !o);
                }}
                title="Open the Aula dispatches — nations and court await an answer"
                className={`relative px-2.5 py-1.5 rounded text-[11px] font-display uppercase tracking-wider border transition-colors whitespace-nowrap shrink-0 ${
                  worldInboxOpen
                    ? 'bg-[#2D2415] border-[#E0B04E] text-[#F5DBA0]'
                    : 'bg-[#151622] border-[#5B492A] text-[#E0B04E] hover:border-[#E0B04E] hover:text-[#F5DBA0]'
                }`}
              >
                Dispatches
                <span
                  data-testid="hud-world-inbox-count"
                  data-count={worldDispatchCount}
                  className={`ml-1.5 inline-flex min-w-4 items-center justify-center rounded-full px-1 font-mono-num text-[9px] ${
                    worldDispatchCount > 0
                      ? 'bg-[#E0B04E] text-[#1A1205]'
                      : 'bg-[#2A2218] text-[#8B8172]'
                  }`}
                >
                  {worldDispatchCount}
                </span>
              </button>
            )}

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute Audio [M]' : 'Mute Audio [M]'}
              onClick={(e) => {
                e.currentTarget.blur();
                setMuted(audioEngine.toggleMute());
              }}
              className="w-7 h-7 rounded border border-[#343040] bg-[#151622] text-[#C6BAA6] hover:border-[#E0B04E] hover:text-[#F5DBA0] flex items-center justify-center text-xs font-mono-num"
            >
              {muted ? 'M×' : '♪'}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause Campaign [P]"
              onClick={(e) => {
                e.currentTarget.blur();
                setScreen('paused');
              }}
              className="w-7 h-7 rounded border border-[#343040] bg-[#151622] text-[#C6BAA6] hover:border-[#E0B04E] hover:text-[#F5DBA0] flex items-center justify-center text-xs font-mono-num"
            >
              II
            </button>
          </div>
              </div>
            </div>
          </div>
        </aside>
        <div className="flex-1 min-w-0">

      {/* Main Playfield Container */}
      <main className={`flex-1 w-full max-w-[1440px] mx-auto p-4 md:p-5 ${demoActive ? 'pb-44' : ''}`}>
        {!demoActive && (
          <CampaignObjectivesPanel
            campaign={campaign}
            onSelectObjective={handleSelectObjective}
            onOpenManual={() => setFieldManualOpen(true)}
          />
        )}
        {!demoActive && (
          <NewPlayerPathPanel
            campaign={campaign}
            onGo={(step) =>
              handleSelectObjective({
                id: `newplayer_${step.id}`,
                title: step.title,
                detail: step.instruction,
                cta: step.cta,
                theater: step.theater,
                politySubTab: step.politySubTab,
                anchor: step.anchor,
                done: false,
                priority: 0,
              })
            }
          />
        )}
        {theater === 'polity' && (
          <PolityView
            campaign={campaign}
            onOpenCompanionGuide={() => setCompanionGuideOpen(true)}
            onOpenImperialBriefing={() => setImperialBriefingOpen(true)}
            onOpenDispatches={() => setWorldInboxOpen(true)}
            onOpenSkills={() => setTheater('skills')}
            externalSubTab={demoActive ? demoPolityTab : guidePolityTab}
            onExternalSubTabConsumed={demoActive ? undefined : consumeGuidePolityTab}
            onEnterTrialInCity={() => {
              audioEngine.playClick();
              setTheater('world3d');
              spotlightWorld3D();
            }}
            onAnswerVetting={(inquiryId, optionIdx) => {
              audioEngine.playClick();
              const res = answerVettingInquiry(campaign, inquiryId, optionIdx);
              audioEngine.playVettingVerdict(res.accepted);
              setCampaign(res.state);
              return { accepted: res.accepted, feedback: res.feedback };
            }}
            onLaunchVettingDuel={() => launchCombatMission(campaign.nations[0].id, 'vetting_duel')}
            onLaunchAlleyBrawl={() => launchCombatMission(campaign.nations[0].id, 'brawl')}
            onLaunchGladiatorGames={() => launchCombatMission(campaign.nations[0].id, 'gladiator_games')}
            onLaunchSpectatorArena={launchSpectatorArena}
            onOpenArenaSeason={handleOpenArenaSeason}
            onStageArenaPatron={handleStageArenaPatron}
            onEnterArenaFinale={handleEnterArenaFinale}
            onLaunchSpectatorBout={launchSpectatorBout}
            onLaunchOwnFighterBout={launchOwnFighterBout}
            onTradeArenaCalling={tradeArenaCalling}
            onStageArenaCalling={stageArenaCalling}
            onPerformOfficePractice={performOfficePracticeAction}
            onApplyOffice={(officeId: DoctrinalOfficeId, statement: string) => {
              audioEngine.playSealStamp();
              const res = applyForDoctrinalOffice(campaign, officeId, statement);
              setCampaign(res.state);
              if (res.approved) {
                const def = getOfficeDef(officeId);
                announceDomusCeremony({
                  kind: 'office',
                  actorName: campaign.profile.name,
                  title: def.title,
                  subtitle: def.latinTitle,
                  cost: def.requirements.applicationFee,
                  ethicsDelta: res.state.ethicalScore - campaign.ethicalScore,
                  tyrannyDelta: (res.state.alignment?.tyranny ?? 0) - (campaign.alignment?.tyranny ?? 0),
                });
              }
              return { approved: res.approved, message: res.message };
            }}
            onPetitionLaw={(lawId, overrideIntercessio) => {
              audioEngine.playSealStamp();
              const next = petitionLaw(campaign, lawId, { overrideIntercessio });
              setCampaign(next);
              const enacted = next.enactedLawIds.includes(lawId);
              const message = enacted
                ? `Markus Vellus carried the petition to the Curia — statute enacted. ${LAW_PETITION_FEE} DA fee paid.`
                : next.markusBriefing ?? 'Markus Vellus declined the petition.';
              showToast(message);
              return { ok: enacted, message };
            }}
            onOpenCouncilLaws={() => {
              audioEngine.playClick();
              setCouncilTabRequest('laws');
              setTheater('council');
            }}
            onStepPolity={() => {
              audioEngine.playClick();
              setCampaign((prev) => stepAutonomousPolityManual(prev));
            }}
            onIssueDirective={(
              agentId: string,
              partnerAgentId: string | undefined,
              kind: AutonomousMissionKind,
              targetNationId: string
            ) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => issuePolityDirective(prev, agentId, partnerAgentId, kind, targetNationId));
            }}
            onVetNewCitizen={(name, role) => {
              audioEngine.playSealStamp();
              const res = vetNewAutonomousCitizen(campaign, name, role);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onVetCitizenCandidate={(candidate) => {
              audioEngine.playSealStamp();
              const res = vetCitizenCandidate(campaign, candidate);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onVetImperatorCandidate={(candidate) => {
              audioEngine.playSealStamp();
              const res = vetImperatorCandidate(campaign, candidate);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onReplenishImperatorPopulation={() => {
              audioEngine.playSealStamp();
              const res = replenishImperatorPopulation(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onReplaceCampaign={(next) => setCampaign(next)}
            onApplyGeminiCollab={(payload: GeminiCollabPayload) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => applyGeminiCollaboration(prev, payload));
            }}
            onInteractCitizen={(agentId: string, action: CitizenInteractionKind) => {
              audioEngine.playClick();
              const res = interactWithCitizen(campaign, agentId, action);
              setCampaign(res.state);
              return { success: res.success, summary: res.summary };
            }}
            onCallCitizenRoleService={(agentId: string) => {
              const res = callCitizenRoleService(campaign, agentId);
              if (res.ok) audioEngine.playSealStamp();
              else audioEngine.playClick();
              setCampaign(res.state);
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onPerformPurgatio={() => {
              audioEngine.playSealStamp();
              const res = performPurgatioRitual(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onProposeMarriage={(agentId: string) => {
              audioEngine.playSealStamp();
              const res = proposeMarriage(campaign, agentId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onCourtAgent={(agentId: string, approach: 'gift' | 'chat', input?: string) => {
              audioEngine.playClick();
              const res = courtAgent(campaign, agentId, approach, input ?? '');
              setCampaign(res.state);
              return { ok: res.ok, message: res.message, affinityDelta: res.affinityDelta };
            }}
            onDissolveMarriage={() => {
              audioEngine.playClick();
              const res = dissolveMarriage(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onSatisfySpouse={() => {
              audioEngine.playSealStamp();
              const res = satisfySpouseDemand(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onDisciplineSpouse={() => {
              audioEngine.playClick();
              const res = disciplineSpouse(campaign);
              setCampaign(res.state);
              if (res.ok && campaign.dynasty.spouseName) {
                announceDomusCeremony(ceremonyForDiscipline({
                  actorName: campaign.profile.name,
                  targetName: campaign.dynasty.spouseName,
                  targetRole: 'the spouse',
                  detail: 'the rod',
                  message: res.message,
                  outcome: res.outcome,
                  threshold: res.threshold,
                  chance: res.chance,
                  roll: res.roll,
                  ethicsDelta: res.state.ethicalScore - campaign.ethicalScore,
                  tyrannyDelta: (res.state.alignment?.tyranny ?? 0) - (campaign.alignment?.tyranny ?? 0),
                }));
              }
              return { ok: res.ok, message: res.message };
            }}
            onDefySpouse={() => {
              audioEngine.playClick();
              const res = defySpouseDemand(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onBribeSpouse={() => {
              audioEngine.playSealStamp();
              const res = bribeSpouse(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onAdultery={() => {
              audioEngine.playClick();
              const slave = campaign.slaves.find((s) => s.health > 0);
              const res = slave
                ? attemptAdulteryCore(campaign, slave.id)
                : {
                    state: campaign,
                    ok: false,
                    message: 'You have no slave.',
                    outcome: undefined,
                    threshold: undefined,
                    chance: undefined,
                    roll: undefined,
                  };
              setCampaign(res.state);
              if (res.ok && slave) {
                announceDomusCeremony(ceremonyForAdultery({
                  actorName: campaign.profile.name,
                  targetName: slave.name,
                  targetRole: 'a slave of the house',
                  message: res.message,
                  // W2-PSY-01 — never coerce 'poisoned' into 'caught': the
                  // chamber stages the fatal branch the engine actually rolled.
                  outcome: res.outcome === 'hidden' ? 'hidden' : res.outcome === 'poisoned' ? 'poisoned' : 'caught',
                  threshold: res.threshold,
                  chance: res.chance,
                  roll: res.roll,
                  ethicsDelta: res.state.ethicalScore - campaign.ethicalScore,
                  tyrannyDelta: (res.state.alignment?.tyranny ?? 0) - (campaign.alignment?.tyranny ?? 0),
                }));
              }
              return { ok: res.ok, message: res.message };
            }}
            onGiveSpouseGift={() => {
              audioEngine.playSealStamp();
              const res = giveSpouseGift(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onComplimentSpouse={() => {
              audioEngine.playClick();
              const res = complimentSpouse(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onHelpSpouseCareer={() => {
              audioEngine.playSealStamp();
              const res = helpSpouseCareer(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onZersetzSpouseRival={() => {
              audioEngine.playClick();
              const res = zersetzSpouseRival(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onBribeSpouseSupervisor={() => {
              audioEngine.playSealStamp();
              const res = bribeSpouseSupervisor(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onCommitSpouseToAsylum={() => {
              audioEngine.playClick();
              const res = commitSpouseToAsylum(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onClearSpouseStigma={() => {
              audioEngine.playSealStamp();
              const res = clearSpouseStigma(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onExilePet={(petId: string) => {
              audioEngine.playClick();
              const res = exilePet(campaign, petId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onArenaPet={(petId: string) => {
              audioEngine.playClick();
              const res = arenaPet(campaign, petId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onTerminatePetInFrontOfFamily={(petId: string) => {
              audioEngine.playClick();
              const res = terminatePetInFrontOfFamily(campaign, petId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onAskCompanionAboutSpouse={() => {
              audioEngine.playClick();
              const spouseName = campaign.dynasty.spouseName;
              if (!spouseName) return;
              setCompanionSeed((prev) => ({ text: `How should I handle my spouse ${spouseName}, and what do you make of the household?`, nonce: (prev?.nonce ?? 0) + 1 }));
            }}
            onWelcomeHeir={(heirName: string, doctrineFocus: HeirDoctrineFocus) => {
              audioEngine.playSealStamp();
              const res = welcomeHeir(campaign, heirName, doctrineFocus);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onTutorHeir={(heirId: string) => {
              audioEngine.playClick();
              const res = tutorHeir(campaign, heirId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onDesignateHeir={(heirId: string) => {
              audioEngine.playClick();
              setCampaign((prev) => designateHeir(prev, heirId));
            }}
            onDictateLineageLaw={(lawId: string) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => dictateLineageLaw(prev, lawId));
            }}
            onRepealLineageLaw={(lawId: string) => {
              audioEngine.playClick();
              setCampaign((prev) => repealLineageLaw(prev, lawId));
            }}
            onResolveInterrogation={(choice) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => resolveInterrogation(prev, choice));
            }}
            onAccuse={(targetId, targetKind, chargeId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => accuseOfCrime(prev, targetId, targetKind, chargeId, true));
            }}
            onEnactPunishment={(accusationId, mode) => {
              const accusation = campaign.accusations.find((a) => a.id === accusationId);
              setCampaign((prev) => enactPunishment(prev, accusationId, mode));
              if (mode === 'beasts') {
                audioEngine.playAttack(true);
                setPunishmentCeremony({
                  offenderName: accusation?.targetName ?? 'The Accused',
                  clause: accusation?.clauseRef ?? '§9.2 Damnatio ad Bestias',
                  mode: 'beasts',
                });
                launchCombatMission(campaign.nations[0].id, 'gladiator_games');
              } else {
                audioEngine.playClick();
              }
            }}
            onLodgeProvocatio={(accusationId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => lodgeProvocatio(prev, accusationId));
              showToast('Provocatio ad populum lodged — the sentence is stayed pending the people\'s verdict.');
            }}
            onResolveProvocatio={(accusationId, verdict) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => resolveProvocatio(prev, accusationId, verdict));
              showToast(
                verdict === 'revoke'
                  ? 'Provocatio sustained — the accused is acquitted and the bond restored.'
                  : 'The people uphold the condemnation; sentence may proceed.'
              );
            }}
            onGrantCitizenship={(slaveId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => grantCitizenship(prev, slaveId));
            }}
            onMarrySlave={(slaveId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => marrySlave(prev, slaveId));
            }}
            onAssignSlaveToWork={(slaveId) => {
              audioEngine.playClick();
              setCampaign((prev) => assignSlaveToWork(prev, slaveId));
            }}
            onDisciplineSlave={(slaveId, mode) => {
              audioEngine.playClick();
              const next = disciplineSlave(campaign, slaveId, mode);
              setCampaign(next);
              // Announce only what the engine actually did: a maxed work rate or
              // already-reduced rations is a no-op, not a lesson.
              const scene = ceremonyForSlaveOrder({
                actorName: campaign.profile.name,
                before: campaign,
                after: next,
                slaveId,
                mode,
              });
              if (scene) announceDomusCeremony(scene);
            }}
            onKillSlave={(slaveId) => {
              const slave = campaign.slaves.find((s) => s.id === slaveId);
              const preview = killSlave(campaign, slaveId);
              if (preview === campaign) {
                showToast('That slave is no longer on the rolls.');
                return;
              }
              setRitePrompt({
                title: slave ? `Kill ${slave.name}` : 'Kill a slave',
                clause: 'Lex Atlantis · Servitus · Nulla iura',
                lines: diffConsequences(campaign, preview),
                confirmLabel: 'Let the Lex be done',
                execute: () => {
                  audioEngine.playAttack(true);
                  setCampaign((prev) => killSlave(prev, slaveId));
                },
              });
            }}
            onSellSlave={(slaveId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = sellSlave(prev, slaveId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onTradeSlave={(slaveId, nationId) => {
              audioEngine.playCoins();
              const res = tradeSlave(campaign, slaveId, nationId);
              setCampaign(res.state);
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onSellFamilyMember={(kind, id) => {
              const preview = sellFamilyMember(campaign, kind, id);
              if (!preview.ok) return { ok: false, message: preview.message };
              setRitePrompt({
                title: kind === 'heir' ? 'Sell the heir' : 'Sell the spouse',
                clause: 'Lex Atlantis · Debitum Sanguinis',
                lines: diffConsequences(campaign, preview.state),
                confirmLabel: 'Seal the sale',
                execute: () => {
                  audioEngine.playClick();
                  setCampaign((prev) => {
                    const res = sellFamilyMember(prev, kind, id);
                    if (res.message) showToast(res.message);
                    return res.state;
                  });
                },
              });
              return { ok: true, message: 'The rite is prepared — seal it in the ledger.' };
            }}
            onSetActiveSlave={(slaveId) => {
              audioEngine.playClick();
              setCampaign((prev) => setActiveSlave(prev, slaveId));
            }}
            onBuySlave={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = buySlave(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onBuySlaveGrain={() => {
              setCampaign((prev) => {
                const res = buySlaveGrain(prev);
                showToast(res.message);
                if (res.ok) audioEngine.playCoins();
                return res.state;
              });
            }}
            onSetSlaveRationPolicy={(policy) => {
              setCampaign((prev) => {
                const res = setSlaveRationPolicy(prev, policy);
                showToast(res.message);
                return res.state;
              });
            }}
            onExperimentGenetics={(slaveId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = experimentGenetics(prev, slaveId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onFinanceAction={(action, amount) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                let res: { state: CampaignState; ok: boolean; message: string };
                switch (action) {
                  case 'borrow_personal': res = borrowPersonal(prev, amount); break;
                  case 'repay_personal': res = repayPersonalDebt(prev, amount); break;
                  case 'borrow_imperial': res = borrowImperial(prev, amount); break;
                  case 'repay_imperial': res = repayImperialDebt(prev, amount); break;
                  case 'embezzle': res = transferToPersonal(prev, amount); break;
                  case 'invest': res = transferToImperial(prev, amount); break;
                }
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onInterrogatePrisoner={(prisonerId, techniqueId) => {
              audioEngine.playAttack(true);
              setCampaign((prev) => {
                const res = interrogatePrisoner(prev, prisonerId, techniqueId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onMakeExample={(prisonerId) => {
              audioEngine.playAttack(true);
              setCampaign((prev) => {
                const res = makeExample(prev, prisonerId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onBeastInterrogation={(prisonerId, beastId) => {
              audioEngine.playAttack(true);
              setCampaign((prev) => {
                const res = beastInterrogation(prev, prisonerId, beastId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onViewInterrogation3D={(prisonerName, techniqueId) => {
              audioEngine.playSealStamp();
              setInterrogation3D({ prisonerName, techniqueId });
            }}
            onViewBeastLab3D={(beastId) => {
              audioEngine.playSealStamp();
              const beast = campaign.pets.find((b) => b.id === beastId);
              if (!beast) return;
              const partner = campaign.pets.find((b) => b.tamed && b.id !== beastId);
              const colors = beastAppearance(beast);
              const partnerColors = partner ? beastAppearance(partner) : colors;
              setBeastLab3D({
                parentAName: beast.name,
                parentAColors: colors,
                parentBName: partner?.name ?? 'Awaiting Partner',
                parentBColors: partnerColors,
                progenyName: `Progeny of ${beast.name.split(' ')[0]}`,
                progenyColors: colors,
                mode: 'breed',
              });
            }}
            onViewZersetzung3D={(targetName, techniqueId, techniqueName) => {
              audioEngine.playSealStamp();
              setZersetzung3D({ targetName, techniqueId, techniqueName });
            }}
            onViewTortureDungeon3D={(techniqueId) => {
              audioEngine.playSealStamp();
              setTortureDungeon3D({ techniqueId });
            }}
            onPerformTortureAct={async (description, targetNationId) => {
              audioEngine.playAttack(true);
              try {
                const res = await fetch('/api/torture-act', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    playerName: campaign.profile.name,
                    officeTitle: campaign.currentOfficeId === 'executioner' ? 'Imperial Executioner' : 'Imperial Torturer',
                    targetName: campaign.nations.find((n) => n.id === targetNationId)?.name ?? 'the condemned',
                    targetNationName: campaign.nations.find((n) => n.id === targetNationId)?.name ?? 'the enemy nation',
                    description,
                  }),
                });
                const graded = (await res.json()) as { wickedness?: number; dinariiReward?: number; speech?: string; error?: string };
                if (graded.error) { showToast(graded.error); return; }
                const result = {
                  wickedness: graded.wickedness ?? 40,
                  deterrence: graded.wickedness ?? 40,
                  dinariiReward: graded.dinariiReward ?? 200,
                  ethicalDelta: -Math.round((graded.wickedness ?? 40) / 4),
                  spreadAbroad: graded.wickedness ?? 40,
                  speech: graded.speech ?? '',
                };
                setCampaign((prev) => {
                  const out = applyTortureAct(prev, targetNationId, result);
                  if (!out.ok) showToast(out.message);
                  return out.state;
                });
                showToast(graded.speech ?? 'The act is done.');
              } catch {
                showToast('The torture act could not be graded.');
              }
            }}
            onRequestNewIdentity={() => {
              audioEngine.playSealStamp();
              const res = requestNewIdentity(campaign);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onViewBeastZoo3D={() => {
              audioEngine.playSealStamp();
              setBeastZoo3D(true);
            }}
            onViewSlaveRanch3D={() => {
              audioEngine.playSealStamp();
              setSlaveRanch3D(true);
            }}
            onApplyZersetzung={(targetId, targetKind, techniqueId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = applyZersetzung(prev, targetId, targetKind, techniqueId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onEnslaveInmate={(inmateId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = enslaveInmate(prev, inmateId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onTortureInmate={(inmateId) => {
              audioEngine.playAttack(true);
              setCampaign((prev) => {
                const res = tortureInmate(prev, inmateId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onExperimentOnInmate={(inmateId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = experimentOnInmate(prev, inmateId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onDevelopWonderWeapon={(weaponId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = developWonderWeapon(prev, weaponId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onDeployWonderWeapon={(weaponId, nationId) => {
              audioEngine.playComboDetonation();
              setCampaign((prev) => {
                const res = deployWonderWeapon(prev, weaponId, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onChooseEugenicsTraits={(approved, rejected) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => chooseEugenicsTraits(prev, approved, rejected));
            }}
            onTerminateUnfitHeir={(heirId) => {
              const preview = terminateUnfitHeir(campaign, heirId);
              if (!preview.ok) {
                showToast(preview.message);
                return;
              }
              setRitePrompt({
                title: 'Terminate the unfit heir',
                clause: 'Lex Atlantis · Eugenetica · Infanticidium',
                lines: diffConsequences(campaign, preview.state),
                confirmLabel: 'Let the standard be kept',
                execute: () => {
                  audioEngine.playAttack(true);
                  setCampaign((prev) => {
                    const res = terminateUnfitHeir(prev, heirId);
                    if (!res.ok) showToast(res.message);
                    return res.state;
                  });
                },
              });
            }}
            onEnslaveUnfitHeir={(heirId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = enslaveUnfitHeir(prev, heirId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onTerminateUnfitLineage={() => {
              const preview = terminateUnfitLineage(campaign);
              if (!preview.ok) {
                showToast(preview.message);
                return;
              }
              setRitePrompt({
                title: 'Purge the unfit lineage',
                clause: 'Lex Atlantis · Eugenetica · Familicidium',
                lines: diffConsequences(campaign, preview.state),
                confirmLabel: 'Purge the line',
                execute: () => {
                  audioEngine.playAttack(true);
                  setCampaign((prev) => {
                    const res = terminateUnfitLineage(prev);
                    if (!res.ok) showToast(res.message);
                    return res.state;
                  });
                },
              });
            }}
            onSentenceUnfitToOrphanage={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = sentenceUnfitToOrphanage(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onAbolishEugenics={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const next = abolishEugenics(prev);
                if (next !== prev) showToast('The gene-vats fall silent.');
                return next;
              });
            }}
            onEmancipateSlaves={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const next = emancipateSlaves(prev);
                if (next !== prev) showToast('The chains are struck.');
                return next;
              });
            }}
            onDemocratizeSociety={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const next = democratizeSociety(prev);
                if (next !== prev) showToast('The Councils are opened; the shadow recedes.');
                return next;
              });
            }}
            onRehabilitateInmate={(inmateId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = rehabilitateInmate(prev, inmateId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onDischargeInmate={(inmateId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = dischargeInmate(prev, inmateId);
                showToast(res.message);
                return res.state;
              });
            }}
            onTryOwnOfficers={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = tryOwnOfficers(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onPardonPrisoners={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = pardonPrisoners(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onDeclareAtlantisReligion={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = declareAtlantisReligion(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onDeclareImperatorGod={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = declareImperatorGod(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onProclaimDivus={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = proclaimDivus(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onDisposeRemains={(remainsId, method) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = disposeRemains(prev, remainsId, method);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onDisposeAllRemains={(method) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = disposeAllRemains(prev, method);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onTakeUpWarProfession={(profession, targetKind, targetId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = takeUpWarProfession(prev, profession, targetKind, targetId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onBuyArenaWeapon={(weaponId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = buyArenaWeapon(prev, weaponId as ArenaWeaponId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onEquipArenaWeapon={(loadoutKey, weaponId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = equipArenaWeapon(prev, loadoutKey, weaponId as ArenaWeaponId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onUnequipArenaWeapon={(loadoutKey) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = unequipArenaWeapon(prev, loadoutKey);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onTreatArenaWounds={(fighterKey) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = treatArenaWounds(prev, fighterKey);
                showToast(res.message);
                return res.state;
              });
            }}
            onTrainArenaFighter={(fighterKey) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = trainArenaFighter(prev, fighterKey);
                showToast(res.message);
                return res.state;
              });
            }}
            onEnrollMadchen={(heirId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = enrollInMadchen(prev, heirId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onEnrollJungen={(heirId) => {
              // Wave 110 — the Concilium Umbrae takes a son of mind.
              const res = enrollInJungen(campaign, heirId);
              if (res.ok) {
                setCampaign(res.state);
                audioEngine.playSealStamp();
              }
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onTreatJungen={(heirId) => {
              // Wave 110 — the psychiatrist eases darkness by d6+3, four sessions at most.
              const res = treatJungeDarkness(campaign, heirId);
              if (res.ok) {
                setCampaign(res.state);
                audioEngine.playClick();
              }
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onEnterMadchenBloodRite={(heirId: string) =>
              launchSpectatorBout('unterkind_practice', undefined, undefined, heirId)
            }
            onRollMadchenBloodlust={(heirId: string) => {
              // Wave 105 — the bloodlust die only: training cycles (and so the
              // four-cycle road to Elite) are deliberately left untouched.
              const res = rollMadchenBloodlust(campaign, heirId);
              if (res.ok) {
                setCampaign(res.state);
                showToast(res.message);
              } else {
                showToast(res.message);
              }
            }}
            onExecuteMadchenExecution={(heirId: string, targetId: string) => {
              const res = performMadchenExecution(campaign, heirId, targetId);
              if (res.ok) {
                setCampaign(res.state);
                showToast(res.message);
                audioEngine.playSealStamp();
                // Wave 118 — the execution is played in the citadel, not in a
                // detached cinematic: one stage, severed severity from the rung.
                const cine = madchenStrikeSceneForExecution(campaign, heirId, targetId, res.success);
                if (cine) {
                  setStrikeCine(null);
                  openWorldStage({
                    actorId: heirId,
                    actorName: cine.killerName,
                    targetId,
                    targetName: cine.victimName,
                    targetKind: cine.victimKind,
                    school: 'madchen',
                    method: 'execution',
                    success: res.success,
                    bloodlust: cine.bloodlust,
                  });
                }
              }
              return { ok: res.ok, message: res.message };
            }}
            onHeirInteract={(heirId: string, kind: 'compliment' | 'bribe' | 'gift') => {
              // Wave 105 — the child's affinity and mood answer to words, a purse, a gift.
              const res =
                kind === 'compliment' ? complimentHeir(campaign, heirId) : kind === 'bribe' ? bribeHeir(campaign, heirId) : giftHeir(campaign, heirId);
              if (res.ok) setCampaign(res.state);
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onHireFamilyPsychiatrist={(quality) => {
              const res = hireFamilyPsychiatrist(campaign, quality);
              if (res.ok) {
                setCampaign(res.state);
                audioEngine.playSealStamp();
              }
              showToast(res.message);
            }}
            onDismissFamilyPsychiatrist={() => {
              const res = dismissFamilyPsychiatrist(campaign);
              if (res.ok) setCampaign(res.state);
              showToast(res.message);
            }}
            onFamilyIntervention={(targetId) => {
              const res = requestFamilyIntervention(campaign, targetId);
              if (res.ok) setCampaign(res.state);
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onExecuteMadchenOperation={(heirId: string, kind: MadchenOperationKind, targetId: string) => {
              const res = performMadchenOperation(campaign, heirId, kind, targetId);
              if (res.ok) {
                setCampaign(res.state);
                showToast(res.message);
                audioEngine.playSealStamp();
                // Wave 118 — every Mädchen operation opens the same citadel
                // stage on the yard (sabotage … spectacle_execution).
                const cine = madchenStrikeSceneForOperation(campaign, heirId, kind, targetId, res.success);
                if (cine) {
                  setStrikeCine(null);
                  openWorldStage({
                    actorId: heirId,
                    actorName: cine.killerName,
                    targetId,
                    targetName: cine.victimName,
                    targetKind: cine.victimKind,
                    school: 'madchen',
                    method: kind,
                    success: res.success,
                    bloodlust: cine.bloodlust,
                  });
                }
              }
              return { ok: res.ok, message: res.message };
            }}
            onMadchenStrike={(heirId: string, targetId: string, method: SchoolStrikeMethod) => {
              // Wave 114 — the Mädchen Strike Palette (assassinate / humiliate) on
              // any target: citizens, beasts, pets, family, the psychiatrist.
              const strike = madchenStrikeFn();
              if (!strike) {
                const message = 'The Strike Palette is still being drawn in the engine — the Atlantis Mädchen cannot strike yet.';
                showToast(message);
                return { ok: false, message };
              }
              const res = strike(campaign, heirId, targetId, method);
              if (res.ok) {
                setCampaign(res.state);
                showToast(res.message);
                audioEngine.playSealStamp();
                // Wave 118 — the School Strike Palette's Mädchen blades
                // (assassinate / humiliate) play in the citadel world too.
                // The target is named from the same list the blade resolved on.
                const target = madchenTargetList(campaign, heirId).find((t) => t.id === targetId);
                const heir = campaign.dynasty.heirs.find((h) => h.id === heirId);
                openWorldStage({
                  actorId: heirId,
                  actorName: heir?.name,
                  targetId,
                  targetName: target?.name ?? targetId,
                  targetKind: target?.kind,
                  school: 'madchen',
                  method,
                  // madchenStrikeFn's shared SchoolStrikeFn type erases the
                  // engine's success flag; the resolved result still carries it.
                  success: (res as unknown as { success?: boolean }).success === true,
                  bloodlust: heir?.madchen?.bloodlust ?? 0,
                });
              } else {
                showToast(res.message);
              }
              return { ok: res.ok, message: res.message };
            }}
            onRollJungeDarkness={(heirId: string) => {
              // Wave 116 — the Atlantis Jungen darkness die: any enrolled Junge,
              // repeatable within a cycle like the Mädchen bloodlust roll.
              const res = rollJungeDarkness(campaign, heirId);
              if (res.ok) {
                setCampaign(res.state);
                audioEngine.playJungenCue('jungen_roll');
                if (jungenLedgeCrossed(campaign, res.state)) audioEngine.playJungenCue('jungen_ledge');
              }
              showToast(res.message);
            }}
            onJungeStrike={(
              heirId: string,
              targetId: string,
              method: SchoolStrikeMethod,
              options?: SchoolStrikeOptions
            ) => {
              // Wave 116 — the Jungen's two blades: Zersetzung and torture; only a
              // Junge · Elite may strike. Wave 119 — Zersetzung is the eleven-technique
              // duel: the chosen technique and gang brother go to the resolver.
              if (method !== 'zersetzung' && method !== 'torture') {
                const message = 'The Atlantis Jungen answer only Zersetzung and torture.';
                showToast(message);
                return { ok: false, message };
              }
              const res =
                method === 'zersetzung'
                  ? jungeStrike(
                      campaign,
                      heirId,
                      targetId,
                      method,
                      options?.techniqueId ?? 'simple_sabotage',
                      options?.gangBrotherId ?? null
                    )
                  : jungeStrike(campaign, heirId, targetId, method);
              if (res.ok) {
                setCampaign(res.state);
                showToast(res.message);
                // Wave 125 — the Jungen's own voice: a landed strike is a thread
                // pulled and released, a slip goes slack; never the wax seal stamp.
                audioEngine.playJungenCue('jungen_strike', { slip: res.outcome?.success === false });
                if (jungenLedgeCrossed(campaign, res.state)) audioEngine.playJungenCue('jungen_ledge');
                // Wave 118 — a landed Jungen strike (Zersetzung / torture) is
                // played in the citadel: shadow palette, thread glyph, the
                // target's own silhouette. A failed roll is a bloodless miss.
                const outcome = res.outcome;
                if (outcome) {
                  // Wave 120 — the Zersetzung duel's chosen technique and any
                  // called gang brother ride to the world-stage banner. The
                  // technique name is the resolver's own; the brother's name
                  // is read from the dynasty (the outcome carries only his id).
                  const duel = outcome.method === 'zersetzung' ? outcome.zersetzung : undefined;
                  const gangBrotherName = duel?.gangBrotherId
                    ? campaign.dynasty.heirs.find((h) => h.id === duel.gangBrotherId)?.name
                    : undefined;
                  // Wave 197 — the victim's kind and species ride from the
                  // campaign's own records (a pet or beast is not a citizen).
                  const victim = jungenStageVictim(campaign, {
                    targetId: outcome.targetId,
                    targetKind: outcome.targetKind,
                  });
                  if (outcome.method === 'torture') {
                    // Wave 197 — torture is worked in the dungeon, not on a street stage.
                    setTortureDungeon3D({ prisonerName: outcome.targetName });
                  } else openWorldStage({
                    actorId: heirId,
                    targetId: outcome.targetId,
                    targetName: outcome.targetName,
                    targetKind: victim.targetKind,
                    species: victim.species ?? undefined,
                    school: 'jungen',
                    method: outcome.method,
                    success: outcome.success,
                    ...(duel
                      ? {
                          techniqueName: duel.techniqueName,
                          gangBrotherName,
                          // Wave 121 — only the Zersetzung outcome carries the ghost ending;
                          // the director keeps them for a Junge Zersetzung request alone.
                          ghost: duel.ghost === true,
                          humiliationAfter: duel.humiliationAfter,
                        }
                      : {}),
                  });
                }
              } else {
                showToast(res.message);
              }
              return { ok: res.ok, message: res.message };
            }}
            onPerformJungenRite={(heirId: string, kind: JungenMindRiteKind, proof?: JungenRiteProof) => {
              // Wave 116 — seal the next mind rite in the fixed order; the fourth
              // rite plus four drills graduates him through graduateJungenIfReady.
              // Wave 118 Lane A: a proof-bearing rite (the panel supplies the
              // target proof as the third argument); proof-less calls still refuse.
              const res = performJungenRite(campaign, heirId, kind, proof ?? {});
              if (!res.ok) {
                showToast(res.message);
                return { ok: false, message: res.message };
              }
              const graded = graduateJungenIfReady(res.state, heirId);
              const graduatedNow = graded !== res.state;
              setCampaign(graded);
              audioEngine.playSealStamp();
              const message = graduatedNow ? `${res.message} ${graded.markusBriefing ?? ''}`.trim() : res.message;
              showToast(message);
              // Wave 118 — a sealed rite is played where it was worked: the
              // target is read back from the operation the engine just wrote.
              const sealedHeir = graded.dynasty.heirs.find((h) => h.id === heirId);
              const ops = sealedHeir?.jungen?.operations;
              const lastOp = ops && ops.length > 0 ? ops[ops.length - 1] : undefined;
              if (lastOp && lastOp.targetId) {
                const resolved = jungeTargetList(campaign, heirId).find((t) => t.id === lastOp.targetId);
                const riteTargetName = lastOp.targetName || resolved?.name || lastOp.targetId;
                // Wave 197 — the rite names a real victim: a slave, pet or
                // beast keeps its kind and species on the stage (a guard or
                // prisoner folds to the right silhouette too).
                const fallbackKind = kind === 'interrogation' ? 'prisoner' : kind === 'splicing' ? 'slave' : 'citizen';
                const victim = jungenStageVictim(campaign, {
                  targetId: lastOp.targetId,
                  targetKind: resolved?.kind ?? fallbackKind,
                });
                if (kind === 'torture') {
                  // Wave 197 — the mind-rite's torture is taken to the dungeon.
                  setTortureDungeon3D({ prisonerName: riteTargetName });
                } else openWorldStage({
                  actorId: heirId,
                  actorName: sealedHeir?.name,
                  targetId: lastOp.targetId,
                  targetName: riteTargetName,
                  targetKind: victim.targetKind,
                  species: victim.species ?? undefined,
                  school: 'jungen',
                  method: kind,
                  success: true,
                });
              }
              return { ok: true, message };
            }}
            onAddJungenGangBrother={(heirId: string, brotherId: string) => {
              // Wave 116 — a Junge's gang, at most four brothers.
              const res = addJungenGangBrother(campaign, heirId, brotherId);
              if (res.ok) {
                setCampaign(res.state);
                audioEngine.playClick();
              }
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onDoseJungeVice={(heirId: string, substance: SubstanceId) => {
              // Wave 116 — one dose per cycle from the black cabinet.
              const res = doseJungeVice(campaign, heirId, substance);
              if (res.ok) {
                setCampaign(res.state);
                audioEngine.playClick();
              }
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onEnsureJungenMissionBoard={(jungeId: string) => {
              // Wave 116 — write this cycle's four petitions to the save.
              const ensured = ensureJungenMissionBoard(campaign, jungeId);
              if (ensured.created) {
                setCampaign(ensured.state);
                playJungenMissionCue('open');
                const message = `The mission board is drawn for the cycle: ${ensured.offers.length} petitions wait on the purse.`;
                showToast(message);
                return { ok: true, message };
              }
              const message =
                ensured.offers.length > 0
                  ? `The mission board already stands for this cycle — ${ensured.offers.length} petitions wait on the purse.`
                  : jungenMissionBoardLock(campaign, jungeId).reason || 'The board could not be drawn.';
              showToast(message);
              return { ok: false, message };
            }}
            onOutbidJungenMission={(jungeId: string, missionId: string) => {
              // Wave 116 — sweeten one petition so it jumps the patronage queue.
              const res = outbidJungenMission(campaign, jungeId, missionId);
              if (res.ok) {
                setCampaign(res.state);
                playJungenMissionCue('whisper');
              }
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onLayJungenGroundwork={(jungeId: string, missionId: string, targetId: string) => {
              // Wave 197 — the player's extra action: lay groundwork for a better roll.
              const res = applyJungenMissionGroundwork(campaign, jungeId, missionId, targetId);
              if (res.ok) setCampaign(res.state);
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onResolveJungenMission={(
              jungeId: string,
              missionId: string,
              methods: Record<string, JungenMissionMethod>,
              escalate: boolean
            ) => {
              // Wave 116 — answer the leading petition with a method for every target.
              const res = resolveJungenMission(campaign, jungeId, missionId, methods, { escalate });
              if (res.ok) {
                setCampaign(res.state);
                playJungenMissionCue((res.outcomes ?? []).some((outcome) => outcome.success) ? 'seal' : 'backfire');
                // Wave 197 — the answered petition is played, target by target, in
                // the 3D Imperium instead of vanishing into a toast.
                const actorName = campaign.dynasty.heirs.find((h) => h.id === jungeId)?.name;
                const stagedInputs = (res.outcomes ?? []).map((outcome) => {
                  // Wave 197 — a petition target is a seeded citizen (the board
                  // links no slave, pet or beast); the resolver still reads
                  // the campaign records so a real victim keeps its kind.
                  const victim = jungenStageVictim(campaign, { targetId: outcome.targetId });
                  return {
                    actorId: jungeId,
                    actorName,
                    targetId: outcome.targetId,
                    targetName: outcome.targetName,
                    targetKind: victim.targetKind,
                    species: victim.species ?? undefined,
                    school: 'jungen' as const,
                    method: outcome.method,
                    success: outcome.success,
                  };
                });
                if (stagedInputs.length > 0) openWorldStageSequence(stagedInputs);
              }
              showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onMissionCue={playJungenMissionCue}
            onReopenCycleDigest={setCycleDigest}
            onSpawnOperative={(roleId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = spawnOperative(prev, roleId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onDismissOperative={(operativeId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = dismissOperative(prev, operativeId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onDirectOperative={(operativeId, directive) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = directOperative(prev, operativeId, directive);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onAscendAsHeir={(heirId: string) => {
              audioEngine.playVictory();
              const res = ascendAsHeir(campaign, heirId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onAdoptOrTameBeast={(beastId: string) => {
              audioEngine.playSealStamp();
              const res = adoptOrTameBeast(campaign, beastId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onTrainBeast={(beastId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = trainBeast(prev, beastId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onBreedBeasts={(a, b) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = breedBeasts(prev, a, b);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onArmBeast={(beastId, armId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = armBeast(prev, beastId, armId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onExposeBeast={(beastId, exposureId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = exposeBeast(prev, beastId, exposureId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onCrossBreedBeasts={(a, b) => {
              audioEngine.playSealStamp();
              const res = crossBreedBeasts(campaign, a, b);
              if (!res.ok) {
                showToast(res.message);
                return;
              }
              const beastA = campaign.pets.find((p) => p.id === a);
              const beastB = campaign.pets.find((p) => p.id === b);
              const progeny = res.state.pets[res.state.pets.length - 1];
              setCampaign(res.state);
              if (beastA && beastB && progeny) {
                const appearance = beastAppearance(progeny);
                setEugenicsCinematic({
                  mode: 'beast',
                  sireName: beastA.name,
                  sireColors: beastAppearance(beastA),
                  damName: beastB.name,
                  damColors: beastAppearance(beastB),
                  progenyName: progeny.name,
                  progenyColors: appearance,
                  progenyStrainName: appearance.strainName,
                  cost: res.cost,
                });
              }
            }}
            onSellBeast={(beastId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = sellBeast(prev, beastId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onTradeBeast={(beastId, nationId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = tradeBeast(prev, beastId, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onSpliceBeast={(beastId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = spliceBeastGenetics(prev, beastId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onHybridBreedSentient={(beastId, targetId, kind) => {
              audioEngine.playAttack(true);
              const res = hybridBreedSentient(campaign, beastId, targetId, kind);
              if (!res.ok) {
                showToast(res.message);
                return;
              }
              const beast = campaign.pets.find((p) => p.id === beastId);
              const hybrid = res.state.pets[res.state.pets.length - 1];
              if (!beast || !hybrid) {
                setCampaign(res.state);
                return;
              }
              const subjectName =
                kind === 'slave'
                  ? campaign.slaves.find((s) => s.id === targetId)?.name ?? 'the condemned'
                  : kind === 'heir'
                    ? campaign.dynasty.heirs.find((h) => h.id === targetId)?.name ?? 'the condemned'
                    : campaign.dynasty.spouseName ?? 'the condemned';
              const subjectRole =
                kind === 'slave'
                  ? 'a slave of the house'
                  : kind === 'heir'
                    ? 'an heir of the house'
                    : "the Sovereign's spouse";
              const appearance = beastAppearance(hybrid);
              setCampaign(res.state);
              setEugenicsCinematic({
                mode: 'sentient',
                sireName: beast.name,
                sireColors: beastAppearance(beast),
                subjectName,
                subjectRole,
                subjectKind: kind,
                progenyName: hybrid.name,
                progenyColors: appearance,
                progenyStrainName: appearance.strainName,
                cost: res.cost,
                ethicsDelta: res.ethicsDelta,
                tyrannyDelta: res.tyrannyDelta,
              });
            }}
            onCloneBeast={(beastId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = cloneBeast(prev, beastId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onExperimentBeast={(beastId, strainId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = runBeastExperiment(prev, beastId, strainId);
                if (!res.ok) showToast(res.message);
                else showToast(res.message);
                return res.state;
              });
            }}
            onStartRace={(playerKey, wager, unleashHellhound) => {
              const res = startRace(campaign, playerKey, wager, unleashHellhound);
              if (!res.ok) {
                showToast(res.message);
                return { ok: false, message: res.message };
              }
              audioEngine.playSealStamp();
              setCampaign(res.state);
              setRace3DOpen(true);
              showToast('The Ludi Cursus is open. Five racers. One finish.');
              return { ok: true, message: res.message };
            }}
            onProclaimCursus={(championKey) => {
              const res = proclaimCursusChampionship(campaign, championKey);
              if (!res.ok) {
                showToast(res.message);
                return { ok: false, message: res.message };
              }
              audioEngine.playSealStamp();
              setCampaign(res.state);
              showToast(res.message);
              return { ok: true, message: res.message };
            }}
            onNominateCursusChampion={(newKey) => {
              const res = nominateCursusChampion(campaign, newKey);
              if (!res.ok) {
                showToast(res.message);
                return { ok: false, message: res.message };
              }
              audioEngine.playSealStamp();
              setCampaign(res.state);
              showToast(res.message);
              return { ok: true, message: res.message };
            }}
            onAbandonCursus={() => {
              const res = abandonCursusChampionship(campaign);
              if (!res.ok) {
                showToast(res.message);
                return { ok: false, message: res.message };
              }
              setCampaign(res.state);
              showToast(res.message);
              return { ok: true, message: res.message };
            }}
            onResolveRace={() => {
              const res = resolveRace(campaign);
              if (!res.ok) {
                showToast(res.message);
                return { ok: false, message: res.message };
              }
              audioEngine.playVictory();
              setCampaign(res.state);
              showToast(res.message);
              return { ok: true, message: res.message };
            }}
            onInterveneRace={(kind, targetKey) => {
              const res = interveneInRace(campaign, kind as RaceInterventionKind, targetKey);
              if (!res.ok) {
                showToast(res.message);
                return { ok: false, message: res.message };
              }
              setCampaign(res.state);
              showToast(res.message);
              return { ok: true, message: res.message };
            }}
            onOpenRace3D={() => setRace3DOpen(true)}
            onRequestMissionAlly={(target) => {
              audioEngine.playClick();
              const res = requestMissionAllySupport(campaign, target);
              setCampaign(res.state);
              return { accepted: res.accepted, message: res.message };
            }}
            onTriggerFamilyArgument={(topic) => {
              audioEngine.playClick();
              const res = triggerFamilyArgument(campaign, topic);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onResolveFamilyArgument={(choiceId: string) => {
              audioEngine.playSealStamp();
              const res = resolveFamilyArgument(campaign, choiceId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onResolveFamilyArgumentByChat={(text: string) => {
              audioEngine.playSealStamp();
              const res = resolveFamilyArgumentByChat(campaign, text);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onApplyFamilyChatOutcome={(memberId, message, grievanceDelta, childrenHappyDelta) => {
              setCampaign((prev) => applyFamilyChatOutcome(prev, memberId, message, grievanceDelta, childrenHappyDelta));
            }}
            onDecreeChildPunishment={(punishment) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => decreeChildPunishmentAsImperator(prev, punishment));
            }}
            onImperatorDictatesPunishment={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => imperatorDictatesPunishment(prev));
            }}
            onBargainWithImperator={(approach) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => bargainWithImperator(prev, approach));
            }}
            onObeyImperialMandate={(harsher) => {
              const mandate = campaign.imperialMandate;
              audioEngine.playClick();
              setCampaign((prev) => obeyImperialMandate(prev, harsher));
              if (harsher) {
                // The punishment is enacted before the Imperium's eyes — in the Amphitheater.
                setPunishmentCeremony({
                  offenderName: mandate?.childName ?? 'The Accused',
                  clause: mandate?.clauseRef ?? '§9.4 De Poenis et Carcere',
                  mode: 'harsher',
                });
                launchCombatMission(campaign.nations[0].id, 'gladiator_games');
              }
            }}
            onLaunchSwarmOperation={(swarmId, kind, targetNationId, autonomyMode) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => launchSwarmOperation(prev, swarmId, kind, targetNationId, autonomyMode));
            }}
            onSetSwarmMode={(swarmId, mode) => {
              audioEngine.playClick();
              setCampaign((prev) => setSwarmAutonomyMode(prev, swarmId, mode));
            }}
            onCreateCustomSwarm={(params) => {
              audioEngine.playSealStamp();
              const res = createCustomSwarm(campaign, params);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onAcceptHandoff={(handoffId) => {
              audioEngine.playSealStamp();
              const res = acceptSwarmHandoff(campaign, handoffId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onRunBftConsensus={(params) => {
              audioEngine.playSealStamp();
              const res = runBftConsensus(campaign, params);
              setCampaign(res.state);
            }}
            onDispatchSwarmDirective={(text, channel) => {
              audioEngine.playClick();
              setCampaign((prev) => dispatchPlayerSwarmDirective(prev, text, channel));
            }}
            onApplyLiveSwarmDeliberation={(payload) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => applyLiveSwarmDeliberation(prev, payload));
            }}
            onDeploySwarmToBattle={(nationId, missionType, swarmId) =>
              launchCombatMission(nationId, missionType, 0, swarmId)
            }
            onStartLanguageForge={(swarmId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = startLanguageForge(prev, swarmId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onForgeLanguageStep={(languageId, approach) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = forgeLanguageStep(prev, languageId, approach);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onAdoptLinguaFranca={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = adoptLinguaFranca(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onExplore3DWorld={() => {
              audioEngine.playClick();
              if (canAccessStageTheater(campaign, 'world3d', Boolean(combat))) {
                setTheater('world3d');
              }
            }}
            onDeclareCensus={(choice) => {
              const docket = censusDocket(campaign);
              const option = docket.options.find((offer) => offer.choice === choice);
              if (!option) {
                return { ok: false, message: 'The lustrum is not open.' };
              }
              const label = censusClassLabel(option.censusClass);
              const auditLine =
                option.heatAfter >= CENSUS_AUDIT_THRESHOLD
                  ? `This filing is doubtful enough to be audited one cycle later: a fine of up to ${CENSUS_FINE_CAP} DA, a mark of suspicion, and one class struck from your name.`
                  : 'No audit falls on this filing as it stands.';
              setRitePrompt({
                title: 'The Lustrum — the professio',
                clause: 'Lex Atlantis · Census · §2.1',
                lines: [
                  `The Chancery reads ${docket.assessedWealth} DA.`,
                  `You declare ${option.declaredWealth} DA — ${label.latin} (${label.gloss}).`,
                  `Tributum: ${option.tributum} DA.`,
                  option.personalDebt > 0
                    ? `${option.personalDebt} DA of that bill goes to your personal debt.`
                    : '',
                  `The censor's standing after this filing: ${censusTierWord(option.heatAfter)}.`,
                  auditLine,
                ].filter(Boolean),
                confirmLabel: 'Swear the declaration',
                execute: () => {
                  audioEngine.playSealStamp();
                  setCampaign((prev) => {
                    const res = applyCensusDeclaration(prev, choice);
                    if (res.message) showToast(res.message);
                    return res.state;
                  });
                },
              });
              return { ok: true, message: 'The rite is prepared — seal it in the ledger.' };
            }}
            onApplyDamnatio={(factionId) => {
              const preview = applyDamnatio(campaign, factionId);
              if (!preview.ok) {
                return { ok: false, message: preview.message };
              }
              const record = (preview.state.damnatio ?? []).find(
                (strike) => strike.targetFactionId === factionId && strike.cycle === campaign.cycle
              );
              const targetBefore = campaign.rivalFactions.find((faction) => faction.id === factionId);
              const targetAfter = preview.state.rivalFactions.find((faction) => faction.id === factionId);
              const erased = (record?.erasedEntryIds ?? [])
                .map((id) => campaign.polityChronicle.find((entry) => entry.id === id))
                .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
              const erasedLine =
                erased.length > 0
                  ? `The archive erases ${erased.length} entr${erased.length === 1 ? 'y' : 'ies'} that named the condemned: ${erased.map((entry) => `“${entry.headline}”`).join('; ')}.`
                  : 'No entry in the archive names the condemned; the lacuna alone will record the strike.';
              const retainedLine =
                record && record.exposesOnCycle > 0
                  ? `The Witness Chain keeps the name, the erased entries and your seal — and will surface the erasure in cycle ${record.exposesOnCycle}.`
                  : 'The Witness Chain keeps the name, the erased entries and your seal; under total control the chain will not speak.';
              const standingLine =
                targetBefore && targetAfter
                  ? `${targetBefore.leaderName}'s standing falls from ${targetBefore.influence} to ${targetAfter.influence}; the Opposition it fed falls from ${campaign.oppositionPower} to ${preview.state.oppositionPower}.`
                  : '';
              setRitePrompt({
                title: 'Strike a name from the archive',
                clause: '§5.3 Witness Chain · §14.2 Exemplum Infamiae',
                lines: [
                  preview.message,
                  erasedLine,
                  retainedLine,
                  standingLine,
                  ...diffConsequences(campaign, preview.state),
                ].filter(Boolean),
                confirmLabel: 'Seal the lacuna',
                execute: () => {
                  audioEngine.playSealStamp();
                  setCampaign((prev) => {
                    const res = applyDamnatio(prev, factionId);
                    if (res.message) showToast(res.message);
                    return res.state;
                  });
                },
              });
              return { ok: true, message: 'The rite is prepared — seal it in the ledger.' };
            }}
            onAdvanceCycle={() => {
              audioEngine.playClick();
              advanceCycle();
            }}
          />
        )}

        {theater === 'world3d' && (
          <ImperiumWorld3DView
            {...worldRiteCallbacks}
            campaign={campaign}
            civicFocusRequest={civicFocusRequest}
            arenaReturnFocusRequest={arenaReturnFocusRequest}
            onArenaReturnFocusHandled={() => setArenaReturnFocusRequest(null)}
            stageRequest={worldStageRequest}
            onStageRequestHandled={handleWorldStageHandled}
            onOpenOfficePractica={() => {
              audioEngine.playClick();
              // Clear first, then set on the next tick (same one-shot pattern
              // as guide navigation) so the Arena tab always opens and a
              // lingering external tab cannot override the player's choices.
              setGuidePolityTab(null);
              window.setTimeout(() => setGuidePolityTab('arena'), 0);
              setTheater('polity');
            }}
            onOpenResearchWindow={() => {
              audioEngine.playClick();
              setTechTreeOpen(true);
            }}
            onLicenseTech={(nationId, techId) => {
              const result = exchangeTech(campaign, nationId, techId);
              if (result.ok) {
                audioEngine.playSealStamp();
                setCampaign(result.state);
              }
              showToast(result.message);
              return { ok: result.ok, message: result.message };
            }}
            onOpenTradeRoute={(fromNationId, toNationId) => {
              if (campaign.dinarii < TRADE_ROUTE_COST) {
                const message = `Requires ${TRADE_ROUTE_COST} DA to open a trade corridor.`;
                showToast(message);
                return { ok: false, message };
              }
              const before = campaign.tradeRoutes.length;
              const next = establishTradeRoute(campaign, fromNationId, toNationId);
              if (next.tradeRoutes.length <= before) {
                const message = 'No corridor was opened — the lane is already open, blocked, or the treasury is short.';
                showToast(message);
                return { ok: false, message };
              }
              audioEngine.playCoins();
              setCampaign(next);
              const newest = next.tradeRoutes[next.tradeRoutes.length - 1];
              const from = next.nations.find((nation) => nation.id === fromNationId);
              const to = next.nations.find((nation) => nation.id === toNationId);
              const message = `Opened a trade corridor: ${from?.name ?? fromNationId} ↔ ${to?.name ?? toNationId} · +${newest?.netYield ?? 0} DA/cycle (${TRADE_ROUTE_COST} DA).`;
              showToast(message);
              return { ok: true, message };
            }}
            onMaximizeTradeRoutes={() => {
              const result = maximizeTradeRoutes(campaign);
              if (result.opened === 0) {
                const message = `No new corridor could be opened with ${campaign.dinarii} DA.`;
                showToast(message);
                return { ok: false, message };
              }
              audioEngine.playCoins();
              setCampaign(result.state);
              const message = `Opened ${result.opened} corridor${result.opened === 1 ? '' : 's'} for ${result.spent} DA.`;
              showToast(message);
              return { ok: true, message };
            }}
            onNavigateTheater={(nextTheater) => {
              audioEngine.playClick();
              if (canAccessStageTheater(campaign, nextTheater, Boolean(combat))) {
                setTheater(nextTheater);
              }
            }}
            onLaunchGladiatorGames={() => launchCombatMission(campaign.nations[0].id, 'gladiator_games', 0, undefined, true)}
            onLaunchArenaTrial={() => launchCombatMission(campaign.nations[0].id, 'arena_trial', 0, undefined, true)}
            onPerformCivicDuty={(dutyId, choiceId): WorldRiteOutcome => {
              const result = performCivicRoleDuty(campaign, dutyId, choiceId);
              showToast(result.message);
              if (result.ok) {
                audioEngine.playSealStamp();
                setCampaign(result.state);
              }
              // W2-H: hand the outcome back so WorldRitesPanel can echo it inline.
              return { ok: result.ok, message: result.message };
            }}
            onAnswerVetting={(inquiryId, optionIdx) => {
              audioEngine.playClick();
              const result = answerVettingInquiry(campaign, inquiryId, optionIdx);
              audioEngine.playVettingVerdict(result.accepted);
              setCampaign(result.state);
              return { accepted: result.accepted, feedback: result.feedback };
            }}
            onLaunchVettingDuel={() =>
              launchCombatMission(campaign.nations[0].id, 'vetting_duel')
            }
            onAdvanceCycle={() => {
              audioEngine.playClick();
              advanceCycle();
            }}
          />
        )}

        {theater === 'wartable' && (
          <WarTableView
            campaign={campaign}
            onOpenTechTree={() => setTechTreeOpen(true)}
            onDeclareAlliance={(id) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => declareAlliance(prev, id));
            }}
            onDeclareWar={(id, overrideIntercessio) => {
              audioEngine.playAttack(true);
              setCampaign((prev) => declareWar(prev, id, { overrideIntercessio }));
            }}
            onExecuteScheme={(id) => {
              audioEngine.playClick();
              setCampaign((prev) => executeShadowScheme(prev, id));
            }}
            onPlantSleeperCell={(id) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => plantSleeperCell(prev, id, 'nation'));
            }}
            onActivateSleeperCell={(cellId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => activateSleeperCell(prev, cellId));
            }}
            onInstructSleeperCell={(cellId, order) => {
              audioEngine.playAttack(true);
              setCampaign((prev) => instructSleeperCell(prev, cellId, order));
            }}
            onConductSlaveRaid={(nationId, join) => {
              if (join) audioEngine.playAttack(true);
              else audioEngine.playClick();
              setCampaign((prev) => conductSlaveRaid(prev, nationId, join));
            }}
            onCouncilEnactsLaw={(lawId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => councilEnactsLaw(prev, lawId));
            }}
            onProposeThreatMission={(eventId, approach) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => proposeThreatMission(prev, eventId, approach));
            }}
            onExecuteMissionPlan={(eventId, approach, planText) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = executeMissionPlan(prev, eventId, approach, planText);
                if (!res.ok) showToast(res.message);
                else if (res.report) {
                  showToast(res.report.success ? 'Mission succeeded — the Imperator will notice.' : 'Mission failed — the Imperium has lost face.');
                }
                return res.state;
              });
            }}
            onSpreadPropaganda={(targetKind, targetId, techniqueId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = spreadPropaganda(prev, targetKind, targetId, techniqueId);
                showToast(res.message);
                return res.state;
              });
            }}
            onAdjustStateControl={(delta) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const next = adjustStateControl(prev, delta);
                if (next !== prev) {
                  showToast(
                    `State Control ${next.stateControl}/100 · Tyranny ${next.alignment.tyranny ?? 0} · Opposition ${Math.round(next.oppositionPower ?? 0)}%`
                  );
                }
                return next;
              });
            }}
            onSurveillanceSweep={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = conductSurveillanceSweep(prev);
                showToast(res.message);
                return res.state;
              });
            }}
            onHumanitarianAid={(nationId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = humanitarianAid(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onProposeAlliance={(nationId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = proposeAlliance(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onInfiltrateGovernment={(nationId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = infiltrateGovernment(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onRewriteForeignLaws={(nationId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = rewriteForeignLaws(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onSwayPublicOpinion={(nationId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = swayPublicOpinion(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onDeployLegio={(nationId, mode) => {
              audioEngine.playAttack(true);
              setCampaign((prev) => {
                const res = deployLegioSuperorganico(prev, nationId, mode);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onFeedLegio={(mode) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = mode === 'state' ? feedLegioOnState(prev) : feedLegioOnEnemies(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onFeedLegioCivilians={(nationId) => {
              audioEngine.playAttack(true);
              setCampaign((prev) => {
                const res = feedLegioOnCivilians(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onReleaseFeralLegio={(nationId) => {
              audioEngine.playAttack(true);
              setCampaign((prev) => {
                const res = releaseFeralLegio(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onResearchTech={(techId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = researchTech(prev, techId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onExpandPowerPlant={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = expandPowerPlant(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onFortifyInfrastructure={() => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = fortifyInfrastructure(prev);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onExchangeTech={(nationId, techId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = exchangeTech(prev, nationId, techId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onExchangeEnergy={(nationId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = exchangeEnergy(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onSabotage={(nationId) => {
              audioEngine.playAttack(true);
              setCampaign((prev) => {
                const res = sabotageFacility(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onCorruptDataCenters={(nationId) => {
              audioEngine.playClick();
              setCampaign((prev) => {
                const res = corruptDataCenters(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onOverthrowGovernment={(nationId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = overthrowGovernment(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onSpreadDoctrine={(nationId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                const res = spreadDoctrine(prev, nationId);
                if (!res.ok) showToast(res.message);
                return res.state;
              });
            }}
            onExecuteSpyMission={(id, objective) => {
              audioEngine.playClick();
              const res = executeSpyMission(campaign, id, objective);
              setCampaign(res.state);
              return { success: res.success, message: res.message };
            }}
            onInvestFiveYearPlan={(planId, qty) => {
              audioEngine.playCoins();
              setCampaign((prev) => investInFiveYearPlan(prev, planId, qty));
            }}
            onEstablishTrade={(fromId, toId) => {
              audioEngine.playCoins();
              setCampaign((prev) => establishTradeRoute(prev, fromId, toId));
            }}
            onMaximizeTradeRoutes={() => {
              setCampaign((prev) => {
                const res = maximizeTradeRoutes(prev);
                if (res.opened > 0) {
                  audioEngine.playCoins();
                  showToast(`Opened ${res.opened} trade route${res.opened === 1 ? '' : 's'} for ${res.spent} DA.`);
                } else {
                  showToast('No additional openable trade routes affordable.');
                }
                return res.state;
              });
            }}
            onLaunchMission={(id, type, swarmId) => launchCombatMission(id, type, 0, swarmId)}
            onAdvanceCycle={() => {
              audioEngine.playCoins();
              advanceCycle();
            }}
            onOpenMapsForNation={(nation) => {
              audioEngine.playClick();
              setFocusedNationForMaps(nation);
              setEnvoyMode('maps');
              setEnvoyOpen(true);
            }}
            onIngestNewsEvents={(events: GeopoliticalNewsEvent[]) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => applyGeopoliticalNewsEvents(prev, events));
            }}
            onResolveNewsEvent={(eventId: string) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => resolveNewsCounterAction(prev, eventId));
            }}
          />
        )}

        {theater === 'combat' && combat && (
          <CombatArena3D
            combat={combat}
            campaign={campaign}
            loadEpoch={combatLoadEpoch}
            autoTheatre={arenaTheatreEntryRef.current === combat || Boolean(combat.arenaShow)}
            onSelectUnit={(unitId) => {
              audioEngine.playClick();
              const unit = combat.units.find((u) => u.id === unitId);
              setCombat((prev) =>
                prev
                  ? {
                      ...prev,
                      selectedUnitId: unitId,
                      selectedAbilityId: unit?.abilityIds[0] ?? prev.selectedAbilityId,
                    }
                  : prev
              );
            }}
            onSelectAbility={(abilityId) => {
              audioEngine.playClick();
              setCombat((prev) => (prev ? { ...prev, selectedAbilityId: abilityId } : prev));
            }}
            onExecuteMove={(unitId, x, y) => {
              audioEngine.playStep();
              const next = executeMove(combat, unitId, x, y, campaign.profile.companionId);
              setCombat(next);
              appendBoutEvents(next);
            }}
            onExecuteAbility={(unitId, abilityId, x, y) => {
              const prevCombos = combat.combosTriggered;
              const next = executeAbility(combat, unitId, abilityId, x, y, campaign);
              if (next.combosTriggered > prevCombos) {
                audioEngine.playComboDetonation();
              } else {
                audioEngine.playAttack(false);
              }
              setCombat(next);
              appendBoutEvents(next);
            }}
            onToggleAdviceHighlight={() => {
              audioEngine.playClick();
              setCombat((prev) =>
                prev ? { ...prev, showAdviceHighlight: !prev.showAdviceHighlight } : prev
              );
            }}
            onActivateCompanionBuff={() => {
              audioEngine.playSealStamp();
              setCombat((prev) =>
                prev ? activateCompanionGuidance(prev, campaign.profile.companionId) : prev
              );
            }}
            onTriggerSwarmOverwatch={() => {
              audioEngine.playComboDetonation();
              setCombat((prev) => (prev ? triggerSwarmOverwatch(prev, campaign) : prev));
            }}
            onEndTurn={handleEndCombatTurn}
            onArenaShowTick={handleArenaShowTick}
            onPlaceArenaShowLiveBet={handlePlaceArenaShowLiveBet}
            onSetArenaShowPlan={handleSetArenaShowPlan}
            onConcludeCombat={handleConcludeCombat}
            onPlaceWager={handlePlaceWager}
            onSpectacleDose={handleSpectacleDose}
            onSpectacleRipClothes={handleSpectacleRipClothes}
            onSpectacleSabotage={handleSpectacleSabotage}
            boutEvents={boutEvents}
            spectacleLedger={spectacleLedger}
            grade={spectacleGrade}
            onSpectacleUnleashBeast={handleUnleashBeast}
            onSpectacleBuyMob={handleBuyMob}
            onSpectacleVerdict={handleSpectacleVerdict}
            onSkipArenaTrial={handleSkipArenaTrial}
          />
        )}

        {theater === 'council' && (
          <CouncilView
            campaign={campaign}
            extraLaws={extraLaws}
            generatedMissions={generatedMissions}
            externalTab={demoActive ? demoCouncilTab : councilTabRequest}
            onAddExtraLaw={(law) => {
              audioEngine.playSealStamp();
              setExtraLaws((prev) => [law, ...prev]);
              setCampaign((prev) => ({
                ...prev,
                customImperialLaws: [law, ...(prev.customImperialLaws ?? [])],
              }));
            }}
            onAddGeneratedMission={(mission) => {
              audioEngine.playSealStamp();
              setGeneratedMissions((prev) => [mission, ...prev]);
            }}
            onLaunchGeneratedMission={(mission) =>
              launchCombatMission(mission.targetNationId, mission.missionType, mission.bonusDinarii)
            }
            onApplyAudienceOutcome={(outcome: AudienceOutcome) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => applyAudienceOutcome(prev, outcome));
              showToast(`Audience sealed: ${outcome.decreeSummary}`);
            }}
            onResolveNarrative={(chId, choiceId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => resolveNarrativeChoice(prev, chId, choiceId));
            }}
            onDraftImperialLaw={(lawId, overrideIntercessio) => {
              audioEngine.playSealStamp();
              const customFound = extraLaws.find((l) => l.id === lawId);
              const withSyncedCustom =
                customFound && !(campaign.customImperialLaws ?? []).some((l) => l.id === lawId)
                  ? { ...campaign, customImperialLaws: [customFound, ...(campaign.customImperialLaws ?? [])] }
                  : campaign;

              // Direct legislation is reserved to the Legifer and the Imperator.
              if (hasLegislativeAuthority(withSyncedCustom)) {
                const next = draftImperialLaw(withSyncedCustom, lawId, { overrideIntercessio });
                setCampaign(next);
                showToast(
                  next.enactedLawIds.includes(lawId)
                    ? 'Statute enacted into Lex Atlantis.'
                    : next.markusBriefing ?? 'The statute could not be enacted.'
                );
                return;
              }

              // Everyone else must petition Markus Vellus — 120 DA + the statute's
              // enactment cost — and he refuses below 20% Dominance.
              if (withSyncedCustom.dominance < 20) {
                showToast(
                  'Markus Vellus declines to carry a petition from a realm below 20% Dominance. Strengthen your holdings first.'
                );
                return;
              }
              const law = [
                ...ALL_IMPERIAL_LAWS,
                ...extraLaws,
                ...(withSyncedCustom.customImperialLaws ?? []),
              ].find((l) => l.id === lawId);
              const totalCost =
                LAW_PETITION_FEE + (law ? getEffectiveLawCost(law.dinariiCost, withSyncedCustom) : 0);
              if (withSyncedCustom.dinarii < totalCost) {
                showToast(
                  `A petition costs ${LAW_PETITION_FEE} DA plus the statute's enactment cost (${totalCost} DA total). You have ${withSyncedCustom.dinarii}.`
                );
                return;
              }
              const next = petitionLaw(withSyncedCustom, lawId, { overrideIntercessio });
              setCampaign(next);
              showToast(
                next.enactedLawIds.includes(lawId)
                  ? `Markus Vellus carried the petition to the Curia — statute enacted (${LAW_PETITION_FEE} DA fee paid).`
                  : next.markusBriefing ?? 'Markus Vellus declined the petition.'
              );
            }}
            onRepealImperialLaw={(lawId, overrideIntercessio) => {
              audioEngine.playSealStamp();
              const next = repealImperialLaw(campaign, lawId, { overrideIntercessio });
              setCampaign(next);
              showToast(
                !next.enactedLawIds.includes(lawId)
                  ? 'Constitutional statute repealed by BFT quorum.'
                  : next.markusBriefing ?? 'The repeal did not carry.'
              );
            }}
            onDraftCustomLaw={(clauseId, targetId, title) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => {
                if (!hasLegislativeAuthority(prev) && prev.dominance < 20) {
                  return prev;
                }
                return draftTargetedCustomLaw(prev, clauseId, targetId, title);
              });
            }}
            onUncoverScandal={(factionId) => {
              audioEngine.playClick();
              setCampaign((prev) => uncoverRivalScandal(prev, factionId));
            }}
            onLeverageScandal={(factionId, action) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => leverageRivalScandal(prev, factionId, action));
            }}
            onDictate={(lawId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => applyImperialDictate(prev, lawId));
            }}
            onRepealDictate={(lawId) => {
              audioEngine.playClick();
              setCampaign((prev) => repealImperialDictate(prev, lawId));
            }}
            onApplyZersetzung={(targetId, targetKind, techniqueId) => {
              audioEngine.playClick();
              const res = applyZersetzung(campaign, targetId, targetKind, techniqueId);
              setCampaign(res.state);
              if (!res.ok) showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onSealChanceryVeil={(heirId) => {
              audioEngine.playSealStamp();
              const res = sealChanceryVeil(campaign, heirId);
              setCampaign(res.state);
              if (!res.ok) showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
            onDeclineChanceryVeil={(heirId) => {
              audioEngine.playClick();
              const res = declineChanceryVeil(campaign, heirId);
              setCampaign(res.state);
              if (!res.ok) showToast(res.message);
              return { ok: res.ok, message: res.message };
            }}
          />
        )}

        {theater === 'codex' && (
          <CodexView
            campaign={campaign}
            section={codexSection}
            onSectionChange={setCodexSection}
            externalRevealAdvice={demoActive && demoRevealAdvice}
            onStartDemo={startDemoWalkthrough}
            onApplyArchitectProposal={(proposal: ArchitectProposal) => {
              audioEngine.playSealStamp();
              const res = applyArchitectProposal(campaign, proposal);
              setCampaign(res.state);
              showToast(res.summary);
              return { summary: res.summary };
            }}
            onTriggerInstalledFeature={(featureId) => {
              audioEngine.playCoins();
              const res = triggerInstalledFeature(campaign, featureId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onUninstallInstalledFeature={(featureId) => {
              audioEngine.playClick();
              setCampaign((prev) => uninstallInstalledFeature(prev, featureId));
            }}
            onRepairStateAnomalies={() => {
              audioEngine.playSealStamp();
              const res = repairCampaignAnomalies(campaign);
              setCampaign(res.state);
              return { fixedCount: res.fixedCount, report: res.report };
            }}
          />
        )}

        {theater === 'skills' && (
          <SkillTreeView
            campaign={campaign}
            onUnlockSkill={(skillId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => unlockSkillNode(prev, skillId));
            }}
          />
        )}

        {theater === 'armory' && (
          <ArmoryView
            campaign={campaign}
            onEquipItem={(itemId) => {
              audioEngine.playClick();
              setCampaign((prev) => equipItem(prev, itemId));
            }}
            onCraftRecipe={(recipeId) => {
              audioEngine.playSealStamp();
              setCampaign((prev) => craftRecipe(prev, recipeId));
            }}
            onBuyMarketItem={(listingId) => {
              audioEngine.playCoins();
              const res = buyMarketItem(campaign, listingId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onBarterMarketItem={(listingId) => {
              audioEngine.playCoins();
              const res = barterMarketItem(campaign, listingId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
            onStealMarketItem={(listingId) => {
              audioEngine.playClick();
              const res = stealMarketItem(campaign, listingId);
              setCampaign(res.state);
              return { ok: res.ok, message: res.message };
            }}
          />
        )}
      </main>
        </div>
      </div>

      <CommandPalette
        open={commandPaletteOpen}
        actions={commandPaletteActions}
        onClose={() => setCommandPaletteOpen(false)}
      />

      {/* Context-Aware Multi-Turn Chatbot & Real-Time Google Maps Grounding Drawer */}
      <EnvoyDrawer
        open={envoyOpen}
        initialMode={envoyMode}
        focusedNation={focusedNationForMaps}
        campaign={campaign}
        activeCombat={combat}
        activeTheater={theater}
        demoActive={demoActive}
        onDispatchSwarmDirective={(text) => {
          audioEngine.playClick();
          setCampaign((prev) => dispatchPlayerSwarmDirective(prev, text, 'global_polity'));
        }}
        onAcceptSwarmHandoff={(handoffId) => {
          audioEngine.playSealStamp();
          const res = acceptSwarmHandoff(campaign, handoffId);
          setCampaign(res.state);
          showToast(res.message);
          return { ok: res.ok, message: res.message };
        }}
        onClose={() => setEnvoyOpen(false)}
      />

      {/* Focused Game State Modals */}
      {screen === 'paused' && (
        <PauseModal
          onResume={() => setScreen('playing')}
          onOpenManual={() => {
            setScreen('playing');
            setFieldManualOpen(true);
          }}
          onOpenSaveLoad={() => {
            setScreen('playing');
            setSaveModalMode('both');
            setSaveModalOpen(true);
          }}
          onStartDemo={() => {
            setScreen('playing');
            startDemoWalkthrough();
          }}
          onRestart={() => startNewCampaign(campaign.profile)}
          onTitle={() => setScreen('title')}
        />
      )}

      {/* Interactive Live Demo Walkthrough & Full-Feature Test Coverage Overlay */}
      <DemoWalkthroughOverlay
        active={demoActive}
        currentStepIndex={demoStepIndex}
        isPlaying={demoPlaying}
        speed={demoSpeed}
        results={demoResults}
        completed={demoCompleted}
        onTogglePlay={() => setDemoPlaying((p) => !p)}
        onPrevStep={() => {
          setDemoPlaying(false);
          setDemoCompleted(false);
          runDemoStepAtIndex(demoStepIndex - 1);
        }}
        onNextStep={() => {
          setDemoPlaying(false);
          runDemoStepAtIndex(demoStepIndex + 1);
        }}
        onJumpToStep={(idx) => {
          setDemoPlaying(false);
          setDemoCompleted(false);
          runDemoStepAtIndex(idx);
        }}
        onChangeSpeed={(s) => setDemoSpeed(s)}
        onRestart={startDemoWalkthrough}
        onExitKeepState={exitDemoKeepState}
        onExitRestoreState={exitDemoRestoreState}
      />

      <SaveLoadModal
        open={saveModalOpen}
        mode={saveModalMode}
        campaign={campaign}
        combat={savedCombat}
        theater={theater}
        extraLaws={extraLaws}
        onLoadPayload={applyLoadedPayload}
        onSaveComplete={(msg) => {
          setSavedExists(true);
          showToast(msg);
        }}
        onClose={() => setSaveModalOpen(false)}
      />

      {systemToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[88px] left-1/2 -translate-x-1/2 z-40 max-w-[min(92vw,26rem)] px-3.5 py-2.5 rounded border border-[#3EE8D2]/80 bg-[#0F2326]/97 text-xs font-mono-num text-[#9BF8EC] shadow-[0_10px_32px_rgba(0,0,0,0.7)] flex items-start gap-2.5 pointer-events-none"
        >
          <span className="leading-snug break-words">{systemToast}</span>
          <button
            type="button"
            onClick={() => setSystemToast(null)}
            aria-label="Dismiss notification"
            className="shrink-0 -mr-1 -mt-0.5 px-1 text-sm leading-none text-[#7CE0C9]/70 hover:text-[#F5DBA0] pointer-events-auto"
          >
            ×
          </button>
        </div>
      )}

      <RiteOfConsequence
        open={Boolean(ritePrompt)}
        title={ritePrompt?.title ?? ''}
        clause={ritePrompt?.clause ?? ''}
        lines={ritePrompt?.lines ?? []}
        confirmLabel={ritePrompt?.confirmLabel ?? 'Seal the rite'}
        onConfirm={() => {
          const prompt = ritePrompt;
          setRitePrompt(null);
          prompt?.execute();
        }}
        onCancel={() => setRitePrompt(null)}
      />

      <CycleLedgerDigest digest={cycleDigest} onDismiss={() => setCycleDigest(null)} />

      <WorldDispatchInbox
        open={worldInboxOpen && !demoActive && progressionStage !== 'vetting'}
        dispatches={activeWorldDispatches(campaign)}
        campaign={campaign}
        onResolve={resolveDispatch}
        onEnterSand={handleEnterSand}
        onClose={() => setWorldInboxOpen(false)}
      />

      {cyclePreflight && (
        <CyclePreflight
          warning={cyclePreflight.warning}
          onConfirm={() => {
            setCyclePreflight(null);
            performAdvance();
          }}
          onCancel={() => setCyclePreflight(null)}
        />
      )}

      {punishmentCeremony && (
        <PunishmentCeremony
          offenderName={punishmentCeremony.offenderName}
          clause={punishmentCeremony.clause}
          mode={punishmentCeremony.mode}
          onDismiss={() => setPunishmentCeremony(null)}
        />
      )}

      {battleSummary && (
        <BattleSummary
          victory={battleSummary.victory}
          xpEarned={battleSummary.xpEarned}
          dinariiEarned={battleSummary.dinariiEarned}
          levelBefore={battleSummary.levelBefore}
          levelAfter={battleSummary.levelAfter}
          skillPointsGained={battleSummary.skillPointsGained}
          newMaxAp={battleSummary.newMaxAp}
          roleReveal={battleSummary.roleReveal}
          aftermath={battleSummary.aftermath}
          onDismiss={handleDismissBattleSummary}
        />
      )}

      {interrogation3D && (
        <Interrogation3D
          prisonerName={interrogation3D.prisonerName}
          techniqueId={interrogation3D.techniqueId}
          moralPath={campaign.ethicalScore <= -30 ? 'evil' : 'good'}
          onClose={() => setInterrogation3D(null)}
        />
      )}

      {beastLab3D && <BeastBreeding3D {...beastLab3D} onClose={() => setBeastLab3D(null)} />}
      {eugenicsCinematic && (
        <EugenicsExperiment3D {...eugenicsCinematic} onClose={() => { setEugenicsCinematic(null); flushDeedQueue(); }} />
      )}
      {domusCeremony && (
        <DomusCeremony3D {...domusCeremony} onClose={() => { setDomusCeremony(null); flushDeedQueue(); }} />
      )}
      {deedCinematic && (
        <DeedCinematic3D {...deedCinematic} onClose={flushDeedQueue} />
      )}

      {strikeCine && (
        <MadchenStrikeCinematic3D scene={strikeCine} onClose={() => setStrikeCine(null)} />
      )}

      {zersetzung3D && <Zersetzung3D {...zersetzung3D} onClose={() => setZersetzung3D(null)} />}

      {tortureDungeon3D && (
        <TortureDungeon3D
          prisonerNames={tortureDungeonRoster(campaign, tortureDungeon3D.prisonerName)}
          techniques={TORTURE_TECHNIQUES.map((t) => ({
            id: t.id,
            name: t.name,
            available: !t.requiresOffice || campaign.currentOfficeId === t.requiresOffice || campaign.currentOfficeId === 'imperator',
          }))}
          initialTechniqueId={tortureDungeon3D.techniqueId}
          onClose={() => setTortureDungeon3D(null)}
        />
      )}

      {beastZoo3D && (
        <BeastZoo3D
          beasts={campaign.pets.slice(0, 6).map((b) => ({
            name: b.name,
            archetype: `${b.species ?? ''} ${b.id}`.toLowerCase().includes('panther')
              ? 'panther'
              : `${b.species ?? ''} ${b.id}`.toLowerCase().includes('wolf')
                ? 'dire_wolf'
                : `${b.species ?? ''} ${b.id}`.toLowerCase().includes('hound') ||
                    `${b.species ?? ''} ${b.id}`.toLowerCase().includes('molossian')
                  ? 'household_hound'
                  : 'arena_lion',
            colors: beastAppearance(b),
          }))}
          onClose={() => setBeastZoo3D(false)}
        />
      )}

      {slaveRanch3D && (
        <SlaveRanch3D slaveNames={campaign.slaves.map((sl) => sl.name)} onClose={() => setSlaveRanch3D(false)} />
      )}

      {imperialBriefingOpen && campaign.assignedMission && (
        <ImperialBriefingModal
          campaign={campaign}
          mission={campaign.assignedMission}
          onAccept={() => setCampaign((prev) => acceptImperialMission(prev))}
          onDecline={() => setCampaign((prev) => declineImperialMission(prev))}
          onAcknowledge={() => {
            setCampaign((prev) => acknowledgeMissionResult(prev));
            setImperialBriefingOpen(false);
          }}
          onClose={() => setImperialBriefingOpen(false)}
        />
      )}

      {fieldManualOpen && (
        <FieldManualModal
          campaign={campaign}
          onClose={() => setFieldManualOpen(false)}
          onOpenGuide={() => {
            setFieldManualOpen(false);
            setTheater('codex');
            setCodexSection('docs');
          }}
          onSelectObjective={handleSelectObjective}
        />
      )}

      {companionGuideOpen && (
        <CompanionGuideModal
          campaign={campaign}
          onClose={() => setCompanionGuideOpen(false)}
          onNavigate={(action) => {
            const safeTheater = canAccessStageTheater(campaign, action.theater, Boolean(combat))
              ? action.theater
              : 'polity';
            setTheater(safeTheater);
            if (safeTheater === 'polity' && action.politySubTab) {
              const allowedSubs = getAllowedPolitySubTabsForStage(progressionStage);
              if (allowedSubs.includes(action.politySubTab)) {
                // Force the PolityView external-sub-tab effect to re-fire even if unchanged.
                setGuidePolityTab(null);
                window.setTimeout(() => setGuidePolityTab(action.politySubTab ?? null), 0);
              } else {
                setGuidePolityTab(null);
              }
            }
            setCompanionGuideOpen(false);
          }}
        />
      )}

      {techTreeOpen && (
        <TechTreeModal
          campaign={campaign}
          onClose={() => setTechTreeOpen(false)}
          onResearchTech={(techId) => {
            audioEngine.playSealStamp();
            const res = researchTech(campaign, techId);
            if (res.ok) {
              setCampaign(res.state);
            } else {
              showToast(res.message);
            }
            return { ok: res.ok, message: res.message };
          }}
        />
      )}

      {race3DOpen && campaign.lastRace && (
        <RaceTrack3D
          key={campaign.lastRace.id}
          race={campaign.lastRace}
          heirGenders={Object.fromEntries(campaign.dynasty.heirs.map((heir) => [heir.id, heir.gender]))}
          championship={getCursusChampionship(campaign)}
          raceCareers={campaign.raceCareers}
          houseStreak={getRaceRecord(campaign).streak ?? 0}
          viceHeat={campaign.viceState?.heat ?? null}
          tavernForecastData={tavernForecast(campaign)}
          onResolve={() => {
            const res = resolveRace(campaign);
            if (!res.ok) {
              showToast(res.message);
              return;
            }
            audioEngine.playVictory();
            setCampaign(res.state);
          }}
          onIntervene={(kind, targetKey) => {
            const res = interveneInRace(campaign, kind, targetKey);
            if (!res.ok) {
              showToast(res.message);
              return;
            }
            setCampaign(res.state);
          }}
          onUnleashHazard={(kind: RaceHazardKind) => {
            const res = unleashHazard(campaign, kind);
            if (!res.ok) {
              showToast(res.message);
              return;
            }
            setCampaign(res.state);
            showToast(res.message);
          }}
          onDose={(substance, targetKey) => {
            const res = doseRacer(campaign, targetKey, substance);
            if (!res.ok) {
              showToast(res.message);
              return;
            }
            setCampaign(res.state);
            showToast(res.message);
          }}
          onSabotage={(method, targetKey) => {
            const res = sabotageRacer(campaign, targetKey, method);
            if (!res.ok) {
              showToast(res.message);
              return;
            }
            setCampaign(res.state);
            showToast(res.message);
          }}
          onBet={(entrantKey: string, amount: number, kind: RaceBetKind) => {
            const res = placeRaceBet(campaign, entrantKey, amount, kind);
            if (!res.ok) {
              showToast(res.message);
              return;
            }
            setCampaign(res.state);
            showToast(res.message);
          }}
          onClose={() => setRace3DOpen(false)}
        />
      )}

      {screen === 'playing' && (
        <CompanionChatDrawer
          campaign={campaign}
          suppressAutoOpen={Boolean(battleSummary)}
          seedQuestion={companionSeed?.text ?? null}
          seedNonce={companionSeed?.nonce ?? 0}
          onArgue={(choice) => {
            audioEngine.playClick();
            setCampaign((prev) => argueWithCompanion(prev, choice));
          }}
          onFight={() => {
            audioEngine.playAttack(true);
            setCampaign((prev) => fightWithCompanion(prev));
          }}
          onThreaten={() => {
            audioEngine.playClick();
            setCampaign((prev) => threatenCompanion(prev));
          }}
          onAccuse={() => {
            audioEngine.playClick();
            setCampaign((prev) => accuseCompanion(prev, 'treason'));
          }}
          onEndCompanionship={() => {
            audioEngine.playClick();
            setCampaign((prev) => endCompanionship(prev, 'player'));
          }}
          onChooseCompanion={(id) => {
            audioEngine.playSealStamp();
            setCampaign((prev) => chooseCompanion(prev, id));
          }}
        />
      )}

      {screen === 'gameover' && (
        <EndingModal
          campaign={campaign}
          onPlayAgain={() => startNewCampaign(campaign.profile)}
          onContinueSandbox={() => {
            setSandboxContinued(true);
            setScreen('playing');
          }}
        />
      )}

      {campaign.pendingEpilogue && screen === 'playing' && (
        <EpilogueModal
          campaign={campaign}
          onPlayAgain={() => startNewCampaign(campaign.profile)}
          onContinueSandbox={continueFromEpilogue}
        />
      )}

      {battleTransition && (
        <BattleTransition
          mode={battleTransition}
          label={
            battleTransition === 'enter'
              ? combat?.missionType === 'vetting_duel'
                ? 'Regula Octava · Vetting Duel'
                : combat?.missionType === 'brawl'
                  ? 'Alley Brawl'
                  : combat?.missionType === 'gladiator_games'
                    ? 'The Amphitheatrum'
                    : 'Tactical Field'
              : 'The City of Atlantis'
          }
          onDone={() => setBattleTransition(null)}
        />
      )}
    </div>
  );
}
