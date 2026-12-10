import React, { useEffect, useState } from 'react';
import { ASSET_PATHS } from '../game/data';
import { suggestCitizenCandidates, suggestHeirNames } from '../game/characterGeneration';
import {
  CitizenInteractionKind,
  getMoralAlignmentInfo,
} from '../game/lifeSimEngine';
import {
  checkOfficeEligibility,
  DOCTRINAL_OFFICES,
  GeminiCollabPayload,
  getOfficeDef,
  VETTING_INQUIRIES,
} from '../game/polityEngine';
import {
  AgentSwarm,
  AutonomousMissionKind,
  BftConsensusTopicKind,
  CampaignState,
  DoctrinalOfficeId,
  HeirDoctrineFocus,
  ImperialLaw,
  MissionType,
  OperativeRoleId,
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
  LAW_PETITION_FEE,
} from '../game/strategyEngine';
import { SPECULATOR_STATE_CONTROL_GAIN } from '../game/stateSecurityEngine';
import { OfficeApplicationBanner } from './OfficeApplicationBanner';
import { LiveSwarmDeliberationPayload } from '../game/swarmEngine';
import { LINEAGE_LAWS } from '../game/lineageLaws';
import { AccusationEmblem, CourtingEmblem, InterrogationEmblem, LineageEmblem, SlaverEmblem } from './FeatureEmblems';
import { SLAVE_MARKET_PRICE, slaveValue } from '../game/slaveEconomyEngine';
import { TORTURE_TECHNIQUES } from '../game/tortureEngine';
import { ZERSETZUNG_TECHNIQUES } from '../game/propagandaEngine';
import { WunderwaffenPanel } from './WunderwaffenPanel';
import { ImperatorDispositionPanel } from './ImperatorDispositionPanel';
import { HouseholdHubPanel } from './HouseholdHubPanel';
import { Vetting3D } from './Vetting3D';
import { ALL_TRAITS, TRAIT_LABELS, listUnfitHeirs } from '../game/eugenicsEngine';
import { phrenologyGrade, isForeignSlave } from '../game/eugenicsGeneticsEngine';
import { faithTier } from '../game/religionEngine';
import { pendingRemains, canTendTheDead } from '../game/undertakerEngine';
import { UNDERTAKER_WAGE, spouseToleratesUndertaking } from '../game/undertakerLifeEngine';
import { warProfessionals } from '../game/warProfessionEngine';
import { hasMadchenPotential, MADCHEN_TRAINING_CYCLES } from '../game/madchenEngine';
import { OPERATIVE_ARCHETYPES } from '../game/operativeEngine';
import { canUseOffice, hasTech } from '../game/access';
import { canPerformAction } from '../game/actionGating';
import { consultChildren } from '../game/spouseDynamics';
import { SwarmCommandPanel } from './SwarmCommandPanel';
import {
  ARENA_CATEGORIES,
  ARENA_WEAPONS,
  arenaCategoryLockReason,
  estimateTournament,
  getArenaRecord,
  listEligibleFighters,
  ownsArenaWeapon,
} from '../game/arenaTournamentEngine';
import { getArenaCircuitRank, nextCircuitRank } from '../game/arenaCircuitEngine';
import type { ArenaCategory, ArenaWeaponId, RaceInterventionKind } from '../game/types';
import { listRaceEntrants } from '../game/raceEngine';

interface PolityViewProps {
  campaign: CampaignState;
  externalSubTab?: 'overview' | 'citizens' | 'swarm' | 'lineage' | 'arena' | 'offices' | 'culturae' | 'chronicle' | null;
  onAnswerVetting: (inquiryId: string, optionIdx: number) => { accepted: boolean; feedback: string };
  onLaunchVettingDuel: () => void;
  onLaunchAlleyBrawl: () => void;
  onLaunchGladiatorGames: () => void;
  onApplyOffice: (officeId: DoctrinalOfficeId, statement: string) => { approved: boolean; message: string };
  onPetitionLaw: (lawId: string) => { ok: boolean; message: string };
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
  onReplaceCampaign: (next: CampaignState) => void;
  onApplyGeminiCollab: (payload: GeminiCollabPayload) => void;
  onInteractCitizen: (agentId: string, action: CitizenInteractionKind) => { success: boolean; summary: string };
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
  onGrantCitizenship: (slaveId: string) => void;
  onMarrySlave: (slaveId: string) => void;
  onAssignSlaveToWork: (slaveId: string) => void;
  onDisciplineSlave: (slaveId: string, mode: 'work_harder' | 'eat_less' | 'work_less' | 'eat_more') => void;
  onKillSlave: (slaveId: string) => void;
  onSellSlave: (slaveId: string) => void;
  onSellFamilyMember: (kind: 'heir' | 'spouse', id?: string) => { ok: boolean; message: string };
  onSetActiveSlave: (slaveId: string | null) => void;
  onBuySlave: () => void;
  onExperimentGenetics: (slaveId: string) => void;
  onFinanceAction: (action: 'borrow_personal' | 'repay_personal' | 'borrow_imperial' | 'repay_imperial' | 'embezzle' | 'invest', amount: number) => void;
  onInterrogatePrisoner: (prisonerId: string, techniqueId: string) => void;
  onViewInterrogation3D: (prisonerName: string, techniqueId: string) => void;
  onViewBeastLab3D: (beastId: string) => void;
  onMakeExample: (prisonerId: string) => void;
  onBeastInterrogation: (prisonerId: string, beastId: string) => void;
  onApplyZersetzung: (targetId: string, targetKind: 'agent' | 'heir' | 'slave', techniqueId: string) => void;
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
  onSendToFight: (professionalId: string) => void;
  onEnrollMadchen: (heirId: string) => void;
  onSpawnOperative: (roleId: OperativeRoleId) => void;
  onDismissOperative: (operativeId: string) => void;
  onAscendAsHeir: (heirId: string) => { ok: boolean; message: string };
  onAdoptOrTameBeast: (beastId: string) => { ok: boolean; message: string };
  onTrainBeast: (beastId: string) => void;
  onBreedBeasts: (beastAId: string, beastBId: string) => void;
  onEnterArenaCompetition: (beastId: string, wager: number) => void;
  onArmBeast: (beastId: string, armId: string) => void;
  onExposeBeast: (beastId: string, exposureId: 'chemical' | 'genetic' | 'radioactive') => void;
  onCrossBreedBeasts: (beastAId: string, beastBId: string) => void;
  onSellBeast: (beastId: string) => void;
  onTradeBeast: (beastId: string, nationId: string) => void;
  onRunBeastBout: (beastId: string, wager: number) => void;
  onSpliceBeast: (beastId: string) => void;
  onHybridBreedSentient: (beastId: string, targetId: string, kind: 'slave' | 'heir' | 'spouse') => void;
  onCloneBeast: (beastId: string) => void;
  onStartTournament: (category: ArenaCategory, fighterKey: string, wager: number) => void;
  onOpenTournament3D: () => void;
  onResolveTournament: (allRounds: boolean) => void;
  onPlaceTournamentBet: (fighterKey: string, amount: number, kind: 'win' | 'spectacle') => { ok: boolean; message: string };
  onBuyArenaWeapon: (weaponId: ArenaWeaponId) => void;
  onEquipArenaWeapon: (fighterKey: string, weaponId: ArenaWeaponId) => void;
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
  onStartRace: (playerKey: string, wager: number, unleashHellhound: boolean) => { ok: boolean; message: string };
  onResolveRace: () => { ok: boolean; message: string };
  onInterveneRace: (kind: RaceInterventionKind, targetKey: string) => { ok: boolean; message: string };
  onOpenRace3D: () => void;
  onExplore3DWorld?: () => void;
}

type PolitySubTab = 'overview' | 'citizens' | 'swarm' | 'lineage' | 'arena' | 'offices' | 'culturae' | 'chronicle';

export const PolityView: React.FC<PolityViewProps> = ({
  campaign,
  externalSubTab,
  onAnswerVetting,
  onLaunchVettingDuel,
  onLaunchAlleyBrawl,
  onLaunchGladiatorGames,
  onApplyOffice,
  onPetitionLaw,
  onOpenCouncilLaws,
  onStepPolity,
  onIssueDirective,
  onVetNewCitizen,
  onVetCitizenCandidate,
  onReplaceCampaign,
  onApplyGeminiCollab,
  onInteractCitizen,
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
  onGrantCitizenship,
  onMarrySlave,
  onAssignSlaveToWork,
  onDisciplineSlave,
  onKillSlave,
  onSellSlave,
  onSellFamilyMember,
  onSetActiveSlave,
  onBuySlave,
  onExperimentGenetics,
  onFinanceAction,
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
  onTryOwnOfficers,
  onPardonPrisoners,
  onDeclareAtlantisReligion,
  onDeclareImperatorGod,
  onProclaimDivus,
  onDisposeRemains,
  onDisposeAllRemains,
  onTakeUpWarProfession,
  onSendToFight,
  onEnrollMadchen,
  onSpawnOperative,
  onDismissOperative,
  onAscendAsHeir,
  onAdoptOrTameBeast,
  onTrainBeast,
  onBreedBeasts,
  onEnterArenaCompetition,
  onArmBeast,
  onExposeBeast,
  onCrossBreedBeasts,
  onSellBeast,
  onTradeBeast,
  onRunBeastBout,
  onSpliceBeast,
  onHybridBreedSentient,
  onCloneBeast,
  onStartTournament,
  onOpenTournament3D,
  onResolveTournament,
  onPlaceTournamentBet,
  onStartRace,
  onResolveRace,
  onInterveneRace,
  onOpenRace3D,
  onBuyArenaWeapon,
  onEquipArenaWeapon,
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
  onExplore3DWorld,
}) => {
  const [subTab, setSubTab] = useState<PolitySubTab>(campaign.vetting.completed ? 'overview' : 'offices');

  useEffect(() => {
    if (externalSubTab) {
      setSubTab(externalSubTab);
    }
  }, [externalSubTab]);

  // When a loaded campaign has already completed vetting, land on the new
  // Overview rather than the old offices tab. Deliberately keyed only to the
  // completion flag so it does not fight the player's later navigation.
  useEffect(() => {
    if (campaign.vetting.completed && !externalSubTab) {
      setSubTab((current) => (current === 'offices' ? 'overview' : current));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign.vetting.completed]);
  const [autoSimulate, setAutoSimulate] = useState<boolean>(false);
  const [selectedAgentId, setSelectedAgentId] = useState<string>(campaign.autonomousAgents[0]?.id ?? '');
  const [interactionNotice, setInteractionNotice] = useState<string | null>(null);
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
  const [tortureActText, setTortureActText] = useState<string>('');
  const [tortureTargetNation, setTortureTargetNation] = useState<string>(campaign.nations[0]?.id ?? '');

  // Ludi & Tournaments state
  const [arenaCategory, setArenaCategory] = useState<ArenaCategory>('beast_venatio');
  const [arenaFighterKey, setArenaFighterKey] = useState<string>('');
  const [arenaWager, setArenaWager] = useState<number>(100);
  const [tournamentBetKey, setTournamentBetKey] = useState<string>('');

  // Vetting inquiry local feedback
  const [vetFeedback, setVetFeedback] = useState<string | null>(campaign.vetting.verdictNote);
  const [vettingQuestionsLoading, setVettingQuestionsLoading] = useState(false);
  const [vetting3DOpen, setVetting3DOpen] = useState(false);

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
  const [candidateSet, setCandidateSet] = useState<VettingCandidate[]>(() => suggestCitizenCandidates(campaign, 3));
  const raceEntrants = listRaceEntrants(campaign);
  const [raceEntrantKey, setRaceEntrantKey] = useState<string>(() => raceEntrants[0]?.key ?? '');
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

  useEffect(() => {
    if (!autoSimulate) return;
    const timer = window.setInterval(() => {
      onStepPolity();
    }, 7000);
    return () => window.clearInterval(timer);
  }, [autoSimulate, onStepPolity]);

  const currentOffice = getOfficeDef(campaign.currentOfficeId);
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

  /** Jump straight to the offices tab with the recommended dossier selected. */
  const openOfficeApplications = (officeId?: DoctrinalOfficeId) => {
    if (officeId) {
      setSelectedOfficeId(officeId);
      setApplicationFeedback(null);
    }
    setSubTab('offices');
  };

  const arenaRecord = getArenaRecord(campaign);
  const raceRecord = campaign.raceRecord;
  const lastRace = campaign.lastRace ?? null;
  const selectedRaceEntrant = raceEntrants.find((e) => e.key === raceEntrantKey) ?? raceEntrants[0] ?? null;
  const arenaTournament = campaign.arenaTournament ?? null;
  const arenaEligible = listEligibleFighters(campaign, arenaCategory);
  const arenaDemand = campaign.imperatorArenaDemand ?? null;
  const circuitRank = getArenaCircuitRank(arenaRecord);
  const nextRank = nextCircuitRank(arenaRecord);
  const arenaEstimate = arenaFighterKey
    ? estimateTournament(campaign, arenaCategory, arenaFighterKey, arenaWager)
    : null;
  const unfitHeirs = listUnfitHeirs(campaign);
  const selectedAgent =
    campaign.autonomousAgents.find((a) => a.id === selectedAgentId) ?? campaign.autonomousAgents[0];
  const selectedCulturae =
    campaign.culturaeEntries.find((c) => c.id === selectedCulturaeId) ?? campaign.culturaeEntries[0];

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
        setCollabError(data.error || 'Unable to convene live Gemini multi-agent session.');
      } else {
        onApplyGeminiCollab(data as GeminiCollabPayload);
        setInteractionNotice(`Live AI Council session "${data.sessionTitle}" concluded and launched a new joint mission.`);
        setCollabAgenda('');
      }
    } catch {
      setCollabError('Network error while contacting Gemini multi-agent collaboration server.');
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
        setLoreError(data.error || 'Could not retrieve expanded Gemini lore commentary.');
      } else {
        setLoreAiAnswer(data.text);
      }
    } catch {
      setLoreError('Network error while contacting Concilium Culturae Archivist.');
    } finally {
      setLoreLoading(false);
    }
  };

  const [vettingExpanded, setVettingExpanded] = useState<boolean>(!campaign.vetting.completed);
  const ethicalPct = Math.round(((campaign.ethicalScore + 100) / 200) * 100);
  const showFullVetting = !campaign.vetting.completed && vettingExpanded && subTab === 'offices';
  const activeVettingInquiries = campaign.vetting.inquiries ?? VETTING_INQUIRIES;
  const currentVettingInquiry =
    activeVettingInquiries.find((q) => !campaign.vetting.passedInquiryIds.includes(q.id)) ?? activeVettingInquiries[0];
  // Hide the Faith panel when there is literally nothing the player can do in it.
  const canActOnFaith = !campaign.religionDeclared
    ? campaign.dominance >= 85
    : campaign.imperatorGod
      ? !campaign.apotheosis?.divusProclaimed
      : campaign.currentOfficeId === 'imperator';

  const districtPanorama = {
    overview: {
      image: ASSET_PATHS.loreSanctuary,
      tag: 'CURIA IMPERII · OVERVIEW',
      title: 'The Imperium at a Glance',
      subtitle: 'Household, arena, court and underworld — one screen, no digging.',
    },
    citizens: {
      image: ASSET_PATHS.lorePurpose,
      tag: 'FORUM CIVIUM · §4.4 LEX COOPERATIONIS',
      title: 'Neo-Roman Autonomous Polity & Human–AI Coexistence',
      subtitle: 'Interact with free-will human and synthetic citizens across the holographic marble colonnades.',
    },
    swarm: {
      image: ASSET_PATHS.loreSanctuary,
      tag: 'SWARM NEXUS · §4.4 & §5.3 MULTI-AGENT COMMAND',
      title: 'Imperial Multi-Agent Swarm Board, @mention Topology & BFT Collegium',
      subtitle: 'Coordinate Multi-LLM agent Task Forces, cross-theater handoffs, and Byzantine Fault-Tolerant quorums.',
    },
    lineage: {
      image: ASSET_PATHS.loreForum,
      tag: 'DOMUS IMPERIALIS · MATRIMONIUM & HEIRS',
      title: 'Dynastic House, Marriages, Heirs & Household Debates',
      subtitle: 'Forge dynastic unions, tutor your lineage, mediate real-life household arguments, and raise imperial war beasts.',
    },
    arena: {
      image: ASSET_PATHS.loreCulture,
      tag: 'AMPHITHEATRUM ATLANTIDIS · VENATIO',
      title: 'Roman Gladiator Games & Beastmaster Arena',
      subtitle: 'Deploy alongside your AI Companion, tamed wild beasts, and allied citizens onto the neon-lit arena sand.',
    },
    offices: {
      image: ASSET_PATHS.loreDoctrine,
      tag: 'CURIA DOCTRINALIS · 8-RANK LADDER',
      title: 'Basilica of Precedent & Doctrinal Office Elections',
      subtitle: 'Pass §9999.9999 Vetting and petition the 5-seat BFT Collegium on your ascent to Imperator / Imperatrix.',
    },
    culturae: {
      image: ASSET_PATHS.loreHistory,
      tag: 'CONCILIUM CULTURAE · VOL. XIV ANIMA IMPERII',
      title: 'Living Archive of Deeds, Myths & Imperial Culture',
      subtitle: 'Every triumph, scandal, marriage, and constitutional reform is etched into the perpetual memory of Atlantis.',
    },
    chronicle: {
      image: ASSET_PATHS.loreSanctuary,
      tag: 'SANCTUARIUM AETHERIS · LIVE TELEMETRY',
      title: 'Autonomous Polity Chronicle & Sanctuary Ledger',
      subtitle: 'Observe autonomous citizen missions, multi-agent alliances, and sovereign compute infrastructure.',
    },
  }[subTab];

  return (
    <div className="space-y-4">
      {/* Active Imperial Mandate — temporary office authority from an accepted mission */}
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

      <ImperatorDispositionPanel campaign={campaign} />

      <OfficeApplicationBanner campaign={campaign} onOpenApplications={openOfficeApplications} />

      {/* Legislative authority — direct decree vs. petitioning Markus Vellus */}
      <section
        className={`gothic-panel rounded-lg p-3.5 border ${
          legislativeAuthority ? 'border-[#2E7A69]' : 'border-[#7A613F]'
        }`}
        aria-label="Legislative authority"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono-num text-[9px] uppercase tracking-[0.24em] text-[#C89B54]">
              Lex Atlantis · Legislative Authority
            </p>
            <h2 className="font-display text-sm font-bold text-[#F5DBA0]">
              {legislativeAuthority
                ? `Imperial Seal — ${currentOffice.title}`
                : 'Petition Markus Vellus to enact'}
            </h2>
          </div>
          <span
            className={`font-mono-num text-[10px] uppercase px-2 py-0.5 rounded border ${
              legislativeAuthority
                ? 'border-[#3DA68F] bg-[#102427] text-[#7CE0C9]'
                : 'border-[#7A613F] bg-[#1E1813] text-[#F0D7A8]'
            }`}
          >
            {legislativeAuthority ? 'Direct Legislation' : 'Petition Only'}
          </span>
        </div>

        {legislativeAuthority ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[#C6BAA6] leading-relaxed max-w-3xl">
              As {currentOffice.title} you hold the legislative seal. Statutes may be drafted directly in the
              Council → Laws; the Legifer and the Imperator alone may legislate.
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
              <span className="text-[#F5DBA0]">Imperator</span>. Every other office must petition Markus Vellus:{' '}
              <span className="text-[#F5DBA0]">{LAW_PETITION_FEE} DA</span> per petition plus the statute's enactment
              cost. He carries it to the Curia only at <span className="text-[#F5DBA0]">20% Dominance or more</span>.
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
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!selectedPetitionLaw || !petitionAffordable || !petitionDominanceMet}
                    onClick={() => {
                      if (!selectedPetitionLaw) return;
                      const res = onPetitionLaw(selectedPetitionLaw.id);
                      setPetitionFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="px-3 py-1.5 rounded bg-[#8C262E] hover:bg-[#A82E38] disabled:bg-[#2A252D] disabled:text-[#786D60] border border-[#D4A44A] text-[#FFF6E5] font-display text-xs uppercase tracking-wider font-bold transition-colors"
                  >
                    Petition Markus Vellus ({LAW_PETITION_FEE} DA)
                  </button>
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
                {petitionFeedback && (
                  <p className={`mt-2 text-[11px] ${petitionFeedback.ok ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}`}>
                    {petitionFeedback.text}
                  </p>
                )}
              </>
            )}
          </>
        )}
      </section>


      {/* Imperial Briefing — a threat-driven mission assigned by the Imperator / Markus Vellus */}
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

      {/* Imperial Interrogation (Vol 9 De Poenis et Carcere) */}
      {campaign.interrogation && !campaign.interrogation.resolved && (
        <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#8C3B3B] bg-[#1F1215]">
          <div className="flex items-center justify-between gap-2 border-b border-[#342C26] pb-2">
            <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E]">
              <InterrogationEmblem className="w-4 h-4" /> Imperial Interrogation — {campaign.interrogation.interrogator}
            </h3>
            <span className="font-mono-num text-[11px] text-[#D4A44A]">
              Suspicion {campaign.imperialSuspicion}/100
            </span>
          </div>
          <p className="text-xs text-[#C6BAA6] leading-relaxed">
            Acting against the Imperator and the Imperium has invoked the Laws of Punishment. You stand charged:
          </p>
          <ul className="space-y-1 text-[11px] text-[#F08E8E]">
            {campaign.interrogation.charges.map((charge) => (
              <li key={charge}>⚖ {charge}</li>
            ))}
          </ul>
          <p className="text-[11px] text-[#8B7B63]">
            §9.4 Imprisonment · §9.5 Communication Restrictions · §9.6 Confession & Absolution · §9.10 Mirrored Punishment — your family may share the sentence.
          </p>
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

      {/* Accusations — false charges levelled by the player, punishable by exile or the beasts */}
      {campaign.accusations.some((a) => a.status === 'pending') && (
        <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#8C3B3B]">
          <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
            <AccusationEmblem className="w-4 h-4" /> Pending Accusations
          </h3>
          <div className="space-y-2">
            {campaign.accusations
              .filter((a) => a.status === 'pending')
              .map((acc) => (
                <div key={acc.id} className="bg-[#141019] border border-[#4A3E33] rounded p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-display font-bold text-[#F5DBA0]">
                      {acc.targetName} ({acc.targetKind === 'agent' ? 'Citizen' : 'Heir'})
                    </span>
                    <span className="font-mono-num text-[10px] text-[#F08E8E]">{acc.chargeLabel}</span>
                  </div>
                  {acc.falseAccusation && (
                    <div className="text-[10px] italic text-[#8B7B63]">A false charge.</div>
                  )}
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
                      Amphitheater (Beasts)
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Servitude — the slave economy: work, discipline, sell, or kill */}
      {(campaign.slaves.length > 0 || campaign.currentOfficeId === 'imperator') && (
        <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#6E487D]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm uppercase tracking-wider text-[#E6C7F5] flex items-center gap-1.5">
              <SlaverEmblem className="w-4 h-4" /> Servitude — Slave Economy
            </h3>
            <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#A39887]">
              <span>Food {campaign.foodStockpile}</span>
              <button type="button" onClick={onBuySlave} className="px-2.5 py-1 rounded border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] text-xs font-display uppercase">
                Buy Slave ({SLAVE_MARKET_PRICE} DA)
              </button>
              <button type="button" onClick={onViewSlaveRanch3D} className="px-2.5 py-1 rounded border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] text-xs font-display uppercase">
                3D Ranch
              </button>
            </div>
          </div>
          {campaign.slaves.length === 0 ? (
            <p className="text-[11px] text-[#A39887]">No captives. Buy a slave, or order a raid from the War Table.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {campaign.slaves.map((slave) => (
                <div key={slave.id} className="bg-[#141019] border border-[#4A3E33] rounded p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-display font-bold text-[#F5DBA0]">{slave.name}</span>
                    <span className="font-mono-num text-[10px] text-[#A39887]">
                      {slave.gender === 'female' ? '♀' : '♂'} · {slave.origin} · Value {slaveValue(slave)} DA
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-mono-num text-[#A39887]">
                    <span className={slave.health < 30 ? 'text-[#F08E8E]' : 'text-[#7CE0C9]'}>HP {slave.health}</span>
                    <span>Work {slave.workRate}</span>
                    <span>{slave.rations === 'reduced' ? 'Reduced rations' : 'Full rations'}</span>
                    <span>{slave.working ? 'WORKING' : 'idle'}</span>
                    <span className="text-[#7CE0C9]">Lv {slave.combatLevel ?? 1}</span>
                  </div>
                  <div className="text-[10px] font-mono-num text-[#C89B54]">
                    Phrenology: <strong className="text-[#F5DBA0]">{phrenologyGrade(slave).grade}</strong>
                    {isForeignSlave(slave) ? ' · foreign stock (preferred)' : ''}
                    {(slave.geneticTier ?? 0) > 0 ? ' · splice tier ' + slave.geneticTier + '/3' : ''}
                    {(slave.geneticTier ?? 0) >= 2 ? <span className="text-[#E6C7F5]"> · Ludi Monstrorum</span> : null}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => onAssignSlaveToWork(slave.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
                      {slave.working ? 'Working' : 'Put to Work'}
                    </button>
                    <button type="button" onClick={() => onDisciplineSlave(slave.id, 'work_harder')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">
                      Work Harder
                    </button>
                    <button type="button" onClick={() => onDisciplineSlave(slave.id, 'eat_less')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">
                      Eat Less
                    </button>
                    <button type="button" onClick={() => onDisciplineSlave(slave.id, 'work_less')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
                      Work Less
                    </button>
                    <button type="button" onClick={() => onDisciplineSlave(slave.id, 'eat_more')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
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
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Torture Dungeon — break captives or make examples */}
      {(campaign.prisoners?.length ?? 0) > 0 && (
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
            {campaign.prisoners.map((prisoner) => (
              <div key={prisoner.id} className="bg-[#141019] border border-[#4A3E33] rounded p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display font-bold text-[#F5DBA0]">{prisoner.name}</span>
                  <span className="font-mono-num text-[10px] text-[#A39887]">
                    of {prisoner.originNationName} · intel {prisoner.infoValue}
                  </span>
                </div>
                {prisoner.broken ? (
                  <div className="text-[11px] text-[#A39887] italic">Broken — this captive has nothing left to give.</div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {TORTURE_TECHNIQUES.filter((tech) => !tech.requiresOffice || canUseOffice(campaign, tech.requiresOffice)).map((tech) => (
                        <span key={tech.id} className="inline-flex overflow-hidden rounded border border-[#6E487D]">
                          <button
                            type="button"
                            title={`${tech.description} — apply now`}
                            onClick={() => onInterrogatePrisoner(prisoner.id, tech.id)}
                            className="px-2 py-1 text-[10px] font-display uppercase border-r border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] hover:bg-[#2A1D33]"
                          >
                            {tech.name}
                          </button>
                          <button
                            type="button"
                            title={`Watch ${tech.name} in the 3D dungeon`}
                            aria-label={`Watch ${tech.name} in the 3D dungeon`}
                            onClick={() => onViewTortureDungeon3D(tech.id)}
                            className="px-1.5 py-1 text-[10px] font-display uppercase bg-[#2B1517] text-[#F08E8E] hover:bg-[#3B1D20]"
                          >
                            ▶
                          </button>
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => onMakeExample(prisoner.id)}
                      className="w-full px-2.5 py-1.5 rounded border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] text-[10px] font-display uppercase hover:border-[#B83232]"
                    >
                      Make an Example (Deterrent)
                    </button>
                    {(() => {
                      const beast = campaign.pets.find((b) => b.tamed);
                      return beast ? (
                        <button
                          type="button"
                          onClick={() => onBeastInterrogation(prisoner.id, beast.id)}
                          className="w-full px-2.5 py-1.5 rounded border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] text-[10px] font-display uppercase hover:border-[#B778D6]"
                        >
                          Loose the Beast: {beast.name.split(' (')[0]}
                        </button>
                      ) : null;
                    })()}
                    <button
                      type="button"
                      onClick={() => onViewInterrogation3D(prisoner.name, TORTURE_TECHNIQUES[0].id)}
                      className="w-full px-2.5 py-1.5 rounded border border-[#B83232] bg-[#2B1517] text-[#F08E8E] text-[10px] font-display uppercase hover:border-[#E55365]"
                    >
                      View 3D Interrogation
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Imperial Torturer — describe a torture/execution, graded for wickedness */}
      {(campaign.currentOfficeId === 'torturer' || campaign.currentOfficeId === 'executioner' || campaign.currentOfficeId === 'imperator') && (
        <section className="gothic-panel rounded-lg p-4 space-y-2 border-[#732B2B]">
          <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
            <InterrogationEmblem className="w-4 h-4" /> Imperial Torturer — Graded Act
          </h3>
          <p className="text-[11px] text-[#A39887] leading-relaxed">
            Describe the torture or execution. The act is graded for its wickedness — the crueler, the higher the pay and the wider the dread.
          </p>
          <textarea
            value={tortureActText}
            onChange={(e) => setTortureActText(e.target.value)}
            placeholder="e.g. The wheel, turned slowly before the occupied plaza, for three days and nights…"
            rows={3}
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
            <button
              type="button"
              disabled={!tortureActText.trim()}
              onClick={() => { onPerformTortureAct(tortureActText.trim(), tortureTargetNation); setTortureActText(''); }}
              className="px-3 py-1.5 rounded bg-[#8C3B3B] text-[#F5E9D8] font-display font-bold text-xs uppercase hover:bg-[#B83232] disabled:opacity-40"
            >
              Perform & Grade the Act
            </button>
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
              <span className="text-[#F5DBA0] not-italic">Current identity:</span> {campaign.newIdentity.name} — {campaign.newIdentity.persona} {campaign.newIdentity.history}
            </div>
          )}
        </section>
      )}

      {/* Zersetzung — decompose a target's reputation and will */}
      {selectedAgent && canPerformAction(campaign, 'zersetzung').allowed && (
        <section className="gothic-panel rounded-lg p-4 space-y-2 border-[#6E487D]">
          <h3 className="font-display text-sm uppercase tracking-wider text-[#E6C7F5] flex items-center gap-1.5">
            <InterrogationEmblem className="w-4 h-4" /> Zersetzung — Decompose {selectedAgent.name}
          </h3>
          <p className="text-[11px] text-[#A39887] leading-relaxed">
            Character assassination, isolation, rumor and sabotage against a citizen, a family member, or a slave.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ZERSETZUNG_TECHNIQUES.map((tech) => (
              <span key={tech.id} className="inline-flex rounded overflow-hidden border border-[#6E487D]">
                <button
                  type="button"
                  title={tech.description}
                  onClick={() => onApplyZersetzung(selectedAgent.id, 'agent', tech.id)}
                  className="px-2 py-1 text-[10px] font-display uppercase bg-[#1D1624] text-[#E6C7F5] hover:bg-[#2A1F35]"
                >
                  {tech.name}
                </button>
                <button
                  type="button"
                  title={`Watch ${tech.name} performed in 3D`}
                  onClick={() => onViewZersetzung3D(selectedAgent.name, tech.id, tech.name)}
                  className="px-1.5 py-1 text-[9px] font-mono-num uppercase bg-[#2B1537] text-[#D9A6F2] hover:bg-[#3B1D4A] border-l border-[#4A2E5A]"
                >
                  3D
                </button>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Insane Asylum — the broken and the deranged */}
      {(campaign.asylumInmates?.length ?? 0) > 0 && (
        <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#6E487D]">
          <h3 className="font-display text-sm uppercase tracking-wider text-[#E6C7F5] flex items-center gap-1.5">
            <InterrogationEmblem className="w-4 h-4" /> Insane Asylum ({campaign.asylumInmates.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {campaign.asylumInmates.map((inmate) => (
              <div key={inmate.id} className="bg-[#141019] border border-[#4A3E33] rounded p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-display font-bold text-[#F5DBA0]">{inmate.name}</span>
                  <span className="font-mono-num text-[10px] text-[#A39887]">psyche {inmate.psyche}</span>
                </div>
                <div className="text-[11px] text-[#F08E8E]">{inmate.disorder}</div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => onEnslaveInmate(inmate.id)} disabled={inmate.enslaved} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5] disabled:opacity-40">
                    Enslave
                  </button>
                  <button type="button" onClick={() => onRehabilitateInmate(inmate.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
                    Rehabilitate
                  </button>
                  <button type="button" onClick={() => onTortureInmate(inmate.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                    Interrogate
                  </button>
                  {canUseOffice(campaign, 'psychiatrist') && (
                    <button type="button" onClick={() => onExperimentOnInmate(inmate.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">
                      Experiment
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Wunderwaffen — develop and deploy wonder weapons. Hidden until the
          player actually holds the office or mandate required to act. */}
      {canPerformAction(campaign, 'develop_wonder_weapon').allowed && (
        <WunderwaffenPanel campaign={campaign} onDevelop={onDevelopWonderWeapon} onDeploy={onDeployWonderWeapon} />
      )}

      {/* Faith of Atlantis — declare a state religion and deify the Imperator */}
      {canActOnFaith && (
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
            <button
              type="button"
              onClick={onDeclareAtlantisReligion}
              className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]"
            >
              Declare Atlantis a Religion
            </button>
          )}
          {campaign.religionDeclared && !campaign.imperatorGod && campaign.currentOfficeId === 'imperator' && (
            <button
              type="button"
              onClick={onDeclareImperatorGod}
              className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#7CE0C9] bg-[#132622] text-[#7CE0C9]"
            >
              Declare the Imperator a God
            </button>
          )}
          {campaign.religionDeclared && campaign.imperatorGod && campaign.currentOfficeId === 'imperator' && !campaign.apotheosis?.divusProclaimed && (
            <button
              type="button"
              onClick={onProclaimDivus}
              className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#E4B860] bg-[#2D2415] text-[#F5DBA0] shadow-[0_0_8px_rgba(228,184,96,0.5)]"
            >
              Proclaim the Imperator Divus
            </button>
          )}
          {campaign.religionDeclared && campaign.imperatorGod && !campaign.apotheosis?.divusProclaimed && (
            <span className="text-[10px] text-[#8B7B63] italic">
              Apotheosis: 80 faith · every nation allied or subjugated · 3000 DA · 200 Aether. It ends the game.
            </span>
          )}
          {!campaign.religionDeclared && campaign.dominance < 85 && (
            <span className="text-[10px] text-[#8B7B63] italic">
              Reach 85% Imperial Dominance (now {campaign.dominance}%) to declare the faith.
            </span>
          )}
          {campaign.religionDeclared && !campaign.imperatorGod && campaign.currentOfficeId !== 'imperator' && (
            <span className="text-[10px] text-[#8B7B63] italic">
              Only the Imperator may be deified.
            </span>
          )}
        </div>
        <p className="text-[10px] text-[#8B7B63]">
          Total dominance never ends the game — until you proclaim the Imperator Divus and enslave the world.
        </p>
      </section>
      )}

      {/* Remains of the Imperium — the Libitinarius purges the dead, no questions asked */}
      {pendingRemains(campaign).length > 0 && (
        <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#5A4B3A]">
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
                      <button
                        type="button"
                        onClick={() => onDisposeRemains(r.id, 'burn')}
                        className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]"
                      >
                        Burn
                      </button>
                      <button
                        type="button"
                        onClick={() => onDisposeRemains(r.id, 'bury')}
                        className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#0F1E1B] text-[#7CE0C9]"
                      >
                        Bury
                      </button>
                    </div>
                  </div>
                ))
            ) : (
              <p className="text-[10px] text-[#8B7B63] italic">
                The dead await a Libitinarius. Apply for the Office of Burial — or hold the throne — to purge them. He judges nothing; he asks only burn or bury.
              </p>
            )}
          </div>
          {canTendTheDead(campaign) && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onDisposeAllRemains('burn')}
                className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]"
              >
                Burn All
              </button>
              <button
                type="button"
                onClick={() => onDisposeAllRemains('bury')}
                className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#0F1E1B] text-[#7CE0C9]"
              >
                Bury All
              </button>
            </div>
          )}
        </section>
      )}

      {/* Professions of Blood — the mercenary and the gladiator choose this */}
      <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#7A3030]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm uppercase tracking-wider text-[#F0A0A0]">
            Professions of Blood — Mercenary &amp; Gladiator
          </h3>
          <span className="font-mono-num text-[10px] text-[#A39887]">They choose to fight for pay — and lust for war</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onTakeUpWarProfession('mercenary', 'player')}
            className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#8C6B3B] bg-[#1F1810] text-[#D8B06A]"
          >
            Take the Mercenary&rsquo;s Contract
          </button>
          <button
            type="button"
            onClick={() => onTakeUpWarProfession('gladiator', 'player')}
            className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#7A3030] bg-[#1F1215] text-[#F08E8E]"
          >
            Take the Gladiator&rsquo;s Sand
          </button>
          {campaign.dynasty.spouseName && (
            <button
              type="button"
              onClick={() => onTakeUpWarProfession('gladiator', 'spouse')}
              className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#4A3E33] bg-[#15121A] text-[#C6BAA6]"
            >
              Send your consort to the sand
            </button>
          )}
        </div>
        {campaign.dynasty.heirs.length > 0 && (
          <div className="space-y-1">
            {campaign.dynasty.heirs.slice(0, 6).map((h) => {
              const madchenReady = !h.madchen?.enrolled && hasMadchenPotential(h).potential;
              return (
                <div key={h.id} className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onTakeUpWarProfession('gladiator', 'heir', h.id)}
                    className="px-2 py-1 rounded text-[10px] font-display border border-[#4A3E33] bg-[#15121A] text-[#C6BAA6]"
                  >
                    Send {h.name} to the arena
                  </button>
                  {madchenReady && (
                    <button
                      type="button"
                      onClick={() => onEnrollMadchen(h.id)}
                      className="px-2 py-1 rounded text-[10px] font-display border border-[#8C4B7A] bg-[#1E1420] text-[#E6C7F5]"
                    >
                      Send {h.name} to the Atlantis Mädchen
                    </button>
                  )}
                  {h.madchen?.enrolled && (
                    <span className="px-2 py-1 rounded text-[10px] font-mono-num border border-[#8C4B7A] bg-[#1E1420] text-[#E6C7F5]">
                      {h.madchen.graduated
                        ? 'Atlantis Mädchen · elite'
                        : `Atlantis Mädchen camp ${h.madchen.trainingCycles}/${MADCHEN_TRAINING_CYCLES}`}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {warProfessionals(campaign).length > 0 && (
          <div className="space-y-1.5">
            {warProfessionals(campaign).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded border border-[#3B322B] bg-[#121016] px-2 py-1"
              >
                <div className="min-w-0 text-[11px] text-[#C6BAA6]">
                  <span className="truncate">{p.name}</span>{' '}
                  <span className="text-[#8B7B63]">
                    · {p.profession} · {p.wins}W/{p.injuries}I · glory {p.glory} · bloodlust {p.bloodlust}
                    {p.status === 'dead' ? ' · SLAIN' : ''}
                  </span>
                </div>
                {p.status === 'active' && (
                  <button
                    type="button"
                    onClick={() => onSendToFight(p.id)}
                    className="shrink-0 px-2 py-1 rounded text-[10px] font-display uppercase border border-[#7A3030] bg-[#1F1215] text-[#F08E8E]"
                  >
                    Send to Fight
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        <p className="text-[10px] text-[#8B7B63]">
          Atlantis does not discriminate — not by gender, age, species or sanctity. These two chose to fight for pay, and they lust for blood and war.
        </p>
      </section>

      {/* Operative Cadre — spawn agents to autonomously perform doctrine roles */}
      <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#6E487D]">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm uppercase tracking-wider text-[#E6C7F5] flex items-center gap-1.5">
            Operative Cadre ({campaign.operatives.length})
          </h3>
          <span className="font-mono-num text-[10px] text-[#A39887]">Autonomous role agents · doctrine-grounded</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {OPERATIVE_ARCHETYPES.map((a) => (
            <button
              key={a.id}
              type="button"
              disabled={campaign.dinarii < a.costDinarii}
              onClick={() => onSpawnOperative(a.id)}
              className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#1A1620] text-[#F5DBA0] disabled:opacity-40 hover:border-[#B778D6]"
              title={`${a.description} — ${a.sourceRef}`}
            >
              {a.name} ({a.costDinarii} DA)
            </button>
          ))}
        </div>
        {campaign.operatives.length > 0 && (
          <div className="space-y-1.5">
            {campaign.operatives.map((op) => (
              <div key={op.id} className="flex items-start justify-between gap-2 rounded border border-[#2F2823] bg-[#131017] p-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-display text-[#F5DBA0]">{op.name}</div>
                  <div className="text-[10px] text-[#A39887] font-mono-num">
                    {op.sourceRef} · Loyalty {op.loyalty} · Skill {op.effectiveness} · Missions {op.missionsRun}
                  </div>
                  <div className="text-[10px] text-[#C6BAA6] italic">“{op.lastResult}”</div>
                </div>
                <button
                  type="button"
                  onClick={() => onDismissOperative(op.id)}
                  className="px-1.5 py-0.5 rounded text-[9px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E] shrink-0"
                >
                  Dismiss
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Finance — your purse vs the Imperium's fiscus */}
      <section className="gothic-panel rounded-lg p-4 space-y-3">
        <h3 className="font-display text-sm uppercase tracking-wider text-[#C89B54] flex items-center gap-1.5">
          <LineageEmblem className="w-4 h-4" /> Finance — Personal vs Imperial
        </h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-[#141019] border border-[#4A3E33] rounded p-2.5 space-y-1">
            <div className="text-[#A39887]">Personal Purse</div>
            <div className="font-mono-num text-base text-[#F5DBA0]">{campaign.dinarii} DA</div>
            <div className="text-[#A39887]">Personal Debt</div>
            <div className={`font-mono-num text-sm ${campaign.personalDebt > 0 ? 'text-[#F08E8E]' : 'text-[#7CE0C9]'}`}>{campaign.personalDebt} DA</div>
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
          <button type="button" onClick={() => onFinanceAction('repay_personal', 500)} className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Repay 500</button>
          <button type="button" onClick={() => onFinanceAction('borrow_imperial', 1000)} className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">Imperial Loan 1000</button>
          <button type="button" onClick={() => onFinanceAction('repay_imperial', 1000)} className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">Repay Imperial 1000</button>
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
      </section>

      {/* Deeds Ledger — the brands the court remembers */}
      {(campaign.deeds?.length ?? 0) > 0 && (
        <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#732B2B]">
          <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
            <AccusationEmblem className="w-4 h-4" /> Deeds Ledger — Notoriety {campaign.notoriety ?? 0}/100
          </h3>
          {(() => {
            const brands = Array.from(new Set(campaign.deeds.filter((d) => d.ethical < 0).map((d) => d.epithet)));
            return brands.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {brands.map((b) => (
                  <span key={b} className="px-2 py-0.5 rounded border border-[#8C3B3B] bg-[#1F1215] text-[10px] font-mono-num uppercase text-[#F08E8E]">
                    {b}
                  </span>
                ))}
              </div>
            ) : null;
          })()}
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {campaign.deeds.slice(-6).map((d) => (
              <div key={d.id} className="text-[11px] text-[#C6BAA6]">
                <span className={d.ethical < 0 ? 'text-[#F08E8E]' : 'text-[#7CE0C9]'}>{d.ethical < 0 ? '✗' : '✓'} {d.label}</span>
                <span className="text-[#A39887]"> — {d.note}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Visually Rich Neo-Roman Cyberpunk District Panorama */}
      <div className="relative rounded-lg overflow-hidden border border-[#473A2B] min-h-[112px] flex items-end">
        <img
          src={districtPanorama.image}
          alt={districtPanorama.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080A12]/96 via-[#0C0F1A]/75 to-[#090B12]/40" />
        <div className="relative z-10 px-5 py-3.5 w-full flex flex-wrap items-end justify-between gap-3">
          <div className="max-w-2xl">
            <div className="text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#3EE8D2]">
              {districtPanorama.tag}
            </div>
            <h2 className="font-display text-lg font-bold text-[#F5DBA0] leading-tight mt-0.5">
              {districtPanorama.title}
            </h2>
            <p className="text-xs text-[#D2CCB9] mt-0.5">{districtPanorama.subtitle}</p>
          </div>
          <div className="text-right font-mono-num text-[11px] bg-[#090B13]/85 border border-[#3C352C] rounded px-3 py-1.5">
            <div className="text-[#E0B04E] font-semibold">
              {campaign.profile.name} · {getOfficeDef(campaign.currentOfficeId).title}
            </div>
            <div className="text-[#9BA3B4]">
              Polity Tick #{campaign.polityTick} · {campaign.autonomousAgents.length} Active Citizens
            </div>
          </div>
        </div>
      </div>

      {/* Mission 1: Vetting Trial Banner (Visible until Civis Atlantis is earned; collapses cleanly on other tabs) */}
      {!campaign.vetting.completed && (
        <section
          aria-label="Mission 1 Trial of Spirit Vetting"
          className="gothic-panel rounded-lg p-3.5 border-[#9C7634] bg-[#1A1412]"
        >
          <div className={`flex flex-wrap items-center justify-between gap-3 ${showFullVetting ? 'border-b border-[#3D2F20] pb-3 mb-3' : ''}`}>
            <div className="min-w-0">
              <p className="text-[10px] font-mono-num uppercase tracking-[0.18em] text-[#D4A44A]">
                Mission 1 · §9999.9999 Lex Ultima Initii · {campaign.vetting.vettingAgentName}
              </p>
              <h2 className="font-display text-base font-bold text-[#F5DBA0] mt-0.5">
                Trial of Spirit & Gladiatorum Sodalitas — Earn Civis Atlantis
              </h2>
              {showFullVetting && (
                <p className="text-xs text-[#C6BAA6] mt-1 max-w-3xl">
                  Pass Examinator-III’s three doctrinal inquiries and fight your inaugural bout under Regula Octava before applying for higher offices.
                </p>
              )}
            </div>
            <div className="flex items-center gap-3 font-mono-num text-xs shrink-0">
              <button
                type="button"
                disabled={vettingQuestionsLoading}
                onClick={async () => {
                  setVettingQuestionsLoading(true);
                  try {
                    const res = await fetch('/api/vetting-questions', { method: 'POST' });
                    if (!res.ok) throw new Error('failed');
                    const data = await res.json();
                    if (!Array.isArray(data.questions) || data.questions.length === 0) throw new Error('empty');
                    onReplaceCampaign({
                      ...campaign,
                      vetting: { ...campaign.vetting, inquiries: data.questions, passedInquiryIds: [] },
                    });
                    setVetFeedback('Examinator-III has drafted new inquiries. Answer them to continue the Trial of Spirit.');
                  } catch {
                    setVetFeedback('The archivist could not produce new inquiries; the existing Trial stands.');
                  } finally {
                    setVettingQuestionsLoading(false);
                  }
                }}
                className="px-2.5 py-1 rounded border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5] text-[10px] font-display uppercase tracking-wider hover:border-[#B778D6] disabled:opacity-40"
              >
                {vettingQuestionsLoading ? 'Drafting…' : 'New Inquiries'}
              </button>
              <div className="text-right">
                <div className="text-[#EAE1D0]">
                  Inquiries: <strong className="text-[#D4A44A]">{campaign.vetting.passedInquiryIds.length}/3</strong>
                </div>
                <div className="text-[#EAE1D0]">
                  Duel:{' '}
                  <strong className={campaign.vetting.duelWon ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                    {campaign.vetting.duelWon ? 'WON' : 'PENDING'}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setVetting3DOpen(true)}
                className="px-2.5 py-1.5 rounded border border-[#3EE8D2]/70 bg-[#0F2A2B] hover:bg-[#14363A] text-[11px] font-display uppercase tracking-wider text-[#7CE0C9]"
              >
                View in 3D
              </button>
              <button
                type="button"
                onClick={() => {
                  if (subTab !== 'offices') {
                    setSubTab('offices');
                    setVettingExpanded(true);
                  } else {
                    setVettingExpanded((v) => !v);
                  }
                }}
                className="px-2.5 py-1.5 rounded border border-[#6E5327] bg-[#241B14] hover:border-[#E0B04E] text-[11px] font-display uppercase tracking-wider text-[#F5DBA0]"
              >
                {showFullVetting ? 'Minimize Trial' : 'Open Vetting Trial'}
              </button>
            </div>
          </div>

          {showFullVetting && (
            <>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-3">
            {(campaign.vetting.inquiries ?? VETTING_INQUIRIES).map((inq) => {
              const passed = campaign.vetting.passedInquiryIds.includes(inq.id);
              return (
                <div
                  key={inq.id}
                  className={`rounded border p-3 ${
                    passed
                      ? 'bg-[#12221E] border-[#2E7A69]'
                      : 'bg-[#131017] border-[#382F29]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-display text-xs font-bold text-[#F5DBA0]">{inq.pillar}</span>
                    <span className="font-mono-num text-[10px] text-[#A39887]">
                      {passed ? 'PASSED' : inq.clauseRef}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#C6BAA6] mb-2 leading-relaxed">{inq.question}</p>
                  {passed ? (
                    <p className="text-[11px] text-[#7CE0C9] font-medium">Gate verified by Examinator-III.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {inq.options.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            const res = onAnswerVetting(inq.id, idx);
                            setVetFeedback(res.feedback);
                          }}
                          className="w-full text-left text-[11px] px-2.5 py-1.5 rounded border border-[#3B322B] bg-[#1A1620] hover:border-[#D4A44A] text-[#EAE1D0] transition-colors"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Gate 4: Regula Octava Gladiatorum Sodalitas Combat Duel */}
            <div
              className={`rounded border p-3 flex flex-col justify-between ${
                campaign.vetting.duelWon
                  ? 'bg-[#12221E] border-[#2E7A69]'
                  : 'bg-[#211216] border-[#7A353B]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-display text-xs font-bold text-[#F5DBA0]">Gladiatorum Sodalitas</span>
                  <span className="font-mono-num text-[10px] text-[#F08E8E]">Regula Octava</span>
                </div>
                <p className="text-[11px] text-[#C6BAA6] leading-relaxed mb-2">
                  “If this is your first time at Gladiatorum Sodalitas, you have to fight.” Face Examinator-III and an Arena
                  Automaton on the 6×5 tactical grid.
                </p>
              </div>
              {campaign.vetting.duelWon ? (
                <p className="text-xs text-[#7CE0C9] font-medium">Arena victory recorded in the Witness Chain.</p>
              ) : (
                <button
                  type="button"
                  onClick={onLaunchVettingDuel}
                  className="w-full py-2 px-3 rounded bg-[#8C262E] hover:bg-[#A62E38] border border-[#D4A44A] text-[#FFF6E5] font-display text-xs uppercase tracking-wider font-bold transition-colors"
                >
                  Enter Gladiatorum Duel
                </button>
              )}
            </div>
          </div>

          {vetFeedback && (
            <p className="mt-3 text-xs text-[#F5DBA0] border-l-2 border-[#D4A44A] pl-3">
              <strong>Examinator-III:</strong> {vetFeedback}
            </p>
          )}
            </>
          )}
        </section>
      )}

      {/* Top Imperium Standing & Moral Spectrum Strip */}
      <section className="gothic-panel rounded-lg p-4 grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
        <div className="flex items-center gap-3">
          <img
            src={
              campaign.profile.gender === 'female'
                ? ASSET_PATHS.heroinePortrait
                : ASSET_PATHS.heroPortrait
            }
            alt={campaign.profile.name}
            className="w-14 h-14 rounded object-cover border border-[#D4A44A]/70 shrink-0"
          />
          <div>
            <p className="text-[11px] font-mono-num uppercase tracking-wider text-[#A39887]">
              Current Doctrinal Office · Rank {currentOffice.rank}/7
            </p>
            <h2 className="font-display text-lg font-bold text-[#F5DBA0]">
              {currentOffice.title}
              {moral.stigmaTag && (
                <span className="text-[#F08E8E] font-mono-num text-sm ml-1">{moral.stigmaTag}</span>
              )}
            </h2>
            <p className="text-xs text-[#B9AE9C]">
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

      {/* Sub-Navigation for Polity, Offices, Culturae, Chronicle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Imperium Polity Sections" className="flex flex-wrap gap-1.5">
          {(
            [
              ['overview', 'Overview'],
              ['citizens', `Autonomous Polity & Life (${campaign.autonomousAgents.length})`],
              ['swarm', `Swarm Board (${(campaign.swarms ?? []).length})`],
              ['lineage', `House & Lineage (Gen ${campaign.dynasty.generation})`],
              ['arena', `Gladiator Games & Beasts (${campaign.gladiatorWins})`],
              ['offices', 'Doctrinal Offices & Applications'],
              ['culturae', `Culturae & Lore (${campaign.culturaeEntries.length})`],
              ['chronicle', `Live Chronicle (${campaign.polityChronicle.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={subTab === id}
              onClick={() => setSubTab(id)}
              className={`px-3.5 py-2 rounded text-xs font-display uppercase tracking-wider border transition-colors ${
                subTab === id
                  ? 'bg-[#2A2218] border-[#D4A44A] text-[#F5DBA0]'
                  : 'bg-[#15121A] border-[#342C26] text-[#A39887] hover:text-[#EAE1D0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onExplore3DWorld && (
            <button
              type="button"
              onClick={onExplore3DWorld}
              className="px-3 py-1.5 rounded border border-[#3EE8D2] bg-[#102427] hover:bg-[#163438] text-xs font-display uppercase tracking-wider text-[#8CF5E7]"
            >
              Explore 3D Imperium
            </button>
          )}
          <button
            type="button"
            onClick={onLaunchGladiatorGames}
            className="px-3 py-1.5 rounded border border-[#D4A44A] bg-[#2D1F14] hover:bg-[#3D2B1B] text-xs font-display uppercase tracking-wider text-[#F5DBA0]"
          >
            Enter Roman Gladiator Games
          </button>
          <button
            type="button"
            onClick={onLaunchAlleyBrawl}
            className="px-3 py-1.5 rounded border border-[#7A353B] bg-[#241317] hover:bg-[#331920] text-xs font-display uppercase tracking-wider text-[#F4B4B8]"
          >
            Alley Brawl
          </button>
          <button
            type="button"
            onClick={onStepPolity}
            className="px-3 py-1.5 rounded border border-[#D4A44A] bg-[#2B2216] hover:bg-[#3A2E1D] text-xs font-display uppercase tracking-wider text-[#F5DBA0]"
          >
            Step Autonomous Cycle (Tick {campaign.polityTick})
          </button>
          <button
            type="button"
            onClick={() => setAutoSimulate((v) => !v)}
            className={`px-3 py-1.5 rounded border text-xs font-mono-num uppercase tracking-wider ${
              autoSimulate
                ? 'bg-[#132925] border-[#3DA68F] text-[#7CE0C9]'
                : 'bg-[#17141C] border-[#3B322B] text-[#A39887]'
            }`}
          >
            {autoSimulate ? 'Live Auto-Tick: ON' : 'Live Auto-Tick: OFF'}
          </button>
        </div>
      </div>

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
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="gothic-panel rounded-lg p-3">
              <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Treasury & Power</div>
              <div className="font-display text-xl text-[#F5DBA0] mt-1">{campaign.dinarii} DA</div>
              <div className="text-[10px] text-[#A39887]">Energy {campaign.energyStockpile} · Dominance {campaign.dominance}% · Suspicion {campaign.imperialSuspicion ?? 0}</div>
            </div>
            <div className="gothic-panel rounded-lg p-3">
              <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Household</div>
              <div className="font-display text-sm text-[#F5DBA0] mt-1">
                {(campaign.householdEvents ?? []).find((e) => !e.resolved)?.headline ?? 'The Domus is quiet'}
              </div>
              <div className="text-[10px] text-[#A39887]">
                {campaign.dynasty.spouseName ? 'Spouse: ' + campaign.dynasty.spouseName : 'No spouse'} · Heirs {campaign.dynasty.heirs.length} · Goals {(campaign.familyGoals ?? []).length}
              </div>
              <button type="button" onClick={() => setSubTab('lineage')} className="mt-1.5 px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">Open Domus</button>
            </div>
            <div className="gothic-panel rounded-lg p-3">
              <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Arena</div>
              <div className="font-display text-sm text-[#F5DBA0] mt-1">{getArenaCircuitRank(campaign.arenaRecord).latinName}</div>
              <div className="text-[10px] text-[#A39887]">
                {campaign.arenaRecord?.tournamentsWon ?? 0} wins · {campaign.arenaRecord?.crowdFervor ?? 0} crowd · {campaign.gladiatorWins} arena victories
              </div>
              <button type="button" onClick={() => setSubTab('arena')} className="mt-1.5 px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">Open Arena</button>
            </div>
            <div className="gothic-panel rounded-lg p-3">
              <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Court & Underworld</div>
              <div className="font-display text-sm text-[#F5DBA0] mt-1">
                {campaign.agentIncidents?.[0]?.headline ?? 'No fresh scandal'}
              </div>
              <div className="text-[10px] text-[#A39887]">
                Heat {campaign.viceState?.heat ?? 0} · Dealers {campaign.viceState?.dealers ?? 0} · Comfort {campaign.viceState?.comfortDistrict ? 'OPEN' : 'closed'} · Tavern {campaign.tavernState ? 'open' : 'unbuilt'}
              </div>
              <button type="button" onClick={() => setSubTab('lineage')} className="mt-1.5 px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]">Open Tavern & Vice</button>
            </div>
          </div>

          <div className="gothic-panel rounded-lg p-3 space-y-2">
            <div className="font-display text-sm text-[#F5DBA0]">Quick Actions</div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setSubTab('citizens')} className="px-3 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Citizens & Vetting</button>
              <button type="button" onClick={() => setSubTab('lineage')} className="px-3 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Household & Family</button>
              <button type="button" onClick={() => setSubTab('arena')} className="px-3 py-1.5 rounded text-[11px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">Arena & Gambling</button>
              <button type="button" onClick={() => setSubTab('offices')} className="px-3 py-1.5 rounded text-[11px] font-display uppercase border border-[#4A3E33] bg-[#1A1620] text-[#EAE1D0]">Offices & Career</button>
              <button type="button" onClick={() => setSubTab('chronicle')} className="px-3 py-1.5 rounded text-[11px] font-display uppercase border border-[#4A3E33] bg-[#1A1620] text-[#EAE1D0]">Live Chronicle</button>
            </div>
            <p className="text-[10px] text-[#8B7B63]">
              The Overview is the new landing screen. Deep systems live one click away; role-locked panels stay hidden until you can act on them.
            </p>
          </div>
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
          onStepSwarms={onStepPolity}
          onDeploySwarmToBattle={onDeploySwarmToBattle}
          onStartLanguageForge={onStartLanguageForge}
          onForgeLanguageStep={onForgeLanguageStep}
          onAdoptLinguaFranca={onAdoptLinguaFranca}
          onOpenCompanionGuide={onOpenCompanionGuide}
        />
      )}

      {/* TAB 1: AUTONOMOUS AI AGENTS & REGULAR CIVIC LIFE / RELATIONSHIPS */}
      {subTab === 'citizens' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 7 Cols: Living Roster of Autonomous Citizens & Councillors */}
          <div className="lg:col-span-7 space-y-3">
            {/* Gemini Live Multi-Agent Collaboration Bar */}
            <div className="gothic-panel rounded-lg p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[#F5DBA0]">
                    Live Multi-Agent Collaboration (§4.4)
                  </h3>
                  <p className="text-[11px] text-[#A39887]">
                    Have your autonomous Citizens & Councillors debate in-character and launch a new joint mission.
                  </p>
                </div>
              </div>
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

            {/* Autonomous Agent Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {campaign.autonomousAgents.map((agent) => {
                const isSelected = selectedAgent?.id === agent.id;
                const partner = agent.activeMission.partnerAgentId
                  ? campaign.autonomousAgents.find((a) => a.id === agent.activeMission.partnerAgentId)
                  : null;
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setSelectedAgentId(agent.id)}
                    className={`text-left rounded-lg border p-3.5 transition-colors ${
                      isSelected
                        ? 'bg-[#211B16] border-[#D4A44A]'
                        : 'bg-[#141118] border-[#322A25] hover:border-[#6B573C]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-bold text-[#F5DBA0]">{agent.name}</div>
                        <div className="text-[11px] text-[#C6BAA6]">
                          {agent.officeTitle} · <span className="font-mono-num text-[#A39887]">{agent.clauseRef}</span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono-num uppercase text-[#7CE0C9] shrink-0">
                        {agent.status}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#B9AE9C] mt-2 line-clamp-2">{agent.currentActivity}</p>

                    {/* Active Autonomous Mission Progress */}
                    <div className="mt-2.5 pt-2 border-t border-[#2A2320]">
                      <div className="flex items-center justify-between text-[10px] font-mono-num text-[#D4A44A]">
                        <span className="truncate pr-2">{agent.activeMission.title}</span>
                        <span>{agent.activeMission.progress}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-[#0C0A10] rounded mt-1 overflow-hidden">
                        <div
                          className="h-full bg-[#D4A44A] transition-all"
                          style={{ width: `${agent.activeMission.progress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-1.5 text-[10px] font-mono-num text-[#A39887]">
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
          </div>

          {/* Right 5 Cols: Selected Citizen Relationships, Daily Life Actions, Directives & Vetting Recruitment */}
          <div className="lg:col-span-5 space-y-3">
            {/* Illustrated Atlantis Houses & Civic Promenade Card */}
            <div className="gothic-panel rounded-lg overflow-hidden">
              <img
                src={ASSET_PATHS.citizensHouses}
                alt="Via Domuum: Atlantis Houses & Civic Bazaar"
                className="w-full h-36 object-cover border-b border-[#342C26]"
              />
              <div className="px-3.5 py-2 text-[11px] text-[#C6BAA6] flex items-center justify-between gap-2">
                <span>Via Domuum: Patrician Houses & Civic Promenade</span>
                {onExplore3DWorld && (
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

            {selectedAgent && (
              <div className="gothic-panel rounded-lg p-4 space-y-3">
                <div className="border-b border-[#342C26] pb-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={
                        campaign.dynasty.spouseAgentId === selectedAgent.id
                          ? ASSET_PATHS.heroinePortrait
                          : ASSET_PATHS.councillorPortrait
                      }
                      alt={selectedAgent.name}
                      className="w-12 h-12 rounded object-cover border border-[#6E5631] shrink-0"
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
                            MGT {selectedAgent.stats.might} · AGI {selectedAgent.stats.agility} · INT {selectedAgent.stats.intellect} · CHA {selectedAgent.stats.charisma} · CUN {selectedAgent.stats.cunning} · RES {selectedAgent.stats.resilience}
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

                {/* Daily Civic Life & Relationship Interactions (Good vs Evil) */}
                <div>
                  <h4 className="font-display text-xs uppercase tracking-wider text-[#D4A44A] mb-2">
                    Civic Life, Relationships & Schemes (Shifts Ethical Score)
                  </h4>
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
                      disabled={campaign.dynasty.spouseAgentId === selectedAgent.id}
                      onClick={() => {
                        const res = onProposeMarriage(selectedAgent.id);
                        setInteractionNotice(res.message);
                        if (res.ok) setSubTab('lineage');
                      }}
                      className="col-span-2 px-3 py-2 rounded border border-[#9E7A3E] bg-[#281F14] hover:border-[#F5DBA0] disabled:opacity-55 text-left text-xs text-[#F5DBA0] flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-display font-bold">
                          {campaign.dynasty.spouseAgentId === selectedAgent.id
                            ? `Spouse of ${campaign.dynasty.houseName}`
                            : 'Propose Imperial Matrimonium (§4.4)'}
                        </div>
                        <div className="text-[10px] text-[#C6BAA6]">
                          Requires courtship (60/100) + 45 Affinity · Matching moral compass
                        </div>
                      </div>
                      <span className="font-mono-num text-[11px] shrink-0">
                        Aff {selectedAgent.relationship.affinity}/45
                      </span>
                    </button>

                    {/* Courtship — chat, gifts and reputation before Matrimonium */}
                    {campaign.dynasty.spouseAgentId !== selectedAgent.id && (
                      <div className="col-span-2 bg-[#12101A] border border-[#4A3E33] rounded p-3 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-display uppercase tracking-wider text-[#C89B54] flex items-center gap-1.5">
                            <CourtingEmblem className="w-4 h-4" /> Courtship
                          </span>
                          <span className="font-mono-num text-[11px] text-[#D4A44A]">
                            {campaign.courtship?.agentId === selectedAgent.id
                              ? `${campaign.courtship.progress}/100`
                              : '0/100'}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-[#0F0D12] rounded overflow-hidden">
                          <div
                            className="h-full bg-[#D4A44A]"
                            style={{
                              width: `${campaign.courtship?.agentId === selectedAgent.id ? campaign.courtship.progress : 0}%`,
                            }}
                          />
                        </div>
                        {courtshipLog.length > 0 && (
                          <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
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
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onAccuse(selectedAgent.id, 'agent', 'treason');
                        setInteractionNotice(`${selectedAgent.name} has been accused of Treason (§9.2).`);
                      }}
                      className="col-span-2 px-3 py-2 rounded border border-[#8C3B3B] bg-[#1F1215] hover:border-[#F08E8E] text-left text-xs text-[#F08E8E] flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-display font-bold">Accuse of Treason (§9.2)</div>
                        <div className="text-[10px] text-[#A39887]">Falsely frame this citizen — punishable by exile or the beasts</div>
                      </div>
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
                          NPC & Spouse exercise free will — may join on the 6×5 tactical grid or refuse on moral/affinity grounds
                        </div>
                      </div>
                      <span className="font-mono-num text-[11px] shrink-0">Ally</span>
                    </button>

                    {/* Dark / Ruthless / Evil Actions */}
                    <button
                      type="button"
                      onClick={() => {
                        const res = onInteractCitizen(selectedAgent.id, 'manipulate');
                        setInteractionNotice(res.summary);
                      }}
                      className="px-2.5 py-2 rounded border border-[#5E3A26] bg-[#211512] hover:border-[#E08A55] text-left text-xs text-[#EAE1D0]"
                    >
                      <div className="font-semibold text-[#E8A473]">Manipulate (§13.9)</div>
                      <div className="text-[10px] text-[#A39887]">CHA+PRS · +Favor & 55 DA · -11 Ethics</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onInteractCitizen(selectedAgent.id, 'brawl');
                        setInteractionNotice(res.summary);
                      }}
                      className="px-2.5 py-2 rounded border border-[#6E2D34] bg-[#221216] hover:border-[#F08E8E] text-left text-xs text-[#EAE1D0]"
                    >
                      <div className="font-semibold text-[#F08E8E]">Start Street Brawl</div>
                      <div className="text-[10px] text-[#A39887]">MGT+BRW · Win 65 DA · -12 Ethics</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = onInteractCitizen(selectedAgent.id, 'pickpocket');
                        setInteractionNotice(res.summary);
                      }}
                      className="px-2.5 py-2 rounded border border-[#6E2D34] bg-[#221216] hover:border-[#F08E8E] text-left text-xs text-[#EAE1D0]"
                    >
                      <div className="font-semibold text-[#F08E8E]">Pickpocket Purse</div>
                      <div className="text-[10px] text-[#A39887]">CUN+THF · Steal 80 DA · -16 Ethics</div>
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
                      <div className="text-[10px] text-[#A39887]">Pure Evil · +115 DA · -24 Ethics</div>
                    </button>
                  </div>
                </div>

                {/* Assign Joint Autonomous Mission Directive */}
                <div className="pt-3 border-t border-[#342C26] space-y-2">
                  <h4 className="font-display text-xs uppercase tracking-wider text-[#D4A44A]">
                    Endorse Joint Mission Directive (§4.4)
                  </h4>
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
                        <option value="audit">Ethics & Stigma Audit</option>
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
                      setInteractionNotice(`Joint directive assigned to ${selectedAgent.name}.`);
                    }}
                    className="w-full py-2 rounded bg-[#2A2218] hover:bg-[#3A2E1D] border border-[#D4A44A] text-xs font-display uppercase tracking-wider text-[#F5DBA0]"
                  >
                    Dispatch {selectedAgent.name}
                  </button>
                </div>
              </div>
            )}

            <div className="gothic-panel rounded-lg p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-display text-xs uppercase tracking-wider text-[#D4A44A]">
                    Vetting Agent Privilege (§9999.9999)
                  </h4>
                  <p className="text-[10px] text-[#A39887] mt-0.5">
                    The dossier proposes three candidates with names, genders, stats, personas, histories, ambitions and vices. Vet one — or ask the archivist for a fresh set.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono-num text-[#A39887]">
                    {currentOffice.rank >= 2 ? 'UNLOCKED · 75 DA' : 'REQUIRES VETTING AGENT+'}
                  </span>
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
                        setCandidateSet(suggestCitizenCandidates(campaign, 3, (Date.now() % 997)));
                      } finally {
                        setCandidateLoading(false);
                      }
                    }}
                    className="px-2.5 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40"
                  >
                    {candidateLoading ? 'Consulting…' : 'New Candidates'}
                  </button>
                </div>
              </div>

              {candidateSet.length === 0 ? (
                <p className="text-[11px] text-[#A39887]">No candidates in the dossier. Ask for a fresh set.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {candidateSet.map((candidate) => (
                    <div key={candidate.id} className="rounded border border-[#4A3E33] bg-[#141118] p-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-display text-xs font-bold text-[#F5DBA0]">{candidate.name}</span>
                        <span className="font-mono-num text-[9px] uppercase text-[#7CE0C9]">
                          {candidate.gender} · {candidate.role.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1 font-mono-num text-[9px] text-[#C6BAA6]">
                        {Object.entries(candidate.stats).map(([key, value]) => (
                          <span key={key}>{key.slice(0, 3).toUpperCase()} {value}</span>
                        ))}
                      </div>
                      <p className="text-[10px] text-[#C6BAA6] leading-snug">{candidate.persona}</p>
                      <p className="text-[10px] text-[#8B7B63] leading-snug">{candidate.history}</p>
                      <div className="text-[9px] font-mono-num text-[#C89B54]">
                        Ambition: {candidate.ambition} · Vice: {candidate.vice} · Ethics {candidate.ethicalScore}
                      </div>
                      <button
                        type="button"
                        disabled={currentOffice.rank < 2 || campaign.dinarii < 75}
                        onClick={() => {
                          const res = onVetCitizenCandidate(candidate);
                          setRecruitFeedback(res.message);
                          if (res.ok) setCandidateSet((prev) => prev.filter((x) => x.id !== candidate.id));
                        }}
                        className="w-full py-1.5 rounded border border-[#4A3D31] bg-[#1A1620] hover:border-[#D4A44A] text-[10px] font-display uppercase tracking-wider text-[#EAE1D0] disabled:opacity-40"
                      >
                        Vet & Induct (75 DA)
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {recruitFeedback && <p className="text-xs text-[#F5DBA0]">{recruitFeedback}</p>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DOCTRINAL OFFICES & CAREER APPLICATION LADDER (UP TO IMPERATOR) */}
      {subTab === 'offices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-3">
            {DOCTRINAL_OFFICES.map((office) => {
              const held = campaign.currentOfficeId === office.id;
              const unlocked = campaign.unlockedOfficeIds.includes(office.id);
              const { eligible } = checkOfficeEligibility(campaign, office.id);
              const isSelected = selectedOfficeId === office.id;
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
                        : 'bg-[#141118] border-[#322A25] hover:border-[#6B573C]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[10px] text-[#A39887]">RANK {office.rank}</span>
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

          {/* Right 5 Cols: Formal Application Dossier & BFT Council Consensus Vote */}
          <div className="lg:col-span-5 space-y-3">
            {(() => {
              const def = getOfficeDef(selectedOfficeId);
              const { eligible, unmetReasons } = checkOfficeEligibility(campaign, selectedOfficeId);
              const alreadyUnlocked = campaign.unlockedOfficeIds.includes(selectedOfficeId);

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
                        disabled={!eligible && !alreadyUnlocked}
                        className="w-full py-2 rounded bg-[#8C262E] hover:bg-[#A82E38] disabled:bg-[#2A252D] disabled:text-[#786D60] border border-[#D4A44A] text-[#FFF6E5] font-display text-xs uppercase tracking-wider font-bold transition-colors"
                      >
                        {alreadyUnlocked
                          ? `Assume Active Office: ${def.title}`
                          : `Submit Application for ${def.title} (${def.requirements.applicationFee} DA)`}
                      </button>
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
      )}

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
      {subTab === 'lineage' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-12">
            <HouseholdHubPanel campaign={campaign} onUpdate={onReplaceCampaign} />
          </div>
          {/* Left 5 Cols: House & Matrimonium Status + Welcome Heir */}
          <div className="lg:col-span-5 space-y-4">
            {/* Illustrated Patrician Domus, Spouse & Heirs Scene */}
            <div className="gothic-panel rounded-lg overflow-hidden">
              <img
                src={ASSET_PATHS.loreForum}
                alt="Patrician Domus: Spouse, Children & Hound"
                className="w-full h-44 object-cover border-b border-[#342C26]"
              />
              <div className="px-3.5 py-2 text-[11px] text-[#C6BAA6] flex items-center justify-between">
                <span>Domus {campaign.dynasty.houseName} Peristyle Courtyard</span>
                <span className="font-mono-num text-[#D4A44A]">Spouse, Heirs & Beasts</span>
              </div>
            </div>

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
                <div className="rounded border border-[#6E5631] bg-[#1F1A14] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[#A39887]">Bound Consort (Matrimonium)</div>
                      <div className="font-display text-sm font-bold text-[#F5DBA0]">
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
                    <button
                      type="button"
                      onClick={() => {
                        const res = onDissolveMarriage();
                        setInteractionNotice(res.message);
                      }}
                      className="px-2.5 py-1 rounded border border-[#6E2D34] bg-[#241317] text-[11px] text-[#F08E8E] hover:border-[#F08E8E]"
                    >
                      Divortium
                    </button>
                  </div>

                  {campaign.spouseState && (
                    <div className="space-y-2 text-xs border-t border-[#342C26] pt-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#C89B54] uppercase tracking-wider">Temperament: {campaign.spouseState.mood}</span>
                        <span className="font-mono-num text-[#F08E8E]">Grievance {campaign.spouseState.grievance}/100</span>
                      </div>
                      {campaign.dynasty.heirs.length > 0 && (
                        <div className="flex items-center justify-between gap-2 text-[10px] text-[#A39887]">
                          <span>Children's devotion</span>
                          <span className="font-mono-num text-[#7CE0C9]">{campaign.spouseState.childrenHappy ?? 50}/100</span>
                        </div>
                      )}
                      {campaign.spouseState.demand && (
                        <p className="text-[#C6BAA6] italic">
                          {campaign.dynasty.spouseName} {campaign.spouseState.demand.label}.
                        </p>
                      )}
                      {campaign.spouseState.abuseHousehold && (
                        <p className="text-[#F08E8E]">The household bears her wrath.</p>
                      )}
                      {campaign.spouseState.substanceAbuse && (
                        <p className="text-[#E6C7F5]">She has turned to the narcotic philtres.</p>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onSatisfySpouse().message)}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]"
                        >
                          Satisfy Demand
                        </button>
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onDisciplineSpouse().message)}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]"
                        >
                          Discipline
                        </button>
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onDefySpouse().message)}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]"
                        >
                          Refuse
                        </button>
                        <button
                          type="button"
                          onClick={() => setInteractionNotice(onBribeSpouse().message)}
                          className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]"
                        >
                          Bribe
                        </button>
                        {campaign.slaves.some((s) => s.health > 0) && (
                          <button
                            type="button"
                            onClick={() => setInteractionNotice(onAdultery().message)}
                            className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]"
                          >
                            Adultery
                          </button>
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
                        {campaign.rivalFactions.length > 0 && (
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
                      {campaign.spouseState.committedToAsylum && (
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
                        Ask the Companion About {campaign.dynasty.spouseName}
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
                        Return to Autonomous Polity to Court a Citizen (Need 45+ Affinity)
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Welcome New Heir Form */}
              <form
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
                    disabled={!campaign.dynasty.spouseAgentId}
                    className="px-3 py-2 rounded bg-[#0F0D13] border border-[#3B322B] text-xs text-[#EAE1D0] disabled:opacity-45"
                  />
                  <select
                    aria-label="Heir Doctrinal Focus"
                    value={heirFocus}
                    onChange={(e) => setHeirFocus(e.target.value as HeirDoctrineFocus)}
                    disabled={!campaign.dynasty.spouseAgentId}
                    className="px-2.5 py-2 rounded bg-[#0F0D13] border border-[#3B322B] text-xs text-[#EAE1D0] disabled:opacity-45"
                  >
                    <option value="Jurisprudence">Focus: Jurisprudence (+INT/CHA)</option>
                    <option value="Martial">Focus: Martial (+MGT/RES)</option>
                    <option value="Intrigue">Focus: Intrigue (+CUN/AGI)</option>
                    <option value="Commerce">Focus: Commerce (+CHA/INT)</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#A39887]">Suggest:</span>
                  {suggestHeirNames(campaign, campaign.dynasty.heirs.length % 2 === 0 ? 'female' : 'male', 3).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setHeirNameInput(n)}
                      disabled={!campaign.dynasty.spouseAgentId}
                      className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3B322B] bg-[#121016] text-[#C6BAA6] hover:border-[#D4A44A] disabled:opacity-45"
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={!campaign.dynasty.spouseAgentId || !heirNameInput.trim() || campaign.dinarii < 50}
                  className="w-full py-2 px-3 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860] disabled:bg-[#231F26] disabled:text-[#786E62] transition-colors"
                >
                  Welcome Heir Into {campaign.dynasty.houseName}
                </button>
              </form>
            </section>
          </div>

          {/* Right 7 Cols: Living Heirs & Ancestral Hall */}
          <div className="lg:col-span-7 space-y-4">
            <section className="gothic-panel rounded-lg p-4 space-y-3">
              <div className="border-b border-[#342C26] pb-2 flex items-center justify-between">
                <h3 className="font-display text-sm uppercase tracking-wider text-[#F5DBA0]">
                  Living Heirs & Generational Succession
                </h3>
                <span className="font-mono-num text-xs text-[#A39887]">
                  Heirs inherit traits, stats & imperial holdings
                </span>
              </div>

              {campaign.dynasty.heirs.length === 0 ? (
                <p className="text-xs text-[#A39887] italic py-2">
                  No heirs inscribed yet. Seal a Matrimonium pact and register an heir to perpetuate {campaign.dynasty.houseName}.
                </p>
              ) : (
                <div className="space-y-3">
                  {campaign.dynasty.heirs.map((heir) => (
                    <div
                      key={heir.id}
                      className={`rounded border p-3.5 space-y-2.5 ${
                        heir.isDesignatedHeir
                          ? 'border-[#D4A44A] bg-[#211B13]'
                          : 'border-[#342C26] bg-[#141118]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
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
                            {heir.gender === 'female' ? '♀ Female' : '♂ Male'} · MGT {heir.stats.might} · AGI {heir.stats.agility} · INT {heir.stats.intellect} · CHA {heir.stats.charisma} · CUN {heir.stats.cunning} · RES {heir.stats.resilience}
                          </div>
                          {(heir.persona || heir.history) && (
                            <div className="text-[11px] text-[#C6BAA6] italic leading-relaxed mt-1.5">
                              {heir.persona && <span>{heir.persona} </span>}
                              {heir.history && <span className="not-italic text-[#A39887]">{heir.history}</span>}
                            </div>
                          )}
                        </div>
                        <span className="font-mono-num text-xs text-[#D4A44A]">
                          Tutelage {heir.tutoringLevel}/3
                        </span>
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
                        <button
                          type="button"
                          disabled={heir.tutoringLevel >= 3 || campaign.dinarii < 75}
                          onClick={() => {
                            const res = onTutorHeir(heir.id);
                            setInteractionNotice(res.message);
                          }}
                          className="px-3 py-1.5 rounded border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] text-xs font-display uppercase tracking-wider hover:bg-[#1B3530] disabled:opacity-45"
                        >
                          Tutor Heir (75 DA)
                        </button>
                        {!heir.isDesignatedHeir && (
                          <button
                            type="button"
                            onClick={() => {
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
                            const res = onAscendAsHeir(heir.id);
                            setInteractionNotice(res.message);
                          }}
                          className="px-3 py-1.5 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860] ml-auto"
                        >
                          Pass Mantle & Ascend (Gen {heir.generation})
                        </button>
                      </div>
                      <div className="text-[11px] font-mono-num text-[#A39887] pt-1 border-t border-[#2E2722]">
                        Free Will Mood: <strong className="text-[#EAE1D0]">{heir.autonomyMood}</strong> · Stance:{' '}
                        <strong className="text-[#C89B54]">{heir.politicalStance}</strong> · Affinity:{' '}
                        <strong className="text-[#7CE0C9]">{heir.affinity}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Child Misbehavior & the Imperator's Mandate */}
            {campaign.childMisbehavior && (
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
                      No higher authority may dictate — as Imperator, the sentence is yours alone to decree.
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
                      <div className="font-display text-xs text-[#F5DBA0] uppercase">Imperator's Mandate</div>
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
            )}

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

            {/* Eugenics — the Atlantean trait standard */}
            <section className="gothic-panel rounded-lg p-4 space-y-3 border-[#732B2B]">
              <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E] flex items-center gap-1.5">
                <LineageEmblem className="w-4 h-4" /> Eugenics — the Trait Standard
              </h3>
              <p className="text-[11px] text-[#A39887] leading-relaxed">
                Petition Markus Vellus to set the trait standard. Fitness updates directly from current inherited traits; dispositions are terminate, enslave, or brand all unfit heirs for the orphanage.
              </p>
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
            </section>

            {/* Benevolence — the gentle hand for good players */}
            <section className="gothic-panel rounded-lg p-4 space-y-2 border-[#3DA68F]">
              <h3 className="font-display text-sm uppercase tracking-wider text-[#7CE0C9] flex items-center gap-1.5">
                <CourtingEmblem className="w-4 h-4" /> Benevolence — the Gentle Hand
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={onAbolishEugenics} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Abolish Eugenics</button>
                <button type="button" onClick={onEmancipateSlaves} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Emancipate Slaves</button>
                <button type="button" onClick={onDemocratizeSociety} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Democratize Society</button>
                <button type="button" onClick={onTryOwnOfficers} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">Tribunal of Own Officers</button>
                <button type="button" onClick={onPardonPrisoners} className="px-2.5 py-1.5 rounded text-[11px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">General Amnesty</button>
              </div>
            </section>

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

            {/* Real-Life Family Arguments Over Politics, Money & Morality */}
            <section className="gothic-panel rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#342C26] pb-2">
                <div>
                  <h3 className="font-display text-sm uppercase tracking-wider text-[#F08E8E]">
                    Household Arguments & Free-Will Family Debates
                  </h3>
                  <p className="text-[11px] text-[#A39887]">
                    Your spouse and children hold their own political & financial convictions and will confront you over spending, morality, or mission risks.
                  </p>
                </div>
                {!campaign.dynasty.activeArgument && (campaign.dynasty.spouseAgentId || campaign.dynasty.heirs.length > 0) && (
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

              {campaign.dynasty.activeArgument ? (
                <div className="rounded border border-[#8C3B3B] bg-[#1F1215] p-4 space-y-3">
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

                  {/* Free-text reconciliation (Intellect + Charisma resolve the debate) */}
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
                </div>
              ) : (
                <p className="text-xs text-[#A39887]">
                  The atrium of {campaign.dynasty.houseName} is calm for now. Political clashes or spending disputes will arise naturally as cycles advance or whenever a spouse/child refuses a mission.
                </p>
              )}
            </section>

            {/* Ancestral Hall */}
            <section className="gothic-panel rounded-lg p-4 space-y-2.5">
              <h3 className="font-display text-sm uppercase tracking-wider text-[#C89B54]">
                Ancestral Hall of {campaign.dynasty.houseName} ({campaign.dynasty.ancestors.length})
              </h3>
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
            </section>
          </div>
        </div>
      )}

      {/* TAB: ROMAN GLADIATOR GAMES, PETS & WILD ANIMALS MENAGERIE */}
      {subTab === 'arena' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <section className="lg:col-span-12 gothic-panel rounded-lg p-4 space-y-3 border-[#6E5327]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3B322B] pb-2">
              <div>
                <div className="font-mono-num text-[10px] uppercase tracking-[0.22em] text-[#C89B54]">Ludi Cursus · The Beast &amp; Household Race</div>
                <h3 className="font-display text-base font-bold text-[#F5DBA0] mt-0.5">Five lanes. One finish. Everyone you own is eligible.</h3>
              </div>
              <div className="flex flex-wrap gap-2 font-mono-num text-[10px] text-[#A39887]">
                <span className="rounded border border-[#3B322B] bg-[#121016] px-2 py-1">Held <strong className="text-[#F5DBA0]">{raceRecord?.racesHeld ?? 0}</strong></span>
                <span className="rounded border border-[#3B322B] bg-[#121016] px-2 py-1">Won <strong className="text-[#7CE0C9]">{raceRecord?.racesWon ?? 0}</strong></span>
                <span className="rounded border border-[#3B322B] bg-[#121016] px-2 py-1">Crowd <strong className="text-[#D4A44A]">{raceRecord?.crowdFervor ?? 0}</strong></span>
                <span className="rounded border border-[#3B322B] bg-[#121016] px-2 py-1">High spectacle <strong className="text-[#E6C7F5]">{raceRecord?.spectacleHigh ?? 0}</strong></span>
                <span className="rounded border border-[#3B322B] bg-[#121016] px-2 py-1">Streak <strong className="text-[#7CE0C9]">{raceRecord?.streak ?? 0}</strong></span>
                <span className="rounded border border-[#3B322B] bg-[#121016] px-2 py-1">Mob patience <strong className={(raceRecord?.crowdBoredom ?? 0) >= 5 ? 'text-[#F08E8E]' : 'text-[#D4A44A]'}>{100 - (raceRecord?.crowdBoredom ?? 0)}</strong></span>
              </div>
            </div>

            <p className="text-[11px] text-[#C6BAA6] leading-relaxed">
              Beasts, cross-breeds, heirs, spouses and slaves run five lanes. Mutations change the rig and the gait; starved racers sprint early and fade late; overfed racers are slow and hilarious. Loose a starving hellhound and the pack runs faster — the slowest gets chewed.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="rounded border border-[#3B322B] bg-[#121016] p-3 space-y-2">
                <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Your Racer</div>
                {raceEntrants.length === 0 ? (
                  <p className="text-xs text-[#F08E8E]">No eligible racers. Tame a beast, take a spouse, breed an heir or keep a slave alive.</p>
                ) : (
                  <>
                    <select
                      value={selectedRaceEntrant?.key ?? ''}
                      onChange={(e) => setRaceEntrantKey(e.target.value)}
                      className="w-full rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-1.5 text-xs text-[#EAE1D0]"
                    >
                      {raceEntrants.map((e) => (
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
                          <span>Hunger <strong className="text-[#F08E8E]">{selectedRaceEntrant.hunger}</strong></span>
                          <span>Fatness <strong className="text-[#D4A44A]">{selectedRaceEntrant.fatness}</strong></span>
                        </div>
                        <p className="text-[10px] text-[#C6BAA6] leading-snug">{selectedRaceEntrant.entrantNote}</p>
                        <div className="flex flex-wrap gap-1">
                          {selectedRaceEntrant.spectacleTags.slice(0, 8).map((tag) => (
                            <span key={tag} className="rounded border border-[#3B322B] px-1.5 py-0.5 font-mono-num text-[9px] text-[#8AC4B8]">{tag}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="rounded border border-[#3B322B] bg-[#121016] p-3 space-y-2">
                <div className="font-mono-num text-[9px] uppercase tracking-wider text-[#C89B54]">Stake &amp; Cruelty</div>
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
                  <span>Loose a starving hellhound behind the pack. All racers run faster; the slowest gets chewed. <span className="text-[#F08E8E]">−5 Ethics, +suspicion</span></span>
                </label>
                <div className="font-mono-num text-[10px] text-[#8B7B63]">
                  Entry 60 DA · Purse {300 + (raceRecord?.racesWon ?? 0) * 40} DA · wager refunded x2 on a win
                </div>
                <button
                  type="button"
                  disabled={!selectedRaceEntrant || campaign.dinarii < 60 + raceWager}
                  onClick={() => {
                    if (!selectedRaceEntrant) return;
                    const res = onStartRace(selectedRaceEntrant.key, raceWager, raceHellhound);
                    if (!res.ok) return;
                  }}
                  className="w-full py-2.5 rounded bg-[#D4A44A] hover:bg-[#E5B85C] text-[#0D0B0E] font-display font-bold text-[11px] uppercase tracking-[0.18em] disabled:opacity-40"
                >
                  Open the Ludi Cursus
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
                        <div className="font-mono-num text-[10px] text-[#A39887]">
                          Spectacle {lastRace.spectacle} · Imperator {lastRace.imperatorScore} · Prize +{lastRace.prizePaid} DA
                        </div>
                        <p className="text-[10px] text-[#C6BAA6] leading-snug">{lastRace.imperatorReaction}</p>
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
          </section>

          {/* Left 5 Cols: Amphitheatrum Atlantidis (Roman Gladiator Games) */}
          <section className="lg:col-span-5 gothic-panel rounded-lg p-5 space-y-4">
            <div className="border-b border-[#3B322B] pb-3">
              <div className="text-[11px] font-mono-num uppercase tracking-wider text-[#C89B54]">
                Amphitheatrum Atlantidis · Ludi Gladiatorii
              </div>
              <h3 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
                Roman Empire Gladiator Games
              </h3>
              <p className="text-xs text-[#A39887] mt-1 leading-relaxed">
                Step onto the crimson sands with your AI companion, active pet/wild beast, and enlisted NPC/family ally to battle Roman Murmillones, Retiarii, and Wild Caspian Arena Lions.
              </p>
            </div>

            <div className="rounded overflow-hidden border border-[#473A2B]">
              <img
                src={ASSET_PATHS.gladiatorDuel}
                alt="Cyber-Roman Gladiator Duel & Arena Lion"
                className="w-full h-44 object-cover"
              />
            </div>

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
              </div>
            </div>

            <div className="gothic-surface p-3.5 rounded space-y-1.5 text-xs text-[#C6BAA6]">
              <div className="font-display text-[#F5DBA0]">Arena Opponents & Rewards</div>
              <p>• Murmillo Arena Champion (Shielded Heavy Gladiator)</p>
              <p>• Retiarius Trident-Master (Net & Ranged Harrier)</p>
              <p>• Wild Caspian Arena Lion (Ferocious Venatio Beast)</p>
              <p className="text-[#7CE0C9] font-mono-num pt-1">
                Victory Purse: +140+ DA · +5% Dominance · +2 Brawling · Culturae Legend
              </p>
            </div>

            <button
              type="button"
              onClick={onLaunchGladiatorGames}
              className="w-full py-3 px-4 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase tracking-wider hover:bg-[#E4B860] transition-colors"
            >
              Enter the Amphitheatrum Sands (Fight Now)
            </button>
          </section>

          {/* Right 7 Cols: Pets & Wild Animals Companion Menagerie */}
          <section className="lg:col-span-7 gothic-panel rounded-lg p-5 space-y-3">
            <div className="border-b border-[#3B322B] pb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#F5DBA0]">
                  Imperial Menagerie: Pets & Wild Beasts
                </h3>
                <button type="button" onClick={onViewBeastZoo3D} className="mt-1 px-2 py-0.5 rounded border border-[#B778D6] bg-[#1D1624] text-[#E6C7F5] text-[10px] font-display uppercase hover:border-[#D9A6F2]">
                  3D Zoo
                </button>
                <p className="text-xs text-[#A39887]">
                  Adopt loyal Roman hounds and falcons or tame wild arena panthers and dire wolves. Your active beast deploys as a controllable combat ally on every battlefield!
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {campaign.pets.map((beast) => {
                const isActive = campaign.activePetId === beast.id;
                return (
                  <div
                    key={beast.id}
                    className={`rounded border p-3.5 flex flex-col justify-between gap-2.5 ${
                      isActive
                        ? 'border-[#D4A44A] bg-[#241E15]'
                        : 'border-[#342C26] bg-[#141118]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#F5DBA0]">{beast.name}</span>
                        <span className="font-mono-num text-[10px] text-[#7CE0C9] uppercase">
                          {beast.origin}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#C89B54]">{beast.species}</div>
                      <p className="text-xs text-[#A39887] mt-1.5 leading-relaxed">{beast.summary}</p>
                      <div className="text-[11px] font-mono-num text-[#D4CBB8] mt-2">
                        HP {beast.stats.maxHp} · ATK {beast.stats.attack} · ARM {beast.stats.armor} · MOV {beast.stats.moveRange}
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
                        ? 'Active Combat Companion'
                        : beast.tamed
                          ? 'Deploy in Battle'
                          : `Adopt / Tame (${beast.costDinarii} DA)`}
                    </button>
                    {beast.tamed && (
                      <div className="flex flex-wrap gap-1.5">
                        <button type="button" onClick={() => onTrainBeast(beast.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
                          Train (50 DA)
                        </button>
                        <button type="button" onClick={() => onRunBeastBout(beast.id, 100)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                          3D Arena Bout (100 DA)
                        </button>
                        <button type="button" onClick={() => onEnterArenaCompetition(beast.id, 100)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">
                          Gamble 100 DA
                        </button>
                        <button type="button" onClick={() => onArmBeast(beast.id, 'iron_fang')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3B322B] bg-[#121016] text-[#EAE1D0]">
                          Arm: Iron Fang (60 DA)
                        </button>
                        <button type="button" onClick={() => onExposeBeast(beast.id, 'chemical')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]">
                          Chemical Bath (70 DA)
                        </button>
                        <button type="button" onClick={() => onExposeBeast(beast.id, 'genetic')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]">
                          Gene-Mod (130 DA)
                        </button>
                        <button type="button" onClick={() => onExposeBeast(beast.id, 'radioactive')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#5B4933] bg-[#1A1613] text-[#E6C7F5]">
                          Radiation (110 DA)
                        </button>
                        <button type="button" onClick={() => onSellBeast(beast.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]">
                          Sell
                        </button>
                        {campaign.dynasty.spouseName && (
                          <>
                            <button type="button" onClick={() => setInteractionNotice(onExilePet(beast.id).message)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3B322B] bg-[#121016] text-[#EAE1D0]">
                              Exile
                            </button>
                            <button type="button" onClick={() => setInteractionNotice(onArenaPet(beast.id).message)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                              Arena
                            </button>
                            <button type="button" onClick={() => setInteractionNotice(onTerminatePetInFrontOfFamily(beast.id).message)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                              Terminate Before Family
                            </button>
                          </>
                        )}
                        {(() => {
                          const nation = campaign.nations.find((n) => n.stance !== 'subjugated');
                          return nation ? (
                            <button type="button" onClick={() => onTradeBeast(beast.id, nation.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3B322B] bg-[#121016] text-[#EAE1D0]">
                              Trade to {nation.name.split(' ')[0]}
                            </button>
                          ) : null;
                        })()}
                        {(() => {
                          const partner = campaign.pets.find((p) => p.tamed && p.id !== beast.id);
                          return partner ? (
                            <>
                              <button type="button" onClick={() => onBreedBeasts(beast.id, partner.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]">
                                Breed w/ {partner.name.split(' ')[0]} (250 DA)
                              </button>
                              <button type="button" onClick={() => onCrossBreedBeasts(beast.id, partner.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                                Cross-Breed (350 DA)
                              </button>
                            </>
                          ) : null;
                        })()}
                        {hasTech(campaign, 'genetic_splicing') && (
                          <button type="button" onClick={() => onSpliceBeast(beast.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]">
                            Splice Genetics (180 DA)
                          </button>
                        )}
                        <button type="button" onClick={() => onCloneBeast(beast.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]">
                          Clone (200 DA + 60 E)
                        </button>
                        <button type="button" onClick={() => onViewBeastLab3D(beast.id)} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#B778D6] bg-[#1D1624] text-[#E6C7F5]">
                          3D Lab
                        </button>
                        {/* Sentient hybrid breeding — available once Genetic Splicing is researched. */}
                        {hasTech(campaign, 'genetic_splicing') && campaign.slaves.length > 0 && (
                          <button type="button" onClick={() => onHybridBreedSentient(beast.id, campaign.slaves[0].id, 'slave')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                            Hybrid w/ Slave: {campaign.slaves[0].name.split(' ')[0]} (300 DA)
                          </button>
                        )}
                        {hasTech(campaign, 'genetic_splicing') && campaign.dynasty.heirs.length > 0 && (
                          <button type="button" onClick={() => onHybridBreedSentient(beast.id, campaign.dynasty.heirs[0].id, 'heir')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                            Hybrid w/ Heir: {campaign.dynasty.heirs[0].name.split(' ')[0]} (300 DA)
                          </button>
                        )}
                        {hasTech(campaign, 'genetic_splicing') && campaign.dynasty.spouseName && campaign.dynasty.spouseAgentId && (
                          <button type="button" onClick={() => onHybridBreedSentient(beast.id, campaign.dynasty.spouseAgentId as string, 'spouse')} className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#8C3B3B] bg-[#1F1215] text-[#F08E8E]">
                            Hybrid w/ Spouse: {campaign.dynasty.spouseName.split(' ')[0]} (300 DA)
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Tournaments, gambling & the arena armory */}
          <section className="lg:col-span-12 gothic-panel rounded-lg p-5 space-y-4">
            <div className="border-b border-[#3B322B] pb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono-num uppercase tracking-wider text-[#C89B54]">
                  Ludi & Tournaments
                </div>
                <h3 className="font-display text-lg font-bold text-[#F5DBA0] mt-0.5">
                  Amphitheatrum Circuit — Gamble & Glory
                </h3>
                <p className="text-xs text-[#A39887] mt-1 max-w-2xl leading-relaxed">
                  Breed monsters, drill children, marry into champions, enslave barbarians — then bet on them.
                  The crowd pays for victory, amusement, cruelty and pure horror.
                </p>
              </div>
              <div className="flex gap-2.5 font-mono-num text-xs">
                <div className="gothic-surface px-3 py-2 rounded text-center">
                  <div className="text-[#A39887]">Held</div>
                  <div className="text-[#F5DBA0] font-bold">{arenaRecord.tournamentsHeld}</div>
                </div>
                <div className="gothic-surface px-3 py-2 rounded text-center">
                  <div className="text-[#A39887]">Won</div>
                  <div className="text-[#F5DBA0] font-bold">{arenaRecord.tournamentsWon}</div>
                </div>
                <div className="gothic-surface px-3 py-2 rounded text-center">
                  <div className="text-[#A39887]">Crowd</div>
                  <div className="text-[#7CE0C9] font-bold">{arenaRecord.crowdFervor}</div>
                </div>
                <div className="gothic-surface px-3 py-2 rounded text-center">
                  <div className="text-[#A39887]">Best Spectacle</div>
                  <div className="text-[#F5DBA0] font-bold">{arenaRecord.spectacleHigh}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              <div className="rounded border border-[#4A3E33] bg-[#141118] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#C89B54]">Circuit</span>
                    <span className="font-display text-sm font-bold text-[#F5DBA0]">{circuitRank.latinName}</span>
                    <span className="font-mono-num text-[9px] px-1.5 py-0.5 rounded bg-[#2D2415] text-[#F5DBA0]">Tier {circuitRank.tier}</span>
                  </div>
                  <span className="font-mono-num text-[10px] text-[#7CE0C9]">+{circuitRank.purseBonusPct}% purse</span>
                </div>
                <p className="text-[10px] text-[#A39887] leading-snug mt-1">{circuitRank.blurb}</p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-[10px] text-[#C6BAA6]">
                  <span>{arenaRecord.tournamentsWon} wins</span>
                  <span>·</span>
                  <span>{nextRank ? nextRank.winsNeeded + ' wins to ' + nextRank.rank.latinName : 'top circuit'}</span>
                  <span>·</span>
                  <span>demands {arenaRecord.demandsFulfilled ?? 0}/{ (arenaRecord.demandsFulfilled ?? 0) + (arenaRecord.demandsFailed ?? 0) }</span>
                  <span>·</span>
                  <span>{arenaRecord.humiliations ?? 0} humiliations</span>
                </div>
              </div>

              {arenaDemand ? (
                <div className="rounded border border-[#D4A44A]/70 bg-[#201A10] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#F08E8E]">Imperator&apos;s demand</span>
                      <span className="font-display text-sm font-bold text-[#F5DBA0]">{arenaDemand.title}</span>
                    </div>
                    <span className="font-mono-num text-[10px] text-[#7CE0C9]">+{arenaDemand.rewardDinarii} DA</span>
                  </div>
                  <p className="text-[10px] text-[#C6BAA6] leading-snug mt-1">{arenaDemand.description}</p>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 font-mono-num text-[10px] text-[#A39887]">
                    <span>bracket: {arenaDemand.category === 'any' ? 'any' : ARENA_CATEGORIES[arenaDemand.category].latinTitle}</span>
                    <span>min spectacle: {arenaDemand.minSpectacle}</span>
                    {arenaDemand.requiredTags.length > 0 && <span>tags: {arenaDemand.requiredTags.join(' + ')}</span>}
                    <span className="text-[#F08E8E]">fail +{arenaDemand.suspicionOnFail} suspicion</span>
                  </div>
                  {arenaDemand.category !== 'any' && arenaDemand.category !== arenaCategory && (
                    <button
                      type="button"
                      onClick={() => {
                        setArenaCategory(arenaDemand.category as ArenaCategory);
                        setArenaFighterKey('');
                      }}
                      className="mt-2 px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]"
                    >
                      Switch to {ARENA_CATEGORIES[arenaDemand.category as ArenaCategory].latinTitle}
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded border border-[#3B322B] bg-[#121016] p-3">
                  <div className="font-mono-num text-[9px] uppercase tracking-[0.2em] text-[#7A7062]">Imperator&apos;s demand</div>
                  <p className="text-[11px] text-[#A39887] mt-1">
                    No demand stands. Advance a cycle and the throne will issue one — a sadistic Imperator asks for monstrosities and humiliation.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {(Object.keys(ARENA_CATEGORIES) as ArenaCategory[]).map((cat) => {
                const def = ARENA_CATEGORIES[cat];
                const active = arenaCategory === cat;
                const lockReason = arenaCategoryLockReason(campaign, cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    disabled={Boolean(lockReason)}
                    title={lockReason ?? undefined}
                    onClick={() => {
                      setArenaCategory(cat);
                      setArenaFighterKey('');
                    }}
                    className={`px-3 py-2 rounded text-xs font-display uppercase tracking-wide border transition-colors ${
                      active
                        ? 'border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]'
                        : 'border-[#342C26] bg-[#141118] text-[#C6BAA6]'
                    } ${lockReason ? 'opacity-50' : ''}`}
                  >
                    {def.latinTitle}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-[#A39887]">{ARENA_CATEGORIES[arenaCategory].description}</p>

            {arenaTournament?.status === 'resolved' && (
              <div className="rounded border-2 border-[#D4A44A] bg-[#241E15] p-4 space-y-1">
                <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54]">
                  Tournament Complete
                </div>
                <div className="font-display text-base font-bold text-[#F5DBA0]">
                  {arenaTournament.winnerName}
                </div>
                <div className="text-xs font-mono-num text-[#7CE0C9]">
                  Prize +{arenaTournament.prizePaid} DA · Spectacle {arenaTournament.spectacle}/100
                  {arenaTournament.circuitBonus ? ' · circuit +' + arenaTournament.circuitBonus + ' DA' : ''}
                  {arenaTournament.imperatorPresent ? ' · the Imperator watched' : ''}
                </div>
                {arenaTournament.demandMatched != null && (
                  <div className={'text-[10px] font-mono-num ' + (arenaTournament.demandMatched ? 'text-[#7CE0C9]' : 'text-[#F08E8E]')}>
                    {arenaTournament.demandMatched ? 'Imperator\'s demand satisfied' : 'Imperator\'s demand failed'}
                  </div>
                )}
                {arenaTournament.humiliationNote && (
                  <div className="text-[10px] text-[#F08E8E]">{arenaTournament.humiliationNote}</div>
                )}
              </div>
            )}

            {arenaTournament && arenaTournament.status !== 'resolved' ? (
              <div className="gothic-surface p-4 rounded space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#F5DBA0]">{arenaTournament.title}</span>
                  <span className="font-mono-num text-[10px] uppercase text-[#C89B54]">
                    {arenaTournament.status}
                    {arenaTournament.imperatorPresent ? ' · Imperator present' : ''}
                  </span>
                </div>
                <div className="text-xs text-[#A39887]">
                  Round {arenaTournament.rounds.length + 1} — {arenaTournament.fighters.length} fighter(s) remain
                </div>
                <div className="flex flex-wrap gap-2">
                  {arenaTournament.fighters.map((f) => (
                    <span key={f.key} className="px-2 py-1 rounded border border-[#3B322B] bg-[#121016] text-[11px] text-[#F5DBA0]">
                      {f.name} ({f.power})
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 border-t border-[#2F2823] pt-2">
                  <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54]">Fight bet:</span>
                  <select
                    value={tournamentBetKey || arenaTournament.fighters[0]?.key || ''}
                    onChange={(e) => setTournamentBetKey(e.target.value)}
                    className="rounded border border-[#4A3E33] bg-[#0D0B10] px-2 py-1 text-[11px] text-[#EAE1D0]"
                  >
                    {arenaTournament.fighters.map((f) => (
                      <option key={f.key} value={f.key}>{f.name} ({f.power})</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onPlaceTournamentBet(tournamentBetKey || arenaTournament.fighters[0]?.key || '', 50, 'win')}
                    className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#241B14] text-[#F5DBA0]"
                  >
                    Win 50
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlaceTournamentBet(tournamentBetKey || arenaTournament.fighters[0]?.key || '', 50, 'spectacle')}
                    className="px-2 py-1 rounded text-[10px] font-display uppercase border border-[#6E487D] bg-[#1D1624] text-[#E6C7F5]"
                  >
                    Spectacle 50
                  </button>
                  <span className="font-mono-num text-[9px] text-[#8B7B63]">
                    {arenaTournament.bets?.length ?? 0} side bet(s)
                  </span>
                </div>
                {arenaTournament.rounds.map((r) => (
                  <div key={r.round} className="text-xs text-[#C6BAA6] border-t border-[#2F2823] pt-2">
                    <span className="text-[#C89B54] font-mono-num">R{r.round}: </span>
                    {r.playerName} vs {r.opponentName} —{' '}
                    <span className={r.playerWon ? 'text-[#7CE0C9]' : 'text-[#F08E8E]'}>
                      {r.playerWon ? 'won' : 'lost'}
                    </span>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onOpenTournament3D}
                    className="px-3 py-2 rounded text-xs font-display uppercase font-bold border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0]"
                  >
                    Watch in 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveTournament(false)}
                    className="px-3 py-2 rounded text-xs font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9]"
                  >
                    Resolve Round
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveTournament(true)}
                    className="px-3 py-2 rounded text-xs font-display uppercase font-bold bg-[#D4A44A] text-[#0D0B0E]"
                  >
                    Resolve All
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {arenaEligible.length === 0 ? (
                    <div className="md:col-span-3 text-xs text-[#A39887]">
                      No eligible fighters.{' '}
                      {arenaCategory === 'hybrid_spectacle'
                        ? 'Cross-breed or splice a beast first.'
                        : arenaCategory === 'monstrum_match'
                          ? 'Research the Monstrum Forge, then cross-breed a beast or splice a slave to tier 2.'
                          : arenaCategory === 'pram_spectacle'
                            ? 'Equip humiliation gear (pacifier, diaper, pram) on a slave first — then the pram card opens.'
                            : arenaCategory === 'child_ludus'
                            ? 'Welcome an heir first.'
                            : arenaCategory === 'spouse_arena'
                              ? 'Marry a citizen first.'
                              : arenaCategory === 'cruelty_match'
                                ? 'You need an heir; any moral alignment may enter, and defeat is lethal.'
                                : 'Tame a beast first.'}
                    </div>
                  ) : (
                    arenaEligible.map((f) => {
                      const selected = arenaFighterKey === f.key;
                      return (
                        <div
                          key={f.key}
                          className={`rounded border p-3 ${selected ? 'border-[#D4A44A] bg-[#241E15]' : 'border-[#342C26] bg-[#141118]'}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-[#F5DBA0]">{f.name}</span>
                            <span className="font-mono-num text-[10px] text-[#7CE0C9] uppercase">{f.kind}</span>
                          </div>
                          <div className="text-[11px] font-mono-num text-[#D4CBB8] mt-1">Power {f.power} · Lv {f.level}</div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {f.spectacleTags.filter((t) => t !== f.kind).map((t) => (
                              <span key={t} className="px-1.5 py-0.5 rounded text-[9px] uppercase border border-[#3B322B] bg-[#121016] text-[#C89B54]">
                                {t}
                              </span>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setArenaFighterKey(f.key)}
                            className="mt-2 w-full py-1.5 rounded text-[10px] font-display uppercase border border-[#4A3E33] bg-[#1A1620] text-[#F5DBA0] hover:border-[#D4A44A]"
                          >
                            {selected ? 'Selected' : 'Select'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {arenaEstimate ? (
                  <div className="rounded border border-[#3B322B] bg-[#100D14] p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#C89B54]">The bookmaker&apos;s read</div>
                      <span className={'font-mono-num text-[10px] px-1.5 py-0.5 rounded ' + (arenaEstimate.expectedNet >= 0 ? 'bg-[#132622] text-[#7CE0C9]' : 'bg-[#1F1215] text-[#F08E8E]')}>
                        EV {arenaEstimate.expectedNet >= 0 ? '+' : ''}{arenaEstimate.expectedNet} DA
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono-num text-[10px] text-[#C6BAA6]">
                      <span>your power {arenaEstimate.playerPower}</span>
                      <span>field power ~{arenaEstimate.fieldPower}</span>
                      <span>nominal bout {arenaEstimate.boutWinChancePct}%</span>
                      <span className="text-[#F5DBA0]">estimated card win {arenaEstimate.winChancePct}%</span>
                      <span>win pays ~{arenaEstimate.winPrize} DA</span>
                      <span>loss pays ~{arenaEstimate.losePrize} DA</span>
                      <span>circuit +{arenaEstimate.circuitBonus} DA</span>
                      {arenaEstimate.demandReward > 0 && <span className="text-[#7CE0C9]">demand +{arenaEstimate.demandReward} DA</span>}
                    </div>
                    <p className="text-[10px] text-[#7A7062] leading-snug">
                      Cash EV weights the estimated card outcome and subtracts the entry fee and wager. It includes
                      demand, boredom and streak modifiers, but not the value of a fighter who may be permanently lost.
                      Opponents scale from current power, so training also raises the field.
                    </p>
                  </div>
                ) : (
                  <p className="text-[10px] text-[#7A7062]">Select a fighter to see the win chance, payout and expected value before you wager.</p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs text-[#A39887]">Wager</label>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    value={arenaWager}
                    onChange={(e) => setArenaWager(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    className="w-24 bg-[#0B0A0C] border border-[#3B322B] rounded px-2 py-1.5 text-xs text-[#F5DBA0] font-mono-num"
                  />
                  <span className="text-[11px] font-mono-num text-[#C89B54]">
                    Entry {ARENA_CATEGORIES[arenaCategory].entryFee} DA · Purse {ARENA_CATEGORIES[arenaCategory].purse} DA
                  </span>
                  <button
                    type="button"
                    disabled={!arenaFighterKey}
                    onClick={() => onStartTournament(arenaCategory, arenaFighterKey, arenaWager)}
                    className="px-4 py-2 rounded bg-[#D4A44A] text-[#0D0B0E] font-display font-bold text-xs uppercase disabled:opacity-40"
                  >
                    Enter Tournament
                  </button>
                </div>
              </>
            )}

            <div className="border-t border-[#3B322B] pt-4">
              <div className="text-[11px] font-mono-num uppercase tracking-wider text-[#C89B54] mb-1">
                Arena Armory — Martial, Comical & Humiliation Gear
              </div>
              <p className="text-[10px] text-[#A39887] mb-2">
                Martial gear wins bouts. Comical gear buys laughter. Humiliation gear buys the loudest crowd of all — and charges the fighter&apos;s house for it.
                Equip one item per fighter; it applies automatically to their next card.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {ARENA_WEAPONS.map((w) => {
                  const owned = ownsArenaWeapon(campaign, w.id);
                  const gearType = w.humiliation ? 'humiliation' : w.comical ? 'comical' : 'martial';
                  const gearColor = w.humiliation ? 'text-[#F08E8E]' : w.comical ? 'text-[#E6C7F5]' : 'text-[#7CE0C9]';
                  const lockedByCircuit = w.requiresCircuitTier != null && circuitRank.tier < w.requiresCircuitTier;
                  return (
                    <div key={w.id} className="rounded border border-[#342C26] bg-[#141118] p-2.5 flex flex-col gap-1">
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-[11px] font-display font-bold text-[#F5DBA0]">{w.name}</span>
                        <span className={'text-[9px] uppercase ' + gearColor}>{gearType}</span>
                      </div>
                      <div className="font-mono-num text-[10px] text-[#A39887]">
                        {w.attackBonus >= 0 ? '+' : ''}{w.attackBonus} power · +{w.spectacleBonus + (w.infamyBonus ?? 0)} spectacle
                        {w.humiliation ? ' · +shame' : ''}
                      </div>
                      <p className="text-[10px] text-[#9C9283] leading-snug">{w.lore ?? w.description}</p>
                      {lockedByCircuit && (
                        <p className="text-[9px] text-[#F08E8E]">Unlocks at circuit tier {w.requiresCircuitTier}</p>
                      )}
                      {owned ? (
                        <button
                          type="button"
                          disabled={!arenaFighterKey || lockedByCircuit}
                          onClick={() => onEquipArenaWeapon(arenaFighterKey, w.id)}
                          className="mt-auto w-full py-1 rounded text-[10px] font-display uppercase border border-[#3DA68F] bg-[#132622] text-[#7CE0C9] disabled:opacity-40"
                        >
                          Equip to Selected
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={campaign.dinarii < w.costDinarii || lockedByCircuit}
                          onClick={() => onBuyArenaWeapon(w.id)}
                          className="mt-auto w-full py-1 rounded text-[10px] font-display uppercase border border-[#D4A44A] bg-[#2D2415] text-[#F5DBA0] disabled:opacity-40"
                        >
                          Buy {w.costDinarii} DA
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: LIVE POLITY CHRONICLE */}
      {subTab === 'chronicle' && (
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
      )}

      {vetting3DOpen && currentVettingInquiry && (
        <Vetting3D
          vettingAgentName={campaign.vetting.vettingAgentName}
          playerName={campaign.profile.name}
          question={currentVettingInquiry.question}
          pillar={currentVettingInquiry.pillar}
          onClose={() => setVetting3DOpen(false)}
        />
      )}
    </div>
  );
};
